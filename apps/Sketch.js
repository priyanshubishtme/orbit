export default function sketch(root,{initial,store}){
 root.innerHTML='<section class="sketch"><div class="row"><input type="color" aria-label="Pen color" value="#5841cf"><input type="range" aria-label="Pen size" min="1" max="24" value="5"><button>Undo</button><button>Clear</button><button class="primary">Save PNG</button></div><canvas width="1080" height="660"></canvas></section>'
 const canvas=root.querySelector('canvas'),ctx=canvas.getContext('2d')
 const [color,size]=root.querySelectorAll('input')
 const [undo,clear,download]=root.querySelectorAll('button')
 let strokes=initial||[]
 function draw(stroke){
   ctx.lineWidth=stroke.size;ctx.lineCap='round';ctx.lineJoin='round';ctx.strokeStyle=stroke.color
   ctx.beginPath();ctx.moveTo(...stroke.points[0]);stroke.points.forEach(pt=>ctx.lineTo(...pt));ctx.stroke()
 }
 function reset(){ctx.fillStyle='#fff';ctx.fillRect(0,0,1080,660);strokes.forEach(draw)}
 function point(e){
   const rect=canvas.getBoundingClientRect()
   return [Math.round((e.clientX-rect.left)*1080/rect.width),Math.round((e.clientY-rect.top)*660/rect.height)]
 }
 canvas.onpointerdown=e=>{
   canvas.setPointerCapture(e.pointerId)
   strokes.push({color:color.value,size:+size.value,points:[point(e)]})
   canvas.onpointermove(e)
 }
 canvas.onpointermove=e=>{
   if(!canvas.hasPointerCapture(e.pointerId)||!strokes.length)return
   const s=strokes.at(-1)
   s.points.push(point(e))
   draw({...s,points:s.points.slice(-2)})
 }
 canvas.onlostpointercapture=()=>store(strokes)
 undo.onclick=()=>{strokes.pop();reset();store(strokes)}
 clear.onclick=()=>{if(strokes.length&&confirm('Clear drawing?')){strokes=[];reset();store(strokes)}}
 download.onclick=()=>{const a=document.createElement('a');a.download='Sketch.png';a.href=canvas.toDataURL();a.click()}
 reset()
}
