export function readSelection(text) {
  if (text.length > 8192) throw Error("Choose a list up to 8 KiB.");
  const names = [
    ...new Set(
      text
        .trim()
        .split(/[\s,]+/)
        .filter(Boolean),
    ),
  ];
  if (
    !names.length ||
    names.length > 24 ||
    names.some((name) => !/^[a-z0-9][a-z0-9._+-]{0,75}$/.test(name))
  )
    throw Error("Use 1–24 Alpine package names separated by spaces or lines.");
  return names;
}
