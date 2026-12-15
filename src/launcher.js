"use strict";
const hints={
 pl:"Ustawienia i kreator otwierają się w nowej karcie Thunderbirda.",
 en:"Settings and setup open in a Thunderbird tab.",
 de:"Einstellungen und Assistent öffnen sich in einem neuen Tab.",
 es:"Los ajustes y el asistente se abren en una pestaña nueva.",
 fr:"Les paramètres et l’assistant s’ouvrent dans un nouvel onglet.",
 it:"Le impostazioni e la configurazione guidata si aprono in una nuova scheda.",
 pt:"As definições e o assistente abrem num novo separador.",
 ru:"Настройки и мастер открываются в новой вкладке.",
 uk:"Налаштування й майстер відкриваються у новій вкладці.",
 da:"Indstillinger og guide åbnes i et nyt faneblad.",
 sv:"Inställningar och guiden öppnas i en ny flik.",
 nb:"Innstillinger og veiviseren åpnes i en ny fane."
};
async function refresh(){
 applyTheme(await prefs());
 el("hint").textContent=hints[lang]||hints.en;
}
for(const id of ["settings","wizard"]){
 el(id).onclick=async()=>{
  el("error").textContent="";
  try{await api.runtime.sendMessage({type:"openOptions",wizard:id==="wizard"});}
  catch(e){el("error").textContent=e.message;}
 };
}
api.storage.onChanged.addListener(c=>{if(c.options)refresh();});
refresh();
