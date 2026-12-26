import {chromium} from "playwright-core";
import {preview} from "vite";
import {resolve} from "node:path";
const server=await preview({configFile:false,build:{outDir:resolve("dist/download")},preview:{host:"127.0.0.1",port:0}});
const b=await chromium.launch({channel:"msedge"});
try{
const p=await b.newPage({viewport:{width:390,height:844}});
const session=await p.context().newCDPSession(p);
await session.send("Emulation.setCPUThrottlingRate",{rate:4});
await p.addInitScript(()=>{
  const sessions=Array.from({length:365},(_,i)=>({date:"2026-1-"+(1+i%31),minutes:15}));
  localStorage.setItem("orbit-room-web-v1",JSON.stringify({sessions}));
});
await p.goto(server.resolvedUrls.local[0]+"room.html");
for(let i=0;i<3;i++){
  await p.reload();
  console.log(await p.evaluate(()=>{
    const start=performance.now(),canvas=document.querySelector("#character");
    for(let j=0;j<60;j++)canvas.dispatchEvent(new KeyboardEvent("keydown",{key:j%2?"ArrowLeft":"ArrowRight"}));
    const ms=performance.now()-start;
    return {movementMs:Math.round(ms),elements:document.getElementsByTagName("*").length};
  }));
}
}finally{await b.close();await server.close()}
