"""Bounded, independent X11 desktops in the same Linux home."""
import base64
import os
from pathlib import Path
import re
import signal
import subprocess as sp
import time
import zlib

sessions = {}
sizes = {"compact": (680, 420), "wide": (1024, 640), "large": (1280, 720)}
apps = {"xcalc": ["-geometry", "340x390+1+1"],
        "xclock": ["-geometry", "386x386+1+1", "-update", "1"],
        "xterm": ["-geometry", "90x28+1+1", "-fa", "DejaVu Sans Mono", "-fs", "10"]}


class Session:
    def __init__(self, slot, size):
        self.width, self.height = sizes[size]
        self.screen = Path("/tmp/orbit-x") / str(slot)
        self.env = dict(os.environ, DISPLAY=f":{slot}")
        self.server = self.client = self.last = None

    def tool(self, *args):
        return sp.run(["xdotool", *args], env=self.env, capture_output=True, timeout=8)

    def close(self):
        for proc in (self.client, self.server):
            if proc is None:
                continue
            try:
                os.killpg(proc.pid, signal.SIGTERM)
                proc.wait(1)
            except ProcessLookupError:
                pass
            except sp.TimeoutExpired:
                proc.kill()
                proc.wait()
        self.last = None
        (self.screen / "Xvfb_screen0").unlink(missing_ok=True)

    def open(self, name):
        terminal = name.startswith("xterm:")
        if terminal:
            name = name[6:]
        if not re.fullmatch(r"[a-zA-Z0-9][a-zA-Z0-9.+_-]{0,99}", name) or not (Path("/usr/bin") / name).is_file():
            raise ValueError("Unknown X application")
        self.screen.mkdir(mode=0o700, parents=True, exist_ok=True)
        with (self.screen / "log").open("w") as log:
            opts = dict(stdin=sp.DEVNULL, stdout=log, stderr=log, env=self.env, start_new_session=True)
            self.server = sp.Popen(["Xvfb", self.env["DISPLAY"], "-screen", "0",
                                    f"{self.width}x{self.height}x24", "-nolisten", "tcp",
                                    "-noreset", "-fbdir", str(self.screen)], **opts)
            deadline = time.monotonic() + 23
            while time.monotonic() < deadline:
                if self.server.poll() is not None:
                    raise ValueError((self.screen / "log").read_text(errors="replace")[-500:])
                if (self.screen / "Xvfb_screen0").exists():
                    try:
                        if self.tool("getdisplaygeometry").returncode == 0:
                            break
                    except sp.TimeoutExpired:
                        continue
                time.sleep(.1)
            else:
                raise ValueError("X11 did not start in time")
            argv = ["/usr/bin/" + name, *apps.get(name, [])]
            if terminal:
                argv = ["/usr/bin/xterm", *apps["xterm"], "-hold", "-e", *argv]
                name = "xterm"
            self.client = sp.Popen(argv, **opts)
            deadline = time.monotonic() + 12
            while time.monotonic() < deadline:
                try:
                    ids = self.tool("search", "--onlyvisible", "--class", "^" + re.escape(name) + "$").stdout.splitlines()
                except sp.TimeoutExpired:
                    continue
                if ids:
                    self.tool("windowfocus", ids[-1].decode())
                    break
                if self.client.poll() is not None:
                    break
                time.sleep(.1)
        return {"typing": True}

    def event(self, kind, args):
        if self.client.poll() is not None or self.server.poll() is not None:
            raise ValueError("Window exited. " + (self.screen / "log").read_text(errors="replace")[-400:])
        if kind in ("click", "mousedown", "mousemove", "mouseup"):
            x, y, button = args
            if 0 <= x < self.width and 0 <= y < self.height and button in (1, 2, 3, 4, 5):
                extra = [] if kind == "mousemove" else [kind, str(button)]
                self.tool("mousemove", str(int(x)), str(int(y)), *extra)
        elif kind == "type":
            text, = args
            if not re.fullmatch(r"[ -~]{1,256}", text):
                raise ValueError("Use up to 256 printable ASCII characters")
            self.tool("type", "--delay", "1", "--", text)
        elif kind == "key":
            key, = args
            if len(key) == 1:
                self.tool("type", "--", key)
            elif key in ("Return", "BackSpace", "Escape", "Tab", "Left", "Right", "Up", "Down",
                         "Home", "End", "Prior", "Next", "Delete") or re.fullmatch(r"ctrl\+[a-z]|F(?:[1-9]|1[0-2])", key):
                self.tool("key", key)
        elif kind == "frame":
            with (self.screen / "Xvfb_screen0").open("rb") as f:
                f.seek(-self.width * self.height * 4, 2)
                frame = f.read()
            if frame != self.last:
                self.last = frame
                return base64.b64encode(zlib.compress(frame, 2)).decode()


def handle(event):
    if event == ["close"]:
        for slot in list(sessions):
            sessions.pop(slot).close()
        return
    slot, kind, *args = event
    if type(slot) is not int or not 1 <= slot <= 3:
        raise ValueError("Invalid display slot")
    if kind == "close":
        if slot in sessions:
            sessions.pop(slot).close()
        return
    if kind == "open":
        name, size = args
        if slot in sessions or size not in sizes:
            raise ValueError("Choose an available display and size")
        session = Session(slot, size)
        try:
            result = session.open(name)
        except Exception:
            session.close()
            raise
        sessions[slot] = session
        return result
    if slot not in sessions:
        raise ValueError("Display closed")
    return sessions[slot].event(kind, args)
