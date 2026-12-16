(async()=>{

 const wait=async f=>{for(let i=0;i<180;i++){if(f())return;await new Promise(r=>setTimeout(r,60))}throw Error("timeout "+location.hash+" "+el("status").textContent+" "+el("heading").textContent+" "+el("aiStatus").textContent)};
 const assert=(ok,key)=>{if(!ok)throw Error(key)};
 try{
  await wait(()=>el("aiAdd").onclick&&!el("aiSave").disabled);
  const old=await safeLocal.get("assistant");
  const marker="Synthetic_"+String.fromCharCode(75,101,121,45,57,51);
  const url=el("url").value;
  if(!old.assistant){
   await api.storage.local.set({"note:legacy-test":"legacy-value",saved:[{name:"legacy-value"}],"map:old":["legacy-value"]});
   await safeLocal.migrate();
   const migrated=await api.storage.local.get(null);
   assert(!JSON.stringify(migrated).includes("legacy-value")&&!migrated["note:legacy-test"]&&migrated.saved.sbSealed===1,"migration");
   el("model").value=marker+"Model";
   el("remember").click();el("key").value=marker;
   document.querySelectorAll("#aiTabs button")[1].click();el("reviewFirst").click();el("quotes").click();
   document.querySelectorAll("#aiTabs button")[2].click();el("aiAdd").click();
   for(const [id,v] of [["name",marker+"Name"],["scope","read"],["text",marker+" próbny 🔒 "]]){el(id).value=v;el(id).oninput();}
   el("vars").children[2].click();el("aiSave").click();
   await wait(()=>!el("aiSave").disabled);
   const c=(await safeLocal.get("assistant")).assistant;
   assert(c?.model===marker+"Model","model not saved");
   c.enabled=true;c.models.push("second-model");
   await api.runtime.sendMessage({type:"ai-save",config:c,key:"",remember:true,forget:false});
   await safeLocal.set({["note:"+marker]:marker,saved:[{title:marker}],library:{items:[],categories:[marker]},importUndo:{entries:[marker]}});
  }else{
   assert(el("enabled").checked&&el("model").value===marker+"Model"&&el("models").options.length===3,"model list");
   assert(el("reviewFirst").checked&&!el("quotes").checked&&el("mask").checked,"privacy");
   assert(el("text").value.includes("próbny 🔒")&&el("text").value.includes("{{message}}")&&el("scope").value==="read","prompts");
   assert((await safeLocal.get(null))["note:"+marker]===marker,"note reload");
   const stored=await safeLocal.get(null);
   assert(stored.saved[0].title===marker&&stored.library.categories[0]===marker&&stored.importUndo.entries[0]===marker,"profile records");
  }
  assert((await safeLocal.get("note:legacy-test"))["note:legacy-test"]==="legacy-value","legacy note");
  assert(await api.runtime.sendMessage({type:"ai-key-status",url}),"credential unavailable");
  assert(!await api.runtime.sendMessage({type:"ai-key-status",url:url+"/other"}),"wrong endpoint");
  const raw=await api.storage.local.get(null);
  assert(!JSON.stringify(raw).includes(marker)&&raw.assistant.sbSealed===1,"plaintext");
  if(old.assistant){
   assert(el("forget").tagName==="BUTTON"&&!el("forget").disabled,"forget button");
   window.confirm=()=>true;
   await el("forget").onclick();
   assert(!await api.runtime.sendMessage({type:"ai-key-status",url}),"forget");
  }
  document.title=old.assistant?"QA-RESTORED":"QA-STORED";
 }catch(e){document.title="QA-ERROR "+String(e);}
})();
