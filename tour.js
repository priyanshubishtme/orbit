import mascot from "./nora-orbit.png";
import { Compass, ArrowRight, X, ArrowLeft } from "lucide";

export function tour({ el, btn, live, hostServer, launch }) {
  const steps = [
    [
      "Me",
      "Start with a goal",
      "Tell Orbit what you want to build and how long you can study today. Me keeps your tasks, time by app and website activity on this device. Focus mode narrows your tools to the ones you choose.",
    ],
    [
      "Academy",
      "Make one thing work",
      "Pick a path, open today’s example in Editor and run the check in Linux. Use the hints after your first attempt. Split your workspace with Notes to explain what you learned.",
    ],
    [
      "Browser",
      "Give research its own space",
      window.orbitDesktop
        ? "Type a question or HTTPS address. Add a bookmark, open YouTube or take a note with the page link. Ctrl+L jumps to the address bar."
        : "Use the reader for supported pages. The Windows desktop edition opens full websites, including YouTube, in Orbit tabs.",
    ],
    [
      "Settings",
      "Know your machine",
      live.engine +
        " Linux has " +
        live.ram +
        " MiB of RAM. Orbit and your tabs use additional memory. Home syncs up to " +
        live.capacity +
        " MiB locally. " +
        (live.drive && live.engine === "Server"
          ? "Your " + live.drive + " MiB drive is separate from Home."
          : "Back up Home from Settings. The server can attach a separate 2 or 4 GiB drive."),
    ],
    [
      "Store",
      "Choose your tools",
      "Install study tools or add your own website. On the local server, use 1 GiB RAM or more to run graphical apps. Browse Alpine offline, then enable guest internet to install packages.",
    ],
    ...(hostServer
      ? [
          [
            "Assistant",
            "Meet Nora",
            "Alt+O opens Nora. Try “open Academy” or “add task review Python”. Direct actions work without a model. For open-ended questions, install the optional local model described in Settings.",
          ],
        ]
      : []),
  ];
  function open() {
    const d = el(document.body, "dialog", null, "tour");
    d.setAttribute("aria-labelledby", "tour-title");
    const hero = el(d, "div", null, "tour-hero");
    const image = el(hero, "img");
    image.src = mascot;
    image.alt = "Nora waving";
    btn(hero, "Close tour", () => d.close(), X);
    const copy = el(d, "section");
    const count = el(copy, "small");
    const title = el(copy, "h1");
    title.id = "tour-title";
    const text = el(copy, "p");
    const actions = el(copy, "div", null, "row");
    let step = 0;
    const back = btn(actions, "Back", () => draw(step - 1), ArrowLeft);
    const go = btn(actions, "", () => {
      d.close();
      launch(steps[step][0]);
    });
    const next = btn(
      actions,
      "Next",
      () => (step === steps.length - 1 ? d.close() : draw(step + 1)),
      ArrowRight,
      "primary",
    );
    function draw(i) {
      step = i;
      const [app, heading, body] = steps[i];
      count.textContent = "ORBIT   /   " + (i + 1) + " OF " + steps.length;
      title.textContent = heading;
      text.textContent = body;
      back.disabled = !i;
      go.textContent = "Open " + app;
      next.lastChild.textContent = i === steps.length - 1 ? "Finish" : "Next";
    }
    draw(0);
    d.onclose = () => d.remove();
    d.showModal();
    next.focus();
  }
  btn(document.querySelector("header"), "Tour", open, Compass, "session");
  return open;
}
