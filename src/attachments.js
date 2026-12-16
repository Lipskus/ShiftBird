  // Runs only in Thunderbird's about:message document, never in the e-mail body.
  let listMode=false;
  function installFiles(w,state,top){
   const d=w.document,root=d.documentElement,body=id(d,"messagepane"),native=id(d,"attachmentView");
   if(!body||!native)return;
   const box=state.add(make(d,"section","cbFiles")),header=make(d,"div","cbFilesHead");
   const list=make(d,"div","cbFileList"),stage=state.add(make(d,"div","cbStage"));
   const info=make(d,"span","cbFileInfo"),menu=state.add(make(d,"div","cbFileMenu"));
   const actions=make(d,"div","cbStageTools"),view=make(d,"div","cbStageView");
   const selected=new Set(),inline=new Set();
   let showInline=false,scan=null,thumbTimer=0;
   const indices=()=>files.map((_,i)=>i).filter(i=>inline.has(i)===showInline);
   const name=(x,i)=>{
    const ext=imageType(x);
    return ext&&/^(?:part|część)\s+\d+(?:\.\d+)+$/i.test(x.name)?
      tr("Obraz ","Image ")+(i+1)+"."+ext:x.name;
   };
   const imageType=x=>({"image/png":"png","image/jpeg":"jpg","image/gif":"gif","image/webp":"webp","image/bmp":"bmp","image/avif":"avif"})[x.contentType.toLowerCase()]||"";
   let files=[],uri="",revision=0,active=-1,original=false,busy=false;
   const valid=()=>!!uri&&uri===w.gMessageURI&&docs.get(d)===state;
   const current=x=>valid()&&x?.uri===uri&&w.currentAttachments.includes(x)&&x.hasFile&&x.isAllowedURL;
   const error=()=>warn(top,tr("Nie udało się wykonać operacji na załączniku. Użyj panelu Thunderbirda.","Attachment action failed. Try the Thunderbird panel."));
   const btn=(name,label,fn)=>button(d,name,label,()=>{menu.hidden=true;Promise.resolve().then(fn).catch(error);});
   function close(){
    revision++;active=-1;stage.hidden=true;root.removeAttribute("cb-preview");

    actions.replaceChildren();view.replaceChildren();
    for(const n of list.children)n.removeAttribute("data-active");
   }
   function nativeView(){
    root.toggleAttribute("cb-files",!original&&!box.hidden);
    list.hidden=original;toggle.textContent=original?"ShiftBird":"Thunderbird";
    sync();
    close();
   }
   function sync(){
    const ids=indices(),n=selected.size,count=files.length-inline.size;
    const known=ids.every(i=>Number.isFinite(files[i].size)&&files[i].size>=0);
    const total=known&&ids.length?" · "+size(ids.reduce((v,i)=>v+files[i].size,0)):"";
    info.textContent=(showInline?tr("Grafiki w treści","Inline images"):tr("Załączniki","Attachments"))+" ("+ids.length+")"+total;
    info.hidden=!ids.length;
    group.hidden=original||!inline.size;
    group.textContent=showInline?(count?tr("← Załączniki","← Attachments")+" ("+count+")":tr("▴ Zwiń","▴ Collapse")):tr("▸ Grafiki w treści","▸ Inline images")+" ("+inline.size+")";
    group.setAttribute("aria-expanded",String(showInline));
    group.disabled=busy;
    list.hidden=original||!ids.length;
    header.toggleAttribute("data-selected",n>0);
    saveSelected.dataset.count=String(n);
    layout.dataset.rows=String(listMode);
    list.classList.toggle("cbRows",listMode);
    layout.textContent=listMode?tr("Kafelki","Tiles"):tr("Lista","List");
    selectAll.textContent=n===ids.length?tr("Odznacz","Deselect"):tr("Zaznacz wszystkie","Select all");
    for(const b of [layout,selectAll,saveSelected,saveAll])b.hidden=original||!ids.length;
    saveSelected.disabled=!n||busy;saveAll.disabled=busy;
    saveSelected.textContent=tr("Zapisz wybrane","Save selected")+(n?" ("+n+")":"");
    for(const b of [selectAll,saveSelected,layout,group,toggle]){b.title=b.textContent;b.setAttribute("aria-label",b.textContent);}
    for(const [i,node] of [...list.children].entries()){
     node.firstChild.checked=selected.has(i);
     node.hidden=inline.has(i)!==showInline;
    }
   }
   const toggle=btn("original","Thunderbird",()=>{original=!original;nativeView();});
   const saveSelected=btn("saveSelected","",()=>save([...selected]));
   const saveAll=btn("saveAll",tr("Zapisz wszystkie","Save all"),()=>save(indices()));
   const selectAll=btn("selectAll","",()=>{
    const ids=indices();
    if(selected.size===ids.length)selected.clear();else ids.forEach(i=>selected.add(i));sync();
   });
   const group=btn("inlineImages","",()=>{close();selected.clear();showInline=!showInline;sync();list.scrollTop=list.scrollLeft=0;});
   const layout=btn("fileLayout","",()=>{listMode=!listMode;sync();});
   header.append(info,group,layout,selectAll,saveSelected,saveAll,toggle);
   box.append(header,list);stage.append(actions,view);box.hidden=stage.hidden=menu.hidden=true;
   body.after(stage);native.before(box);d.body.append(menu);
   state.escapeFiles=()=>{
    if(!menu.hidden){menu.hidden=true;return true;}
    if(stage.hidden)return false;
    const target=list.children[active]?.lastChild;close();target?.focus();return true;
   };
   function size(n){
    if(n<0||!Number.isFinite(n))return "—";
    const k=n<1024?0:n<1048576?1:2;
    return (n/1024**k).toLocaleString(o.lang,{maximumFractionDigits:1})+" "+["B","KB","MB"][k];
   }
   // Explicit selection is required before fetching any file for preview.
   function format(x){
    const type=x.contentType.toLowerCase(),suffix=x.name.split(".").pop().toLowerCase();
    if(x.isExternalAttachment||!/^((imap|mailbox|news)s?):/i.test(x.url))return "";
    if(imageType(x)&&name(x,0)!==x.name&&["jpg","png"].includes(imageType(x)))return imageType(x);
    return ({"application/pdf":["pdf"],"text/plain":["txt"],"image/jpeg":["jpg","jpeg"],"image/png":["png"]})[type]?.includes(suffix)?suffix:"";
   }
   async function preview(i){
    const x=files[i];if(!current(x))return;
    close();active=i;const seq=revision;
    const live=()=>seq===revision&&current(x);
    list.children[i].dataset.active="true";stage.hidden=false;root.setAttribute("cb-preview","true");
    const title=make(d,"strong","cbPreviewName",name(x,i));title.title=x.name;
    actions.append(btn("back",tr("← Wiadomość","← Message"),close),title,
      btn("openFile",tr("Otwórz","Open"),()=>open(i)),btn("saveFile",tr("Zapisz jako…","Save as…"),()=>save([i])));
    const fmt=format(x);
    if(!fmt){view.textContent=tr("Brak podglądu tego formatu. Możesz otworzyć lub zapisać plik.","Preview unavailable for this format. Open or save the file.");return;}
    const limit=fmt==="txt"?2*1024*1024:20*1024*1024;
    const tooBig=tr("Plik przekracza limit podglądu. Możesz go zapisać.","File exceeds preview limit. Save it instead.");
    if(x.size>limit){view.textContent=tooBig;return;}
    view.textContent=tr("Wczytywanie…","Loading…");
    try{
     const bytes=new Uint8Array(await x.fetchAttachment());
     if(!live())return;
     if(bytes.length>limit){view.textContent=tooBig;return;}
     if(!bytes.length)throw Error();
     if(fmt==="txt"){
      const text=new w.TextDecoder("utf-8").decode(bytes);
      view.replaceChildren(make(d,"pre","cbPlain",text));return;
     }
     if(fmt==="pdf"){
      if(!new w.TextDecoder().decode(bytes.subarray(0,1024)).includes("%PDF-")||Services.prefs.getBoolPref("pdfjs.disabled",false))throw Error();
      const url=new w.URL(x.url);
      if(!url.searchParams.get("part"))throw Error();
      // Older MIME readers require the literal slash in the type parameter.
      const source=url.searchParams.has("type")?url.href:url.href+"&type=application/pdf";
      const b=d.createXULElement("browser");
      for(const [key,value] of Object.entries({type:"content",maychangeremoteness:"true",messagemanagergroup:"single-page",disablehistory:"true",flex:"1"}))b.setAttribute(key,value);
      b.classList.add("cbPdf");view.replaceChildren(b);
      // Embedded PDF.js has no tab or tab-specific find bar.
      if(!b.getTabBrowser?.())b.getTabBrowser=()=>({getTabForBrowser:()=>b,getCachedFindBar:()=>null});
      const {MailE10SUtils}=ChromeUtils.importESModule("resource:///modules/MailE10SUtils.sys.mjs");
      MailE10SUtils.loadURI(b,source);
      return;
     }
     const ok=fmt==="png"?[137,80,78,71,13,10,26,10].every((v,k)=>bytes[k]===v):bytes[0]===255&&bytes[1]===216&&bytes[2]===255;
     if(!ok)throw Error();
     const bitmap=await w.createImageBitmap(new w.Blob([bytes],{type:x.contentType}));
     try{
      if(!live())return;
      const img=make(d,"canvas","cbImage");
      img.setAttribute("role","img");img.setAttribute("aria-label",x.name);
      const scale=Math.min(1,4096/Math.max(bitmap.width,bitmap.height));
      img.width=Math.max(1,Math.round(bitmap.width*scale));img.height=Math.max(1,Math.round(bitmap.height*scale));
      img.getContext("2d").drawImage(bitmap,0,0,img.width,img.height);
      view.replaceChildren(img);thumbnail(i,img);
     }finally{bitmap.close();}
    }catch{
     if(live())view.textContent=tr("Nie można wyświetlić pliku. Wróć do wiadomości lub zapisz załącznik.","Cannot display this file. Return to the message or save the attachment.");
    }
   }
   async function open(i){
    const x=files[i];if(!current(x))return;
    // For PDF handled internally, keep the same pane. External and ask actions stay native.
    if(format(x)==="pdf"){
     const handler=Cc["@mozilla.org/mime;1"].getService(Ci.nsIMIMEService).getFromTypeAndExtension("application/pdf","pdf");
     if(!handler.alwaysAskBeforeHandling&&handler.preferredAction===Ci.nsIHandlerInfo.handleInternally){
      if(active!==i)await preview(i);return;
     }
    }
    await x.open(top.browsingContext);
   }
   async function chooseDirectory(){
    const fp=Cc["@mozilla.org/filepicker;1"].createInstance(Ci.nsIFilePicker);
    fp.init(top.browsingContext,tr("Zapisz załączniki","Save attachments"),Ci.nsIFilePicker.modeGetFolder);
    const result=await new Promise(resolve=>fp.open(resolve));
    return result===Ci.nsIFilePicker.returnCancel?null:fp.file;
   }
   async function save(indices){
    const group=indices.map(i=>files[i]);
    if(busy||!group.length||!group.every(current))return;
    busy=true;sync();
    try{
     if(group.length===1){await group[0].save(top.browsingContext);return;}
     const directory=await chooseDirectory();if(!directory)return;
     const {DownloadPaths}=ChromeUtils.importESModule("resource://gre/modules/DownloadPaths.sys.mjs");
     let count=0;
     for(const x of group){
      if(!current(x))break;
      const file=directory.clone();
      const name=DownloadPaths.sanitize(x.name).replace(/[\u202a-\u202e\u2066-\u2069]/g,"_");
      file.append(!name||/^\.+$/.test(name)?"attachment":name);
      file.createUnique(Ci.nsIFile.NORMAL_FILE_TYPE,0o600);
      try{await x.saveToFile(file.path);count++;}
      catch(e){if(file.exists()&&!file.fileSize)file.remove(false);throw e;}
     }
     if(count!==group.length)warn(top,tr("Przerwano zapis po zmianie wiadomości. Zapisano ","Message changed. Saved ")+count+" / "+group.length);
    }finally{busy=false;if(valid())sync();}
   }
   function context(e,i){
    e.preventDefault();e.stopPropagation();
    menu.replaceChildren(btn("preview",tr("Podgląd","Preview"),()=>preview(i)),btn("openFile",tr("Otwórz","Open"),()=>open(i)),
      btn("saveFile",tr("Zapisz jako…","Save as…"),()=>save([i])));
    if(selected.size>0)menu.append(btn("saveSelected",tr("Zapisz wybrane","Save selected"),()=>save([...selected])));
    menu.append(btn("saveAll",tr("Zapisz wszystkie","Save all"),()=>save(indices())));
    menu.hidden=false;
    menu.style.left=Math.max(0,Math.min(w.innerWidth-menu.offsetWidth-5,e.clientX))+"px";
    menu.style.top=Math.max(0,Math.min(w.innerHeight-menu.offsetHeight-5,e.clientY))+"px";
    menu.firstChild.focus();
   }
   // Draw only a decoded image already displayed by Thunderbird, or a manual preview.
   function thumbnail(i,img){
    const tag=list.children[i]?.querySelector(".cbType");
    if(!tag||!current(files[i])||tag.querySelector("canvas"))return;
    const width=img.naturalWidth||img.width,height=img.naturalHeight||img.height;
    if(!width||!height)return;
    const cv=make(d,"canvas","cbThumb");cv.width=72;cv.height=60;
    const scale=Math.min(cv.width/width,cv.height/height),tw=width*scale,th=height*scale;
    try{cv.getContext("2d").drawImage(img,(72-tw)/2,(60-th)/2,tw,th);tag.replaceChildren(cv);}catch{}
   }
   function inspectImages(){
    if(!files.some(x=>imageType(x)&&!x.isExternalAttachment))return;
    const displayed=new Set(),items=files;
    function inspectRendered(){
     if(items!==files||!valid())return;
    try{
     const images=body.contentDocument?.images||[];
     for(const img of Array.from(images).slice(0,150)){
      const src=new w.URL(img.currentSrc||img.src);
      if(!/^(?:imap|mailbox|news)s?:$/i.test(src.protocol))continue;
      const part=src.searchParams.get("part");
      if(!part)continue;
      const i=items.findIndex(x=>x.partID===part&&!x.isExternalAttachment&&imageType(x));
      if(i<0)continue;
      const file=new w.URL(items[i].url);
      if(file.protocol!==src.protocol||file.host!==src.host||file.pathname!==src.pathname||file.searchParams.get("number")!==src.searchParams.get("number"))continue;
      if(!img.classList.contains("moz-attached-image"))displayed.add(part);
      if(img.complete&&img.naturalWidth)thumbnail(i,img);
     }
    }catch{}
    }
    inspectRendered();
    thumbTimer=w.setTimeout(inspectRendered,450);
    // No downloading for classification. If parsing fails, keep all attachments.
    if(!w.gMessage?.folder||!(w.gMessage.messageSize>0)||w.gMessage.messageSize>16*1024*1024)return;
    try{
     const {MimeParser}=ChromeUtils.importESModule("resource:///modules/mimeParser.sys.mjs");
     const {MailServices}=ChromeUtils.importESModule("resource:///modules/MailServices.sys.mjs");
     const found=new Set(),related=new Set();
     const listener=MimeParser.makeStreamListenerParser({
      onStartRequest(r){if(items===files)scan=r;},
      startPart(part,h){
       if(items!==files||part.includes("$"))return;
       if(h.contentType?.type==="multipart/related")related.add(part);
       if(!part)return;
       const key="1."+part,i=items.findIndex(x=>x.partID===key);
       if(i<0||items[i].isExternalAttachment||!imageType(items[i])||h.contentType?.type!==items[i].contentType.toLowerCase())return;
       const disp=h.getRawHeader("content-disposition")||[];
       if(disp.length>1)return;
       const kind=(disp[0]||"").split(";")[0].trim().toLowerCase();
       if(kind&&kind!=="inline")return;
       const cid=h.getRawHeader("content-id")?.[0]?.trim();
       const parent=part.slice(0,Math.max(0,part.lastIndexOf(".")));
       if(displayed.has(key)||(cid&&(kind==="inline"||related.has(parent))))found.add(i);
      },
      onStopRequest(r,status){
       if(items!==files||!valid())return;
       scan=null;
       if(!Components.isSuccessCode(status)||!found.size||selected.size||busy||active>=0||!menu.hidden)return;
       for(const i of found)inline.add(i);
       sync();
      }
     },{bodyformat:"none"});
     MailServices.messageServiceFromURI(uri).streamMessage(uri,listener,null,null,false,"",true);
    }catch{}
   }
   function clear(){
    close();uri="";files=[];inline.clear();showInline=false;selected.clear();
    w.clearTimeout(thumbTimer);try{scan?.cancel(Components.results.NS_BINDING_ABORTED);}catch{}scan=null;menu.hidden=box.hidden=true;
    root.removeAttribute("cb-files");list.replaceChildren();
   }
   function populate(){
    clear();uri=w.gMessageURI;
    files=(w.currentAttachments||[]).filter(current);
    if(!files.length)return;
    files.forEach((x,i)=>{
     const item=make(d,"div","cbFileItem"),check=make(d,"input"),pick=make(d,"button","cbPick");
     check.type="checkbox";check.setAttribute("aria-label",tr("Zaznacz ","Select ")+x.name);
     check.onchange=()=>{if(check.checked)selected.add(i);else selected.delete(i);sync();};
     pick.type="button";pick.title=x.name+" · "+size(x.size);
     const suffix=x.name.match(/\.([a-z0-9]{1,6})$/i)?.[1]?.toLowerCase();
     const extName=imageType(x)||suffix||"file";
     const tag=make(d,"span","cbType",extName.toUpperCase());tag.setAttribute("aria-hidden","true");
     tag.dataset.format=({doc:"doc",docx:"doc",odt:"doc",xls:"xls",xlsx:"xls",ods:"xls",csv:"xls",ppt:"ppt",pptx:"ppt",odp:"ppt",zip:"zip","7z":"zip",rar:"zip",gz:"zip",pdf:"pdf",txt:"txt",eml:"eml"})[extName]||(imageType(x)?"image":"other");
     const details=make(d,"span","cbFileText");
     details.append(make(d,"b","",name(x,i)),make(d,"small","",size(x.size)));pick.append(tag,details);
     pick.draggable=true;
     pick.ondragstart=e=>{
      e.stopPropagation();
      const batch=(selected.has(i)?indices().filter(j=>selected.has(j)):[i]).map(j=>files[j]);
      if(!e.dataTransfer||!batch.length||!batch.every(current)){e.preventDefault();return;}
      try{
       if(typeof w.setupDataTransfer==="function")w.setupDataTransfer(e,batch);
       else{
        const {DragUtils}=ChromeUtils.importESModule("moz-src:///comm/mail/modules/DragUtils.sys.mjs");
        DragUtils.setupAttachmentDataTransfer(e,batch);
       }
       e.dataTransfer.effectAllowed="copy";
      }catch{e.preventDefault();error();}
     };
     pick.onclick=e=>{if(e.ctrlKey||e.metaKey){check.click();return;}if(e.detail<=1)preview(i).catch(error);};
     pick.ondblclick=()=>open(i).catch(error);
     pick.onkeydown=e=>{
      if(e.key==="Enter"&&(e.ctrlKey||e.metaKey)){e.preventDefault();open(i).catch(error);}
     };
     item.oncontextmenu=e=>context(e,i);item.append(check,pick);list.append(item);
    });
    box.hidden=false;nativeView();inspectImages();
   }
   state.listen(w,"MsgLoading",clear);
   state.listen(w,"MsgLoaded",populate);
   state.listen(d,"pointerdown",e=>{if(!menu.contains(e.target))menu.hidden=true;},true);
   state.listen(w,"blur",()=>{menu.hidden=true;});
   state.unload.push(clear);
   state.fileChanged=()=>{if(uri&&uri!==w.gMessageURI)clear();};
   populate();
  }
