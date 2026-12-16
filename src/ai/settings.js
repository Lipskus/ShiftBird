"use strict";
(async()=>{
 for(const [code,words] of Object.entries(aiStrings))Object.assign(cbLanguages[code],words);
 applyTheme(await prefs());
 const c={...SB.defaults,...(await api.storage.local.get("assistant")).assistant};
 const msg=t=>el("status").textContent=t;
 const tabs=[...document.querySelectorAll("nav button")];
 tabs.forEach((b,i)=>b.onclick=()=>tabs.forEach((t,j)=>{t.setAttribute("aria-pressed",i===j);document.querySelectorAll("section")[j].hidden=i!==j;}));tabs[0].click();
 const flags=["enabled","mask","reviewFirst","signature","quotes","stream"];
 for(const k of flags)el(k).checked=c[k];
 for(const k of ["url","model","limit","output","timeout"])el(k).value=c[k];
 const urls=["","http://127.0.0.1:11434/v1","http://127.0.0.1:1234/v1","http://127.0.0.1:8000/v1","https://api.openai.com/v1"];
 el("provider").selectedIndex=Math.max(0,urls.indexOf(c.url));
 el("url").oninput=()=>{el("key").value="";el("forget").checked=true;el("models").replaceChildren();};
 el("provider").onchange=()=>{el("url").value=urls[el("provider").selectedIndex];el("url").oninput();el("model").value="";};
 if(c.requiresKey)msg(tr("Po restarcie podaj klucz ponownie.","Re-enter your key after restarting."));
 let list=SB.prompts(c.prompts),idx=0;
 function refresh(){
  el("list").replaceChildren(...list.map(p=>node("option",p.name)));
  el("list").selectedIndex=idx;
  for(const id of ["list","del","export"])el(id).disabled=!list.length;
  el("add").disabled=list.length>=50;
  for(const b of el("vars").children)b.disabled=!list[idx];
  for(const k of ["name","scope","text"]){el(k).disabled=!list[idx];el(k).value=list[idx]?.[k]||"";}
 }
 for(const k of ["name","scope","text"])el(k).oninput=()=>{list[idx][k]=el(k).value;el("list").options[idx].textContent=list[idx].name;};
 el("list").onchange=()=>{idx=el("list").selectedIndex;refresh();};
 el("add").onclick=()=>{if(list.length>=50)return;idx=list.length;list.push({name:tr("Nowe polecenie","New prompt"),scope:"both",text:""});refresh();el("name").select();};
 el("del").onclick=()=>{list.splice(idx,1);idx=0;refresh();};
 for(const k of ["subject","sender","message","thread","selection","language"]){
  const b=node("button","{{"+k+"}}");el("vars").append(b);b.onclick=()=>{const t=el("text");if(!t.disabled){t.setRangeText(b.textContent,t.selectionStart,t.selectionEnd,"end");t.oninput();t.focus();}};
 }
 refresh();
 el("export").onclick=()=>{const a=node("a");a.href=URL.createObjectURL(new Blob([JSON.stringify(list,null,2)],{type:"application/json"}));a.download="ShiftBird-prompts.json";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000);};
 el("import").onclick=()=>el("file").click();
 el("file").onchange=async()=>{try{const f=el("file").files[0];if(f.size>500000)throw Error();list=SB.prompts([...list,...JSON.parse(await f.text())]);idx=0;refresh();}catch{msg(tr("Nieprawidłowy plik.","Invalid file."));}el("file").value="";};
 for(const k of ["save","test"])el(k).onclick=async()=>{
  try{
   const test=k==="test",config={};
   for(const f of flags)config[f]=el(f).checked;
   for(const f of ["limit","output","timeout"]){if(!el(f).checkValidity()||!el(f).value)return msg(tr("Sprawdź limity.","Check limits."));config[f]=+el(f).value;}
   config.model=el("model").value.trim();
   config.prompts=SB.prompts(list);
   config.url=el("url").value.trim();
   const key=el("key").value,forget=el("forget").checked;
   if(!test&&!config.enabled){
    try{config.url=SB.endpoint(config.url).url;}catch{config.url=SB.defaults.url;}
   }
   if(test||config.enabled){
    const ep=SB.endpoint(config.url);config.url=ep.url;
    if(!test&&!config.model)return msg(tr("Wybierz model.","Choose a model."));
    if(!await api.permissions.request({origins:[ep.origin]}))return msg(tr("Brak uprawnienia.","Permission denied."));
   }
   msg("…");
   const r=await api.runtime.sendMessage({type:"ai-"+k,config,key,forget});
   if(test){
    if(r.error)return msg(tr("Błąd połączenia","Connection failed")+" · "+r.error);
    el("models").replaceChildren(...r.models.map(x=>new Option(x,x)));
    if(!config.model&&r.models.length)el("model").value=r.models[0];
    msg(tr("Dostępne modele","Available models")+": "+r.models.length);
   }else{
    if(!r)throw Error();
    el("key").value="";el("forget").checked=false;
    msg(tr("Zapisano.","Saved."));
    for(const origin of (await api.permissions.getAll()).origins||[]){
     if(/^https?:/.test(origin)&&(!config.enabled||origin!==SB.endpoint(config.url).origin))await api.permissions.remove({origins:[origin]});
    }
   }
  }catch{msg(tr("Sprawdź adres, polecenia i uprawnienia.","Check URL, prompts and permissions."));}
 };
})();
