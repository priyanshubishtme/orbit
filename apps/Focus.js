export default function focus(root,{signal,initial,store,toast}){
 let completed=initial||0,seconds=1500,end=0,timer
 root.innerHTML=`<div class="focusApp"><div class="row"><button>15 min</button><button>25 min</button><button>5 min break</button></div>
 <div class="dial"><strong>25:00</strong></div><div class="row"><button class="primary">Start</button><button class="secondary">Reset</button></div><p></p></div>`
 const [short,long,rest,start,reset]=root.querySelectorAll('button')
 let total=seconds
 function draw(){
   root.querySelector('strong').textContent=String(Math.floor(seconds/60)).padStart(2,'0')+':'+String(seconds%60).padStart(2,'0')
   root.querySelector('.dial').style.setProperty('--turn',seconds/total*360+'deg')
   root.querySelector('p').textContent=completed+' focus sessions completed'
   start.textContent=end?'Pause':seconds<total?'Resume':'Start'
 }
 function stop(){clearInterval(timer);end=0}
 function choose(n){stop();total=seconds=n;draw()}
 short.onclick=()=>choose(900);long.onclick=()=>choose(1500);rest.onclick=()=>choose(300)
 reset.onclick=()=>choose(total)
 start.onclick=()=>{
   if(end){stop();draw();return}
   end=Date.now()+seconds*1000
   draw()
   timer=setInterval(()=>{
     seconds=Math.max(0,Math.ceil((end-Date.now())/1000))
     if(!seconds){
       if(total>300)store(++completed)
       toast(total>300?'Focus session complete. Take a break.':'Break finished.')
       choose(total)
     }else draw()
   },500)
 }
 signal.addEventListener('abort',stop)
 draw()
}
