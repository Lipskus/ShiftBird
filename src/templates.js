"use strict";
let library,accounts,used={},cur,mode,dirty=false,filter="all",term="",range;
const blank=()=>({id:crypto.randomUUID(),title:"",format:"html",body:"",html:"",subject:"",category:filter.startsWith("cat:")?filter.slice(4):"",account:filter.startsWith("acc:")?filter.slice(4):"",pinned:false,whole:false});
const sorted=()=>library.items.filter(s=>filter==="all"||filter==="pin"&&s.pinned||filter==="recent"&&used["used:"+s.id]||filter==="cat:"+s.category||filter==="acc:"+s.account).sort((a,b)=>filter==="recent"?(used["used:"+b.id]||0)-(used["used:"+a.id]||0):Number(b.pinned)-Number(a.pinned)||a.title.localeCompare(b.title));
const saveLib=async next=>{await api.storage.local.set({library:next});library=next};
function canLeave(){return !dirty||confirm(tr("Porzucić niezapisane zmiany?"))}
function openItem(s){cur=s?{...s}:blank();dirty=false;mode="edit";draw()}
function draw(){
 const cats=[...new Set([...library.categories,...library.items.map(s=>s.category)])].filter(Boolean);
 const nav=(v,k,t,num,c)=>side(k,t,num,"filter",v,filter===v,c);
 renderUI(app,'<div class=bar>'+B("new",tr("Nowy szablon"),"new","primary")+B("category",tr("Nowa kategoria"),"folder","","","gold")+S+B("copy",tr("Duplikuj"),"copy")+B("delete",tr("Usuń"),"del","","","red")+S+B("import",tr("Importuj"),"down","","","green")+B("export",tr("Eksportuj"),"up")+G+B("write",tr("Utwórz wiadomość"),"mail","border")+("</div><div class=workspace><div class=side><div class=head>"+tr("Biblioteka")+"</div>")+nav("all","grid",tr("Wszystkie szablony"),library.items.length)+nav("pin","star",tr("Przypięte"),library.items.filter(x=>x.pinned).length,"gold")+nav("recent","time",tr("Ostatnio używane"),"")+lab(tr("Kategorie"))+[...cats,""].map(c=>nav("cat:"+c,"folder",c||tr("Bez kategorii"),library.items.filter(x=>x.category===c).length,"gold")).join("")+lab(tr("Konta"))+accounts.map(([v,t])=>nav("acc:"+v,"mail",t,library.items.filter(x=>x.account===v).length)).join("")+("</div><div class=middle><div class=head>"+tr("Szablony"))+G+'<small id=num></small></div>'+search("term",tr("Szukaj w nazwie i treści…"))+("<div id=items class=scroll></div></div><div class=\"grow col\"><div class=meta>"+tr("Nazwa")+"<label class=field><input id=name maxlength=120 placeholder=\""+tr("Nazwa szablonu")+"\" value=\"")+E(cur.title)+'">'+B("pin",cur.pinned?"★":"☆","","gold")+("</label>"+tr("Format"))+pick("format",[["html","HTML"],["text",tr("Zwykły tekst")]],cur.format)+(tr("Temat")+"<input id=sub maxlength=500 value=\"")+E(cur.subject)+("\" placeholder=\""+tr("Opcjonalny temat wiadomości")+"\">"+tr("Konto"))+pick("account",accounts,cur.account)+tr("Kategoria")+pick("cat",[["",tr("Bez kategorii")],...cats],cur.category)+tr("Wstaw")+pick("whole",[["0",tr("Tylko treść")],["1",tr("Treść i pusty temat")]],cur.whole?"1":"0")+'</div><div id=modes class=tabs></div><div id=tools class=toolbar></div><div id=rich class="mail grow"></div><textarea id=source class=grow></textarea><div class=foot><small id=state></small>'+G+B("cancel",tr("Anuluj"),"","border")+B("save",tr("Zapisz szablon"),"save","primary")+'</div></div></div>'+foot((tr("Szablony　│")+"　")+library.items.length+(" "+tr("zapisanych"))));
 const pin=app.querySelector('[data-act=pin]');
 pin.setAttribute("aria-label",tr("Przypnij szablon"));
 pin.setAttribute("aria-pressed",String(!!cur.pinned));
 for(const [id,key] of Object.entries({name:"Nazwa szablonu",format:"Format",sub:"Temat",account:"Konto",cat:"Kategoria",whole:"Wstaw"})){
  el(id).setAttribute("aria-label",tr(key));
 }
 el('term').value=term;el('term').oninput=e=>{term=e.target.value;list()};
 el('format').onchange=e=>{sync();const f=e.target.value;if(f==="text"&&cur.html&&!confirm(tr("Przejść na tekst i usunąć formatowanie?"))){e.target.value="html";return}cur.format=f;cur.html=f==="html"?E(cur.body).replaceAll("\n","<br>"):"";mode="edit";mark();editor()};
 for(const id of ["name","sub","whole","cat","account","source","rich"])el(id).oninput=mark;
 el("rich").onpaste=e=>{e.preventDefault();const html=e.clipboardData.getData("text/html");document.execCommand(html?"insertHTML":"insertText",false,html?cleanHTML(html):e.clipboardData.getData("text/plain"))};
 el("rich").ondrop=e=>e.preventDefault();el("rich").onclick=e=>{if(e.target.closest("a"))e.preventDefault()};
 list();editor();el("state").textContent=dirty?tr("Niezapisane zmiany"):"";
}
function mark(){dirty=true;el('state').textContent=tr("Niezapisane zmiany")}
function list(){
 const arr=sorted().filter(s=>(s.title+" "+s.body+" "+s.subject).toLowerCase().includes(term.trim().toLowerCase()));
 el("num").textContent=arr.length;renderUI(el("items"),arr.map(s=>'<div role=button tabindex=0 class="entry '+(cur.id===s.id?'on':'')+'"'+A('item',s.id)+'><div class=row><strong class=grow>'+E(s.title)+'</strong>'+(s.pinned?'<span class=gold>★</span>':'')+tag(s.format==="html"?"HTML":tr("Tekst"),s.format==="html"?"":"mut")+'</div><p>'+E(s.body.slice(0,120))+'</p></div>').join("")||msg(tr("Brak szablonów w tym widoku.")));
}
function sync(){
 Object.assign(cur,{title:el("name").value.trim(),subject:el("sub").value,account:el("account").value,category:el("cat").value,whole:el("whole").value==="1"});
 if(mode==="preview")return;
 if(cur.format==="html"){cur.html=cleanHTML(mode==="code"?el("source").value:el("rich").innerHTML);cur.body=asText(cur.html)}
 else cur.body=el("source").value;
}
function editor(){
 range=null;
 const rich=el("rich"),src=el("source"),html=cur.format==="html",preview=mode==="preview";
 const tab=(v,t,k)=>B("mode",t,k,mode===v?"active":"",v);
 renderUI(el("modes"),tab("edit",tr("Edycja"),"edit")+(html?tab("code",tr("Kod HTML"),"code"):"")+tab("preview",tr("Podgląd"),"search")+G+(preview?"":pick("variable",[["",tr("Wstaw zmienną")],"{imie}","{nazwisko}","{firma}","{email}","{data}"],"")));
 const tools=el("tools");tools.hidden=!html||mode!=="edit";
 renderUI(tools,pick("fontName",["Arial","Verdana","Georgia","Courier New"],"Arial")+pick("fontSize",[["2","12 px"],["3","16 px"],["4","18 px"],["5","24 px"]],"3")+S+[["bold","𝐁"],["italic","𝐼"],["underline","U̲"],["strikeThrough","S̶"],["justifyLeft","","align"],["insertUnorderedList","","list"],["insertOrderedList","1."],["createLink","","link"],["image","","img"],["table","","table"],["removeFormat","Tₓ"],["undo","","undo"]].map(([cmd,t,k])=>B("cmd",t,k,"",cmd)).join("")+("<input type=color id=foreColor title=\""+tr("Kolor tekstu")+"\" style=\"padding:2px;width:32px\">"));
 const commandLabels={bold:"Pogrubienie",italic:"Kursywa",underline:"Podkreślenie",strikeThrough:"Przekreślenie",
  justifyLeft:"Wyrównaj do lewej",insertUnorderedList:"Lista punktowana",insertOrderedList:"Lista numerowana",
  createLink:"Wstaw link",image:"Wstaw obraz",table:"Wstaw tabelę",removeFormat:"Usuń formatowanie",undo:"Cofnij"};
 for(const b of tools.querySelectorAll("[data-act=cmd]")){
  b.title=tr(commandLabels[b.dataset.val]);b.setAttribute("aria-label",b.title);
 }
 for(const b of el("modes").querySelectorAll("[data-act=mode]"))b.setAttribute("aria-pressed",String(b.dataset.val===mode));
 for(const [id,key] of Object.entries({variable:"Wstaw zmienną",fontName:"Czcionka",fontSize:"Rozmiar czcionki",foreColor:"Kolor tekstu"})){
  el(id)?.setAttribute("aria-label",tr(key));
 }
 src.setAttribute("aria-label",tr(html?"Kod HTML":"Treść szablonu"));
 rich.setAttribute("role",preview?"region":"textbox");rich.setAttribute("aria-label",tr(preview?"Podgląd":"Treść szablonu"));
 if(preview)rich.removeAttribute("aria-multiline");else rich.setAttribute("aria-multiline","true");
 for(const k of ["fontName","fontSize","foreColor"])el(k).onchange=e=>command(k,e.target.value);
 if(!preview)el("variable").onchange=e=>{const t=e.target.value;if(!t)return;if(!src.hidden){src.setRangeText(t,src.selectionStart,src.selectionEnd,"end");src.focus();mark()}else command("insertText",t);e.target.value=""};
 src.hidden=preview||html&&mode==="edit";rich.hidden=!src.hidden;rich.contentEditable=String(!preview);src.className=html?"grow":"grow plain";src.value=html?cur.html:cur.body;
 const sample={imie:"Marta",nazwisko:"Nowak",firma:"Marina Północ",email:"marta@example.com",data:new Date().toLocaleDateString(lang)};
 const view=t=>preview?t.replace(/\{(imie|nazwisko|firma|email|data)\}/g,(_,k)=>sample[k]):t;
 if(html){
  const clean=cleanTemplate(view(cur.html)),fragment=document.createDocumentFragment();
  while(clean.firstChild)fragment.append(clean.firstChild);
  rich.replaceChildren(fragment);
 }
 else {
  rich.replaceChildren();
  for(const [i,line] of view(cur.body).split("\n").entries()){
   if(i)rich.append(document.createElement("br"));
   rich.append(line);
  }
 }
 if(preview){tools.hidden=false;renderUI(tools,("<small>"+tr("Przykład　·　Marta Nowak　·　Marina Północ")+"</small>")+G+E(view(cur.subject)))}
}
document.addEventListener("selectionchange",()=>{const s=getSelection();if(s.rangeCount&&el("rich")?.contains(s.anchorNode)&&el("rich").contains(s.focusNode))range=s.getRangeAt(0).cloneRange()});
function command(k,value){
 if(k==="createLink"){value=prompt(tr("Adres HTTPS lub mailto:"),"https://");if(!/^(https?:\/\/|mailto:)/i.test(value||""))return}
 if(k==="image")return filePick("image/png,image/jpeg,image/gif,image/webp",f=>{if(f.size>1000000)throw Error(tr("Maksymalny rozmiar obrazu to 1 MB."));const r=new FileReader();r.onload=()=>{if(/^data:image\/(png|jpeg|gif|webp);base64,/i.test(r.result))command("insertImage",r.result)};r.readAsDataURL(f)});
 if(k==="table"){const dims=prompt(tr("Liczba wierszy i kolumn"),"3x3")?.match(/^(\d+)x(\d+)$/i);if(!dims||+dims[1]>40||+dims[2]>15||!+dims[1]||!+dims[2])return;value='<table style="border-collapse:collapse;width:100%">'+('<tr>'+'<td style="border:1px solid #8b9cad;padding:6px"><br></td>'.repeat(+dims[2])+'</tr>').repeat(+dims[1])+'</table><p><br></p>';k="insertHTML"}
 el("rich").focus();if(range){const s=getSelection();s.removeAllRanges();s.addRange(range)}
 document.execCommand(k,false,value);mark()
}
async function action(a,v){
 if(a==="cmd")return command(v);
 if(a==="mode"){sync();mode=v;editor();return}
 if(a==="pin"){cur.pinned=!cur.pinned;app.querySelector('[data-act=pin]').setAttribute("aria-pressed",String(cur.pinned));app.querySelector('[data-act=pin]').textContent=cur.pinned?"★":"☆";mark();return}
 if(a==="category"){const t=prompt(tr("Nazwa kategorii"))?.trim();if(t){sync();await saveLib({...library,categories:[...new Set([...library.categories,t])]});cur.category=t;mark();draw()}return}
 if(a==="export"){download("ShiftBird-szablony.json",JSON.stringify(library,null,2));return}
 if(a==="copy"){sync();cur.id=crypto.randomUUID();cur.title+=" (kopia)";dirty=true;draw();return}
 if(a==="write"){
  sync();const d={subject:cur.subject.replaceAll("{data}",new Date().toLocaleDateString(lang))},acc=cur.account&&await api.accounts.get(cur.account);
  if(acc?.identities?.length)d.identityId=acc.identities[0].id;
  if(cur.format==="html")d.body=cleanHTML(cur.html.replaceAll("{data}",new Date().toLocaleDateString(lang)));else d.plainTextBody=cur.body.replaceAll("{data}",new Date().toLocaleDateString(lang));
  if(/\{(imie|nazwisko|firma|email)\}/.test(cur.body+cur.subject)&&!confirm(tr("Otworzyć szkic ze zmiennymi do ręcznego uzupełnienia?")))return;
  await api.compose.beginNew(d);return;
 }
 if(a==="save"){
  sync();if(!cur.title||!cur.body.trim()&&!cur.html.includes("<img"))throw Error(tr("Wpisz nazwę i treść szablonu."));
  await saveLib({...library,items:[{...cur},...library.items.filter(s=>s.id!==cur.id)]});
  filter="all";term="";openItem(cur);notice(tr("Zapisano szablon"));return;
 }
 if(!canLeave())return;
 if(a==="import")return filePick(".json,.html,.htm,.txt",async f=>{
  if(f.size>8000000)throw Error(tr("Plik przekracza 8 MB"));const text=await f.text();
  let items;if(/\.json$/i.test(f.name)){const data=JSON.parse(text);items=data.items||data.snippets||data}
  else items=[{title:f.name,format:/\.html?$/i.test(f.name)?"html":"text",body:text,html:text}];
  if(!Array.isArray(items)||!items.length)throw Error(tr("Nieprawidłowy plik szablonów"));
  items=items.map(x=>normalizeTemplate({...x,id:crypto.randomUUID()}));
  if(items.some(s=>!s.title||!s.body.trim()&&!s.html.includes("<img")))throw Error(tr("Brak nazwy lub treści."));
  if(!confirm(tr("Dodać szablony do biblioteki (")+items.length+")?"))return;
  await saveLib({...library,items:[...items,...library.items]});filter="all";term="";openItem(items[0]);
 });
 if(a==="delete"){if(!confirm(tr("Usunąć ten szablon?")))return;await saveLib({...library,items:library.items.filter(s=>s.id!==cur.id)});openItem(sorted()[0]);return}
 if(a==="new"){openItem();el("name").focus()}
 if(a==="item")openItem(library.items.find(s=>s.id===v));
 if(a==="filter"){filter=v;term="";openItem(sorted()[0])}
 if(a==="cancel")openItem(library.items.find(s=>s.id===cur.id))
}
api.storage.onChanged.addListener(ch=>{for(const k in ch)if(k.startsWith("used:"))used[k]=ch[k].newValue;});
app.onclick=e=>{const b=e.target.closest("[data-act]");if(b)action(b.dataset.act,b.dataset.val).catch(fail)};
window.onbeforeunload=e=>{if(dirty){e.preventDefault();e.returnValue=""}};
window.onkeydown=e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="s"){e.preventDefault();action("save").catch(fail)}};
(async()=>{const o=await initialize();document.title=tr("Menedżer szablonów")+" — ShiftBird";library=(await api.storage.local.get("library")).library||{categories:[],items:o.snippets.map(normalizeTemplate)};
 used=await api.storage.local.get(library.items.map(x=>"used:"+x.id));accounts=[["",tr("Wszystkie konta")],...(await api.accounts.list()).filter(a=>a.identities.length).map(a=>[a.id,a.name])];openItem(sorted()[0])})().catch(fail);
