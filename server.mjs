import { readFileSync } from "node:fs";
import { prepare } from "./drive.mjs";
import { assistant } from "./assistant.mjs";
import { reference } from "./reader.mjs";
// Optional local Linux runtime. No host shell, host mounts or remote listeners.
import { createServer } from "node:http";
import { createServer as serial } from "node:net";
import { spawn } from "node:child_process";
import { existsSync, createReadStream, mkdirSync } from "node:fs";
import { resolve, extname } from "node:path";
import { WebSocketServer } from "ws";
const port = Number(process.env.PORT || 4180);
const origin = "http://127.0.0.1:" + port;
const local = resolve("cache/qemu/qemu-system-x86_64.exe");
const binary =
  process.env.QEMU || (existsSync(local) ? local : "qemu-system-x86_64");
const types = {
  ".html": "text/html",
  ".webmanifest": "application/manifest+json",
  ".js": "text/javascript",
  ".wasm": "application/wasm",
  ".css": "text/css",
  ".svg": "image/svg+xml",
  ".png": "image/png",
};
let packages;
const tutor = process.argv.includes("--test-workspace")
  ? assistant("cache/desktop-test-" + port)
  : assistant(resolve(process.env.ORBIT_DATA || "cache","personal"));
setInterval(
  () =>
    tutor.tick().catch((e) => console.error("Schedule write failed", e.code)),
  5000,
).unref();
const app = createServer((req, res) => {
  if (
    !req.url.startsWith("/") ||
    req.url.startsWith("//") ||
    req.headers.host !== new URL(origin).host
  )
    return res.writeHead(400).end();
  const path = new URL(req.url, origin).pathname;
  if (
    path === "/catalog" &&
    req.method === "GET" &&
    req.headers["sec-fetch-site"] === "same-origin"
  ) {
    const query = (new URL(req.url, origin).searchParams.get("q") || "")
      .slice(0, 80)
      .toLowerCase()
      .trim();
    try {
      packages ??= JSON.parse(
        readFileSync("cache/server/catalog.json", "utf8"),
      );
      const terms = query.split(/\s+/);
      const hits = query
        ? packages.filter(([name, desc]) =>
            terms.every((t) => (name + " " + desc).toLowerCase().includes(t)),
          )
        : [];
      const rank = ([n]) =>
        n === query ? 0 : n.startsWith(query) ? 1 : n.includes(query) ? 2 : 3;
      hits.sort((a, b) => rank(a) - rank(b) || a[0].length - b[0].length);
      res.setHeader("Content-Type", "application/json");
      return res.end(
        JSON.stringify({
          total: packages.length,
          count: hits.length,
          rows: hits.slice(0, 40),
        }),
      );
    } catch {
      return res.writeHead(503).end();
    }
  }
  if (
    (path === "/reference" || path === "/assistant") &&
    req.method === "POST" &&
    req.headers.origin === origin &&
    req.headers["content-type"] === "application/json"
  ) {
    let input = "";
    req.setEncoding("utf8");
    req.on("data", (s) => {
      input += s;
      if (input.length > 8192) req.destroy();
    });
    req.on("end", async () => {
      res.setHeader("Content-Type", "application/json");
      try {
        res.setHeader("Cache-Control", "no-store");
        const body = JSON.parse(input);
        if (path === "/assistant") {
          if (body?.action === "ask" && body.stream === true) {
            const controller = new AbortController();
            res.on("close", () => controller.abort());
            res.setHeader(
              "Content-Type",
              "application/x-ndjson; charset=utf-8",
            );
            res.flushHeaders();
            const send = (data) => {
              if (!res.destroyed && !res.writableEnded)
                res.write(JSON.stringify(data) + "\n");
            };
            try {
              send(
                await tutor.handle(body, {
                  signal: controller.signal,
                  send: (part) => send({ part }),
                }),
              );
            } catch (error) {
              send({ error: error.message.slice(0, 180) });
            } finally {
              res.end();
            }
            return;
          }
          try {
            res.end(JSON.stringify(await tutor.handle(body)));
          } catch (e) {
            res
              .writeHead(400)
              .end(JSON.stringify({ error: e.message.slice(0, 180) }));
          }
        } else res.end(JSON.stringify(await reference(body)));
      } catch {
        res.writeHead(404).end("{}");
      }
    });
    return;
  }
  if (path === "/download")
    return res.writeHead(302, { Location: "/download/" }).end();
  if (
    req.headers.host !== new URL(origin).host ||
    !/^\/(?:|download\/(?:index\.html|room\.html|setup\.html|requirements\.html|preview\.html|developers\.html|assets\/[\w.-]+)?|night\.png|orbit\.svg|(?:assets|vm)\/[\w.-]+)$/.test(
      path,
    )
  )
    return res.writeHead(404).end();
  if (req.url === "/vm/server.json") return res.end('{"available":true}');
  const file = "dist" + path + (path.endsWith("/") ? "index.html" : "");
  if (!existsSync(file)) return res.writeHead(404).end();
  res.setHeader(
    "Content-Type",
    types[extname(file)] || "application/octet-stream",
  );
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Cross-Origin-Resource-Policy", "same-origin");
  createReadStream(file)
    .on("error", () => res.destroy())
    .pipe(res);
});
const wss = new WebSocketServer({
  noServer: true,
  maxPayload: 32 * 1024 * 1024,
});
// The packaged desktop owns this server. Closing its input ends the session.
if (process.argv.includes("--desktop-child")) {
  process.stdin.resume();
  process.stdin.once("end", () => {
    for (const socket of wss.clients) socket.terminate();
    app.close();
    setTimeout(() => process.exit(0), 2000).unref();
  });
}
let busy = false;
// Windows may terminate only the PowerShell wrapper when its sign-in task
// is stopped. Keep the listener's lifetime tied to that wrapper.
if (process.platform === "win32" && process.argv.includes("--sign-in")) {
  const parent = process.ppid;
  if (parent > 0) {
    const watch = setInterval(() => {
      try {
        process.kill(parent, 0);
      } catch (error) {
        if (error.code !== "ESRCH") return;
        clearInterval(watch);
        for (const socket of wss.clients) socket.terminate();
        app.close();
        setTimeout(() => process.exit(0), 2000).unref();
      }
    }, 1000);
    watch.unref();
  }
}
const trace = (...args) => {
  if (process.argv.includes("--test-workspace")) console.log(...args);
};
app.on("upgrade", (req, socket, head) => {
  trace("Guest socket request", {
    busy,
    expectedOrigin: req.headers.origin === origin,
    expectedHost: req.headers.host === new URL(origin).host,
  });
  if (
    busy ||
    req.headers.origin !== origin ||
    req.headers.host !== new URL(origin).host ||
    req.url !== "/linux"
  )
    return socket.destroy();
  wss.handleUpgrade(req, socket, head, (ws) => {
    busy = true;
    let vm,
      control,
      tty,
      sawConsole = false,
      sawControl = false;
    function streamError(kind, err) {
      trace(
        "Guest " + kind,
        err.code,
        "received console",
        sawConsole,
        "received control",
        sawControl,
      );
      ws.close(4011, "Guest " + kind + " interrupted");
    }
    const bridge = serial((s) => {
      control = s;
      bridge.close();
      s.on("data", (buf) => {
        sawControl = true;
        ws.send(Buffer.concat([Buffer.from([1]), buf]));
      });
      s.on("error", (err) => streamError("control", err));
    });
    const consolePort = serial((s) => {
      tty = s;
      consolePort.close();
      s.on("data", (buf) => {
        if (!sawConsole) {
          trace("Guest console started");
          sawConsole = true;
        }
        ws.send(Buffer.concat([Buffer.from([0]), buf]));
      });
      s.on("error", (err) => streamError("console", err));
    });
    const stop = () => {
      tty?.destroy();
      if (consolePort.listening) consolePort.close();
      control?.destroy();
      if (bridge.listening) bridge.close();
      if (vm) vm.kill();
      else busy = false;
    };
    ws.once("close", (code) => {
      trace("Guest socket closed", code);
      stop();
    });
    ws.on("error", () => ws.terminate());
    ws.once("message", (input) => {
      try {
        const { ram, drive, network } = JSON.parse(input);
        if (
          ![512, 1024, 1536, 2048, 4096].includes(ram) ||
          ![0, 256, 1024, 2048, 4096].includes(drive)
        )
          return ws.close(4001, "Invalid machine size");
        const flags = [
          "console=ttyS0",
          "quiet",
          "panic=1",
          "random.trust_cpu=on",
        ];
        const args = [
          "-accel",
          "tcg",
          "-cpu",
          "max",
          "-m",
          ram + "M",
          "-nodefaults",
          "-display",
          "none",
          "-monitor",
          "none",
          "-no-reboot",
          "-kernel",
          "cache/server/vmlinuz-virt",
          "-initrd",
          ram === 512 ? "cache/server/lean.gz" : "cache/server/root-v2.gz",
        ];
        if (binary === local) args.push("-L", resolve("cache/qemu/share"));
        if (drive) {
          const root = process.argv.includes("--test-workspace")
            ? "cache/desktop-test-" + port + "/drives"
            : resolve(process.env.ORBIT_DATA || "cache","drives");
          mkdirSync(root, { recursive: true });
          const file = root + "/home-" + drive + ".raw";
          if (prepare(file, drive)) flags.push("fresh");
          flags.push("drive");
          args.push(
            "-drive",
            "file=" + file + ",if=virtio,format=raw,cache=writethrough",
          );
        }
        if (network === true) {
          args.push("-nic", "user,model=e1000");
          flags.push("network");
        } else args.push("-nic", "none");
        bridge.once("error", () => ws.close(4003, "Serial unavailable"));
        consolePort.once("error", () => ws.close(4003, "Terminal unavailable"));
        consolePort.listen(0, "127.0.0.1", () =>
          bridge.listen(0, "127.0.0.1", () => {
            if (ws.readyState !== 1) return bridge.close();
            args.push(
              "-serial",
              "tcp:127.0.0.1:" + consolePort.address().port,
              "-serial",
              "tcp:127.0.0.1:" + bridge.address().port,
              "-append",
              flags.join(" "),
            );
            vm = spawn(binary, args, { windowsHide: true });
            vm.on("error", () =>
              ws.close(4004, "Install QEMU or select browser mode"),
            );
            trace("Guest started", vm.pid);
            vm.on("close", (code, signal) => {
              trace("Guest stopped", code, signal);
              busy = false;
              if (ws.readyState === 1 && sawConsole && !sawControl && !drive)
                ws.close(4011, "Linux stopped during startup");
              else ws.close(4005, "Linux stopped");
            });
            vm.stdin.on("error", (err) => streamError("input", err));
            vm.stdout.on("data", (buf) =>
              ws.send(Buffer.concat([Buffer.from([0]), buf])),
            );
            vm.stderr.pipe(process.stderr, { end: false });
            ws.on("message", (buf) => {
              if (buf[0] === 0) tty?.write(buf.subarray(1));
              else if (buf[0] === 1) control?.write(buf.subarray(1));
            });
          }),
        );
      } catch {
        ws.close(4002, "Unable to start machine");
      }
    });
  });
});
app.listen(port, "127.0.0.1", () => console.log("Orbit Linux server", origin));
