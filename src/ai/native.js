  const aiPanels=new Map(),aiWindows=new Map();
  function aiButton(doc,st,mode,getHeader,getThread){
   const w=doc.defaultView,top=w.browsingContext.topChromeWindow||w;
   const open=()=>{if(getThread)getThread.node=b.closest(".cbLetter");openAssistant(doc,top,mode,getHeader?.(),getThread);};
   const b=button(doc,"ai","AI",open);
   b.title="ShiftBird AI";
   if(mode!=="thread"){
    const menu=id(doc,mode==="write"?"msgComposeContext":"mailContext");
    if(menu){
     const item=st.add(doc.createXULElement("menuitem"));
     item.setAttribute("label","✦ ShiftBird AI…");
     menu.append(item);
     st.listen(item,"command",open);
     st.listen(menu,"popupshowing",()=>{item.hidden=!aiSelection(w,mode).trim();});
    }
   }
   if(!st.aiBound){
    st.aiBound=true;
    st.unload.push(()=>{const a=aiWindows.get(top);if(a?.doc===doc)a.close();});
   }
   return b;
  }
  function aiSelection(w,mode){
   try{return String((mode==="write"?w.GetCurrentEditorElement():w.document.getElementById("messagepane")).contentWindow.getSelection());}catch{return "";}
  }
  function openAssistant(doc,top,mode,hdr,getThread){
   aiWindows.get(top)?.close();
   const w=doc.defaultView,d=top.document,writing=mode==="write",c=o.ai;
   const mk=(tag,txt,cls)=>make(d,tag,cls,txt);
   const box=mk("div","","sbAI"),head=mk("div","","sbHead"),content=mk("div","","sbBody");
   const add=(parent,...items)=>{parent.append(...items);return parent;};
   const btn=(title,fn,cls="")=>{const el=mk("button",title,cls);el.type="button";el.onclick=fn;return el;};
   const row=(...items)=>add(mk("div","","sbRow"),...items);
   const label=(title,control)=>add(mk("label",title),control);
   const select=values=>{const el=mk("select");for(const [v,t] of values){const item=mk("option",t);item.value=v;el.append(item);}return el;};
   const editor=writing?w.GetCurrentEditor():null,body=writing?w.GetCurrentEditorElement().contentDocument.body:null;
   const selection=mode==="thread"?(w.getSelection()?.anchorNode?.parentElement?.closest(".cbLetter")===getThread.node?String(w.getSelection()):""):aiSelection(w,mode);
   const selected=selection.trim()?selection:"";
   const range=editor?.selection.rangeCount?editor.selection.getRangeAt(0).cloneRange():null;
   const original=body?.textContent;
   const message=hdr?.folder?noteKey(hdr):"";
   const linked=()=>!w.closed&&(writing?body.isConnected&&body.textContent===original:message&&noteKey(hdr)===message&&(mode==="thread"?getThread().includes(hdr):noteKey(w.gMessage)===message));
   let request=0;
   const tabs=id(d,"tabmail")?.tabContainer;
   const tabListener=()=>close();
   tabs?.addEventListener("TabSelect",tabListener);
   if(mode==="read")w.addEventListener("MsgLoaded",tabListener);
   function cancel(){
    if(request){aiPanels.delete(request);emit({kind:"ai",op:"cancel",request});request=0;}
   }
   function close(){if(aiWindows.get(top)?.close!==close)return;tabs?.removeEventListener("TabSelect",tabListener);w.removeEventListener("MsgLoaded",tabListener);cancel();box.remove();aiWindows.delete(top);top.removeEventListener("keydown",escape,true);}
   function escape(e){if(e.key==="Escape"){e.preventDefault();e.stopImmediatePropagation();close();}}
   aiWindows.set(top,{doc,close});
   top.addEventListener("keydown",escape,true);
   const settings=()=>{close();emit({kind:"aiSettings"});};
   head.append(mk("strong","✦  ShiftBird AI"),btn("⚙",settings),btn("×",close));
   head.lastChild.title=tr("Zamknij","Close");
   head.children[1].title=tr("Ustawienia","Settings");
   box.setAttribute("role","region");box.setAttribute("aria-label","ShiftBird AI");
   const host=mk("div",c.model+" · "+c.url,"sbHost");
   box.append(head,host,content);
   (d.body||d.documentElement).append(box);
   const prompts=c.prompts.filter(p=>(p.scope==="both"||p.scope===(writing?"write":"read"))&&!(writing&&/{{(sender|thread)}}/.test(p.text)));
   const acts=writing?[["write",tr("Napisz wiadomość","Write email")],["correct",tr("Popraw styl i gramatykę","Proofread")],["tone",tr("Zmień ton","Change tone")],["short",tr("Skróć","Shorten")],["expand",tr("Rozwiń","Expand")]]:[["summary",tr("Streść","Summarize")],["reply",tr("Przygotuj odpowiedź","Draft reply")],["tasks",tr("Wyodrębnij zadania","Extract tasks")],["note",tr("Utwórz notatkę","Create note")]];
   acts.push(["translate",tr("Przetłumacz","Translate")],...prompts.map((p,i)=>["p"+i,p.name]));
   const action=select(acts),scope=select(selected.trim()?[["selection",tr("Zaznaczony tekst","Selected text")]]:writing?[["draft",tr("Treść szkicu","Draft text")],["empty",tr("Tylko polecenie","Instruction only")]]:[["message",tr("Bieżąca wiadomość","Current message")],["thread",tr("Cały wątek","Entire thread")]]);
   if(mode==="thread"&&!selected.trim())scope.value="thread";
   if(writing&&selected.trim())action.value="correct";
   const language=mk("input"),prompt=mk("textarea");
   language.value=new Intl.DisplayNames([o.lang],{type:"language"}).of(o.lang);
   prompt.rows=3;prompt.maxLength=5000;
   const tone=select([["neutral",tr("Neutralny","Neutral")],["formal",tr("Formalny","Formal")],["friendly",tr("Przyjazny","Friendly")]]);
   const length=select([["normal",tr("Standardowa","Standard")],["short",tr("Krótka","Short")],["long",tr("Długa","Long")]]);
   const status=mk("div","","sbStatus");status.setAttribute("role","status");
   const output=mk("textarea");output.className="sbOutput";output.setAttribute("aria-label",tr("Wynik","Output"));
   const extras=mk("details","","sbExtras");
   extras.append(mk("summary",[tr("Ton","Tone"),tr("Długość","Length"),tr("Język odpowiedzi","Output language")].join(" · ")),
    row(label(tr("Ton","Tone"),tone),label(tr("Długość","Length"),length)),label(tr("Język odpowiedzi","Output language"),language));
   const review=mk("div","","sbReview"),payload=mk("textarea");
   payload.readOnly=true;payload.rows=6;payload.setAttribute("aria-label",tr("Podgląd danych","Preview data"));
   review.append(payload);review.hidden=true;
   const result=mk("div","","sbResult"),actions=mk("div","","sbActions"),comparison=mk("div","","sbCompare");
   result.append(comparison,output,actions);result.hidden=true;
   const fields=[action,scope,prompt,tone,length,language];
   const previewLabel=tr("Pokaż dane dla AI","Show data for AI"),sendLabel=tr("Wyślij do modelu","Send to model");
   const generateLabel=c.reviewFirst?previewLabel:tr("Generuj","Generate");
   const previewButton=btn(previewLabel,()=>review.hidden?start(true):reset(),"sbPreview");
   const generate=btn(generateLabel,()=>{
    if(!review.hidden){
     if(!linked()){reset();status.textContent=tr("Źródło się zmieniło. Otwórz AI ponownie.","Source changed. Reopen AI.");return;}
     busy(false);emit({kind:"ai",op:"generate",request,url:c.url});
    }else start(!!c.reviewFirst);
   },"primary sbGenerate");
   const stop=btn(tr("Anuluj","Cancel"),()=>reset(),"sbStop");
   review.id="sbRequestPreview";
   previewButton.setAttribute("aria-controls",review.id);
   previewButton.title=tr("Podgląd danych","Preview data")+" · JSON";
   const controls=row(previewButton,generate,stop);
   let previous=null;
   function ready(){
    for(const field of fields)field.disabled=false;
    previewButton.hidden=!!c.reviewFirst;previewButton.textContent=previewLabel;previewButton.setAttribute("aria-expanded","false");
    generate.textContent=generateLabel;generate.hidden=false;stop.hidden=true;
    review.hidden=true;payload.value="";status.textContent="";
   }
   function reset(){
    cancel();ready();
    if(previous){
     output.value=previous.value;result.hidden=previous.hidden;output.readOnly=false;
     actions.hidden=false;comparison.hidden=false;previous=null;
    }
   }
   function busy(preview){
    for(const field of fields)field.disabled=true;
    previewButton.hidden=generate.hidden=true;stop.hidden=false;
    status.textContent=tr("Przetwarzanie…","Processing…");
    if(!preview){
     previous={value:output.value,hidden:result.hidden};
     output.value="";output.readOnly=true;result.hidden=false;comparison.hidden=actions.hidden=true;
     review.hidden=true;payload.value="";
    }
   }
   for(const field of fields)for(const event of ["input","change"])field.addEventListener(event,()=>{
    if(!review.hidden)reset();
   });
   content.append(row(label(tr("Operacja","Action"),action),label(tr("Zakres","Scope"),scope)),label(writing?tr("Twoje polecenie","Your instruction"):tr("Twoje polecenie (opcjonalne)","Your instruction (optional)"),prompt),
    extras,mk("small",tr("Bez załączników. Sprawdź dane przed przekazaniem ich do modelu.","No attachments. Check the data before sending it to the model.")),
    controls,status,review,result);
   ready();
   function headers(){
    if(scope.value!=="thread")return [hdr];
    if(getThread)return getThread();
    const t=hdr.folder.msgDatabase.getThreadContainingMsgHdr(hdr);
    if(!t)return [hdr];
    if(t.numChildren>100)throw Error();
    return Array.from({length:t.numChildren},(_,i)=>t.getChildHdrAt(i));
   }
   function start(preview){
    if(!linked()){status.textContent=tr("Źródło się zmieniło. Otwórz AI ponownie.","Source changed. Reopen AI.");return;}
    let ids=[],text=selected;
    const custom=action.value.startsWith("p")?prompts[Number(action.value.slice(1))]?.text:undefined;
    if(custom?.includes("{{selection}}")&&!selected){status.textContent=tr("Wpisz polecenie lub zaznacz tekst.","Enter an instruction or select text.");return;}
    if(custom?.includes("{{thread}}")&&scope.value!=="thread"){status.textContent=tr("Wybierz cały wątek.","Select the entire thread.");return;}
    try{
     if(!selected.trim()&&!writing){
      const hs=headers().sort((a,b)=>a.date-b.date);
      if(!hs.length||hs.length>100)throw Error();
      ids=hs.map(h=>ext.messageManager.convert(h).id);
     }
     if(writing&&!selected.trim()&&scope.value!=="empty"){
      const copy=body.cloneNode(true);
      if(c.signature)copy.querySelectorAll(".moz-signature").forEach(n=>n.remove());
      if(c.quotes)copy.querySelectorAll("blockquote[type=cite],.moz-cite-prefix").forEach(n=>n.remove());
      copy.querySelectorAll("style,script,noscript,template").forEach(n=>n.remove());
      copy.querySelectorAll("br,p,div,li").forEach(n=>n.after("\n"));
      text=copy.textContent;
     }
    }catch{status.textContent=tr("Wątek niedostępny lub ponad 100 wiadomości.","Thread unavailable or over 100 messages.");return;}
    request=++serial;
    const rid=request;
    busy(preview);
    aiPanels.set(rid,r=>{
     if(r.error){
      reset();
      status.textContent=({format:tr("Model zwrócił nieczytelną listę zadań. Spróbuj ponownie.","The model returned an invalid task list. Try again."),limit:tr("Przekroczony limit. Skróć tekst.","Limit exceeded. Shorten text."),key:tr("Wprowadź klucz sesji w ustawieniach AI.","Enter your session key in AI settings."),timeout:tr("Minął limit czasu.","Request timed out."),input:tr("Wpisz polecenie lub zaznacz tekst.","Enter an instruction or select text.")})[r.error]||tr("Sprawdź połączenie i model.","Check connection and model.")+" ("+r.error+")";return;
     }
     if(r.preview){
      ready();
      review.hidden=false;payload.value=r.preview;
      previewButton.hidden=false;previewButton.textContent=tr("Ukryj dane","Hide data");previewButton.setAttribute("aria-expanded","true");
      generate.textContent=sendLabel;
      status.textContent="JSON · "+(ids.length?tr("Podgląd danych · liczba wiadomości: ","Request preview · messages: ")+ids.length:tr("Podgląd danych","Preview data"));
      return;
     }
     if(r.delta){output.value+=r.delta;output.scrollTop=output.scrollHeight;return;}
     if(r.emptyTasks){
      aiPanels.delete(rid);request=0;previous=null;ready();
      result.hidden=true;output.value="";actions.replaceChildren();comparison.replaceChildren();
      status.textContent=tr("Brak zadań do wykonania.","No pending tasks.");return;
     }
     if(!r.result)return;
     aiPanels.delete(rid);request=0;
     previous=null;ready();actions.hidden=comparison.hidden=false;comparison.replaceChildren();
     output.value=r.result;output.readOnly=false;
     status.textContent=tr("Propozycja AI · sprawdź przed użyciem","AI suggestion · review before use");
     const copy=btn(tr("Kopiuj","Copy"),()=>{Cc["@mozilla.org/widget/clipboardhelper;1"].getService(Ci.nsIClipboardHelper).copyString(output.value);});
     const apply=fn=>()=>{
      if(!linked()||!output.value.trim()){status.textContent=tr("Sprawdź tekst i źródło.","Check text and source.");return;}
      try{fn();}catch{status.textContent=tr("Operacja niedostępna. Skopiuj tekst.","Cannot insert. Copy the text.");}
     };
     const buttons=row(copy);
     if(writing){
      buttons.append(btn(selected?tr("Zastąp zaznaczenie","Replace selection"):tr("Wstaw przy kursorze","Insert at cursor"),apply(()=>{
       if(!range||!body.contains(range.commonAncestorContainer)||selected&&range.toString()!==selected)throw Error();
       if(!selected)range.collapse(false);
       w.GetCurrentEditorElement().focus();editor.selection.removeAllRanges();editor.selection.addRange(range);
       editor.insertText(output.value);w.gContentChanged=true;close();
      }),"primary"));
     }else{
      buttons.append(btn(tr("Notatka","Note"),apply(()=>{
       if(noteText(hdr).length+output.value.length>11996)throw Error();
       editNote(doc,hdr,false,output.value);close();
      })));
      if(action.value==="reply"||custom)buttons.append(btn(tr("Do szkicu","Open draft"),apply(()=>{
       const id=ext.messageManager.convert(hdr).id,k=++serial;
       requests.set(k,{mode:"sender",text:output.value,win:top,complete:ok=>{if(ok)close();}});
       emit({kind:"reply",id,request:k,mode:"sender"});
      }),"primary"));
     }

     if(selected){
      const diff=mk("div","","sbOriginal");
      let lo=0,hi=0;
      while(lo<selected.length&&selected[lo]===r.result[lo])lo++;
      while(hi<Math.min(selected.length,r.result.length)-lo&&selected.at(-hi-1)===r.result.at(-hi-1))hi++;
      diff.append(mk("span",selected.slice(0,lo)),mk("del",selected.slice(lo,selected.length-hi)),mk("ins",r.result.slice(lo,r.result.length-hi)),mk("span",selected.slice(selected.length-hi)));
      comparison.append(mk("small",tr("Oryginał","Original")+" → AI"),diff);
      output.oninput=()=>{diff.textContent=selected;};
     }
     actions.replaceChildren(buttons);
    });
    emit({kind:"ai",op:"prepare",request:rid,preview,url:c.url,ids,body:text,selection:!!selected.trim(),thread:scope.value==="thread",subject:writing?id(doc,"msgSubject")?.value:hdr?.mime2DecodedSubject,sender:hdr?.mime2DecodedAuthor,custom,action:action.value,language:language.value,tone:tone.value,length:length.value,prompt:prompt.value});
   }
   prompt.focus();
  }
