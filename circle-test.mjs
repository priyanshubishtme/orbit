import {chromium} from "playwright-core";
import {preview} from "vite";
import {resolve} from "node:path";
import assert from "node:assert/strict";
const server=await preview({configFile:false,build:{outDir:resolve("dist/download")},preview:{host:"127.0.0.1",port:0}});
const b=await chromium.launch({channel:"msedge",args:["--use-fake-device-for-media-stream","--use-fake-ui-for-media-stream"]});
const pages=[],errors=[];
try{
  const names=["Host","Two","Three","Four"];
  if(process.argv.includes("--club"))names.push("Five","Six","Seven","Eight");
  for(const name of names){
    const p=await b.newPage({viewport:{width:390,height:844}});
    pages.push(p);p.setDefaultTimeout(23000);
    p.on("pageerror",e=>errors.push(e.message));
    p.on("console",m=>{if(m.type()==="error")console.log(m.text().slice(0,100))});
    await p.goto(server.resolvedUrls.local[0]+"room.html");
    await p.click("#social");await p.fill("#alias",name);
    if(name==="Host"){
      await p.selectOption("#seats",String(names.length));
      await p.click("#hostRoom");await p.waitForSelector("#code:not(:empty)");
    }else{
      await p.fill("#invite",await pages[0].innerText("#code"));await p.click("#joinRoom");
      await p.waitForFunction(n=>document.querySelectorAll("#ranking article").length===n,pages.length);
    }
    console.log(name,"joined");
  }
  const [a,c,d,f]=pages;
  const extra=await b.newPage();
  await extra.goto(server.resolvedUrls.local[0]+"room.html");
  await extra.click("#social");
  await extra.fill("#invite",await a.innerText("#code"));await extra.click("#joinRoom");
  await extra.getByText(/room full|timed out/).waitFor();
  assert.equal(await a.locator("#ranking article").count(),names.length);
  await extra.close();
  await a.click("#raceToggle");
  await c.getByText("First to 15 minutes").waitFor();
  await c.keyboard.press("Escape");await c.click("[data-open=focus]");
  await c.getByRole("button",{name:"15 min"}).click();await c.keyboard.press("Escape");
  await c.clock.install();await c.click("#timer-toggle");
  await c.clock.fastForward(901000);await c.clock.fastForward(1100);
  await c.click("#social");
  await a.getByText(/Winner · Two/).waitFor();
  await f.getByText(/Winner · Two/).waitFor();
  assert.match(await a.locator("#ranking article").first().innerText(),/Two/);
  await a.click("#raceToggle");
  await c.fill("#chatLine","Study now");await c.click("#chatForm button");
  await Promise.all(pages.map(page=>page.getByText(/Study now/).waitFor()));
  await a.locator("#ranking article").filter({hasText:"Two"}).getByText("Call").click();
  await c.getByText("Answer with mic").click();
  for(const p of [a,c])await p.waitForFunction(()=>document.querySelector("#listen").srcObject?.getAudioTracks()[0]?.readyState==="live");
  await c.getByText("Mute",{exact:true}).click();await c.getByText("Unmute").click();
  await c.getByText("Hang up").click();
  c.once("dialog",x=>x.accept("Test report"));
  await c.locator("#ranking article").filter({hasText:"Three"}).getByText("Report").click();
  await a.getByText(/Test report/).waitFor();
  a.once("dialog",x=>x.accept("Test removal"));
  await a.locator("#ranking article").filter({hasText:"Three"}).getByText("Remove").click();
  await d.waitForSelector("#lobby");
  await a.click("#cancel");await f.waitForSelector("#lobby");
  assert.deepEqual(errors,[]);
  console.log("Circle passed");
}finally{
  for(const p of pages)console.log(await p.innerText("#network").catch(()=>"closed"));
  await b.close();await server.close();
}
