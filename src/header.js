  // Read only the recipients exposed on this message. Never infer Bcc from
  // accounts, other messages, or the envelope of the surrounding thread.
  function recipientGroups(h,data){
   const {MailServices}=ChromeUtils.importESModule("resource:///modules/MailServices.sys.mjs");
   const groups=[];
   for(const [key,label,raw] of [
    ["to",o.strings?.messageTo||tr("Do","To"),h.recipients],["cc",tr("DW","Cc"),h.ccList],
    ["bcc",tr("UDW","Bcc"),h.bccList],["reply-to",tr("Odpowiedz do","Reply-To"),h.getStringProperty("replyTo")]
   ]){
    const value=data?data[key]?.headerValue:raw;
    if(!value)continue;
    let addresses=[];
    try{addresses=Array.from(MailServices.headerParser.parseEncodedHeader(value,null));}catch{}
    if(!addresses.length)addresses=[{name:"",email:value}];
    groups.push({key,label,addresses});
   }
   return groups;
  }
  function addressText(v){
   return v.name&&v.name!==v.email?v.name+" <"+v.email+">":v.email||v.name;
  }
  function showReplyAddress(h,groups,opened){
   const reply=groups.find(g=>g.key==="reply-to");
   if(!reply||!opened.has(groups.find(g=>g.key!=="reply-to")?.key))return false;
   try{
    const {MailServices}=ChromeUtils.importESModule("resource:///modules/MailServices.sys.mjs");
    const from=Array.from(MailServices.headerParser.parseEncodedHeader(h.author,null));
    const emails=a=>a.map(v=>v.email.trim().toLowerCase()).sort().join("\n");
    return !from.length||emails(from)!==emails(reply.addresses);
   }catch{return true;}
  }
  function recipientButtons(holder,groups,opened,change,hdr){
   const d=holder.ownerDocument;
   holder.replaceChildren();
   for(const {key,label,addresses} of groups){
    if(key==="reply-to")continue;
    const first=addresses[0],n=addresses.length,to=key==="to";
    if(to&&n===1&&!showReplyAddress(hdr,groups,new Set(["to"]))){
     const plain=make(d,"span","cbAddressFold cbSingle");
     plain.append(make(d,"span","cbTo",label),make(d,"span","cbFirst",addressText(first)));
     holder.append(plain);continue;
    }
    const caption=label+" · "+(to?addressText(first)+(n>1?" +"+(n-1):""):n);
    const btn=button(d,"recipients",caption,()=>{
     if(opened.has(key))opened.delete(key);else opened.add(key);
     btn.setAttribute("aria-expanded",String(opened.has(key)));
     change();
    });
    btn.classList.add("cbAddressFold");btn.dataset.group=key;
    btn.setAttribute("aria-expanded",String(opened.has(key)));
    btn.replaceChildren();
    if(to){
     const name=make(d,"span","cbFirst",first.name||first.email);
     name.title=addressText(first);
     btn.append(make(d,"span","cbTo",label),name);
    }
    const token=make(d,"span","cbAddressCount",to?(n>1?"+"+(n-1):""):label+" "+n);
    btn.append(token);
    holder.append(btn);
   }
  }
  function messageInfo(d,box,h,groups,data){
   const add=(label,value)=>{
    if(value)box.append(make(d,"span","cbInfoKey",label),make(d,"div","cbInfoValue",value));
   };
   add(o.strings?.messageFrom||tr("Od","From"),h.mime2DecodedAuthor||h.author);
   for(const g of groups)add(g.label,g.addresses.map(addressText).join("\n"));
   const format=new Intl.DateTimeFormat(o.lang,{dateStyle:"medium",timeStyle:"short",hourCycle:"h23"});
   const {sent,received}=stampData(h,Date.parse(data?.date?.headerValue));
   if(Number.isFinite(sent)&&sent>0)add(tr("Wysłano","Sent"),format.format(sent));
   if(received>0)add(tr("Odebrano","Received"),format.format(received));
   // Reuse only Thunderbird's own status, never infer verification from MIME headers.
   const crypto=data&&id(d,"cryptoBox");
   if(crypto&&!crypto.hidden){
    const status=["encryptedHdrIcon","signedHdrIcon"].map(k=>id(d,k)).filter(x=>x&&!x.hidden).map(x=>x.alt||x.title).filter(Boolean);
    add(tr("Zabezpieczenia","Security"),[crypto.querySelector(".crypto-label")?.textContent,...status].filter(Boolean).join(" · "));
   }
   add("Message-ID",h.messageId);
  }
  function viewMenu(d,items,describe){
   const w=d.defaultView,wrap=make(d,"div","cbViewWrap"),menu=make(d,"div","cbViewMenu");
   menu.setAttribute("popover","auto");
   const open=button(d,"settings",tr("Widok","View"),()=>{
    if(menu.matches(":popover-open")){menu.hidePopover();return;}
    menu.showPopover();
    details.focus({preventScroll:true});
    const r=open.getBoundingClientRect();
    menu.style.left=Math.max(3,Math.min(w.innerWidth-menu.offsetWidth-5,r.right-menu.offsetWidth))+"px";
    menu.style.top=Math.max(3,Math.min(w.innerHeight-menu.offsetHeight-5,r.bottom+4))+"px";
   });
   open.setAttribute("aria-expanded","false");
   menu.addEventListener("toggle",()=>open.setAttribute("aria-expanded",String(menu.matches(":popover-open"))));
   menu.addEventListener("click",e=>{if(e.target.closest("button"))menu.hidePopover();});
   const info=make(d,"div","cbInfo"),caption=tr("Szczegóły wiadomości","Message details");
   info.setAttribute("popover","auto");info.setAttribute("role","dialog");info.setAttribute("aria-label",caption);
   const fields=make(d,"div","cbInfoFields");
   const close=button(d,"closeInfo",tr("Zamknij","Close"),()=>info.hidePopover());
   close.textContent="×";
   close.addEventListener("click",()=>open.focus({preventScroll:true}));
   wrap.addEventListener("keydown",e=>{
    if(e.key!=="Escape")return;
    const popup=wrap.querySelector(":popover-open");
    if(!popup)return;
    e.preventDefault();e.stopPropagation();
    popup.hidePopover();open.focus({preventScroll:true});
   });
   const title=make(d,"strong","cbInfoTitle",caption);title.append(close);info.append(title,fields);
   const details=button(d,"messageInfo",caption,()=>{
    menu.hidePopover();fields.replaceChildren();describe(fields);
    info.showPopover();
    const r=open.getBoundingClientRect();
    info.style.left=Math.max(4,Math.min(w.innerWidth-info.offsetWidth-6,r.right-info.offsetWidth))+"px";
    info.style.top=Math.max(4,Math.min(w.innerHeight-info.offsetHeight-6,r.bottom+5))+"px";
    close.focus({preventScroll:true});
   });
   info.addEventListener("toggle",()=>{if(!info.matches(":popover-open"))fields.replaceChildren();});
   menu.append(details,...items);wrap.append(open,menu,info);
   return wrap;
  }
  function readingLayout(w,state,h,meta,line,controls,fields,toggle){
   const d=w.document,subject=id(d,"expandedsubjectRow"),star=id(d,"starMessageButton");
   const fold=state.add(make(d,"div","cbAddressBrief"));
   const count=state.add(make(d,"span","cbFileCount"));
   const attachment=button(d,"paperclip","",()=>{
    const file=d.querySelector(".cbFiles:not([hidden]) .cbPick");
    if(file){file.focus();file.scrollIntoView({block:"nearest"});}
    else id(d,"attachmentToggle")?.click();
   });
   const row=id(d,"header-view-toolbar"),parent=star?.parentNode,next=star?.nextSibling;
   if(subject){
    if(star)subject.append(star);
    subject.append(count);
   }
   const subjectText=id(d,"expandedsubjectBox"),prevTitle=subjectText?.getAttribute("title");
   if(subjectText)state.unload.push(()=>prevTitle==null?subjectText.removeAttribute("title"):subjectText.setAttribute("title",prevTitle));
   const menuItems=[];
   if(toggle){
    const label=make(d,"span","",tr("Tło wiadomości","Message background"));
    toggle.append(label);state.add(label);menuItems.push(toggle);
   }
   menuItems.push(controls,fields);
   const view=state.add(viewMenu(d,menuItems,box=>{
    const msg=w.gMessage,uri=w.gMessageURI,data=w.currentHeaderData;
    if(!msg)return;
    const shown=recipientGroups(msg,data);
    messageInfo(d,box,msg,shown,data);
    // Thunderbird elides Reply-To matching From or To. Consult local MIME
    // only when the user explicitly requests details.
    if(!msg.folder||shown.some(g=>g.key==="reply-to"))return;
    const anchor=box.firstChild;
    try{
     const {MsgHdrToMimeMessage}=ChromeUtils.importESModule("resource:///modules/gloda/MimeMessage.sys.mjs");
     MsgHdrToMimeMessage(msg,null,(_,mime)=>{
      if(!box.isConnected||box.firstChild!==anchor||w.gMessageURI!==uri)return;
      const raw=mime?.headers?.["reply-to"]?.[0];
      if(!raw)return;
      const extra=recipientGroups(msg,{"reply-to":{headerValue:raw}});
      box.replaceChildren();
      messageInfo(d,box,msg,shown.concat(extra),data);
     },false,{partsOnDemand:true});
    }catch{ /* Local MIME may be unavailable for an uncached message. */ }
   }));
   (o.headBar&&row?row:subject||h).append(view);
   const byRecipient=o.datePlace!=="below";
   h.setAttribute("cb-reader",byRecipient?"inline":"below");
   meta.prepend(fold);
   const opened=new Set();
   let message,groups=[],addressKey;
   const updateFiles=()=>{
    const n=w.currentAttachments?.filter(a=>!a.isDeleted).length||0;
    if(n===0&&!count.firstChild)return;
    if(n&&count.firstChild===attachment&&attachment.querySelector("span").textContent===String(n))return;
    count.replaceChildren();
    if(n){
     attachment.querySelector("span").textContent=String(n);
     attachment.setAttribute("aria-label",tr("Załączniki","Attachments")+" "+n);
     attachment.title=attachment.getAttribute("aria-label");
     count.append(attachment);
    }
   };
   function sync(){
    const to=id(d,"expandedtoRow"),focused=d.activeElement;
    const target=opened.has("to")&&to&&!to.hidden?to:meta;
    if(fold.parentNode!==target){
     if(target===meta)meta.prepend(fold);else target.append(fold);
     if(fold.contains(focused))focused.focus({preventScroll:true});
    }
    h.toggleAttribute("cb-show-addresses",opened.size>0);
    const visible=[...opened];
    if(showReplyAddress(w.gMessage,groups,opened))visible.push("reply-to");
    h.setAttribute("cb-groups",visible.join(" "));
   }
   const reset=()=>{
    view.querySelectorAll(":popover-open").forEach(el=>el.hidePopover());
    message=null;addressKey=undefined;groups=[];opened.clear();fold.replaceChildren();count.replaceChildren();sync();
    h.removeAttribute("cb-foldable");h.removeAttribute("cb-groups");
   };
   function update(){
    const m=w.gMessage;
    if(!m)return reset();
    if(message!==w.gMessageURI){reset();message=w.gMessageURI;}
    // EndHeaders and MsgLoaded can describe the same recipients. Rebuild
    // only for new values, including late Reply-To, Cc and Bcc headers.
    const data=w.currentHeaderData;
    const key=!o.recipients?"":data?JSON.stringify(["to","cc","bcc","reply-to"].map(k=>data[k]?.headerValue)):null;
    if(key===null||key!==addressKey){
     groups=o.recipients?recipientGroups(m,w.currentHeaderData):[];
     for(const k of opened)if(!groups.some(g=>g.key===k))opened.delete(k);
     recipientButtons(fold,groups,opened,sync,m);
     for(const btn of fold.querySelectorAll("button"))btn.setAttribute("aria-controls","expanded"+btn.dataset.group+"Row");
     if(fold.firstChild?.dataset.group&&groups.some(g=>g.key==="reply-to"))fold.firstChild.setAttribute("aria-controls",fold.firstChild.getAttribute("aria-controls")+" expandedreply-toRow");
     addressKey=key;
    }
    h.toggleAttribute("cb-foldable",true);
    const title=id(d,"expandedsubjectBox");
    if(title&&title.title!==title.textContent.trim())title.title=title.textContent.trim();
    sync();updateFiles();
   }
   const listener={onStartHeaders:reset,onEndHeaders:update,onEndAttachments:updateFiles};
   w.gMessageListeners?.push(listener);
   state.listen(w,"MsgLoaded",update);
   state.unload.push(()=>{
    reset();h.removeAttribute("cb-reader");
    const i=w.gMessageListeners?.indexOf(listener);if(i>=0)w.gMessageListeners.splice(i,1);
    if(parent)parent.insertBefore(star,next?.parentNode===parent?next:null);
   });
   update();
  }
