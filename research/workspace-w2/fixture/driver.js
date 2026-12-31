"use strict";
// Automated DOM controls in a real Thunderbird extension tab; no privileged test API.
(async()=>{
 const $=id=>document.getElementById(id),{assert,pause}=W2;
 let stage="init";
 async function until(fn){
  for(let i=0;i<150;i++){assert(!App.state().error,"operation");if(fn())return;await pause(100);}
  throw Error("timeout");
 }
 const button=id=>$(id).click();
 const messages=()=>[...$("items").querySelectorAll(".message")];
 const signature=()=>App.state().items.map(m=>m.id).join(",");
 async function folder(key){
  $("folders").querySelector('[data-folder="'+key+'"]').click();
  await pause(20);await until(()=>App.state().key===key&&App.state().page===1&&!App.state().busy);
 }
 async function collect(order,view,capture){
  const all=[],ids=new Set();let pages=0;
  while(true){
   const s=App.state();assert(s.view===view&&messages().length===s.items.length,"dom-count");
   assert(view==="table"?!!$("items").querySelector("table"):!!$("items").querySelector(".cards"),"view");
   for(const [i,m] of s.items.entries()){
    assert(messages()[i].dataset.messageId===String(m.id)&&messages()[i].textContent.includes(m.subject),"dom-identity");
    assert(!ids.has(m.id),"duplicate");ids.add(m.id);all.push(m.subject);
   }
   pages++;
   if(pages===1&&capture){await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));document.title="QA!W2 "+view.toUpperCase()+" CAPTURE";await pause(3000);}
   if(!s.cursor)break;
   button("next");await until(()=>App.state().page===pages+1&&!App.state().busy);
  }
  const expected=Array.from({length:125},(_,i)=>"W2 message "+String(i).padStart(3,"0"));
  if(order==="descending")expected.reverse();
  assert(pages>=2&&all.length===125&&all.every((x,i)=>x===expected[i]),"sorted-pagination");
  return ids;
 }
 try{
  await App.init();assert(App.state().ready&&!App.state().error,"init");
  const cycle=(await browser.runtime.sendMessage({type:"w2-cycle"}))?.cycle;
  assert(cycle===0||cycle===1,"cycle");
  assert(App.state().page===1&&App.state().key==="primary"&&App.state().view==="table"&&!App.state().selected,"fresh-state");
  if(cycle===1){document.title="QA!PASS W2 REOPEN";return;}
  stage="native-folder";
  const initial=App.state().items[0].folder;
  const mailTabs=await browser.mailTabs.query({});
  assert(mailTabs.some(t=>t.displayedFolder?.id===initial.id&&t.displayedFolder?.accountId===initial.accountId),"native-folder-id");
  stage="table-reader";
  const tableIndex=App.state().items.findIndex(m=>m.subject==="W2 message 123");
  assert(tableIndex>=0,"table-reader-target");messages()[tableIndex].click();
  await until(()=>$("body").textContent.includes("W2 body 123")&&!$("reveal-tab").disabled);
  assert($("body").textContent.trim()==="W2 body 123 · Zażółć <b>literal</b>"&&!$("body").querySelector("*"),"table-plain-body");
  stage="table";
  const first=await collect("descending","table",true);
  stage="sort";
  $("sort").value="ascending";$("sort").dispatchEvent(new Event("change"));
  await until(()=>App.state().page===1&&!App.state().busy&&App.state().items[0].subject==="W2 message 000");
  const before=signature();button("cards");assert(signature()===before,"view-switch");
  stage="cards-reader";
  const cardsIndex=App.state().items.findIndex(m=>m.subject==="W2 message 001");
  assert(cardsIndex>=0,"cards-reader-target");messages()[cardsIndex].click();
  await until(()=>$("body").textContent.includes("W2 body 001")&&!$("reveal-tab").disabled);
  assert($("body").textContent.trim()==="W2 body 001 · Zażółć <b>literal</b>"&&!$("body").querySelector("*"),"cards-plain-body");
  stage="cards";
  const second=await collect("ascending","cards",true);
  assert(first.size===second.size&&[...first].every(id=>second.has(id)),"same-ids");
  stage="reader";
  let index=App.state().items.findIndex(m=>m.subject==="W2 message 123");
  assert(index>=0&&App.state().items[index].read,"read-fixture");
  messages()[index].click();
  await until(()=>$("body").textContent.includes("W2 body 123")&&!$("reveal-tab").disabled);
  assert($("body").textContent.trim()==="W2 body 123 · Zażółć <b>literal</b>"&&!$("body").querySelector("*"),"plain-body");
  stage="native-tab";
  button("reveal-tab");await until(()=>App.state().handoff==="tab");
  stage="native-window";
  button("reveal-window");await until(()=>App.state().handoff==="window");
  stage="contacts";
  button("contacts");await until(()=>App.state().handoff==="contacts");
  stage="folder-child";
  await folder("child");
  assert(App.state().items.length===3&&App.state().items.every(m=>m.subject.startsWith("W2 child "))&&!App.state().selected&&!$("body").textContent,"child");
  stage="folder-mirror";
  await folder("mirror");
  assert(App.state().items.length===4&&App.state().items.every(m=>m.subject.startsWith("W2 mirror "))&&!App.state().selected&&!$("body").textContent,"mirror");
  stage="mirror-reader";
  messages()[1].click();await until(()=>$("body").textContent.includes("W2 body 001")&&!$("reveal-tab").disabled);
  assert(App.state().selected.read&&App.state().selected.folder.id!==initial.id,"mirror-selection");
  button("reveal-tab");await until(()=>App.state().handoff==="tab");
  stage="first-page";
  await folder("primary");assert(App.state().items[0].subject==="W2 message 000"&&App.state().view==="cards","first-page");
  button("next");await until(()=>App.state().page===2&&!App.state().busy);
  button("first");await until(()=>App.state().page===1&&!App.state().busy);
  stage="counts";
  for(const key of ["primary","child","mirror"]){
   await folder(key);
   const id=App.state().items[0].folder.id,info=await browser.folders.getFolderInfo(id);
   const old=App.state().counts[key];assert(info.totalMessageCount===old.totalMessageCount&&info.unreadMessageCount===old.unreadMessageCount,"counts");
  }
  document.title="QA!PASS W2 WORKSPACE";
 }catch{document.title="ERR W2 "+stage;}
})();
