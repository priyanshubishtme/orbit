import {draw} from "./pixel.js";
import "./circle.css";

const $=id=>document.getElementById(id);
const clean=(s,n)=>typeof s==="string"?s.trim().slice(0,n):"";
const valid=id=>typeof id==="string"&&/^orbit-[a-f0-9]{12}$/.test(id);
const randomId=()=>"orbit-"+crypto.randomUUID().replaceAll("-","").slice(0,12);
const act=(root,text,fn)=>{
  const b=document.createElement("button");
  b.type="button";b.textContent=text;b.onclick=fn;root.append(b);return b;
};
export function circle(snapshot){
  let peer,owner,me,pending,stream,call,deadline,last="",unread=0;
  let race=null,capacity=4,queued;
  const maxSeats=8;
  const baseline=new Map();
  $("raceToggle").onclick=()=>{
    if(!isHost()||!peer)return;
    if(race)race=null;
    else{
      baseline.clear();
      for(const p of members.values())baseline.set(p.id,p.minutes);
      race={goal:Number($("raceGoal").value),winner:""};
    }
    sync();
  };
  const previews=new Map();
  const links=new Map(),blocked=new Set(),members=new Map();
  const banner=text=>$("network").textContent=text;
  const isHost=()=>owner===me;
  const room=$("circle"),log=$("messages");
  function ping(){
    if(!room.open)$("count").textContent=++unread+" new";
  }
  $("social").onclick=()=>{
    unread=0;$("count").textContent=members.size?members.size+"/"+capacity:"";
    room.showModal();
  };
  $("rankButton").onclick=()=>{
    $("social").click();
    const target=members.size?$("ranking"):$("network");
    if(!members.size)banner("Create or join a circle to see its leaderboard.");
    target.focus();
    target.scrollIntoView({block:"nearest"});
  };
  function say(text,report=false){
    const row=document.createElement("p");row.textContent=text;
    if(report)row.className="flag";
    log.append(row);if(log.childElementCount>60)log.firstChild.remove();
    log.scrollTop=log.scrollHeight;ping();
  }
  let ringTimeout,recoveryTimeout,requestId=0;
  function notifyEnd(old){
    const msg={type:"voice-end",to:old.peer,from:me,token:old.connectionId};
    send(links.get(isHost()?old.peer:owner),msg);
  }
  function stop(notify=true){
    requestId++;
    clearTimeout(ringTimeout);
    clearTimeout(recoveryTimeout);
    const old=call;call=null;
    stream?.getTracks().forEach(t=>t.stop());stream=null;
    $("listen").srcObject=null;$("voice").replaceChildren();
    $("liveMic").hidden=true;
    $("callStats").hidden=true;
    $("callStats").textContent="";
    try{if(old&&notify&&me)notifyEnd(old)}
    finally{old?.close()}
  }
  function leave(reason){
    me=owner=null;
    clearTimeout(deadline);clearTimeout(queued);queued=null;stop();
    const old=peer;peer=null;old?.destroy();
    members.clear();blocked.clear();links.clear();previews.clear();
    race=null;baseline.clear();last="";pending=false;unread=0;
    log.replaceChildren();$("ranking").replaceChildren();
    $("lobby").hidden=false;$("party").hidden=true;
    $("cancel").hidden=true;$("count").textContent="";
    $("code").textContent="";$("chatLine").value="";banner(reason);
  }
  $("cancel").onclick=()=>leave("Left the circle.");
  window.addEventListener("pagehide",()=>leave("Disconnected."));
  function send(link,msg){
    if(!link?.open)return false;
    if(link.dataChannel?.bufferedAmount>=32768){
      banner("Connection busy. Please retry.");
      return false;
    }
    link.send(msg);return true;
  }
  function broadcast(msg){for(const link of links.values())send(link,msg)}
  function profile(raw){
    if(!raw||!valid(raw.id))return;
    return {id:raw.id,name:clean(raw.name,18)||"Student",
      room:["loft","garden","night","tea","library","dorm","sunroom","snow","train","observatory","harbor"].includes(raw.room)?raw.room:"sunroom",
      character:["sol","nova","iris","moss","sky","ember"].includes(raw.character)?raw.character:"nova",
      minutes:Number.isInteger(raw.minutes)&&raw.minutes>=0&&raw.minutes<=1440?raw.minutes:0,
      points:Number.isInteger(raw.points)&&raw.points>=0&&raw.points<=1440?raw.points:0,active:raw.active===true};
  }
  function label(id){return (members.get(id)?.name||"Guest")+" · "+id.slice(-4)}
  function report(id){
    const reason=prompt(isHost()?"Remove "+label(id)+" from this session? Enter a reason.":"Report "+label(id)+" to the host and mute them for this session. Describe what happened (no personal details).");
    if(!reason?.trim())return;
    blocked.add(id);if(call?.peer===id)stop();
    if(isHost()){
      links.get(id)?.close();say("Removed "+label(id)+" · "+reason.slice(0,200),true);
    }else if(id===owner){
      leave("Left the host’s room. No independent moderator is connected.");
      return;
    }else{
      const sent=send(links.get(owner),{type:"report",id,text:reason.slice(0,200)});
      say(sent?"Report sent to host. Member muted.":"Report could not be sent. Member muted.",true);
    }
    render();
  }
  function render(){
    for(const id of previews.keys())if(!members.has(id))previews.delete(id);
    const list=$("ranking");list.replaceChildren();
    if(!unread)$("count").textContent=members.size+"/"+capacity;
    if(call&&!members.has(call.peer))stop();
    $("raceSetup").hidden=!isHost();
    $("raceGoal").hidden=!!race;
    $("raceToggle").textContent=race?"End race":"Start race";
    $("raceLabel").textContent=race?"First to "+race.goal+" minutes":"Room challenge";
    $("raceInfo").textContent=race?.winner?"Winner · "+race.winner:race?"Finish a timer to score. Only minutes added since joining the race count.":isHost()?"Pick a target and invite everyone to focus.":"The host can start a focus race.";
    const order=[...members.values()].sort((a,b)=>(race?b.points-a.points:0)||b.minutes-a.minutes||a.id.localeCompare(b.id));
    for(const [index,p] of order.entries()){
      const card=document.createElement("article");
      let art=previews.get(p.id);
      if(!art){
        art=document.createElement("canvas");art.width=300;art.height=220;
        previews.set(p.id,art);
      }
      const key=p.room+"-"+p.character;
      if(art.dataset.look!==key){draw(art,p);art.dataset.look=key}
      const info=document.createElement("div");
      const name=document.createElement("strong");
      name.textContent="#"+(index+1)+" "+label(p.id)+(p.id===me?" (you)":"")+(p.id===owner?" · host":"");
      const detail=document.createElement("small");
      detail.textContent=p.minutes+" min · "+p.room+" · "+(p.active?"focusing":"available");
      info.append(name,detail);card.append(art,info);
      if(race){
        const bar=document.createElement("progress");bar.max=race.goal;bar.value=p.points;
        bar.ariaLabel="Race minutes for "+label(p.id);
        info.append(bar,document.createTextNode(" "+p.points+"m"));
      }
      if(p.id!==me&&!blocked.has(p.id)){
        act(card,"Call",()=>dial(p.id));
        if(p.id===owner)act(card,"Leave",()=>leave("Left the host’s room."));
        else act(card,isHost()?"Remove":"Report",()=>report(p.id));
      }
      list.append(card);
    }
  }
  function sync(){
    if(race){
      for(const p of members.values()){
        if(!baseline.has(p.id)||baseline.get(p.id)>p.minutes)baseline.set(p.id,p.minutes);
        p.points=p.minutes-baseline.get(p.id);
        if(!race.winner&&p.points>=race.goal)race.winner=label(p.id);
      }
    }
    if(queued)return;
    queued=setTimeout(()=>{
      queued=null;
      if(!peer||!isHost())return;
      render();broadcast({type:"roster",capacity,race,people:[...members.values()]});
    },100);
  }
  function update(){
    if(!peer?.open||pending||(!isHost()&&!links.get(owner)?.open))return;
    const p=profile({...snapshot(),id:me,name:$("alias").value});
    const next=JSON.stringify(p);if(next===last)return;
    if(isHost()){members.set(me,p);sync()}
    else if(!send(links.get(owner),{type:"profile",person:p}))return;
    last=next;
  }
  function receive(id,m){
    if(!m||typeof m!=="object")return;
    if(m.type==="voice-end"){
      const from=isHost()?id:m.from;
      if(!members.has(from)||!members.has(m.to)||typeof m.token!=="string"||m.token.length>128)return;
      if(m.to===me){
        if(call?.peer===from&&call.connectionId===m.token){stop(false);banner("Call ended.")}
      }else if(isHost())send(links.get(m.to),{type:"voice-end",from,to:m.to,token:m.token});
      return;
    }
    if(isHost()){
      if(m.type==="profile"){
        const p=profile({...m.person,id});members.set(id,p);sync();return;
      }
      if(!members.has(id))return;
      if(m.type==="report"&&members.has(m.id)){
        say("Report from "+label(id)+" about "+label(m.id)+" · "+clean(m.text,200),true);
        return;
      }
    }else if(id===owner&&m.type==="roster"&&Array.isArray(m.people)){
      capacity=m.capacity===maxSeats?maxSeats:4;
      const people=m.people.slice(0,capacity).map(profile).filter(Boolean);
      if(!people.some(p=>p.id===me))return;
      race=[15,25,50].includes(m.race?.goal)?{goal:m.race.goal,winner:clean(m.race.winner,30)}:null;
      clearTimeout(deadline);members.clear();
      for(const p of people)members.set(p.id,p);
      show();render();return;
    }
    if(m.type!=="chat")return;
    const from=isHost()?id:m.from,text=clean(m.text,280);
    if(!members.has(from)||blocked.has(from)||!text)return;
    if(isHost())broadcast({type:"chat",from,text});
    say(label(from)+"  "+text);
  }
  $("chatForm").onsubmit=e=>{
    e.preventDefault();const text=clean($("chatLine").value,280);
    if(!text||!members.has(me))return;
    if(isHost())receive(me,{type:"chat",text});
    else if(!send(links.get(owner),{type:"chat",text}))return;
    $("chatLine").value="";
  };
  function show(){
    $("party").hidden=false;$("code").textContent=owner.slice(6).toUpperCase();
    banner(isHost()?"Hosting · share your code privately":"Connected to circle");
  }
  function attach(link){
    const id=link.peer,current=peer;
    if(id===me||!valid(id)||blocked.has(id)||links.size>=capacity-1||links.has(id)||(!isHost()&&id!==owner)){
      link.on("open",()=>link.close());return;
    }
    links.set(id,link);
    let start=0,count=0;
    const timeout=setTimeout(()=>{if(!members.has(id))drop()},18000);
    function drop(){
      clearTimeout(timeout);
      if(current!==peer||links.get(id)!==link)return;
      links.delete(id);link.close();
      if(!isHost())leave("Host disconnected or room full. Check your code and retry.");
      else{members.delete(id);baseline.delete(id);sync()}
    }
    link.on("close",drop);link.on("error",drop);
    link.on("open",()=>{if(!isHost()){pending=false;update()}});
    link.on("data",m=>{
      if(current!==peer||links.get(id)!==link)return;
      if(Date.now()-start>3000){start=Date.now();count=0}
      // A guest receives messages from up to seven senders over one host link.
      if(++count>(isHost()?20:capacity*24)){drop();return}
      receive(id,m);
    });
  }
  async function start(host){
    const id=randomId(),target=host?id:"orbit-"+$("invite").value.trim().toLowerCase();
    if(!valid(target)){banner("Enter the 12 characters from the host.");return}
    capacity=Number($("seats").value)===maxSeats?maxSeats:4;
    me=id;owner=target;pending=true;
    $("lobby").hidden=true;$("cancel").hidden=false;banner("Connecting…");
    deadline=setTimeout(()=>leave("Connection timed out. Try Partner for manual pairing."),22000);
    try{
      const {Peer}=await import("peerjs");
      if(!pending||me!==id)return;
      const current=peer=new Peer(id,{secure:true});
      current.on("error",err=>{
        if(peer!==current)return;
        if(call&&err.type==="peer-unavailable"){stop();banner("Call failed. Retry when your partner is online.");return}
        leave("Connection failed ("+err.type+"). Check the code or use Partner.");
      });
      current.on("disconnected",()=>{if(peer===current)leave("Signaling disconnected. Reconnect to continue.")});
      current.on("open",()=>{
        if(peer!==current)return;
        if(host){clearTimeout(deadline);pending=false;show();update()}
        else attach(current.connect(owner,{reliable:true}));
      });
      current.on("connection",l=>{if(current===peer&&host)attach(l);else l.on("open",()=>l.close())});
      current.on("call",incoming=>{
        if(current!==peer||call||!members.has(incoming.peer)||blocked.has(incoming.peer)){
          if(current===peer&&members.has(incoming.peer))notifyEnd(incoming);
          incoming.close();return
        }
        watch(incoming);ping();
        $("voice").textContent=label(incoming.peer)+" is calling";
        act($("voice"),"Answer with mic",()=>dial(incoming.peer,incoming));
        act($("voice"),"Decline",stop);
      });
    }catch{leave("Could not start online mode. Try manual pairing.")}
  }
  function monitorTransport(connection){
    const pc=connection.peerConnection;
    if(!pc)return;
    pc.addEventListener("connectionstatechange",()=>{
      if(call!==connection)return;
      clearTimeout(recoveryTimeout);
      const fail=()=>{
        if(call!==connection)return;
        stop();banner("Audio connection lost. Your microphone is off. Call again to reconnect.");
      };
      if(pc.connectionState==="failed")fail();
      if(pc.connectionState==="disconnected"){
        banner("Audio interrupted. Waiting for the connection to recover…");
        recoveryTimeout=setTimeout(fail,10000);
      }
      if(pc.connectionState==="connected")banner("Voice connected");
    });
  }
  function watch(connection){
    call=connection;
    connection.on("stream",audio=>{
      if(call!==connection)return;
      clearTimeout(ringTimeout);
      $("listen").srcObject=audio;$("listen").play().catch(()=>banner("Press play to hear your partner."));
    });
    for(const event of ["close","error"])connection.on(event,()=>{if(call===connection)stop()});
    ringTimeout=setTimeout(()=>{
      if(call===connection&&!$("listen").srcObject){stop();banner("Call timed out. Check microphone access and network connectivity.")}
    },30000);
  }
  async function diagnostics(){
    const target=call;
    const output=$("callStats");
    output.hidden=false;
    try{
      const stats=await target.peerConnection.getStats();
      if(target!==call)return;
      const rows=[...stats.values()];
      const pair=stats.get(rows.find(r=>r.type==="transport")?.selectedCandidatePairId);
      const rx=rows.find(r=>r.type==="inbound-rtp"&&r.kind==="audio");
      const tx=rows.find(r=>r.type==="outbound-rtp"&&r.kind==="audio");
      if(!pair||!rx){output.textContent="Waiting for audio. Check again in a few seconds.";return}
      const route=[pair.localCandidateId,pair.remoteCandidateId].map(id=>stats.get(id)?.candidateType||"unknown");
      output.textContent="Audio packets · sent "+(tx?.packetsSent??0)+" · received "+rx.packetsReceived+
        " · lost "+rx.packetsLost+" · jitter "+Math.round(rx.jitter*1000)+" ms · route "+route.join(" ↔ ");
    }catch{if(target===call)output.textContent="Call statistics unavailable in this browser."}
  }
  async function dial(id,incoming){
    if(call&&call!==incoming){banner("Finish your current call first.");return}
    const current=peer,request=++requestId;
    try{
      const audio=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true}});
      if(current!==peer||request!==requestId||!members.has(id)||blocked.has(id)||call!==(incoming||null)){
        audio.getTracks().forEach(t=>t.stop());return;
      }
      stream=audio;
      if(incoming)incoming.answer(stream);else watch(peer.call(id,stream));
      monitorTransport(call);
      const track=stream.getAudioTracks()[0];track.onended=stop;
      $("voice").textContent="Voice · "+label(id);
      const mute=act($("voice"),"Mute",()=>{track.enabled=!track.enabled;mute.textContent=track.enabled?"Mute":"Unmute"});
      act($("voice"),"Hang up",stop);$("liveMic").hidden=false;
      act($("voice"),"Check audio",diagnostics);
    }catch{
      if(current!==peer||request!==requestId||call&&call.peer!==id)return;
      stop();banner("Voice unavailable. Check microphone permission and retry.")
    }
  }
  call=null;
  $("liveMic").onclick=stop;
  $("hostRoom").onclick=()=>start(true);
  $("joinRoom").onclick=()=>start(false);
  $("copyCode").onclick=async()=>{try{await navigator.clipboard.writeText($("code").textContent);banner("Copied invite code")}catch{banner("Select the invite code to copy manually.")}};
  return update;
}
