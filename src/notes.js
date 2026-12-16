  // Only the background API context registers the native column.
  const col="classicbirdnote",notes=new Map(),pendingNotes=new Map();
  const {ThreadPaneColumns:columns}=ChromeUtils.importESModule("chrome://messenger/content/ThreadPaneColumns.mjs");
  function noteKey(h){
   if(!h?.folder)return "";
   // A folder URI and messageKey change on archiving. Keep account copies isolated.
   const identity=h.messageId||[h.messageSize,h.recipients,h.subject];
   return JSON.stringify([h.folder.server.key,identity,h.date,h.author]);
  }
  const noteText=h=>notes.size ? (notes.get(noteKey(h))||"") : "";
  let registered=false;
  function registerNotes(){
   columns.addCustomColumn(col,{name:tr("Notatka","Note"),hidden:false,resizable:true,
    textCallback:h=>{
     try{const text=noteText(h);return text?text.split(/\r?\n/,1)[0].slice(0,200):"";}catch{return "";}
    }});
   registered=true;
  }
  function unregisterNotes(){
   if(registered){registered=false;columns.removeCustomColumn(col);}
  }
  function editNote(d,h,deleting=false,suggestion=""){
   const key=noteKey(h);
   if(!key||d.querySelector(".cbNoteEditor"))return;
   const before=notes.get(key)||"",dlg=make(d,"dialog","cbNoteEditor");
   const title=tr("Prywatna notatka","Private note");
   dlg.setAttribute("aria-label",title);
   const area=make(d,"textarea"),bar=make(d,"div","cbNoteBar"),info=make(d,"div","cbNoteInfo");
   area.setAttribute("aria-label",title);area.value=[before,suggestion].filter(Boolean).join("\n\n");area.rows=6;area.maxLength=12000;
   area.placeholder=tr("Wpisz notatkę…","Write a note…");
   info.setAttribute("role","status");
   info.textContent=tr("Tylko w tym profilu • Ctrl+Enter zapisuje","Only in this profile • Ctrl+Enter saves");
   const close=()=>{dlg.close();dlg.remove();};
   let busy=false;
   const commit=value=>{
    if(busy)return;
    if((notes.get(key)||"")!==before||pendingNotes.has(key)){
     info.textContent=tr("Notatka zmieniła się w innym oknie. Skopiuj tekst i otwórz ją ponownie.","Note changed in another window. Copy your text and reopen it.");return;
    }
    if(value===before){close();return;}
    busy=true;area.readOnly=true;
    for(const b of bar.children)b.disabled=true;
    pendingNotes.set(key,{value,finish:ok=>{
     if(!dlg.isConnected)return;
     if(ok){close();return;}
     busy=false;area.readOnly=false;
     for(const b of bar.children)b.disabled=false;
     info.textContent=tr("Błąd zapisu. Spróbuj ponownie.","Save failed. Try again.");
    }});
    Promise.resolve(emit({kind:"note",key,value})).catch(()=>finishNote(key,false));
   };
   const save=()=>{if(area.value.trim())commit(area.value.trim());else area.focus();};
   const remove=()=>{
    area.hidden=true;info.textContent=tr("Usunąć tę notatkę z profilu?","Delete this note from the profile?");
    bar.replaceChildren(button(d,"cancelNote",tr("Anuluj","Cancel"),close),
     button(d,"confirmNote",tr("Usuń notatkę","Delete note"),()=>commit("")));
    bar.firstChild.focus();
   };
   if(before)bar.append(button(d,"removeNote",tr("Usuń","Delete"),remove));
   bar.append(button(d,"cancelNote",tr("Anuluj","Cancel"),close),button(d,"saveNote",tr("Zapisz","Save"),save));
   dlg.append(make(d,"strong","",title),make(d,"div","cbNoteSubject",h.mime2DecodedSubject||h.subject),area,info,bar);
   dlg.addEventListener("keydown",e=>{
    e.stopPropagation();
    if(!area.hidden&&e.key==="Enter"&&(e.ctrlKey||e.metaKey)){e.preventDefault();save();}
   });
   dlg.addEventListener("cancel",e=>{if(busy)e.preventDefault();});
   dlg.addEventListener("close",()=>dlg.remove());
   (d.body||d.documentElement).append(dlg);dlg.showModal();if(deleting)remove();else area.focus();
  }
  function finishNote(key,ok){
   const record=pendingNotes.get(key);if(!record)return;
   pendingNotes.delete(key);
   if(ok){
    if(record.value)notes.set(key,record.value);else notes.delete(key);
    if(registered)columns.refreshCustomColumn(col);
    for(const [doc,st] of docs)if(st.kind==="pane")for(const c of doc.querySelectorAll("td.classicbirdnote-column[title]"))c.removeAttribute("title");
    for(const st of docs.values())try{st.noteSync?.();}catch{}
   }
   record.finish(ok);
  }
  function notePane(w,state){
   const d=w.document;
   const cell=e=>e.target.closest?.("td.classicbirdnote-column");
   const header=c=>{
    const row=c.closest("tr"),i=row?.index;
    if(!Number.isInteger(i)||i<0||!w.gDBView||i>=w.gDBView.rowCount)return null;
    return w.gDBView.getMsgHdrAt(i);
   };
   state.listen(d,"mouseover",e=>{
    const c=cell(e);if(c)c.title=noteText(header(c))||tr("Dodaj notatkę","Add note");
   },true);
   for(const name of ["click","dblclick"])state.listen(d,name,e=>{
    const c=cell(e);if(!c||e.button!==0)return;
    e.preventDefault();e.stopImmediatePropagation();
    if(name==="click")editNote(d,header(c));
   },true);
   state.unload.push(()=>d.querySelector(".cbNoteEditor")?.remove());
  }
  function noteReader(w,state){
   const d=w.document,head=id(d,"messageHeader");
   if(!head)return;
   const card=state.add(make(d,"section","cbNote")),bar=make(d,"div","cbNoteBar"),text=make(d,"div","cbNoteText");
   card.hidden=true;
   const edit=()=>editNote(d,w.gMessage);
   const add=state.add(button(d,"note",tr("Notatka","Note"),edit));
   add.classList.add("cbHeaderAction");
   (state.headerActions||id(d,"header-view-toolbar")||head).append(add);
   if(o.ai){const ai=state.add(aiButton(d,state,"read",()=>w.gMessage));ai.classList.add("cbHeaderAction");add.after(ai);}
   const toggle=button(d,"toggleNote",tr("Prywatna notatka","Private note"),()=>show(text.hidden));
   const show=open=>{text.hidden=!open;toggle.setAttribute("aria-expanded",String(open));};
   bar.append(toggle,button(d,"editNote",tr("Edytuj","Edit"),edit),button(d,"deleteNote",tr("Usuń","Delete"),()=>{
    const h=w.gMessage;
    if(!h)return;
    editNote(d,h,true);
   }));
   card.append(bar,text);head.after(card);
   let active="";
   const sync=state.noteSync=()=>{
    const key=noteKey(w.gMessage),value=notes.get(key)||"";
    add.disabled=!key;card.hidden=!value;
    if(active!==key||!text.textContent)show(true);
    active=key;text.textContent=value;
   };
   state.listen(w,"MsgLoading",()=>{card.hidden=true;add.disabled=true;text.textContent="";});
   state.listen(w,"MsgLoaded",sync);
   state.unload.push(()=>d.querySelector(".cbNoteEditor")?.remove());
   sync();
  }
