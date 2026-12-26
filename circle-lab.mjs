// Isolated signaling for the real browser build. No public signaling, STUN or TURN.
import { chromium } from "playwright-core";
import { preview } from "vite";
import { resolve } from "node:path";

export async function lab({microphone=false}={}){
  const server=await preview({configFile:false,build:{outDir:resolve("dist/download")},preview:{host:"127.0.0.1",port:0}});
  const browser=await chromium.launch({channel:"msedge",args:["--disable-background-timer-throttling","--disable-renderer-backgrounding",...(microphone?[]:["--use-fake-device-for-media-stream"])]});
  const sockets=new Map(),errors=[];
  const url=server.resolvedUrls.local[0];
  async function page(){
    const p=await browser.newPage({permissions:["microphone"],viewport:{width:390,height:844}});
    p.setDefaultTimeout(15000);
    p.on("pageerror",error=>{errors.push(error.message);console.error(error.message)});
    await p.route("**/*",route=>route.request().url().startsWith(url)?route.continue():route.abort());
    await p.routeWebSocket(/.*/,ws=>{
      const id=new URL(ws.url()).searchParams.get("id");
      if(!id)throw Error("Missing signaling ID");
      sockets.set(id,ws);
      ws.onClose(()=>sockets.delete(id));
      ws.onMessage(raw=>{
        const m=JSON.parse(raw);
        if(m.type==="HEARTBEAT")return;
        const dst=sockets.get(m.dst);
        if(dst)dst.send(JSON.stringify({...m,src:id}));
      });
      setTimeout(()=>ws.send(JSON.stringify({type:"OPEN"})),50);
    });
    await p.addInitScript(()=>{
      const PC=window.RTCPeerConnection;
      window.connections=[];window.tracks=[];
      window.RTCPeerConnection=class extends PC{
        constructor(config){super({...config,iceServers:[]});window.connections.push(this)}
      };
      const media=navigator.mediaDevices,open=media.getUserMedia.bind(media);
      media.getUserMedia=async opts=>{
        const audio=await open(opts);
        window.tracks.push(...audio.getTracks());
        return audio;
      };
      // Prevent feedback from speakers without changing system audio settings.
      document.addEventListener("play",e=>{if(e.target instanceof HTMLMediaElement)e.target.muted=true},true);
    });
    return p;
  }
  return {page,errors,url,sockets,async close(){await browser.close();await server.close()}};
}
