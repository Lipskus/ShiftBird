"use strict";
const jobs=new Map();
let credential={};
const aiConfig=async()=>({...SB.defaults,...(await safeLocal.get("assistant")).assistant});
async function aiFetch(c,key,payload,part,ctrl){
 const ep=SB.endpoint(c.url);
 if(!await api.permissions.contains({origins:[ep.origin]}))throw Error("permission");
 const headers={"Content-Type":"application/json"};
 if(key)headers.Authorization="Bearer "+key;
 const timer=setTimeout(()=>ctrl.abort(),c.timeout*1000);
 try{
  const res=await fetch(ep.url+(payload?"/chat/completions":"/models"),{method:payload?"POST":"GET",headers,body:payload?JSON.stringify(payload):undefined,credentials:"omit",redirect:"error",referrerPolicy:"no-referrer",cache:"no-store",signal:ctrl.signal});
  if(!res.ok)throw Error("HTTP "+res.status);
  const reader=res.body.getReader(),dec=new TextDecoder();
  let buf="",bytes=0,result="",done=false;
  const parse=line=>{
   if(!line.startsWith("data:"))return;
   const val=line.slice(5).trim();
   if(!val)return;
   if(val==="[DONE]"){done=true;return;}
   const obj=JSON.parse(val);
   if(obj.error)throw Error("response");
   const delta=obj.choices?.[0]?.delta?.content;
   if(typeof delta==="string"){result+=delta;part(delta);}
  };
  const stream=payload?.stream&&res.headers.get("content-type")?.includes("event-stream");
  while(!done){
   const chunk=await reader.read();
   if(chunk.done)break;
   if((bytes+=chunk.value.length)>2097152){ctrl.abort();throw Error("limit");}
   buf+=dec.decode(chunk.value,{stream:true});
   if(stream){const lines=buf.split("\n");buf=lines.pop();for(const line of lines)parse(line);}
  }
  buf+=dec.decode();
  if(stream){if(buf.trim())parse(buf);if(done)await reader.cancel();}
  else{
   const obj=JSON.parse(buf);
   if(!payload)return obj.data.map(x=>x.id).filter(x=>typeof x==="string").slice(0,500);
   result=obj.choices?.[0]?.message?.content;
  }
  if(typeof result!=="string"||!result.trim())throw Error("response");
  return result.trim();
 }finally{clearTimeout(timer);}
}
function aiError(e){
 if(e.name==="AbortError")return "timeout";
 return /^(HTTP \d{3}|permission|input|limit|response|key|disabled|missing)$/.test(e.message)?e.message:"connection";
}
async function keyFor(url){
 if(credential.url===url&&credential.key)return credential.key;
 const {aiSecret}=await safeLocal.get("aiSecret");
 return aiSecret?.url===url?aiSecret.key:"";
}
api.runtime.onMessage.addListener((m,s)=>{
 if(s.url?.split("#")[0]!==api.runtime.getURL("options.html"))return;
 if(m.type==="ai-forget")return (async()=>{
  const c=await aiConfig();
  if(c.url!==m.url)return false;
  c.requiresKey=false;c.rememberKey=false;
  await safeLocal.set({assistant:c,aiSecret:null});
  credential={};
  for(const job of jobs.values())job.ctrl.abort();
  jobs.clear();
  return true;
 })();
 if(m.type==="ai-key-status")return keyFor(m.url).then(Boolean);
 if(m.type==="ai-save")return (async()=>{
  const c=m.config;
  c.url=SB.endpoint(c.url).url;
  c.prompts=SB.prompts(c.prompts);
  const old=await aiConfig();
  const key=m.key||(!m.forget?await keyFor(c.url):"");
  c.requiresKey=!!key||(!m.forget&&c.url===old.url&&!!old.requiresKey);
  c.rememberKey=!!(key&&m.remember&&!m.forget);
  const secret={url:c.url,key};
  await safeLocal.set({assistant:c,aiSecret:c.rememberKey?secret:null});
  credential=c.enabled||c.rememberKey?secret:{};
  for(const job of jobs.values())job.ctrl.abort();
  jobs.clear();
  return {remembered:c.rememberKey,missing:c.requiresKey&&!credential.key};
 })();
 if(m.type==="ai-test")return (async()=>{
  try{return {models:await aiFetch(m.config,m.key||(!m.forget?await keyFor(m.config.url):""),null,null,new AbortController())};}
  catch(e){return {error:aiError(e)};}
 })();
});
async function aiRequest(a){
 const id=a.request;
 const send=data=>legacyBridge.events.aiResult(JSON.stringify({id,...data})).catch(()=>{});
 if(a.op==="cancel"){jobs.get(id)?.ctrl.abort();jobs.delete(id);return;}
 const job=jobs.get(id)||{ctrl:new AbortController()};
 jobs.set(id,job);
 let pending=false;
 try{
  const c=await aiConfig();
  if(!c.enabled||!c.model||a.url!==c.url||job.ctrl.signal.aborted)throw Error("disabled");
  const key=c.requiresKey?await keyFor(c.url):"";
  if(c.requiresKey&&!key)throw Error("key");
  if(a.op==="prepare"){
   let body=a.body||"";
   if(a.ids?.length){
    const parts=[];
    for(const mid of a.ids){
     if(job.ctrl.signal.aborted)return;
     const list=await api.messages.listInlineTextParts(mid);
     const plain=list.filter(x=>x.contentType==="text/plain").map(x=>x.content);
     if(!plain.length)for(const x of list)if(x.contentType==="text/html"){
      const source=inertMarkup(x.content);
      source.querySelectorAll("style,script,template,noscript,svg,iframe,object,img,[hidden]").forEach(n=>n.remove());
      if(c.quotes)source.querySelectorAll("blockquote,.moz-cite-prefix").forEach(n=>n.remove());
      if(c.signature)source.querySelectorAll(".moz-signature").forEach(n=>n.remove());
      source.querySelectorAll("p,div,br,li,tr").forEach(n=>n.after("\n"));
      plain.push(source.textContent);
     }
     if(!plain.length)throw Error("missing");
     const text=SB.clean(plain.join("\n"),c);
     if(!text)throw Error("missing");
     parts.push(text);
     if(parts.reduce((n,t)=>n+t.length,0)>c.limit*3)throw Error("limit");
    }
    body=parts.join("\n\n---\n\n");
   }
   if(!a.selection&&!a.ids?.length)body=SB.clean(body,c);
   if(job.ctrl.signal.aborted)return;
   job.payload=SB.payload(c,a,body);
   job.tasks=a.action==="tasks";
   if(job.tasks)job.source=c.mask?SB.mask(body):body;
   job.url=c.url;
   if(c.reviewFirst||a.preview){pending=true;await send({preview:JSON.stringify(job.payload,null,2)});return;}
  }
  if(!job.payload||job.url!==c.url||job.ctrl.signal.aborted)throw Error("missing");
  const result=await aiFetch(c,key,job.payload,delta=>{if(!job.tasks)send({delta});},job.ctrl);
  if(job.tasks){
   try{const list=SB.taskList(result,job.source);await send(list?{result:list}:{emptyTasks:true});}
   catch{await send({error:"format"});}
  }else await send({result});
 }catch(e){await send({error:aiError(e)});}
 finally{if(!pending)jobs.delete(id);}
}
