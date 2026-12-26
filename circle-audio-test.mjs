import assert from "node:assert/strict";
import {lab} from "./circle-lab.mjs";
const microphone=process.argv.includes("--microphone");
const env=await lab({microphone});
try{
  const [a,b]=await Promise.all([env.page(),env.page()]);
  for(const p of [a,b]){
    await p.goto(env.url+"room.html");
    await p.click("#social");
    await p.locator("#listen").evaluate(el=>el.muted=true);
  }
  await a.click("#hostRoom");
  await a.waitForSelector("#code:not(:empty)");
  await b.fill("#invite",await a.innerText("#code"));await b.click("#joinRoom");
  await a.waitForSelector("#ranking article:nth-child(2)");
  const call=()=>a.getByText("Call",{exact:true}).click();
  const ended=p=>p.waitForFunction(()=>window.tracks.length>0&&window.tracks.every(t=>t.readyState==="ended"),null,{timeout:5000});
  const stats=p=>p.evaluate(async()=>{
    for(const pc of window.connections){
      if(pc.connectionState!=="connected"||!pc.getReceivers().some(r=>r.track.kind==="audio"))continue;
      const all=await pc.getStats(),rows=[...all.values()];
      const pair=all.get(rows.find(r=>r.type==="transport")?.selectedCandidatePairId);
      const rx=rows.find(r=>r.type==="inbound-rtp"&&r.kind==="audio");
      if(rx&&pair)return {received:rx.packetsReceived,lost:rx.packetsLost,jitterMs:Math.round(rx.jitter*1000),route:all.get(pair.localCandidateId).candidateType};
    }
  });
  await call();await b.getByText("Answer with mic").click();
  await Promise.all([a,b].map(p=>p.waitForFunction(()=>document.querySelector("#listen").srcObject?.active)));
  await a.waitForTimeout(1700);
  const samples=await Promise.all([stats(a),stats(b)]);
  console.log(microphone?"Physical microphone":"Synthetic microphone",samples);
  for(const sample of samples)assert.ok(sample.received>0);
  for(const p of [a,b]){
    await p.getByText("Check audio").click();
    await p.locator("#callStats").filter({hasText:/received [1-9].*route host/}).waitFor();
  }
  await b.getByText("Mute",{exact:true}).click();
  assert.equal(await b.evaluate(()=>window.tracks.at(-1).enabled),false);
  await b.getByText("Unmute").click();
  assert.equal(await b.evaluate(()=>window.tracks.at(-1).enabled),true);
  await b.getByText("Hang up").click();
  await Promise.all([ended(b),ended(a)]);
  await call();await b.getByText("Decline").click();await ended(a);
  if(!microphone){
    // A third participant forces voice-end messages through the host.
    const guest=await env.page();
    await guest.goto(env.url+"room.html");
    await guest.click("#social");await guest.fill("#alias","Guest");
    await guest.fill("#invite",await a.innerText("#code"));await guest.click("#joinRoom");
    const guestCall=()=>b.locator("#ranking article").filter({hasText:"Guest"}).getByText("Call").click();
    await guestCall();await guest.getByText("Decline").click();await ended(b);
    await guest.evaluate(()=>{navigator.mediaDevices.getUserMedia=async()=>{throw new DOMException("Denied","NotAllowedError")}});
    await guestCall();await guest.getByText("Answer with mic").click();
    await guest.getByText(/Voice unavailable/).waitFor();await ended(b);
    await guest.click("#cancel");
    await a.waitForFunction(()=>document.querySelectorAll("#ranking article").length===2);
    await call();await b.getByText("Answer with mic").click();
    await a.waitForFunction(()=>document.querySelector("#listen").srcObject?.active);
    for(const socket of env.sockets.values())socket.close({code:1000});
    await Promise.all([ended(a),ended(b)]);
    console.log("Guest decline, denied permission and signaling loss passed.");
  }
  assert.deepEqual(env.errors,[]);
  console.log("Mute, unmute, remote hang-up and decline released microphones.");
}finally{await env.close()}
