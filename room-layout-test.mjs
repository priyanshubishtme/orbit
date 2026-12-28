import {chromium} from "playwright-core";
import {preview} from "vite";
import {resolve} from "node:path";
import assert from "node:assert/strict";
const server=await preview({configFile:false,build:{outDir:resolve("dist/download")},preview:{host:"127.0.0.1",port:0}});
const b=await chromium.launch({channel:"msedge"});
try{
const p=await b.newPage({reducedMotion:"reduce"});
p.setDefaultTimeout(7500);
const errors=[];p.on("pageerror",e=>errors.push(e.message));
for(const [width,height] of [[320,680],[390,844],[768,1024],[1100,750],[1440,900]]){
  await p.setViewportSize({width,height});
  await p.goto(server.resolvedUrls.local[0]);
  await p.click(".room-tour [data-room=loft]");
  await p.waitForFunction(()=>document.querySelector("#tour-art").getContext("2d").getImageData(150,130,1,1).data[3]>0);
  if(width===1100)await p.locator(".room-tour").screenshot({path:"cache/loft-home.png"});
  await p.click('nav a[href="./index.html#room-guide"]');
  assert.equal(await p.locator("#room-guide details").count(),5);
  for(const part of await p.locator("#room-guide details:not(:first-child) summary").all())await part.click();
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await p.click("#tour-visit");
  await p.waitForSelector("#scene[data-room=loft]");
  if(width===1100||width===390)await p.screenshot({path:"cache/loft-"+width+".png"});
  const hit=await p.evaluate(()=>[...document.querySelectorAll(".stage button,.stage a")].filter(el=>{
    const r=el.getBoundingClientRect();
    if(!r.width)return false;
    return r.x<0||r.right>innerWidth||!el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
  }).map(el=>el.id||el.innerText));
  console.log(width,hit);assert.deepEqual(hit,[]);
}
assert.deepEqual(errors,[]);
}finally{await b.close();await server.close()}
