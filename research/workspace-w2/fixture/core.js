"use strict";
// Scope limited to the exact synthetic folders, not a general message renderer.
const W2 = (() => {
 const assert=(cond,code)=>{if(!cond)throw Error(code);};
 const pause=ms=>new Promise(r=>setTimeout(r,ms));
 const types = Object.freeze({primary:125,child:3,mirror:4});
 function fixtureTree(accounts){
  assert(accounts.length===2,"account-count");
  const local=accounts.find(a=>a.type==="none"),mirror=accounts.find(a=>a.type==="pop3");
  assert(local&&mirror&&local.id!==mirror.id,"account-types");
  const pick=(root,name)=>{const a=(root?.subFolders||[]).filter(f=>f.name===name);assert(a.length===1,"folder-shape");return a[0];};
  const main=pick(local.rootFolder,"ShiftBirdW2Inbox"),child=pick(main,"ShiftBirdW2Child"),other=pick(mirror.rootFolder,"ShiftBirdW2Inbox");
  const nodes=[{key:"primary",folder:main,account:local},{key:"child",folder:child,account:local},{key:"mirror",folder:other,account:mirror}];
  assert(new Set(nodes.map(n=>n.folder.id)).size===3&&nodes.every(n=>n.folder.id&&n.folder.accountId===n.account.id),"folder-identity");
  return nodes;
 }
 function validatePage(page,node,seen){
  assert(page&&Array.isArray(page.messages)&&page.messages.length<=types[node.key],"page-size");
  for(const item of page.messages){
   assert(Number.isSafeInteger(item.id)&&item.folder?.id===node.folder.id&&item.folder?.accountId===node.account.id&&!seen.has(item.id),"message-identity");
   seen.add(item.id);
  }
  assert(seen.size<=types[node.key],"page-limit");
 }
 function safePlain(headers,full){
  const ct=headers?.["content-type"];
  if(!Array.isArray(ct)||ct.length!==1||!/^text\/plain(?:\s*;|$)/i.test(ct[0]))return null;
  if(full?.decryptionStatus!=="none"||full.contentType!=="message/rfc822"||full.parts?.length!==1)return null;
  const p=full.parts[0];
  if(p.contentType!=="text/plain"||p.parts?.length||p.name||typeof p.body!=="string"||p.body.length>4096)return null;
  const disposition=p.headers?.["content-disposition"];
  if(disposition?.some(v=>!/^inline(?:\s*;|$)/i.test(v)))return null;
  return p.body;
 }
 return Object.freeze({assert,pause,types,fixtureTree,validatePage,safePlain});
})();
if(typeof module!=="undefined")module.exports=W2;
