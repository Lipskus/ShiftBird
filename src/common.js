"use strict";
const api=browser;
const defaults={theme:"system",lang:"auto",tabs:"auto",compact:true,balanceColumns:true,darkText:false,compactHeader:false,hideSpaces:false,classic:true,quick:true,labels:true,rememberLayout:true,rememberSizes:true,doubleClick:true,
  buttons:["get","new","reply","all","forward","archive","delete","spam","contacts","templates","filters"],
  snippets:[]};
const actions={
 get:["Pobierz wszystkie","Get all mail"],new:["Napisz","Write"],reply:["Odpowiedz","Reply"],all:["Wszystkim","Reply all"],
 forward:["Przekaż","Forward"], archive:["Archiwizuj","Archive"],delete:["Usuń","Delete"],spam:["Spam","Junk"],
 contacts:["Kontakty","Contacts"],templates:["Szablony","Templates"],filters:["Filtry","Filters"],calendar:["Kalendarz","Calendar"],print:["Drukuj","Print"]
};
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
 return {...defaults,...saved,balanceColumns:!manualColumns,compactHeader:saved.headerChoiceVersion===3&&!!saved.compactHeader};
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
