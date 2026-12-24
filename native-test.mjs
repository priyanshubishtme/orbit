import { chromium } from "playwright-core";
import {spawn} from "node:child_process";
import {createServer} from "node:net";
import assert from "node:assert/strict";
import {setTimeout as wait} from "node:timers/promises";
async function port(){
 const s=createServer();
 await new Promise(resolve=>s.listen(0,"127.0.0.1",resolve));
 const {port}=s.address();
 await new Promise(resolve=>s.close(resolve));
 return port;
}
const wsport=await port(),sitesport=await port();
const child=spawn("cache/desktop/OrbitTest.exe",[],{env:{...process.env,ORBIT_TEST_Workspace:String(wsport),ORBIT_TEST_Sites:String(sitesport)}});
const exited=new Promise(resolve=>child.once("exit",resolve));
async function until(fn,ms=20000){
 const start=Date.now();
 while(Date.now()-start<ms){const v=await fn();if(v)return v;await wait(200)}
 throw Error("Timed out waiting for "+String(fn));
}
async function connect(n){
 const url="http://127.0.0.1:"+n;
 await until(()=>fetch(url+"/json/version").then(r=>r.ok).catch(()=>false));
 return chromium.connectOverCDP(url);
}
let p;
try{
 const shell=await connect(wsport);
 p=await until(()=>shell.contexts()[0]?.pages()[0]);
 p.setDefaultTimeout(12000);
 const errors=[];
 p.on("pageerror",e=>errors.push(e.message));
 await p.waitForSelector("body[data-desktop]");
 console.log("Orbit desktop launched");
 const app=name=>p.click("nav [title="+name+"]");
 await app("Browser");
 const root=p.locator("#Browser");
 const address=root.getByLabel("Website or search");
 const navigate=async url=>{await address.fill(url);await address.press("Enter")};
 await navigate("https://developer.mozilla.org/en-US/");
 const sites=await connect(sitesport);
 const pages=()=>sites.contexts().flatMap(c=>c.pages());
 const first=await until(()=>pages().find(page=>page.url().includes("developer.mozilla.org")));
 await first.locator("body").waitFor({timeout:20000});
 console.log("Native page",await first.title(),first.url());
 assert.equal(await first.evaluate(()=>Boolean(window.orbitDesktop)),false);
 await root.getByRole("button",{name:"New tab"}).click();
 await navigate("https://www.youtube.com/watch?v=sWbUDq4S6Y8");
 const yt=await until(()=>pages().find(page=>page.url().includes("youtube.com/watch")));
 await yt.locator("video").first().waitFor({timeout:25000});
 const video=yt.locator("video").first();
 await video.evaluate(v=>{v.muted=true});
 await yt.locator("body").press("k");
 await wait(1500);
 if(await video.evaluate(v=>v.paused))await yt.locator("body").press("k");
 await until(()=>video.evaluate(v=>!v.paused&&v.currentTime>1),25000);
 console.log("YouTube advanced in the desktop website tab");
 assert.equal(await root.getByTitle("Close tab").count(),2);
 assert.deepEqual(errors,[]);
} catch(e) {
 if(p){console.log(await p.title(),await p.locator("body").innerText().then(t=>t.slice(-500)).catch(()=>""));await p.screenshot({path:"cache/native-error.png"}).catch(()=>{});}
 throw e;
}finally{
 if(child.exitCode===null)child.kill();
 await exited;
}
