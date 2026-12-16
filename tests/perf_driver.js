(async()=>{
try{
 while(!el("saved").onchange)await new Promise(r=>setTimeout(r,50));
 const times=[];
 for(const test of [[["author","alex29"]],[["author","alex"],["recipients","office"],["subject","Booking 29"]],[["fullText","Confirmation 29"]]]){
 el("clear").click();
 for(const [i,[field,term]] of test.entries()){
  if(i)el("add").click();
  const r=document.querySelectorAll(".rule")[i];
  r.querySelector(".field").value=field;r.querySelector(".field").dispatchEvent(new Event('change'));
  r.querySelector("input").value=term;
 }
 const start=performance.now();await search();times.push([rows.length,Math.round(performance.now()-start)]);
 }
 // Verify more than one page and that detail lookup works for returned IDs.
 el("clear").click();
 const input=document.querySelector(".rule input");input.value="Booking";
 const pending=search();cancel();await pending;
 input.value="Booking";await search();
 if(rows.length!==3000||new Set(rows.map(h=>h.id)).size!==3000)throw Error("pagination "+rows.length);
 const one=await api.messages.get(rows[0].id);
 if(one.subject!==rows[0].subject)throw Error("message id");
 document.title=(times.every(([n])=>n===111)?"QA!PASS ":"ERR ")+JSON.stringify(times);
}catch(e){document.title="ERR "+e.message}
})();
