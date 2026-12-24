"use strict";
const api=browser;
// Legacy-only feature boundaries. No fallback or implicit retry: callers must
// continue to see the same results and failures from the existing Experiment.
const legacyBridge=Object.freeze({
 mail:Object.freeze({
  open:(...args)=>api.classicBird.open(...args),
  show:(...args)=>api.classicBird.show(...args)
 }),
 layout:Object.freeze({
  run:(...args)=>api.classicBird.layout(...args),
  customHeader:()=>api.classicBird?.layout?.("customHeader")
 }),
 contacts:Object.freeze({
  open:()=>api.classicBird.nativeContacts(),
  import:()=>api.classicBird.nativeImport()
 }),
 search:Object.freeze({
  available:()=>Boolean(api.classicBird.searchPage),
  page:(...args)=>api.classicBird.searchPage(...args)
 }),
 protectedStorage:Object.freeze({
  protect:(...args)=>api.classicBird.protect(...args)
 }),
 events:Object.freeze({
  listen:listener=>api.classicBird.onAction.addListener(listener),
  configure:(...args)=>api.classicBird.configure(...args),
  finishNote:(...args)=>api.classicBird.finishNote(...args),
  finishReply:(...args)=>api.classicBird.finishReply(...args),
  aiResult:(...args)=>api.classicBird.aiResult(...args)
 })
});
// Check the event envelope before dispatch, without coercing payloads or
// logging private text. Request lifetimes remain owned by the legacy handlers.
function decodeLegacyAction(raw){
 if(typeof raw!=="string")return null;
 let a;
 try{a=JSON.parse(raw);}catch{return null;}
 if(!a||typeof a!=="object"||Array.isArray(a))return null;
 const str=k=>typeof a[k]==="string";
 const optional=(k,type)=>a[k]===undefined||typeof a[k]===type;
 const integer=k=>Number.isSafeInteger(a[k]);
 switch(a.kind){
  case "ai":return integer("request")&&["prepare","generate","cancel"].includes(a.op)&&
   ["url","body","subject","sender","custom","action","language","tone","length","prompt"].every(k=>optional(k,"string"))&&
   ["preview","selection","thread"].every(k=>optional(k,"boolean"))&&
   (a.ids===undefined||Array.isArray(a.ids)&&a.ids.every(Number.isSafeInteger))?a:null;
  case "note":return str("key")&&str("value")?a:null;
  case "layout":return ["bottom","right","window"].includes(a.mode)&&["bottom","right"].includes(a.lastSide)&&optional("remember","boolean")&&optional("explicit","boolean")?a:null;
  case "reply":return integer("id")&&integer("request")&&["sender","all","attach"].includes(a.mode)?a:null;
  case "usedTemplate":return (str("id")||integer("id"))?a:null;
  case "settings":return optional("section","string")?a:null;
  case "search":return optional("query","string")&&optional("scope","string")&&optional("focusOnly","boolean")?a:null;
  case "aiSettings":case "manualColumns":case "templates":case "contacts":return a;
  default:return null;
 }
}
// Only the privileged adapter can use Thunderbird's profile encryption service.
// Clear identifiers for notes may include sender and subject: hash before indexing.
const safeLocal=(()=>{
 const local=api.storage?.local;
 const privateKey=k=>["library","saved","assistant","options","importUndo","aiSecret"].includes(k)||k.startsWith("map:")||k.startsWith("note:");
 async function index(k){
  if(!k.startsWith("note:"))return k;
  const bytes=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(k));
  return "noteHash:"+Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,"0")).join("");
 }
 async function write(values){
  const out={};
  for(const [k,v] of Object.entries(values)){
   if(!privateKey(k)){out[k]=v;continue;}
   const name=await index(k);
   const sealed=await legacyBridge.protectedStorage.protect(false,JSON.stringify([k,v]));
   if(!sealed)throw Error("ShiftBird storage locked");
   out[name]={sbSealed:1,sealed};
  }
  await local.set(out);
 }
 async function read(keys){
  const lookup=typeof keys==="string"?await index(keys):Array.isArray(keys)?await Promise.all(keys.map(index)):keys;
  const data=await local.get(lookup),out={};
  for(const [name,v] of Object.entries(data)){
   if(!v?.sbSealed){out[name]=v;continue;}
   const [key,value]=JSON.parse(await legacyBridge.protectedStorage.protect(true,v.sealed));
   if(await index(key)!==name)throw Error("ShiftBird storage mismatch");
   out[key]=value;
  }
  return out;
 }
 async function migrate(){
  const raw=await local.get(null),old={};
  for(const [k,v] of Object.entries(raw)){
   if(privateKey(k)&&!v?.sbSealed&&(!k.startsWith("note:")||!raw[await index(k)]))old[k]=v;
  }
  if(Object.keys(old).length)await write(old);
  const keys=Object.keys(raw).filter(k=>k.startsWith("note:"));
  if(keys.length)await local.remove(keys);
 }
 return {get:read,set:write,remove:async k=>local.remove(await index(k)),migrate};
})();

// These presets control only the live chrome. Never write Thunderbird toolbar sets.
const integrations={
 hybrid:{hideDuplicates:true,keepExtensions:true,replaceMain:false,replaceReader:false,replaceCompose:false,replaceHeader:true},
 shiftbird:{hideDuplicates:true,keepExtensions:true,replaceMain:true,replaceReader:true,replaceCompose:true,replaceHeader:true},
 native:{hideDuplicates:false,keepExtensions:true,replaceMain:false,replaceReader:false,replaceCompose:false,replaceHeader:false},
 legacy:{hideDuplicates:false,keepExtensions:false,replaceMain:false,replaceReader:true,replaceCompose:true,replaceHeader:true}
};
const integrationPreset=integration=>({integration,...integrations[integration]});
const defaults={...integrationPreset("shiftbird"),actionLayout:"smart",datePlace:"inline",smartThreads:true,threadView:"cards",threadAvatar:true,stripe:true,faceSize:"36",faces:false,showMail:false,lines:true,counts:true,history:true,sentItems:false,latest:false,quotes:false,headerFace:true,recipients:true,multi:true,headBar:true,searchPlace:"top",showTools:true,showMenu:true,showFolder:true,spacing:false,widths:{},density:"compact",expandUnread:false,avatars:true,excerpt:true,cardTags:true,atCursor:true,confirmTemplate:false,headerButtons:"auto",timeSent:true,timeReceived:true,timeDifference:true,timeZone:false,theme:"system",lang:"auto",tabSwitcher:false,tabs:"auto",compact:true,balanceColumns:true,darkText:false,compactHeader:false,hideSpaces:false,classic:true,quick:true,labels:true,rememberLayout:true,rememberSizes:true,doubleClick:true,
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
const hasCustomHeader=async()=>await legacyBridge.layout.customHeader()==="yes";
const prefs=async()=>{
 const {options:saved={},manualColumns=false,welcomeSeen=false,integrationVersion}=await safeLocal.get(["options","manualColumns","welcomeSeen","integrationVersion"]);
 const previous=!saved.integration&&!integrationVersion&&(welcomeSeen||Object.keys(saved).length);
 // 1.2.0 users who skipped setup have no stored mode. Keep their Hybrid layout.
 const skipped120=!saved.integration&&integrationVersion===1;
 const customHeader=skipped120&&await hasCustomHeader();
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
 return {...defaults,...(skipped120?integrationPreset("hybrid"):{}),...(previous?integrationPreset("legacy"):{}),...(!Object.keys(saved).length?{nativeLayout:true,nativeList:true,nativeDensity:true}:{}),...(customHeader?{replaceHeader:false}:{}),...saved,density:saved.density||(saved.compact===false?"standard":"compact"),balanceColumns:!manualColumns,compactHeader:saved.headerChoiceVersion===3&&!!saved.compactHeader};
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
