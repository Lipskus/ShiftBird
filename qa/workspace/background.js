"use strict";
// Test fixture only. The disposable profile already contains the synthetic folder.
// W2 will exercise interactive Space lifecycle separately.
(async()=>{
 try{
  if(typeof browser.classicBird!=="undefined")throw Error("unexpected bridge");
  const space=await browser.spaces.create("shiftbird_w1_fixture",browser.runtime.getURL("workspace.html"),{title:"ShiftBird W1 fixture"});
  await browser.spaces.open(space.id);
 }catch{
  // Fixed error text, no profile information.
  console.error("W1 Space creation/open failed");
 }
})();
