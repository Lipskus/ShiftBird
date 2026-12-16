const unary=op=>op==="empty"||op==="present";
function matchesHeader(h,field,op,term){
 const to=h.recipients||[],cc=h.ccList||[],bcc=h.bccList||[];
 const values=({author:[h.author],subject:[h.subject],to,cc,bcc,recipients:[...to,...cc,...bcc],
  fullText:[h.subject,h.author,...to,...cc,...bcc]})[field]||[];
 const fold=s=>s.trim().normalize("NFC").toLowerCase();
 const target=fold(term);
 const nonempty=values.filter(x=>x?.trim());
 if(unary(op))return op==="empty"?!nonempty.length:!!nonempty.length;
 const match=nonempty.some(raw=>{
  const v=fold(raw);
  if(op==="contains"||op==="notContains")return v.includes(target);
  const parts=[v];
  if(!["subject","fullText"].includes(field)){
   const address=v.match(/^(.*?)\s*<([^<>]+)>$/);
   if(address)parts.push(address[1].replace(/^"|"$/g,"").trim(),address[2].trim());
  }
  return parts.some(part=>op==="starts"?part.startsWith(target):op==="ends"?part.endsWith(target):part===target);
 });
 return op==="notEquals"||op==="notContains"?!match:match;
}
