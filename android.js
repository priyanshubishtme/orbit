import {
  Smartphone,
  RefreshCw,
  ExternalLink,
  MonitorPlay,
  FileUp,
  PackagePlus,
} from "lucide";
import "./android.css";

export function phoneStore(p, toolbar, tools, me) {
  if (!window.orbitAndroid) return;
  const { el, btn, windows } = tools;
  const host = window.chrome.webview;
  const dialog = el(p, "dialog", null, "phone-store");
  dialog.ariaLabel = "Android companion";
  const heading = el(dialog, "div", null, "row");
  el(heading, "h2", "Android companion");
  btn(heading, "Done", () => dialog.close());
  el(
    dialog,
    "p",
    "Launch a real virtual phone in a separate Android Emulator window. The device keeps apps and files after Orbit closes. Orbit Focus limits do not cover that window.",
  );
  const status = el(dialog, "p", "Checking this PC…", "phone-status");
  status.role = "status";
  const tips = el(dialog, "ol");
  for (const item of [
    "Install Android Studio. In SDK Manager, add Android Emulator and Android SDK Platform-Tools.",
    "In Device Manager choose Create Virtual Device, a phone and a compatible system image. Choose a Google Play image for the Play Store.",
    "Start the phone here or in Device Manager. Refresh after boot, then select its emulator number. You can also drag a file onto the phone.",
  ])
    el(tips, "li", item);
  const links = el(dialog, "div", null, "row");
  btn(
    links,
    "Get Android Studio",
    () => me.open("https://developer.android.com/studio"),
    ExternalLink,
  );
  btn(
    links,
    "Device guide",
    () => me.open("https://developer.android.com/studio/run/managing-avds"),
    ExternalLink,
  );
  for (const button of links.children)
    button.addEventListener("click", () => dialog.close());
  const buttons = el(dialog, "div", null, "row");
  const refresh = btn(
    buttons,
    "Refresh devices",
    () => start("androidList"),
    RefreshCw,
  );
  const body = el(dialog, "div");
  let busy = false;
  function start(op, text) {
    if (busy) return;
    if (me.focused())
      throw Error("Finish your Focus session before using Android.");
    status.textContent =
      op === "androidList" ? "Checking this PC…" : "Waiting for Android tools…";
    busy = true;
    refresh.disabled = true;
    for (const button of body.querySelectorAll("button"))
      button.disabled = true;
    host.postMessage({ op, text });
  }
  function receive({ data }) {
    if (data.op !== "android") return;
    body.replaceChildren();
    busy = refresh.disabled = false;
    tips.hidden = !!data.available && !!data.profiles.length;
    if (data.error) {
      status.textContent = data.error;
      return;
    }
    if (!data.available) {
      status.textContent =
        "Android SDK tools not found. Use the steps below, then restart Orbit.";
      return;
    }
    status.textContent =
      data.message ||
      "Android tools connected · " +
        data.profiles.length +
        " virtual phones · " +
        data.devices.length +
        " running";
    if (data.profiles.length) {
      const row = el(body, "div", null, "row");
      const choices = el(row, "select");
      choices.ariaLabel = "Virtual phone";
      for (const name of data.profiles) choices.add(new Option(name));
      btn(
        row,
        "Start Android",
        () => start("androidLaunch", choices.value),
        MonitorPlay,
        "primary",
      );
    }
    if (data.devices.length) {
      const row = el(body, "div", null, "row");
      const target = el(row, "select");
      target.ariaLabel = "Running emulator";
      for (const name of data.devices) target.add(new Option(name));
      btn(
        row,
        "Install Android APK",
        () => start("androidInstall", target.value),
        PackagePlus,
      );
      btn(
        row,
        "Copy a file",
        () => start("androidTransfer", target.value),
        FileUp,
      );
      el(
        body,
        "small",
        "Use trusted Android APKs here. Alpine Linux packages belong in Linux Store. Importing a font file copies it into Downloads. Font support depends on the Android app.",
      );
    }
  }
  host.addEventListener("message", receive);
  windows.get("Store").controller.signal.addEventListener(
    "abort",
    () => {
      host.removeEventListener("message", receive);
      dialog.close();
    },
    { once: true },
  );
  btn(
    toolbar,
    "Android",
    () => {
      if (me.focused())
        throw Error("Finish your Focus session before using Android.");
      dialog.showModal();
      start("androidList");
    },
    Smartphone,
  );
}
