"use strict";
let wizard=null,busy=false;
const storage=api.storage.local;
const panelBox=(title,body)=>'<div class=panel><div class=head>'+title+'</div>'+body+'</div>';
const stats=items=>'<div class="stats panel">'+items.map(([t,v,c])=>'<div class=stat><small>'+E(t)+'</small><b class="'+c+'">'+E(v)+'</b></div>').join("")+'</div>';
function startWizard(){
 wizard={step:0,target:writable().find(b=>b.id===filter)?.id||writable()[0]?.id||"",list:"",header:true,sep:";",encoding:"utf-8",index:0,tab:"duplicates",remember:false};
 screenWizard()
}
function gridRows(w){
 const rows=w.csv?parseCSV(new TextDecoder(w.encoding).decode(w.buffer),w.sep):w.matrix;
 if(!rows.length||rows.length>10001)throw Error(tr("Plik jest pusty lub zawiera ponad 10 000 kontaktów."));
 const width=Math.max(...rows.map(x=>x.length));
 w.headers=Array.from({length:width},(_,i)=>w.header&&rows[0][i]||(tr("Kolumna")+" ")+(i+1));
 w.rows=rows.slice(w.header?1:0);
}
async function loadFile(f){
 if(f.size>10000000)throw Error(tr("Maksymalny rozmiar pliku to 10 MB."));
 const w=wizard;
 w.file=null;w.buffer=await f.arrayBuffer();w.header=true;w.list=w.list||"";
 const ext=f.name.split(".").pop().toLowerCase();
 w.csv=["txt","csv","tsv"].includes(ext);w.xls=ext==="xlsx";
 if(w.csv){
  const u=new Uint8Array(w.buffer);w.encoding=u[0]===255&&u[1]===254?"utf-16le":"utf-8";
  try{new TextDecoder(w.encoding,{fatal:true}).decode(u)}catch{w.encoding="windows-1250"}
  const first=new TextDecoder(w.encoding).decode(u).split(/\r?\n/)[0].replace(/"[^"]*"/g,"");
  w.sep=[";",",","\t","|"].sort((a,b)=>first.split(b).length-first.split(a).length)[0];
 }else if(w.xls)w.matrix=await xlsx(w.buffer);
 else if(["vcf","vcard","ldif","ldi"].includes(ext))w.matrix=cards(new TextDecoder().decode(w.buffer),["vcf","vcard"].includes(ext));
 else throw Error(tr("Wybierz CSV, XLSX, vCard lub LDIF."));
 gridRows(w);w.file=f;screenWizard()
}
async function mapping(w){
 gridRows(w);if(!w.rows.length)throw Error(tr("Brak danych. Sprawdź opcję nagłówka."));
 const id=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(JSON.stringify(w.headers)));
 w.mapKey="map:"+Array.from(new Uint8Array(id)).join("-");
 const old=(await storage.get(w.mapKey))[w.mapKey];
 w.mapping=old||w.headers.map(guess);w.remember=!!old
}
const sig=c=>JSON.stringify(Object.entries(c.properties).sort(([a],[b])=>a.localeCompare(b)));
async function review(w){
 const mapped=w.mapping.filter(Boolean);
 if(!mapped.length||new Set(mapped).size!==mapped.length)throw Error(tr("Przypisz co najmniej jedno pole. Każde pole może wystąpić tylko raz."));
 if(w.remember)await storage.set({[w.mapKey]:w.mapping});else await storage.remove(w.mapKey);
 await reload();
 const book=writable().find(b=>b.id===w.target);if(!book)throw Error(tr("Wybierz dostępną książkę lokalną."));
 const index=new Map(),seen=new Set();
 for(const c of book.contacts)for(const e of [c.properties.PrimaryEmail,c.properties.SecondEmail]){
  const k=e?.toLowerCase().trim();if(k)index.set(k,index.has(k)?null:c)
 }
 w.records=w.rows.map((row,i)=>{
  const p={};w.mapping.forEach((key,j)=>{if(keys.includes(key)&&row[j]?.trim())p[key]=row[j].trim().replace(/^'(?=\s*[=+@-])/,"")});
  const rec={row,p,n:i+(w.header?2:1),mode:"new"};
  const k=emailKey(p);
  if(![p.FirstName,p.LastName,p.DisplayName,p.PrimaryEmail,p.SecondEmail,p.WorkPhone,p.CellularNumber,p.HomePhone,p.Company].some(Boolean))rec.error=tr("Brak danych identyfikacyjnych");
  else if([p.PrimaryEmail,p.SecondEmail].some(x=>x&&!/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(x)))rec.error=tr("Nieprawidłowy e-mail");
  else if(w.list&&!k)rec.error=tr("Lista wymaga głównego adresu e-mail");
  else if(k&&seen.has(k))rec.error=tr("Powtórzony adres w pliku");
  else if(k&&index.get(k)===null)rec.error=tr("Wiele kontaktów z tym adresem");
  else if(k&&index.has(k)){rec.old=index.get(k);rec.mode="skip"}
  if(k&&!rec.error)seen.add(k);
  if(rec.error)rec.mode="error";
  return rec
 });
 w.duplicates=w.records.filter(r=>r.old);w.errors=w.records.filter(r=>r.error);w.index=0;w.tab=w.duplicates.length?"duplicates":w.errors.length?"errors":"new";
}
const changes=r=>Object.fromEntries(Object.entries(r.p).filter(([k,v])=>v&&v!==r.old.properties[k]&&(r.mode==="replace"||r.mode==="fill"&&!r.old.properties[k])));
function screenWizard(){
 const w=wizard,i=w.step;
 const book=byBook(w.target),stages=[tr("Wybór pliku"),tr("Odczyt danych"),tr("Mapowanie pól"),tr("Weryfikacja"),tr("Podsumowanie")];
 let content="",forward=[tr("Dalej　›"),tr("Dalej　›"),tr("Sprawdź kontakty　›"),tr("Importuj"),tr("Otwórz książkę")][i];
 const heading=[tr("Wybierz plik i książkę docelową"),tr("Sprawdź odczyt danych"),tr("Dopasuj kolumny do pól kontaktu"),tr("Sprawdź kontakty przed zapisem"),tr("Import zakończony")][i];
 if(i===0){
  content='<div class=row style="align-items:stretch;gap:18px"><div class=grow>'+panelBox(tr("Źródło danych"),'<div class=pad><div id=drop style="border:1px dashed var(--a);border-radius:6px;display:grid;place-items:center;padding:35px 0;gap:15px;background:var(--bg)">'+I("down")+("<h3>"+tr("Przeciągnij plik z kontaktami")+"</h3>")+B("file",tr("Wybierz plik…"),"folder","border","","gold")+("<small>"+tr("CSV, TSV, XLSX, vCard lub LDIF　·　maks. 10 MB")+"</small></div><div class=pad>")+E(w.file?.name||tr("Nie wybrano pliku"))+'</div></div>')+'</div><div class=grow>'+panelBox(tr("Miejsce zapisu"),("<div class=\"pad col\" style=\"gap:15px\">"+tr("Lokalna książka adresowa"))+pick("target",bookChoices(),w.target)+B("newbook",tr("Utwórz książkę"),"new","border")+tr("Lista mailingowa")+pick("list",[["",tr("Bez listy")],...(book?.mailingLists||[]).map(l=>[l.id,l.name])],w.list)+'</div>')+'</div></div>'+msg(tr("Większe pliki i dodatkowe pola vCard lub LDIF możesz obsłużyć w standardowym kreatorze Thunderbirda."))+B("original",tr("Otwórz import Thunderbirda"),"book","border");
 }
 if(i===1){
  content=panelBox(E(w.file.name)+G+tag(w.rows.length+(" "+tr("rekordów")))+tag(tr("Kolumny")+" · "+w.headers.length),'<div class="row pad">'+(w.csv?(tr("Kodowanie")+" ")+pick('encoding',["utf-8","windows-1250","windows-1252","iso-8859-2","utf-16le","utf-16be"],w.encoding)+(" "+tr("Separator")+" ")+pick("sep",[[";",tr("Średnik")],[",",tr("Przecinek")],["\t",tr("Tabulator")],["|",tr("Pionowa kreska")]],w.sep):"")+(w.csv||w.xls?'<label><input id=header type=checkbox '+(w.header?"checked":"")+("> "+tr("Pierwszy wiersz zawiera nazwy kolumn")+"</label>"):"")+'</div>')+'<br>'+panelBox(tr("Podgląd danych")+G+("<small>"+tr("Pierwsze 6 rekordów")+"</small>"),table(w.headers.map(E),w.rows.slice(0,6).map(row=>TR(w.headers.map((_,j)=>E(row[j]))))))+msg(w.xls?tr("Odczytano pierwszy arkusz według nazwy pliku XML. Sprawdź telefony, daty i wartości liczbowe."):tr("Sprawdź polskie znaki i podział kolumn. Do importu przejdą tylko przypisane pola."));
 }
 if(i===2){
  content=panelBox(E(w.file.name)+"　→　"+E(book.name)+G+B("resetmap",tr("Rozpoznaj ponownie"),"undo"),table([tr("Kolumna w pliku"),tr("Pierwsza wartość"),tr("Pole w książce adresowej")],w.headers.map((h,j)=>TR([E(h),E(w.rows[0][j]),pick("m"+j,[["",tr("Pomiń kolumnę")],...Object.entries(labels)],w.mapping[j])]))))+'<br><label><input id=remember type=checkbox '+(w.remember?"checked":"")+("> "+tr("Zapamiętaj mapowanie dla takich nagłówków")+"</label>");
 }
 if(i===3){
  const fresh=w.records.filter(r=>r.mode==="new");
  const count=fresh.length+w.duplicates.filter(r=>r.mode!=="skip").length;
  forward=tr("Importuj (")+count+")";
  const nav=(v,t)=>B("tab",t,"",v===w.tab?"active":"",v);
  content=stats([[tr("Wiersze"),w.records.length,""],[tr("Nowe kontakty"),fresh.length,"green"],[tr("Duplikaty"),w.duplicates.length,"gold"],[tr("Błędy"),w.errors.length,"red"]])+'<div class=tabs>'+nav("duplicates",tr("Duplikaty"))+nav("errors",tr("Błędy"))+nav("new",tr("Nowe kontakty"))+'</div>';
  if(w.tab==="errors"&&w.errors.length)content+=B("errors",tr("Pobierz błędne wiersze CSV"),"down","border");
  if(w.tab==="duplicates"){
   const r=w.duplicates[w.index];
   if(!r)content+=msg(tr("Nie znaleziono duplikatów według głównego adresu e-mail."));
   else{
    const before=r.old.properties,after={...before,...changes(r)};
    const names={skip:tr("Pomiń"),fill:tr("Uzupełnij"),replace:tr("Zastąp"),separate:tr("Utwórz osobny")};
    content+='<div class=row style="align-items:stretch;gap:12px"><div class="panel scroll" id=dupes style="width:270px;max-height:365px">'+w.duplicates.map((x,j)=>'<div class="line '+(j===w.index?'on':'')+'"'+A("duplicate",j)+'><span class=cut>'+E(display(x.p))+'</span>'+G+tag(names[x.mode],x.mode==="skip"?"mut":"green")+'</div>').join("")+'</div><div class=grow>'+panelBox(E(display(r.p))+G+tag(tr("Ten sam e-mail"),"gold"),'<div class=scroll style="max-height:230px">'+table([tr("Pole"),tr("W książce"),tr("W pliku"),tr("Po imporcie")],keys.filter(k=>r.p[k]||before[k]).sort((a,b)=>Number(!!r.p[b]&&r.p[b]!==before[b])-Number(!!r.p[a]&&r.p[a]!==before[a])).map(k=>TR([labels[k],E(before[k]||"—"),'<span class="'+(r.p[k]&&r.p[k]!==before[k]?'gold':'')+'">'+E(r.p[k]||"—")+'</span>','<span class="'+(after[k]!==before[k]?'green':'')+'">'+E((r.mode==="separate"?r.p:after)[k]||"—")+'</span>'])))+'</div><div class="row pad">'+pick("decision",Object.entries(names),r.mode)+B("apply",tr("Zastosuj do wszystkich"),"copy","border")+G+B("more",tr("Następny ›"))+'</div>')+'</div></div>'
   }
  }else content+='<div class=scroll style="max-height:310px">'+recordTable(w.tab==="errors"?w.errors:fresh)+'</div>';
  content+=msg(tr("Dopasowanie po e-mailu. Uzupełnianie zmienia tylko puste pola. Zastępowanie nadpisuje wyłącznie pola z niepustą wartością w pliku. Błędne wiersze zostaną pominięte."));
  if(undoLog)content+=msg(tr("Nowy import zastąpi możliwość cofnięcia poprzedniego importu."))
 }
 if(i===4){
  const errors=w.records.filter(r=>r.error);
  content=stats([[tr("Dodane"),w.records.filter(r=>r.result===tr("Dodano")).length,"green"],[tr("Zaktualizowane"),w.records.filter(r=>r.result===tr("Zaktualizowano")).length,"blue"],[tr("Pominięte"),w.records.filter(r=>r.result===tr("Pominięto")).length,"gold"],[tr("Błędy"),errors.length,"red"]])+panelBox(tr("Wiersze wymagające poprawy")+G+(errors.length?B("errors",tr("Pobierz błędne wiersze CSV"),"down","border"):""),'<div class=scroll style="max-height:260px">'+(errors.length?recordTable(errors):msg(tr("Nie wykryto błędów.")))+'</div>')+'<br>'+panelBox(tr("Historia importu"),'<div class="row pad">'+E(w.file.name)+" → "+E(book.name)+G+B("report",tr("Pobierz raport"),"down","border")+(undoLog?B("undo",tr("Cofnij import"),"undo","border","","gold"):"")+'</div>');
 }
 app.innerHTML='<div class=steps>'+stages.map((t,j)=>'<div class="step '+(i===j?'sel':'')+'"><div class=num>'+(j<i?I("check","green"):j+1)+'</div>'+t+'</div>').join('<div class=grow style="border-top:1px solid var(--b)"></div>')+'</div><div class=wrap><h2>'+heading+'</h2><p class=lead>'+E(i===0?tr("Przed zapisem sprawdzisz wynik i wybierzesz sposób obsługi duplikatów."):w.file.name+"　→　"+book.name)+'</p>'+content+'</div><div class="foot importfoot">'+B("cancel",i===4?tr("Kolejny import"):tr("Anuluj"))+G+(i>0&&i!==4?B("back","‹ "+tr("Poprzednia"),"","border"):"")+B("forward",forward,"","primary")+'</div>'+foot((tr("Import kontaktów　│　Krok")+" ")+(i+1)+" / 5");
 if(!i){el("drop").ondragover=e=>e.preventDefault();el("drop").ondrop=e=>{e.preventDefault();if(e.dataTransfer.files[0])loadFile(e.dataTransfer.files[0]).catch(fail)};el("target").onchange=e=>{w.target=e.target.value;w.list="";screenWizard()};el("list").onchange=e=>w.list=e.target.value}
 if(i===1)for(const id of ["sep","encoding","header"])if(el(id))el(id).onchange=e=>{w[id]=id==="header"?e.target.checked:e.target.value;try{gridRows(w);screenWizard()}catch(x){notice(x.message)}};
 if(i===2){w.mapping.forEach((_,j)=>el("m"+j).onchange=e=>w.mapping[j]=e.target.value);el("remember").onchange=e=>w.remember=e.target.checked}
 if(el("decision")){el("decision").onchange=e=>{w.duplicates[w.index].mode=e.target.value;screenWizard()};el("dupes").querySelector(".on")?.scrollIntoView({block:"nearest"})}
}
function recordTable(records){return table([tr("Wiersz"),tr("Kontakt"),"E-mail",tr("Firma"),tr("Uwagi")],records.map(r=>TR([r.n,E(display(r.p)),E(r.p.PrimaryEmail),E(r.p.Company),E(r.error)])))}
async function fingerprint(c){
 const bytes=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(sig(c)));
 return Array.from(new Uint8Array(bytes)).join("-")
}
async function logChanges(){
 if(undoLog?.entries.length)await storage.set({importUndo:undoLog});
 else{undoLog=null;await storage.remove("importUndo")}
}
function progress(t){app.innerHTML='<div class=wrap><h2>'+E(t)+'</h2>'+msg(tr("Pozostaw okno otwarte do zakończenia operacji."))+'</div>'}
async function commit(w){
 if(busy)return;
 const count=w.records.filter(r=>!r.error&&r.mode!=="skip").length;
 if(!count){notice(tr("Brak zmian do zapisania. Błędne rekordy można pobrać w zakładce Błędy."));return}
 if(!confirm(tr("Zapisać wybrane kontakty (")+count+tr(") w książce „")+byBook(w.target).name+"”?"+(undoLog?(" "+tr("Zastąpi to poprzedni zapis cofania.")):"")))return;
 busy=true;
 try{
  await reload();
  if(!writable().some(b=>b.id===w.target))throw Error(tr("Książka nie jest dostępna do zapisu."));
  const members=new Set(w.list?(await L.listMembers(w.list)).map(x=>x.id):[]);
  const existing=new Set(byBook(w.target).contacts.flatMap(c=>[c.properties.PrimaryEmail,c.properties.SecondEmail].filter(Boolean).map(x=>x.toLowerCase())));
  undoLog={target:w.target,file:w.file.name,entries:[]};let n=0;
  for(const r of w.records){
   if(n++%25===0)progress((tr("Zapisywanie")+" ")+n+" / "+w.records.length);
   if(r.error||r.mode==="skip"){r.result=r.error?tr("Błąd"):tr("Pominięto");continue}
   const create=!r.old||r.mode==="separate";
   const entry={create,previous:{}};
   try{
    if(create){
     if(!r.old&&existing.has(emailKey(r.p)))throw Error(tr("Kontakt pojawił się po weryfikacji. Pominięto."));
     entry.id=await C.create(w.target,{DisplayName:display(r.p),...r.p});
    }else{
     entry.id=r.old.id;
     const before=await C.get(entry.id);
     if(before.parentId!==w.target||sig(before)!==sig(r.old))throw Error(tr("Kontakt zmieniony po weryfikacji."));
     const patch=changes(r);
     for(const k of Object.keys(patch))entry.previous[k]=before.properties[k]??null;
     if(Object.keys(patch).length)await C.update(entry.id,patch);
     else if(!w.list||members.has(entry.id)){r.result=tr("Pominięto");continue}
    }
    undoLog.entries.push(entry);
    entry.hash=await fingerprint(await C.get(entry.id));
    if(w.list&&!members.has(entry.id)){await L.addMember(w.list,entry.id);entry.list=w.list}
    r.result=create?tr("Dodano"):tr("Zaktualizowano");
   }catch(x){r.error=(entry.hash?(tr("Kontakt zapisany, błąd listy:")+" "):"")+x.message;r.result=tr("Błąd")}
   if(n%50===0)await logChangesBatch()
  }
  await logChanges();w.step=4;screenWizard()
 }catch(x){w.step=4;screenWizard();throw x}finally{busy=false}
}
async function logChangesBatch(){if(undoLog?.entries.length)await storage.set({importUndo:undoLog})}
async function undoImport(){
 if(!undoLog||busy||!confirm(tr("Cofnąć import „")+undoLog.file+tr("”? Nowe kontakty zostaną usunięte. Kontakty zmienione od czasu importu zostaną pominięte.")))return;
 busy=true;
 try{
  const previous=JSON.stringify(undoLog);
  await reload();const log=undoLog;
  if(JSON.stringify(log)!==previous)throw Error(tr("Historia zmieniła się. Sprawdź najnowszy import."));
  if(!log||!writable().some(b=>b.id===log.target))throw Error(tr("Brak dostępnej książki do cofnięcia."));
  let done=0;const keep=[];
  progress(tr("Cofanie zmian…"));
  for(const r of log.entries.slice().reverse()){
   try{
    const c=await C.get(r.id);
    if(c.parentId!==log.target||await fingerprint(c)!==r.hash)throw Error(tr("Zmieniono kontakt"));
    if(r.create){
     if(lists.some(l=>l.id!==r.list&&l.contacts.some(c=>c.id===r.id)))throw Error(tr("Kontakt dodano do innej listy"));
     await C.delete(r.id);
    }else{
     if(r.list&&lists.find(l=>l.id===r.list)?.contacts.some(x=>x.id===r.id))await L.removeMember(r.list,r.id);
     if(Object.keys(r.previous).length)await C.update(r.id,r.previous)
    }
    done++
   }catch{keep.unshift(r)}
  }
  log.entries=keep;await logChanges();wizard=null;filter=log.target;term="";marked.clear();await reload();draw();notice((tr("Cofnięto")+" ")+done+(" "+tr("zmian. Pominięto")+" ")+keep.length+".")
 }finally{busy=false}
}
window.onbeforeunload=e=>{if(busy){e.preventDefault();e.returnValue=""}};
async function wizardAction(a,v){
 const w=wizard;if(busy)return;
 if(a==="original")return api.classicBird.nativeImport();
 if(a==="file")return filePick(".csv,.tsv,.txt,.xlsx,.vcf,.vcard,.ldif,.ldi",loadFile);
 if(a==="newbook")return form(tr("Nowa książka"),("<input required id=newName placeholder=\""+tr("Nazwa")+"\">"),async()=>{const name=el("newName").value.trim();if(!name)throw Error(tr("Wpisz nazwę"));w.target=await AB.create({name});w.list="";await reload();screenWizard()});
 if(a==="cancel"){if(w.step===4)return startWizard();wizard=null;await reload();draw();return}
 if(a==="undo")return undoImport();
 if(a==="resetmap")w.mapping=w.headers.map(guess);
 if(a==="tab")w.tab=v;
 if(a==="duplicate")w.index=Number(v);
 if(a==="more")w.index=(w.index+1)%w.duplicates.length;
 if(a==="apply"){const mode=w.duplicates[w.index].mode;if(confirm(tr("Zastosować „")+el("decision").selectedOptions[0].textContent+tr("” do wszystkich duplikatów?")))w.duplicates.forEach(r=>r.mode=mode)}
 if(a==="report")return csv("Raport.csv",[[tr("Wiersz"),tr("Nazwa"),tr("Adres"),tr("Wynik"),tr("Uwagi")],...w.records.map(r=>[r.n,display(r.p),r.p.PrimaryEmail,r.result,r.error])]);
 if(a==="errors")return csv("Pominiete.csv",[w.headers,...w.records.filter(r=>r.error).map(r=>r.row)]);
 if(a==="back")w.step--;
 if(a==="forward"){
  if(w.step===0&&(!w.file||!w.target))throw Error(tr("Wybierz plik oraz lokalną książkę."));
  if(w.step===1)await mapping(w);
  if(w.step===2)await review(w);
  if(w.step===3)return commit(w);
  if(w.step===4){wizard=null;await reload();filter=w.target;term="";page=0;marked.clear();draw();return}
  w.step++
 }
 screenWizard()
}
