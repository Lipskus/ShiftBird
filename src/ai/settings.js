"use strict";
for(const [code,words] of Object.entries(aiStrings))Object.assign(cbLanguages[code],words);
async function initAssistant(active=0){
 const el=id=>document.getElementById(({save:"aiSave",status:"aiStatus",add:"aiAdd"})[id]||id);
 el("save").disabled=el("test").disabled=true;
 el("status").textContent="";
 try{
 el("key").value="";
 el("vars").replaceChildren();
 const c={...SB.defaults,...(await safeLocal.get("assistant")).assistant};
 const msg=t=>el("status").textContent=t;
 const tabs=[...document.querySelectorAll("#aiTabs button")];
 tabs.forEach((b,i)=>b.onclick=()=>tabs.forEach((t,j)=>{t.setAttribute("aria-pressed",i===j);el("aiPanel").querySelectorAll("section")[j].hidden=i!==j;}));tabs[active].click();
 const flags=["enabled","mask","reviewFirst","signature","quotes","stream"];
 for(const k of flags)el(k).checked=c[k];
 for(const k of ["url","model","limit","output","timeout"])el(k).value=c[k];
 const urls=["","http://127.0.0.1:11434/v1","http://127.0.0.1:1234/v1","http://127.0.0.1:8000/v1","https://api.openai.com/v1"];
 el("provider").selectedIndex=Math.max(0,urls.indexOf(c.url));
 let models=[];
 function showModels(values){
  models=[...new Set(values.filter(x=>typeof x==="string"&&x.trim()&&x.length<=256))].slice(0,500);
  const menu=el("models"),label=tr("Dostępne modele","Available models");
  menu.setAttribute("aria-label",label);
  menu.replaceChildren(new Option(label,""),...models.map(x=>new Option(x,x)));
  menu.disabled=!models.length;
  menu.value=models.includes(el("model").value)?el("model").value:"";
 }
 showModels([c.model,...(c.models||[])]);
 el("models").onchange=()=>{if(el("models").value)el("model").value=el("models").value;};
 el("model").oninput=()=>{el("models").value=models.includes(el("model").value)?el("model").value:"";};
 el("remember").checked=!!c.rememberKey;
 let hasKey=!!c.requiresKey,changedURL=false;
 function keyState(){
  el("forget").disabled=!(el("key").value||hasKey&&!changedURL);
 }
 el("key").oninput=keyState;
 el("forget").onclick=async()=>{
  if(busy)return;
  if(hasKey&&!changedURL){
   if(!confirm(tr("Usuń klucz","Forget key")+"?\n"+c.url))return;
   busy=true;el("forget").disabled=el("save").disabled=el("test").disabled=true;
   try{
    if(!await api.runtime.sendMessage({type:"ai-forget",url:c.url}))throw Error();
    hasKey=false;msg(tr("Zapisano.","Saved."));
   }catch{msg(tr("Sprawdź adres, polecenia i uprawnienia.","Check URL, prompts and permissions."));return;}
   finally{busy=false;el("save").disabled=el("test").disabled=false;keyState();}
  }
  el("key").value="";el("remember").checked=false;keyState();
 };
 keyState();
 el("url").oninput=()=>{el("provider").selectedIndex=Math.max(0,urls.indexOf(el("url").value.trim()));el("key").value="";el("remember").checked=false;changedURL=true;keyState();showModels([]);el("model").value="";msg("");};
 el("provider").onchange=()=>{el("url").value=urls[el("provider").selectedIndex];el("url").oninput();};
 if(c.requiresKey&&!await api.runtime.sendMessage({type:"ai-key-status",url:c.url}))msg(tr("Po restarcie podaj klucz ponownie.","Re-enter your key after restarting."));
 let list=SB.prompts(c.prompts),idx=0;
 function variables(){
  for(const b of el("vars").children)b.disabled=!list[idx]||(list[idx].scope==="write"&&["{{sender}}","{{thread}}"].includes(b.textContent));
 }
 function refresh(){
  el("list").replaceChildren(...list.map(p=>node("option",p.name)));
  el("list").selectedIndex=idx;
  for(const id of ["list","del","export"])el(id).disabled=!list.length;
  el("add").disabled=list.length>=50;
  variables();
  for(const k of ["name","scope","text"]){el(k).disabled=!list[idx];el(k).value=list[idx]?.[k]||"";}
 }
 for(const k of ["name","scope","text"])el(k).oninput=()=>{list[idx][k]=el(k).value;if(k==="scope")variables();el("list").options[idx].textContent=list[idx].name;};
 el("list").onchange=()=>{idx=el("list").selectedIndex;refresh();};
 el("add").onclick=()=>{if(list.length>=50)return;idx=list.length;list.push({name:tr("Nowe polecenie","New prompt"),scope:"both",text:""});refresh();el("name").select();};
 el("del").onclick=()=>{list.splice(idx,1);idx=0;refresh();};
 for(const k of ["subject","sender","message","thread","selection","language"]){
  const b=node("button","{{"+k+"}}");el("vars").append(b);b.onclick=()=>{const t=el("text");if(!t.disabled){t.setRangeText(b.textContent,t.selectionStart,t.selectionEnd,"end");t.oninput();t.focus();}};
 }
 refresh();
 el("export").onclick=()=>{if(!confirm(tr("Eksport JSON nie jest szyfrowany. Kontynuować?","JSON export is unencrypted. Continue?")))return;const a=node("a");a.href=URL.createObjectURL(new Blob([JSON.stringify(list,null,2)],{type:"application/json"}));a.download="ShiftBird-prompts.json";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000);};
 el("import").onclick=()=>el("file").click();
 el("file").onchange=async()=>{try{const f=el("file").files[0];if(f.size>500000)throw Error();const first=list.length;list=SB.prompts([...list,...JSON.parse(await f.text())]);idx=first<list.length?first:0;refresh();}catch{msg(tr("Nieprawidłowy plik.","Invalid file."));}el("file").value="";};
 let busy=false;
 el("aiCancel").onclick=()=>{if(!busy)initAssistant(tabs.findIndex(t=>t.getAttribute("aria-pressed")==="true"));};
 el("save").disabled=el("test").disabled=false;
 for(const k of ["save","test"])el(k).onclick=async()=>{
  if(busy)return;
  busy=true;el("test").disabled=el("save").disabled=true;
  const test=k==="test";
  try{
   const config={};
   for(const f of flags)config[f]=el(f).checked;
   for(const f of ["limit","output","timeout"]){
    if(!el(f).checkValidity()||!el(f).value){tabs[0].click();el(f).focus();return msg(tr("Sprawdź limity.","Check limits."));}
    config[f]=+el(f).value;
   }
   config.model=el("model").value.trim();
   if(!test){
    const bad=list.findIndex(p=>!p.name.trim()||!p.text.trim());
    if(bad>=0){idx=bad;refresh();tabs[2].click();el(!list[idx].name.trim()?"name":"text").focus();return msg(tr("Uzupełnij nazwę i instrukcję.","Enter the prompt name and instruction."));}
    const incompatible=list.findIndex(p=>p.scope==="write"&&/{{(sender|thread)}}/.test(p.text));
    if(incompatible>=0){idx=incompatible;refresh();tabs[2].click();el("scope").focus();return msg("{{sender}}, {{thread}} → "+tr("Czytanie","Reading"));}
    config.prompts=SB.prompts(list);
   }
   const ep=SB.endpoint(el("url").value.trim());
   config.url=ep.url;
   const key=el("key").value.trim(),forget=changedURL&&!key,remember=el("remember").checked;
   if(!test&&config.enabled&&!config.model){tabs[0].click();el("model").focus();return msg(tr("Wybierz model.","Choose a model."));}
   config.models=[...new Set([config.model,...models])].filter(Boolean).slice(0,500);
   if(test||config.enabled){
    if(!await api.permissions.request({origins:[ep.origin]}))return msg(tr("Brak uprawnienia.","Permission denied."));
   }
   msg("…");
   const r=await api.runtime.sendMessage({type:"ai-"+k,config,key,forget,remember});
   if(test){
    if(r.error)return msg(tr("Błąd połączenia","Connection failed")+" · "+r.error);
    if(SB.endpoint(el("url").value.trim()).url!==config.url)return msg("");
    if(!el("model").value.trim()&&r.models.length)el("model").value=r.models[0];
    showModels(r.models);
    msg(tr("Dostępne modele","Available models")+": "+r.models.length);
   }else{
    if(!r)throw Error();
    c.url=config.url;
    el("key").value="";hasKey=!!(key||!forget&&hasKey);changedURL=false;keyState();
    el("remember").checked=r.remembered;showModels(config.models);
    msg(r.missing?tr("Po restarcie podaj klucz ponownie.","Re-enter your key after restarting."):tr("Zapisano.","Saved."));
    for(const origin of (await api.permissions.getAll()).origins||[]){
     if(/^https?:/.test(origin)&&(!config.enabled||origin!==ep.origin))await api.permissions.remove({origins:[origin]});
    }
   }
  }catch{msg(tr("Sprawdź adres, polecenia i uprawnienia.","Check URL, prompts and permissions."));}
  finally{busy=false;el("test").disabled=el("save").disabled=false;}
 };
 }catch{el("save").disabled=el("test").disabled=true;el("status").textContent=tr("Nie można odczytać ustawień.","Cannot read settings.");}
}
