"use strict";
let books=[],people=[],lists=[],favorites=[],filter="all",selected="",term="",marked=new Set(),shown=[],order="DisplayName",direction=1,page=0,undoLog=null;
let columns=["PrimaryEmail","CellularNumber","Company"];
const AB=api.addressBooks,C=api.contacts,L=api.mailingLists;
const byBook=id=>books.find(b=>b.id===id),byID=id=>people.find(c=>c.id===id),writable=()=>books.filter(b=>!b.readOnly&&!b.remote),bookChoices=()=>writable().map(b=>[b.id,b.name]);
const display=p=>p.DisplayName||[p.FirstName,p.LastName].filter(Boolean).join(" ")||p.PrimaryEmail||p.Company||p.CellularNumber||"—";
const avatar=p=>'<div class="avatar blue">'+E(display(p).split(" ").slice(0,2).map(x=>x[0]).join("").toUpperCase())+'</div>';
const emailKey=p=>p.PrimaryEmail?.trim().toLowerCase()||"";
async function reload(){
 books=await AB.list(true);people=books.flatMap(b=>b.contacts||[]);lists=books.flatMap(b=>b.mailingLists||[]);
 const data=await api.storage.local.get(["favoriteIDs","importUndo","contactColumns"]);if(data.contactColumns)columns=data.contactColumns.filter(k=>keys.includes(k)&&k!=="DisplayName");favorites=data.favoriteIDs||[];undoLog=data.importUndo;
 for(const id of marked)if(!byID(id))marked.delete(id)
}
function draw(){
 const nav=(v,t,k,num,col)=>side(k,t,num,"filter",v,filter===v,col);
 renderUI(app,'<div class=bar>'+B("new",tr("Nowy kontakt"),"new","primary")+B("list",tr("Nowa lista"),"book")+S+B("write",tr("Napisz"),"mail")+B("edit",tr("Edytuj"),"edit","","","gold")+B("delete",tr("Usuń"),"del","","","red")+S+B("import",tr("Importuj"),"down","","","green")+B("export",tr("Eksportuj"),"up")+B("dupes",tr("Duplikaty"),"copy")+G+B("refresh",tr("Odśwież"),"undo")+B("native","Thunderbird","book")+("</div><div class=workspace><div class=side><div class=head>"+tr("Książki adresowe")+"</div>")+nav("all",tr("Wszystkie kontakty"),"book",people.length)+nav("star",tr("Ulubione"),"star",people.filter(c=>favorites.includes(c.id)).length,"gold")+lab(tr("Książki"))+books.map(b=>nav(b.id,b.name,"book",b.contacts?.length||0)).join("")+lab(tr("Listy mailingowe"))+lists.map(l=>nav(l.id,l.name,"folder",l.contacts?.length||0,"gold")).join("")+G+(undoLog?B("undo",tr("Cofnij ostatni import"),"undo","","","gold"):"")+B("book",tr("Dodaj książkę"),"new")+'</div><div class="grow col"><div class="row" style="padding-left:12px;background:var(--p)"><b class="cut grow" id=heading></b>'+search("query",tr("Szukaj kontaktów…"))+B("addlist",tr("Do listy"),"new")+B("columns",tr("Kolumny"),"table")+'</div><div id=grid class="scroll grow"></div><div id=pager class=foot></div></div><div id=detail class=detail></div></div><footer id=status></footer>');
 el("query").value=term;el("query").oninput=e=>{term=e.target.value;page=0;marked.clear();render()};render()
}
function render(){
 const list=lists.find(l=>l.id===filter),members=new Set(list?.contacts?.map(x=>x.id)||[]);
 const seen=new Map();
 if(filter==="dupes")for(const {properties:p} of people){const k=emailKey(p);if(k)seen.set(k,(seen.get(k)||0)+1)}
 shown=people.filter(c=>(filter==="all"||filter===c.parentId||members.has(c.id)||filter==="star"&&favorites.includes(c.id)||filter==="dupes"&&seen.get(emailKey(c.properties))>1)&&(!term||keys.some(k=>String(c.properties[k]||"").toLowerCase().includes(term.toLowerCase()))));
 const val=c=>order==="DisplayName"?display(c.properties):order==="CellularNumber"?c.properties.CellularNumber||c.properties.WorkPhone||c.properties.HomePhone||"":c.properties[order]||"";
 shown.sort((a,b)=>direction*val(a).localeCompare(val(b),lang));
 page=Math.max(0,Math.min(page,Math.ceil(shown.length/100)-1));
 const part=shown.slice(page*100,page*100+100);
 if(!part.some(c=>c.id===selected))selected=part[0]?.id;
 el("heading").textContent=(list?.name||byBook(filter)?.name||(filter==="star"?tr("Ulubione"):filter==="dupes"?tr("Powtórzone e-maile"):tr("Wszystkie kontakty")))+" ("+shown.length+")";
 const heads=["DisplayName",...columns];
 renderUI(el("grid"),table([("<input type=checkbox id=all title=\""+tr("Zaznacz stronę")+"\" ")+(part.length&&part.every(c=>marked.has(c.id))?"checked":"")+'>',...heads.map((k,i)=>'<span role=button tabindex=0 '+A("sort",k)+'>'+(i===0?tr("Imię i nazwisko"):k==="CellularNumber"?tr("Telefon"):labels[k])+(order===k?(direction===1?" ↑":" ↓"):"")+'</span>')],part.map(c=>{const p=c.properties;return TR(['<input type=checkbox aria-label="'+E(display(p))+'" data-id="'+E(c.id)+'" '+(marked.has(c.id)?"checked":"")+'>','<div class=row>'+avatar(p)+'<span class=cut>'+E(display(p))+'</span></div>',...columns.map(k=>E(k==="CellularNumber"?p.CellularNumber||p.WorkPhone||p.HomePhone:p[k]))],A("select",c.id)+' role=button tabindex=0',c.id===selected?"on":"")}),"contacts")+(!part.length?msg(tr("Brak kontaktów w tym widoku.")):""));
 el("all").onchange=e=>{part.forEach(c=>e.target.checked?marked.add(c.id):marked.delete(c.id));render()};
 renderUI(el("pager"),(list?B("removeMember",tr("Usuń z listy"),"del"):"")+G+B("prev","‹")+(tr("Strona")+" ")+(page+1)+" / "+Math.max(1,Math.ceil(shown.length/100))+B("next","›"));
 for(const [key,label,disabled] of [["prev","Poprzednia strona",page===0],["next","Następna strona",(page+1)*100>=shown.length]]){
  const button=el("pager").querySelector('[data-act="'+key+'"]');
  button.disabled=disabled;button.title=tr(label);button.setAttribute("aria-label",button.title);
 }
 el("status").textContent=shown.length+(" "+tr("kontaktów　│　Zaznaczono")+" ")+marked.size+"　│　"+books.length+(" "+tr("książek"));
 const c=byID(selected),p=c?.properties;
 const detail=el("detail");
 if(!p){renderUI(detail,msg(tr("Wybierz kontakt lub zaimportuj plik.")));return}
 renderUI(detail,("<div class=head>"+tr("Szczegóły kontaktu"))+G+B("star",favorites.includes(c.id)?"★":"☆","","gold")+'</div><div class=pad style="overflow-wrap:anywhere"><div class=row>'+avatar(p)+'<div><h3>'+E(display(p))+'</h3><small>'+E(p.JobTitle)+'</small></div></div><div class=rule></div><div class=row>'+B("write",tr("Napisz"),"mail","primary")+B("edit",tr("Edytuj"),"edit","border","","gold")+'</div><div class=rule></div><div class=dl>'+["Company","PrimaryEmail","SecondEmail","CellularNumber","WorkPhone","HomePhone","WorkCity","WorkAddress","WebPage1"].filter(k=>p[k]).map(k=>'<span>'+E(labels[k])+'</span><span>'+E(p[k])+'</span>').join("")+("<span>"+tr("Książka")+"</span><span>")+E(byBook(c.parentId)?.name)+("</span><span>"+tr("Listy")+"</span><span>")+lists.filter(l=>l.contacts?.some(m=>m.id===c.id)).map(l=>tag(l.name)).join(" ")+'</span></div><div class=rule></div><b>'+I("file","gold")+(" "+tr("Notatka")+"</b><p class=lead style=\"white-space:pre-wrap\">")+E(p.Notes||"—")+'</p><div class=rule></div>'+B("history",tr("Ostatnie wiadomości"),"mail","border")+'<div id=history></div></div>');
 const star=detail.querySelector('[data-act=star]');
 star.setAttribute("aria-label",tr("Ulubione"));star.setAttribute("aria-pressed",String(favorites.includes(c.id)));
}
async function messages(p){
 if(!p.PrimaryEmail)return;
 const target=el("history");target.textContent=tr("Wyszukiwanie…");
 const ids=new Map();
 for(const key of ["author","recipients"]){
  const res=await api.messages.query({[key]:p.PrimaryEmail,messagesPerPage:100});
  for(const m of res.messages)ids.set(m.id,m);if(res.id)await api.messages.abortList(res.id).catch(()=>{});
 }
 renderUI(target,[...ids.values()].sort((a,b)=>b.date-a.date).slice(0,6).map(m=>'<div class=entry '+A("mail",m.id)+'><b>'+E(m.subject)+'</b><p>'+E(m.date.toLocaleString())+'</p></div>').join("")||tr("Brak wyników."))
}
function editContact(c){
 if(c&&byBook(c.parentId)?.readOnly)throw Error(tr("Książka tylko do odczytu."));
 const p=c?.properties||{};
 form(c?tr("Edytuj kontakt"):tr("Nowy kontakt"),(c?"":pick("target",bookChoices(),filter))+'<div class=grid>'+keys.filter(k=>k!=="Notes").map(k=>'<label>'+labels[k]+'<input id="'+k+'" value="'+E(p[k])+'" '+(k.includes("Email")?"type=email":"")+'></label>').join("")+("</div><label>"+tr("Notatki")+"<textarea id=Notes>")+E(p.Notes)+'</textarea></label>',async()=>{
  const data=Object.fromEntries(keys.map(k=>[k,el(k).value.trim()]));
  if(!Object.values(data).some(Boolean))throw Error(tr("Wpisz dane kontaktu."));
  if(!data.DisplayName)data.DisplayName=display(data);
  const target=c?.parentId||el("target").value;
  if(!target)throw Error(tr("Utwórz lokalną książkę."));
  if(c){const changes=Object.fromEntries(keys.filter(k=>data[k]!==String(p[k]||"")).map(k=>[k,data[k]||null]));if(Object.keys(changes).length)await C.update(c.id,changes)}
  else selected=await C.create(target,Object.fromEntries(Object.entries(data).filter(([,v])=>v)));
  await reload();filter=target;term="";marked.clear();draw()
 })
}
async function handle(a,v){
 if(wizard)return wizardAction(a,v);
 const c=byID(selected),ids=marked.size?[...marked]:c?[selected]:[];
 if(a==="columns")return form(tr("Widoczne kolumny"),'<div class=grid>'+keys.filter(k=>k!=="DisplayName").map(k=>'<label><input type=checkbox value="'+k+'" '+(columns.includes(k)?'checked':'')+'> '+(k==="CellularNumber"?tr("Telefon (pierwszy dostępny)"):labels[k])+'</label>').join("")+'</div>',async()=>{
  columns=[...modal.querySelectorAll("input:checked")].map(x=>x.value);
  await api.storage.local.set({contactColumns:columns});order="DisplayName";render()
 });
 if(a==="select"){selected=v;render();return}
 if(a==="filter"||a==="dupes"){filter=a==="dupes"?a:v;term="";page=0;marked.clear();draw();return}
 if(a==="sort"){direction=order===v?-direction:1;order=v;render();return}
 if(a==="prev"||a==="next"){page+=a==="prev"?-1:1;render();el("grid").scrollTop=0;return}
 if(a==="new"||a==="edit"&&c)return editContact(a==="edit"?c:null);
 if(a==="native")return api.classicBird.nativeContacts();
 if(a==="mail")return api.classicBird.open([Number(v)],0);
 if(a==="history"&&c)return messages(c.properties);
 if(a==="star"&&c){favorites=favorites.includes(c.id)?favorites.filter(x=>x!==c.id):[...favorites,c.id];await api.storage.local.set({favoriteIDs:favorites});draw();return}
 if(a==="import")return startWizard();
 if(a==="undo")return undoImport();
 if(a==="export"){
  const arr=marked.size?people.filter(x=>marked.has(x.id)):shown;
  if(!arr.length)throw Error(tr("Nie wybrano kontaktów."));
  csv("Kontakty.csv",[keys.map(k=>labels[k]),...arr.map(x=>keys.map(k=>x.properties[k]))]);return;
 }
 if(a==="book"||a==="list")return form(a==="book"?tr("Nowa książka"):tr("Nowa lista"),(a==="list"?pick("target",bookChoices(),filter):"")+("<input id=newName required placeholder=\""+tr("Nazwa")+"\">"),async()=>{
  const name=el("newName").value.trim();if(!name)throw Error(tr("Podaj nazwę."));
  filter=a==="book"?await AB.create({name}):await L.create(el("target").value,{name});await reload();term="";marked.clear();draw()
 });
 if(a==="write"){
  const to=ids.map(id=>byID(id).properties.PrimaryEmail).filter(Boolean);
  if(!to.length)throw Error(tr("Brak adresu e-mail."));
  return api.compose.beginNew(to.length>1?{bcc:to}:{to});
 }
 if(a==="addlist"&&ids.length){
  const choices=lists.filter(l=>ids.every(id=>byID(id).parentId===l.parentId)&&!byBook(l.parentId)?.readOnly);
  if(!choices.length)throw Error(tr("Wybierz kontakty z jednej książki z listą mailingową."));
  return form(tr("Dodaj do listy"),pick("destination",choices.map(l=>[l.id,l.name])),async()=>{const l=choices.find(l=>l.id===el("destination").value);for(const id of ids)if(!l.contacts.some(c=>c.id===id))await L.addMember(l.id,id);await reload();draw()});
 }
 if(a==="removeMember"&&ids.length&&confirm(tr("Usunąć z listy wybrane kontakty (")+ids.length+")?"))for(const id of ids)await L.removeMember(filter,id);
 if(a==="delete"&&ids.length&&confirm(tr("Trwale usunąć kontakty z książki (")+ids.length+tr(")? Tej operacji nie można cofnąć."))){
  for(const id of ids)await C.delete(id);marked.clear()
 }
 await reload();draw()
}
app.onclick=e=>{if(e.target.type==="checkbox")return;const b=e.target.closest("[data-act]");if(b)handle(b.dataset.act,b.dataset.val).catch(fail)};
app.onchange=e=>{const id=e.target.dataset.id;if(id){e.target.checked?marked.add(id):marked.delete(id);render()}};
(async()=>{await initialize();document.title=tr("Książka adresowa")+" — ShiftBird";for(const k of keys)labels[k]=tr(originalLabels[k]);await reload();draw()})().catch(fail);
