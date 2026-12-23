export default function board(root, { initial, daily, store }) {
  // Keep existing checklists separate until the user brings them into today.
  const previous = Array.isArray(initial) ? initial : [];
  root.innerHTML =
    '<section class="planner"><small>MY DAY</small><h1>Today’s tasks</h1><form class="row"><input aria-label="New task" maxlength="240" placeholder="Add a task…" required><button class="primary">Add</button></form><p></p><progress max="1" aria-label="Daily progress"></progress><div class="board-items"></div></section>';
  const form = root.querySelector("form"),
    input = root.querySelector("input"),
    list = root.querySelector(".board-items");
  function button(parent, text, fn) {
    const b = document.createElement("button");
    b.textContent = text;
    b.onclick = fn;
    parent.append(b);
  }
  function draw() {
    const tasks = daily.tasks();
    list.replaceChildren();
    const done = tasks.filter((t) => t.done).length;
    root.querySelector("progress").value = done / Math.max(tasks.length, 1);
    root.querySelector("p").textContent = tasks.length
      ? done + " of " + tasks.length + " complete · Shared with My day"
      : "Add a task here or in My day.";
    if (previous.length)
      button(
        list,
        "Bring previous board into today (" + previous.length + ")",
        () => {
          tasks.push(...previous.splice(0));
          store([]);
          daily.changed();
        },
      );
    for (const task of tasks) {
      const row = document.createElement("div");
      row.className = "row entry";
      const check = document.createElement("input");
      check.type = "checkbox";
      check.checked = task.done;
      check.setAttribute("aria-label", "Complete " + task.text);
      check.onchange = () => {
        task.done = check.checked;
        daily.changed();
      };
      const label = document.createElement(task.done ? "s" : "span");
      label.textContent = task.text;
      row.append(check, label);
      button(row, "Edit", () => {
        const value = prompt("Edit task", task.text)?.trim();
        if (value) {
          task.text = value.slice(0, 240);
          daily.changed();
        }
      });
      button(row, "Remove", () => {
        tasks.splice(tasks.indexOf(task), 1);
        daily.changed();
      });
      list.append(row);
    }
  }
  form.onsubmit = (e) => {
    e.preventDefault();
    if (!input.value.trim()) return;
    daily.addTask(input.value);
    input.value = "";
    input.focus();
  };
  root.refresh = draw;
  draw();
}
