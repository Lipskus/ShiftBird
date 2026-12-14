"use strict";
const handles=new Map();
const layoutViews=new Set();
api.runtime.onConnect.addListener(port=>{
 if(port.name!=="layout-view")return;
 layoutViews.add(port);
 port.onDisconnect.addListener(()=>layoutViews.delete(port));
});
async function panel(page,query=""){
 const old=handles.get(page);
 if(old){
   try{
    await api.windows.update(old,{focused:true});
    if(page==="search")await api.runtime.sendMessage({type:"focusSearch",query}).catch(()=>{});
    return;
   }catch{handles.delete(page);}
 }
 const search=page==="search";
 const info=await api.windows.create({url:api.runtime.getURL(page+".html"),type:"popup",
   width:Math.min(screen.availWidth-20,search?1270:page==="options"?820:1440),height:Math.min(screen.availHeight-50,page==="options"?760:870)});
 handles.set(page,info.id);
}
api.windows.onRemoved.addListener(id=>{for(const [k,v] of handles)if(v===id)handles.delete(k);});
let initialQuery="";
api.runtime.onMessage.addListener(msg=>{
 if(msg.type==="templates")return panel("templates");
 if(msg.type==="initialQuery"){const value=initialQuery; initialQuery="";return Promise.resolve(value);}
});
api.classicBird.onAction.addListener(async raw=>{
 const a=JSON.parse(raw);
 try{
  switch(a.kind){
   case "manualColumns":await api.storage.local.set({manualColumns:true});break;
   case "note":{
    let ok=false;
    try{
     const key="note:"+a.key;
     if(a.value)await api.storage.local.set({[key]:a.value});
     else await api.storage.local.remove(key);
     ok=true;
    }finally{await api.classicBird.finishNote(a.key,ok);}
    break;
   }
   case "layout":{
    for(const port of layoutViews){
     try{port.postMessage({mode:a.mode});}catch{layoutViews.delete(port);}
    }
    await api.storage.local.set({layoutChoice:a.remember?{mode:a.mode,lastSide:a.lastSide}:null});
    break;
   }
   case "templates":case "contacts":await panel(a.kind);break;
   case "usedTemplate":await api.storage.local.set({["used:"+a.id]:Date.now()});break;
   case "settings":await panel("options");break;
   case "search":initialQuery=a.scope?a:(a.query||"");await panel("search",initialQuery);break;
   case "reply":{
    let tabId=-1;
    try{
     const tab=await api.compose.beginReply(a.id,a.mode==="all"?"replyToAll":"replyToSender");
     tabId=tab.id;
    }finally{await api.classicBird.finishReply(a.request,tabId);}
    break;
   }
  }
 }catch(e){console.error("ClassicBird",e);}
});
async function setup(first=false){
 const o=await prefs();
 const {library}=await api.storage.local.get("library");
 if(library)o.snippets=library.items;
 o.snippets=o.snippets.map(normalizeTemplate);
 if(first)o.privateNotes=Object.entries(await api.storage.local.get(null)).filter(([k,v])=>k.startsWith("note:")&&typeof v==="string").map(([k,v])=>[k.slice(5),v]);
 o.layoutChoice=(await api.storage.local.get("layoutChoice")).layoutChoice;
 o.lang=resolveLang(o);
 o.strings=cbLanguages[o.lang]||{};
 o.names=Object.fromEntries(Object.entries(actions).map(([k,v])=>[k,translate(o.lang,...v)]));
 await api.classicBird.configure(JSON.stringify(o));
}
api.storage.onChanged.addListener(ch=>{if(ch.options||ch.library)setup().catch(console.error);});
setup(true).catch(console.error);
