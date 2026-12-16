(async()=>{
 try{
  for(let i=0;i<100&&!el("saved").onchange;i++)await new Promise(r=>setTimeout(r,50));
  const sources=[...folders.values()].filter(f=>["First","Second"].includes(f.folder.name));
  if(new Set(sources.map(f=>f.accountId)).size!==2)throw Error("missing account folders "+[...folders.values()].map(f=>f.folder.name));
  for(const scope of ["First","Second","all"]){
   for(const [op,value] of [["starts","ALIPSKI"],["notContains","two.example"],["ends","one.example.test"]]){
    el("clear").click();
    checkAll(false);
    for(const f of sources)f.b.checked=scope==="all"||scope===f.folder.name;
    groupState();
    const row=document.querySelector(".rule"),field=row.querySelector(".field");
    field.value="author";field.dispatchEvent(new Event("change"));
    const menu=row.querySelector(".operator");menu.value=op;menu.dispatchEvent(new Event("change"));
    row.querySelector("input").value=value;
    await search();
    const want=["First","Second"].filter(s=>(scope==="all"||scope===s)&&(op==="starts"||s==="First"))
      .map(s=>"Cross-account "+(s==="First"?"one":"two")).sort();
    const got=rows.map(r=>r.subject).sort();
    if(JSON.stringify(got)!==JSON.stringify(want))throw Error([scope,op,got,want].join(":"));
    for(const row of rows){
      const header=await api.messages.get(row.id);
      if(header.subject!==row.subject||header.folder.id!==row.folder.id)throw Error("wrong id");
      const files=await api.messages.listAttachments(row.id);
      if(files.length!==1||files[0].name!=="Łódź.bin")throw Error("attachment");
      const file=await api.messages.getAttachmentFile(row.id,files[0].partName);
      if(await file.text()!=="attachment\x00"+row.subject.split(" ")[1])throw Error("bytes");
    }
   }
  }
  document.title="QA!PASS"
 }catch(e){document.title="ERR "+e.message}
})();
