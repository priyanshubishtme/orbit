export default function ambience(root,{initial,store,signal}){
 const mix=[35,0,15].map((fallback,i)=>Number.isFinite(initial?.[i])?Math.max(0,Math.min(100,initial[i])):fallback)
 root.innerHTML='<section class="planner"><div class="kicker">SOUNDSCAPE</div><h1>Early evening</h1>'+['Rain','Breeze','Drone'].map((t,i)=>'<label class="row event">'+t+'<input type="range" value="'+mix[i]+'"></label>').join('')+'<button class="primary">Play</button></section>'
 const button=root.querySelector('button')
 let engine,channels=[]
 function start(){
   engine=new AudioContext()
   const buffer=engine.createBuffer(1,engine.sampleRate*3,engine.sampleRate)
   const samples=buffer.getChannelData(0)
   for(let n=0;n<samples.length;n++)samples[n]=2*Math.random()-1
   channels=mix.map((v,i)=>{
     const src=i===2?engine.createOscillator():engine.createBufferSource()
     if(i===2)src.frequency.value=146.83
     else{src.buffer=buffer;src.loop=true}
     const filter=engine.createBiquadFilter()
     filter.type=i?'lowpass':'bandpass';filter.frequency.value=[3700,430,240][i]
     const gain=engine.createGain()
     gain.gain.value=v*.001
     src.connect(filter).connect(gain).connect(engine.destination)
     src.start()
     return gain
   })
 }
 root.querySelectorAll('input').forEach((el,i)=>el.oninput=()=>{
   mix[i]=Number(el.value);store(mix)
   if(engine)channels[i].gain.setTargetAtTime(mix[i]*.001,engine.currentTime,.06)
 })
 button.onclick=async()=>{
   if(!engine)start()
   else if(engine.state==='running')await engine.suspend()
   else await engine.resume()
   button.textContent=engine.state==='running'?'Pause':'Play'
 }
 signal.addEventListener('abort',()=>engine?.close())
}
