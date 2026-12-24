"use strict";
const handles=new Map();
const layoutViews=new Set();
api.runtime.onConnect.addListener(port=>{
 if(port.name!=="layout-view")return;
 layoutViews.add(port);
 port.onDisconnect.addListener(()=>layoutViews.delete(port));
});
let optionsQueue=Promise.resolve(),settingsTab=null;
api.tabs.onRemoved.addListener(id=>{if(settingsTab===id)settingsTab=null;});
async function openSettings(route){
 const path=api.runtime.getURL("options.html");
 if(settingsTab!==null){
  try{
   const tab=await api.tabs.get(settingsTab);
   if(tab.url&&tab.url.split("#")[0]!==path)throw Error("Tab changed");
   await api.tabs.update(tab.id,{active:true});
   await api.windows.update(tab.windowId,{focused:true}).catch(()=>{});
   await api.runtime.sendMessage({type:"optionsRoute",route}).catch(()=>{});
   return;
  }catch{settingsTab=null;}
 }
 const suffix=["timeline","welcome","ai"].includes(route)?"#"+route:"";
 const win=await api.windows.getLastFocused({windowTypes:["normal"]});
 const tab=await api.tabs.create({windowId:win.id,url:path+suffix,active:true});
 settingsTab=tab.id;
}
function panel(page,query=""){
 if(page!=="options")return showPanel(page,query);
 const result=optionsQueue.then(()=>openSettings(query));
 optionsQueue=result.catch(()=>{});
 return result;
}
async function showPanel(page,query=""){

 const old=handles.get(page);
 if(old){
   try{
    await api.windows.update(old,{focused:true});

    if(page==="search")await api.runtime.sendMessage({type:"focusSearch",query}).catch(()=>{});
    return;
   }catch{handles.delete(page);}
 }
 const search=page==="search";
 if(search)initialQuery=query;
 const info=await api.windows.create({url:api.runtime.getURL(page+".html"),type:"popup",
   width:Math.min(screen.availWidth-20,search?1270:1440),height:Math.min(screen.availHeight-50,870)});
 handles.set(page,info.id);
}
api.windows.onRemoved.addListener(id=>{for(const [k,v] of handles)if(v===id)handles.delete(k);});
let initialQuery="";
api.runtime.onMessage.addListener((msg,sender)=>{
 if(msg.type==="settingsReady"&&sender.tab&&sender.url?.split("#")[0]===api.runtime.getURL("options.html"))settingsTab=sender.tab.id;
 if(msg.type==="openOptions")return panel("options");
 if(msg.type==="templates")return panel("templates");
 if(msg.type==="initialQuery"){const value=initialQuery; initialQuery="";return Promise.resolve(value);}
});
legacyBridge.events.listen(async raw=>{
 const a=decodeLegacyAction(raw);
 if(!a)return;
 try{
  switch(a.kind){
   case "ai":await aiRequest(a);break;
   case "aiSettings":await panel("options","ai");break;
   case "manualColumns":await safeLocal.set({manualColumns:true});break;
   case "note":{
    let ok=false;
    try{
     const key="note:"+a.key;
     if(a.value)await safeLocal.set({[key]:a.value});
     else await safeLocal.remove(key);
     ok=true;
    }finally{await legacyBridge.events.finishNote(a.key,ok);}
    break;
   }
   case "layout":{
    for(const port of layoutViews){
     try{port.postMessage({mode:a.mode});}catch{layoutViews.delete(port);}
    }
    const values={layoutChoice:a.remember?{mode:a.mode,lastSide:a.lastSide}:null};
    if(a.explicit){
     const current=await prefs();
     if(current.nativeLayout)values.options={...current,nativeLayout:false,headerChoiceVersion:3,templateButtonVersion:1};
    }
    await safeLocal.set(values);
    break;
   }
   case "templates":case "contacts":await panel(a.kind);break;
   case "usedTemplate":await safeLocal.set({["used:"+a.id]:Date.now()});break;
   case "settings":await panel("options",a.section);break;
   case "search":await panel("search",a.focusOnly||a.scope?a:(a.query||""));break;
   case "reply":{
    let tabId=-1;
    try{
     const tab=await api.compose.beginReply(a.id,a.mode==="all"?"replyToAll":"replyToSender");
     tabId=tab.id;
    }finally{await legacyBridge.events.finishReply(a.request,tabId);}
    break;
   }
  }
 }catch(e){console.error("ShiftBird",e);}
});
async function setup(first=false){
 const o=await prefs();
 const {library}=await safeLocal.get("library");
 if(library)o.snippets=library.items;
 o.snippets=o.snippets.map(normalizeTemplate);
 if(first)o.privateNotes=Object.entries(await safeLocal.get(null)).filter(([k,v])=>k.startsWith("note:")&&typeof v==="string").map(([k,v])=>[k.slice(5),v]);
 o.layoutChoice=(await safeLocal.get("layoutChoice")).layoutChoice;
 o.lang=resolveLang(o);
 o.strings={...cbLanguages[o.lang],...aiStrings[o.lang]};
 o.names=Object.fromEntries(Object.entries(actions).map(([k,v])=>[k,translate(o.lang,...v)]));
 if(o.integration==="native"){
  Object.assign(o,integrationPreset("native"),{tabs:"always",hideSpaces:false,showMenu:true,showFolder:true,showTools:false});
 }
 o.actionPlan=messageActions({...o,headBar:o.headBar&&o.replaceHeader});
 const c=await aiConfig();if(c.enabled)o.ai=c;
 await legacyBridge.events.configure(JSON.stringify(o));
}
api.storage.onChanged.addListener(ch=>{if(ch.options||ch.library||ch.assistant)started.then(()=>setup()).catch(()=>console.error("ShiftBird settings unavailable"));});
// Do not infer first installation from missing preferences on update.
api.runtime.onInstalled.addListener(async details=>{
 const data=await safeLocal.get(["welcomeSeen","options","layoutChoice"]);
 if(details.reason==="update"&&!data.welcomeSeen&&!data.options){
  await started;
  const options={...defaults,...integrationPreset("legacy"),headerChoiceVersion:3,templateButtonVersion:1};
  await legacyBridge.layout.run(data.layoutChoice?.mode||"bottom");
  await safeLocal.set({welcomeSeen:true,options});
  return;
 }
 if(details.reason!=="install"||data.welcomeSeen||data.options||data.layoutChoice)return;
 await safeLocal.set({welcomeSeen:true,integrationVersion:2});
 await started;
 await panel("options","welcome");
});
const started=safeLocal.migrate().then(()=>setup(true)).catch(()=>console.error("ShiftBird storage or startup error"));
