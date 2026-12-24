"use strict";
(async()=>{
 const status=document.getElementById("status");
 let stage="bridge";
 try{
  if(typeof browser.classicBird!=="undefined")throw Error("bridge");
  stage="permission";
  const permissions=await browser.permissions.getAll();
  for(const name of ["messagesUpdate","messagesDelete","messagesMove","accountsFolders","nativeMessaging","messagesImport","messagesModifyPermanent"]){
   if(permissions.permissions.includes(name))throw Error("permission");
  }
  if(permissions.origins?.length)throw Error("origin");
  // No broad scan or body access. Only the exact synthetic folder prepared by
  // the harness, not a similarly named folder selected by user input.
  stage="account";
  const accounts=await browser.accounts.list();
  if(accounts.length!==1||accounts[0].type!=="none")throw Error("profile");
  stage="folder";
  const tabs=await browser.mailTabs.query({});
  const matches=tabs.filter(t=>t.displayedFolder?.name==="ShiftBirdW1Synthetic"&&t.displayedFolder.accountId===accounts[0].id);
  if(matches.length!==1)throw Error("folder");
  const folder=await browser.folders.get(matches[0].displayedFolder.id);
  stage="folder-info";
  const info=await browser.folders.getFolderInfo(folder.id);
  stage="list";
  const page=await browser.messages.list(folder.id);
  if(page.id||page.messages.length!==8||info.totalMessageCount!==8||new Set(page.messages.map(m=>m.id)).size!==8)throw Error("count");
  stage="render";
  for(const msg of page.messages){
   const item=document.createElement("li");
   item.textContent=msg.subject;
   document.getElementById("messages").append(item);
  }
  status.textContent="8 synthetic message headers; no writes or bodies.";
  document.title="QA!PASS W1_STANDARD_WORKSPACE (8 headers)";
 }catch{
  status.textContent="Fixture prerequisites failed.";
  document.title="ERR W1_STANDARD_WORKSPACE "+stage;
 }
})();
