export default function board(root,{initial,store}){
 const tasks=initial||[]
 root.innerHTML='<section class="planner"><div class="kicker">PERSONAL BOARD</div><h1>Tasks</h1><form class="row"><input aria-label="New task" maxlength="120" placeholder="Add a task…" required><button class="primary">Add</button></form><p></p><article></article></section>'
 const form=root.querySelector('form'),input=root.querySelector('input')
 function draw(){
   const area=root.querySelector('article')
   area.replaceChildren()
   root.querySelector('p').textContent=tasks.filter(t=>t.done).length+' of '+tasks.length+' complete'
   for(const task of tasks){
     const row=document.createElement('div')
     row.className='row event'
     row.innerHTML='<input aria-label="Complete task" type="checkbox"><span></span><button aria-label="Delete task">×</button>'
     row.children[0].checked=task.done
     row.children[0].onchange=()=>{task.done=!task.done;store(tasks);draw()}
     row.children[1].textContent=task.text
     row.children[2].onclick=()=>{tasks.splice(tasks.indexOf(task),1);store(tasks);draw()}
     area.append(row)
   }
 }
 form.onsubmit=e=>{
   e.preventDefault()
   if(input.value.trim())tasks.push({text:input.value.trim(),done:false})
   input.value='';store(tasks);draw()
 }
 draw()
}
