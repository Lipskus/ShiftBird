"use strict";
const t=k=>tr(k,strings[k]||k);
const navs=["Wygląd i zachowanie","Układ wiadomości","Lista wiadomości","Czytanie wiadomości","Pasek narzędzi","Szablony","Kolumny tabeli","Wizytówki","Konwersacje"];
const symbolsNav=["sun","grid","box","mail","bars","templates","grid","box","mail"];
const names={actionLayout:"Rozmieszczenie akcji",smartThreads:"Rozszerzone wątki w tabeli i wizytówkach",tabSwitcher:"Przełącznik kart na pasku narzędzi",datePlace:"Data w dolnym podglądzie i osobnym oknie",threadView:"Widok rozmowy",threadAvatar:"Awatary w rozmowie",expandUnread:"Rozwijaj wątki z nieprzeczytanymi wiadomościami",compact:"Kompaktowe odstępy",balanceColumns:"Automatyczne proporcje kolumn",hideSpaces:"Ukryj boczny pasek modułów w poczcie",darkText:"Ciemne tło zwykłego tekstu w ciemnym motywie",doubleClick:"Dwuklik otwiera osobne okno",rememberSizes:"Zapamiętuj rozmiary paneli",rememberLayout:"Zapamiętuj ostatni układ",compactHeader:"Kompaktowy nagłówek wiadomości",quick:"Szybka odpowiedź pod wiadomością",timeSent:"Wysłano",timeReceived:"Odebrano",timeDifference:"Różnica czasu",timeZone:"Strefa czasowa",avatars:"Awatary",excerpt:"Fragment treści",cardTags:"Etykiety",labels:"Pokaż nazwy przycisków, gdy jest miejsce",atCursor:"Wstaw w miejscu kursora",confirmTemplate:"Podgląd przed wstawieniem",lang:"Język dodatku",tabs:"Pasek kart",theme:"Motyw",headerButtons:"Przyciski nagłówka wiadomości",classic:"Lista wiadomości",group:"Bieżący folder",layout:"Układ wiadomości"};
const keys=[["theme","lang","tabs","tabSwitcher","hideSpaces","darkText"],["layout","rememberSizes","rememberLayout","doubleClick"],["classic","density","stripe","layout"],["headerStyle","recipientLimit","addressFormat","markOwn","expandCc","datePlace","multi","headerFace","recipients","headBar","headerButtons","compactHeader","quick","timeZone"],["actionLayout","buttons","labels","showMenu","showTools","showFolder","searchPlace","spacing"],["atCursor","confirmTemplate"],["balanceColumns"],["avatars","faceSize","faces","showMail","excerpt","cardTags"],["smartThreads","threadView","threadAvatar","group","expandUnread","history","lines","counts","sentItems","latest","quotes"]];
let customizedHeader=false;
function selectIntegration(mode){
 Object.assign(draft,integrationPreset(mode));
 if(mode==="hybrid"&&customizedHeader)draft.replaceHeader=false;
}
const integrationKeys=Object.keys(integrations.hybrid);
keys[0].push("integration",...integrationKeys);
Object.assign(names,{integration:"Integracja z Thunderbirdem",hideDuplicates:"Ukrywaj powielone przyciski",keepExtensions:"Zachowaj przyciski innych rozszerzeń",replaceMain:"Zastąp główny pasek narzędzi",replaceReader:"Zastąp pasek osobnego okna wiadomości",replaceCompose:"Użyj układu ShiftBird przy pisaniu",replaceHeader:"Użyj nagłówka ShiftBird"});
const modeNames={shiftbird:"ShiftBird",hybrid:"Hybrydowy",native:"Natywny",legacy:"ShiftBird 1.1"};
async function runDiagnostics(){
 const button=el("diagnose"),out=el("diagnosis");
 const labels={main:"Pasek narzędzi",preview:"Podgląd",reader:"Osobne okna",compose:"Nowa wiadomość",
   clip:"Ucięta zawartość",overlap:"Nakładanie przycisków",duplicate:"Powielony przycisk",missing:"Brak paska"};
 button.disabled=true;out.textContent="…";
 try{
  const result=JSON.parse(await api.classicBird.layout("diagnose"));
  out.replaceChildren();
  for(const area of new Set(result.map(row=>row[0]))){
   const issues=[...new Set(result.filter(row=>row[0]===area).flatMap(row=>row.slice(1)))];
   const row=document.createElement("div");
   row.className=issues.length?"problem":"";
   row.textContent=t(labels[area])+" · "+(issues.length?issues.map(key=>t(labels[key])).join(", "):t("Brak wykrytych problemów"));
   out.append(row);
  }
  if(!result.length)out.textContent=t("Brak widocznych pasków");
 }catch{out.textContent=t("Błąd");}
 finally{button.disabled=false;}
}
function integrationPanel(wizard=false){
 const cards=["shiftbird","hybrid","native"].map((key,i)=>{
  const desc=t(["Pełny układ ShiftBird","Własne przyciski i narzędzia ShiftBird","Paski i nagłówek Thunderbirda"][i]);
  return '<label class="tile2 modeCard"><span class="modeArt '+key+'" aria-hidden="true"><i></i><i></i><i></i></span><span class="row"><input type="radio" name="integration" value="'+key+'">'+t(modeNames[key])+'</span>'+(i===0?'<strong class="recommended">'+t("Zalecany")+'</strong>':"")+'<span class="dim">'+desc+'</span></label>';
 }).join("");
 const legacy=draft.integration==="legacy"?" · ShiftBird 1.1":"";
 return '<section class="integration">'+'<div class="smalltitle">'+t(names.integration)+legacy+'</div>'+'<div class="tiles">'+cards+'</div>'+
 (wizard?"":'<div class="integrationActions"><button type="button" id="integrationMore" aria-expanded="false" aria-controls="integrationFields"></button><button type="button" id="diagnose" aria-controls="diagnosis">'+ico("check",15)+t("Sprawdź interfejs")+'</button><button type="button" id="restoreNative">'+t("Przywróć paski i nagłówek Thunderbirda")+'</button></div><div id="integrationFields" hidden>'+panel(...integrationKeys)+'</div><div id="diagnosis" role="status" aria-live="polite"></div>')+'</section>';
}
const layouts={right:"Podgląd po prawej",bottom:"Podgląd na dole",window:"Osobne okna"};
const groups={keep:"Bez zmian",date:"Według daty",thread:"Konwersacje",flat:"Bez grupowania"};
const nav=el("menu"),box=el("controls"),example=el("example");
let welcome=location.hash==="#welcome",draft,base,section=location.hash==="#timeline"?3:0,step=-1,previous,profile="keep",activeLayout,dragKey,busy=false;
const ico=(k,n=17)=>'<svg aria-hidden="true" width="'+n+'" height="'+n+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="'+(k==="move"?4:1.7)+'" stroke-linecap="round" stroke-linejoin="round"><path d="'+symbols[k]+'"/></svg>';
const heading=k=>'<div class="smalltitle">'+t(k)+'</div>';
const panel=(...ks)=>'<div class="panel">'+ks.map(field).join("")+'</div>';
Object.assign(names,{density:"Gęstość",stripe:"Naprzemienne tło wierszy",faceSize:"Rozmiar awatara",showMail:"Adres e-mail",faces:"Zdjęcia kontaktów",lines:"Linie odpowiedzi",counts:"Liczba wiadomości",history:"Podgląd wątku",sentItems:"Uwzględniaj wysłane",latest:"Najnowsze na górze",quotes:"Ukryj cytowaną treść",headerFace:"Awatar",recipients:"Odbiorcy",multi:"Układ wielopoziomowy",headBar:"Pasek akcji",searchPlace:"Wyszukiwarka",showTools:"Pasek narzędzi",showMenu:"Menu",showFolder:"Pasek folderu",spacing:"Kompaktowe odstępy"});
const enums={actionLayout:{smart:"Inteligentny",classic:"Klasyczny",extended:"Rozbudowany"},datePlace:{inline:"Obok danych wiadomości",below:"Pod odbiorcami"},threadView:{cards:"Karty z osią czasu",side:"Szczegóły po prawej",native:"Thunderbird"},density:{compact:"Zwarta",standard:"Standardowa",loose:"Luźna"},layout:layouts,faceSize:{"28":"28 px","32":"32 px","36":"36 px"},searchPlace:{top:"Pasek tytułowy",bar:"Pasek narzędzi",auto:"Automatyczny"}};
Object.assign(names,{headerStyle:"Styl nagłówka",recipientLimit:"Widoczni odbiorcy (Do + DW)",addressFormat:"Format odbiorców",markOwn:"Wyróżnij mój adres",expandCc:"Rozwijaj DW niezależnie od limitu"});
Object.assign(enums,{
 headerStyle:{modern:"Nowoczesny",dense:"Kompaktowy"},
 addressFormat:{both:"Nazwa i adres",name:"Nazwa kontaktu",email:"Tylko adres e-mail"},
 recipientLimit:{first:"Pierwszy i licznik",...Object.fromEntries(Array.from({length:50},(_,i)=>["n"+(i+1),String(i+1)])),all:"Wszyscy"}
});
const jump=i=>'<button data-nav="'+i+'">'+ico(symbolsNav[i])+' '+t(navs[i])+'</button>';
function listSetup(){
 return '<div class="cbModes">'+["true","false"].map((v,i)=>'<button aria-pressed="'+(String(draft.classic)===v)+'" data-list="'+v+'">'+ico(i?"box":"grid",28)+'<b>'+t(i?"Wizytówki":"Tabela klasyczna")+'</b></button>').join("")+'</div>'+panel("density","layout",draft.classic?"stripe":"avatars")+'<div class="row">'+jump(draft.classic?6:7)+jump(8)+'</div>';
}
let cols=[],uri="",dirty=false,dragCol;
async function loadCols(){
 const raw=await api.classicBird.layout("columns");
 const root=el("colList");if(!root)return;
 if(!raw?.startsWith("{")){root.textContent=t("Brak wyników.");return;}
 const data=JSON.parse(raw);
 if(!dirty||uri!==data.uri){cols=data.cols;uri=data.uri;dirty=false;}
 el("folderName").textContent=t("Bieżący folder")+" · "+data.name;
 drawCols();
}
function drawCols(){
 const list=el("colList");list.replaceChildren();
 const move=(i,j)=>{if(j<0||j>=cols.length)return;cols.splice(j,0,cols.splice(i,1)[0]);dirty=true;drawCols();};
 for(const [i,c] of cols.entries()){
  const row=node("div",null,"colRow"),check=node("input"),title=node("label");
  row.draggable=true;check.type="checkbox";check.checked=c.visible;check.disabled=c.id==="subjectCol";
  check.onchange=e=>{e.stopPropagation();c.visible=check.checked;dirty=true;preview();};
  title.append(check," "+c.label);row.append(title);
  if(c.resize){
   const width=node("input");width.type="number";width.min=50;width.max=1500;width.placeholder="auto";width.title=c.label+" · "+t("Szerokość")+" (px)";width.setAttribute("aria-label",width.title);
   width.value=draft.widths[uri]?.[c.id]||"";
   width.onchange=e=>{
    e.stopPropagation();
    const widths=draft.widths[uri]??={};
    if(width.value){width.value=Math.max(50,Math.min(1500,Math.round(+width.value)));widths[c.id]=+width.value;draft.balanceColumns=false;el("balanceColumns").checked=false;}
    else delete widths[c.id];preview();
   };row.append(width);
  }
  for(const delta of [-1,1]){
   const b=node("button",delta<0?"↑":"↓");b.disabled=!cols[i+delta];
   b.title=c.label+" · "+t(delta<0?"Przenieś w górę":"Przenieś w dół");
   b.setAttribute("aria-label",b.title);
   b.onclick=()=>{
    move(i,i+delta);
    const buttons=list.children[i+delta].querySelectorAll("button");
    const same=buttons[delta<0?0:1];
    (same.disabled?buttons[delta<0?1:0]:same).focus();
   };
   row.append(b);
  }
  row.ondragstart=e=>{dragCol=i;e.dataTransfer.setData("text/plain",String(i));};
  row.ondragover=e=>e.preventDefault();
  row.ondrop=e=>{e.preventDefault();if(Number.isInteger(dragCol))move(dragCol,i);dragCol=null;};
  row.ondragend=()=>{dragCol=null;};list.append(row);
 }
 preview();
}
function colPreview(){
 const table=node("table"),head=table.insertRow(),visible=cols.filter(c=>c.visible);
 for(const c of visible){
  const cell=head.insertCell();cell.textContent=({threadCol:"↳",flaggedCol:"☆",attachmentCol:"📎",junkStatusCol:"⚠",unreadButtonColHeader:"●"})[c.id]||c.label;
  const px=draft.widths[uri]?.[c.id];if(px&&!draft.balanceColumns)cell.style.minWidth=px+"px";
 }
 for(const [i,s] of ["Marta Nowak","Adam Zając","Jan Kowal","Anna Maj","Tomasz Mazur"].entries()){
  const row=table.insertRow();
  for(const c of visible)row.insertCell().textContent=({threadCol:"›",flaggedCol:i===1?"★":"☆",attachmentCol:i===0?"📎":"",senderCol:s,correspondentCol:s,dateCol:"10:0"+i,subjectCol:["Marina",lang==="pl"?"Projekt":"Project","Re: Plan","PDF","Port"][i],classicbirdnote:i===1?"B12":""})[c.id]||"";
 }
 return '<div class="colDemo">'+table.outerHTML+'</div>';
}
function field(k){
 const old=el("selects").content.querySelector("#"+k);
 const choices=k==="group"?groups:k==="classic"?{true:"Lista w formie tabeli",false:"Wizytówki"}:enums[k];
 const control=old?old.outerHTML:choices?'<select id="'+k+'">'+Object.entries(choices).map(([v,n])=>'<option value="'+v+'">'+t(n)+'</option>').join("")+'</select>':'<input id="'+k+'" type="checkbox">';
 return '<label class="setting"><span>'+t(names[k])+'</span>'+control+'</label>';
}
function tiles(k){
 const all=k==="theme"?{dark:"Ciemny",light:"Jasny",system:"Systemowy"}:layouts;
 return heading(names[k])+'<div class="tiles">'+Object.entries(all).map(([v,label],i)=>'<label class="tile2"><div class="diagram layout'+(k==="theme"?[0,3,4][i]:i)+'"><div class="left1"></div><div class="lines1"></div><div class="reading"></div></div><div class="row"><input type="radio" name="'+k+'" value="'+v+'">'+t(label)+'</div></label>').join("")+'</div>';
}
const templatePanel=()=>'<button class="primary large" id="add">'+ico("templates")+t("Zarządzaj szablonami tekstowymi i HTML")+'</button><br>'+panel("atCursor","confirmTemplate");
function screen(){
 if(step===0)return ["cards","table","keep"].map((v,i)=>'<label class="choice">'+ico(["box","grid","monitor"][i],24)+'<div><b>'+t(["Wizytówki","Lista w formie tabeli","Zachowaj układ Thunderbirda"][i])+'</b><span class="dim">'+t(["Podgląd po prawej","Podgląd na dole","Bez zmian"][i])+'</span></div><input class="end" type="radio" name="profile" value="'+v+'"></label>').join("")+integrationPanel(true)+panel("lang");
 if(step===1)return tiles("theme")+(profile==="keep"?panel("tabs"):tiles("layout")+panel(...(draft.classic?["compact","balanceColumns"]:["compact","avatars","excerpt"])));
 if(step===2)return heading("Ustawienia")+'<div class="panel">'+[["bars",names.integration,modeNames[draft.integration]],["box","Lista wiadomości",profile==="keep"?"Bez zmian":draft.classic?"Lista w formie tabeli":"Wizytówki"],["grid","Układ wiadomości",profile==="keep"?"Bez zmian":layouts[draft.layout]],["sun","Motyw",{light:"Jasny",dark:"Ciemny",system:"Systemowy"}[draft.theme]],["mail","Język dodatku",draft.lang==="auto"?"Automatyczny":draft.lang.toUpperCase()]].map(([k,a,v])=>'<div class="sum">'+ico(k)+t(a)+'<b>'+t(v)+'</b></div>').join("")+'</div>';
 return [
 ()=>integrationPanel()+tiles("theme")+heading("Ustawienia")+panel("lang","tabs","tabSwitcher","hideSpaces")+panel("darkText"),
 ()=>tiles("layout")+panel("rememberLayout","rememberSizes","doubleClick")+'<div class="subtle">F8　·　'+t("Podgląd")+'　　 Enter　·　'+t("Osobne okna")+'</div>',
 listSetup,
 ()=>panel("headerStyle","datePlace","multi","headerFace","headBar")+panel("recipients","recipientLimit","addressFormat","markOwn","expandCc")+panel("headerButtons","compactHeader","quick")+heading("Oś czasu wiadomości")+'<div id="timeline">'+panel("timeZone")+'</div>',
 ()=>panel("actionLayout","showMenu","showTools","showFolder","searchPlace","spacing")+'<div class="chiprow" id="buttons"></div>'+panel("labels"),
 templatePanel,
 ()=>panel("balanceColumns")+'<p id="folderName"></p>'+heading("Szerokość")+'<div class="panel" id="colList"></div>',
 ()=>panel(...keys[7]),
 ()=>panel(...keys[8])][section]();
}
function reorder(k,index){
 const order=draft.order;
 order.splice(order.indexOf(k),1);order.splice(index,0,k);
 draft.buttons=order.filter(x=>draft.buttons.includes(x));tools();preview();
 el("buttons").querySelector('[data-id="'+k+'"] button').focus();
}
function tools(){
 const list=el("buttons");list.replaceChildren();
 for(const k of draft.order){
  const item=node("div",null,"item");item.dataset.id=k;item.draggable=true;
  const handle=node("button");renderUI(handle,ico("move",14));
  handle.title=tr(...actions[k])+" · ↑ "+t("Przenieś w górę")+" / ↓ "+t("Przenieś w dół");
  handle.setAttribute("aria-label",handle.title);
  handle.onkeydown=e=>{
   if(!["ArrowUp","ArrowDown"].includes(e.key))return;e.preventDefault();
   reorder(k,Math.max(0,draft.order.indexOf(k)+(e.key==="ArrowUp"?-1:1)));
  };
  item.ondragstart=e=>{dragKey=k;e.dataTransfer.setData("text/plain",k);};
  item.ondragend=()=>dragKey=null;
  item.ondragover=e=>{if(dragKey)e.preventDefault();};
  item.ondrop=e=>{e.preventDefault();if(dragKey)reorder(dragKey,draft.order.indexOf(k));dragKey=null;};
  const label=node("label"),b=node("input");b.type="checkbox";b.value=k;b.checked=draft.buttons.includes(k);
  renderUI(label,ico(k,15));label.append(tr(...actions[k]),b);item.append(handle,label);list.append(item);
 }
}
let aiVisible=false,aiLoaded=false;
function focusAssistant(){
 el("lookup").value="";aiVisible=true;render();
 el("sbAssistant").focus({preventScroll:true});
}
function filter(){
 const q=el("lookup").value.toLocaleLowerCase().trim();
 let first=-1;
 [...nav.children].forEach(btn=>{
  if(btn.id==="sbAssistant"){btn.hidden=![btn.textContent,...Array.from(el("aiPanel").querySelectorAll("[data-t]"),x=>x.textContent)].join(" ").toLowerCase().includes(q);return;}
  const i=Number(btn.dataset.section);
  const words=[navs[i],...(i===0?["Sprawdź interfejs",...Object.values(modeNames)]:[]),...keys[i].map(k=>names[k]),...(i===4?Object.values(actions).map(a=>tr(...a)):[]),...(i===2?["Wizytówki","Lista w formie tabeli",...Object.values(groups)]:[]),...(i===3?["Oś czasu wiadomości"]:[])];
  btn.hidden=!words.filter(Boolean).map(t).join(" ").toLocaleLowerCase().includes(q);
  if(!btn.hidden&&first<0)first=i;
 });
 const foundAI=!el("sbAssistant").hidden;
 if(first<0&&foundAI&&!aiVisible&&step<0){aiVisible=true;render();}
 else if(first>=0&&(aiVisible?!foundAI:el("nav"+section).hidden)){aiVisible=false;section=first;render();}
 el("status").textContent=first<0&&!foundAI?t("Brak wyników."):"";
}
let folderContext;
async function refreshFolder(){
 const context=await api.classicBird.layout("folder");
 if(folderContext!==undefined&&context!==folderContext)draft.group="keep";
 folderContext=context;
 const group=el("group");
 if(group){
  group.disabled=!context;
  group.value=draft.group;
  group.previousElementSibling.textContent=t("Bieżący folder")+(context?.startsWith("[")?" · "+JSON.parse(context)[1]:"");
 }
}
document.addEventListener("visibilitychange",()=>{
 if(!document.hidden&&draft&&step<0){
  refreshFolder().catch(()=>{});
  if(el("colList")&&!dirty)loadCols().catch(()=>{});
 }
});
function render(){
 const wiz=step>=0;
 const showAI=aiVisible&&!wiz;
 el("aiPanel").hidden=el("aiActions").hidden=!showAI;
 document.querySelector(".columns").hidden=el("standardActions").hidden=showAI;
 document.body.classList.toggle("wizard",wiz);
 lang=resolveLang(draft);
 const steps=["Wybierz widok poczty","Wygląd i zachowanie","Podsumowanie"];
 renderUI(el("steps"),wiz?'<div class="progress">'+steps.map((s,i)=>'<div class="step '+(step===i?"current":step>i?"done":"")+'"><span class="num">'+(step>i?ico("check",15):i+1)+'</span>'+t(s)+'</div>').join('<div class="bridge"></div>')+'</div>':"");
 el("caption").textContent=t(wiz?"Pierwsze uruchomienie":"Ustawienia");
 document.title=el("caption").textContent+" · ShiftBird";
 el("heading").textContent=showAI?"ShiftBird AI":t(wiz?steps[step]:navs[section]);
 el("lookup").placeholder=t("Szukaj");el("lookup").setAttribute("aria-label",t("Szukaj"));
 nav.replaceChildren();
 for(const i of [0,1,2,6,7,8,3,4,5]){
  const s=navs[i];
  const b=node("button",null,"navlink"+(!showAI&&section===i?" chosen":""));
  renderUI(b,ico(symbolsNav[i])+t(s));b.id="nav"+i;
  b.dataset.section=i;
  if(!showAI&&section===i)b.setAttribute("aria-current","page");
  b.onclick=()=>{aiVisible=false;section=i;render();el("nav"+i).focus({preventScroll:true});};
  nav.append(b);
 }
 const ai=node("button",null,"navlink");ai.id="sbAssistant";
 renderUI(ai,ico("magic")+"ShiftBird AI");ai.onclick=focusAssistant;nav.append(ai);
 if(showAI){
  ai.classList.add("chosen");ai.setAttribute("aria-current","page");
  if(!aiLoaded){aiLoaded=true;initAssistant();}
 }
 renderUI(el("wizard"),ico("magic")+t("Uruchom kreator"));
 const advanced=el("integrationFields")?.hidden===false;
 renderUI(box,screen());applyTheme(draft);
 if(el("diagnose")){el("diagnose").onclick=runDiagnostics;el("diagnose").title=t("Test na chwilę otworzy kartę poczty.");}
 if(el("integrationMore")){
  const show=on=>{
   el("integrationFields").hidden=!on;
   el("integrationMore").setAttribute("aria-expanded",String(on));
   el("integrationMore").textContent=t("Opcje integracji")+(on?" ▴":" ▾");
  };
  show(advanced);
  el("integrationMore").onclick=()=>show(el("integrationFields").hidden);
  el("restoreNative").onclick=()=>{selectIntegration("native");render();el("save").focus();};
  for(const key of integrationKeys)el(key).disabled=draft.integration==="native";
 }
 if(el("colList"))loadCols().catch(()=>{});
 for(const b of box.querySelectorAll("[data-list]"))b.onclick=()=>{
  draft.classic=b.dataset.list==="true";
  if(!draft.classic&&draft.density==="compact"){draft.density="standard";draft.compact=false;}
  render();
 };
 for(const b of box.querySelectorAll("[data-nav]"))b.onclick=()=>{el("lookup").value="";section=+b.dataset.nav;render();};
 if(el("group"))refreshFolder().catch(()=>{});
 box.querySelectorAll("select,input").forEach(e=>{
  if(e.type==="radio")e.checked=e.value===(e.name==="profile"?profile:draft[e.name]);
  else if(e.type==="checkbox")e.checked=!!draft[e.id];
  else {e.className="pick";e.value=String(draft[e.id]);}
 });
 if(el("buttons"))tools();
 if(el("add"))el("add").onclick=()=>api.runtime.sendMessage({type:"templates"});
 el("reset").textContent=t(wiz?"Pomiń":"Przywróć domyślne w tej sekcji");
 el("cancel").textContent=t(wiz?"Wstecz":"Anuluj");el("cancel").hidden=step===0;
 el("save").textContent=t(!wiz?"Zapisz ustawienia":step===2?(welcome?"Zapisz i zamknij":"Zapisz ustawienia"):"Dalej");
 el("save").style.marginLeft=step===0?"auto":"";
 document.querySelector(".scroll").scrollTop=0;el("status").textContent="";
 preview();if(!wiz)filter();
}
const light=matchMedia("(prefers-color-scheme:light)");
function preview(){
 document.documentElement.classList.toggle("light",draft.theme==="light"||draft.theme==="system"&&light.matches);
 if(el("doubleClick"))el("doubleClick").disabled=draft.layout==="window";
 const n=step===2?3:step>=0?2:section;
 if(el("excerpt"))el("excerpt").disabled=draft.compact;
 const plan=messageActions({...draft,headBar:draft.headBar&&draft.replaceHeader});
 const extra={note:["Notatka","Note"],dots:["Więcej","More"],advanced:["Widok","View"]};
 const button=(k,label)=>'<button data-preview-action="'+k+'" tabindex="-1">'+ico(k,15)+(label?'<span>'+tr(...(actions[k]||extra[k]))+'</span>':"")+'</button>';
 const main=draft.layout==="window"?draft.buttons:plan.main;
 const tools=draft.integration==="native"?'<div class="title">Thunderbird</div>':'<div class="pvbar">'+main.map((k,i)=>button(k,draft.labels&&i<2)).join("")+'</div>';
 const list=["Tomasz Mazur","Marta Nowak","Paweł Wiśniewski","Karolina Wójcik","Anna Lis"].map((s,i)=>{
  const pl=lang==="pl",subject=(pl?["Aktualizacja harmonogramu","Plan rejsu i rezerwacja miejsc","Spotkanie w biurze portu","Faktura za postój","Zapytanie o wolne miejsce"]:["Schedule update","Marina reservation","Meeting at the harbour","Invoice","Availability"])[i];
  const stamp='<time>'+["10:24","10:18","09:52","09:14","08:03"][i]+'</time>';
  if(n!==7&&draft.classic)return '<div class="tableline '+(i===1?"active":"")+'"><span class="cut">'+s+'</span><span class="cut">'+subject+'</span>'+stamp+'</div>';
  return '<div class="msg '+(i===1?"active":i===0?"unread":"")+(draft.compact?" dense":"")+'">'+(draft.avatars?'<div class="face" style="width:'+draft.faceSize+'px;height:'+draft.faceSize+'px">'+s.split(" ").map(w=>w[0]).join("")+'</div>':"")+'<div class="copy"><div class="sender">'+s+stamp+'</div><div class="subjectline"><span class="cut">'+subject+'</span>'+(i===1?ico("clip",14):"")+(draft.cardTags&&i===0?'<span class="count">Port</span>':"")+'</div>'+(!draft.compact&&draft.excerpt?'<div class="excerpt"><span class="cut">'+(pl?["Dodałem dyżury na przyszły weekend.","W załączniku przesyłam plan rejsu.","Potwierdzam spotkanie o 12.00.","Przesyłam fakturę za listopad.","Czy są jeszcze wolne miejsca?"][i]:"Marina · Szczecin")+'</span></div>':"")+'</div></div>';
 });
 if(draft.group==="date")list.unshift('<div class="group">'+ico("down",13)+'14.12.2026</div>');
 if(draft.group==="thread")list.splice(2,0,'<div class="group">↳　Marta Nowak　·　3</div>');
 const sample=lang==="pl"?"Dzień dobry, w załączniku przesyłam zaktualizowany plan rejsu. Czy możemy zarezerwować dwa miejsca przy pomoście B?":"Hello, I’ve attached our updated sailing plan. Could we book two berths at pier B?";
 const datePreview='<span style="white-space:nowrap">'+new Intl.DateTimeFormat(lang,{day:"2-digit",month:"2-digit",year:"numeric"}).format(new Date(2026,11,14))+" "+new Intl.DateTimeFormat(lang,{hour:"2-digit",minute:"2-digit",hourCycle:"h23",timeZoneName:draft.timeZone?"short":undefined}).format(new Date(2026,11,14,14,18))+'</span>';
 const reading='<header><b>'+(lang==="pl"?"Plan rejsu i rezerwacja miejsc":"Marina reservation")+'</b><p>Marta Nowak'+(draft.compactHeader?"":'<br><small class="dim">marta.nowak@example.org</small>')+'</p><div class="tools2">'+plan.header.map((k,i)=>button(k,draft.headerStyle==="dense"?false:draft.headerButtons==="full"||draft.headerButtons==="auto"&&i<2)).join("")+'</div><div class="timeline" style="display:flex;flex-wrap:wrap;gap:5px;align-items:center;justify-content:end">'+datePreview+'</div></header><div class="letterbody"><p>'+sample+'</p></div>'+(draft.quick?'<div class="quick">'+ico("reply")+t("Szybka odpowiedź pod wiadomością")+'</div>':"");
 const pane='<div class="diagram layout'+["right","bottom","window"].indexOf(draft.layout)+'" style="height:195px"><div class="left1"></div><div class="lines1"></div><div class="reading"></div></div>';
 let html=n===1?pane:n===3?reading:n===5?'<div class="summary"><b>'+t("Szablony")+'</b><p>'+sample+'</p>Marta Nowak</div>':(n===4||n===0?tools:"")+'<div class="title"><b>'+t("Wiadomości")+'</b></div>'+list.slice(0,step>=0?4:5).join("");
 if(n===6)html=colPreview();
 if(n===8){
  const messages=["Marta Nowak","Adam Nowak","Marta Nowak"].map((x,i)=>'<div class="sum '+(i===2?"active":"")+'">'+x+'<time>10:0'+i+'</time></div>');
  if(draft.threadAvatar&&draft.threadView!=="native")messages.forEach((v,i)=>messages[i]=v.replace('class="sum '+(i===2?"active":"")+'">','$&<span class="count">'+(i===1?"AN":"MN")+'</span> '));
  if(draft.latest)messages.reverse();
  html='<div class="title">Marina '+(draft.counts?"· 3":"")+'</div><div style="margin:12px;border-left:'+(draft.lines?2:0)+'px solid #53aff8">'+messages.join("")+'</div>'+(draft.history?'<div class="letterbody">'+sample+'</div>':"");
 }
 if(n===8&&draft.threadView==="side")html='<div style="display:grid;grid-template-columns:2fr 1fr"><div>'+html+'</div><div class="letterbody">'+t("Szczegóły po prawej")+'<p>'+t("Wysłano")+' 10:17:42</p><p>'+t("Odebrano")+' 10:18:05</p></div></div>';
 if(n===8&&draft.threadView==="native")html='<div class="title">Thunderbird</div><div class="letterbody">Marta Nowak · 10:02<p>'+sample+'</p></div>';
 if(n===4)html=(draft.searchPlace==="top"?'<div class="title">ShiftBird　　⌕ '+t("Szukaj")+'</div>':"")+(draft.showMenu?'<div class="title">'+t("Menu")+'　　·　　'+t("Ustawienia")+'</div>':"")+(draft.showTools?tools:"")+(draft.showFolder?'<div class="title">'+t("Wiadomości")+'　118　　　 '+t("Konwersacje")+'</div>':"");
 if(n===4&&draft.headBar&&draft.layout!=="window")html+=reading;
 if(!draft.headBar)html=html.replace(/<div class="tools2">.*?<\/div>/,"");
 if(n===2&&draft.classic&&draft.layout!=="window")html+=reading;
 if(n===3){
  if(draft.headerFace)html=html.replace("<p>Marta",'<p><span class="count">MN</span> Marta');
  if(draft.recipients&&!draft.compactHeader){
   const cap=draft.recipientLimit==="all"?9:Number(draft.recipientLimit?.slice(1))||1;
   const sample=["Biuro Mariny","Adam Lis","Jan Maj","Anna Nowak","Julia Mazur","Marek Lis","Ewa Kot","Jan Nowak","Anna Maj"];
   const group=(label,start,end)=>{
    const n=Math.min(end,Math.max(start,start&&draft.expandCc?end:cap));
    const list=sample.slice(start,n).map((name,i)=>{
     const email="mail"+(start+i+1)+"@example.org";
     const value=draft.addressFormat==="name"?name:draft.addressFormat==="email"?email:name+' <span class="dim">'+email+'</span>';
     return draft.markOwn&&!start&&!i?"<b>"+value+"</b>":value;
    });
    return '<br><small>'+label+' '+list.join(", ")+(n<end?' <span class="count">'+(list.length?"+":"")+(end-n)+' ⌄</span>':"")+'</small>';
   };
   html=html.replace("</p>",group(cbLanguages[lang]?.messageTo||"Do",0,4)+group(tr("DW","Cc"),4,9)+"</p>");
  }
  if(!draft.multi)html=html.replace("<header>",'<header style="display:flex;flex-wrap:wrap;gap:8px;align-items:center">');
 }
 if(n===4&&draft.integration==="native"||n===3&&!draft.replaceHeader)html='<div class="title">Thunderbird</div><div class="letterbody">'+t("Paski i nagłówek Thunderbirda")+'</div>';
 renderUI(example,heading("Podgląd")+'<div class="preview" inert>'+html+'</div>'+(n===2&&draft.excerpt&&!draft.classic?'<div class="subtle">'+t("Fragment treści")+" · "+t("Tylko lokalne dane")+'</div>':""));
 const demo=example.querySelector(".preview");
 if(n===3){
  const cell=demo.querySelector(".timeline"),sender=demo.querySelector("header p");
  if(cell&&sender){
   if(draft.datePlace==="inline"){
    const details=document.createElement("span");
    details.append(...sender.childNodes);
    sender.replaceChildren(details,cell);
    sender.style.cssText="display:flex;align-items:center;gap:6px;justify-content:space-between;flex-wrap:wrap";
   }else sender.after(cell);
  }
  if(cell)cell.style.marginInlineStart="auto";
  if(draft.headerStyle==="dense"&&sender)sender.style.marginBlock="2px";
  if(!draft.headBar)demo.querySelector(".tools2")?.remove();
 }
 demo.classList.toggle("zebra",draft.stripe);demo.classList.add(draft.density);
 if(n===7&&draft.showMail)for(const e of demo.querySelectorAll(".sender"))e.append(" <mail@example.org>");
}
light.onchange=()=>{if(draft)preview();};
box.onchange=e=>{
 const x=e.target,k=x.name||x.id;el("status").textContent="";
 if(k==="integration"){
  selectIntegration(x.value);
  render();box.querySelector('input[name=integration]:checked').focus();return;
 }
 if(integrationKeys.includes(k)&&draft.integration==="legacy"){
  draft.integration="hybrid";
  if(k!=="keepExtensions")draft.keepExtensions=true;
 }
 if(k==="profile"){
  profile=x.value;
  draft.classic=profile==="keep"?previous.classic:profile==="table";
  draft.layout=profile==="keep"?previous.layout:profile==="table"?"bottom":"right";
  draft.compact=profile==="keep"?previous.compact:profile==="table";
 }else if(!k)draft.buttons=[...el("buttons").querySelectorAll(":checked")].map(b=>b.value);
 else draft[k]=x.type==="checkbox"?x.checked:k==="classic"?x.value==="true":x.value;
 if(k==="density")draft.compact=draft.density==="compact";
 if(k==="compact"||k==="profile")draft.density=draft.compact?"compact":"standard";
 if(k==="lang"||integrationKeys.includes(k)&&!box.querySelector("input[name=integration]:checked"))render();else preview();
};
function start(auto=false){
 previous=structuredClone(draft);step=0;profile=auto?"table":draft.classic?"table":"cards";if(auto)Object.assign(draft,{classic:true,layout:"bottom",compact:true,density:"compact"});
 render();
}
el("lookup").oninput=filter;
el("wizard").onclick=()=>{el("lookup").value="";start();};
el("cancel").onclick=()=>{
 if(step>0)step--;
 else {draft=structuredClone(base);dirty=false;}
 render();
};
el("reset").onclick=async()=>{
 if(step>=0){
  draft=previous;step=-1;
  if(welcome){await closeWelcome();return;}
 }else{
  for(const k of keys[section])draft[k]=structuredClone(k==="layout"?"bottom":k==="group"?"keep":defaults[k]);
  if(section===0)selectIntegration("shiftbird");
  if(section===6){dirty=false;delete draft.widths[uri];}
  if(section===2)draft.compact=true;
  if(section===4)draft.order=Object.keys(actions);
 }
 render();
};
el("save").onclick=async()=>{
 if(busy)return;
 if(step>=0&&step<2){step++;render();return;}
 busy=true;el("save").disabled=true;
 try{
  const fresh=await prefs(),options={...fresh};
  for(const k of [...Object.keys(defaults),"order"]){
   if(k!=="snippets"&&JSON.stringify(draft[k])!==JSON.stringify(base[k]))options[k]=draft[k];
  }
  if((step===2&&profile!=="keep")||draft.classic!==base.classic){options.nativeList=false;options.classic=draft.classic;}
  if((step===2&&profile!=="keep")||draft.density!==base.density||draft.compact!==base.compact){options.nativeDensity=false;options.compact=draft.compact;}
  options.templateButtonVersion=1;options.headerChoiceVersion=3;
  const change=draft.layout!==activeLayout||(step===2&&profile!=="keep");
  if(change){
   const result=await api.classicBird.layout(draft.layout);
   if(result!==draft.layout)throw Error(t("Nie udało się zmienić układu."));
   activeLayout=result;options.nativeLayout=false;
  }
  if(draft.group!=="keep"&&step<0){
   if(folderContext!==await api.classicBird.layout("folder")){
    await refreshFolder();
    throw Error(t("Bieżący folder")+" · "+t("Bez zmian"));
   }
   const result=await api.classicBird.layout(draft.group);
   if(result!=="ok")throw Error(t("Bieżący folder")+" · "+t("Brak wyników."));
  }
  if(dirty&&step<0){
   const result=await api.classicBird.layout("saveColumns",JSON.stringify({uri,cols}));
   if(result!=="ok")throw Error(t("Kolumny tabeli")+" · "+t("Bez zmian"));
   dirty=false;
  }
  const save={options,manualColumns:!options.balanceColumns};
  if(!options.rememberLayout)save.layoutChoice=null;
  else if(change||!base.rememberLayout)save.layoutChoice={mode:activeLayout,lastSide:activeLayout==="window"?base.layout:activeLayout};
  await safeLocal.set(save);
  draft.group="keep";base=structuredClone(draft);
  if(step===2&&welcome){await closeWelcome();return;}
  if(step===2)step=-1;
  render();el("status").textContent=t("Zapisano");
 }catch(e){el("status").textContent=e.message;}
 finally{busy=false;el("save").disabled=false;}
};
function focusTimeline(){
 if(!draft||step>=0)return;
 aiVisible=false;el("lookup").value="";section=3;render();el("timeZone").focus();
}
api.runtime.onMessage.addListener(msg=>{
 if(msg.type!=="optionsRoute"||!draft||busy)return;
 if(msg.route==="welcome"){
  if(step<0)start();
  return;
 }
 if(step>=0){draft=previous;step=-1;welcome=false;render();}
 if(msg.route==="ai")focusAssistant();
 if(msg.route==="timeline")focusTimeline();
});
const port=api.runtime.connect({name:"layout-view"});
port.onMessage.addListener(({mode})=>{
 if(!draft||busy)return;
 if(draft.layout===activeLayout)draft.layout=mode;
 activeLayout=base.layout=mode;
 if(step<0&&section===1)render();
});
async function initializeOptions(){
 const o=await prefs();
 customizedHeader=await hasCustomHeader();
 activeLayout=await api.classicBird.layout("current");
 if(o.nativeList)o.classic=(await api.classicBird.layout("view"))==="table";
 if(o.nativeDensity)o.compact=(await api.classicBird.layout("density"))==="compact";
 if(o.nativeDensity)o.density=o.compact?"compact":"standard";
 const order=[...new Set([...(o.order||o.buttons),...Object.keys(actions)])].filter(k=>Object.hasOwn(actions,k));
 draft={...o,order,layout:activeLayout,group:"keep"};base=structuredClone(draft);
 if(welcome)start(true);
 else if(location.hash==="#ai")focusAssistant();
 else if(location.hash==="#timeline")focusTimeline();
 else render();
}
async function closeWelcome(){
 const tab=await api.tabs.getCurrent();
 if(tab)await api.tabs.remove(tab.id);
}
initializeOptions().then(()=>api.runtime.sendMessage({type:"settingsReady"})).catch(e=>el("status").textContent=e.message);
el("coffee").addEventListener("click",async event=>{
 event.preventDefault();
 const url=event.currentTarget.href;
 const fallback=el("coffeeFallback");
 fallback.hidden=true;
 try{await api.windows.openDefaultBrowser(url);}
 catch{
  fallback.textContent=tr("Skopiuj adres do przeglądarki", "Copy this address into your browser")+" — "+url;
  fallback.hidden=false;
 }
});
window.addEventListener("hashchange",()=>{
 if(!draft||busy)return;
 if(location.hash==="#ai"||location.hash==="#timeline"){
  if(step>=0){draft=previous;step=-1;welcome=false;}
  if(location.hash==="#ai")focusAssistant();else focusTimeline();
 }
});
