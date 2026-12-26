import assert from "node:assert/strict";
import {lab} from "./circle-lab.mjs";
import {freemem} from "node:os";
const total=Number(process.argv[2]||8);
assert.ok(Number.isInteger(total)&&total>=1&&total<=16);
const soak=process.argv.includes("--soak");
const env=await lab(),pages=[];
const start=Date.now(),rounds=soak?30:3;
const freeMB=()=>Math.round(freemem()/1048576);
let low=freeMB();
let pausedMs=0;
async function waitForMemory(floor){
  const started=Date.now();
  while(freeMB()<floor){
    if(freeMB()<512||Date.now()-started>=15000)throw Error("Stopping before exhausting host memory");
    await new Promise(resolve=>setTimeout(resolve,500));
  }
  pausedMs+=Date.now()-started;
}
const sample=setInterval(()=>low=Math.min(low,freeMB()),500);
try{
  for(let group=0;group<total;group++){
    await waitForMemory(1250);
    const p=await env.page();pages.push(p);
    await p.goto(env.url+"room.html");
    await p.evaluate(async group=>{
      // Real isolated frame realms, same browser storage within a circle.
      const frames=await Promise.all(Array.from({length:7},()=>new Promise(resolve=>{
        const f=document.createElement("iframe");
        f.hidden=true;f.src="./room.html";
        f.onload=()=>resolve(f.contentDocument);document.body.append(f);
      })));
      window.rooms=[document,...frames];
      for(const [i,d] of rooms.entries()){
        d.querySelector("#social").click();
        d.querySelector("#alias").value="room"+group+"user"+i;
      }
      document.querySelector("#seats").value="8";
      document.querySelector("#hostRoom").click();
    },group);
    await p.waitForFunction(()=>document.querySelector("#code").textContent.length===12);
    await p.evaluate(()=>{
      for(const d of rooms.slice(1)){
        d.querySelector("#invite").value=document.querySelector("#code").textContent;
        d.querySelector("#joinRoom").click();
      }
    });
    await p.waitForFunction(()=>rooms.every(d=>d.querySelectorAll("#ranking article").length===8),null,{timeout:45000});
    console.log("Ready",pages.length*8,"clients",freeMB(),"MB free");
  }
  const joined=Date.now();
  assert.equal(env.sockets.size,total*8);
  const elapsed=[];
  for(let round=0;round<rounds;round++){
    if(soak&&round){
      await new Promise(resolve=>setTimeout(resolve,4000));
      await waitForMemory(900);
      if(round%5===0){
        await Promise.all(pages.map(async p=>{
          await p.evaluate(()=>rooms[7].querySelector("#cancel").click());
          await p.waitForFunction(()=>rooms.slice(0,7).every(d=>d.querySelectorAll("#ranking article").length===7));
          await p.evaluate(()=>rooms[7].querySelector("#joinRoom").click());
          await p.waitForFunction(()=>rooms.every(d=>d.querySelectorAll("#ranking article").length===8));
        }));
        console.log("Rejoined",total,"guests before burst",round+1);
      }
    }
    const before=Date.now();
    await Promise.all(pages.map((p,group)=>p.evaluate(({group,round})=>{
      for(const [i,d] of rooms.entries()){
        for(let n=0;n<4;n++){
          d.querySelector("#chatLine").value=[group,round,i,n].join("/");
          d.querySelector("#chatForm").requestSubmit();
        }
      }
    },{group,round})));
    await Promise.all(pages.map(p=>p.waitForFunction(()=>rooms.every(d=>d.querySelector("#messages").childElementCount===32),null,{timeout:30000})));
    elapsed.push(Date.now()-before);
    for(const [group,p] of pages.entries()){
      const ok=await p.evaluate(({group,round})=>rooms.every(d=>{
        const texts=new Set([...d.querySelectorAll("#messages p")].map(x=>x.textContent.split("  ").at(-1)));
        d.querySelector("#messages").replaceChildren();
        return d.querySelectorAll("#ranking article").length===8&&Array.from({length:32},(_,j)=>[group,round,j>>2,j%4].join("/")).every(s=>texts.has(s));
      }),{group,round});
      assert.ok(ok,"Missing or misrouted messages");
    }
  }
  await Promise.all(pages.map(p=>p.evaluate(()=>document.querySelector("#cancel").click())));
  await Promise.all(pages.map(p=>p.waitForFunction(()=>rooms.every(d=>!d.querySelector("#lobby").hidden))));
  assert.deepEqual(env.errors,[]);
  elapsed.sort((a,b)=>a-b);
  console.log({circles:total,clients:total*8,links:total*7,joinMs:joined-start,runMs:Date.now()-start,pausedMs,
    delivered:total*32*8*rounds,p95BurstMs:elapsed[Math.ceil(.95*rounds)-1],maxBurstMs:elapsed.at(-1),minFreeMB:low});
}finally{clearInterval(sample);await env.close()}
