const paths={
  "Exam prep":[
    "Choose the hardest topic. Write five questions from memory.",
    "Answer the questions without notes. Mark the gaps.",
    "Rework two missed questions and explain the steps aloud.",
    "Take a timed practice set. Compare your score to yesterday’s."
  ],
  "Build a website":[
    "Sketch a homepage. List the three actions a visitor should take.",
    "Build a semantic HTML page with a heading, navigation and main content.",
    "Use CSS grid to fit the layout into a phone and a laptop screen.",
    "Add an interactive menu. Test keyboard navigation and fix a rough edge."
  ],
  "Data detective":[
    "Choose a dataset. Write one measurable question and define its units.",
    "Count missing values and duplicates. Document what you changed.",
    "Group observations and plot the measure for each group.",
    "Write a conclusion with one limitation and one follow-up question."
  ]
};
export function pathsPanel(state,save,paintTimer){
  const $=id=>document.getElementById(id),menu=$("pathSelect");
  for(const name of Object.keys(paths))menu.add(new Option(name,name));
  for(const name of Object.keys(paths))if(!Number.isInteger(state.stages[name]))state.stages[name]=0;
  menu.value=state.mission?.name||Object.keys(paths)[0];
  function refresh(){
    const name=menu.value,level=state.stages[name];
    $("pathList").replaceChildren();
    paths[name].forEach((task,i)=>{
      const row=document.createElement("article");
      row.innerHTML="<strong></strong><p></p>";
      row.firstChild.textContent=(i<level?"✓ ":"")+"Stage "+(i+1);
      row.lastChild.textContent=task;
      if(level===i){
        row.className="current";
        const button=document.createElement("button");
        button.disabled=!!state.mission||state.until>0||state.remaining!==state.minutes*60;
        button.textContent=state.mission?.name===name?"In progress":button.disabled?"Finish current session first":"Start "+state.minutes+" min stage";
        button.onclick=()=>{
          state.goal=task;$("focus-goal").value=task;state.mission={name,i};
          state.until=Date.now()+state.minutes*60000;save();paintTimer();$("quests").close();
        };
        row.append(button);
      }
      $("pathList").append(row);
    });
  }
  menu.onchange=refresh;
  document.querySelector('[data-open="quests"]').addEventListener("click",refresh);
  return ()=>{
    if(state.mission){
      const {name,i}=state.mission;
      if(state.stages[name]===i){state.stages[name]++;state.coins+=5}
      state.mission=null;refresh();
    }
  };
}
