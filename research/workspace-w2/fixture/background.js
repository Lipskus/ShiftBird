"use strict";
// Test-only lifecycle driver. One Space, no native bridge or persistent storage.
let space, tabId, cycle=0;
browser.runtime.onMessage.addListener((message,sender)=>{
 if(sender.id!==browser.runtime.id||sender.url!==browser.runtime.getURL("workspace.html")||
    message?.type!=="w2-cycle")return;
 return Promise.resolve({cycle});
});
browser.tabs.onRemoved.addListener(async id=>{
 if(id!==tabId||cycle!==0||!space)return;
 cycle=1;
 try{tabId=(await browser.spaces.open(space.id)).id;}
 catch{console.error("W2 reopen failed");}
});
(async()=>{
 try{
  if(typeof browser.classicBird!=="undefined")throw Error("bridge");
  const accounts=await browser.accounts.list(true);
  if(accounts.length!==2||!accounts.some(a=>a.type==="none"&&a.rootFolder.subFolders.some(f=>f.name==="ShiftBirdW2Inbox"))||
     !accounts.some(a=>a.type==="pop3"&&a.rootFolder.subFolders.some(f=>f.name==="ShiftBirdW2Inbox")))throw Error("profile");
  space=await browser.spaces.create("shiftbird_w2_fixture",browser.runtime.getURL("workspace.html"),{title:"ShiftBird W2 fixture"});
  tabId=(await browser.spaces.open(space.id)).id;
 }catch{console.error("W2 setup failed");}
})();
