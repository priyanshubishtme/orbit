// Labels describe the environment and the checks actually run in Orbit.
const verified = new Map([
  ["xcalc", "Graphical calculator tested"],
  ["xclock", "Graphical clock tested"],
  ["xterm", "Graphical terminal tested"],
  ["xeyes", "Graphical app installed and opened in tests"],
  ["nano", "Terminal editor tested through XTerm"],
  ["tree", "Terminal package installed and checked"],
  ["curl", "Terminal package installed"],
  ["jq", "Terminal package installed"],
  ["links", "Terminal package installed"],
  ["sqlite", "Terminal package installed"],
]);

export function compatibility(name) {
  const checked = verified.get(name);
  return checked
    ? { label: "Tested in Orbit", detail: checked, level: "tested" }
    : {
        label: "Compatibility unverified",
        detail:
          "May need services, graphics or memory this guest does not provide.",
        level: "unknown",
      };
}
