import { roomPeer } from "../room-peer.js";
import "./room.css";

const $ = (id) => document.getElementById(id);
const key = "orbit-room-web-v1";
const rooms = [
  {id:"loft",name:"Lakeside loft",detail:"Book nook above the valley"},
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
rooms.push({id:"snow",name:"Snow lodge",detail:"Read beside the hearth"},{id:"train",name:"City sleeper",detail:"Evening lights on the rails"});
characters.push({id:"sky",name:"Sky",detail:"Headphones and a hoodie"},{id:"ember",name:"Ember",detail:"Scarf and reading glasses"});
rooms.push({id:"dorm",name:"Dorm",detail:"A bed by the window",price:15},{id:"tea",name:"Tea house",detail:"A golden reading nook",price:40});
rooms.push({id:"observatory",name:"Observatory",detail:"A telescope under the stars"},{id:"harbor",name:"Harbor studio",detail:"A waterside desk with sailboats"});
characters.push({id:"iris",name:"Iris",detail:"Violet and starlight",price:25});
const todayKey = (date = new Date()) => [date.getFullYear(), date.getMonth() + 1, date.getDate()].join("-");
function load() {
  try {
    const value = JSON.parse(localStorage.getItem(key) || "{}");
    return {
      quiet:value.quiet===true,stages:value.stages||{},mission:value.mission,
      owned:Array.isArray(value.owned)?value.owned:[],
      coins:Number.isFinite(value.coins)?value.coins:undefined,
      pet:value.pet,item:value.item,position:Array.isArray(value.position)?value.position:undefined,
      room: rooms.some(r => r.id === value.room) ? value.room : "loft",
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
state.stages??={};
function save(){
  try{localStorage.setItem(key,JSON.stringify(state));return true}
  catch{alert("Browser storage is full or unavailable. This change could not be saved.");return false}
}
const format = (seconds) => String(Math.floor(seconds/60)).padStart(2,"0") + ":" + String(seconds%60).padStart(2,"0");
const remaining = () => state.until ? Math.max(0, Math.ceil((state.until-Date.now())/1000)) : state.remaining;
const active = () => state.until > Date.now();

import {draw,drawActor,landscape,sprite} from "./pixel.js";
import {createIcons,House,UserRound,ScrollText,ChartColumn,Users,Coins,Timer,RotateCcw,Type,Sticker,Film,Image} from "lucide";
createIcons({nameAttr:"data-icon",icons:{House,UserRound,ScrollText,ChartColumn,Users,Coins,Timer,RotateCcw,Type,Sticker,Film,Image}});
for(const panel of document.querySelectorAll("dialog")){
  const close=document.createElement("button");
  close.className="close";close.ariaLabel="Close";close.textContent="×";
  close.onclick=()=>panel.close();panel.prepend(close);
}
for(const button of document.querySelectorAll("[data-open]")) button.onclick=()=>{
  if(button.dataset.open==="friends")document.querySelector("#partner details").open=true;
  $(button.dataset.open).showModal();
  if(button.dataset.open==="progress")paintProgress();
};
const catalog={room:rooms,character:characters,pet:[{id:"none",name:"Solo"},{id:"cat",name:"Ginger",detail:"A quiet study buddy"}],
  item:[{id:"none",name:"Clear floor"},{id:"desk",name:"Writing desk"},{id:"fern",name:"Fern",price:10}]};
state.owned??=[];
state.coins??=state.sessions.reduce((sum,s)=>sum+s.minutes,0);
state.pet??="none"; state.item??=state.room==="loft"?"desk":"none";
const visit=new URL(location.href);
const choice=rooms.find(r=>r.id===visit.searchParams.get("room")&&!r.price);
if(choice){
  state.room=choice.id;
  state.item=choice.id==="loft"?"desk":"none";
  visit.searchParams.delete("room");history.replaceState(null,"",visit);
  save();
}
function setQuiet(){
  document.body.classList.toggle("quiet",!!state.quiet);
  $("quiet").textContent=state.quiet?"Show tools":"Hide tools";
  $("quiet").setAttribute("aria-pressed",String(!!state.quiet));
}
setQuiet();
$("quiet").onclick=()=>{state.quiet=!state.quiet;setQuiet();save()};
$("viewName").onclick=()=>picker("room");
let backdrop,decorKey,moveSave;
const base=document.createElement("canvas");
base.width=300;base.height=220;
function paintActor(){
  const c=$("character").getContext("2d");
  c.clearRect(0,0,300,220);
  c.drawImage(base,0,0);
  drawActor(c,state.character,state.position);
}
window.addEventListener("pagehide",()=>{if(moveSave){clearTimeout(moveSave);save()}});

function paintRoom(){
  $("scene").dataset.room=state.room;
  $("viewName").textContent=rooms.find(r=>r.id===state.room).name;
  $("character").dataset.character=state.character;
  $("coins").textContent=state.coins;
  if(backdrop!==state.room){
    backdrop=state.room;landscape($("sky"),backdrop);
  }
  const key=[state.room,state.item,state.pet].join("/");
  if(decorKey!==key){
    decorKey=key;
    draw(base,{...state,character:null});
  }
  paintActor();
  $("room-notes").replaceChildren();
  state.notes.forEach((note,index)=>{
    const card=document.createElement("button");
    card.className="room-note";card.title="Remove decoration";
    if(/^data:image\/(gif|png|jpeg|webp);base64,/.test(note)){
      const img=document.createElement("img");img.src=note;img.alt="Room decoration";card.append(img);
    }else card.textContent=note;
    card.onclick=()=>{state.notes.splice(index,1);save();paintRoom()};
    $("room-notes").append(card);
  });
}
function move(x,y){
  x=Math.round(Math.max(60,Math.min(240,x)));
  const inset=Math.abs(x-150)/2;
  state.position=[x,Math.round(Math.max(99+inset,Math.min(204-inset,y)))];
  paintActor();
  clearTimeout(moveSave);
  moveSave=setTimeout(()=>{moveSave=null;save()},120);
}
$("character").onclick=e=>{
  const b=e.target.getBoundingClientRect();
  move((e.clientX-b.x)*300/b.width,(e.clientY-b.y)*220/b.height);
};
$("character").onkeydown=e=>{
  const dir={ArrowLeft:[-8,0],ArrowRight:[8,0],ArrowDown:[0,5],ArrowUp:[0,-5]}[e.key];
  if(dir){e.preventDefault();const [x,y]=state.position||[151,162];move(x+dir[0],y+dir[1])}
};
function picker(kind,filter="All"){
  $("picker-title").textContent="Customise";
  $("tabs").replaceChildren();
  for(const k of Object.keys(catalog)){
    const tab=document.createElement("button");tab.textContent=k+"s";
    tab.setAttribute("aria-pressed",String(k===kind));tab.onclick=()=>picker(k);
    $("tabs").append(tab);
  }
  $("picker-kind").textContent=state.coins+" coins · Earn one per completed focus minute";
  $("filters").replaceChildren();
  for(const label of ["All","Owned","Free","Unlockable"]){
    const option=document.createElement("button");
    option.textContent=label;
    option.setAttribute("aria-pressed",String(filter===label));
    option.onclick=()=>picker(kind,label);$("filters").append(option);
  }
  $("picker-list").replaceChildren();
  for(const item of catalog[kind]){
    const price=state.owned.includes(item.id)?0:item.price||0;
    if((filter==="Free"&&item.price)||(filter==="Owned"&&price)||(filter==="Unlockable"&&!price))continue;
    const button=document.createElement("button");
    button.className="picker-card";
    button.setAttribute("aria-pressed",String(state[kind]===item.id));
    button.innerHTML="<canvas width='300' height='220'></canvas><strong></strong><small></small><b></b>";
    const art=button.firstChild;
    if(kind==="character")sprite(art.getContext("2d"),item.id,150,200,5);
    else draw(art,{room:kind==="room"?item.id:"sunroom",item:item.id==="loft"?"desk":"none",[kind]:item.id});
    button.querySelector("strong").textContent=item.name;
    button.querySelector("small").textContent=item.detail||"";
    button.lastChild.textContent=state[kind]===item.id?"Active":price?price+" coins":item.price?"Owned":"Free";
    button.disabled=price>state.coins;
    button.onclick=()=>{
      if(price){
        if(!confirm("Unlock "+item.name+" for "+price+" coins?"))return;
        state.coins-=price;state.owned.push(item.id);
      }
      if(kind==="room"&&item.id==="loft"&&state.item==="none")state.item="desk";
      state[kind]=item.id;save();paintRoom();$("picker").close();
    };
    $("picker-list").append(button);
  }
  if(!$("picker-list").children.length)$("picker-list").textContent="You own everything in this category.";
  if(!$("picker").open)$("picker").showModal();
}
$("rooms-button").onclick=()=>picker("room");
$("character-button").onclick=()=>picker("character");
function decorate(value){
  if(!value)return;
  if(state.notes.length>=6)return alert("Tap a decoration to remove it first. Six fit in this room.");
  state.notes.push(value);
  if(!save())state.notes.pop();
  paintRoom();
}
$("note-button").onclick=()=>{$("note").showModal();$("reminder").focus()};
$("pin").onsubmit=e=>{
  e.preventDefault();
  const text=$("reminder").value.trim();
  if(text){decorate(text);$("note").close();e.target.reset()}
};
$("stickers").onclick=()=>$("decor").showModal();
import {board,stampPicker} from "./board.js";
import {pathsPanel} from "./paths.js";
board();
stampPicker($("stamps"),stamp=>{$("decor").close();decorate(stamp)});
const finishStage=pathsPanel(state,save,paintTimer);
for(const k of ["gif","image"])$(k).onclick=()=>{
  $("upload").accept=k==="gif"?"image/gif":"image/png,image/jpeg,image/webp";$("upload").click();
};
$("upload").onchange=e=>{
  const file=e.target.files[0];e.target.value="";
  if(!file)return;
  if(!e.target.accept.split(",").includes(file.type)||file.size>400000)return alert("Choose a matching image under 400 KB.");
  const reader=new FileReader();reader.onload=()=>decorate(reader.result);reader.readAsDataURL(file);
};
function paintTasks() {
  const current = state.tasks.filter(t => t.date === todayKey());
  $("task-count").textContent = current.filter(t => t.done).length + " / " + current.length;
  $("challenges").replaceChildren();
  for(const [goal,done] of [["Complete a quest",current.some(t=>t.done)],["Finish a focus session",minutesFor(todayKey())>0],["Study for an hour",minutesFor(todayKey())>=60]]){
    const line=document.createElement("p");line.textContent=(done?"✓ ":"○ ")+goal;$("challenges").append(line);
  }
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
  $("clock").textContent=new Date().toLocaleTimeString("en-US");
  if(!state.until&&paintTimer.idle===left)return;
  paintTimer.idle=state.until?null:left;
  $("focus-goal").readOnly=!!state.mission;
  $("timer").textContent=format(left);
  const status=active() ? (state.goal||"Focus in progress") : state.remaining<state.minutes*60?"Paused · resume when ready":"Tap the timer to set a goal";
  if($("status").textContent!==status)$("status").textContent=status;
  $("timer-toggle").textContent = active() ? "Pause focus" : state.remaining<state.minutes*60?"Resume focus":"Start focus";
  $("timer-help").textContent = active() ? (state.goal || "Stay with your task.") : "A little progress adds up.";
  for (const button of document.querySelectorAll("[data-minutes]")) {
    button.setAttribute("aria-pressed",String(Number(button.dataset.minutes)===state.minutes));
    button.disabled = active()||!!state.mission;
  }
  if (state.until && !left) {
    const finish=state.until;
    state.until = 0; state.remaining = state.minutes * 60;
    state.coins+=state.minutes;finishStage();
    state.sessions.push({date:todayKey(new Date(finish)),minutes:state.minutes,goal:state.goal,at:finish});
    state.sessions=state.sessions.slice(-365);indexHistory();save();
    paintRoom();paintTasks();paintProgress();
    $("status").textContent = "Session complete · well done";
    $("timer").textContent = format(state.remaining);
    $("timer-toggle").textContent="Start focus";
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
$("timer-reset").onclick = () => { state.mission=null;state.until = 0; state.remaining = state.minutes*60; save(); paintTimer(); };

const totalsByDay=new Map();
function indexHistory(){
  totalsByDay.clear();
  for(const s of state.sessions)totalsByDay.set(s.date,(totalsByDay.get(s.date)||0)+s.minutes);
}
indexHistory();
const minutesFor=day=>totalsByDay.get(day)||0;
let historyKey;
function paintProgress() {
  const key=todayKey()+"/"+state.sessions.at(-1)?.at;
  if(!$("progress").open||historyKey===key)return;
  historyKey=key;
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
  const totals=Array.from({length:4},(_,i)=>days.slice(i*7,i*7+7).reduce((n,d)=>n+minutesFor(todayKey(d)),0));
  $("weeks").replaceChildren();
  totals.forEach((total,i)=>{
    const bar=document.createElement("div");bar.className="week-column";
    bar.innerHTML="<strong></strong><span></span><small></small>";
    bar.firstChild.textContent=total+"m";
    bar.children[1].style.height=Math.max(3,100*total/Math.max(1,...totals))+"px";
    bar.lastChild.textContent=days[i*7].toLocaleDateString([],{month:"short",day:"numeric"});
    $("weeks").append(bar);
  });
  $("day-info").textContent="28 days · "+totals.reduce((a,b)=>a+b,0)+" min · Tap a square for daily totals";
  for(let i=364;i>=0;i--){
    const date=new Date();date.setDate(date.getDate()-i);
    const value=minutesFor(todayKey(date)), cell=document.createElement("span");
    cell.className="heat-cell"; cell.dataset.level=String(Math.min(4,Math.ceil(value/25)));
    cell.title=date.toLocaleDateString()+" · "+value+" min";
    cell.ariaLabel=cell.title;
    cell.onclick=()=>{$("day-info").textContent=cell.title};
    cell.onpointerenter=cell.onclick;
    $("heatmap").append(cell);
  }
  for (const session of [...state.sessions].reverse()) {
    const li=document.createElement("li");
    li.textContent=session.minutes+" min · "+(session.goal||"Focus session")+" · "+session.date+" · +"+session.minutes+" coins · +"+session.minutes*5+" XP";
    $("history").append(li);
  }
  if (!state.sessions.length) { const li=document.createElement("li");li.textContent="Your first completed session will appear here."; $("history").append(li); }
}
const host=$("partner");
const el=(parent,tag,text,cls)=>{const node=document.createElement(tag);if(text!=null)node.textContent=text;if(cls)node.className=cls;parent.append(node);return node};
const btn=(parent,label,action,icon,cls)=>{const node=el(parent,"button",label,cls);node.type="button";node.onclick=action;return node};
roomPeer(host,{el,btn,signal:new AbortController().signal,notice:message=>{ $("status").textContent=message; },focusMinutes:()=>minutesFor(todayKey())});
paintRoom();paintTasks();paintProgress();paintTimer();
import {circle} from "./circle.js";
const updateCircle=circle(()=>({character:state.character,room:state.room,active:active(),minutes:minutesFor(todayKey())}));
let lastDay=todayKey();
setInterval(()=>{
  updateCircle();
  if(lastDay!==todayKey()){lastDay=todayKey();paintTasks();paintProgress()}
  paintTimer();
},1000);
