const test=require("node:test"),assert=require("node:assert/strict"),vm=require("node:vm"),fs=require("node:fs");
const code=fs.readFileSync("qa/workspace/workspace.js","utf8");
async function run(change){
 const lines=[],status={},calls=[];
 const document={title:"",getElementById:id=>id==="status"?status:{append:item=>lines.push(item.textContent)},createElement:()=>({})};
 const browser={
  permissions:{getAll:async()=>({permissions:["accountsRead","messagesRead","storage","compose","addressBooks"],origins:[]})},
  accounts:{list:async()=>[{id:"fixture",type:"none"}]},
  mailTabs:{query:async()=>[{displayedFolder:{name:"ShiftBirdW1Synthetic",accountId:"fixture",id:"folder"}}]},
  folders:{get:async id=>({id}),getFolderInfo:async()=>({totalMessageCount:8})},
  messages:{list:async id=>{calls.push(id);return {messages:Array.from({length:8},(_,id)=>({id,subject:"<img src=bad>"}))}}}
 };
 if(change)change(browser);
 await vm.runInNewContext(code,{browser,document});
 return {document,lines,calls,status};
}
test("read-only fixture renders header strings as text",async()=>{
 const {document,lines,calls}=await run();
 assert.match(document.title,/QA!PASS W1_STANDARD_WORKSPACE/);
 assert.equal(lines.length,8);assert.equal(lines[0],"<img src=bad>");
 assert.deepEqual(calls,["folder"]);
});
for(const [name,change] of [
 ["unexpected bridge",b=>b.classicBird={}],
 ["extra permission",b=>b.permissions.getAll=async()=>({permissions:["messagesDelete"],origins:[]})],
 ["extra account",b=>b.accounts.list=async()=>[{type:"none"},{type:"imap"}]],
 ["wrong folder",b=>b.mailTabs.query=async()=>[{displayedFolder:{name:"other",accountId:"fixture"}}]],
 ["unexpected host grant",b=>b.permissions.getAll=async()=>({permissions:[],origins:["https://example.test/*"]})]
])test("fixture refuses "+name,async()=>{
 const {document,lines,calls}=await run(change);
 assert.match(document.title,/ERR W1_STANDARD_WORKSPACE/);
 assert.deepEqual(lines,[]);assert.deepEqual(calls,[]);
});
