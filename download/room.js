import { roomPeer } from "../room-peer.js";
import "./room.css";

const $ = (id) => document.getElementById(id);
const key = "orbit-room-web-v1";
const rooms = [
  { id: "sunroom", name: "Sunroom", detail: "A warm desk by the window", icon: "☀" },
  { id: "library", name: "Library", detail: "Quiet shelves and evening light", icon: "▤" },
  { id: "garden", name: "Garden", detail: "A green place to think", icon: "✳" },
  { id: "night", name: "Night studio", detail: "A calm room after dark", icon: "☾" },
];
const characters = [
  { id: "nova", name: "Nova", detail: "Curious and ready to begin", color: "#415a9d" },
  { id: "sol", name: "Sol", detail: "Keeps a steady pace", color: "#a75643" },
  { id: "moss", name: "Moss", detail: "Finds the quiet corner", color: "#407356" },
];
const todayKey = (date = new Date()) => [date.getFullYear(), date.getMonth() + 1, date.getDate()].join("-");
function load() {
  try {
    const value = JSON.parse(localStorage.getItem(key) || "{}");
    return {
      room: rooms.some(r => r.id === value.room) ? value.room : "sunroom",
      character: characters.some(c => c.id === value.character) ? value.character : "nova",
      goal: typeof value.goal === "string" ? value.goal.slice(0, 100) : "",
      notes: Array.isArray(value.notes) ? value.notes.filter(n => typeof n === "string").slice(0, 6) : [],
      tasks: Array.isArray(value.tasks) ? value.tasks.filter(t => t && typeof t.text === "string").slice(-40) : [],
      sessions: Array.isArray(value.sessions) ? value.sessions.filter(s => s && typeof s.date === "string" && Number.isFinite(s.minutes)).slice(-365) : [],
      minutes: [15,25,50].includes(value.minutes) ? value.minutes : 25,
      remaining: Number.isFinite(value.remaining) ? Math.max(1, value.remaining) : 1500,
      until: Number.isFinite(value.until) ? value.until : 0,
    };
  } catch { return { room:"sunroom", character:"nova", goal:"", notes:[], tasks:[], sessions:[], minutes:25, remaining:1500, until:0 }; }
}
const state = load();
const save = () => localStorage.setItem(key, JSON.stringify(state));
const escapeText = (value) => { const span = document.createElement("span"); span.textContent = value; return span.innerHTML; };
const format = (seconds) => String(Math.floor(seconds/60)).padStart(2,"0") + ":" + String(seconds%60).padStart(2,"0");
const remaining = () => state.until ? Math.max(0, Math.ceil((state.until-Date.now())/1000)) : state.remaining;
const active = () => state.until > Date.now();

function paintRoom() {
  const room = rooms.find(r => r.id === state.room);
  const character = characters.find(c => c.id === state.character);
  $("scene").dataset.room = room.id;
  $("character").dataset.character = character.id;
  $("character").style.setProperty("--shirt", character.color);
  $("room-label").textContent = room.name;
  $("character-label").textContent = character.name;
  $("scene-title").textContent = room.name;
  $("room-notes").replaceChildren();
  state.notes.forEach((note, index) => {
    const card = document.createElement("div");
    card.className = "room-note";
    card.innerHTML = "<span></span><button type='button' aria-label='Remove room note'>✕</button>";
    card.querySelector("span").textContent = note;
    card.querySelector("button").onclick = () => { state.notes.splice(index,1); save(); paintRoom(); };
    $("room-notes").append(card);
  });
}
function picker(kind) {
  const items = kind === "rooms" ? rooms : characters;
  $("picker-kind").textContent = kind === "rooms" ? "CHANGE THE VIEW" : "A COMPANION FOR THE DAY";
  $("picker-title").textContent = kind === "rooms" ? "Choose your room" : "Choose your character";
  $("picker-list").replaceChildren();
  for (const item of items) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "picker-card";
    button.setAttribute("aria-pressed", String(state[kind === "rooms" ? "room" : "character"] === item.id));
    button.innerHTML = "<span class='picker-art'></span><strong></strong><small></small>";
    button.querySelector(".picker-art").textContent = item.icon || "●";
    button.querySelector(".picker-art").style.setProperty("--swatch", item.color || ({sunroom:"#deae62",library:"#5b6c88",garden:"#6d9b74",night:"#4c517b"}[item.id]));
    button.querySelector("strong").textContent = item.name;
    button.querySelector("small").textContent = item.detail;
    button.onclick = () => {
      state[kind === "rooms" ? "room" : "character"] = item.id;
      save(); paintRoom(); $("picker").close();
    };
    $("picker-list").append(button);
  }
  $("picker").showModal();
}
$("rooms-button").onclick = () => picker("rooms");
$("character-button").onclick = () => picker("characters");
$("note-button").onclick = () => {
  if (state.notes.length >= 6) return alert("Keep up to six room notes. Remove one before adding another.");
  const note = prompt("A short reminder for your room");
  if (note?.trim()) { state.notes.push(note.trim().slice(0, 80)); save(); paintRoom(); }
};

function paintTasks() {
  const current = state.tasks.filter(t => t.date === todayKey());
  $("task-count").textContent = current.filter(t => t.done).length + " / " + current.length;
  $("tasks").replaceChildren();
  if (!current.length) {
    const li = document.createElement("li"); li.textContent = "Add one small thing you can finish today."; $("tasks").append(li);
  }
  for (const task of current) {
    const li = document.createElement("li");
    li.className = task.done ? "done" : "";
    const check = document.createElement("input"); check.type = "checkbox"; check.checked = !!task.done;
    check.ariaLabel = "Complete " + task.text;
    check.onchange = () => { task.done = check.checked; save(); paintTasks(); };
    const text = document.createElement("span"); text.textContent = task.text;
    const remove = document.createElement("button"); remove.textContent = "✕"; remove.ariaLabel = "Remove " + task.text;
    remove.onclick = () => { state.tasks = state.tasks.filter(t => t !== task); save(); paintTasks(); };
    li.append(check,text,remove); $("tasks").append(li);
  }
}
$("task-form").onsubmit = event => {
  event.preventDefault();
  const input = $("task-input"), text = input.value.trim();
  if (!text) return;
  state.tasks.push({date:todayKey(),text:text.slice(0,120),done:false});
  state.tasks = state.tasks.slice(-40); input.value = ""; save(); paintTasks();
};
$("focus-goal").value = state.goal;
$("focus-goal").oninput = event => { state.goal = event.target.value; save(); };

function paintTimer() {
  const left = remaining();
  $("timer").textContent = $("clock").textContent = format(left);
  $("status").textContent = active() ? "Focus in progress" : "Ready for a session";
  $("timer-toggle").textContent = active() ? "Pause focus" : "Start focus";
  $("timer-help").textContent = active() ? (state.goal || "Stay with your task.") : "A little progress adds up.";
  for (const button of document.querySelectorAll("[data-minutes]")) {
    button.setAttribute("aria-pressed",String(Number(button.dataset.minutes)===state.minutes));
    button.disabled = active();
  }
  if (state.until && !left) {
    state.until = 0; state.remaining = state.minutes * 60;
    state.sessions.push({date:todayKey(),minutes:state.minutes,goal:state.goal,at:Date.now()});
    state.sessions = state.sessions.slice(-365); save(); paintProgress();
    $("status").textContent = "Session complete · well done";
    $("timer").textContent = $("clock").textContent = format(state.remaining);
  }
}
for (const button of document.querySelectorAll("[data-minutes]")) button.onclick = () => {
  state.minutes = Number(button.dataset.minutes); state.remaining = state.minutes*60;
  save(); paintTimer();
};
$("timer-toggle").onclick = () => {
  if (active()) { state.remaining = remaining(); state.until = 0; }
  else state.until = Date.now() + remaining()*1000;
  save(); paintTimer();
};
$("timer-reset").onclick = () => { state.until = 0; state.remaining = state.minutes*60; save(); paintTimer(); };

const minutesFor = (day) => state.sessions.filter(s => s.date === day).reduce((sum,s)=>sum+s.minutes,0);
function paintProgress() {
  const days = Array.from({length:28},(_,i) => { const d=new Date(); d.setDate(d.getDate()-(27-i)); return d; });
  const recent = days.slice(-7);
  const today = minutesFor(todayKey()), week = recent.reduce((sum,d)=>sum+minutesFor(todayKey(d)),0);
  $("today-time").textContent = today + " min"; $("week-time").textContent = week + " min";
  $("session-count").textContent = state.sessions.length;
  let streak=0; const d=new Date();
  if (!today) d.setDate(d.getDate()-1);
  for (let i=0;i<365 && minutesFor(todayKey(d))>0;i++,d.setDate(d.getDate()-1)) streak++;
  $("streak").textContent = streak;
  $("week-chart").replaceChildren(); $("heatmap").replaceChildren(); $("history").replaceChildren();
  const max=Math.max(15,...recent.map(d=>minutesFor(todayKey(d))));
  for (const date of recent) {
    const value=minutesFor(todayKey(date)), column=document.createElement("div");
    column.className="week-column";
    column.innerHTML="<strong></strong><span></span><small></small>";
    column.querySelector("strong").textContent=value ? value+"m" : "—";
    column.querySelector("span").style.height=Math.max(3,Math.round(value/max*100))+"%";
    column.querySelector("small").textContent=date.toLocaleDateString([],{weekday:"short"});
    $("week-chart").append(column);
  }
  for (const date of days) {
    const value=minutesFor(todayKey(date)), cell=document.createElement("span");
    cell.className="heat-cell"; cell.dataset.level=String(Math.min(4,Math.ceil(value/25)));
    cell.title=date.toLocaleDateString()+" · "+value+" min";
    cell.ariaLabel=cell.title;
    $("heatmap").append(cell);
  }
  for (const session of [...state.sessions].reverse().slice(0,6)) {
    const li=document.createElement("li");
    li.textContent=session.minutes+" min · "+(session.goal||"Focus session")+" · "+session.date;
    $("history").append(li);
  }
  if (!state.sessions.length) { const li=document.createElement("li");li.textContent="Your first completed session will appear here."; $("history").append(li); }
}
const host=$("partner");
const el=(parent,tag,text,cls)=>{const node=document.createElement(tag);if(text!=null)node.textContent=text;if(cls)node.className=cls;parent.append(node);return node};
const btn=(parent,label,action,icon,cls)=>{const node=el(parent,"button",label,cls);node.type="button";node.onclick=action;return node};
roomPeer(host,{el,btn,signal:new AbortController().signal,notice:message=>{ $("status").textContent=message; },focusMinutes:()=>minutesFor(todayKey())});
paintRoom();paintTasks();paintProgress();paintTimer();
setInterval(paintTimer,1000);
