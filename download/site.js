import {createElement,ArrowUpRight,ArrowDownToLine,CirclePlay,SlidersHorizontal,BookOpen,SquareTerminal,Monitor,Sparkles,HardDrive,X,ArrowRight,Copy,RotateCcw,Maximize,Play,Pause} from "lucide";
import {appIcon} from "../art.js";
import {sky} from "../sky.js";
import {roomWalk} from "../room-walk.js";
import "./room-preview.css";
import "./demo.css";
import "./feedback.js";

const icons={external:ArrowUpRight,download:ArrowDownToLine,play:CirclePlay,sliders:SlidersHorizontal,book:BookOpen,terminal:SquareTerminal,monitor:Monitor,sparkles:Sparkles,disk:HardDrive,close:X,arrow:ArrowRight};
const $=s=>document.querySelector(s);
const make=(parent,tag,cls,text)=>{
 const node=document.createElement(tag);
 if(cls)node.className=cls;
 if(text!=null)node.textContent=text;
 parent.append(node);
 return node;
};
function button(parent,title,action,icon,show=true){
 const b=make(parent,"button","",show?title:"");
 b.ariaLabel=b.title=title;
 if(icon)b.prepend(createElement(icon));
 b.onclick=action;
 return b;
}
for(const el of document.querySelectorAll("[data-icon]"))el.replaceWith(createElement(icons[el.dataset.icon]));
for(const block of document.querySelectorAll("pre")){
 const code=block.querySelector("code");
 const copy=button(block,"Copy command",async()=>{
  try{await navigator.clipboard.writeText(code.textContent);copy.textContent="Copied"}
  catch{window.getSelection().selectAllChildren(code);copy.textContent="Selected"}
  setTimeout(()=>copy.replaceChildren(createElement(Copy)),2000);
 },Copy,false);
}
const dialog=$("#preview");
const demo=make($("#embed"),"div","demo");
const bar=make(demo,"div","demo-bar");
make(bar,"strong",null,"Orbit");
make(bar,"span",null,"Preview");
const expand=button(bar,"Expand preview",()=>location.hash="preview",Maximize,false);
const time=make(bar,"time");
const greeting=make(demo,"div","welcome");
const date=make(greeting,"div");
const hour=make(greeting,"div","hour");
make(greeting,"em",null,"Time to learn");
const tile=button(demo,"Start a focus session",()=>open("Focus"),null,false);
tile.className="timer-tile";
const caption=make(tile,"span",null,"Focus");
caption.prepend(createElement(CirclePlay));
const timer=make(tile,"b");
const nora=button(demo,"Meet Nora",()=>open("Assistant"),null,false);
nora.className="nora";
const dock=make(demo,"div","demo-dock");
const panel=make(demo,"section","demo-panel");
panel.hidden=true;
const title=make(panel,"div","demo-title");
const heading=make(title,"strong");
const close=button(title,"Close window",()=>open(null),X,false);
const pane=make(panel,"div","demo-pane");
const apps={Me:"My day","Study room":"Study room",Academy:"Academy",Notes:"Notes",Focus:"Focus",Settings:"Settings",Assistant:"Nora",Insights:"Session chart",Walk:"3D room"};
for(const [id,label] of Object.entries(apps)){
 if(id==="Insights"||id==="Walk")continue;
 const b=button(dock,label,()=>open(id),null,false);
 b.dataset.app=id;
 b.append(appIcon(id));
}
let state,active,previous,clock,flow,walkController;
const wallpapers={Night:"url("+new URL("../public/night.png",import.meta.url).href+")"};
function wallpaper(name){
 if(!wallpapers[name]){
   const canvas=document.createElement("canvas");
   sky(name,canvas,1040,650);
   wallpapers[name]="url("+canvas.toDataURL("image/jpeg",.92)+")";
 }
 return wallpapers[name];
}
function tick(){
 const now=new Date();
 const value=now.toLocaleTimeString([], {hour:"2-digit",minute:"2-digit",hour12:state.twelve});
 time.textContent=hour.textContent=value;
 date.textContent=now.toLocaleDateString([],{weekday:"long",month:"long",day:"numeric"});
 if(state.until){
  state.left=Math.max(0,Math.ceil((state.until-Date.now())/1000));
  if(!state.left){state.until=0;if(active==="Focus")open("Focus")}
 }
 timer.textContent=String(Math.floor(state.left/60)).padStart(2,"0")+":"+String(state.left%60).padStart(2,"0");
 if(active==="Focus"&&clock){
  clock.textContent=timer.textContent;
  flow.style.setProperty("--fill",100*(1-state.left/state.length)+"%");
 }
 if(active==="Insights"){
  const elapsed=Math.max(0,state.length-state.left);
  const progress=pane.querySelector('[data-timer-progress]');
  const text=pane.querySelector('[data-timer-label]');
  if(progress&&text){progress.value=elapsed;text.textContent=`${Math.floor(elapsed/60)}m ${elapsed%60}s`}
 }
}
function apply(){
 demo.dataset.mode=state.mode;
 demo.style.backgroundImage=wallpaper(state.wall);
 nora.hidden=!state.mascot;
 tick();
}
function open(id){
 walkController?.abort();walkController=null;
 if(!active&&id)previous=document.activeElement;
 active=id;panel.hidden=!id;
 for(const b of dock.children)b.setAttribute("aria-pressed",String(b.dataset.app===id));
 if(!id){previous?.focus({preventScroll:true});return}
 heading.textContent=apps[id];
 pane.replaceChildren();
 pane.scrollTop=0;
 if(id==="Settings"){
  for(const [label,key,options] of [["Theme","mode",["Light","Dark","Tide","Rose"]],["Wallpaper","wall",["Night","Fjord","Dusk","Aurora"]]]){
   make(pane,"b",null,label);
   const list=make(pane,"div","swatches");
   for(const name of options){
    const b=button(list,name,()=>{
      state[key]=name;
      apply();
      for(const other of list.children)other.setAttribute("aria-pressed",String(other===b));
    });
    b.setAttribute("aria-pressed",String(name===state[key]));
    const sample=document.createElement("span");
    if(key==="mode"){sample.dataset.mode=name;sample.textContent="Aa"}
    else sample.style.backgroundImage=wallpaper(name);
    b.prepend(sample);
   }
  }
  for(const [label,key] of [["12-hour clock","twelve"],["Show Nora","mascot"]]){
    const row=make(pane,"label","switch",label);
    const input=make(row,"input");
    input.type="checkbox";input.checked=state[key];
    input.onchange=()=>{state[key]=input.checked;apply()};
  }
 }else if(id==="Me"){
   make(pane,"b",null,"Plan a little progress");
   make(pane,"p",null,"Add a task for this preview, then choose your focus time.");
   const form=make(pane,"form","demo-task-form");
   const input=make(form,"input");
   input.ariaLabel="New preview task";input.placeholder="What would you like to study?";input.maxLength=100;
   const add=button(form,"Add task",()=>{});add.type="submit";
   form.onsubmit=e=>{
     e.preventDefault();
     const text=input.value.trim();
     if(!text||state.tasks.length>=8)return;
     state.tasks.push({text,done:false});open("Me");
   };
   const list=make(pane,"div","demo-tasks");
   for(const task of state.tasks){
     const row=make(list,"label","demo-task");
     const check=make(row,"input");check.type="checkbox";check.checked=task.done;
     check.onchange=()=>{task.done=check.checked};
     make(row,"span",null,task.text);
   }
   const controls=make(pane,"div","time-controls demo-actions");
   button(controls,"Choose focus time",()=>open("Focus"),CirclePlay);
   button(controls,"View session chart",()=>open("Insights"));
 }else if(id==="Walk"){
   walkController=new AbortController();
   const el=(parent,tag,text,cls)=>make(parent,tag,cls,text);
   const btn=(parent,label,action)=>button(parent,label,action);
   roomWalk(pane,{el,btn,signal:walkController.signal},()=>({
     scene:{Forest:"forest",Night:"dusk",Sunrise:"daylight"}[state.scene],decor:{}
   }));
   const controls=make(pane,"div","time-controls demo-actions");
   button(controls,"Back to study room",()=>open("Study room"));
 }else if(id==="Insights"){
   const complete=state.tasks.filter(t=>t.done).length;
   const remaining=state.tasks.length-complete;
   const elapsed=Math.max(0,state.length-state.left);
   make(pane,"b",null,"Your preview session");
   make(pane,"p",null,"This chart reflects only what you do in this preview. It resets when you reload.");
   const chart=make(pane,"div","demo-chart");
   for(const [label,value,total,detail] of [
     ["Completed tasks",complete,state.tasks.length,`${complete} of ${state.tasks.length}`],
     ["Tasks remaining",remaining,state.tasks.length,String(remaining)],
     ["Current timer elapsed",elapsed,state.length,`${Math.floor(elapsed/60)}m ${elapsed%60}s`],
   ]){
     const row=make(chart,"div","demo-chart-row");
     const top=make(row,"div","demo-chart-label");make(top,"span",null,label);const valueText=make(top,"strong",null,detail);
     const bar=make(row,"progress");bar.max=total||1;bar.value=value;bar.ariaLabel=label;
     if(label==="Current timer elapsed"){bar.dataset.timerProgress="";valueText.dataset.timerLabel=""}
   }
   const controls=make(pane,"div","time-controls demo-actions");
   button(controls,"Back to my day",()=>open("Me"));
 }else if(id==="Study room"){
   const room=make(pane,"div","demo-room");room.dataset.scene=state.scene;
   make(room,"small",null,"YOUR STUDY ROOM");
   make(room,"strong",null,state.goal||"A little space to focus.");
   make(room,"span",null,Math.floor(state.left/60)+" min ready · "+state.tasks.filter(t=>t.done).length+" tasks complete");
   const goal=make(pane,"input","demo-goal");
   goal.ariaLabel="Preview study goal";goal.placeholder="What are you working on?";goal.maxLength=80;goal.value=state.goal;
   goal.oninput=()=>{state.goal=goal.value;room.querySelector("strong").textContent=state.goal||"A little space to focus."};
   const scenes=make(pane,"div","demo-scenes");scenes.setAttribute("role","group");scenes.ariaLabel="Study room scene";
   for(const scene of ["Forest","Night","Sunrise"]){
     const choice=button(scenes,scene,()=>{state.scene=scene;room.dataset.scene=scene;for(const b of scenes.children)b.setAttribute("aria-pressed",String(b===choice))});
     choice.setAttribute("aria-pressed",String(scene===state.scene));
   }
   const controls=make(pane,"div","time-controls demo-actions");
   button(controls,"Choose focus time",()=>open("Focus"),CirclePlay);
   button(controls,"Walk in 3D",()=>open("Walk"),Maximize);
 }else if(id==="Academy"){
   make(pane,"b",null,"A first step with Linux");
   make(pane,"p",null,"A filesystem organizes files into directories. The pwd command prints the directory you are currently in.");
   const example=make(pane,"code","demo-example","$ pwd\n/home/orbit");
   example.setAttribute("aria-label","Example output");
   make(pane,"p",null,"Try writing a goal for your first Linux session. The desktop Academy has lessons and real checks inside Linux.");
   const controls=make(pane,"div","time-controls demo-actions");
   button(controls,"Write a note",()=>open("Notes"),BookOpen);
 }else if(id==="Notes"){
   const area=make(pane,"textarea");
   area.ariaLabel="Preview note";area.placeholder="What do you want to learn today?";
   area.value=state.note;
   area.oninput=()=>state.note=area.value;
   make(pane,"small",null,"This note lasts until you reset or reload the preview.");
 }else if(id==="Focus"){
   flow=make(pane,"div","dial");
   clock=make(flow,"strong");
   tick();
   const controls=make(pane,"div","time-controls");
   button(controls,state.until?"Pause":"Start",()=>{
     if(!state.left)state.left=state.length;
     state.until=state.until?0:Date.now()+state.left*1000;
     open("Focus");
   },state.until?Pause:Play);
   button(controls,"Reset timer",()=>{state.left=state.length;state.until=0;open("Focus")},RotateCcw,false);
   for(const n of [5,15,25,50])button(controls,n+" min",()=>{state.length=state.left=n*60;state.until=0;open("Focus")});
 }else{
   const avatar=make(pane,"div","avatar");
   make(avatar,"strong",null,"Hi, I’m Nora.");
   make(pane,"p",null,"On Windows I can open apps, find lessons and help you study. Try a timer or write a note here.");
   const row=make(pane,"div","time-controls");
   button(row,"Take a note",()=>open("Notes"),BookOpen);
   button(row,"Focus",()=>open("Focus"),CirclePlay);
 }
 close.focus({preventScroll:true});
}
function reset(){
 state={mode:"Light",wall:"Night",twelve:false,mascot:true,note:"",tasks:[],goal:"",scene:"Forest",until:0,left:1500,length:1500};
 open(null);apply();
}
reset();setInterval(tick,1000);
$("#customize").onclick=()=>open("Settings");
$("#reset").onclick=reset;
function exit(){history.replaceState(null,"",location.pathname+location.search);route()}
$("#exit").onclick=exit;
dialog.oncancel=e=>{e.preventDefault();if(active)open(null);else exit()};
function route(){
 const hash=location.hash.slice(1);
 if(hash==="preview"){
  $("#expanded").append(demo);
  expand.hidden=true;
  if(!dialog.open)dialog.showModal();
 }else{
  if(dialog.open){dialog.close();$("#embed").append(demo);expand.hidden=false;$(".try").focus({preventScroll:true})}
  const section=document.getElementById(hash);
  if(!section&&!document.body.dataset.page){
   const legacy={requirements:"requirements",install:"setup",sizing:"setup",guide:"setup",first:"setup",browser:"setup",linux:"setup",nora:"setup",media:"setup",backup:"setup",architecture:"developers",developers:"developers"};
   if(legacy[hash]){location.replace(`./${legacy[hash]}.html#${hash}`);return}
  }
  if(section?.tagName==="DETAILS"){section.open=true;section.scrollIntoView()}
 }
}
window.addEventListener("hashchange",route);
window.addEventListener("keydown",e=>{if(e.key==="Escape"&&!dialog.open&&active)open(null)});
route();

const setups = {
  4:["512 MiB","Below the recommended 8 GB. Try the web preview first. For local shell and Python, use Server at 512 MiB, reduce effects and leave the model off. Graphical Linux apps need at least 1024 MiB."],
  8:[$("#suggested")?.textContent||"1024 MiB",$("#recommend")?.textContent||"Choose Server in Settings → System."],
  16:["2048 MiB","Choose Server in Settings → System for up to three Linux windows. Try 4096 MiB for larger projects if your PC has enough free memory. Nora and browser tabs use separate host memory."],
};
const memoryButtons = document.querySelectorAll("[data-gb]");
for (const b of memoryButtons) {
  b.setAttribute("aria-pressed",String(b.dataset.gb==="8"));
  b.onclick=()=>{
    for (const item of memoryButtons) item.setAttribute("aria-pressed",String(item===b));
    const [ram,details]=setups[b.dataset.gb];
    $("#suggested").textContent=ram;
    $("#recommend").textContent=details;
    const total=Number(b.dataset.gb),guest=parseInt(ram,10)/1024;
    $("#guest-share").style.width=100*guest/total+"%";
    $(".allocation-bar").setAttribute("aria-label",`Guest ${guest} GiB of ${total} GiB`);
    $("#allocation-text").textContent=`${guest} GiB guest · ${total-guest} GiB for Windows and other apps`;
  };
}

// The homepage uses the same painter as the room. No second app or network session.
const tour=document.querySelector(".room-tour");
if(tour&&!document.body.dataset.page){
  let paint;
  async function selectScene(option){
    const room=option.dataset.room;
    for(const b of tour.querySelectorAll("button"))b.setAttribute("aria-pressed",String(b===option));
    const link=tour.querySelector("#tour-visit");
    link.href="./room.html?room="+room;
    link.textContent="Enter "+option.textContent+" →";
    tour.querySelector("#tour-title").textContent=option.textContent;
    const {draw,landscape}=await (paint??=import("./pixel.js"));
    if(option.getAttribute("aria-pressed")!=="true")return;
    landscape(tour.querySelector("#tour-sky"),room);
    draw(tour.querySelector("#tour-art"),{room,character:"nova",item:room==="loft"?"desk":"none"});
  }
  const watcher=new IntersectionObserver(entries=>{
    if(entries.some(entry=>entry.isIntersecting)){
      watcher.disconnect();
      selectScene(tour.querySelector("[aria-pressed=true]"));
    }
  },{rootMargin:"300px"});
  watcher.observe(tour);
  for(const b of tour.querySelectorAll("button"))b.onclick=()=>selectScene(b);
}
