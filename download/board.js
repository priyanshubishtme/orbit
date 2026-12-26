import "./board.css";
const $=id=>document.getElementById(id);
const action=(root,name,handler)=>{
  const button=document.createElement("button");button.textContent=name;
  button.type="button";button.onclick=handler;root.append(button);return button;
};
const stickers={
  Study:["📚","📓","✏️","🧠","🎓","🧪","🔭","💻","📌","📐","🧩","💡"],
  Nature:["🌱","🌻","🌙","⭐","🪐","🍓","🐸","🦋","🐈","🌈","🌵","🏔️"],
  Rewards:["🏆","💎","🔥","🎯","🥇","🚀","💪","💛","💯","🎉","🍵","🎧"]
};
export function stampPicker(root,choose){
  for(const [group,items] of Object.entries(stickers)){
    const title=document.createElement("h3");title.textContent=group;root.append(title);
    for(const stamp of items)action(root,stamp,()=>choose(stamp));
  }
}
export function board(){
  let opening,items=[],selected,drag;
  const wall=$("wall");
  const update=text=>$("boardStatus").textContent=text;
  function db(){
    return opening??=new Promise((resolve,reject)=>{
      const request=indexedDB.open("orbit-vision",1);
      request.onupgradeneeded=()=>request.result.createObjectStore("pins",{keyPath:"id"});
      request.onsuccess=()=>resolve(request.result);request.onerror=reject;
    });
  }
  async function persist(pin,remove=false){
    try{
      const store=(await db()).transaction("pins","readwrite").objectStore("pins");
      const request=remove?store.delete(pin.id):store.put(pin);
      store.transaction.oncomplete=()=>update("Saved on this device");
      store.transaction.onabort=()=>update("Save failed. Check browser storage.");
    }catch{update("Could not save to this browser.")}
  }
  function select(id){
    selected=items.find(v=>v.id===id);
    for(const pin of wall.children)pin.classList.toggle("selected",pin.id===id);
    $("editPin").hidden=!selected;
    $("renamePin").hidden=!!selected?.image;
  }
  function place(pin,el){
    el.style.left=pin.x+"%";el.style.top=pin.y+"%";el.style.width=pin.size+"%";
    el.style.background=pin.color;
  }
  function paint(pin){
    const el=action(wall,pin.text,()=>select(pin.id));el.id=pin.id;
    if(pin.image){
      const image=document.createElement("img");image.draggable=false;
      image.src=pin.image;image.alt="Vision board image";el.append(image);
    }
    place(pin,el);
    el.onpointerdown=e=>{
      select(pin.id);el.setPointerCapture(e.pointerId);
      drag={x:e.clientX,y:e.clientY,a:pin.x,b:pin.y};
    };
    el.onpointermove=e=>{
      if(!drag||!el.hasPointerCapture(e.pointerId))return;
      pin.x=Math.max(0,Math.min(100-pin.size,drag.a+100*(e.clientX-drag.x)/wall.clientWidth));
      pin.y=Math.max(0,Math.min(72,drag.b+100*(e.clientY-drag.y)/wall.clientHeight));
      place(pin,el);
    };
    el.onlostpointercapture=()=>{drag=null;persist(pin)};
  }
  function add(text,image){
    if(items.length>=24)return update("Remove a pin to make space. This board holds 24.");
    if(!text&&!image)return;
    const n=items.length,pin={id:crypto.randomUUID(),text,image,x:3+24*(n%4),y:4+30*(Math.floor(n/4)%3),size:22,color:["#ffed9e","#ffd2cb","#d2ece4","#e7dcff"][n%4]};
    items.push(pin);paint(pin);select(pin.id);persist(pin);
  }
  $("boardOpen").onclick=async()=>{
    $("vision").showModal();
    if(opening)return;
    try{
      const request=(await db()).transaction("pins").objectStore("pins").getAll();
      request.onsuccess=()=>{items=request.result;items.forEach(paint);$("boardTools").disabled=false};
      request.onerror=()=>update("Cannot load this board.");
    }catch{update("Allow browser storage to use the board.")}
  };
  $("addPin").onclick=()=>add(prompt("What are you working towards?")?.trim().slice(0,100));
  $("renamePin").onclick=()=>{
    const value=prompt("Update your goal",selected.text)?.trim().slice(0,100);
    if(value){selected.text=value;$(selected.id).textContent=value;persist(selected)}
  };
  $("deletePin").onclick=()=>{
    $(selected.id).remove();items=items.filter(p=>p!==selected);persist(selected,true);select(null);
  };
  $("sizePin").onclick=()=>{
    selected.size=selected.size===22?37:selected.size===37?16:22;
    selected.x=Math.min(selected.x,100-selected.size);place(selected,$(selected.id));persist(selected);
  };
  $("pinFile").onchange=e=>{
    const file=e.target.files[0];e.target.value="";
    if(!file)return;
    if(!/^image\/(jpeg|gif|png|webp)$/.test(file.type)||file.size>1500000)return update("Use a PNG, JPEG, GIF or WebP under 1.5 MB.");
    const reader=new FileReader();reader.onload=()=>add("",reader.result);reader.readAsDataURL(file);
  };
  $("artPin").onclick=()=>$("pinFile").click();
  stampPicker($("boardStamps"),stamp=>{add(stamp);$("boardStamps").parentElement.open=false});
}
