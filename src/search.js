"use strict";
const fields={to:["Do","To"],cc:["DW","Cc"],bcc:["UDW","Bcc"],subject:["Temat","Subject"],author:["Nadawca","From"],recipients:["Odbiorca","Recipients"],body:["Treść","Body"],fullText:["Cała wiadomość","Full text"]};
const flags=["attachment","unread","flagged"];
const folders=new Map(),groups=[],PAGE=100;
let saved=[],rows=[],sort="date",direction=-1,page=0,current=-1,run=null,terms=[],token=0;
function status(s){el("status").textContent=s;}
function error(e){
 status(String(e.message).includes("CB_MISSING")?
  tr("Wiadomość jest niedostępna. Ponów wyszukiwanie.","Message unavailable. Run the search again."):
  tr("Błąd: ","Error: ")+e.message);
}
const operators={
 contains:["zawiera","contains"],notContains:["nie zawiera","does not contain"],
 equals:["jest równe","equals"],notEquals:["nie jest równe","does not equal"],
 starts:["zaczyna się od","starts with"],ends:["kończy się na","ends with"],
 empty:["jest puste","is empty"],present:["nie jest puste","is not empty"]
};
function addRule(field="subject",value="",op="contains"){
 const operator=node("select",null,"operator");
 operator.setAttribute("aria-label",tr("Operator","Operator"));

 const row=node("div",null,"rule"),select=node("select"),text=node("input"),remove=node("button","×");
 for(const [k,v] of Object.entries(fields))select.add(new Option(tr(...v),k));
 select.className="field";
 function syncOperator(wanted){
  const limited=["body","fullText"].includes(select.value);
  operator.replaceChildren(...Object.entries(operators).filter(([key])=>!limited||["contains","notContains"].includes(key)).map(([key,l])=>new Option(tr(...l),key)));
  operator.value=wanted;
  if(!operator.value)operator.value="contains";
  text.disabled=unary(operator.value);
  text.placeholder=text.disabled?"—":tr("Wpisz tekst…","Enter text…");
 }
 select.onchange=()=>syncOperator(operator.value);
 operator.onchange=()=>syncOperator(operator.value);
 select.value=field;text.value=value;text.type="search";text.maxLength=256;text.placeholder=tr("Wpisz tekst…","Enter text…");
 remove.type="button";remove.title=tr("Usuń warunek","Remove condition");
 select.setAttribute("aria-label",tr("Warunki wyszukiwania","Search criteria"));
 text.setAttribute("aria-label",tr("Wpisz tekst…","Enter text…"));
 remove.setAttribute("aria-label",remove.title);
 remove.onclick=()=>{
  const next=row.nextElementSibling||row.previousElementSibling;
  if(next){row.remove();(next.querySelector("input:enabled")||next.firstChild).focus();}
  else{text.value="";syncOperator("contains");text.focus();}
  modified();
 };
 syncOperator(op);
 row.append(select,operator,text,remove);el("conditions").append(row);
 return text;
}
function account(a){
 const boxes=[];
 function item(name,depth,folder,off){
  const line=node("label",null,folder?"":"account"),b=node("input");b.type="checkbox";
  line.style.paddingInlineStart=depth*15+"px";line.title=name;line.append(b,node("i"),node("span",name));el("tree").append(line);
  if(folder){folders.set(folder.id,{b,folder,account:a.name,accountId:a.id,normal:!off});b.checked=!off;boxes.push(b);}
  const start=boxes.length;
  for(const f of (folder?folder.subFolders:(a.rootFolder?.subFolders||a.folders))||[]){
   if(f.isVirtual)continue;
   item(f.name,depth+1,f,off||["trash","junk"].some(k=>f.type===k||f.specialUse?.includes(k)));
  }
  const children=boxes.slice(start);
  b.onchange=()=>{if(!folder||el("sub").checked)for(const child of children)child.checked=b.checked;groupState();};
  if(!folder){groups.push({b,boxes});b.disabled=!boxes.length;}
 }
 item(a.name,0,null,false);
}
function groupState(){
 for(const {b,boxes} of groups){b.checked=!!boxes.length&&boxes.every(x=>x.checked);b.indeterminate=!b.checked&&boxes.some(x=>x.checked);}
}
function checkAll(on){for(const {b} of folders.values())b.checked=on;groupState();}
function read(){
 return {conditions:[...document.querySelectorAll(".rule")].map(r=>{
  const op=r.querySelector(".operator").value;
  const pair=[r.firstChild.value,unary(op)?"":r.querySelector("input").value];
  return op==="contains"?pair:[...pair,op];
 }),
  and:!el("or").checked,ids:[...folders.keys()].filter(k=>folders.get(k).b.checked),
  flags:flags.filter(k=>el(k).checked),period:el("period").value,from:el("from").value,to:el("to").value,sub:el("sub").checked};
}
function setJoin(and){
 el(and?"and":"or").checked=true;
}
function load(q){
 el("conditions").replaceChildren();
 for(const [field,value,op] of q.conditions)addRule(field,value,op);
 if(!q.conditions.length)addRule();
 setJoin(q.and!==false);el("sub").checked=q.sub;
 for(const k of flags)el(k).checked=q.flags.includes(k);
 for(const k of ["period","from","to"])el(k).value=q[k];
 el("range").hidden=q.period!=="custom";
 const chosen=new Set(q.ids);for(const [id,{b}] of folders)b.checked=chosen.has(id);groupState();
 if(q.ids.some(id=>!folders.has(id)))status(tr("Część zapisanych folderów jest niedostępna.","Some saved folders are unavailable."));
}
let initial,baseline,active="",writing=false,remembering=Promise.resolve();
function remember(){
 const index=active,and=read().and;
 remembering=remembering.then(()=>safeLocal.set({lastSearchProfile:index,lastSearchJoin:and})).catch(error);
}
function restoreJoin(index,and){
 // Keep the last join choice as a draft, without silently changing a saved profile.
 if(index===active&&typeof and==="boolean"){setJoin(and);refreshProfile();}
}
function nameKey(title){return title.trim().normalize("NFC").toLowerCase();}
function menu(){
 const select=el("saved"),counts=new Map();
 select.replaceChildren(new Option(tr("Nowy profil","New profile"),""));
 saved.forEach(({title},i)=>{
  const key=nameKey(title),n=(counts.get(key)||0)+1;
  counts.set(key,n);select.add(new Option(n===1?title:title+" ("+n+")",String(i)));
 });
 select.value=active;
}
function refreshProfile(){
 const dirty=JSON.stringify(read())!==baseline;
 el("dirty").hidden=!dirty;
 el("update").disabled=writing||!active||!dirty;
 el("drop").disabled=el("restore").disabled=writing||!active;
 for(const id of ["clear","save","store","saved","and","or"])el(id).disabled=writing;
}
function clearResults(){
 if(run){const task=run;idle();abort(task.list);if(task.fast)api.classicBird.searchPage("stop").catch(()=>{});}
 rows=[];page=0;terms=[];resetPreview();paint();status("");
}
function modified(){
 fold(el("criteria").hidden);
 if(rows.length||run)clearResults();
 else status("");
 refreshProfile();
}
function fold(on){
 el("criteria").hidden=on;
 el("fold").setAttribute("aria-expanded",String(!on));
 el("fold").textContent=(on?"▸ ":"▾ ")+tr("Warunki wyszukiwania","Search criteria")+" ("+el("conditions").childElementCount+")";
}
function closeName(){
 el("naming").hidden=true;el("title").value="";
}
function activate(index,query,rememberChoice=true){
 clearResults();closeName();active=index;menu();
 const q=query||saved[index]?.q||initial;
 load(q);
 baseline=JSON.stringify(read());
 fold(false);refreshProfile();
 el("conditions").scrollTop=el("search").scrollTop=0;
 if(rememberChoice)remember();
}
function valid(q){
 if(!q.ids.length){status(tr("Wybierz folder.","Select a folder."));return false;}
 if(q.period==="custom"&&((!q.from&&!q.to)||(q.from&&q.to&&q.from>q.to)||el("from").validity.badInput||el("to").validity.badInput)){
  fold(false);status(tr("Popraw zakres dat.","Check date range."));return false;
 }
 return true;
}
async function persist(action){
 if(writing)return;
 const q=read(),next=saved.slice();
 let index=active;
 if(action==="delete"){
  if(!active||!confirm(tr("Usunąć zapisane kryteria?","Delete saved search?")))return;
  next.splice(+active,1);index="";
 }else{
  if(!valid(q))return;
  if(action==="create"){
   const title=el("title").value.trim();
   if(!title||saved.some(s=>nameKey(s.title)===nameKey(title))){
    status(title?tr("Profil o tej nazwie już istnieje.","Profile name already in use."):tr("Podaj nazwę profilu.","Enter a profile name."));
    el("title").select();return;
   }
   index=String(next.length);next.push({title,q});
  }else if(active)next[+active]={...saved[+active],q};
  else return;
 }
 writing=true;refreshProfile();
 try{
  await remembering;
  await safeLocal.set({saved:next,lastSearchProfile:index,lastSearchJoin:action==="delete"?initial.and:q.and});
  saved=next;
  if(action==="delete")activate("",null,false);
  else{
   active=index;baseline=JSON.stringify(q);menu();closeName();status(tr("Zapisano","Saved"));
  }
 }catch(e){error(e);}
 finally{writing=false;refreshProfile();}
}
function setupProfiles(){
 el("dirty").title=tr("Niezapisane zmiany","Unsaved changes");el("dirty").setAttribute("aria-label",el("dirty").title);
 el("all").onclick=()=>{checkAll(true);modified();};
 el("none").onclick=()=>{checkAll(false);modified();};
 el("add").onclick=()=>{addRule("author").focus();modified();};
 el("period").onchange=()=>el("range").hidden=el("period").value!=="custom";
 el("fold").onclick=()=>fold(!el("criteria").hidden);
 el("save").onclick=()=>{el("naming").hidden=false;el("title").focus();};
 el("cancelName").onclick=()=>{closeName();el("save").focus();};
 el("store").onclick=()=>persist("create");
 el("update").onclick=()=>persist("update");
 el("drop").onclick=()=>persist("delete");
 el("restore").onclick=()=>activate(active);
 el("saved").onchange=()=>activate(el("saved").value);
 el("clear").onclick=()=>activate("");
 el("clearResults").onclick=clearResults;
 el("title").onkeydown=e=>{
  if(e.isComposing)return;
  if(e.key==="Enter"||e.key==="Escape"){
   e.preventDefault();e.stopPropagation();
   if(e.key==="Enter")persist("create");else el("cancelName").click();
  }
 };
 document.addEventListener("input",e=>{
  if(e.target.matches(".rule input"))modified();
 });
 document.addEventListener("change",e=>{
  if(e.target.matches("#criteria select,#criteria input,aside input"))modified();
  if(e.target.name==="join"&&e.target.checked)remember();
 });
}
function mark(target,value){
 target.replaceChildren();
 if(!terms.length){target.textContent=value;return;}
 const pattern=terms.map(s=>s.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")).join("|");
 let start=0;
 for(const m of value.matchAll(new RegExp(pattern,"giu"))){
  target.append(value.slice(start,m.index),node("mark",m[0]));start=m.index+m[0].length;
  if(target.childElementCount>500)break;
 }
 target.append(value.slice(start));
}
function resetPreview(){
 token++;current=-1;el("show").disabled=el("open").disabled=true;
 for(const k of ["subject","author","body"])el(k).replaceChildren();
}
async function preview(index,focus=false){
 const h=rows[index];if(!h)return;
 const seq=++token;current=index;
 if(page!==Math.floor(index/PAGE)){page=Math.floor(index/PAGE);paint();}
 for(const r of el("results").children){
  const active=+r.dataset.index===index;r.setAttribute("aria-selected",active);
  if(active&&focus){r.focus();r.scrollIntoView({block:"nearest"});}
 }
 el("open").disabled=el("show").disabled=false;
 mark(el("subject"),h.subject||tr("(brak tematu)","(no subject)"));
 mark(el("author"),h.author+"  ·  "+h.folderLabel);
 el("body").textContent=tr("Wczytywanie…","Loading…");el("preview").scrollTop=0;
 try{
  const parts=await api.messages.listInlineTextParts(h.id);
  const plain=parts.filter(p=>p.contentType==="text/plain").map(p=>p.content);
  if(!plain.length)for(const p of parts)if(p.contentType==="text/html")plain.push(await api.messengerUtilities.convertToPlainText(p.content));
  if(seq!==token)return;
  const text=plain.join("\n");
  mark(el("body"),text.slice(0,80000)+(text.length>80000?" …":"")||tr("Otwórz wiadomość, aby zobaczyć zawartość.","Open the message to view its content."));
 }catch{if(seq===token)el("body").textContent=tr("Podgląd niedostępny. Otwórz w oknie.","Preview unavailable. Open in a window.");}
}
function openMessage(i){if(rows[i])api.classicBird.open(rows.map(h=>h.id),i).catch(error);}
function counters(){
 const count=Math.max(1,Math.ceil(rows.length/PAGE));
 el("count").textContent=tr("Wyniki","Results")+" ("+rows.length+")";
 el("page").textContent=(page+1)+" / "+count;
 el("prev").disabled=!page;el("next").disabled=page===count-1;
}
function paint(){
 counters();
 const list=el("results");list.replaceChildren();
 const df=new Intl.DateTimeFormat(lang,{dateStyle:"short",timeStyle:"short"});
 rows.slice(page*PAGE,(page+1)*PAGE).forEach((h,j)=>{
  const i=page*PAGE+j,row=node("tr",null,h.read?"":"unread");row.tabIndex=0;row.dataset.index=i;
  row.setAttribute("aria-selected",i===current);
  for(const value of [(h.flagged?"★ ":"")+h.author,h.subject||"—",h.folder?.name||h.folderLabel,df.format(h.date)]){
   const cell=node("td");cell.title=row.children.length===2?h.folderLabel:value;mark(cell,value);row.append(cell);
  }
  row.onclick=()=>preview(i);row.ondblclick=()=>openMessage(i);
  row.onkeydown=e=>{
   if(e.key==="Enter")openMessage(i);
   else if(e.key==="ArrowDown"||e.key==="ArrowUp")preview(i+(e.key==="ArrowDown"?1:-1),true);
   else return;
   e.preventDefault();
  };
  list.append(row);
 });
 el("scroll").scrollTop=0;
}
function sortRows(){
 const key=sort==="folder"?"folderLabel":sort;
 const coll=new Intl.Collator(lang,{numeric:true,sensitivity:"base"});
 rows.sort((a,b)=>direction*(key==="date"?a.date-b.date:coll.compare(a[key],b[key])));
 for(const b of document.querySelectorAll("[data-sort]"))b.textContent=tr(...b.dataset.t.split("|"))+(b.dataset.sort===sort?(direction===1?" ↑":" ↓"):"");
}
function finishRows(){
 const selected=rows[current];
 const focused=el("results").contains(document.activeElement);
 sortRows();
 current=selected?rows.indexOf(selected):-1;
 page=current<0?0:Math.floor(current/PAGE);
 paint();
 if(current>=0){
  const row=el("results").children[current%PAGE];
  if(focused)row.focus();
  row.scrollIntoView({block:"nearest"});
 }else if(rows.length)preview(0);
}
function idle(){
 run=null;el("go").disabled=false;el("stop").hidden=true;
}
function abort(id){
 if(id)api.messages.abortList(id).catch(()=>{});
}
function cancel(){
 if(!run)return;
 const task=run;idle();abort(task.list);if(task.fast)api.classicBird.searchPage("stop").catch(()=>{});
 finishRows();status(tr("Wyszukiwanie zatrzymane","Search stopped"));
}
async function search(){
 if(run)return;
 const q=read();
 if(!valid(q))return;
 q.conditions=q.conditions.map(([k,v,op])=>[k,v.trim(),op||"contains"]).filter(([,v,op])=>v||unary(op));
 const base={folderId:q.ids,includeSubFolders:false,autoPaginationTimeout:350,messagesPerPage:250,returnMessageListId:true};
 for(const k of q.flags)base[k]=true;
 if(q.period==="custom"){
  if(q.from)base.fromDate=new Date(q.from+"T00:00:00");
  if(q.to)base.toDate=new Date(q.to+"T23:59:59.999");
  if(base.fromDate>base.toDate){status(tr("Popraw zakres dat.","Check date range."));return;}
 }else if(+q.period){const date=new Date();date.setDate(date.getDate()-Number(q.period));base.fromDate=date;}
 const task=run={list:null};
 el("go").disabled=true;el("stop").hidden=false;
 resetPreview();page=0;rows=[];terms=q.conditions.filter(x=>x[1]&&!x[2]?.startsWith("not")).map(x=>x[1]);paint();
 for(const b of document.querySelectorAll("[data-sort]"))b.textContent=tr(...b.dataset.t.split("|"));
 try{
  // Stream only confirmed matches. For AND, store IDs until the final condition.
  const seen=new Set(),queries=q.conditions.length?q.conditions:[[]];
  if(api.classicBird.searchPage&&!base.attachment){
   const retry=new Set();
   task.fast=true;
   status(tr("Wyszukiwanie…","Searching…"));
   try{
    let request=JSON.stringify({ids:q.ids,conditions:q.conditions,and:q.and,unread:base.unread,flagged:base.flagged,from:+base.fromDate||-8640000000000000,to:+base.toDate||8640000000000000});
    let last=0;
    while(run===task){
     const result=JSON.parse(await api.classicBird.searchPage(request));request="";
     if(run!==task)return;
     for(const id of result.retry)retry.add(id);
     for(const h of result.hits){
      if(seen.has(h.id))continue;
      seen.add(h.id);h.date=new Date(h.date);
      h.folderLabel=(folders.get(h.folder.id)?.account||"")+" · "+(h.folder.path||"");
      rows.push(h);
     }
     if(result.done)break;
     if(rows.length!==last){
      if(last<(page+1)*PAGE)paint();else counters();
      last=rows.length;
     }
    }
    base.folderId=[...retry];
   }catch{
    if(run!==task)return;
    api.classicBird.searchPage("stop").catch(()=>{});
   }finally{task.fast=false;}
  }
  let prior=null;
  for(const [n,condition] of queries.entries()){
   if(!base.folderId.length)break;
   const collect=q.and&&n<queries.length-1,ids=collect?new Set():null;
   const label=tr("Warunek ","Condition ")+(n+1)+"/"+queries.length+"  ·  ";
   status(label+tr("Wyszukiwanie…","Searching…"));
   const [field,term,op="contains"]=condition;
   const body=field==="body"||field==="fullText";
   // For a negative body search, exclude all positive hits before streaming
   // the complement within the same folders, dates and flags.
   const exclude=body&&op==="notContains"?new Set():null;
   const passes=exclude?["exclude","remaining"]:field==="fullText"?["header","native"]:
    field==="body"||field==="subject"&&op==="contains"?["native"]:["header"];
   for(const pass of passes){
   task.list=await api.messages.query(pass==="native"||pass==="exclude"?{...base,[field]:term}:base);
   if(run!==task){abort(task.list);return;}
   while(task.list){
    const part=await api.messages.continueList(task.list);
    if(run!==task){abort(part.id);return;}
    task.list=part.id;
    const before=rows.length;
    for(const h of part.messages){
     if(prior&&!prior.has(h.id))continue;
     if(pass==="exclude"){exclude.add(h.id);continue;}
     if(pass==="remaining"&&(exclude.has(h.id)||field==="fullText"&&!matchesHeader(h,field,op,term)))continue;
     if(pass==="header"&&field&&!matchesHeader(h,field,op,term))continue;
     if(collect){ids.add(h.id);continue;}
     if(seen.has(h.id))continue;
     seen.add(h.id);
     const folder=h.folder;
     rows.push({id:h.id,author:h.author||"",subject:h.subject||"",read:h.read,flagged:h.flagged,date:h.date,
      folder:{name:folder?.name},folderLabel:(folders.get(folder?.id)?.account||"")+" · "+(folder?.path||"")});
    }
    if(rows.length!==before){
     // Keep a full page still under the cursor. Apply final ordering at completion.
     if(before<(page+1)*PAGE)paint();else counters();
    }
    status(label+(collect?ids.size:rows.length));
   }
   }
   if(collect){prior=ids;if(!prior.size)break;}
  }
  finishRows();
  status(rows.length?tr("Wyszukiwanie zakończone","Search complete"):tr("Brak wyników. Zmień warunki lub zakres folderów.","No results. Try different criteria or folders."));
 }catch(e){if(run===task){abort(task.list);finishRows();error(e);}}
 finally{if(run===task)idle();}
}
function incoming(query,opening=false){
 const text=typeof query==="string"?query:query?.query||"";
 if(!query?.focusOnly&&(text||query?.scope==="selected"||opening&&!active&&query?.scope)){
  const {scope,account,folder,advanced}=query;
  const ids=[];
  for(const [key,f] of folders){
   if(scope==="folder"?key===folder:f.normal&&(!scope||scope==="all"||(scope==="account"&&account===f.accountId)))ids.push(key);
  }
  activate("",{conditions:[["fullText",text]],ids,and:true,flags:[],period:"0",from:"",to:"",sub:scope!=="folder"},false);
  if(!ids.length){status(tr("Wybierz skrzynki lub foldery po lewej.","Select mailboxes or folders on the left."));return;}
  if(text&&!advanced){search();return;}
 }
 if(!el("naming").hidden)el("title").focus();
 else if(el("criteria").hidden)el("fold").focus();
 else el("conditions").querySelector("input")?.focus();
}
async function init(){
 applyTheme(await prefs());document.title=tr("Wyszukiwanie wiadomości","Message finder")+" – ShiftBird";
 el("go").disabled=true;el("title").placeholder=tr("Nazwa wyszukiwania","Search name");
 for(const [id,label] of Object.entries({prev:tr("Poprzednia strona"),next:tr("Następna strona"),saved:tr("Zapisane kryteria","Saved criteria"),period:tr("Dowolny okres","Any time"),title:el("title").placeholder})){
  el(id).setAttribute("aria-label",label);
 }
 for(const a of await api.accounts.list(true))account(a);
 groupState();addRule();paint();
 initial=read();
 const data=await safeLocal.get(["saved","lastSearchProfile","lastSearchJoin"]);
 saved=data.saved||[];
 setupProfiles();
 const index=String(data.lastSearchProfile??"");
 activate(saved[index]?.q?index:"",null,false);
 restoreJoin(index,data.lastSearchJoin);
 el("next").onclick=()=>{page++;paint();preview(page*PAGE);};
 el("prev").onclick=()=>{page--;paint();preview(page*PAGE);};
 el("show").onclick=()=>api.classicBird.show(rows[current].id).catch(error);
 el("open").onclick=()=>openMessage(current);
 for(const b of document.querySelectorAll("[data-sort]"))b.onclick=()=>{
  const selected=rows[current];
  direction=sort===b.dataset.sort?-direction:1;sort=b.dataset.sort;sortRows();current=rows.indexOf(selected);
  page=Math.max(0,Math.floor(current/PAGE));paint();
 };
 el("search").onsubmit=e=>{e.preventDefault();search();};el("stop").onclick=cancel;
 el("go").disabled=false;window.addEventListener("pagehide",cancel);
 window.addEventListener("keydown",e=>{
  if(e.key==="F7"){e.preventDefault();incoming("");}
  if(e.key==="Escape"){e.preventDefault();if(run)cancel();else window.close();}
 });
 api.runtime.onMessage.addListener(m=>{if(m.type==="focusSearch")incoming(m.query);});
 api.storage.onChanged.addListener(ch=>{if(ch.options)prefs().then(applyTheme).catch(error);});
 incoming(await api.runtime.sendMessage({type:"initialQuery"}),true);
}
init().catch(error);
