(async()=>{
 try{
  while(!el("saved").onchange)await new Promise(r=>setTimeout(r,50));
  const size=__COUNT__, timings=[];
  for(let i=0;i<6;i++){
   el("clear").click();
   const prefix=String(size).slice(0,-3);
   const term=i%2===0?"Booking "+(size-1):"Booking "+prefix;
   document.querySelector(".rule input").value=term;
   let first=null;
   const start=performance.now();
   const tick=setInterval(()=>{if(rows.length&&first===null)first=performance.now()-start},10);
   try{await search()}finally{clearInterval(tick)}
   const ms=performance.now()-start;
   const expected=new Set();
   for(let j=0;j<size;j++)if(("Booking "+j).includes(term))expected.add("Booking "+j);
   if(rows.length!==expected.size||new Set(rows.map(r=>r.id)).size!==rows.length)throw Error("count "+rows.length);
   for(const r of rows)if(!expected.delete(r.subject))throw Error("unexpected subject");
   if(expected.size)throw Error("missing rows");
   timings.push([rows.length,Math.round(first??ms),Math.round(ms)]);
  }
  document.title="QA!PASS "+JSON.stringify(timings)
 }catch(e){document.title="ERR "+e.message}
})();
