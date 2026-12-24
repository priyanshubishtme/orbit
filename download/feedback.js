import "./feedback.css";
const setups=document.querySelectorAll("[data-setup]");
for(const tab of setups)tab.onclick=()=>{
  for(const item of setups){
    item.ariaPressed=String(item===tab);
    document.getElementById(item.dataset.setup+"-setup").hidden=item!==tab;
  }
};
const root = document.querySelector("#feedback");
const provider=import.meta.env.VITE_ORBIT_FEEDBACK_URL;
const action=root.querySelector("[data-google]");
if(provider){
  const url = new URL(provider);
  if(url.origin!=="https://docs.google.com"||url.username||url.password||
    !/^\/forms\/d\/(?:e\/)?[\w-]+\/viewform$/.test(url.pathname))
    throw Error("A published Google Forms respondent URL is required.");
  action.href = url.origin+url.pathname;
  action.hidden=false;
}
const form=root.querySelector("form");
const preview=root.querySelector("output");
const publish=root.querySelector("[data-review]");
form.addEventListener("input",()=>{
  preview.hidden=publish.hidden=true;
  publish.removeAttribute("href");
});
form.addEventListener("submit",event=>{
  event.preventDefault();
  const data=new FormData(form);
  const title="Orbit · "+data.get("area")+" · "+data.get("kind");
  const body=[
    "Using "+data.get("edition")+" · "+data.get("rating")+" / 5",
    "## What I tried",data.get("experience").trim(),
    "## What I’d like to see",data.get("suggestion").trim()
  ].join("\n\n");
  preview.textContent=body;
  if(!data.get("experience").trim()||!data.get("suggestion").trim()){
    preview.hidden=false;
    preview.textContent="Add an example and a suggestion before previewing.";
    return;
  }
  const target=new URL("https://github.com/priyanshubishtme/orbit/issues/new");
  target.searchParams.set("title",title);
  target.searchParams.set("body",body);
  publish.href=target.href;
  publish.hidden=preview.hidden=false;
  publish.focus();
});
