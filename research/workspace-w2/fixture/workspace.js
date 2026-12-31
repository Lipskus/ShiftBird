"use strict";
const App=(()=>{
 const $=id=>document.getElementById(id);
 const {assert,types,fixtureTree,validatePage,safePlain,pause}=W2;
 let nodes=[],node=null,items=[],seen=new Set(),cursor=null,epoch=0,selection=0,
     view="table",page=0,busy=false,selected=null,error=null,ready=false,handoff=null;
 const counts={};
 function clearReader(){
  ++selection;selected=null;$("subject").textContent="Select a message";$("envelope").textContent="";
  $("body").textContent="";$("handoff").textContent="";handoff=null;
  $("reveal-tab").disabled=$("reveal-window").disabled=true;
 }
 function controls(){
  $("first").disabled=busy||page<2;$("next").disabled=busy||!cursor;
  $("page").textContent=page?"Page "+page+" · "+items.length+" messages":"";
  $("table").setAttribute("aria-pressed",view==="table");$("cards").setAttribute("aria-pressed",view==="cards");
 }
 function element(kind,text,cls){
  const e=document.createElement(kind);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e;
 }
 function render(){
  const target=$("items");target.replaceChildren();let root;
  if(view==="table"){
   root=element("table");const head=element("thead"),tr=element("tr");
   for(const name of ["Subject","From","Date"])tr.append(element("th",name));head.append(tr);root.append(head);
   const body=element("tbody");root.append(body);
   for(const item of items){
    const tr=element("tr"),td=element("td");td.append(messageButton(item,false));
    tr.append(td,element("td",item.author),element("td",new Date(item.date).toLocaleString()));body.append(tr);
   }
  }else{
   root=element("div",undefined,"cards");for(const item of items)root.append(messageButton(item,true));
  }
  target.append(root);controls();
 }
 function messageButton(item,card){
  const b=element("button",undefined,item.read?"message":"message unread");b.type="button";b.dataset.messageId=String(item.id);b.setAttribute("aria-selected",String(selected?.id===item.id));
  b.append(element("span",item.subject));if(card)b.append(element("span",item.author,"meta"),element("span",new Date(item.date).toLocaleString(),"meta"));
  b.addEventListener("click",()=>task(()=>select(item)));return b;
 }
 function task(fn){return Promise.resolve().then(fn).catch(e=>{error="operation";$("status").textContent="Fixture operation failed.";});}
 async function abort(id){if(id)try{await browser.messages.abortList(id);}catch{/* closed or exhausted cursor */}}
 async function load(key){
  const found=nodes.find(n=>n.key===key);assert(found,"unknown-folder");const token=++epoch,old=cursor;
  busy=true;cursor=null;node=found;items=[];seen=new Set();page=0;clearReader();render();
  $("folder-title").textContent=found.folder.name;$("counts").textContent=counts[key].totalMessageCount+" total · "+counts[key].unreadMessageCount+" unread";
  for(const b of $("folders").querySelectorAll("button"))b.setAttribute("aria-current",String(b.dataset.folder===key));
  $("status").textContent="Loading…";await abort(old);
  const result=await browser.messages.list(found.folder.id,{sortType:"date",sortOrder:$("sort").value});
  if(token!==epoch){await abort(result.id);return;}
  validatePage(result,found,seen);items=result.messages;cursor=result.id||null;page=1;busy=false;render();$("status").textContent="Ready";
 }
 async function next(){
  if(!cursor||busy)return;busy=true;controls();const token=epoch,id=cursor;clearReader();
  const result=await browser.messages.continueList(id);
  if(token!==epoch){await abort(result.id);return;}
  validatePage(result,node,seen);items=result.messages;cursor=result.id||null;page++;busy=false;render();
 }
 async function select(item){
  if(busy||!items.includes(item))return;const token=++selection,folder=node.folder.id;selected=item;
  $("subject").textContent=item.subject;$("envelope").textContent=item.author;$("body").textContent="Loading plain text…";
  $("handoff").textContent="";handoff=null;$("reveal-tab").disabled=$("reveal-window").disabled=true;render();
  const headers=await browser.messages.getHeaders(item.id);
  let body=null;
  const ct=headers?.["content-type"];
  if(Array.isArray(ct)&&ct.length===1&&/^text\/plain(?:\s*;|$)/i.test(ct[0])){
   body=safePlain(headers,await browser.messages.getFull(item.id,{decrypt:false,decodeContent:true,decodeHeaders:true}));
  }
  if(token!==selection||folder!==node.folder.id)return;
  $("body").textContent=body??"Preview unavailable. Open the original in Thunderbird.";
  $("reveal-tab").disabled=$("reveal-window").disabled=false;
 }
 async function openOriginal(location){
  assert(selected&&items.includes(selected),"no-selection");const item=selected,folder=node.folder.id,token=selection;
  const fresh=await browser.messages.get(item.id);
  assert(fresh.id===item.id&&fresh.folder?.id===folder&&fresh.headerMessageId===item.headerMessageId,"stale-message");
  assert(token===selection,"stale-selection");
  const tab=await browser.messageDisplay.open({messageId:item.id,location,active:true});
  // Confirm exactly one original ID in the actual native reader before closing it.
  try{
   let displayed=[];
   for(let i=0;i<80;i++){displayed=await browser.messageDisplay.getDisplayedMessages(tab.id);if(displayed.length)break;await pause(100);}
   assert(displayed.length===1&&displayed[0].id===item.id&&displayed[0].folder?.id===folder&&displayed[0].headerMessageId===item.headerMessageId,"native-original");
   assert((await browser.tabs.get(tab.id)).active,"native-active");
  }finally{await browser.tabs.remove(tab.id);}
  handoff=location;$("handoff").textContent="Exact native original confirmed ("+location+").";
 }
 async function contacts(){
  const first=await browser.addressBooks.openUI();
  try{
   const second=await browser.addressBooks.openUI();
   if(second.id!==first.id){await browser.tabs.remove(second.id);throw Error("contacts-reuse");}
   assert((await browser.tabs.get(second.id)).active,"contacts-focus");
  }finally{await browser.tabs.remove(first.id);}
  handoff="contacts";$("handoff").textContent="Native address book reused.";
 }
 async function init(){
  assert(typeof browser.classicBird==="undefined","bridge");const p=await browser.permissions.getAll();
  const expected=["accountsRead","messagesRead","storage","compose","addressBooks"];
  assert(!p.origins?.length&&p.permissions.length===expected.length&&expected.every(x=>p.permissions.includes(x)),"permissions");
  nodes=fixtureTree(await browser.accounts.list(true));
  for(const n of nodes){
   const f=await browser.folders.get(n.folder.id);
   assert(f.id===n.folder.id&&f.accountId===n.account.id,"folder-read");
   counts[n.key]=await browser.folders.getFolderInfo(n.folder.id);
   assert(counts[n.key].totalMessageCount===types[n.key]&&counts[n.key].unreadMessageCount===({primary:32,child:1,mirror:1})[n.key],"folder-count");
   if(n.key!=="child")$("folders").append(element("div",n.account.name,"account"));
   const b=element("button",n.folder.name+" · "+counts[n.key].unreadMessageCount,n.key==="child"?"child":"");
   b.type="button";b.dataset.folder=n.key;b.addEventListener("click",()=>task(()=>load(n.key)));$("folders").append(b);
  }
  $("sort").addEventListener("change",()=>task(()=>load(node.key)));
  $("table").addEventListener("click",()=>{view="table";render();});$("cards").addEventListener("click",()=>{view="cards";render();});
  $("first").addEventListener("click",()=>task(()=>load(node.key)));$("next").addEventListener("click",()=>task(next));
  for(const loc of ["tab","window"])$("reveal-"+loc).addEventListener("click",()=>task(()=>openOriginal(loc)));
  $("contacts").addEventListener("click",()=>task(contacts));$("contacts").disabled=false;
  await load("primary");ready=true;
 }
 window.addEventListener("pagehide",()=>{++epoch;++selection;void abort(cursor);});
 return Object.freeze({init:()=>task(init),state:()=>({ready,error,key:node?.key,items:[...items],seen:seen.size,page,busy,view,selected,handoff,cursor:!!cursor,counts:{...counts}})});
})();
