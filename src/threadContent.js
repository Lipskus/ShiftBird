   // Only the main MIME body can supply HTML. An attached message or web page
   // must never replace it. Respect Thunderbird's plain-text preference.
   function htmlBody(part,depth=0){
    if(!part||depth>20||part.isEncrypted||part.url||part.name||/^attachment/i.test(part.headers?.["content-disposition"]?.[0]||""))return "";
    const type=part.contentType;
    if(type==="text/html")return part.body||"";
    if(depth&&!type?.startsWith("multipart/"))return "";
    const parts=part.parts||[];
    if(type==="multipart/alternative"){
     for(const child of [...parts].reverse()){
      const html=htmlBody(child,depth+1);
      if(html)return html;
     }
     return "";
    }
    return htmlBody(parts[0],depth+1);
   }
   // Read a requested embedded raster from this message's local MIME stream.
   // No remote URL resolution, nested forwarded messages or active image formats.
   function inlineRaster(h,uri,cid){
    return new Promise((resolve,reject)=>{
     if(!h.messageSize||h.messageSize>16*1024*1024)return reject();
     const {MimeParser}=ChromeUtils.importESModule("resource:///modules/mimeParser.sys.mjs");
     const {MailServices}=ChromeUtils.importESModule("resource:///modules/MailServices.sys.mjs");
     let partId=null,type="",total=0,ambiguous=false;
     const chunks=[];
     const listener=MimeParser.makeStreamListenerParser({
      startPart(part,headers){
       if(!part||part.includes("$"))return;
       const id=headers.getRawHeader("content-id")?.[0]?.trim().replace(/^<|>$/g,"");
       if(!id||(cid.startsWith("cb-part:")?"1."+part!==cid.slice(8):id!==cid))return;
       if(partId!==null){ambiguous=true;return;}
       if(/^attachment/i.test(headers.getRawHeader("content-disposition")?.[0]||""))return;
       type=headers.contentType?.type;
       if(type==="image/jpeg"||type==="image/png")partId=part;
      },
      deliverPartData(part,data){
       if(part!==partId)return;
       total+=data.length;
       if(total<=4194304)chunks.push(typeof data==="string"?Uint8Array.from(data,c=>c.charCodeAt(0)):data);
      },
      onStopRequest(req,status){
       if(!Components.isSuccessCode(status)||ambiguous||!total||total>4194304)return reject();
       const bytes=new Uint8Array(total);let n=0;
       for(const chunk of chunks){bytes.set(chunk,n);n+=chunk.length;}
       resolve({type,bytes});
      }
     },{bodyformat:"decode",strformat:"typedarray"});
     MailServices.messageServiceFromURI(uri).streamMessage(uri,listener,null,null,false,"",true);
    });
   }
   async function raster(bytes,type,name){
    if(!(type==="image/png"?[137,80,78,71,13,10,26,10].every((v,i)=>bytes[i]===v):bytes[0]===255&&bytes[1]===216))throw Error();
    const bm=await w.createImageBitmap(new w.Blob([bytes],{type}));
    try{
     const canvas=make(d,"canvas"),ratio=Math.min(1,1800/Math.max(bm.width,bm.height));
     canvas.width=Math.max(1,Math.round(bm.width*ratio));canvas.height=Math.max(1,Math.round(bm.height*ratio));
     canvas.getContext("2d").drawImage(bm,0,0,canvas.width,canvas.height);
     canvas.setAttribute("role","img");canvas.setAttribute("aria-label",name);return canvas;
    }finally{bm.close();}
   }
   function richMessage(source,h,uri){
    if(!source||source.length>1500000)return null;
    const parser=Cc["@mozilla.org/parserutils;1"].getService(Ci.nsIParserUtils);
    const flags=parser.SanitizerDropForms|parser.SanitizerCidEmbedsOnly|parser.SanitizerAllowStyle;
    // The parser's fragment is never connected to chrome. Rebuild only text
    // and known formatting. No source attributes, CSS rules or resource URLs.
    // libmime rewrites cid: to a local message URL. Discard the URL and
    // retain only its numeric part index. The local reader still requires Content-ID.
    source=source.replace(/(\bsrc\s*=\s*["'])(?:mailbox|imap|news):[^"'<>]*?[?&](?:amp;)?part=(1(?:\.\d+)+)(?=[&"'])[^"'<>]*/gi,"$1cid:cb-part:$2");
    const frag=parser.parseFragment(source,flags,false,null,d.body);
    const rich=box("cbRich"),tags=new Set("p div span section article header footer br hr b strong em i u s del small sub sup pre code ul ol li h1 h2 h3 h4 h5 h6 blockquote table tbody thead tfoot caption th tr td".split(" "));
    let remaining=14000,blocked=false;
    function copy(node,parent,depth){
     if(--remaining<0||depth>60)throw Error("Message too complex");
     if(node.nodeType===3){parent.append(d.createTextNode(node.data));return;}
     if(node.namespaceURI!=="http://www.w3.org/1999/xhtml")return;
     const tag=node.localName;
     if(["script","style","iframe","embed","object","form","template","link","meta","base"].includes(tag))return;
     if(tag==="img"){
      const src=node.getAttribute("src")||"",alt=node.getAttribute("alt")?.trim().slice(0,160);
      if(/^cid:.{1,512}$/i.test(src)){
       const label=alt||tr("Grafiki w treści","Inline images");
       const pick=btn("paperclip",tr("Podgląd","Preview")+" · "+label,async()=>{
        if(pick.disabled||!pick.isConnected)return;
        pick.disabled=true;
        try{
         const {bytes,type}=await inlineRaster(h,uri,decodeURIComponent(src.slice(4)));
         const canvas=await raster(bytes,type,label);
         if(pick.isConnected)pick.replaceWith(canvas);
        }catch{pick.replaceWith(make(d,"span","cbImageAlt",tr("Podgląd niedostępny. Otwórz w oknie.","Preview unavailable. Open in a window.")));}
       });
       pick.classList.add("cbInlineImage");parent.append(pick);
      }else{
       blocked=true;
       if(alt)parent.append(make(d,"span","cbImageAlt",alt));
      }
      return;
     }
     let dest=parent;
     if(tag==="a"){
      let url;
      try{url=new w.URL(node.getAttribute("href"));}catch{}
      if(url&&["http:","https:"].includes(url.protocol)&&!url.username&&!url.password&&url.href.length<3000){
       dest=make(d,"button","cbWebLink");dest.type="button";dest.title=url.href;
       dest.addEventListener("click",event=>{
        event.stopPropagation();
        if(!rich.isConnected||!top.confirm(tr("Otwórz w przeglądarce?","Open in browser?")+"\n\n"+url.href))return;
        try{ChromeUtils.importESModule("resource:///modules/LinkHelper.sys.mjs").openLinkExternally(url.href);}catch{notify();}
       });
       parent.append(dest);
      }
     }else if(tags.has(tag)){
      dest=make(d,tag);parent.append(dest);
      if(tag==="td"||tag==="th"){
       for(const attr of ["colspan","rowspan"]){
        const n=Number(node.getAttribute(attr));if(Number.isInteger(n)&&n>1&&n<=32)dest.setAttribute(attr,n);
       }
      }
      const css=node.style;
      if(/^(bold|[6-9]00)$/.test(css.fontWeight))dest.style.fontWeight="bold";
      if(css.fontStyle==="italic")dest.style.fontStyle="italic";
      if(css.textDecorationLine==="underline")dest.style.textDecoration="underline";
      if(/^(center|right|left|start|end)$/.test(css.textAlign))dest.style.textAlign=css.textAlign;
     }
     if(tag==="blockquote"&&o.quotes&&parent===rich){
      const details=make(d,"details","cbQuoted");details.append(make(d,"summary","",tr("Cytowana treść i podpis","Quoted text and signature")),dest);parent.append(details);
     }
     for(const child of node.childNodes)copy(child,dest,depth+1);
    }
    for(const node of frag.childNodes)copy(node,rich,0);
    if(!rich.textContent.trim())return null;
    if(blocked){
     const notice=box("cbRemote",tr("Pominięto obrazy","Images omitted"));
     notice.append(make(d,"span","",tr("Widok","View")+" → "+tr("Otwórz oryginał","Open original")));rich.append(notice);
    }
    return rich;
   }
   function threadFiles(mime,files,h,uri){
    const items=[];
    for(const f of mime?.allUserAttachments||[]){
     if(f.isExternal||!f.partName||! /^(mailbox|imap|news):/i.test(f.url||"")||f.contentType==="text/x-moz-deleted")continue;
     try{
      const name=(f.name||f.partName).replace(/[\u202a-\u202e\u2066-\u2069]/g,"_");
      const item=new AttachmentInfo({contentType:f.contentType,url:f.url,name,uri,message:h,isExternalAttachment:false});
      if(!item.hasFile||!item.isAllowedURL)continue;
      items.push({item,name,size:f.size,type:f.contentType.toLowerCase()});
     }catch{}
    }
    if(!items.length)return;
    const head=box("cbFileHeading"),grid=box("cbFileTiles"),stage=box("cbThreadStage");
    const count=tr("Załączniki","Attachments")+" ("+items.length+")";
    const live=()=>files.isConnected&&h.folder?.getUriForMsg(h)===uri;
    const action=(key,title,fn,icon=false)=>btn(key,title,async e=>{
     const node=e.currentTarget;
     if(!live()||node.disabled)return;
     node.disabled=true;
     try{await fn();}catch{if(live())notify();}finally{node.disabled=false;}
    },icon);
    const fold=btn("paperclip",count,()=>{
     grid.hidden=!grid.hidden;fold.setAttribute("aria-expanded",String(!grid.hidden));close();
    });
    fold.setAttribute("aria-expanded","true");head.append(fold);
    if(items.length>1)head.append(action("get",tr("Zapisz wszystkie","Save all"),()=>AttachmentInfo.saveAttachments(items.map(f=>f.item),top.browsingContext)));
    files.append(head,grid,stage);
    let revision=0,active=null;
    function close(){
     revision++;stage.hidden=true;stage.replaceChildren();
     active?.setAttribute("aria-expanded","false");active=null;
    }
    close();
    async function preview(entry,pick){
     if(active===pick){close();return;}
     close();active=pick;pick.setAttribute("aria-expanded","true");
     const seq=revision,{item,name,size,type}=entry;
     const limit=type==="text/plain"?2097152:10485760;
     const bar=box("cbStageBar"),body=box("cbStageBody",tr("Wczytywanie…","Loading…"));
     bar.append(make(d,"strong","",name),btn("closeInfo","×",close));
     bar.lastChild.title=tr("Zamknij","Close");bar.lastChild.setAttribute("aria-label",bar.lastChild.title);
     stage.hidden=false;stage.append(bar,body);
     try{
      if(size>limit)throw Error();
      const bytes=new Uint8Array(await item.fetchAttachment());
      if(seq!==revision||!live())return;
      if(!bytes.length||bytes.length>limit)throw Error();
      if(type==="text/plain"){
       body.replaceChildren(make(d,"pre","",new w.TextDecoder().decode(bytes)));return;
      }
      const canvas=await raster(bytes,type,name);
      if(seq===revision&&live())body.replaceChildren(canvas);
     }catch{if(seq===revision)body.textContent=tr("Podgląd niedostępny. Otwórz w oknie.","Preview unavailable. Open in a window.");}
    }
    for(const entry of items){
     const {name,item,size,type}=entry;
     const ext=name.match(/\.([a-z0-9]{1,6})$/i)?.[1].toLowerCase()||"";
     const canPreview=({"text/plain":["txt"],"image/png":["png"],"image/jpeg":["jpg","jpeg"]})[type]?.includes(ext);
     const tile=box("cbThreadFile"),open=()=>item.open(top.browsingContext);
     const pick=action("pickFile",(canPreview?tr("Podgląd","Preview"):tr("Otwórz","Open"))+" · "+name,()=>canPreview?preview(entry,pick):open());
     pick.replaceChildren(make(d,"b","cbExt",ext.toUpperCase()||"•"));
     const meta=box("cbFileMeta");
     meta.append(make(d,"span","",name),make(d,"small","",size>=0?size<1024?size+" B":(size/1024).toLocaleString(o.lang,{maximumFractionDigits:1})+" KB":type));
     pick.append(meta);tile.append(pick);
     if(canPreview){
      pick.setAttribute("aria-expanded","false");
      tile.append(action("tabs",tr("Otwórz","Open")+" · "+name,open,true));
     }
     tile.append(action("get",tr("Zapisz","Save")+" · "+name,()=>item.save(top.browsingContext),true));
     grid.append(tile);
    }
   }
