"use strict";
const fields={subject:["Temat","Subject"],author:["Nadawca","From"],recipients:["Odbiorca","Recipients"],body:["Treść","Body"],fullText:["Cała wiadomość","Full text"]};
const flags=["attachment","unread","flagged"];
const folders=new Map(),groups=[],PAGE=100;
let saved=[],rows=[],sort="date",direction=-1,page=0,current=-1,run=null,terms=[],token=0;
function status(s){el("status").textContent=s;}
function error(e){
 status(String(e.message).includes("CB_MISSING")?
  tr("Wiadomość jest niedostępna. Ponów wyszukiwanie.","Message unavailable. Run the search again."):
  tr("Błąd: ","Error: ")+e.message);
}
function addRule(field="subject",value=""){
 const row=node("div",null,"rule"),select=node("select"),text=node("input"),remove=node("button","×");
 for(const [k,v] of Object.entries(fields))select.add(new Option(tr(...v),k));
 select.value=field;text.value=value;text.type="search";text.maxLength=256;text.placeholder=tr("Wpisz tekst…","Enter text…");
 remove.type="button";remove.title=tr("Usuń warunek","Remove condition");
 select.setAttribute("aria-label",tr("Warunki wyszukiwania","Search criteria"));
 text.setAttribute("aria-label",tr("Wpisz tekst…","Enter text…"));
 remove.setAttribute("aria-label",remove.title);
 remove.onclick=()=>{
  const next=row.nextElementSibling||row.previousElementSibling;
  if(next){row.remove();next.querySelector("input").focus();}
  else{text.value="";text.focus();}
 };
 row.append(select,node("span",tr("zawiera","contains"),"muted"),text,remove);el("conditions").append(row);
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
 return {conditions:[...document.querySelectorAll(".rule")].map(r=>[r.firstChild.value,r.querySelector("input").value.trim()]).filter(x=>x[1]),
  and:el("and").checked,ids:[...folders.keys()].filter(k=>folders.get(k).b.checked),
  flags:flags.filter(k=>el(k).checked),period:el("period").value,from:el("from").value,to:el("to").value,sub:el("sub").checked};
}
function load(q){
 el("conditions").replaceChildren();
 for(const [field,value] of q.conditions)addRule(field,value);
 if(!q.conditions.length)addRule();
 el("and").checked=q.and;el("or").checked=!q.and;el("sub").checked=q.sub;
 for(const k of flags)el(k).checked=q.flags.includes(k);
 for(const k of ["period","from","to"])el(k).value=q[k];
 el("range").hidden=q.period!=="custom";
 const chosen=new Set(q.ids);for(const [id,{b}] of folders)b.checked=chosen.has(id);groupState();
 if(q.ids.some(id=>!folders.has(id)))status(tr("Część zapisanych folderów jest niedostępna.","Some saved folders are unavailable."));
}
function menu(){
 el("saved").replaceChildren(new Option(tr("Zapisane kryteria","Saved criteria"),""));
 saved.forEach((s,i)=>el("saved").add(new Option(s.title,i)));
 el("drop").disabled=true;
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
 const task=run;idle();abort(task.list);
 finishRows();status(tr("Wyszukiwanie zatrzymane","Search stopped"));
}
async function search(){
 if(run)return;
 const q=read();
 if(!q.ids.length){status(tr("Wybierz folder.","Select a folder."));return;}
 const base={folderId:q.ids,includeSubFolders:false,autoPaginationTimeout:350,messagesPerPage:250,returnMessageListId:true};
 for(const k of q.flags)base[k]=true;
 if(q.period==="custom"){
  if(q.from)base.fromDate=new Date(q.from+"T00:00:00");
  if(q.to)base.toDate=new Date(q.to+"T23:59:59.999");
  if(base.fromDate>base.toDate){status(tr("Popraw zakres dat.","Check date range."));return;}
 }else if(+q.period){const date=new Date();date.setDate(date.getDate()-Number(q.period));base.fromDate=date;}
 const task=run={list:null};
 el("go").disabled=true;el("stop").hidden=false;
 resetPreview();page=0;rows=[];terms=q.conditions.map(x=>x[1]);paint();
 for(const b of document.querySelectorAll("[data-sort]"))b.textContent=tr(...b.dataset.t.split("|"));
 try{
  // Stream only confirmed matches. For AND, store IDs until the final condition.
  const seen=new Set(),queries=q.conditions.length?q.conditions.map(([k,v])=>({[k]:v})):[{}];
  let prior=null;
  for(const [n,condition] of queries.entries()){
   const collect=q.and&&n<queries.length-1,ids=collect?new Set():null;
   const label=tr("Warunek ","Condition ")+(n+1)+"/"+queries.length+"  ·  ";
   status(label+tr("Wyszukiwanie…","Searching…"));
   // Thunderbird treats bare names as display names and full addresses as exact matches.
   // Match decoded headers in batches. Full-text also needs the native body search.
   const [field,term]=Object.entries(condition)[0]||[];
   const needle=term?.toLowerCase();
   const headers=["author","recipients","fullText"].includes(field);
   for(const scan of field==="fullText"?[true,false]:[headers]){
   task.list=await api.messages.query(scan?base:{...base,...condition});
   if(run!==task){abort(task.list);return;}
   while(task.list){
    const part=await api.messages.continueList(task.list);
    if(run!==task){abort(part.id);return;}
    task.list=part.id;
    const before=rows.length;
    for(const h of part.messages){
     if(prior&&!prior.has(h.id))continue;
     if(scan){
      const values=[];
      if(field!=="recipients")values.push(h.author);
      if(field!=="author")values.push(...h.recipients||[],...h.ccList||[],...h.bccList||[]);
      if(field==="fullText")values.push(h.subject);
      if(!values.some(v=>v&&v.toLowerCase().includes(needle)))continue;
     }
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
function incoming(query){
 if(query && typeof query==="object"){
  if(run)cancel();
  const {scope,account,folder,advanced,query:text}=query;
  const ids=[];
  for(const [key,f] of folders){
   if(scope==="folder"?key===folder:f.normal&&(scope==="all"||(scope==="account"&&account&&account===f.accountId)))ids.push(key);
  }
  load({conditions:[["fullText",text]],ids,and:true,flags:[],period:"0",from:"",to:"",sub:scope!=="folder"});
  menu();rows=[];page=0;resetPreview();paint();status("");
  if(!ids.length){status(tr("Wybierz skrzynki lub foldery po lewej.","Select mailboxes or folders on the left."));return;}
  if(text&&!advanced)search();else el("conditions").querySelector("input").focus();
  return;
 }
 if(query&&!run){el("conditions").replaceChildren();addRule("fullText",query);search();}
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
 const initial=read();saved=(await api.storage.local.get("saved")).saved||[];menu();
 el("all").onclick=()=>checkAll(true);el("none").onclick=()=>checkAll(false);
 el("add").onclick=()=>addRule("author").focus();
 el("period").onchange=()=>el("range").hidden=el("period").value!=="custom";
 el("save").onclick=()=>{el("naming").hidden=!el("naming").hidden;el("title").focus();};
 el("store").onclick=async()=>{
  const title=el("title").value.trim();if(!title)return;
  saved.push({title,q:read()});await api.storage.local.set({saved});menu();el("title").value="";el("naming").hidden=true;
 };
 el("drop").onclick=async()=>{
  if(el("saved").value!==""&&confirm(tr("Usunąć zapisane kryteria?","Delete saved search?"))){
   saved.splice(+el("saved").value,1);await api.storage.local.set({saved});menu();
  }
 };
 el("saved").onchange=()=>{const v=el("saved").value;el("drop").disabled=v==="";if(v!=="")load(saved[+v].q);};
 el("clear").onclick=()=>{cancel();load(initial);menu();rows=[];page=0;resetPreview();paint();status("");};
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
 api.storage.onChanged.addListener(ch=>{if(ch.options)applyTheme(ch.options.newValue);});
 incoming(await api.runtime.sendMessage({type:"initialQuery"}));
}
init().catch(error);
