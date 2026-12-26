import {chromium} from "playwright-core";
import assert from "node:assert/strict";
const b=await chromium.launch({channel:"msedge",args:["--use-fake-device-for-media-stream"]});
try{
  const pages=[],errors=[];
  for(const name of ["One","Two"]){
    const p=await b.newPage({permissions:["microphone"],viewport:{width:390,height:844}});
    pages.push(p);
    p.on("pageerror",e=>errors.push(e.message));
    p.setDefaultTimeout(20000);
    await p.addInitScript(()=>{
      const open=navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
      navigator.mediaDevices.getUserMedia=async opts=>{
        window.testStream=await open(opts);return window.testStream;
      };
    });
    await p.goto("https://priyanshubishtme.github.io/orbit/room.html?rev="+Date.now());
    assert.equal(await p.locator("#callStats").count(),1);
    await p.click("#social");await p.fill("#alias",name);
    await p.locator("#listen").evaluate(el=>el.muted=true);
  }
  const [a,c]=pages;
  await a.click("#hostRoom");await a.waitForSelector("#code:not(:empty)");
  await c.fill("#invite",await a.innerText("#code"));await c.click("#joinRoom");
  await c.fill("#chatLine","Testing");await c.click("#chatForm button");
  await a.getByText(/Testing/).waitFor();
  await a.getByText("Call",{exact:true}).click();await c.getByText("Answer with mic").click();
  for(const p of pages){
    const ready=p.locator("#callStats").filter({hasText:/sent [1-9].*received [1-9]/});
    for(let attempt=0;attempt<20&&!await ready.isVisible();attempt++){
      await p.getByText("Check audio").click();
      await p.waitForTimeout(500);
    }
    assert.ok(await ready.isVisible(),"No two-way audio packets in call diagnostics");
    console.log(await p.innerText("#callStats"));
  }
  await c.getByText("Hang up").click();
  for(const p of pages)await p.waitForFunction(()=>!window.testStream.active);
  await a.getByText("Call",{exact:true}).click();await c.getByText("Decline").click();
  await a.waitForFunction(()=>!window.testStream.active);
  await a.click("#cancel");
  assert.deepEqual(errors,[]);
  console.log("Live smoke passed");
}finally{await b.close()}
