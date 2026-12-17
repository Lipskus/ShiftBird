(async()=>{
const wait=async f=>{for(let i=0;i<200;i++){if(f())return;await new Promise(r=>setTimeout(r,50))}throw Error("timeout "+f+" "+el("status").innerText)};
const choose=idx=>{el("saved").value=String(idx);el("saved").dispatchEvent(new Event('change'))};
const setRules=rules=>{
 el("clear").click();
 rules.forEach(([key,value],i)=>{
  if(i)el("add").click();
  const r=document.querySelectorAll(".rule")[i];
  r.querySelector('select').value=key;r.querySelector("input").value=value;
 });
};
const put=async title=>{
 el("save").click();el("title").value=title;el("store").click();await wait(()=>el("naming").hidden);
};
const A=[["subject","Rezerwacja"],["author","alicja"],["recipients","biuro"]];
const B=[["subject","Regaty"]];
const get=async()=>(await safeLocal.get("saved")).saved||[];
const results={};
try{
 await wait(()=>!!el("saved").onchange&&!el("go").disabled);
 const fresh=!(await get()).length;
 if(globalThis.__sbExpectExisting&&fresh)throw Error("Saved search profiles lost on client restart");
 if(fresh){
  async function check(rules,count,or=false){
   setRules(rules);
   rules.forEach(([,v,op],i)=>{
    const row=document.querySelectorAll(".rule")[i];
    row.querySelector(".field").dispatchEvent(new Event("change"));
    const opMenu=row.querySelector(".operator");
    opMenu.value=op;opMenu.dispatchEvent(new Event("change"));
   });
   if(or)el("or").click();
   el("go").click();await wait(()=>!el("go").disabled);
   if(rows.length!==count)throw Error(JSON.stringify(rules)+" expected "+count+" got "+rows.length+" "+el("status").innerText);
  }
  await check([["author","alicja@example.test","equals"]],2);
  await check([["recipients","jan1@example.test","notEquals"]],6);
  await check([["cc","","empty"]],6);
  await check([["bcc","","present"]],1);
  await check([["to","marek","starts"]],2);
  await check([["subject","marinie","ends"]],3);
  await check([["subject","Rezerwacja","starts"],["author","alicja","notContains"]],1);
  await check([["subject","Regaty","starts"],["author","alicja","equals"]],1,true);
  await check([["body","B12","notContains"]],6);
  await check([["fullText","alicja","notContains"]],6);
  await put("negative");el("clear").click();choose(0);
  if(read().conditions[0][2]!=="notContains")throw Error("operator lost");
  setRules(A);await put("A");
  setRules(B);await put("B");el("go").click();await wait(()=>!el("go").disabled);
  if(rows.length!==1)throw Error("Expected one result");
  choose(1);
  if(rows.length||el("subject").textContent)throw Error("Stale results");
  el("go").click();await wait(()=>!el("go").disabled);
  if(rows.length!==2)throw Error("Expected two AND results");
  // Save OR explicitly, switch profiles, and restore an edit without saving.
  const assertJoin=(expected,dirty)=>{if(read().and!==expected||el("dirty").hidden===dirty)throw Error("Join/dirty state incorrect");};
  el("or").click();await remembering;assertJoin(false,true);
  el("update").click();await wait(()=>!writing);
  if((await get())[1].q.and!==false)throw Error("Explicit OR save failed");
  choose(2);assertJoin(true,false);
  choose(1);assertJoin(false,false);
  el("and").click();await remembering;assertJoin(true,true);
  el("restore").click();assertJoin(false,false);
  el("and").click();el("update").click();await wait(()=>!writing);
  if((await get())[1].q.and!==true)throw Error("Explicit AND save failed");
  // Exercise last-change-wins with the queued storage writes.
  el("or").click();el("and").click();el("or").click();await remembering;
  assertJoin(false,true);
 }
 const show=async()=>{
  const data=await get();
  const ok=el("saved").value==="1"&&JSON.stringify(read().conditions)===JSON.stringify(A)&&JSON.stringify(data[1].q.conditions)===JSON.stringify(A)&&data[1].q.and===true&&read().and===false&&!el("dirty").hidden&&(await safeLocal.get("lastSearchJoin")).lastSearchJoin===false;
  document.title=ok?"QA!PASS":"QA!FAIL "+JSON.stringify(read());
 };
 el("go").click();await wait(()=>!el("go").disabled);
 if(rows.length!==8)throw Error("Expected eight OR results, got "+rows.length);
 await show();
 api.runtime.onMessage.addListener(m=>{if(m.type==="focusSearch")setTimeout(show,200)});
}catch(e){document.title="ERR "+String(e)}
})();
