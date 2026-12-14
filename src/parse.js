"use strict";
const labels={FirstName:"Imię",LastName:"Nazwisko",DisplayName:"Nazwa wyświetlana",PrimaryEmail:"E-mail",SecondEmail:"Drugi e-mail",CellularNumber:"Telefon komórkowy",WorkPhone:"Telefon służbowy",HomePhone:"Telefon domowy",Company:"Firma",JobTitle:"Stanowisko",Department:"Dział",WorkCity:"Miasto",WorkAddress:"Ulica",WorkZipCode:"Kod pocztowy",WorkCountry:"Kraj",WebPage1:"Strona WWW",Notes:"Notatki"};
const originalLabels={...labels};
const keys=Object.keys(labels),norm=x=>String(x||"").toLowerCase().replaceAll("ł","l").normalize("NFD").replace(/[^\p{L}\p{N}]/gu,"");
const aliases={FirstName:["givenname","first"],LastName:["surname","sn","last"],DisplayName:["fullname","name","imieinazwisko","nazwa","cn"],PrimaryEmail:["emailaddress","email1value","mail","adresEmail","adrespocztyelektronicznej","email1"],SecondEmail:["email2","email2value"],CellularNumber:["telefon","phone","mobile","mobilephone","tel","komorka","phone1value","telephonenumber"],WorkPhone:["businessphone","phone2value"],WorkCity:["city","miejscowosc","businesscity"],WorkAddress:["street","address"],Company:["organization","organisation","organizacja","companyname","organizationname"],JobTitle:["title","position"],Notes:["note","description","uwagi"]};
const guess=h=>norm(h)&&keys.find(k=>[k,labels[k],originalLabels[k],...Object.values(cbLanguages).map(dict=>dict[originalLabels[k]]).filter(Boolean),...(aliases[k]||[])].some(x=>norm(x)===norm(h)))||"";
function parseCSV(input,sep){
 const out=[];let row=[],v="",quoted=false;
 const push=()=>{if(row.length>=256)throw Error(tr("Ponad 256 kolumn. Sprawdź separator."));row.push(v);v=""};
 for(let i=0;i<input.length;i++){
  const c=input[i];
  if(c==='"'&&(quoted||!v)){if(quoted&&input[i+1]==='"'){v+='"';i++}else quoted=!quoted}
  else if(!quoted&&c===sep)push();
  else if(!quoted&&(c==="\n"||c==="\r")){push();if(row.some(x=>x.trim()))out.push(row);row=[];if(c==="\r"&&input[i+1]==="\n")i++}
  else v+=c;
  if(out.length>10000)throw Error(tr("Podziel plik na części po maksymalnie 10 000 wierszy."));
 }
 if(quoted)throw Error(tr("Niedomknięty cudzysłów w CSV."));
 push();if(row.some(x=>x.trim()))out.push(row);return out;
}
function cards(input,vcf){
 const records=[];const text=input.replace(/\r\n?/g,"\n").replace(/\n[ \t]/g,"");
 for(const chunk of vcf?text.split(/BEGIN:VCARD/i).slice(1):text.split(/\n\n+/)){
  const obj={};let skip=false;
  for(const line of chunk.split("\n")){
   const p=line.indexOf(":");if(p<0)continue;
   const field=line.slice(0,p).toLowerCase(),k=field.split(";")[0].split(".").pop();
   let val=line.slice(p+1);
   if(!vcf&&val.startsWith(":"))val=new TextDecoder().decode(Uint8Array.from(atob(val.slice(1).trim()),c=>c.charCodeAt(0)));
   else if(!vcf)val=val.trim();
   if(field.includes("quoted-printable"))throw Error(tr("Dla vCard z quoted-printable użyj importu Thunderbirda."));
   const parts=val.split(/(?<!\\);/).map(x=>x.replace(/\\([,;\\])/g,"$1"));
   val=val.replace(/\\n/gi,"\n").replace(/\\([,;\\])/g,"$1");
   if(k==="objectclass"&&/group/i.test(val))skip=true;
   if(k==="n"){obj.LastName=parts[0];obj.FirstName=parts[1]||""}
   if(k==="adr"){obj.WorkAddress=parts[2];obj.WorkCity=parts[3];obj.WorkZipCode=parts[5];obj.WorkCountry=parts[6]}
   const name=({fn:"DisplayName",cn:"DisplayName",givenname:"FirstName",sn:"LastName",org:"Company",o:"Company",ou:"Department",title:"JobTitle",note:"Notes",description:"Notes",url:"WebPage1",l:"WorkCity",mobile:"CellularNumber",telephonenumber:"WorkPhone",homephone:"HomePhone",postalcode:"WorkZipCode",street:"WorkAddress",c:"WorkCountry"})[k];
   if(typeof name==="string")obj[name]=k==="org"?parts[0]:val;
   if(k==="email"||k==="mail")obj[obj.PrimaryEmail?"SecondEmail":"PrimaryEmail"]??=val;
   if(k==="tel")obj[field.includes("home")?"HomePhone":field.includes("work")?"WorkPhone":"CellularNumber"]??=val;
  }
  if(!skip&&Object.values(obj).some(Boolean))records.push(obj)
 }
 const cols=keys.filter(k=>records.some(r=>r[k]));return [cols,...records.map(r=>cols.map(k=>r[k]||""))]
}
// Read worksheet values only. Never evaluate formulas or follow external relationships.
async function xlsx(buffer){
 const view=new DataView(buffer),u16=i=>view.getUint16(i,true),u32=i=>view.getUint32(i,true),decoder=new TextDecoder();
 let end=buffer.byteLength-22;
 while(end>=0&&u32(end)!==0x06054b50)end--;
 if(end<0||u16(end+10)>2000)throw Error(tr("Nieprawidłowy skoroszyt XLSX."));
 let at=u32(end+16);const entries=new Map();
 for(let i=0;i<u16(end+10);i++){
  if(u32(at)!==0x02014b50)throw Error(tr("Nieprawidłowy katalog ZIP."));
  const name=decoder.decode(new Uint8Array(buffer,at+46,u16(at+28)));
  entries.set(name,{pos:u32(at+42),method:u16(at+10),len:u32(at+20)});
  at+=46+u16(at+28)+u16(at+30)+u16(at+32)
 }
 async function xml(name){
  const {pos,method,len}=entries.get(name);
  if(![0,8].includes(method))throw Error(tr("Nieobsługiwana kompresja XLSX."));
  const start=pos+30+u16(pos+26)+u16(pos+28);
  let stream=new Blob([new Uint8Array(buffer,start,len)]).stream();
  if(method===8)stream=stream.pipeThrough(new DecompressionStream("deflate-raw"));
  const reader=stream.getReader();let size=0,s="";
  while(true){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>16000000){await reader.cancel();throw Error(tr("Arkusz przekracza 16 MB po rozpakowaniu."))}s+=decoder.decode(value,{stream:true})}
  s+=decoder.decode();if(/<!DOCTYPE/i.test(s))throw Error(tr("Niedozwolony dokument XML."));
  const doc=new DOMParser().parseFromString(s,"application/xml");
  if(doc.querySelector("parsererror"))throw Error(tr("Błędny XML w arkuszu."));return doc
 }
 const strings=entries.has("xl/sharedStrings.xml")?[...(await xml("xl/sharedStrings.xml")).querySelectorAll("si")].map(x=>x.textContent):[];
 const files=[...entries.keys()].filter(k=>/^xl\/worksheets\/sheet\d+\.xml$/.test(k)).sort();
 if(!files.length)throw Error(tr("Nie znaleziono arkusza."));
 const rows=[];
 for(const tr of (await xml(files[0])).querySelectorAll("row")){
  const row=[];
  for(const c of tr.querySelectorAll("c")){
   const name=c.getAttribute("r")?.match(/^[A-Z]+/)?.[0];
   let col=name?[...name].reduce((a,x)=>a*26+x.charCodeAt(0)-64,0)-1:row.length;
   if(col>255)throw Error(tr("Maksymalnie 256 kolumn."));
   const v=c.querySelector("v")?.textContent||"",t=c.getAttribute("t");
   row[col]=t==="s"?strings[Number(v)]||"":t==="inlineStr"?c.querySelector("is")?.textContent||"":v;
  }
  if(row.some(Boolean))rows.push(Array.from(row,v=>v||""));
 }
 return rows
}
const csvCell=v=>'"'+String(v??"").replace(/^(?=\s*[=+@-])/,"'").replaceAll('"','""')+'"';
function csv(name,rows){download(name,"\uFEFF"+rows.map(r=>r.map(csvCell).join(";")).join("\r\n"),"text/csv;charset=utf-8")}
