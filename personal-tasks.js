function dayNumber(key) {
  if (!/^\d{4}-\d{1,2}-\d{1,2}$/.test(key)) return NaN;
  const [year, month, day] = key.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() + 1 !== month ||
    date.getUTCDate() !== day
  )
    return NaN;
  return date.getTime();
}

export function earlierUnfinished(days, today) {
  const target = dayNumber(today);
  if (!Number.isFinite(target) || !days || typeof days !== "object") return [];
  return Object.entries(days)
    .filter(
      ([key, list]) =>
        Number.isFinite(dayNumber(key)) &&
        dayNumber(key) < target &&
        Array.isArray(list),
    )
    .flatMap(([key, list]) =>
      list
        .filter(
          (task) =>
            task &&
            !task.done &&
            !task.carriedTo &&
            typeof task.text === "string" &&
            task.text.trim(),
        )
        .map((task) => ({ key, task })),
    );
}

export function carryUnfinished(days, today) {
  const pending = earlierUnfinished(days, today);
  if (!pending.length) return 0;
  const destination = (days[today] ??= []);
  if (!Array.isArray(destination)) return 0;
  pending.forEach(({ key, task }) => {
    destination.push({ text: task.text, done: false, carriedFrom: key });
    task.carriedTo = today;
  });
  return pending.length;
}
