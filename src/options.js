"use strict";
const fields=["theme","lang","tabs"], flags=["balanceColumns","darkText","compactHeader","hideSpaces","quick","labels","classic","compact","doubleClick","rememberLayout","rememberSizes"];
const choices=[...document.querySelectorAll('input[name="layout"]')];
function showLayout(mode){
 const tile=choices.find(x=>x.value===mode);
 if(!tile)return;
 tile.checked=true;
 el("doubleClick").disabled=mode==="window";
 el("doubleClick").closest("label").title=mode==="window"?tr("W trybie osobnych okien dwuklik zawsze otwiera wiadomość.","Separate windows always open on double-click."):"";
}
let selected="bottom";
async function selectLayout(mode){
 try{selected=await api.classicBird.layout(mode);showLayout(selected);}
 catch{
  showLayout(selected);
  el("status").textContent=tr("Nie udało się zmienić układu.","Could not change layout.");
 }
}
for(const choice of choices)choice.onchange=()=>{if(choice.checked)selectLayout(choice.value);};
const layoutView=api.runtime.connect({name:"layout-view"});
layoutView.onMessage.addListener(msg=>{
 selected=msg.mode;showLayout(selected);
});
function display(o){
 applyTheme(o);document.title=tr("Ustawienia","Settings")+" – ClassicBird";
 for(const k of fields)el(k).value=o[k];
 for(const k of flags)el(k).checked=o[k];
 el("buttons").replaceChildren();
 for(const [k,v] of Object.entries(actions)){
  const l=node("label"),b=node("input");b.type="checkbox";b.value=k;b.checked=o.buttons.includes(k);
  l.append(b,tr(...v));el("buttons").append(l);
 }
 showLayout(selected);
}
function read(){
 const o={templateButtonVersion:1,headerChoiceVersion:3,buttons:[...el("buttons").querySelectorAll(":checked")].map(b=>b.value),snippets:[]};
 for(const k of fields)o[k]=el(k).value;
 for(const k of flags)o[k]=el(k).checked;
 
 return o;
}
el("theme").onchange=el("lang").onchange=()=>display(read());
el("add").onclick=()=>api.runtime.sendMessage({type:"templates"});
el("reset").onclick=()=>{display({...defaults,snippets:read().snippets});selectLayout("bottom");};
el("save").onclick=async()=>{
 const options=read();options.snippets=(await prefs()).snippets;
 if(options.snippets.some(s=>!s.title||!s.body.trim())){el("status").textContent=tr("Uzupełnij szablon.","Complete the template.");return;}
 try{await api.storage.local.set({options,manualColumns:!options.balanceColumns});el("status").textContent=tr("Zapisano","Saved");}
 catch(e){el("status").textContent=e.message;}
};
document.addEventListener("input",()=>el("status").textContent="");
prefs().then(o=>{display(o);selectLayout("current");});

el("coffee").addEventListener("click",async event=>{
 event.preventDefault();
 const url=event.currentTarget.href;
 const fallback=el("coffeeFallback");
 fallback.hidden=true;
 try{await api.windows.openDefaultBrowser(url);}
 catch{
  fallback.textContent=tr("Skopiuj adres do przeglądarki", "Copy this address into your browser")+" — "+url;
  fallback.hidden=false;
 }
});
