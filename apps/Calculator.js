export default function calculator(root){
 const keys=['C','±','%','÷','7','8','9','×','4','5','6','−','1','2','3','+','0','.','⌫','=']
 root.innerHTML='<section class="calc" tabindex="0"><output>0</output>'+keys.map(k=>'<button>'+k+'</button>').join('')+'</section>'
 let text='0',last=0,op='',fresh=true
 const actions={'÷':(a,b)=>a/b,'×':(a,b)=>a*b,'−':(a,b)=>a-b,'+':(a,b)=>a+b}
 function key(k){
   if(k==='C'||text==='Error'){last=0;op='';text='0';fresh=true}
   if(/^[0-9.]$/.test(k)){
     if(fresh)text='0'
     fresh=false
     if(k==='.'&&!text.includes('.'))text+='.'
     if(k!=='.'&&text.length<13)text=text==='0'?k:text+k
   }else if(k==='⌫')text=text.slice(0,-1).replace(/^-$|^$/,'0')
   else if(k==='±')text=String(-Number(text))
   else if(k==='%')text=String(Number(text)/100)
   else if(k==='='||actions[k]){
     if(op&&!fresh)text=String(parseFloat(actions[op](last,Number(text)).toPrecision(12)))
     last=Number(text);op=k==='='?'':k;fresh=true
   }
   if(!Number.isFinite(Number(text)))text='Error'
   root.querySelector('output').textContent=text
 }
 root.querySelectorAll('button').forEach((b,i)=>b.onclick=()=>key(keys[i]))
 root.onkeydown=e=>{
   const k=({Enter:'=',Escape:'C',Backspace:'⌫','/':'÷','*':'×','-':'−'})[e.key]||e.key
   if(keys.includes(k)){e.preventDefault();key(k)}
 }
 root.firstChild.focus()
}
