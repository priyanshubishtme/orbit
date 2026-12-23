export default function keys(root,{initial,store}){
 const samples=['return input.trim()','echo hello | cat','const size = 64','window.focus()','cd projects','function boot() {}']
 let best=initial||0,index=0,start=0
 root.innerHTML='<section class="planner"><div class="kicker">KEYS · CODE SPRINT</div><h1>Type the line</h1><pre></pre><input aria-label="Type the line" autocomplete="off" spellcheck="false"><p></p></section>'
 const box=root.querySelector('input'),label=root.querySelector('p'),line=root.querySelector('pre')
 function next(){line.textContent=samples[index];box.value='';start=0;line.style.color=''}
 next();box.focus()
 box.onpaste=e=>e.preventDefault()
 box.oninput=()=>{
   if(!start)start=performance.now()
   line.style.color=samples[index].startsWith(box.value)?'var(--brand)':'#ef645d'
   if(box.value===samples[index]){
     const wpm=Math.round((box.value.length-1)*12000/Math.max(1,performance.now()-start))
     best=Math.max(best,wpm);store(best)
     label.textContent=wpm+' WPM   ·   Best '+best+' WPM'
     index=(index+1)%samples.length;next()
   }
 }
 label.textContent='Best '+best+' WPM · Timing starts on the first key.'
}
