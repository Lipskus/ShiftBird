"use strict";
function cleanHTML(source){
 const src=document.createElement("template"),out=document.createElement("div");
 src.innerHTML=String(source);
 const tags=new Set("p br hr div span b strong em i u s strike ol ul li h1 h2 h3 h4 h5 h6 blockquote pre code a table thead tbody tr th td img font sub sup".split(" "));
 function add(x,parent,depth){
  if(depth>60)return;
  if(x.nodeType===3){parent.append(document.createTextNode(x.data));return;}
  if(x.nodeType!==1||x.namespaceURI!=="http://www.w3.org/1999/xhtml")return;
  const k=x.localName;
  if(["script","style","iframe","object","embed","form","template"].includes(k))return;
  let dest=parent;
  if(tags.has(k)){
   dest=document.createElement(k==="font"?"span":k);
   if(k==="a"&&/^(https?:\/\/|mailto:|tel:)/i.test(x.getAttribute("href")||""))dest.setAttribute("href",x.getAttribute("href"));
   if(k==="img"){
    const url=x.getAttribute("src")||"";
    if(!/^data:image\/(png|jpeg|gif|webp);base64,[a-z0-9+/=]+$/i.test(url)||url.length>1400000)return;
    dest.src=url;dest.alt=x.alt||"";dest.style.maxWidth="100%";
   }
   for(const prop of ["color","backgroundColor","fontWeight","fontFamily","fontSize","fontStyle","textDecoration","textAlign","border","borderLeft","borderCollapse","borderRadius","padding","paddingLeft","width","maxWidth","lineHeight","margin","marginLeft","listStyleType","verticalAlign"]){
    const val=x.style[prop];if(val&&val.length<160&&!/url|var\(|image|\\|expression/i.test(val))dest.style[prop]=val;
   }
   if(k==="font"){if(x.color)dest.style.color=x.color;if(x.face)dest.style.fontFamily=x.face;if(x.size)dest.style.fontSize=["","10px","12px","14px","16px","20px","24px","32px"][Number(x.size)]||""}
   if(x.getAttribute("align"))dest.style.textAlign=x.getAttribute("align");
   parent.append(dest);
  }
  for(const child of x.childNodes)add(child,dest,depth+1);
 }
 for(const x of src.content.childNodes)add(x,out,0);
 return out.innerHTML;
}
function asText(html){
 const t=document.createElement("template");t.innerHTML=html;
 for(const x of t.content.querySelectorAll("br,p,li,div,tr,h1,h2,h3,blockquote"))x.after("\n");
 return t.content.textContent.replace(/\n{3,}/g,"\n\n").trim()
}
function normalizeTemplate(s){
 const html=s.format==="html"?cleanHTML(s.html||""):"";
 return {id:String(s.id||crypto.randomUUID()),title:String(s.title||"").slice(0,120),subject:String(s.subject||"").slice(0,500),format:html?"html":"text",html,body:html?asText(html):String(s.body||""),account:String(s.account||""),category:String(s.category||""),pinned:!!s.pinned,whole:!!s.whole};
}
