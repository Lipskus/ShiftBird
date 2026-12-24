"use strict";
var classicBird=class extends ExtensionCommon.ExtensionAPI {
 getAPI(context){
  const ext=context.extension, owner=this;
  const {MailUtils}=ChromeUtils.importESModule("resource:///modules/MailUtils.sys.mjs");
  const CSS=/*CSS*/"".replaceAll("__CB_SPAM_URL__",ext.baseURI.resolve("spam.svg"));
  // Every extension page obtains its own API context. Share reader navigation
  // with the background context that owns all overlays and their cleanup.
  const docs=new Map(), reading=this.reading??=new Map(), drafts=new Map();
  const pressed=(b,on)=>{if(b.getAttribute("aria-pressed")!==String(on))b.setAttribute("aria-pressed",on);};
  let o,fire,watching=false,serial=0;
  const waiting=new Map(), queued=new Map(), requests=new Map();
  const tr=(pl,en)=>o.lang==="pl"?pl:o.strings?.[pl]??en;
  const id=(doc,k)=>doc.getElementById(k);
  const main=()=>Services.wm.getMostRecentWindow("mail:3pane");
  const type=w=>w.document.documentElement?.getAttribute("windowtype");
  const emit=payload=>fire?.async(JSON.stringify(payload));
  function mail(key){
   let h;
   try{ h=ext.messageManager.get(key); }catch{}
   if(!h?.folder)throw new ExtensionUtils.ExtensionError("CB_MISSING");
   return h;
  }
  function warn(w,message){
   if(!w||w.closed)w=main();
   const bar=w?.document.getElementById("cbBar");
   if(!bar)return;
   let line=bar.querySelector(".cbWarning");
   if(!line){
    line=make(w.document,"div","cbWarning");line.setAttribute("role","alert");bar.append(line);
   }
   line.replaceChildren(make(w.document,"span","",message),button(w.document,"dismiss","×",()=>line.remove()));
  }
  const missing=()=>tr("Wiadomość jest niedostępna. Odśwież wyniki wyszukiwania.","Message unavailable. Refresh search results.");
  const failed=()=>tr("Nie udało się otworzyć odpowiedzi. Wpisany tekst pozostał w polu odpowiedzi.","Could not prepare the reply. Your text remains in the quick reply field.");
  function done(request,success){
   const rec=requests.get(request);if(!rec)return;
   requests.delete(request);
   const {uri,text,win}=rec;
   if(success&&drafts.get(uri)===text)drafts.delete(uri);
   rec.complete?.(success);
   for(const [doc,st] of docs){
    if(st.kind!=="message"||st.uri!==uri)continue;
    const input=doc.querySelector(".cbDraft");
    if(success&&input?.value===text){input.value="";st.collapse?.();}
    st.sync?.();
   }
   if(!success)warn(win,failed());
  }
  const prefBackup="extensions.classicbird.saved.";
  function pref(k,value){
   const p=Services.prefs, name=prefBackup+k;
   if(p.prefIsLocked(k))return;
   if(!p.prefHasUserValue(name) && value!=null)
    p.setStringPref(name,JSON.stringify({old:p.prefHasUserValue(k)?p.getIntPref(k):null,set:value}));
   if(value!=null){
    let saved;
    try{saved=JSON.parse(p.getStringPref(name));}catch{return;}
    if(!saved||!Number.isInteger(saved.set))return;
    if(saved.set!==value)p.setStringPref(name,JSON.stringify({...saved,set:value}));
    if(p.getIntPref(k,-1)!==value)p.setIntPref(k,value);
   }
   else if(p.prefHasUserValue(name)){
    let state;
    try{state=JSON.parse(p.getStringPref(name));}catch{return;}
    if(!state||!Number.isInteger(state.set)||!(state.old===null||Number.isInteger(state.old)))return;
    if(p.getIntPref(k,-1)===state.set){
     if(state.old==null)p.clearUserPref(k);else p.setIntPref(k,state.old);
    }
    p.clearUserPref(name);
   }
  }
  function applyPrefs(){
   pref("mail.openMessageBehavior",o?0:null);
   pref("mail.threadpane.listview",!o||o.nativeList?null:o.classic?1:0);
   pref("mail.threadpane.cardsview.rowcount",o&&!o.nativeList&&!o.classic?(o.compact?2:3):null);
   if(!o)pref(panePref,null);
   pref("mail.uidensity",o&&!o.nativeDensity?(o.compact?0:o.density==="loose"?2:1):null);
  }
  function make(d,tag,cls="",text=""){
   const x=d.createElementNS("http://www.w3.org/1999/xhtml",tag);
   if(cls)x.className=cls;
   if(text)x.textContent=text;
   return x;
  }
  const layoutPaths={"window": "M3 4H17V9H3ZM3 9V17H8M9 10H21V20H9ZM9 13H21", "bottom": "M2 4H22V20H2ZM8 4V20M8 11H22", "right": "M2 4H22V20H2ZM7 4V20M13 4V20"};
  const glyphs={ai:["#a585f4","M10 3l2.4 6.6L19 12l-6.6 2.4L10 21l-2.4-6.6L1 12l6.6-2.4ZM19 1v7m-3.5-3.5h7"],
   filterAll:["currentColor","M3 5h18M3 12h18M3 19h18"],
   filterUnread:["currentColor","M3 6h12M21 12v7H3V6l9 7 4-3M22 5a3 3 0 1 1-6 0 3 3 0 1 1 6 0"],
   filterStar:["currentColor","M12 2l3 6.5 7 .9-5.2 5 1.4 7L12 18l-6.2 3.4 1.4-7-5.2-5 7-.9Z"],
   paperclip:["currentColor","M21 11 12 20a6 6 0 0 1-8-9l9-9a4 4 0 0 1 6 6L9 18a2 2 0 0 1-3-3L16 5"],
   saveDraft:["#3c9fe1","M4 3h13l4 4v14H3V3zM8 3v6h8V3M7 21v-8h10v8"],
   templates:["#e3a32f","M3 4H21V20H3ZM3 9H21M10 9V20"],
   signature:["#399ee8","M4 15 16 3l5 5L9 20l-6 1zM14 5l5 5M14 21h7"],
   sun:["currentColor","M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 1v2m0 18v2M1 12h2m18 0h2M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2"],
   fileTo:["#d79e31","M2 6h7l2-2h10v15H2zM2 9h19"],
   note:["#c48a11","M4 3h16v12l-6 6H4ZM14 21v-6h6M8 8h8M8 12h5"],
   layout:["#398ae8",layoutPaths.bottom],
   get:["#269c65","M3 12v8h18v-8M12 2v13m-5-5 5 5 5-5"],
   new:["#da8d0b","M12 4H4v16h16v-8M10 14l1-4 8-8 3 3-8 8z"],
   reply:["#138aea","M10 5 2 12l8 7v-4q8-1 12 4Q20 9 10 9Z"],
   all:["#1685ed","M7 6l-6 6 6 6m6-12-6 6 6 6v-4q6 0 9 4-1-8-9-8Z"],
   forward:["#9063da","M14 5l8 7-8 7v-4q-8-1-12 4Q4 9 14 9Z"],
   archive:["#d79818","M2 4h20v5H2zM4 10v10h16V10m-11 3h6"],
   delete:["#ea5655","M3 6h18M9 5V3h6v2M5 7l1 14h12l1-14m-9 3v7m4-7v7"],
   threads:["#69bfff","M4 3v14q0 2 2 2h3M4 7h6M10 4h10v6H10zM10 16h10v6H10z"],
   spam:["#ed7335","M12 2 3 6v6q1 6 9 10 8-4 9-10V6ZM12 7v6m0 3v1"],
   contacts:["#139bc2","M2 4h18v16H2zM6 17q4-6 10 0M14 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z"],
   filters:["#7a74de","M2 4h20l-8 9v6l-4 2v-8Z"],
   advanced:["currentColor","M3 6h5m4 0h9M3 18h10m4 0h4M10 4a2 2 0 1 1 0 4 2 2 0 0 1 0-4M15 16a2 2 0 1 1 0 4 2 2 0 0 1 0-4"],
   search:["#1787ef","M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0Zm-2 5 6 6"],
   settings:["currentColor","M3 6h5m5 0h8M3 12h10m5 0h3M3 18h3m5 0h10M8 4h5v4H8zM13 10h5v4h-5zM6 16h5v4H6z"],
   tabs:["currentColor","M4 7h16v13H4zM7 3h10M5 11h14"],
   calendar:["#e46756","M3 5h18v16H3ZM3 10h18M7 2v5m10-5v5"],
   print:["#478dbb","M6 8V3h12v5M6 17H2V8h20v9h-4M6 13h12v8H6z"],
   prev:["#1a9fc9","M12 21V3m-7 7 7-7 7 7"],next:["#1a9fc9","M12 3v18m-7-7 7 7 7-7"]
  };
  function button(d,key,label,fn,iconOnly=false,icon=key){
   const b=make(d,"button","cbBtn"); b.type="button";b.title=label;b.dataset.action=key;
   b.setAttribute("aria-label",label);
   if(glyphs[icon]){
    const [color,path]=glyphs[icon],svg=d.createElementNS("http://www.w3.org/2000/svg","svg");
    svg.setAttribute("viewBox","0 0 24 24");
    const shape=d.createElementNS(svg.namespaceURI,"path");
    shape.setAttribute("d",path);shape.setAttribute("stroke",color);
    shape.setAttribute("fill",color);shape.setAttribute("fill-opacity","0.1");
    svg.append(shape);b.append(svg);
   }
   if(!iconOnly)b.append(make(d,"span","",label));
   b.addEventListener("click",e=>{try{fn(e);}catch(err){console.error("ShiftBird",err);}});
   return b;
  }
  const commands={reply:"cmd_reply",all:"cmd_replyall",forward:"cmd_forward",delete:"cmd_deleteMessage",
    archive:"cmd_archive",spam:"cmd_markAsJunk",next:"cmd_nextMsg",prev:"cmd_previousMsg",print:"cmd_print"};
  // Match a reader to the physical message, not to the subject or Message-ID.
  // The pending entry bridges the time before about:message has a current URI.
  const loading=owner.loading??=new Map();
  function openOne(h,view){
   const uri=h.folder.getUriForMsg(h);
   const pending=loading.get(uri)?.win;
   if(pending&&!pending.closed){pending.focus();return pending;}
   for(const win of Services.wm.getEnumerator("mail:messageWindow")){
    if(win.closed)continue;
    const msg=id(win.document,"messageBrowser")?.contentWindow;
    if(msg?.gMessageURI===uri){
     if(win.windowState===win.STATE_MINIMIZED)win.restore();
     win.focus();return win;
    }
   }
   const win=MailUtils.openMessageInNewWindow(h,view);
   // Load, close, timeout and shutdown share the same teardown.
   const release=()=>{
    if(loading.get(uri)?.release!==release)return;
    loading.delete(uri);
    win.clearTimeout(timer);
    win.removeEventListener("unload",release);
    win.removeEventListener("aboutMessageLoaded",release,true);
   };
   const timer=win.setTimeout(release,5000);
   loading.set(uri,{win,release});
   win.addEventListener("unload",release,{once:true});
   win.addEventListener("aboutMessageLoaded",release,{once:true,capture:true});

   return win;
  }
  const panePref="mail.pane_config.dynamic";
  const layouts=["window","bottom","right"];
  const layoutName=k=>({window:tr("Osobne okna","Separate windows"),bottom:tr("Podgląd na dole","Bottom preview"),right:tr("Podgląd po prawej","Right preview")})[k];
  let mode="bottom",lastSide="bottom",applying=false;
  const originals=new WeakMap(),sized=new WeakSet(),lastMail=new WeakMap();
  // Only measure chrome, never message bodies, address fields or extension identities.
  async function diagnoseToolbars(){
   const report=[];
   const inspect=(d,selector,area,required=true)=>{
    const bar=d.querySelector(selector);
    if(!bar){
     if(required)report.push([area,"missing"]);
     return;
    }
    const bounds=bar.getBoundingClientRect();
    if(!bounds.width||!bounds.height||!bar.checkVisibility())return;
    const rects=[],actions=new Set(),problems=new Set();
    const clipped=el=>["hidden","clip"].includes(d.defaultView.getComputedStyle(el).overflowX);
    if(clipped(bar)&&bar.scrollWidth>bar.clientWidth+2)problems.add("clip");
    for(const item of bar.children){
     if(!item.matches("button,toolbarbutton,select,[item-id]:not([item-id=spacer]),.cbGetSplit,.cbSearchGroup,.cbViewWrap"))continue;
     const r=item.getBoundingClientRect();
     if(!r.width||!r.height||!item.checkVisibility({visibilityProperty:true}))continue;
     const key=item.dataset.action||item.id||item.getAttribute("item-id");
     if(key&&actions.has(key))problems.add("duplicate");
     if(key)actions.add(key);
     if(rects.some(b=>Math.min(r.right,b.right)-Math.max(r.left,b.left)>3&&
       Math.min(r.bottom,b.bottom)-Math.max(r.top,b.top)>3))problems.add("overlap");
     rects.push(r);
     if(clipped(item)&&item.scrollWidth>item.clientWidth+2)problems.add("clip");
    }
    if(rects.length||problems.size)report.push([area,...problems]);
   };
   const message=(b,area)=>{
    const d=b?.contentDocument;
    if(!d?.defaultView?.gMessage||!b.getBoundingClientRect().width)return;
    inspect(d,"#header-view-toolbar",area,o.headBar&&o.replaceHeader);
   };
   const w=main(),tm=w?.document.getElementById("tabmail"),original=tm?.currentTabInfo;
   const mail=tm?.tabInfo.find(x=>x.browser?.contentWindow===lastMail.get(tm)&&lastMail.get(tm))
     ||tm?.tabInfo.find(x=>x.mode.name==="mail3PaneTab");
   const switchBack=original&&original.browser?.currentURI?.spec?.startsWith(ext.baseURI.resolve("options.html"))&&mail&&mail!==original;
   try{
    if(switchBack){
     tm.switchToTab(mail);
     await new Promise(resolve=>w.setTimeout(resolve,220));
    }
    for(const [d,state] of docs){
     if(!d.defaultView||d.defaultView.closed)continue;
     if(state.kind==="main"){
      const pane=id(d,"tabmail")?.currentAbout3Pane;
      if(!pane)continue;
      inspect(d,"#unifiedToolbarContent","main");
      inspect(d,"#cbBar","main",o.integration!=="native");
      if(!pane.paneLayout?.messagePaneSplitter?.isCollapsed)message(pane.messageBrowser,"preview");
     }else if(state.kind==="reader"){
      inspect(d,"#mail-bar3","reader",!o.replaceReader);
      inspect(d,"#cbBar","reader",o.replaceReader);
      message(id(d,"messageBrowser"),"reader");
     }else if(state.kind==="compose")inspect(d,"#composeToolbar2","compose");
    }
   }finally{
    if(switchBack&&!w.closed&&tm.currentTabInfo===mail&&tm.tabInfo.includes(original))tm.switchToTab(original);
   }
   return JSON.stringify(report);
  }
  function activePane(){
   const tm=main()?.document.getElementById("tabmail");
   const pane=tm?.currentAbout3Pane||lastMail.get(tm);
   return pane&&!pane.closed?pane:null;
  }
  function syncPane(d,st){
   const pane=d.defaultView.paneLayout;
   const splitter=pane?.messagePaneSplitter;
   if(!splitter||!o||o.nativeLayout)return;
   if(!originals.has(d))originals.set(d,splitter.isCollapsed);
   if(!sized.has(d)){
    sized.add(d);
    if(!o.rememberSizes){
     splitter.height=null;splitter.width=null;pane.folderPaneSplitter.width=null;
    }
   }
   if(!st.folderSizeBound&&pane.folderPaneSplitter){
    st.folderSizeBound=true;
    const folders=pane.folderPaneSplitter;
    let adjusted=false,old,manual=false;
    const fitFolders=()=>{
     if(manual||folders.isCollapsed)return;
     const wide=d.defaultView.innerWidth>=1350;
     if(!adjusted&&wide&&id(d,"folderPane").clientWidth<265){
      old=folders.width;adjusted=true;folders.width=270;
     }else if(adjusted&&!wide){
      adjusted=false;if(folders.width===270)folders.width=old;
     }
    };
    st.listen(folders,"splitter-resizing",()=>{manual=true;});
    st.listen(d.defaultView,"resize",fitFolders);
    st.unload.push(()=>{if(adjusted&&!manual&&folders.width===270)folders.width=old;});
    fitFolders();
   }
   if(st.applied===mode&&splitter.isCollapsed===(mode==="window"))return;
   st.applied=mode;
   const hide=mode==="window";
   if(mode==="right"&&splitter.width==null){
    const available=pane.clientWidth-id(d,"folderPane").clientWidth;
    if(available>600)splitter.width=Math.round((available-4)/2);
   }
   if(splitter.isCollapsed!==hide){
    st.changing=true;
    try{splitter.isCollapsed=hide;}finally{st.changing=false;}
   }
  }
  function applyLayout(k,notify=true,nativeChange=false,explicit=false){
   if(!o||!layouts.includes(k)||applying)return mode;
   const target=k==="window"?lastSide:k;
   const orientation=target==="right"?2:0;
   if(!nativeChange&&Services.prefs.prefIsLocked(panePref)&&k!=="window"&&Services.prefs.getIntPref(panePref)!==orientation){
    warn(main(),tr("Administrator zablokował układ Thunderbirda.","The Thunderbird layout is locked by policy."));
    return mode;
   }
   applying=true;
   try{
    if(explicit)o.nativeLayout=false;
    mode=k;lastSide=target;
    if(!nativeChange&&!o.nativeLayout)pref(panePref,orientation);
    for(const [d,st] of docs){
     if(st.kind==="pane")syncPane(d,st);
     if(st.kind==="main")st.layoutUpdate?.();
    }
   }finally{applying=false;}
   if(notify)emit({kind:"layout",mode,lastSide,remember:o.rememberLayout,explicit});
   return mode;
  }
  const layoutObserver={observe(){
   if(applying||!o)return;
   const n=Services.prefs.getIntPref(panePref,0);
   if(n===0||n===2)applyLayout(n===2?"right":"bottom",true,true);
  }};
  function bindPaneLayout(w,st){
   const s=w.paneLayout?.messagePaneSplitter;
   if(!s)return;
   const changed=()=>{
    if(!o||st.changing||applying||w.closed||w.browsingContext.topChromeWindow?.document.getElementById("tabmail")?.currentAbout3Pane!==w)return;
    const k=s.isCollapsed?"window":lastSide;
    if(mode!==k)applyLayout(k);
   };
   st.listen(s,"splitter-collapsed",changed);
   st.listen(s,"splitter-expanded",changed);
  }
  function layoutMenus(w,st,bar){
   const d=w.document, items=[];
   const title=tr("Układ","Layout");
   const trigger=button(d,"layout",title,()=>popup.openPopup(trigger,"after_end",0,0,false,false));
   trigger.setAttribute("aria-haspopup","menu");
   trigger.setAttribute("aria-expanded","false");
   const caret=make(d,"small","cbCaret","▾");
   trigger.append(caret);bar.append(trigger);
   const createPopup=(host,tag)=>{
    const p=d.createXULElement("menupopup");p.id=tag;
    for(const k of layouts){
     const x=d.createXULElement("menuitem");
     x.dataset.layout=k;x.setAttribute("label",layoutName(k));
     x.setAttribute("type","radio");x.setAttribute("name",tag);
     x.setAttribute("autocheck","false");
     x.setAttribute("class","menuitem-iconic cbLayoutChoice");
     x.setAttribute("image",ext.rootURI.resolve("layout-"+k+".svg"));
     x.addEventListener("command",()=>applyLayout(k,true,false,true));
     p.append(x);items.push(x);
    }
    host.append(p);return p;
   };
   const popup=st.add(createPopup(id(d,"mainPopupSet"),"cbLayoutPopup"));
   trigger.setAttribute("aria-controls",popup.id);
   popup.addEventListener("popupshown",()=>trigger.setAttribute("aria-expanded","true"));
   popup.addEventListener("popuphidden",()=>trigger.setAttribute("aria-expanded","false"));
   const menu=st.add(d.createXULElement("menu"));menu.id="cbViewLayout";
   menu.setAttribute("label",tr("Układ ShiftBird","ShiftBird layout"));
   createPopup(menu,"cbViewLayoutPopup");
   const view=id(d,"menu_View_Popup");
   view.insertBefore(menu,view.firstElementChild?.nextElementSibling||null);
   st.layoutUpdate=()=>{
    for(const item of items){
     const on=mode===item.dataset.layout;
     if(on)item.setAttribute("checked","true");else item.removeAttribute("checked");
     if(on)item.setAttribute("acceltext","✓");else item.removeAttribute("acceltext");
     item.setAttribute("aria-checked",String(on));
    }
    trigger.dataset.layout=mode;
    trigger.title=title+" · "+layoutName(mode);
    trigger.setAttribute("aria-label",trigger.title);
    trigger.querySelector("path").setAttribute("d",layoutPaths[mode]);
   };
   st.layoutUpdate();
  }
  function bindReader(w,state,top){
   const tree=id(w.document,"threadTree");
   if(!tree)return;
   function activate(e){
    if(e.defaultPrevented||e.ctrlKey||e.altKey||e.metaKey||e.shiftKey)return;
    const mouse=e.type==="dblclick";
    if(mouse?e.button!==0:e.key!=="Enter")return;
    if(e.target.closest?.("button,menupopup,thead,input,select,textarea,a,[contenteditable=true]"))return;
    const view=w.gDBView;
    if(!view||view.selection?.count!==1)return;
    const index=mouse?e.target.closest?.('tr[is^="thread-"]')?.index:tree.selectedIndex;
    if(!Number.isInteger(index)||index<0||index>=view.rowCount||!view.selection.isSelected(index))return;
    if(!w.commandController.isCommandEnabled("cmd_openMessage"))return;
    const row=view.getMsgHdrAt(index),folder=w.gFolder||row?.folder;
    // Keep Thunderbird's compose actions for drafts and templates.
    if(!row?.folder||folder?.isSpecialFolder(Ci.nsMsgFolderFlags.Drafts|Ci.nsMsgFolderFlags.Templates,true))return;
    e.preventDefault();e.stopImmediatePropagation();
    if(e.repeat)return;
    try{
     let chosen=row;
     if(view.isContainer(index)&&!view.isContainerOpen(index)){
      // A single visible collapsed row may select every child. Inspect this
      // thread only, without modifying Thunderbird's selection or bulk actions.
      const thread=view.getThreadContainingIndex(index);
      for(let i=0;i<(thread?.numChildren||0);i++){
       const child=thread.getChildHdrAt(i);
       if(child?.folder&&child.date>=chosen.date)chosen=child;
      }
     }
     if(mouse&&!o.doubleClick&&mode!=="window"){
      w.messagePane.displayMessage(chosen.folder.getUriForMsg(chosen));
      return;
     }
     openOne(chosen,w.gViewWrapper);
    }catch{warn(top,missing());}
   }
   state.listen(tree,"dblclick",activate,true);
   state.listen(tree,"keypress",activate,true);
  }
  function bindGet(w,state,button){
   const d=w.document;
   const account=()=>{
    const s=id(d,"tabmail")?.currentAbout3Pane?.gFolder?.server;
    return s&&s.type!=="none"?s:w.GetDefaultAccountRootFolder()?.server;
   };
   const split=state.add(make(d,"div","cbGetSplit"));
   button.before(split);split.append(button);
   const more=make(d,"button","cbBtn cbGetMore","▾");
   more.type="button";more.dataset.action="getMenu";
   more.title=tr("Wybierz konta do sprawdzenia","Choose accounts to check");
   more.setAttribute("aria-label",more.title);more.setAttribute("aria-haspopup","menu");
   more.setAttribute("aria-expanded","false");split.append(more);
   const popup=state.add(d.createXULElement("menupopup"));popup.id="cbGetPopup";
   id(d,"mainPopupSet").append(popup);more.setAttribute("aria-controls",popup.id);
   const one=d.createXULElement("menuitem"),all=d.createXULElement("menuitem");
   one.id="cbGetOne";all.id="cbGetAll";
   all.setAttribute("label",tr("Pobierz ze wszystkich zalogowanych kont","Get mail for all signed-in accounts"));
   popup.append(one,all);
   const {MailServices}=ChromeUtils.importESModule("resource:///modules/MailServices.sys.mjs");
   button.title=all.getAttribute("label");button.setAttribute("aria-label",button.title);
   const divider=d.createXULElement("menuseparator");popup.append(divider);
   state.updateAccount=()=>{
    const s=account();
    const disabled=!s||s.type==="none";
    if(one.disabled!==disabled)one.disabled=disabled;
    const label=tr("Bieżące konto","Current account")+(disabled?"":" · "+s.prettyName);
    if(one.getAttribute("label")!==label)one.setAttribute("label",label);
   };
   popup.addEventListener("popupshowing",()=>{
    while(divider.nextSibling)divider.nextSibling.remove();
    for(const server of MailServices.accounts.allServers){
     if(!["imap","pop3"].includes(server.type)||server.hidden)continue;
     const item=d.createXULElement("menuitem");item.setAttribute("label",server.prettyName);
     item.addEventListener("command",()=>state.getSingle(server));popup.append(item);
    }
    divider.hidden=!divider.nextSibling;
   });
   const showMenu=()=>{if(!more.disabled){state.updateAccount();popup.openPopup(button,"after_start",0,0,false,false);}};
   more.addEventListener("click",showMenu);
   for(const node of [button,more])node.addEventListener("keydown",ev=>{
    if(ev.key==="ArrowDown"){ev.preventDefault();showMenu();}
   });
   popup.addEventListener("popupshown",()=>more.setAttribute("aria-expanded","true"));
   popup.addEventListener("popuphidden",()=>more.setAttribute("aria-expanded","false"));
   one.addEventListener("command",()=>state.getSingle(account()));
   state.getMail=()=>all.doCommand();
   all.addEventListener("command",()=>{
    if(!live||busy)return;
    try{
     if(!w.MailOfflineMgr.isOnline()&&!w.MailOfflineMgr.getNewMail()){
      tell(tr("Tryb offline. Nie pobrano poczty.","Offline. Mail was not checked."));return;
     }
     // Delegate to Thunderbird, including shared POP destinations and its login checks.
     w.GetMessagesForAllAuthenticatedAccounts();
     tell(tr("Zlecono sprawdzenie wszystkich zalogowanych kont.","Requested mail for all signed-in accounts."));
     busy=true;button.disabled=more.disabled=true;
     watchdog=w.setTimeout(()=>{if(live){busy=false;button.disabled=more.disabled=false;}},1300);
    }catch{tell(tr("Nie udało się sprawdzić kont.","Could not check accounts."));}
   });
   const note=state.add(make(d,"div","cbMailFeedback"));
   note.setAttribute("role","status");note.hidden=true;
   id(d,"cbBar").append(note);
   let expiry=0,watchdog=0,live=true,busy=false;
   const tell=(text,delay=5000)=>{
    if(!live)return;
    w.clearTimeout(expiry);note.textContent=text;note.hidden=false;
    if(delay)expiry=w.setTimeout(()=>{note.hidden=true;},delay);
   };
   state.unload.push(()=>{live=false;w.clearTimeout(expiry);w.clearTimeout(watchdog);});
   state.getSingle=server=>{
    if(!live||busy)return;
    const error=tr("Nie udało się sprawdzić poczty.","Could not check mail.");

    if(!server||server.type==="none"){
     tell(tr("Brak konta do pobrania poczty.","No account available to check."));return;
    }
    const label=" · "+server.prettyName;
    if(!["imap","pop3"].includes(server.type)){
     w.MsgGetMessage();tell(tr("Zlecono sprawdzenie poczty","Mail check requested")+label);return;
    }
    if(!w.MailOfflineMgr.isOnline()&&!w.MailOfflineMgr.getNewMail()){
     tell(tr("Tryb offline. Nie pobrano poczty.","Offline. Mail was not checked."));return;
    }
    const inbox=MailUtils.getInboxFolder(server)||server.rootFolder;
    let done=false;
    const finish=text=>{
     if(done||!live)return;
     done=true;busy=false;button.disabled=more.disabled=false;button.removeAttribute("aria-busy");
     w.clearTimeout(watchdog);tell(text+label);
    };
    busy=true;button.disabled=more.disabled=true;button.setAttribute("aria-busy","true");
    tell(tr("Sprawdzam pocztę…","Checking mail…")+label,0);
    watchdog=w.setTimeout(()=>finish(tr("Brak potwierdzenia z serwera","No server confirmation")),60000);
    try{
     // Use the native transport error handler, including certificate prompts.
     const listener=new w.TransportErrorUrlListener();
     const onStop=listener.OnStopRunningUrl.bind(listener);
     listener.OnStopRunningUrl=(url,code)=>{
      try{onStop(url,code);}
      finally{if(live)finish(Components.isSuccessCode(code)?tr("Sprawdzono pocztę","Mail checked"):error);}
     };
     inbox.biffState=Ci.nsIMsgFolder.nsMsgBiffState_NoMail;
     inbox.clearNewMessages();
     // ESR accepts nsIMsgWindow. Newer clients pass a boolean for user action.
     server.getNewMessages(inbox,w.msgWindow??true,listener);
    }catch{finish(error);}
   };
  }
  function execute(w,k){
   const r=reading.get(w.browsingContext.id);
   if(r&&(k==="prev"||k==="next")){
    const j=r.index+(k==="next"?1:-1);
    if(j>=0&&j<r.ids.length){
     let target;
     try{target=mail(r.ids[j]);}catch{
      r.ids.splice(j,1);if(j<r.index)r.index--;
      docs.get(w.document).index=undefined;warn(w,missing());refresh(w);return;
     }
     w.displayMessage(target);r.index=j;refresh(w);
    }
    return;
   }
   if(k==="templates"){emit({kind:"templates"});return;}
   if(k==="contacts"){
    emit({kind:"contacts"});
   }else if(k==="filters")w.MsgFilters();
   else if(k==="calendar")w.toCalendar();
   else if(k==="get"){
    try{docs.get(w.document)?.getMail?.();}
    catch{warn(w,tr("Nie udało się sprawdzić poczty.","Could not check mail."));}
   }
   else if(k==="new")w.MsgNewMessage(null);
   else if(k==="print")w.goDoCommand("cmd_print");
   else{
    const controller=(w.tabmail?.currentAbout3Pane||id(w.document,"messageBrowser")?.contentWindow)?.commandController;
    if(controller?.isCommandEnabled(commands[k]))controller.doCommand(commands[k]);
   }
  }
  /*AI*/
  /*HEADER*/
  function stampData(msg,sent){
   let received=NaN,outgoing=false;
   try{outgoing=!!msg.folder?.isSpecialFolder(Ci.nsMsgFolderFlags.SentMail,true);}catch{}
   try{received=msg.getUint32Property("dateReceived")*1000;}catch{}
   const stored=msg.date/1000;
   // Thunderbird can mirror the message date when no receipt timestamp is known.
   if(!(received>0)||received===Math.floor(stored/1000)*1000&&(!Number.isFinite(sent)||sent===stored))received=NaN;
   if(!(sent>0)&&stored>0)sent=stored;
   return {sent,received,main:!outgoing&&received>0?received:sent>0?sent:received};
  }
  function headerStamp(value){
   if(!Number.isFinite(value)||value<=0)return "";
   const date=new Date(value),today=new Date();
   const time=new Intl.DateTimeFormat(o.lang,{hour:"2-digit",minute:"2-digit",hourCycle:"h23",
    timeZoneName:o.timeZone?"short":undefined}).format(date);
   if(date.toDateString()===today.toDateString())return time;
   return new Intl.DateTimeFormat(o.lang,{day:"2-digit",month:"2-digit",year:"numeric"}).format(date)+" "+time;
  }
  function dateControl(line,msg,rawSent,stamp=stampData(msg,rawSent)){
   const {sent,received,main}=stamp;
   const text=headerStamp(main);
   if(!text)return false;
   const d=line.ownerDocument,w=d.defaultView;
   const showSent=sent>0,showReceived=received>0;
   const trigger=make(d,"button","cbDay",text),popup=make(d,"div","cbDateInfo");
   trigger.type="button";trigger.title=new Intl.DateTimeFormat(o.lang,{dateStyle:"long"}).format(main);
   trigger.setAttribute("aria-haspopup","dialog");trigger.setAttribute("aria-expanded","false");
   popup.setAttribute("popover","auto");popup.setAttribute("role","dialog");popup.setAttribute("aria-label",trigger.title);
   const add=(cls,label,value)=>{
    const row=make(d,"div",cls);
    row.append(make(d,"span","",label),make(d,"strong","",value));popup.append(row);
   };
   // Format the detailed values only on first open. Keep the compact
   // trigger and the missing-value indicators available immediately.
   popup.append(make(d,"b","cbDateTitle",trigger.title));
   add("cbSent",tr("Wysłano","Sent"),showSent?"":"—");
   add("cbReceived",tr("Odebrano","Received"),showReceived?"":"—");
   add("cbElapsed",tr("Różnica czasu","Time difference"),"—");
   function details(){
    const full=new Intl.DateTimeFormat(o.lang,{day:"2-digit",month:"2-digit",year:"numeric"});
    const clock=new Intl.DateTimeFormat(o.lang,{hour:"2-digit",minute:"2-digit",second:"2-digit",hourCycle:"h23",timeZoneName:o.timeZone?"short":undefined});
    const stamp=v=>full.format(v)+"  "+clock.format(v);
    if(showSent)popup.querySelector(".cbSent strong").textContent=stamp(sent);
    if(showReceived)popup.querySelector(".cbReceived strong").textContent=stamp(received);
    if(showSent&&showReceived&&received>=sent){
     const sec=Math.floor((received-sent)/1000);
     popup.querySelector(".cbElapsed strong").textContent=[Math.floor(sec/86400),Math.floor(sec/3600)%24,Math.floor(sec/60)%60,sec%60].map((n,i)=>n||(!sec&&i===3)?new Intl.NumberFormat(o.lang,{style:"unit",unit:["day","hour","minute","second"][i],unitDisplay:"short"}).format(n):"").filter(Boolean).join(" ");
    }
   }
   popup.tabIndex=-1;
   trigger.popoverTargetElement=popup;
   trigger.onclick=e=>{
    e.preventDefault();
    if(popup.matches(":popover-open")){popup.hidePopover();return;}
    popup.showPopover();
    position();
    popup.focus({preventScroll:true});
   };
   function position(){
    const r=trigger.getBoundingClientRect();
    popup.style.left=Math.max(4,Math.min(w.innerWidth-popup.offsetWidth-5,r.right-popup.offsetWidth))+"px";
    const edge=trigger.closest("#messageHeader")?.getBoundingClientRect().bottom||r.bottom;
    popup.style.top=Math.max(4,Math.min(w.innerHeight-popup.offsetHeight-5,Math.max(edge,r.bottom)+4))+"px";
   }
   let resize;
   popup.addEventListener("beforetoggle",e=>{
    if(e.newState==="open"&&!resize){
     details();
     resize=new w.ResizeObserver(position);
    }
    trigger.setAttribute("aria-expanded",String(e.newState==="open"));
    if(e.newState==="open")resize.observe(d.documentElement);
    else resize?.disconnect();
   });
   popup.onkeydown=e=>{if(e.key==="Escape"){e.preventDefault();e.stopPropagation();popup.hidePopover();trigger.focus({preventScroll:true});}};
   line.append(trigger,popup);return true;
  }
  function setupTimeline(w,state,h){
   const d=w.document;
   const line=state.add(make(d,"div","cbTimeline"));
   const fields=button(d,"advanced",tr("Ustawienia nagłówka","Header settings"),()=>emit({kind:"settings",section:"timeline"}));
   line.setAttribute("role","group");
   line.setAttribute("aria-label",tr("Oś czasu wiadomości","Message timeline"));
   const meta=state.add(make(d,"div","cbMeta"));
   h.append(meta);
   const controls=state.add(make(d,"div","cbHeaderTools"));
   meta.append(line);
   const toggle=id(d,"darkReaderToggle");
   if(toggle){
    const parent=toggle.parentNode,next=toggle.nextSibling;

    state.unload.push(()=>parent.insertBefore(toggle,next?.parentNode===parent?next:null));
   }
   readingLayout(w,state,h,meta,line,controls,fields,toggle);
   h.setAttribute("cb-modern","");
   let displayed;
   function clear(){
    displayed=null;
    if(line.firstChild)line.replaceChildren();
    if(!line.hidden)line.hidden=true;
    h.removeAttribute("cb-timed");
   }
   function render(){
    const msg=w.gMessage, data=w.currentHeaderData;
    if(!msg||!data)return clear();
    const raw=data.date?.headerValue;
    const sent=raw?Date.parse(raw):NaN;
    const stamp=stampData(msg,sent);
    if(displayed&&displayed.uri===w.gMessageURI&&line.firstChild&&
       ["sent","received","main"].every(k=>Object.is(displayed[k],stamp[k])))return;
    clear();
    if(!dateControl(line,msg,sent,stamp))return;
    displayed={...stamp,uri:w.gMessageURI};
    line.hidden=false;
    h.setAttribute("cb-timed","");
   }
   const refresh=()=>{try{render();}catch{clear();}};
   state.listen(w,"MsgLoaded",refresh);
   const listener={onStartHeaders:clear,onEndHeaders:refresh,onEndAttachments(){}};
   w.gMessageListeners?.push(listener);
   state.unload.push(()=>{
    const listeners=w.gMessageListeners,idx=listeners?.indexOf(listener);
    if(idx>=0)listeners.splice(idx,1);
    h.removeAttribute("cb-modern");h.removeAttribute("cb-timed");
   });
   refresh();
  }
  function columnSettings(a,data){
   const pane=a?.threadPane,folder=a?.gFolder;
   if(!folder||folder.isServer||!pane?.columns?.length||a.gViewWrapper?.isSynthetic)return "unavailable";
   if(!data)return JSON.stringify({uri:folder.URI,name:folder.name,cols:pane.columns.map(c=>{
    const th=id(a.document,c.id);
    const pl={selectCol:"Zaznaczenie",threadCol:"Wątek",flaggedCol:"Gwiazdka",attachmentCol:"Załącznik",subjectCol:"Temat",unreadButtonColHeader:"Przeczytane",senderCol:"Nadawca",recipientCol:"Odbiorca",correspondentCol:"Korespondenci",junkStatusCol:"Spam",dateCol:"Data",receivedCol:"Odebrano",statusCol:"Stan",sizeCol:"Rozmiar",tagsCol:"Etykiety",accountCol:"Konto",priorityCol:"Priorytet",unreadCol:"Nieprzeczytane",totalCol:"Razem",locationCol:"Folder",idCol:"ID",deleteCol:"Usuń",classicbirdnote:"Notatka"};
    return {id:c.id,visible:!c.hidden,label:(o.lang==="pl"&&pl[c.id])||th?.textContent.trim()||th?.querySelector("button")?.title||th?.title||c.name||c.id,resize:th?.dataset.resizable==="true"||["subjectCol","dateCol","correspondentCol","senderCol","recipientCol","classicbirdnote"].includes(c.id)};
   })});
   const {uri,cols}=JSON.parse(data);
   const ids=new Set(pane.columns.map(c=>c.id));
   if(uri!==folder.URI||cols.length!==ids.size||!cols.every(c=>ids.delete(c.id))||!cols.some(c=>c.id==="subjectCol"&&c.visible))return "changed";
   pane.applyPersistedColumnsState(Object.fromEntries(cols.map((c,i)=>[c.id,{visible:!!c.visible,ordinal:i+1}])));
   pane.persistColumnStates();pane.updateColumns();a.threadTree.reset();return "ok";
  }
  function columnWidths(w,state){
   const d=w.document,style=state.add(make(d,"style"));
   d.head.append(style);
   const apply=()=>{
    style.textContent=o.balanceColumns?"":Object.entries(o.widths?.[w.gFolder?.URI]||{})
     .filter(([k,v])=>Number.isInteger(v)&&v>=50&&v<=1500)
     .map(([k,v])=>"#threadTree th#"+w.CSS.escape(k)+"{width:"+v+"px!important}").join("");
   };
   // An unindexed local folder may lack a summary when Thunderbird first
   // restores its columns. Retry once it exists, without persisting defaults.
   let timer;
   state.listen(w,"folderURIChanged",()=>{
    apply();w.clearTimeout(timer);
    const folder=w.gFolder;
    if(!folder||folder.isServer||w.gViewWrapper?.isSynthetic)return;
    const ready=()=>{try{return !!folder.msgDatabase?.dBFolderInfo;}catch{return false;}};
    if(ready())return;
    let attempts=0;
    const retry=()=>{
     if(w.gFolder!==folder||!w.gViewWrapper||w.gViewWrapper.isSynthetic)return;
     if(ready()){w.threadPane.restoreColumns();return;}
     if(++attempts<18)timer=w.setTimeout(retry,250);
    };
    timer=w.setTimeout(retry,150);
   });
   state.unload.push(()=>w.clearTimeout(timer));apply();
  }
  function conversation(w,state,h){
   if(!o.history)return;
   const d=w.document,list=state.add(make(d,"div","cbHistory"));
   h.append(list);
   const render=()=>{
    list.replaceChildren();
    const m=w.gMessage;
    if(!m?.folder||Services.prefs.getIntPref("mail.threadpane.listview",0)===1)return;
    const db=m.folder.msgDatabase,thread=db.getThreadContainingMsgHdr(m);
    const all=new Map();
    const add=hdr=>{if(hdr?.messageId)all.set(hdr.messageId,hdr);};
    add(m);
    for(let i=0;i<Math.min(thread?.numChildren||0,100);i++)add(thread.getChildHdrAt(i));
    if(o.sentItems){
     try{
      const sent=m.folder.server.rootFolder.getFolderWithFlags(Ci.nsMsgFolderFlags.SentMail);
      if(sent&&sent.URI!==m.folder.URI){
       const sentDb=sent.msgDatabase;
       for(const item of [...all.values()]){
        for(let i=0;i<Math.min(50,item.numReferences);i++){
         const ref=item.getStringReference(i);
         if(!all.has(ref))add(sentDb.getMsgHdrForMessageID(ref));
        }
       }
      }
     }catch{}
    }
    if(all.size<2)return;
    const clock=new Intl.DateTimeFormat(o.lang,{month:"short",day:"numeric",hour:"2-digit",minute:"2-digit"});
    for(const hdr of [...all.values()].sort((a,b)=>(a.date-b.date)*(o.latest?-1:1))){
     const row=make(d,"button","cbHistItem");
     row.type="button";row.disabled=hdr.messageId===m.messageId;
     const sender=hdr.mime2DecodedAuthor||hdr.author;
     row.title=sender;
     row.append(make(d,"b","",sender.split("<")[0].trim()||sender),make(d,"span","",hdr.getStringProperty("preview")||hdr.mime2DecodedSubject),make(d,"time","",clock.format(hdr.date/1000)));
     row.onclick=()=>{
      const a=w.browsingContext.topChromeWindow?.document.getElementById("tabmail")?.currentAbout3Pane;
      if(a?.gFolder?.URI===hdr.folder.URI){
       const i=a.gDBView.findIndexOfMsgHdr(hdr,true);
       if(i>=0&&i<a.gDBView.rowCount){a.threadTree.selectedIndex=i;a.threadTree.scrollToIndex(i);return;}
      }
      openOne(hdr);
     };
     list.append(row);
    }
   };
   const update=()=>{try{render();}catch{list.replaceChildren();}};
   state.listen(w,"MsgLoaded",update);
   state.listen(w,"MsgLoading",()=>list.replaceChildren());
   update();
  }
  // Use Thunderbird's native filing menu and its command controller for the
  // active selection. Do not retain a destination or message between clicks.
  function filingButton(d,state,pane){
   const menu=state.add(d.createXULElement("menupopup",{is:"folder-menupopup"}));
   for(const [k,v] of Object.entries({mode:"filing",showFileHereLabel:"true",showRecent:"true",showFavorites:"true"}))menu.setAttribute(k,v);
   (id(d,"mainPopupSet")||d.documentElement).append(menu);
   const btn=button(d,"fileTo",o.names.fileTo,()=>menu.openPopup(btn,"after_start"),!o.labels);
   btn.setAttribute("aria-haspopup","menu");
   state.listen(menu,"command",e=>{
    const folder=e.target._folder,c=pane()?.commandController;
    if(folder&&c?.isCommandEnabled("cmd_moveMessage"))c.doCommand("cmd_moveMessage",folder);
   });
   return btn;
  }
  function routeActions(w,st,a){
   const bar=id(w.document,"cbBar");
   if(!bar||!a)return;
   const count=a.gDBView?.numSelected??0;
   const smart=o.actionPlan.moveReplies&&!a.paneLayout?.messagePaneSplitter?.isCollapsed;
   const hideReplies=smart&&(count!==1||!a.messageBrowser.hidden);
   let changed=false;
   for(const b of bar.querySelectorAll(":scope>.cbBtn")){
    const k=b.dataset.action,reply=o.actionPlan.replies.includes(k);
    if(reply&&b.hidden!==hideReplies){b.hidden=hideReplies;changed=true;}
    // The header handles replies while the main buttons are hidden. Recheck
    // the native controller on the same pass that brings a button back.
    if(reply&&hideReplies)continue;
    if(reply||["archive","fileTo","delete","spam","print"].includes(k)){
     const cmd=k==="fileTo"?"cmd_moveMessage":commands[k];
     const disabled=!count||(reply&&count>1)||!a.commandController?.isCommandEnabled(cmd);
     if(b.disabled!==disabled)b.disabled=disabled;
    }
   }
   if(changed)st.fitBar?.();
  }
  function routeHeader(w,state,h,top){
   const d=w.document,tools=state.headerActions;
   if(!tools||!o.headBar||o.actionLayout==="extended")return;
   const reader=type(top)==="mail:messageWindow";
   const embedded=w.parent?.location.href==="about:3pane";
   if(!reader&&(!embedded||!o.showTools))return;
   const add=(btn)=>{btn.classList.add("cbHeaderAction");tools.append(state.add(btn));return btn;};
   const set=k=>{h.setAttribute("cb-actions",k);state.unload.push(()=>h.removeAttribute("cb-actions"));};
   if(reader){
    // Keep the real message toolbar, including native menus and extension buttons.
    const outer=id(top.document,"cbBar");
    if(!outer)return;
    for(const k of ["prev","next"]){
     const old=outer.querySelector('[data-action="'+k+'"]');
     const b=add(button(d,k,old.title,()=>execute(top,k)));
     const sync=()=>{b.disabled=old.disabled;};
     const obs=new w.MutationObserver(sync);obs.observe(old,{attributes:true,attributeFilter:["disabled"]});
     state.unload.push(()=>obs.disconnect());sync();
    }
    const count=state.add(make(d,"span","cbCount"));tools.append(count);
    const original=outer.querySelector(".cbCount");
    if(original){
     const sync=()=>{count.textContent=original.textContent;};
     const obs=new w.MutationObserver(sync);obs.observe(original,{childList:true});
     state.unload.push(()=>obs.disconnect());sync();
    }
    add(filingButton(d,state,()=>w));
    add(button(d,"print",o.names.print,()=>execute(top,"print")));
    add(button(d,"settings",tr("Ustawienia","Settings"),()=>emit({kind:"settings"}),true)).classList.add("cbReaderPrefs");
    set("reader");outer.setAttribute("cb-replaced","");
    state.unload.push(()=>outer.removeAttribute("cb-replaced"));
   }else{
    set(o.actionLayout);
    const map={archive:"hdrArchiveButton",delete:"hdrTrashButton",spam:"hdrJunkButton",reply:"hdrReplyToSenderButton",forward:"hdrForwardButton",all:"hdrSmartReplyButton"};
    for(const [k,key] of Object.entries(map)){
     if(!o.actionPlan.hidden.includes(k))continue;
     const el=id(d,key);
     if(el){el.setAttribute("cb-on-main","");state.unload.push(()=>el.removeAttribute("cb-on-main"));}
    }
    if(o.actionPlan.header.includes("print"))add(button(d,"print",o.names.print,()=>execute(top,"print")));
   }
  }
  function setupHeader(w,state){
   const d=w.document,h=id(d,"messageHeader"),row=id(d,"headerSenderToolbarContainer");
   if(!h||!row||!id(d,"expandedfromRow")||!id(d,"headerSubjectSecurityContainer"))return;
   const from=id(d,"expandedfromBox");
   if(from){
    // Use the real address field whenever the label merely repeats it. Never
    // elide a different mailbox, including a display name resembling an email.
    const dedupe=()=>{
     for(const person of from.querySelectorAll(".header-recipient")){
      const label=person.querySelector(".recipient-multi-line-name")?.textContent.trim();
      const email=person.querySelector(".recipient-multi-line-address")?.textContent.trim();
      const repeated=email&&email===person.emailAddress&&
       (label===email||label===email+" <"+email+">");
      const full=!repeated&&email&&email===person.emailAddress&&
       label===person.fullAddress&&label.endsWith(" <"+email+">");
      person.toggleAttribute("cb-address-only",!!repeated);
      person.toggleAttribute("cb-full-address",!!full);
     }
    };
    const obs=new w.MutationObserver(dedupe);
    obs.observe(from,{childList:true,subtree:true,characterData:true});
    dedupe();
    state.unload.push(()=>{
     obs.disconnect();
     for(const person of from.querySelectorAll("[cb-address-only],[cb-full-address]")){
      person.removeAttribute("cb-address-only");person.removeAttribute("cb-full-address");
     }
    });
   }
   const syncSide=()=>h.toggleAttribute("cb-side",w.frameElement?.id==="messageBrowser"&&w.parent.location.href==="about:3pane"&&Services.prefs.getIntPref(panePref,0)===2);
   syncSide();
   Services.prefs.addObserver(panePref,syncSide);
   state.unload.push(()=>{Services.prefs.removeObserver(panePref,syncSide);h.removeAttribute("cb-side");});
   const toolbar=id(d,"header-view-toolbar")||id(d,"header-view-toolbox");
   if(toolbar){
    state.headerActions=toolbar;
    const mode=o.headerButtons||"auto";
    const fitActions=()=>{
     if(!toolbar.isConnected||!h.clientWidth)return;
     const sizes=o.headerStyle==="dense"&&mode==="auto"||mode==="icons"||Math.max(toolbar.clientWidth,toolbar.parentElement.clientWidth)<=680&&w.innerWidth<1120?["icons","tiny"]:["full","trim","short","pair","icons","tiny"];
     for(const size of sizes){
      if(h.getAttribute("cb-buttons")!==size)h.setAttribute("cb-buttons",size);
      if(toolbar.scrollWidth>toolbar.clientWidth+1)continue;
      if(!Array.from(toolbar.querySelectorAll(".toolbarbutton-text,.cbBtn>span")).some(el=>el.clientWidth&&el.scrollWidth>el.clientWidth+1))break;
     }
    };
    // A single selection updates several native buttons and changes header
    // height. Avoid forcing layout while those DOM mutations are in flight.
    let fitFrame=null,closed=false;
    const queueFit=()=>{
     if(closed||fitFrame!==null)return;
     fitFrame=w.requestAnimationFrame(()=>{
      fitFrame=null;
      if(!closed)fitActions();
     });
    };
    const widths=new WeakMap();
    const resize=new w.ResizeObserver(entries=>{
     for(const {target,contentRect:{width,height}} of entries){
      const size=target===toolbar?width+"/"+height:width;
      if(widths.get(target)===size)continue;
      widths.set(target,size);
      queueFit();
     }
    });
    for(const node of [h,toolbar,toolbar.parentElement])resize.observe(node);
    const changes=new w.MutationObserver(queueFit);
    changes.observe(toolbar,{childList:true,subtree:true,attributes:true,attributeFilter:["hidden","collapsed","label"]});
    state.listen(w,"resize",queueFit);
    state.unload.push(()=>{
     closed=true;resize.disconnect();changes.disconnect();
     if(fitFrame!==null)w.cancelAnimationFrame(fitFrame);
     h.removeAttribute("cb-buttons");
    });
   }
   const control=state.add(button(d,"headerDetails","",()=>show(!expanded)));
   control.classList.add("cbHeaderDetails");
   control.setAttribute("aria-controls","expandedtoRow expandedccRow expandedbccRow");
   let expanded=!o.compactHeader;
   function show(open){
    expanded=open;
    const label=open?tr("Zwiń nagłówek","Collapse header"):tr("Rozwiń nagłówek","Expand header");
    h.toggleAttribute("cb-compact",!open);
    control.replaceChildren(make(d,"span","",label));control.title=label;control.setAttribute("aria-label",label);control.setAttribute("aria-expanded",String(open));
   }
   show(expanded);
   for(const [key,value] of Object.entries({multi:o.multi,noavatar:!o.headerFace,noto:!o.recipients,noactions:!o.headBar})){
    h.toggleAttribute("cb-"+key,!!value);state.unload.push(()=>h.removeAttribute("cb-"+key));
   }
   setupTimeline(w,state,h);
   h.querySelector(".cbHeaderTools")?.append(control);
   conversation(w,state,h);
   state.unload.push(()=>h.removeAttribute("cb-compact"));
  }
  function setGrouping(a,k){
      if(!a?.gDBView||!a.gFolder||a.gFolder.isServer||!a.sortController)return "unavailable";
      const controller=a.sortController;
      if(k==="date"){
       controller.sortThreadPane("dateCol");controller.sortDescending();controller.groupBySort();
      }else if(k==="thread")controller.sortThreaded();
      else controller.sortUnthreaded();
      a.threadPane.restoreSortIndicator();
      docs.get(a.document)?.syncThreads?.();
      return "ok";
  }
  function threadSwitch(w,state){
   const d=w.document,anchor=id(d,"threadPaneQuickFilterButton");
   if(!anchor)return;
   const threaded=()=>!!w.gViewWrapper?.showThreaded&&!w.gViewWrapper?.showGroupedBySort;
   const b=state.add(button(d,"threads",tr("Konwersacje","Conversations"),()=>{
    setGrouping(w,threaded()?"flat":"thread");
   }));
   b.classList.add("cbThreadSwitch");
   anchor.before(b);
   const fit=()=>{
    const width=id(d,"threadPaneHeaderBar")?.clientWidth||0;
    b.classList.toggle("cbTight",width<760);
    b.classList.toggle("cbNarrow",width<460);
   };
   const size=new w.ResizeObserver(fit);
   size.observe(id(d,"threadPaneHeaderBar")||anchor.parentElement);
   state.unload.push(()=>size.disconnect());
   fit();
   state.syncThreads=()=>{
    const disabled=!w.gDBView||!w.gFolder||w.gFolder.isServer||!w.sortController;
    if(b.disabled!==disabled)b.disabled=disabled;
    pressed(b,!b.disabled&&threaded());
   };
   state.syncThreads();
  }
  function styleCards(w,state){
   const tree=id(w.document,"threadTree");if(!tree)return;
   let frame;
   // Decorate only visible rows. Recycled rows must never retain another message's text.
   const {MailServices}=ChromeUtils.importESModule("resource:///modules/MailServices.sys.mjs");
   const {MsgHdrToMimeMessage}=ChromeUtils.importESModule("resource:///modules/gloda/MimeMessage.sys.mjs");
   const mine=new Set(Array.from(MailServices.accounts.allIdentities,i=>i.email?.toLowerCase()).filter(Boolean));
   const excerpts=new Map(),pending=new Set();
   let disposed=false;
   const clean=s=>s.split(/^(?:>|On .+ wrote:|W dniu .+ pisze:|-- ?$|Pozdrawiam(?: serdecznie)?[,! ]*$|Z poważaniem[,! ]*$)/im,1)[0].replace(/\s+/gu," ").trim().slice(0,200);
   function excerpt(hdr){
    const value=hdr.getStringProperty("preview");
    if(value)return clean(value);
    const key=hdr.folder.getUriForMsg(hdr)+"#"+hdr.messageId;
    if(excerpts.has(key))return excerpts.get(key);
    if(pending.has(key)||pending.size>=3||hdr.messageSize>2097152)return "";
    pending.add(key);
    const finish=(_,mime)=>{
     if(!pending.delete(key)||disposed)return;
     let value="";
     try{value=clean(mime?.coerceBodyToPlaintext(hdr.folder)||"");}catch{}
     if(excerpts.size>=300)excerpts.delete(excerpts.keys().next().value);
     excerpts.set(key,value);queue();
    };
    try{MsgHdrToMimeMessage(hdr,null,finish,false,{partsOnDemand:true,examineEncryptedParts:false});}
    catch{finish();}
    return "";
   }
   function clearThread(row){
    for(const k of ["cb-branch","cb-total","cb-own","cb-end"])row.removeAttribute(k);
    row.querySelector("[data-total]")?.removeAttribute("data-total");row.querySelector("[cb-preview]")?.removeAttribute("cb-preview");
   }
   const topic=s=>s.replace(/^(?:(?:re|odp|aw|sv)\s*:\s*)+/i,"").trim();
   // Virtual rows are reused. Only update metadata that actually changed.
   function syncText(el,key,value){
    if(!el)return;
    if(!value){if(el.hasAttribute(key))el.removeAttribute(key);}
    else if(el.getAttribute(key)!==value)el.setAttribute(key,value);
   }
   function decorate(view,row){
    const i=row.index;
    const reset=()=>{if(row.hasAttribute("cb-branch"))clearThread(row);};
    if(!view||!Number.isInteger(i)||i<0||i>=view.rowCount||!w.gViewWrapper?.showThreaded||w.gViewWrapper.showGroupedBySort)return reset();
    const child=view.getLevel(i)>0;
    if(!child&&!view.isContainer(i))return reset();
    const thread=view.getThreadContainingIndex(i);
    if(!thread||thread.numChildren<2)return reset();
    const hdr=view.getMsgHdrAt(i);
    if(!hdr)return reset();
    syncText(row,"cb-branch",child?"reply":"root");
    const count=!child&&o.counts;
    row.toggleAttribute("cb-total",!!count);
    syncText(row.querySelector(".subject-line"),"data-total",count?String(thread.numChildren):"");
    row.toggleAttribute("cb-end",child&&(i+1>=view.rowCount||!view.getLevel(i+1)));
    const email=MailServices.headerParser.extractHeaderAddressMailboxes(hdr.author).trim().toLowerCase();
    row.toggleAttribute("cb-own",mine.has(email));
    const label=row.querySelector(".subject-line>span,.thread-card-subject-container .subject");
    const root=label&&child&&o.excerpt&&thread.getChildHdrAt(0);
    syncText(label,"cb-preview",root&&topic(root.mime2DecodedSubject)===topic(hdr.mime2DecodedSubject)?excerpt(hdr):"");
   }
   // Count UTF-16 code units as well as entries: photos can be embedded data URLs.
   const photos=new Map();
   let photoChars=0;
   function photoFor(addr){
    if(!addr)return "";
    if(photos.has(addr)){
     const hit=photos.get(addr);
     photos.delete(addr);photos.set(addr,hit);
     return hit;
    }
    let url="";
    try{
     const uri=MailServices.ab.cardForEmailAddress(addr)?.photoURL;
     if(/^(file:|data:image\/(png|jpeg|webp);base64,)/i.test(uri||""))url=uri;
    }catch{}
    const limit=2*1024*1024,cost=addr.length+url.length;
    if(cost>limit)return url;
    while(photos.size>=500||photoChars+cost>limit){
     const key=photos.keys().next().value;
     photoChars-=key.length+photos.get(key).length;photos.delete(key);
    }
    photos.set(addr,url);photoChars+=cost;
    return url;
   }
   const rendered=new WeakMap();
   const expanded=new Set();
   // Only narrow a batch when the tree structure and view are stable.
   // Folder switches, sort, recycled rows, MIME completions and expansion
   // invalidate the entire visible window, never the entire mailbox.
   let full=true,lastView,lastCount;
   const dirty=new Set();
   state.listen(w,"folderURIChanged",()=>{expanded.clear();queue();});
   const refresh=()=>{
    frame=0;
    const view=w.gDBView;
    const all=full||lastView!==view||lastCount!==view?.rowCount||o.expandUnread;
    const changed=all?null:[...dirty].filter(row=>tree.contains(row));
    dirty.clear();full=false;lastView=view;lastCount=view?.rowCount;
    if(all)state.syncThreads?.();
    if(o.expandUnread&&view&&w.gViewWrapper?.showThreaded&&!w.gViewWrapper.showGroupedBySort){
     const rows=Array.from(tree.querySelectorAll('tr[is^="thread-"]')).reverse();
     for(const row of rows){
      const i=row.index;
      try{
       if(!Number.isInteger(i)||i<0||i>=view.rowCount||!view.isContainer(i))continue;
       const thread=view.getThreadContainingIndex(i);
       if(!thread?.numUnreadChildren||expanded.has(thread.threadKey))continue;
       expanded.add(thread.threadKey);
       if(!view.isContainerOpen(i))view.toggleOpenState(i);
      }catch{/* Rows can disappear during filtering. */}
     }
    }
    const rows=changed||tree.querySelectorAll("tr.table-layout,tr.card-layout");
    if(o.smartThreads)for(const row of rows){
     try{decorate(view,row);}catch{clearThread(row);}
    }
    for(const row of rows){
     if(!row.classList.contains("card-layout"))continue;
     const cell=row.querySelector(".card-container");
     if(!cell)continue;
     const dummy=row.dataset.properties?.split(" ").includes("dummy");
     const person=cell.querySelector(".sender");
     const sender=person?.textContent?.trim()||"";
     const last=rendered.get(cell);
     if(!last||last.sender!==sender||last.person!==person||last.dummy!==dummy||!cell.style.getPropertyValue("--cb-size")){
      rendered.set(cell,{sender,person,dummy});
      const parts=sender.match(/^(.+?)\s*<([^<>]+@[^<>]+)>$/);
      const alias=parts?.[1].trim();
      if(person&&parts&&((!o.showMail&&!alias.includes("@"))||alias===parts[2]))person.setAttribute("cb-label",alias);
      else person?.removeAttribute("cb-label");
      cell.style.setProperty("--cb-size",o.faceSize+"px");
      const photo=o.faces&&o.avatars&&!dummy?photoFor(parts?.[2]||sender):"";
      if(photo){
       cell.style.setProperty("--cb-photo","url("+JSON.stringify(photo)+")");cell.setAttribute("cb-photo","");
      }else{cell.style.removeProperty("--cb-photo");cell.removeAttribute("cb-photo");}
      const label=sender.split("<")[0].trim()||sender;
      const words=label.split("@")[0].split(/[\s._-]+/u).filter(Boolean);
      const initials=words.slice(0,2).map(s=>Array.from(s)[0]).join("").toUpperCase();
      const tone=Array.from(sender).reduce((h,c)=>(h*31+c.codePointAt(0))%359,0);
      if(o.avatars&&!dummy&&initials){
       cell.setAttribute("cb-face",initials);cell.style.setProperty("--cb-hue",tone);
      }else{cell.removeAttribute("cb-face");cell.style.removeProperty("--cb-hue");}
     }
     let text="";
     if(!dummy&&o.excerpt&&!o.compact&&!row.querySelector("[cb-preview]")){
      try{
       const hdr=w.gDBView.getMsgHdrAt(row.index);
       if(hdr)
        text=(hdr.getStringProperty("preview")||"").replace(/\s+/gu," ").slice(0,180);
      }catch{}
     }
     const line=cell.querySelector(".thread-card-dynamic-row");
     syncText(line,"cb-snippet",text);
    }
   };
   const queue=records=>{
    if(disposed)return;
    if(!Array.isArray(records))full=true;
    if(!full)for(const record of records){
     if(record.attributeName==="aria-expanded"||record.attributeName==="rows"||record.attributeName==="id"){
      full=true;break;
     }
     const node=record.target;
     const row=(node.nodeType===1?node:node.parentElement)?.closest("tr.table-layout,tr.card-layout");
     if(!row||!tree.contains(row)){full=true;break;}
     dirty.add(row);
    }
    if(!frame)frame=w.requestAnimationFrame(refresh);
   };
   tree.toggleAttribute("cb-no-tags",!o.cardTags);
   const watcher=new w.MutationObserver(queue);
   watcher.observe(tree,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:["data-properties","rows","aria-expanded","id"]});
   queue();
   state.unload.push(()=>{
    watcher.disconnect();if(frame)w.cancelAnimationFrame(frame);
    disposed=true;dirty.clear();lastView=null;pending.clear();excerpts.clear();photos.clear();photoChars=0;expanded.clear();
    tree.querySelectorAll("[cb-branch]").forEach(clearThread);
    tree.removeAttribute("cb-no-tags");
    for(const el of tree.querySelectorAll("[cb-label],.card-container")){
     el.removeAttribute("cb-label");el.removeAttribute("cb-photo");el.style.removeProperty("--cb-hue");el.style.removeProperty("--cb-size");el.style.removeProperty("--cb-photo");
    }
    for(const e of tree.querySelectorAll("[cb-face],[cb-snippet]")){
     e.removeAttribute("cb-face");e.removeAttribute("cb-snippet");e.style.removeProperty("--cb-hue");
    }
   });
  }
  function balanceColumns(w,state){
   const d=w.document,tree=id(d,"threadTree");
   if(!tree||o.balanceColumns===false)return;
   // Give free space to the subject until the user drags a column.
   const stop=()=>tree.removeAttribute("cb-balanced");
   tree.setAttribute("cb-balanced","true");
   state.unload.push(stop);
   state.listen(tree,"mousedown",event=>{
    if(event.button!==0||!event.target.closest?.("th hr")||!tree.hasAttribute("cb-balanced"))return;
    const cols=[...tree.querySelectorAll('th[data-resizable="true"]:not([hidden])')].map(c=>[c,c.offsetWidth]);
    for(const [c,width] of cols)if(width)c.style.setProperty("--"+c.id+"Splitter-width",width+"px");
    stop();
   },true);
   state.listen(tree,"column-resized",()=>{
    if(!tree.hasAttribute("cb-balanced")&&o.balanceColumns!==false){
     o.balanceColumns=false;emit({kind:"manualColumns"});
    }
   });
  }
  function darkText(w,state){
   const media=w.matchMedia("(prefers-color-scheme: dark)");
   const css="data:text/css;charset=utf-8,"+encodeURIComponent(`
    html,body,.moz-text-plain,.moz-text-flowed{background:#141d2a!important;color:#e7eefb!important;color-scheme:dark!important}
    a:any-link{color:#86caff!important}blockquote,span.moz-txt-citetags{color:#adc9ee!important;border-color:#638aba!important}
   `);
   let active;
   const clear=()=>{try{active?.removeSheetUsingURIString(css,1);}catch{}active=null;};
   const apply=()=>{
    clear();
    if(!o||o.theme==="light"||(o.theme==="system"&&!media.matches)||w.matchMedia("(forced-colors: active)").matches)return;
    const doc=id(w.document,"messagepane")?.contentDocument;
    if(!doc?.querySelector(".moz-text-plain,.moz-text-flowed")||doc.querySelector(".moz-text-html"))return;
    try{active=doc.defaultView.windowUtils;active.loadSheetUsingURIString(css,1);}catch{active=null;}
   };
   state.listen(w,"MsgLoaded",apply);state.listen(media,"change",apply);state.unload.push(clear);apply();
  }
  /*NOTES*/
  /*ATTACHMENTS*/
  function liveFilter(host,model){
   const {MailServices}=ChromeUtils.importESModule("resource:///modules/MailServices.sys.mjs");
   const {DBViewWrapper}=ChromeUtils.importESModule("resource:///modules/DBViewWrapper.sys.mjs");
   const pane=()=>id(host.document,"tabmail")?.currentAbout3Pane;
   const flags=Ci.nsMsgFolderFlags;
   function foldersFor(folder,scope){
    const folders=new Map();
    const walk=root=>{
     for(const f of root.subFolders){
      if(f.flags&(flags.Virtual|flags.Junk|flags.Trash))continue;
      if(f.canFileMessages||!(f.flags&flags.ImapNoselect))folders.set(f.URI,f);
      walk(f);
     }
    };
    for(const server of scope==="account"?[folder.server]:MailServices.accounts.allServers){
     if(server.hidden||!["imap","pop3","none","ews","exchange"].includes(server.type))continue;
     try{walk(server.rootFolder);}catch(e){console.warn("ShiftBird folder enumeration",e);}
    }
    return [...folders.values()];
   }
   let timer,active;
   const release=()=>{
    host.clearTimeout(timer);
    const old=active;active=null;
    if(!old||old.a.closed)return;
    const {a,f,folder,view}=old,q=a.quickFilterBar;
    if(a.gFolder!==folder||a.gViewWrapper!==view)return;
    const ours=q?.filterer===f&&f.filterValues.text?.text===old.value;
    if(ours)f.setFilterValue("text",old.before,true);
    if(old.multi){
     view.close({leavingFolder:false});
     a.gViewWrapper=new DBViewWrapper(old.listener);
     a.gViewWrapper.open(folder);
     a.threadPaneHeader.onFolderSelected();
    }
    if(ours||old.multi){q.reflectFiltererState();q.updateSearch();}
   };
   model.reset=()=>{
    release();model.text="";
    for(const doc of [host.document,pane()?.document])doc?.querySelectorAll(".cbSearchGroup .cbQuery").forEach(el=>el.value="");
   };
   model.preview=()=>{
    host.clearTimeout(timer);
    const a=pane(),folder=a?.gFolder,value=model.text.trim(),scope=model.scope;
    if(!value||!folder||folder.isServer||scope==="selected"){release();return;}
    timer=host.setTimeout(()=>{
     if(pane()!==a||a.gFolder!==folder){model.reset();return;}
     if(!a.gViewWrapper?.search)return;
     const q=a.quickFilterBar;let f=q?.filterer;
     if(!f)return;
     const multi=scope!=="folder";
     if(active&&(active.f!==f||active.multi!==multi||active.view!==a.gViewWrapper)){release();f=q.filterer;}
     try{
      const changed=!active||active.scope!==scope;
      const folders=multi&&changed?foldersFor(folder,scope):null;
      if(!active){
       const listener=a.gViewWrapper.listener;
       active={a,f,folder,before:f.filterValues.text,view:a.gViewWrapper,listener,multi};
       if(multi){
        a.gViewWrapper.close({leavingFolder:false});
        active.view=a.gViewWrapper=new DBViewWrapper(listener);
        active.view.openSearchView();
       }
      }
      active.value=value;active.scope=scope;
      const view=active.view;
      if(multi)view.beginViewUpdate();
      try{
       if(folders)view.searchFolders=folders;
       f.setFilterValue("text",{text:value,states:{sender:true,recipients:true,subject:true,body:false}},true);
       q.reflectFiltererState();q.updateSearch();
      }finally{if(multi)view.endViewUpdate();}
      if(multi){
       const label=scope==="all"?tr("Wszystkie skrzynki","All mailboxes"):folder.server.prettyName;
       a.threadPaneHeader.folderName.textContent=label;
       a.threadPaneHeader.folderName.title=label;
      }
     }catch(e){console.error("ShiftBird live search",e);release();}
    },200);
   };
   model.check=()=>{
    if(active&&(pane()!==active.a||active.a.gFolder!==active.folder||active.a.quickFilterBar?.filterer?.filterValues.text?.text!==active.value))model.reset();
    if(active?.multi&&active.a.gViewWrapper===active.view){
     const a=active.a,header=a.threadPaneHeader,count=a.gDBView?.numMsgsInView;
     if(Number.isInteger(count)&&a.document.l10n.getAttributes(header.folderCount).args?.count!==count)
      header.updateMessageCount(count);
    }
   };
   return release;
  }
  function makeSearch(d,host,model){
     const input=make(d,"input","cbQuery");
     input.placeholder=tr("Szukaj w poczcie…","Search mail…");input.type="search";input.maxLength=256;
     input.title=tr("Pisanie filtruje wybrany zakres. Enter otwiera wyszukiwanie, F7 otwiera kryteria.","Type to filter the selected scope. Enter opens search, F7 opens criteria.");
     const scope=make(d,"select","cbTabs cbScope");
     scope.title=tr("Zakres wyszukiwania","Search scope");scope.setAttribute("aria-label",scope.title);
     for(const [key,pl,en] of [["account","Bieżąca skrzynka","Current mailbox"],["folder","Bieżący folder","Current folder"],["all","Wszystkie skrzynki","All mailboxes"],["selected","Wybrane skrzynki…","Selected mailboxes…"]]){
      const option=make(d,"option","",tr(pl,en));option.value=key;scope.append(option);
     }
     const search=(advanced=false)=>{
      const folder=id(host.document,"tabmail")?.currentAbout3Pane?.gFolder;
      const f=folder?ext.folderManager.convert(folder):null;
      emit({kind:"search",query:input.value.trim(),scope:scope.value,account:f?.accountId,folder:f?.id,advanced});
     };
     const openAdvanced=()=>search(true);
     input.addEventListener("keydown",e=>{if(e.key==="Enter"&&!e.isComposing){e.preventDefault();search();}});
     const field=make(d,"div","cbSearchGroup");
     field.setAttribute("role","search");input.setAttribute("aria-label",tr("Szukaj w poczcie","Search mail"));
     const go=button(d,"search",tr("Szukaj teraz (Enter)","Search now (Enter)"),()=>search(),true);
     go.setAttribute("aria-keyshortcuts","Enter F7");
     const describe=()=>{
      const title=scope.value==="selected"?tr("Wybierz skrzynki (Enter)","Choose mailboxes (Enter)"):
       input.value.trim()?tr("Szukaj teraz (Enter)","Search now (Enter)"):tr("Otwórz wyszukiwarkę (Enter)","Open finder (Enter)");
      if(go.title!==title)go.title=title;
      if(go.getAttribute("aria-label")!==title)go.setAttribute("aria-label",title);
     };
     const sync=()=>{
      if(input.value!==model.text)input.value=model.text;
      if(scope.value!==model.scope)scope.value=model.scope;
      describe();
     };
     input.addEventListener("keydown",e=>{
      if(e.key==="Escape"&&!e.isComposing){e.preventDefault();input.value="";model.reset();describe();}
     });
     input.addEventListener("compositionend",()=>{remember();model.preview();});
     const remember=()=>{model.text=input.value;model.scope=scope.value;describe();};
     scope.addEventListener("change",()=>{remember();model.preview();if(scope.value==="selected")openAdvanced();});input.addEventListener("input",e=>{remember();if(!e.isComposing)model.preview();});sync();
     const box=make(d,"div","cbSearchBox");
     box.append(scope,input,go);
     field.append(box);
     return {field,sync,openAdvanced};
  }
  function positionSearch(w,st,a){
   const fallback=st.fallback;
   if(!fallback||o.integration==="native")return;
   if(st.titleSearch){if(fallback.field.hidden===!!a)fallback.field.hidden=!a;fallback.sync();return;}
   if(o.searchPlace==="bar"){fallback.sync();return;}
   let lower=false;
   if(a){
    const d=a.document,ps=docs.get(d),head=id(d,"threadPaneHeaderBar");
    const end=head?.querySelector(".list-header-bar-container-end");
    if(ps&&head&&end){
     if(!ps.find){
      const find=ps.find=makeSearch(d,w,st.findModel);
      find.field.hidden=true;
      end.before(ps.add(find.field));
      const observer=new a.ResizeObserver(()=>schedule(w));
      observer.observe(head);
      ps.unload.push(()=>observer.disconnect());
     }
     // Keep the native counts and quick-filter controls visible with large fonts.
     const counts=id(d,"threadPaneFolderCountContainer");
     const countsWidth=counts?[...counts.children].reduce((n,c)=>n+c.offsetWidth,0):0;
     const room=head.clientWidth-end.scrollWidth-countsWidth-130;
     lower=!!a.gFolder&&!a.gFolder.isServer&&!head.hidden&&head.clientWidth>=880&&head.clientHeight>0&&room>=325;
     if(lower){
      const size=Math.min(665,Math.round(head.clientWidth*.46),room)+"px";
      if(ps.find.field.style.flexBasis!==size)ps.find.field.style.flexBasis=size;
     }
     if(ps.find.field.hidden===lower)ps.find.field.hidden=!lower;
     if(lower)ps.find.sync();
    }
   }
   if(fallback.field.hidden!==lower)fallback.field.hidden=lower;
   if(!lower)fallback.sync();
  }
  function setupQuota(d,state){
   const panel=id(d,"quotaPanel"), label=id(d,"quotaLabel"), w=d.defaultView;
   if(!panel||!label)return;
   const tip=state.add(make(d,"div","cbQuotaTip"));
   tip.id="cbQuotaDetails";
   tip.setAttribute("role","tooltip");
   tip.hidden=true;
   const top=make(d,"div","cbQuotaRow"), percent=make(d,"strong");
   top.append(make(d,"b","",tr("Przydział IMAP","IMAP quota")),percent);
   const track=make(d,"div","cbQuotaTrack"), fill=make(d,"div");
   track.append(fill);
   const numbers=make(d,"div","cbQuotaRow"), used=make(d,"b"), limit=make(d,"b");
   for(const [name,value] of [[tr("Wykorzystano","Used"),used],[tr("Limit","Limit"),limit]]){
    const column=make(d,"div","cbQuotaAmount");
    column.append(make(d,"span","",name),value);
    numbers.append(column);
   }
   tip.append(top,track,numbers);
   d.body.append(tip);
   let nativeTitle="",hover=false,focus=false,off=false;
   const original=label.getAttribute("aria-describedby");
   function hide(){tip.hidden=true;}
   // Thunderbird can hide its meter below the display threshold or before
   // GETQUOTAROOT completes. Read only the active folder's cached response.
   const extra=state.add(make(d,"button","cbQuotaExtra"));
   extra.type="button";
   extra.hidden=true;
   extra.setAttribute("aria-describedby",tip.id);
   panel.after(extra);
   let cached=null,current=null,timer=0,attempt=0;
   const folder=()=>id(d,"tabmail")?.currentAbout3Pane?.gFolder;
   function readQuota(f){
    try{
     if(!f||f.isServer||f.server.type!=="imap")return null;
     const entries=f.QueryInterface(Ci.nsIMsgImapMailFolder).getQuota();
     let best=null;
     for(const q of entries){
      const size=Number(q.limit), n=Number(q.usage);
      if(!/STORAGE/i.test(q.name)||!Number.isFinite(size)||size<=0||!Number.isFinite(n)||n<0)continue;
      if(!best||n/size>best.n/best.size)best={n,size};
     }
     if(!best)return null;
     const format=k=>typeof MailUtils.formatFileSize==="function"?
      MailUtils.formatFileSize(k*1024):Cc["@mozilla.org/messenger;1"].createInstance(Ci.nsIMessenger).formatFileSize(k*1024);
     return {percent:Math.floor(100*best.n/best.size),usage:format(best.n),limit:format(best.size)};
    }catch{return null;}
   }
   function syncQuota(){
    w.clearTimeout(timer);
    const f=folder();
    if(current!==f){hover=focus=false;hide();}
    current=f;
    cached=panel.hidden?readQuota(f):null;
    extra.hidden=!cached;
    if(cached){
     const n=cached.percent;
     extra.textContent=o.lang==="en"?n+"% full":tr("Zajęte ","Used ")+n+"%";
     extra.style.setProperty("--cb-used",Math.min(n,100)+"%");
     extra.classList.toggle("warning",n>=Services.prefs.getIntPref("mail.quota.mainwindow_threshold.warning",80));
     extra.classList.toggle("critical",n>=Services.prefs.getIntPref("mail.quota.mainwindow_threshold.critical",95));
    }
    update();
    const delays=[250,650,1500,3000,6000,12000];
    if(panel.hidden&&f&&!f.isServer&&f.server.type==="imap"&&attempt<delays.length)
     timer=w.setTimeout(syncQuota,delays[attempt++]);
   }
   state.checkQuota=(force=false)=>{
    if(force||folder()!==current){attempt=0;syncQuota();}
   };
   state.listen(extra,"click",()=>{
    if(current===folder()&&cached)label.click();
    dismiss();
   });
   state.listen(extra,"mouseenter",()=>{hover=true;off=false;update();});
   state.listen(extra,"mouseleave",()=>{hover=false;update();});
   state.listen(extra,"focus",()=>{focus=extra.matches(":focus-visible");off=false;update();});
   state.listen(extra,"blur",()=>{focus=false;update();});
   state.unload.push(()=>w.clearTimeout(timer));
   function update(){
    const anchor=panel.hidden?extra:panel;
    const args=panel.hidden?cached:d.l10n?.getAttributes(label)?.args;
    if(!args||!Number.isFinite(args.percent)||args.usage==null||args.limit==null){
     hide();return;
    }
    if(label.title){
     nativeTitle=label.title;
     label.removeAttribute("title");
    }
    label.setAttribute("aria-describedby",[original,tip.id].filter(Boolean).join(" "));
    percent.textContent=args.percent+"%";
    fill.style.width=Math.max(0,Math.min(100,args.percent))+"%";
    used.textContent=String(args.usage);
    limit.textContent=String(args.limit);
    tip.classList.toggle("warning",anchor.classList.contains(panel.hidden?"warning":"alert-warning"));
    tip.classList.toggle("critical",anchor.classList.contains(panel.hidden?"critical":"alert-critical"));
    if(off||(!hover&&!focus)||anchor.hidden)return hide();
    const r=anchor.getBoundingClientRect();
    if(!r.width||!r.height)return hide();
    tip.hidden=false;
    tip.style.right=Math.max(10,Math.min(w.innerWidth-r.right,w.innerWidth-tip.offsetWidth-10))+"px";
    tip.style.bottom=Math.max(8,Math.min(w.innerHeight-r.top+7,w.innerHeight-tip.offsetHeight-8))+"px";
   }
   const observer=new w.MutationObserver(()=>state.checkQuota(true));
   observer.observe(panel,{attributes:true,attributeFilter:["hidden","class"]});
   observer.observe(label,{attributes:true,attributeFilter:["title","data-l10n-args"]});
   state.listen(panel,"mouseenter",()=>{hover=true;off=false;update();});
   state.listen(panel,"mouseleave",()=>{hover=false;update();});
   state.listen(label,"focus",()=>{focus=label.matches(":focus-visible");off=false;update();});
   state.listen(label,"blur",()=>{focus=false;update();});
   const dismiss=()=>{off=true;hide();};
   state.listen(label,"click",dismiss);
   state.listen(w,"blur",dismiss);
   state.listen(w,"resize",()=>{if(!tip.hidden)update();});
   state.listen(w,"keydown",e=>{if(e.key==="Escape"&&!tip.hidden)dismiss();});
   state.unload.push(()=>{
    observer.disconnect();
    if(nativeTitle&&!label.title)label.title=nativeTitle;
    if(original===null)label.removeAttribute("aria-describedby");
    else label.setAttribute("aria-describedby",original);
   });
   state.checkQuota(true);
  }
  function setupRuleEditor(d,state){
   const terms=id(d,"searchTermList"), actions=id(d,"filterActionList");
   const mode=id(d,"booleanAndGroup"), settings=id(d,"applyFiltersSettings");
   if(!terms||!actions||!mode||!settings)return;
   const accept=d.querySelector("dialog")?.getButton("accept");
   if(accept){
    const previous=accept.label;
    accept.label=tr("Zapisz regułę","Save rule");
    state.unload.push(()=>{accept.label=previous;});
   }
   function heading(target,n,text){
    const row=state.add(make(d,"div","cbRuleStep"));
    const count=make(d,"span","cbStepCount");
    row.append(make(d,"span","cbStepNumber",String(n)),make(d,"strong","",text),count);
    target.before(row);
    return count;
   }
   heading(settings,1,tr("Kiedy uruchamiać regułę?","When to run"));
   const conditions=heading(mode,2,tr("Warunki","Conditions"));
   const effects=heading(actions,3,tr("Działania","Actions"));
   const warning=state.add(make(d,"div","cbAllWarning",tr(
    "Ta reguła obejmie wszystkie wiadomości. Sprawdź działania przed zapisaniem.",
    "This rule applies to every message. Review the actions before saving.")));
   warning.setAttribute("role","status");
   id(d,"searchTermBox").before(warning);
   function refreshEditor(){
    const all=mode.value==="matchAll";
    for(const radio of mode.children)radio.toggleAttribute("cb-active",radio===mode.selectedItem);
    warning.hidden=!all;
    conditions.textContent=all?"":String(terms.querySelectorAll("richlistitem").length);
    effects.textContent=String(actions.querySelectorAll("richlistitem").length);
   }
   const obs=new d.defaultView.MutationObserver(refreshEditor);
   for(const list of [terms,actions])obs.observe(list,{childList:true});
   obs.observe(mode,{attributes:true,attributeFilter:["value","disabled"]});
   state.listen(mode,"command",refreshEditor);
   state.listen(mode,"select",refreshEditor);
   state.unload.push(()=>{obs.disconnect();for(const r of mode.children)r.removeAttribute("cb-active");});
   refreshEditor();
  }
  function setupRules(d,state){
   const list=id(d,"filterList"), search=id(d,"searchBox"), side=id(d,"filterActionButtons");
   if(!list||!search||!side||!id(d,"activeColumn"))return;
   const node=(name,text)=>state.add(make(d,"div",name,text));
   const heading=node("cbRulesTitle",tr("Reguły wiadomości","Message rules"));
   const count=node("cbRulesCount");
   heading.append(count);
   id(d,"filterHeader").before(heading);
   id(d,"activeColumn").before(node("cbRuleAction",tr("Działanie","Action")));
   id(d,"newButton").before(node("cbRuleGroup",tr("Reguła","Rule")));
   id(d,"reorderTopButton").before(node("cbRuleGroup",tr("Kolejność","Order")));
   const empty=node("cbRulesEmpty"), title=make(d,"strong"), hint=make(d,"span");
   const icon=button(d,"filters","",()=>{},true).querySelector("svg");
   if(icon)empty.append(icon);
   empty.append(title,hint);
   empty.setAttribute("role","status");
   list.before(empty);
   const A=Ci.nsMsgFilterAction;
   const labels=new Map([
    [A.MoveToFolder,tr("Przenieś","Move")],[A.CopyToFolder,tr("Kopiuj","Copy")],
    [A.MarkRead,tr("Oznacz jako przeczytaną","Mark as read")],
    [A.MarkUnread,tr("Oznacz jako nieprzeczytaną","Mark as unread")],
    [A.MarkFlagged,tr("Dodaj gwiazdkę","Star")],[A.Delete,tr("Usuń","Delete")],
    [A.AddTag,tr("Dodaj etykietę","Add tag")],[A.Forward,tr("Przekaż","Forward")],
    [A.Reply,tr("Odpowiedz","Reply")],[A.StopExecution,tr("Zatrzymaj filtrowanie","Stop filtering")]
   ]);
   function summary(filter){
    try{
     if(!filter?.actionCount)return "—";
     const action=filter.getActionAt(0);
     let text=labels.get(action.type)||tr("Inne działanie","Other action");
     if(action.type===A.MoveToFolder||action.type===A.CopyToFolder){
      const folder=MailUtils.getExistingFolder(action.targetFolderUri);
      const name=folder?.localizedName||folder?.name||folder?.prettyName;
      if(name)text+=" → "+name;
     }
     return text+(filter.actionCount>1?"  +"+(filter.actionCount-1):"");
    }catch{return "—";}
   }
   function sync(){
    const rows=list.querySelectorAll("richlistitem");
    const order=new Map(), filters=d.defaultView.gCurrentFilterList;
    if(search.value.trim()&&filters){
     for(let i=0;i<filters.filterCount;i++)order.set(filters.getFilterAt(i),i+1);
    }
    let active=0,position=0;
    for(const row of rows){
     position++;
     row.setAttribute("cb-order",order.get(row._filter)||position);
     row.setAttribute("cb-summary",summary(row._filter));
     if(row.querySelector("checkbox")?.checked)active++;
    }
    count.textContent=tr("Włączone","Enabled")+"  "+active+" / "+rows.length;
    empty.hidden=!!rows.length;
    const filtered=!!search.value.trim();
    title.textContent=filtered?tr("Brak wyników","No matches"):tr("Brak reguł dla tego konta","No rules for this account");
    hint.textContent=filtered?tr("Zmień lub wyczyść nazwę filtra.","Change or clear the search."):
     tr("Kliknij „Nowy”, aby automatycznie sortować wiadomości.","Choose New to sort incoming messages automatically.");
   }
   const observer=new d.defaultView.MutationObserver(sync);
   observer.observe(list,{childList:true,subtree:true,attributes:true,attributeFilter:["label","checked","aria-checked","value"]});
   state.listen(search,"input",sync);
   state.unload.push(()=>{
    observer.disconnect();
    for(const row of list.querySelectorAll("[cb-summary]")){
     row.removeAttribute("cb-summary");
     row.removeAttribute("cb-order");
    }
   });
   sync();
  }
  function templateSelect(d,input){
    const w=d.defaultView;
    const quick=make(d,"select","cbTabs cbQuickTemplate");
    quick.title=tr("Wstaw szablon jako tekst","Insert template as text");
    quick.append(make(d,"option","",tr("Szablony…","Templates…")));
    const quickList=[...o.snippets].sort((a,b)=>Number(b.pinned)-Number(a.pinned));
    for(const s of quickList)quick.append(make(d,"option","",(s.pinned?"★ ":"")+s.title));
    quick.append(make(d,"option","",tr("Zarządzaj…","Manage…")));
    quick.onchange=()=>{
     const s=quickList[quick.selectedIndex-1];quick.selectedIndex=0;
     if(!s){emit({kind:"templates"});return;}
     if(/\{(imie|nazwisko|email|firma)\}/.test(s.body)&&!w.confirm(tr("W szybkiej odpowiedzi trzeba ręcznie uzupełnić zmienne odbiorcy. Kontynuować?","Recipient variables require manual completion here. Continue?")))return;
     const value=s.body.replaceAll("{data}",new Date().toLocaleDateString(o.lang));
     if(o.confirmTemplate&&!w.confirm(tr("Wstaw szablon?","Insert template?")+"\n\n"+value.slice(0,2000)))return;
     const at=o.atCursor===false?input.value.length:input.selectionEnd;
     input.setRangeText(value,at,at,"end");
     input.dispatchEvent(new w.Event("input",{bubbles:true}));input.focus();emit({kind:"usedTemplate",id:s.id});
    };
    return quick;
  }
  /*THREAD*/
  function styleSummary(d,pane){
   if(!d||d.documentURI!=="chrome://messenger/content/multimessageview.xhtml"||docs.has(d))return;
   const list=id(d,"messageList");if(!list||o.threadView==="native")return;
   const state=setupDoc(d,"summary"),w=d.defaultView;
   installThread(d,pane,state,list);
   const update=()=>{
    for(const row of list.children){
     const author=row.querySelector(".author"),primary=row.querySelector(".primary");
     if(!author||!primary)continue;
     const text=author.textContent.trim();
     const parts=text.match(/^(.+?)\s*<([^<>]+@[^<>]+)>$/);
     if(parts&&!o.showMail&&(!parts[1].includes("@")||parts[1]===parts[2])){
      author.setAttribute("cb-name",parts[1]);author.title=text;
     }
     if(primary.localName==="span"&&!primary.hasAttribute("tabindex")){
      primary.tabIndex=0;primary.setAttribute("role","button");primary.setAttribute("cb-interactive","");
     }
    }
   };
   const observer=new w.MutationObserver(update);
   observer.observe(list,{childList:true,subtree:true,characterData:true});
   state.listen(list,"keydown",e=>{
    if((e.key==="Enter"||e.key===" ")&&e.target.hasAttribute("cb-interactive")){e.preventDefault();e.target.click();}
   });
   state.listen(list,"click",e=>{
    if(e.button||e.target.closest(".primary,.tags,.star,button,a")||!w.getSelection().isCollapsed)return;
    e.target.closest("li")?.querySelector(".primary")?.click();
   });
   state.unload.push(()=>{
    observer.disconnect();
    for(const node of list.querySelectorAll("[cb-interactive]"))for(const name of ["role","tabindex","cb-interactive"])node.removeAttribute(name);
    for(const node of list.querySelectorAll("[cb-name]")){node.removeAttribute("cb-name");node.removeAttribute("title");}
   });
   update();
  }
  function setupDoc(d,kind){
   if(docs.has(d))return docs.get(d);
   const w=d.defaultView,root=d.documentElement;
   const state={kind,nodes:[],unload:[],add(x){this.nodes.push(x);return x;},
    listen(x,name,fn,capture=false){x.addEventListener(name,fn,capture);this.unload.push(()=>x.removeEventListener(name,fn,capture));}};
   docs.set(d,state);
   for(const [key,value] of Object.entries({"native-tools":o.integration==="native","legacy-tools":o.integration==="legacy",
    "full-main":o.replaceMain&&o.showTools,"full-reader":o.replaceReader,"full-compose":o.replaceCompose,
    "keep-ext":o.keepExtensions,"dedup":o.hideDuplicates,"own-header":o.replaceHeader,
    nostripe:!o.stripe,nolines:!o.lines,nocount:!o.counts,notools:!o.showTools,nomenu:!o.showMenu,nofolder:!o.showFolder,tight:o.spacing})){
    root.toggleAttribute("cb-"+key,!!value);state.unload.push(()=>root.removeAttribute("cb-"+key));
   }
   root.setAttribute("cb-theme",o.theme);root.setAttribute("cb-window",kind);
   const style=state.add(make(d,"style","",CSS));
   (d.head||root).append(style);
   if(kind==="rules")setupRules(d,state);
   if(kind==="ruleEditor")setupRuleEditor(d,state);
   const key=w.browsingContext.id;
   const top=w.browsingContext.topChromeWindow||w;
   const update=()=>schedule(top);
   const watch=(el,options)=>{
    if(!el)return;
    const obs=new w.MutationObserver(update);obs.observe(el,options);
    state.unload.push(()=>obs.disconnect());
   };
   state.listen(w,"unload",e=>{if(e.target===d){if(kind==="reader")reading.delete(key);release(d);}});
   if(kind==="main"||kind==="reader"){
    const primary=kind==="main";
    state.listen(w,"load",e=>{
     if(["about:3pane","about:message"].includes(e.target?.documentURI))update();
    },true);
    state.listen(w,"aboutMessageLoaded",update,true);
    const bar=state.add(make(d,"div","cbBar"));bar.id="cbBar";
    const keys=primary?o.buttons:["prev","next","reply","all","forward","archive","delete","print"];
    const names={...o.names,prev:tr("Poprzednia","Previous"),next:tr("Następna","Next")};
    for(const k of keys)if(names[k])bar.append(k==="fileTo"?filingButton(d,state,()=>id(d,"tabmail").currentAbout3Pane):button(d,k,names[k],()=>execute(w,k),!o.labels));
    bar.append(make(d,"div","cbSpace"));
    if(primary){
     const brand=state.add(make(d,"div","cbBrand"));
     const logo=make(d,"img");logo.src=ext.rootURI.resolve("shiftbird-96.png");logo.width=23;
     state.title=make(d,"span");brand.append(logo,state.title);
     if(o.integration!=="native")id(d,"unifiedToolbarContent")?.before(brand);
     setupQuota(d,state);
     state.stats=state.add(make(d,"span","cbStats"));id(d,"status-bar")?.append(state.stats);
     const ab=id(d,"addressBookButton");
     if(ab&&o.integration!=="native")state.listen(ab,"click",e=>{if(!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&e.button===0){e.preventDefault();e.stopImmediatePropagation();execute(w,"contacts");}},true);
     state.findModel={text:"",scope:"account"};
     state.unload.push(liveFilter(w,state.findModel));
     const fallback=state.fallback=makeSearch(d,w,state.findModel);
     if(o.integration!=="native"&&o.searchPlace==="top"&&id(d,"unifiedToolbarContent")){
      state.titleSearch=true;
      id(d,"unifiedToolbarContent").before(state.add(fallback.field));
     }else bar.append(fallback.field);
     state.advanced=()=>emit({kind:"search",focusOnly:true});
     layoutMenus(w,state,bar);
     const select=make(d,"select","cbTabs");select.title=tr("Okno","Window");select.setAttribute("aria-label",select.title);
     select.addEventListener("change",()=>{const tm=id(d,"tabmail");tm.switchToTab(tm.tabInfo[+select.value]);});
     bar.append(select);state.select=select;
     id(d,"titlebar").append(bar);
     const get=bar.querySelector('[data-action="get"]');
     if(get)bindGet(w,state,get);
     const menu=d.createXULElement("menu"),popup=d.createXULElement("menupopup");
     menu.setAttribute("label",select.title);menu.append(popup);
     popup.addEventListener("popupshowing",()=>{
      popup.replaceChildren();
      const tm=id(d,"tabmail");
      for(const tab of tm.tabInfo){
       const item=d.createXULElement("menuitem");item.setAttribute("label",tab.title||tab.mode.name);
       item.addEventListener("command",()=>tm.switchToTab(tab));popup.append(item);
      }
     });
     id(d,"mail-menubar")?.append(state.add(menu));
     for(const event of ["TabSelect","TabOpen","TabClose","TabMove","TabAttrModified"])
      state.listen(id(d,"tabmail"),event,update,true);
     watch(id(d,"tabmail-tabs"),{subtree:true,attributes:true,attributeFilter:["label","selected"]});
    }else{
     state.count=make(d,"span","cbCount");bar.append(state.count);
     id(d,"mail-toolbox").after(bar);
    }
    bar.append(button(d,"settings",tr("Ustawienia ShiftBird","ShiftBird settings"),()=>emit({kind:"settings"}),true));
    if(primary){
     // Measure the visible controls after flex has sized the search box.
     // A hidden Get button has a zero rectangle when switching tabs.
     const fit=()=>{
      if(!bar.isConnected||!bar.clientWidth)return;
      bar.removeAttribute("cb-fit");
      for(const size of ["tight","short","icons","small"]){
       if(bar.scrollWidth<=bar.clientWidth+1)break;
       bar.setAttribute("cb-fit",size);
      }
     };
     state.fitBar=fit;
     const observer=new w.ResizeObserver(fit);
     observer.observe(bar);observer.observe(state.select);
     const visibility=new w.MutationObserver(fit);
     visibility.observe(root,{attributes:true,attributeFilter:["cb-mail"]});
     visibility.observe(state.fallback.field,{attributes:true,attributeFilter:["hidden"]});
     visibility.observe(state.select,{attributes:true,attributeFilter:["hidden"]});
     state.unload.push(()=>{observer.disconnect();visibility.disconnect();});
     fit();
    }
    state.listen(w,"keydown",e=>{
     if(e.key!=="F7"&&e.key!=="Escape")return;
     if([...docs.keys()].some(doc=>doc.defaultView?.browsingContext?.topChromeWindow===w&&doc.querySelector(".cbNoteEditor[open]")))return;
     if(e.key==="F7"&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!e.shiftKey){
      e.preventDefault();e.stopImmediatePropagation();if(primary)state.advanced();else emit({kind:"search"});
     }
     if(e.key==="Escape"&&!e.defaultPrevented){
      const browser=primary?id(d,"tabmail")?.currentAbout3Pane?.messageBrowser:id(d,"messageBrowser");
      const message=browser?.contentDocument;
      const popup=message?.querySelector(".cbViewWrap > :popover-open,.cbDateInfo:popover-open");
      if(popup){
       e.preventDefault();e.stopImmediatePropagation();
       popup.hidePopover();
       popup.parentElement.firstElementChild.focus({preventScroll:true});
       return;
      }
      if(message?.activeElement?.matches("textarea,input,select,[contenteditable=true]"))return;
      if(docs.get(message)?.escapeFiles?.()){e.preventDefault();e.stopImmediatePropagation();return;}
     }
     if(!primary&&e.key==="Escape"&&!e.defaultPrevented&&!e.target.closest?.("input,textarea,select")&&!d.querySelector('[panelopen="true"],[open="true"]')){
      e.preventDefault();w.close();
     }
    },true);
   }else if(kind==="pane"){
    const summary=w.multiMessageBrowser;
    if(summary){
     const apply=()=>styleSummary(summary.contentDocument,w);
     state.listen(summary,"load",apply,true);apply();
    }
    if((o.integration==="legacy"||o.showTools&&o.hideDuplicates)&&o.buttons.includes("new"))root.setAttribute("cb-has-compose","true");
    id(d,"folderPaneHeaderBar")?.append(state.add(make(d,"span","cbFolderTitle",tr("Foldery","Folders"))));
    bindPaneLayout(w,state);
    if(w.paneLayout?.messagePaneSplitter)for(const e of ["splitter-expanded","splitter-collapsed"])state.listen(w.paneLayout.messagePaneSplitter,e,update);
    notePane(w,state);threadSwitch(w,state);
    columnWidths(w,state);balanceColumns(w,state);styleCards(w,state);
    bindReader(w,state,top);
    state.listen(w,"folderURIChanged",()=>{
     if(id(top.document,"tabmail")?.currentAbout3Pane===w)docs.get(top.document)?.checkQuota?.(true);
     update();
    });
    state.listen(w,"pageshow",update);
    state.listen(w,"select",update,true);
    state.listen(w,"command",update,true);
    state.listen(w,"click",update,true);
    watch(id(d,"threadPaneFolderCountContainer"),{subtree:true,childList:true,characterData:true});
    watch(id(d,"quickFilterBarContainer"),{subtree:true,attributes:true,attributeFilter:["aria-pressed","pressed","checked"]});
    watch(id(d,"messageBrowser"),{attributes:true,attributeFilter:["hidden"]});
    const filters=state.add(make(d,"div","cbStrip"));
    for(const [k,pl,en] of [["clear","Wszystkie","All"],["unread","Nieprzeczytane","Unread"],["starred","Oflagowane","Starred"],["attachment","Z załącznikami","Attachments"]])
     filters.append(button(d,k,tr(pl,en),()=>{
      const live=docs.get(top.document)?.findModel;
      if(k==="clear")live?.reset();
      const q=w.quickFilterBar,f=q.filterer,previousText=f.filterValues.text;f.clear();
      if(k!=="clear"&&live?.text.trim())f.setFilterValue("text",{...previousText,text:live.text.trim(),states:{sender:true,recipients:true,subject:true,body:false}},true);f.visible=k!=="clear";
      for(const key of ["unread","starred","attachment","addrBook"]){
       const v=key===k?true:null;f.setFilterValue(key,v);q.updateFiltersSettings(key,v);
      }
      const box=id(d,"qfb-qs-textbox");if(box?.overrideSearchTerm)box.overrideSearchTerm("");
      q.reflectFiltererState();q.updateSearch();update();
     },false,{clear:"filterAll",unread:"filterUnread",starred:"filterStar",attachment:"paperclip"}[k]));
    id(d,"threadPane").append(filters);state.filters=filters;
   }else if(kind==="message"){
    if(o.replaceHeader)try{setupHeader(w,state);}catch(e){console.error("ShiftBird header",e);}
    try{installFiles(w,state,top);}catch(e){console.error("ShiftBird attachments",e);}
    noteReader(w,state);
    if(state.headerActions)routeHeader(w,state,id(d,"messageHeader"),top);
    if(o.darkText)darkText(w,state);
    if(o.quotes){
     let active;
     const css="data:text/css,"+encodeURIComponent('blockquote[type="cite"],.moz-cite-prefix{display:none!important}');
     const clear=()=>{try{active?.removeSheetUsingURIString(css,1);}catch{}active=null;};
     const apply=()=>{clear();try{active=id(d,"messagepane").contentWindow.windowUtils;active.loadSheetUsingURIString(css,1);}catch{}};
     state.listen(w,"MsgLoaded",apply);state.unload.push(clear);apply();
    }
    if(!o.quick)return state;
    const row=state.add(make(d,"div","cbQuick")),input=make(d,"textarea","cbDraft");
    input.rows=3;input.placeholder=tr("Napisz szybką odpowiedź…   Ctrl+Enter otwiera edytor","Write a quick reply…   Ctrl+Enter opens the editor");
    input.setAttribute("aria-label",tr("Szybka odpowiedź","Quick reply"));
    let openReply;
    const toggle=button(d,"reply",tr("Szybka odpowiedź","Quick reply"),()=>expand(true));
    const actions=make(d,"div","cbQuickActions");
    // The header observes visibility changes to measure its toolbar.
    // Reassigning hidden on an already hidden review button can trigger
    // a new layout pass even when switching between two empty drafts.
    const visibility=(el,hidden)=>{if(el.hidden!==hidden)el.hidden=hidden;};
    const review=()=>visibility(openReply,row.hidden||!input.value.trim());
    const caption=toggle.querySelector("span");
    const expand=on=>{
     visibility(toggle,on);
     if(toggle.getAttribute("aria-expanded")!==String(on))toggle.setAttribute("aria-expanded",String(on));
     visibility(actions,!on);visibility(input,!on);
     const label=tr("Szybka odpowiedź","Quick reply")+(input.value?tr(" · szkic"," · draft"):"");
     if(caption.textContent!==label)caption.textContent=label;
     if(on)input.focus();
    };
    expand(false);
    const sync=()=>{
     const uri=w.gMessageURI;
     const pending=requests.size>0&&[...requests.values()].some(r=>r.uri===uri);
     if(openReply.disabled!==pending)openReply.disabled=pending;
     for(const b of actions.querySelectorAll("button"))if(b.disabled!==pending)b.disabled=pending;
     visibility(row,!uri||!w.gMessage?.folder);
     if(state.uri!==uri){
      state.uri=uri;
      const text=drafts.get(uri)||"";
      if(input.value!==text)input.value=text;
      expand(false);
     }
     review();
    };
    state.sync=sync;state.listen(w,"MsgLoaded",()=>{sync();update();});
    state.listen(w,"MsgLoading",()=>{visibility(row,true);review();});
    state.listen(input,"focus",sync);
    input.addEventListener("input",()=>{if(input.value){drafts.set(state.uri,input.value);if(drafts.size>50)drafts.delete(drafts.keys().next().value);}else drafts.delete(state.uri);review();});
    const reply=(mode="sender")=>{
     if(openReply.disabled)return;
     if(state.uri!==w.gMessageURI||!w.gMessage){warn(top,missing());return;}
     const request=++serial;
     try{
      const h=ext.messageManager.convert(w.gMessage);
      if(!h||!fire||mail(h.id).messageId!==w.gMessage.messageId)throw Error("CB_MISSING");
      requests.set(request,{mode,win:top,uri:state.uri,text:input.value});
      openReply.disabled=true;sync();
      Promise.resolve(emit({kind:"reply",mode,request,id:h.id,text:input.value})).catch(()=>done(request,false));
     }catch{if(requests.has(request))done(request,false);else warn(top,missing());}
    };
    input.addEventListener("keydown",e=>{
     if(e.key==="Enter"&&(e.ctrlKey||e.metaKey)){e.preventDefault();reply();}
     e.stopPropagation();
    });
    openReply=button(d,"reply",tr("Otwórz odpowiedź","Review reply"),()=>reply());
    state.add(openReply);openReply.classList.add("cbHeaderAction","cbReview");
    openReply.setAttribute("aria-keyshortcuts","Control+Enter Meta+Enter");
    if(state.headerActions)state.headerActions.firstElementChild.after(openReply);
    else if(o.replaceHeader)(id(d,"messageHeader")||id(d,"messagepane").parentElement).prepend(openReply);
    actions.append(button(d,"reply",tr("Otwórz w edytorze","Open in editor"),()=>reply()),
     button(d,"all",tr("Odpowiedz wszystkim","Reply all"),()=>reply("all")),
     button(d,"attach",tr("Dodaj załącznik…","Attach file…"),()=>reply("attach")),
     button(d,"collapse",tr("Zwiń","Collapse"),()=>{expand(false);toggle.focus();}));
    const quick=templateSelect(d,input);
    actions.prepend(quick);
    row.append(toggle,input,actions);state.collapse=()=>expand(false);
    id(d,"attachmentView").after(row);sync();
   }else if(kind==="compose"){
    const bar=id(d,"composeToolbar2"),box=id(d,"composeContentBox");
    if(!bar||!box)return state;
    // Window-local user sheet, separate from the MIME document and undo history.
    let removeSheet=()=>{},editorDark=null;
    const systemDark=w.matchMedia("(prefers-color-scheme: dark)");
    const isDark=()=>editorDark??(o.theme==="dark"||(o.theme==="system"&&systemDark.matches));
    const theme=button(d,"sun","",()=>{
     editorDark=!isDark();paintEditor();
    },true);
    function paintEditor(){
     removeSheet();
     const frame=id(d,"messageEditor"),view=frame?.contentWindow;
     if(!view||!frame.contentDocument?.body)return;
     const dark=isDark();
     const bg=dark?"#141d2a":"#fff",ink=dark?"#e7eefb":"#172337";
     theme.title=dark?tr("Przełącz edytor na jasny motyw","Switch editor to light mode"):tr("Przełącz edytor na ciemny motyw","Switch editor to dark mode");
     theme.setAttribute("aria-label",theme.title);
     theme.querySelector("path").setAttribute("d",dark?glyphs.sun[1]:"M21 13A9 9 0 0 1 11 3a9 9 0 1 0 10 10Z");
     const rules=`
       html { color-scheme:${dark?"dark":"light"}!important; background-color:${bg} !important; color:${ink}; }
       body:not([bgcolor]):not([style*="background"]) {background-color:${bg}!important}
       body:not([text]):not([style*="color"]):not([bgcolor]):not([style*="background"]) {color:${ink}!important}
       body {margin:16px 21px!important}
     `;
     try{
      const utils=view.windowUtils,uri="data:text/css;charset=utf-8,"+encodeURIComponent(rules);
      utils.loadSheetUsingURIString(uri,utils.USER_SHEET);
      removeSheet=()=>{try{utils.removeSheetUsingURIString(uri,utils.USER_SHEET);}catch{}};
     }catch(e){console.warn("ShiftBird editor style",e);}
    }
    state.unload.push(()=>removeSheet());
    state.listen(w,"compose-editor-ready",paintEditor);
    state.listen(id(d,"messageEditor"),"load",paintEditor,true);
    state.listen(systemDark,"change",paintEditor);
    paintEditor();
    const label=tr("Szablony","Templates");
    const panel=state.add(make(d,"aside","cbTemplates"));
    panel.hidden=true;panel.id="cbTemplates";panel.setAttribute("aria-label",label);box.append(panel);
    const head=make(d,"div","cbTemplateHead");
    const close=()=>{panel.hidden=true;pressed(toggle,false);toggle.setAttribute("aria-expanded","false");w.GetCurrentEditorElement()?.focus();};
    const toggle=button(d,"templates",label,()=>{
     if(!panel.hidden){close();return;}
     panel.hidden=false;pressed(toggle,true);toggle.setAttribute("aria-expanded","true");
     query.value="";render();query.focus();
    });
    toggle.setAttribute("aria-controls",panel.id);toggle.setAttribute("aria-expanded","false");
    const signature=button(d,"signature",tr("Podpis","Signature"),()=>{
     const editor=w.GetCurrentEditorElement();
     const sig=editor.contentDocument.querySelector(".moz-signature:not(blockquote *)");
     if(!sig){w.goDoCommand("cmd_account");return;}
     editor.focus();editor.contentWindow.getSelection().collapse(sig,sig.childNodes.length);
     sig.scrollIntoView({block:"nearest"});
    });
    signature.title=tr("Przejdź do podpisu lub skonfiguruj go w ustawieniach konta","Go to signature or configure it in account settings");
    const saveDraft=button(d,"saveDraft",tr("Zapisz szkic","Save draft"),()=>w.goDoCommand("cmd_saveAsDraft"));
    const command=id(d,"cmd_saveAsDraft");
    if(command){
     const sync=()=>{saveDraft.disabled=command.getAttribute("disabled")==="true";};
     const obs=new w.MutationObserver(sync);obs.observe(command,{attributes:true,attributeFilter:["disabled"]});
     state.unload.push(()=>obs.disconnect());sync();
    }
    // Preserve the native split menu and its shortcut unless we provide its replacement.
    const save=o.replaceCompose||!id(d,"button-save")?[saveDraft]:[];
    for(const b of [...save,toggle,signature,...(o.ai?[aiButton(d,state,"write")]:[]),theme]){
     b.setAttribute("skipintoolbarset","true");b.classList.add("cbComposeAction");bar.append(state.add(b));
    }
    const exit=button(d,"closeTemplates","×",close);
    exit.title=tr("Zamknij (Esc)","Close (Esc)");exit.setAttribute("aria-label",exit.title);
    head.append(make(d,"strong","",label),exit);
    const pinned=make(d,"div"),results=make(d,"div","cbTemplateList"),query=make(d,"input","cbQuery");
    query.type="search";query.placeholder=tr("Szukaj w nazwie i treści…","Search name and text…");
    query.setAttribute("aria-label",query.placeholder);
    const manage=button(d,"settings",tr("Zarządzaj szablonami","Manage templates"),()=>emit({kind:"templates"}));
    panel.append(head,pinned,query,results,manage);
    const title=s=>make(d,"div","cbTemplateLabel",s);
    const render=()=>{
     const q=query.value.toLowerCase().trim();
     const list=o.snippets.filter(s=>(!s.account||s.account===id(d,"msgIdentity")?.getAttribute("accountkey"))&&(!q||[s.title,s.body,s.category].some(x=>x.toLowerCase().includes(q))));
     const add=(target,s)=>{
      const item=make(d,"button","cbTemplateItem");item.type="button";item.title=s.body;
      item.append(make(d,"strong","",(s.pinned?"★  ":"")+s.title),make(d,"span","",s.body.slice(0,200)));
      item.onclick=()=>{
       const ed=w.GetCurrentEditor();
       if(!ed||ed.readonly||w.gWindowLocked)return;
       try{if(fillTemplate(w,s))close();}catch(e){w.alert(String(e));}
      };
      target.append(item);
     };
     pinned.replaceChildren();results.replaceChildren();
     const stars=list.filter(s=>s.pinned);
     if(!q&&stars.length){
      pinned.append(title(tr("Przypięte","Pinned")));for(const s of stars)add(pinned,s);
     }
     pinned.hidden=!pinned.childElementCount;
     const visible=q?list:list.filter(s=>!s.pinned);
     if(visible.length){
      results.append(title(q?tr("Wyniki","Results"):stars.length?tr("Pozostałe szablony","Other templates"):label));
      for(const s of visible)add(results,s);
     }else if(!list.length)results.append(make(d,"p","",q?tr("Brak wyników.","No matches."):tr("Dodaj pierwszy szablon w ustawieniach poniżej.","Add your first template using the button below.")));
    };
    const identity=id(d,"msgIdentity");
    if(identity){
     const isDuplicate=item=>{
      if(!item)return false;
      const addr=(item.value||"").match(/<([^<>]+)>\s*$/)?.[1]||item.value||"";
      return !!addr&&addr.trim().toLowerCase()===(item.getAttribute("description")||"").trim().toLowerCase();
     };
     const fix=()=>{
      for(const item of identity.querySelectorAll("menuitem"))item.toggleAttribute("cb-repeat",isDuplicate(item));
      identity.toggleAttribute("cb-repeat",isDuplicate(identity.selectedItem));
      if(!panel.hidden)render();
     };
     const observer=new w.MutationObserver(fix);
     observer.observe(identity,{childList:true,subtree:true,attributes:true,attributeFilter:["label","value","description","selected","accountkey"]});
     state.listen(identity,"command",fix);
     state.unload.push(()=>{observer.disconnect();identity.removeAttribute("cb-repeat");for(const item of identity.querySelectorAll("[cb-repeat]"))item.removeAttribute("cb-repeat");});
     fix();
    }
    query.oninput=render;
    query.onkeydown=e=>{
     if(e.isComposing||e.ctrlKey||e.altKey||e.metaKey)return;
     const first=panel.querySelector(".cbTemplateItem");
     if(e.key==="Enter"||e.key==="ArrowDown"){
      e.preventDefault();e.stopPropagation();
      if(e.key==="Enter")first?.click();else first?.focus();
     }
    };
    state.listen(w,"keydown",e=>{
     if(panel.hidden||e.isComposing)return;
     if(e.key==="Escape"){e.preventDefault();e.stopPropagation();close();}
     else if(panel.contains(e.target)&&e.target.classList.contains("cbTemplateItem")&&["ArrowUp","ArrowDown"].includes(e.key)){
      e.preventDefault();const items=[...panel.querySelectorAll(".cbTemplateItem")];
      (items[items.indexOf(e.target)+(e.key==="ArrowDown"?1:-1)]||query).focus();
     }
    },true);

   }
   return state;
  }
  function fillTemplate(w,s){
   const d=w.document,ed=w.GetCurrentEditor(),subject=id(d,"msgSubject");
   const pill=d.querySelector("#toAddrContainer mail-address-pill");
   const addr=pill?.emailAddress||"";
   let name=pill?.displayName||"",company="";
   if(addr){
    try{
     const {MailServices}=ChromeUtils.importESModule("resource:///modules/MailServices.sys.mjs");
     const card=MailServices.ab.cardForEmailAddress(addr);
     if(card){name=card.displayName||name;company=card.getProperty("Company","");}
    }catch{}
   }
   const pieces=name.includes("@")?[]:name.trim().split(/\s+/);
   const data={imie:pieces[0],nazwisko:pieces.slice(1).join(" "),email:addr,data:new Date().toLocaleDateString(o.lang),firma:company};
   const lookup=(t,html=false)=>t.replace(/\{(imie|nazwisko|email|data|firma)\}/g,(token,key)=>{
    const value=data[key]||token;
    return html?value.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;"):value;
   });
   const text=lookup(s.body),sub=lookup(s.subject);
   if(/\{(imie|nazwisko|email|data|firma)\}/.test(text+(s.whole?sub:""))&&!w.confirm(tr("Nie wszystkie zmienne mają wartość. Wstawić z oznaczeniami do uzupełnienia?","Some variables are missing. Insert with placeholders?")))return false;
   if(o.confirmTemplate&&!w.confirm(tr("Wstaw szablon?","Insert template?")+"\n\n"+text.slice(0,2000)))return false;
   w.GetCurrentEditorElement().focus();
   if(o.atCursor===false){const body=w.GetCurrentEditorElement().contentDocument.body;ed.selection.collapse(body,body.childNodes.length);}
   if(!ed.selection.isCollapsed)ed.selection.collapseToEnd();
   if(s.format==="html"&&w.gMsgCompose?.composeHTML)ed.QueryInterface(Ci.nsIHTMLEditor).insertHTML(lookup(s.html,true));
   else ed.insertText(text);
   if(s.whole&&sub&&subject&&!subject.value.trim()){subject.value=sub;subject.dispatchEvent(new w.Event("input",{bubbles:true}));}
   w.gContentChanged=true;
   emit({kind:"usedTemplate",id:s.id});return true;
  }
  function paste(w,text){
   const ed=w.GetCurrentEditor();if(!ed)throw Error("Editor unavailable");
   w.GetCurrentEditorElement().focus();
   ed.insertText(text);w.gContentChanged=true;
  }
  function release(d){
   const state=docs.get(d);if(!state)return;
   docs.delete(d);
   for(const fn of state.unload)try{fn();}catch{}
   for(const n of state.nodes)try{n.remove();}catch{}
   try{
    for(const k of ["cb-theme","cb-window","cb-hide-tabs","cb-mail","cb-settings","cb-addons","cb-no-spaces","cb-has-compose"])d.documentElement.removeAttribute(k);
   }catch{}
  }
  function attachMessage(b){
   const d=b?.contentDocument;
   if(d?.documentURI==="about:message"&&id(d,"attachmentView")){const s=setupDoc(d,"message");s.fileChanged?.();s.sync?.();}
  }
  function refresh(w){
   const d=w.document;if(w.closed||d.readyState!=="complete")return;
   const kind=type(w);
   if(kind==="mail:3pane"){
    const tm=id(d,"tabmail");if(!tm?.currentTabInfo)return;
    const s=setupDoc(d,"main"),a=tm.currentAbout3Pane;
    const root=d.documentElement;
    if(a)lastMail.set(tm,a);
    const uri=tm.currentTabInfo.browser?.currentURI?.spec||"";
    const settings=uri.split("#")[0]===ext.baseURI.resolve("options.html");
    root.toggleAttribute("cb-hide-tabs",!settings&&(o.tabs==="never"||(o.tabs==="auto"&&tm.tabInfo.length===1)));
    root.toggleAttribute("cb-mail",!!a);
    root.toggleAttribute("cb-settings",settings);
    root.toggleAttribute("cb-addons",settings||uri.startsWith("about:addons"));
    s.checkQuota?.();
    if(a)s.updateAccount?.();
    root.toggleAttribute("cb-no-spaces",!!a&&!!o.hideSpaces);
    const title=settings?tm.currentTabInfo.title:(a?.gFolder?.name||tm.currentTabInfo.title||"Mail")+"   –   ShiftBird";
    if(s.title&&s.title.textContent!==title)s.title.textContent=title;
    if(s.stats){
     const f=a?.gFolder;
     const total=f&&!f.isServer?f.getTotalMessages(false):-1;
     const unread=total>=0?f.getNumUnread(false):-1;
     const key=total+"/"+unread;
     if(s.stats.dataset.counts!==key){
      s.stats.dataset.counts=key;
      s.stats.replaceChildren();
      if(total>=0){
       const count=(label,n,cls)=>{
        const item=make(d,"span",cls,label);
        item.append(make(d,"b","",n.toLocaleString(o.lang)));
        s.stats.append(item);
       };
       count(tr("Wiadomości: ","Messages: "),total,"cbTotal");
       if(unread>=0)count(tr("Nieprzeczytane: ","Unread: "),unread,unread?"cbUnread":"");
      }
     }
    }
    const list=tm.tabInfo.map(t=>t.title||t.mode.name);
    if(s.select&&s.labels!==JSON.stringify(list)){
     s.labels=JSON.stringify(list);s.select.replaceChildren();
     list.forEach((v,i)=>{const opt=make(d,"option","",v);opt.value=i;s.select.append(opt);});
    }
    if(s.select){
     const hidden=!o.tabSwitcher||list.length<2;
     if(s.select.hidden!==hidden)s.select.hidden=hidden;
     const i=tm.tabInfo.indexOf(tm.currentTabInfo);
     if(s.select.selectedIndex!==i&&d.activeElement!==s.select)s.select.selectedIndex=i;
     const caption=list[s.select.selectedIndex]||list[i]||tr("Okno","Window");
     if(s.select.title!==caption)s.select.title=caption;
    }
    if(!a||a.document?.readyState!=="complete")positionSearch(w,s,null);
    if(a?.document?.readyState==="complete"&&id(a.document,"threadPane")){
     const pane=setupDoc(a.document,"pane");
     syncPane(a.document,pane);pane.syncThreads?.();
     s.findModel?.check?.();positionSearch(w,s,a);routeActions(w,s,a);
     const f=a.quickFilterBar?.filterer?.filterValues||{};
     for(const b of pane.filters.children)pressed(b,b.dataset.action==="clear"?!f.unread&&!f.starred&&!f.attachment:!!f[b.dataset.action]);
     attachMessage(a.messageBrowser);styleSummary(a.multiMessageBrowser?.contentDocument,a);
    }
   }else if(kind==="mail:messageWindow"){
    const state=setupDoc(d,"reader"),r=reading.get(w.browsingContext.id);
    if(r&&state.count&&(state.index!==r.index||state.resultSet!==r.ids)){
     state.index=r.index;state.resultSet=r.ids;
     state.count.textContent=(r.index+1)+" / "+r.ids.length;
     for(const k of ["prev","next"])id(d,"cbBar").querySelector('[data-action="'+k+'"]').disabled=k==="prev"?r.index===0:r.index===r.ids.length-1;
    }
    attachMessage(id(d,"messageBrowser"));
   }else if(kind==="msgcompose")setupDoc(d,"compose");
   else if(kind==="mailnews:filtereditor")setupDoc(d,"ruleEditor");
   else if(kind==="mailnews:filterlist")setupDoc(d,"rules");
   else if(d.documentURI==="chrome://messenger/content/addressbook/aboutAddressBook.xhtml")setupDoc(d,"tool");
  }
  // One initial enumeration. Coalesce bursts of UI events by chrome window.
  function schedule(win){
   if(!o||!win||win.closed||queued.has(win))return;
   const handle=win.setTimeout(()=>{
    queued.delete(win);
    if(!o||win.closed)return;
    try{refresh(win);}catch(e){console.error("ShiftBird refresh",e);}
   },0);
   queued.set(win,handle);
  }
  function connect(win){
   if(!win||win.closed||waiting.has(win))return;
   if(win.document.readyState==="complete"&&win.document.documentURI!=="about:blank"){schedule(win);return;}
   const ready=e=>{
    if(e.target!==win.document||win.document.documentURI==="about:blank")return;
    detach();schedule(win);
   };
   const detach=()=>{
    waiting.delete(win);win.removeEventListener("load",ready,true);win.removeEventListener("unload",gone);
   };
   const gone=()=>{if(win.closed)detach();};
   waiting.set(win,detach);win.addEventListener("load",ready,true);win.addEventListener("unload",gone);
  }
  const observer={observe(win,topic){
   if(topic==="domwindowopened")connect(win);
   if(topic==="domwindowclosed"){waiting.get(win)?.();queued.delete(win);}
   if(topic==="mail-startup-done")schedule(win);
  }};
  function start(){
   Services.prefs.addObserver(panePref,layoutObserver);Services.ww.registerNotification(observer);Services.obs.addObserver(observer,"mail-startup-done");watching=true;
   for(const win of Services.wm.getEnumerator(null))connect(win);
  }
  function stop(){
   if(watching){
    Services.prefs.removeObserver(panePref,layoutObserver);Services.ww.unregisterNotification(observer);Services.obs.removeObserver(observer,"mail-startup-done");watching=false;
   }
   for(const off of [...waiting.values()])try{off();}catch{}
   waiting.clear();
   for(const [w,h] of queued)try{w.clearTimeout(h);}catch{}
   queued.clear();
   for(const d of [...docs.keys()])release(d);
  }
  const cleanup=()=>{
   o=null;
   for(const [d,st] of docs){
    if(st.kind==="pane"&&originals.has(d)){
     try{d.defaultView.paneLayout.messagePaneSplitter.isCollapsed=originals.get(d);}catch{}
    }
   }
   for(const entry of [...loading.values()])try{entry.release();}catch{}
   owner.layout=null;stop();unregisterNotes();applyPrefs();drafts.clear();loading.clear();reading.clear();owner.updateReader=null;requests.clear();};
  /*SEARCH_MATCH*/
  // Evaluate conditions against the local folder database in bounded slices.
  // Leave unsupported folders to messages.query instead of assuming missing bodies are empty.
  let cursor;
  function* scanFolders(q){
   const {getFolder}=ChromeUtils.importESModule("resource:///modules/ExtensionAccounts.sys.mjs");
   const {parseEncodedAddrHeader}=ChromeUtils.importESModule("resource:///modules/ExtensionMessages.sys.mjs");
   const bodyRule=([k])=>k==="body"||k==="fullText";
   const rules=q.conditions.slice().sort((a,b)=>Number(bodyRule(a))-Number(bodyRule(b)));
   const needsBody=rules.some(bodyRule);
   for(const id of q.ids){
    const sessions=new Map();
    try{
     const {folder}=getFolder(id);
     if(folder.isServer)continue;
     if(folder.getFlag(Ci.nsMsgFolderFlags.Virtual)||needsBody&&!["imap","pop3","none"].includes(folder.server.type)){
      yield {retry:id};continue;
     }
     const meta=ext.folderManager.convert(folder);
     const db=folder.msgDatabase;
     const bodyMatches=(hdr,text)=>{
      if(folder.server.type==="imap"&&!(hdr.flags&Ci.nsMsgMessageFlags.Offline))throw Error("uncached");
      let session=sessions.get(text);
      if(!session){
       session=Cc["@mozilla.org/messenger/searchSession;1"].createInstance(Ci.nsIMsgSearchSession);
       session.addScopeTerm(Ci.nsMsgSearchScope.offlineMail,folder);
       const term=session.createTerm();
       term.attrib=Ci.nsMsgSearchAttrib.Body;
       term.op=Ci.nsMsgSearchOp.Contains;
       const value=term.value;value.attrib=term.attrib;value.str=text;term.value=value;
       session.appendTerm(term);sessions.set(text,session);
      }
      return session.MatchHdr(hdr,db);
     };
     for(const hdr of folder.messages){
      const date=hdr.dateInSeconds*1000;
      if(date<q.from||date>q.to||q.unread&&hdr.isRead||q.flagged&&!hdr.isFlagged){yield null;continue;}
      const h={};
      const check=([field,term,op="contains"])=>{
       if(field==="body")return bodyMatches(hdr,term)!==(op==="notContains");
       const all=field==="fullText",rec=field==="recipients"||all;
       if(all||field==="subject")h.subject??=hdr.mime2DecodedSubject;
       if(all||field==="author")h.author??=parseEncodedAddrHeader(hdr.author)[0]||"";
       if(rec||field==="to")h.recipients??=parseEncodedAddrHeader(hdr.recipients,false);
       if(rec||field==="cc")h.ccList??=parseEncodedAddrHeader(hdr.ccList,false);
       if(rec||field==="bcc")h.bccList??=parseEncodedAddrHeader(hdr.bccList,false);
       if(all)return (matchesHeader(h,field,"contains",term)||bodyMatches(hdr,term))!==(op==="notContains");
       return matchesHeader(h,field,op,term);
      };
      if(rules.length&&!(q.and?rules.every(check):rules.some(check))){yield null;continue;}
      const msgId=ext.messageManager._messageTracker?.getId?.(hdr)??ext.messageManager.convert(hdr).id;
      yield {id:msgId,author:h.author??parseEncodedAddrHeader(hdr.author)[0]??"",subject:h.subject??hdr.mime2DecodedSubject,read:hdr.isRead,flagged:hdr.isFlagged,date,folder:{id,name:meta.name,path:meta.path}};
     }
    }catch{yield {retry:id};}
    finally{for(const session of sessions.values())session.clearScopes();}
    yield null;
   }
  }
  function scanPage(input){
   if(input){
    cursor?.return();cursor=null;
    if(input==="stop")return "";
    cursor=scanFolders(JSON.parse(input));
   }
   const end=Date.now()+22,hits=[],retry=[];

   while(cursor&&hits.length<300){
    const {value,done}=cursor.next();
    if(done){cursor=null;break;}
    if(value?.retry)retry.push(value.retry);
    else if(value)hits.push(value);
    if(Date.now()>=end)break;
   }
   return JSON.stringify({hits,retry,done:!cursor});
  }
  context.callOnClose({close(){cursor?.return();cursor=null;}});
  return {classicBird:{
   async searchPage(input){return scanPage(input);},
   async nativeImport(){const w=main();if(!w)throw Error("Open Thunderbird");w.focus();await w.toImport("addressBook");},
   async nativeContacts(){const w=main();if(!w)throw Error("Open Thunderbird");w.focus();w.openTab("addressBookTab");},
   onAction:new ExtensionCommon.EventManager({context,name:"classicBird.onAction",register(cb){fire=cb;return ()=>{fire=null;};}}).api(),
   async protect(open,value){
    const tag="ShiftBird/private/v1/";
    try{
     const sdr=Cc["@mozilla.org/security/sdr;1"].getService(Ci.nsISecretDecoderRing);
     // SDR takes octets. JSON escapes preserve non-ASCII and surrogate pairs.
     if(!open)return sdr.encryptString(tag+value.replace(/[^\x00-\x7f]/g,c=>"\\u"+c.charCodeAt(0).toString(16).padStart(4,"0")));
     const raw=sdr.decryptString(value);
     if(raw.startsWith(tag))return raw.slice(tag.length);
    }catch{}
    throw new ExtensionUtils.ExtensionError("ShiftBird storage locked");
   },
   async configure(json){
    const first=!o;
    owner.cleanup=cleanup;owner.updateReader=schedule;
    stop();unregisterNotes();o=JSON.parse(json);
    if(first)for(const [k,v] of o.privateNotes||[])notes.set(k,v);
    delete o.privateNotes;
    registerNotes();
    if(first){
     const saved=o.rememberLayout?o.layoutChoice:null;
     lastSide=saved?.lastSide==="right"?"right":"bottom";
     mode=layouts.includes(saved?.mode)?saved.mode:"bottom";
    }
    if(o.nativeLayout){
     const pane=activePane()?.paneLayout;
     lastSide=Services.prefs.getIntPref(panePref,0)===2?"right":"bottom";
     mode=pane?.messagePaneSplitter?.isCollapsed?"window":lastSide;
    }
    owner.layout=(k,data)=>{
     if(k==="diagnose")return diagnoseToolbars();
     if(k==="columns"||k==="saveColumns")return columnSettings(activePane(),k==="columns"?null:data);
     if(k==="folder"){
      const f=activePane()?.gFolder;
      return f&&!f.isServer?JSON.stringify([f.URI,f.name]):"";
     }
     if(k==="current")return mode;
     if(k==="view")return Services.prefs.getIntPref("mail.threadpane.listview",0)===1?"table":"cards";
     if(k==="density")return Services.prefs.getIntPref("mail.uidensity",1)===0?"compact":"standard";
     if(["date","thread","flat"].includes(k)){
      const a=activePane();
      return setGrouping(a,k);
     }
     return applyLayout(k,false,false,true);
    };
    applyPrefs();applyLayout(mode,false);start();
   },
   async layout(k,data){
    if(k==="customHeader")return Services.xulStore.hasValue("chrome://messenger/content/messenger.xhtml","messageHeader","layout")?"yes":"no";
    return owner.layout?.(k,data)??"bottom";
   },
   async open(ids,index){
    const w=openOne(mail(ids[index]));const key=w.browsingContext.id;
    reading.set(key,{ids,index});owner.updateReader?.(w);
   },
   async show(id){MailUtils.displayMessageInFolderTab(mail(id));},
   async aiResult(json){const r=JSON.parse(json);aiPanels.get(r.id)?.(r);},
   async finishNote(key,ok){finishNote(key,ok);},
   async finishReply(request,tab){
    const rec=requests.get(request);
    if(!rec)return;
    try{
     if(tab<0)throw Error("No compose window");
     if(rec.text)paste(ext.tabManager.get(tab).nativeTab,rec.text+"\n\n");
     done(request,true);
     if(rec.mode==="attach"){
      const compose=ext.tabManager.get(tab).nativeTab;
      compose.setTimeout(()=>compose.goDoCommand("cmd_attachFile"),0);
     }
    }catch{done(request,false);}
   }
  }};
 }
 onShutdown(){this.cleanup?.();}
};
