"use strict";
const api=browser;
const defaults={actionLayout:"smart",datePlace:"inline",smartThreads:true,threadView:"cards",threadAvatar:true,stripe:true,faceSize:"36",faces:false,showMail:false,lines:true,counts:true,history:true,sentItems:false,latest:false,quotes:false,headerFace:true,recipients:true,multi:true,headBar:true,searchPlace:"top",showTools:true,showMenu:true,showFolder:true,spacing:false,widths:{},density:"compact",expandUnread:false,avatars:true,excerpt:true,cardTags:true,atCursor:true,confirmTemplate:false,headerButtons:"auto",timeSent:true,timeReceived:true,timeSeconds:true,timeDifference:true,timeZone:false,theme:"system",lang:"auto",tabSwitcher:false,tabs:"auto",compact:true,balanceColumns:true,darkText:false,compactHeader:false,hideSpaces:false,classic:true,quick:true,labels:true,rememberLayout:true,rememberSizes:true,doubleClick:true,
  buttons:["get","new","reply","all","forward","archive","fileTo","delete","spam","contacts","templates","filters"],
  snippets:[]};
const actions={
 get:["Pobierz wszystkie","Get all mail"],new:["Napisz","Write"],reply:["Odpowiedz","Reply"],all:["Wszystkim","Reply all"],
 forward:["Przekaż","Forward"], archive:["Archiwizuj","Archive"],fileTo:["Przenieś","Move"],delete:["Usuń","Delete"],spam:["Spam","Junk"],
 contacts:["Kontakty","Contacts"],templates:["Szablony","Templates"],filters:["Filtry","Filters"],calendar:["Kalendarz","Calendar"],print:["Drukuj","Print"]
};
// The background passes this plan to the native API. Settings use the same
// decision for the draft, without persisting derived state in storage.
function messageActions(options){
 const replies=["reply","all","forward"];
 const individual=[...replies,"archive","spam","delete"];
 const {actionLayout,headBar,showTools,buttons}=options;
 const split=headBar&&showTools&&actionLayout!=="extended";
 const moveReplies=split&&actionLayout==="smart";
 const hidden=individual.filter(k=>split&&buttons.includes(k)&&
   (actionLayout==="classic"||!replies.includes(k)));
 const main=buttons.filter(k=>!moveReplies||!replies.includes(k));
 const header=individual.filter(k=>!hidden.includes(k));
 header.push("note");
 if(split&&actionLayout==="classic"&&!buttons.includes("print"))header.push("print");
 header.push("dots","advanced");
 // A thread card targets one message, while the top bar acts on the selection.
 return {replies,moveReplies,hidden,main,header:headBar?header:[],thread:[...individual,"note"]};
}
const resolveLang=o=>{
 const code=(o.lang==="auto"?api.i18n.getUILanguage():o.lang||"en").toLowerCase().split(/[-_]/)[0];
 if(code==="no"||code==="nn")return "nb";
 return code==="pl"||Object.hasOwn(cbLanguages,code)?code:"en";
};
function translate(code,pl,en){
 return code==="pl"?pl:cbLanguages[code]?.[pl]??en??cbLanguages.en[pl]??pl;
}
const prefs=async()=>{
 const {options:saved={},manualColumns=false}=await api.storage.local.get(["options","manualColumns"]);
 // RC2 saved the default compact layout even when changing unrelated options.
 // Start with full details once. Future explicit choices survive restarts.
 if(saved.buttons&&!saved.templateButtonVersion&&saved.buttons.includes("contacts")&&!saved.buttons.includes("templates")){
   saved.buttons=[...saved.buttons];saved.buttons.splice(saved.buttons.indexOf("contacts")+1,0,"templates");
 }
 // Upgrade the original toolbar only. Leave custom arrangements alone.
 if(!saved.actionLayout&&saved.buttons?.join(",")==="get,new,reply,all,forward,archive,delete,spam,contacts,templates,filters"){
  saved.buttons=[...defaults.buttons];
  if(saved.order&&!saved.order.includes("fileTo")){
   saved.order=[...saved.order];saved.order.splice(saved.order.indexOf("archive")+1,0,"fileTo");
  }
 }
 return {...defaults,...(!Object.keys(saved).length?{nativeLayout:true,nativeList:true,nativeDensity:true}:{}),...saved,density:saved.density||(saved.compact===false?"standard":"compact"),balanceColumns:!manualColumns,compactHeader:saved.headerChoiceVersion===3&&!!saved.compactHeader};
};
let lang="pl";
function tr(pl,en){return translate(lang,pl,en);}
function applyTheme(o){
  lang=resolveLang(o);
  document.documentElement.lang=lang;
  document.documentElement.dataset.theme=o.theme;
  document.querySelectorAll("[data-t]").forEach(el=>el.textContent=tr(...el.dataset.t.split("|")));
}
function node(tag,text,cls){
 const el=document.createElement(tag);
 if(text!=null)el.textContent=text;
 if(cls)el.className=cls;
 return el;
}
const el=id=>document.getElementById(id);

// Parse in inert template content. Never insert nodes from the parser into a live page.
function inertMarkup(source){
 const markup=String(source).replace(/<\/template(?=[\s/>])/gi,"&lt;/template");
 const doc=new DOMParser().parseFromString("<!doctype html><body><template>"+markup+"</template>","text/html");
 return doc.body.firstElementChild.content;
}

// Only for extension UI. Imported rich text has a separate policy in clean.js.
function renderUI(target,markup){
 const html=new Set("aside b br button div em fieldset footer form h1 h2 h3 h4 header i input label legend nav option optgroup p section select small span strong table tbody td textarea th thead time tr ul li".split(" "));
 const attrs=new Set("id class role title tabindex disabled hidden inert checked selected required readonly multiple maxlength min max step value type name placeholder for rows cols colspan rowspan draggable spellcheck autocomplete".split(" "));
 const svg=new Set("class width height viewBox fill stroke stroke-width stroke-linecap stroke-linejoin d aria-hidden".split(" "));
 const css=new Set("display flex-wrap align-items justify-content place-items gap grid-template-columns border-top border-left border border-collapse border-radius padding padding-left margin margin-top min-width width height max-height overflow-wrap white-space background color".split(" "));
 function copy(src,parent,depth){
  if(depth>60)return;
  if(src.nodeType===3){parent.append(src.data);return;}
  if(src.nodeType!==1)return;
  const key=src.localName,vector=src.namespaceURI==="http://www.w3.org/2000/svg";
  if(vector ? key!=="svg"&&key!=="path" : src.namespaceURI!=="http://www.w3.org/1999/xhtml"||!html.has(key))return;
  const node=vector?document.createElementNS(src.namespaceURI,key):document.createElement(key);
  for(const {name,value} of src.attributes){
   if(vector){
    if((name==="fill"||name==="stroke")&&!/^(none|currentColor)$/.test(value))continue;
    if(svg.has(name))node.setAttribute(name,value);
   }else if(attrs.has(name)||/^(aria|data)-[a-z0-9-]+$/.test(name)){
    if(key==="input"&&name==="type"&&!/^(text|search|radio|checkbox|email|color|number|range|hidden)$/.test(value))continue;
    node.setAttribute(name,value);
   }else if(name==="style"){
    for(const prop of css){
     const val=src.style.getPropertyValue(prop);
     if(val&&(/^[\w#.% -]+$/.test(val)||/^var\(--(a|b|bg|p)\)$/.test(val)||/^1px (solid|dashed) var\(--[ab]\)$/.test(val)))node.style.setProperty(prop,val);
    }
   }
  }
  for(const child of src.childNodes)copy(child,node,depth+1);
  parent.append(node);
 }
 const fragment=document.createDocumentFragment();
 for(const child of inertMarkup(markup).childNodes)copy(child,fragment,0);
 target.replaceChildren(fragment);
}
