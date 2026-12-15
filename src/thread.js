  // Keep the original summary as a fallback for unrelated selections.
  function installThread(d,pane,state,list){
   const w=d.defaultView,top=w.browsingContext.topChromeWindow;
   const box=(cls,text)=>make(d,"div",cls,text);
   const btn=(k,label,fn,icon=false)=>button(d,k,label,fn,icon);
   const area=state.add(box("cbConversation"));
   list.before(area);
   const syncSide=()=>area.toggleAttribute("cb-side",Services.prefs.getIntPref(panePref,0)===2);
   syncSide();
   Services.prefs.addObserver(panePref,syncSide);
   state.unload.push(()=>Services.prefs.removeObserver(panePref,syncSide));
   const controls=state.add(box("cbThreadControls"));
   id(d,"headingWrapper").append(controls);
   const fullDay=new Intl.DateTimeFormat(o.lang,{day:"numeric",month:"long",year:"numeric"});
   const day=new Intl.DateTimeFormat(o.lang,{dateStyle:"short"});
   const clock=new Intl.DateTimeFormat(o.lang,{hour:"2-digit",minute:"2-digit",second:o.timeSeconds?"2-digit":undefined,hourCycle:"h23",timeZoneName:o.timeZone?"short":undefined});
   const {MsgHdrToMimeMessage}=ChromeUtils.importESModule("resource:///modules/gloda/MimeMessage.sys.mjs");
   const {AttachmentInfo}=ChromeUtils.importESModule("resource:///modules/AttachmentInfo.sys.mjs");
   let entries=[],first=null;
   const notify=()=>warn(top,tr("Nie udało się wykonać operacji. Otwórz oryginał wiadomości.","Action unavailable. Open the original message."));
   /*CONTENT*/
   function fit(bar){
    if(!bar.clientWidth)return;
    for(const level of o.headerButtons==="icons"||bar.clientWidth<=680?["icons","tiny"]:["full","trim","short","pair","mini","icons","tiny"]){
     bar.dataset.fit=level;
     if(bar.scrollWidth<=bar.clientWidth+1)break;
    }
   }
   let lastWidth=0;
   const resize=new w.ResizeObserver(([entry])=>{
    if(lastWidth===entry.contentRect.width)return;
    lastWidth=entry.contentRect.width;
    area.querySelectorAll(".cbOpen>.cbLetterTools").forEach(fit);
   });
   resize.observe(area);
   state.unload.push(()=>resize.disconnect());
   function card(h,row){
    const uri=h.folder.getUriForMsg(h),key=noteKey(h),sent=h.date/1000;
    const root=make(d,"article","cbLetter"),head=box("cbSender"),panel=box("cbExpanded");
    const sender=h.mime2DecodedAuthor||row.querySelector(".author").textContent;
    const name=sender.replace(/\s*<[^<>]+>$/,"").replace(/^"|"$/g,"")||sender;
    const identity=box("cbIdentity"),title=make(d,"strong","",name),address=make(d,"span","cbAddress",sender.includes("<")?" "+sender.slice(sender.lastIndexOf("<")):"");
    const summary=box("cbExcerpt"),details=box("cbAddressList");
    details.hidden=true;
    const recipients=box("cbThreadRecipients");

    identity.append(title,address,summary,recipients);
    const groups=recipientGroups(h,null);
    const opened=new Set();
    function showRecipients(){
     if(!o.recipients)return;
     function refresh(){
      details.replaceChildren();
      for(const g of groups){
       let addresses=g.addresses;
       if(g.key==="to"){
        const first=addresses[0];
        recipients.querySelector(".cbFirst").textContent=(opened.has("to")||recipients.querySelector(".cbSingle"))?addressText(first):first.name||first.email;
        addresses=addresses.slice(1);
       }
       if((g.key==="reply-to"?showReplyAddress(h,groups,opened):opened.has(g.key))&&addresses.length){
        details.append(box("cbTo",g.key==="to"?"":g.label),box("",addresses.map(addressText).join(", ")));
       }
      }
      details.hidden=!details.childElementCount;
     }
     recipientButtons(recipients,groups,opened,refresh,h);
     refresh();
    }
    showRecipients();
    const short=box("cbWhen",day.format(sent)+" · "+clock.format(sent));
    const time=box("cbTimes"),received=h.getUint32Property("dateReceived")*1000;
    const valid=o.timeReceived&&received>0&&received!==Math.floor(sent/1000)*1000;
    time.append(make(d,"span","cbDay",fullDay.format(!o.timeSent&&valid?received:sent)));
    const times=make(d,"span","cbClockGroup");
    if(o.timeSent||valid)time.append(times);
    const stamp=(cls,label,value)=>{
     const item=make(d,"span",cls),t=make(d,"time","",clock.format(value));
     t.dateTime=new Date(value).toISOString();
     item.append(make(d,"span","",label),t);times.append(item);
    };
    if(o.timeSent)stamp("cbStamp",tr("Wysłano","Sent"),sent);
    if(valid){
     if(o.timeSent&&o.timeDifference&&received>=sent)times.append(box("cbDelta",Math.floor((received-sent)/1000)+" s"));
     stamp("cbStamp cbArrival",tr("Odebrano","Received")+(o.timeSent&&day.format(received)!==day.format(sent)?" "+day.format(received):""),received);
    }
    const grid=box("cbThreadGrid"),side=box("cbThreadSide"),text=box("cbLetterText"),files=box("cbThreadFiles"),note=box("cbThreadNote"),tools=box("cbLetterTools");
    side.append(box("cbThreadCaption",tr("Notatka i załączniki","Note and attachments")),note,files);grid.append(side,text);
    const open=()=>openOne(h);
    const chevron=btn("toggle","⌄",()=>toggle(panel.hidden));
    const flag=btn("star","☆",()=>{h.folder.markMessagesFlagged([h],!h.isFlagged);star();});
    function star(){flag.querySelector("span").textContent=h.isFlagged?"★":"☆";pressed(flag,h.isFlagged);flag.title=tr("Gwiazdka","Star");flag.setAttribute("aria-label",flag.title);}
    star();
    const light=btn("sun",tr("Zmień tło wiadomości","Switch message background"),()=>{pressed(light,text.classList.toggle("cbContrast"));});
    if(o.threadAvatar){
     const letters=name.split(/\s+/).slice(0,2).map(p=>p.charAt(0)).join("").toUpperCase();
     const avatar=box("cbInitials",letters);
     avatar.style.background=["#285d91","#266454","#714573","#755031"][[...sender].reduce((n,c)=>n+c.charCodeAt(0),0)%4];
     head.append(avatar);
    }
    head.append(identity,short,flag,chevron);

    head.onclick=e=>{if(!e.target.closest("button,details,.cbAddressList")&&w.getSelection().isCollapsed)toggle(panel.hidden);};
    const editor=(mode,input)=>{
     if(!root.isConnected)return;
     const target=ext.messageManager.convert(h),request=++serial;
     if(!target)return notify();
     const actual=mail(target.id);
     if(actual.folder.getUriForMsg(actual)!==uri||actual.messageId!==h.messageId)return notify();
     const body=input?.value||"";
     if([...requests.values()].some(r=>r.uri===uri))return;
     requests.set(request,{mode,uri,win:top,text:body,complete:ok=>{if(ok&&input?.value===body)input.value="";}});
     Promise.resolve(emit({kind:"reply",mode,id:target.id,request})).catch(()=>done(request,false));
    };
    // Hand commands involving the live selection to Thunderbird only after
    // it has reduced the selection to this one physical message.
    function single(action){
     if(!row.isConnected||top.tabmail.currentAbout3Pane!==pane)return;
     if(action==="delete"&&!top.confirm(tr("Usunąć tylko tę wiadomość?","Delete just this message?")+"\n"+sender+" · "+clock.format(sent)))return;
     row.querySelector(".author").click();
     top.setTimeout(()=>{
      try{
       const selected=pane.gDBView.getSelectedMsgHdrs();
       if(top.tabmail.currentAbout3Pane!==pane||selected.length!==1||selected[0].folder.getUriForMsg(selected[0])!==uri||!pane.commandController.isCommandEnabled(commands[action]))return notify();
       pane.commandController.doCommand(commands[action]);
      }catch{notify();}
     },150);
    }
    const compact=btn("headerDetails","",()=>setCompact(!root.hasAttribute("cb-brief")));
    function setCompact(on){
     root.toggleAttribute("cb-brief",on);
     const label=on?tr("Rozwiń nagłówek","Expand header"):tr("Zwiń nagłówek","Collapse header");
     compact.title=label;compact.setAttribute("aria-label",label);compact.setAttribute("aria-expanded",String(!on));
     compact.querySelector("span").textContent=label;
    }
    setCompact(o.compactHeader);
    let rich=null,plain=null;
    const switchFormat=btn("format","HTML",()=>{
     if(rich&&plain)showBody(!text.contains(rich));
    });
    switchFormat.hidden=true;
    function showBody(html){
     text.replaceChildren(html?rich:plain);
     const label=html?tr("Zwykły tekst","Plain text"):"HTML";
     switchFormat.title=label;switchFormat.setAttribute("aria-label",label);switchFormat.querySelector("span").textContent=label;
    }
    const cardActions={
     reply:()=>btn("reply",tr("Odpowiedz","Reply"),()=>editor("sender")),
     all:()=>btn("all",tr("Odpowiedz wszystkim","Reply all"),()=>editor("all")),
     forward:()=>btn("forward",tr("Przekaż","Forward"),()=>single("forward")),
     archive:()=>btn("archive",tr("Archiwizuj","Archive"),()=>single("archive")),
     spam:()=>btn("spam",tr("Spam","Junk"),()=>single("spam")),
     delete:()=>btn("delete",tr("Usuń","Delete"),()=>single("delete")),
     note:()=>btn("note",tr("Notatka","Note"),()=>editNote(d,h))
    };
    tools.append(...o.actionPlan.thread.map(key=>cardActions[key]()),viewMenu(d,[switchFormat,btn("tabs",tr("Otwórz oryginał","Open original"),open),light,compact,
     btn("settings",tr("Ustawienia nagłówka","Header settings"),()=>emit({kind:"settings",section:"timeline"}))],box=>messageInfo(d,box,h,groups,null)));

    panel.append(grid);
    if(o.quick){
     const quick=box("cbThreadReply"),input=make(d,"textarea","cbDraft");
     input.rows=1;input.placeholder=tr("Szybka odpowiedź…","Quick reply…");input.value=drafts.get(uri)||"";
     input.setAttribute("aria-label",input.placeholder);
     input.oninput=()=>{if(input.value){drafts.set(uri,input.value);if(drafts.size>50)drafts.delete(drafts.keys().next().value);}else drafts.delete(uri);};
     input.onkeydown=e=>{e.stopPropagation();if((e.ctrlKey||e.metaKey)&&e.key==="Enter"){e.preventDefault();editor("sender",input);}};
     quick.append(btn("attach","+",()=>editor("attach",input)),input,templateSelect(d,input),btn("reply",tr("Otwórz w edytorze","Open in editor"),()=>editor("sender",input)));
     quick.firstChild.title=tr("Dodaj załącznik…","Attach file…");quick.firstChild.setAttribute("aria-label",quick.firstChild.title);
     panel.append(quick);
    }
    root.append(head);if(o.headBar)root.append(tools);root.append(time,details,panel);panel.hidden=true;
    function refreshNote(){
     const content=notes.get(key);
     note.replaceChildren();
     if(content)note.append(btn("note",tr("Prywatna notatka","Private note"),()=>editNote(d,h)),make(d,"span","",content));
    }
    function sync(){
     const value=row.querySelector(".snippet").textContent;
     if(summary.textContent!==value)summary.textContent=value;
     root.classList.toggle("cbUnread",row.classList.contains("unread"));
    }
    sync();refreshNote();
    let loaded=false;
    const fallback=()=>text.replaceChildren(btn("tabs",tr("Otwórz oryginał","Open original"),open));
    function display(_,mime){
     if(!groups.some(g=>g.key==="reply-to")&&mime?.headers?.["reply-to"]?.length){
      groups.push(...recipientGroups(h,{"reply-to":{headerValue:mime.headers["reply-to"][0]}}));
      showRecipients();
     }
     if(!root.isConnected)return;
     try{threadFiles(mime,files,h,uri);}catch{notify();}
     try{rich=richMessage(htmlBody(mime),h,uri);}catch{rich=null;}
     try{
      const body=mime?.coerceBodyToPlaintext(h.folder)?.trim();
      if(body){
       plain=box("cbTextBody");
       const cut=body.search(/^(?:>+|On .+ wrote:|W dniu .+ pisze:|-- ?$)/m);
       plain.textContent=cut>0?body.slice(0,cut).trimEnd():body;
       if(cut>0){
        const quote=make(d,"details","cbQuoted");quote.open=!o.quotes;
        quote.append(make(d,"summary","",tr("Cytowana treść i podpis","Quoted text and signature")),box("",body.slice(cut)));plain.append(quote);
       }
      }
     }catch{plain=null;}
     if(!plain&&!rich)return fallback();
     switchFormat.hidden=!(plain&&rich);
     showBody(!!rich&&(!plain||(!Services.prefs.getBoolPref("mailnews.display.prefer_plaintext",false)&&Services.prefs.getIntPref("mailnews.display.html_as",0)!==1)));
    }
    function toggle(on){
     panel.hidden=!on;root.classList.toggle("cbOpen",on);
     chevron.setAttribute("aria-expanded",String(on));
     chevron.setAttribute("aria-label",(on?tr("Zwiń","Collapse"):tr("Rozwiń","Expand"))+" · "+name);
     chevron.title=chevron.getAttribute("aria-label");chevron.firstChild.textContent=on?"⌃":"⌄";
     if(on)fit(tools);else root.querySelectorAll(":popover-open").forEach(el=>el.hidePopover());
     if(!on||loaded)return;
     loaded=true;text.textContent="…";
     try{MsgHdrToMimeMessage(h,null,display,true,{partsOnDemand:true});}catch{fallback();}
    }
    toggle(false);
    return {root,toggle,sync,refreshNote,sent};
   }
   controls.append(btn("expand",tr("Rozwiń wszystkie","Expand all"),()=>entries.forEach(c=>c.toggle(true))),btn("collapse",tr("Zwiń wszystkie","Collapse all"),()=>entries.forEach(c=>c.toggle(false))));
   function clear(){
    entries=[];first=null;area.replaceChildren();d.documentElement.removeAttribute("cb-thread");
   }
   function refresh(){
    if(first&&first===list.firstElementChild&&list.children.length===entries.length){entries.forEach(c=>c.sync());return;}
    clear();
    if(!list.firstElementChild?.querySelector(".date"))return;
    try{
     const map=w.gMessageSummary._msgNodes;
     const matches=new Map(pane.gDBView.getSelectedMsgHdrs().map(h=>[map[h.messageKey+h.folder.URI],h]));
     for(const row of list.children){
      const h=matches.get(row);if(!h||row.dataset.messageId!==h.messageId)return clear();
      entries.push(card(h,row));
     }
     first=list.firstElementChild;
     entries.sort((a,b)=>o.latest?b.sent-a.sent:a.sent-b.sent);
     area.append(...entries.map(c=>c.root));d.documentElement.setAttribute("cb-thread",o.threadView);
     const newest=o.latest?entries[0]:entries.at(-1);newest.toggle(true);
     id(d,"content").scrollTop=Math.max(0,newest.root.offsetTop-area.offsetTop-90);
    }catch(e){clear();console.error("ShiftBird conversation",e);}
   }
   state.noteSync=()=>entries.forEach(c=>c.refreshNote());
   const observer=new w.MutationObserver(refresh);
   observer.observe(list,{subtree:true,childList:true,characterData:true});
   state.unload.push(()=>{observer.disconnect();clear();});refresh();
  }
