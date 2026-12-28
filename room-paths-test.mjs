import {chromium} from "playwright-core";
import {preview} from "vite";
import {resolve} from "node:path";
import assert from "node:assert/strict";
const server=await preview({configFile:false,build:{outDir:resolve("dist/download")},preview:{host:"127.0.0.1",port:0}});
const b=await chromium.launch({channel:"msedge"});
try{
  const p=await b.newPage({viewport:{width:390,height:844}});
  p.setDefaultTimeout(6000);
  const errors=[];p.on("pageerror",e=>errors.push(e.message));
  await p.goto(server.resolvedUrls.local[0]);
  await p.click("#tour-options [data-room=sunroom]");
  await p.locator(".room-tour").screenshot({path:"cache/home-tour.png"});
  await p.click("#tour-visit");
  await p.waitForSelector('#scene[data-room="sunroom"]');
  await p.click("#quiet");
  await p.reload();
  await p.waitForSelector("body.quiet");
  assert.equal(await p.locator("nav").isVisible(),false);
  await p.click("#quiet");
  await p.click("#rooms-button");await p.getByText("Lakeside loft",{exact:true}).click();
  for(const name of ["Snow lodge","City sleeper","Observatory","Harbor studio"]){
    await p.click("#rooms-button");await p.getByText(name,{exact:true}).click();
  }
  await p.click("#rankButton");
  assert.match(await p.innerText("#network"),/Create or join/);
  await p.keyboard.press("Escape");
  await p.click("#character-button");await p.getByText("Ember",{exact:true}).click();
  await p.screenshot({path:"cache/express.png"});
  await p.click("#boardOpen");
  p.once("dialog",d=>d.accept("Graduate"));
  await p.click("#addPin");
  const pos=await p.locator("#wall button").boundingBox();
  await p.mouse.move(pos.x+9,pos.y+9);await p.mouse.down();
  await p.mouse.move(pos.x+105,pos.y+80);await p.mouse.up();
  await p.click("#sizePin");
  await p.setInputFiles("#pinFile","cache/express.png");
  await p.waitForSelector("#wall img");
  await p.click("#boardTools summary");await p.locator("#boardStamps button").first().click();
  await p.waitForTimeout(300);
  await p.reload();await p.click("#boardOpen");
  await p.waitForSelector("#wall img");
  assert.equal(await p.locator("#wall button").count(),3);
  const pin=p.getByText("Graduate",{exact:true});
  assert.ok(await pin.evaluate(x=>parseFloat(x.style.left)>10&&x.style.width==="37%"));
  await pin.click();await p.click("#deletePin");await p.keyboard.press("Escape");
  await p.click('[data-open="quests"]');await p.selectOption("#pathSelect","Data detective");
  await p.click("#pathList button");
  await p.evaluate(()=>{
    const key="orbit-room-web-v1",s=JSON.parse(localStorage.getItem(key));
    s.until=Date.now()-100;localStorage.setItem(key,JSON.stringify(s));
  });
  await p.reload();await p.waitForFunction(()=>document.querySelector("#coins").textContent==="30");
  await p.click('[data-open="quests"]');await p.selectOption("#pathSelect","Data detective");
  assert.match(await p.innerText("#pathList .current"),/Stage 2/);
  assert.deepEqual(errors,[]);
  console.log("Board upload, drag, resize, deletion, reload and quest progression passed");
}finally{await b.close();await server.close()}
