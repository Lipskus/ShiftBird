const test=require("node:test"),assert=require("node:assert/strict"),vm=require("node:vm"),fs=require("node:fs");
const code=fs.readFileSync("src/common.js","utf8");
const schema=JSON.parse(fs.readFileSync("src/schema.json"))[0];
function setup(){
 const calls=[],ns={},event={addListener(fn){assert.equal(this,event);calls.push(["onAction",fn]);}};
 for(const {name} of schema.functions)ns[name]=function(...args){
  assert.equal(this,ns);calls.push([name,...args]);return Promise.resolve(name);
 };
 ns.onAction=event;
 const browser={classicBird:ns};
 const {bridge,decode}=vm.runInNewContext(code+"\n({bridge:legacyBridge,decode:decodeLegacyAction})",{browser});
 return {bridge,decode,browser,ns,calls};
}
test("every registered legacy method and all layout modes delegate unchanged",async()=>{
 const {bridge:b,calls}=setup();
 const pairs=[
  ["open",b.mail.open,[[2,1],1]],["show",b.mail.show,[2]],
  ["nativeImport",b.contacts.import,[]],["nativeContacts",b.contacts.open,[]],
  ["searchPage",b.search.page,['{"q":"fixture"}']],["searchPage",b.search.page,["stop"]],
  ["protect",b.protectedStorage.protect,[false,"fixture"]],["protect",b.protectedStorage.protect,[true,"sealed"]],
  ["configure",b.events.configure,["{}"]],["finishNote",b.events.finishNote,["fixture",false]],
  ["finishReply",b.events.finishReply,[7,-1]],["aiResult",b.events.aiResult,['{"id":7}']]
 ];
 for(const [name,fn,args] of pairs){assert.equal(await fn(...args),name);assert.deepEqual(calls.at(-1),[name,...args]);}
 const modes=schema.functions.find(f=>f.name==="layout").parameters[0].enum;
 for(const mode of modes){
  const args=mode==="saveColumns"?[mode,'{"uri":"fixture","cols":[]}']:[mode];
  assert.equal(await b.layout.run(...args),"layout");assert.deepEqual(calls.at(-1),["layout",...args]);
 }
 assert.equal(await b.layout.customHeader(),"layout");
 assert.deepEqual(calls.at(-1),["layout","customHeader"]);
 const cb=()=>{};b.events.listen(cb);assert.deepEqual(calls.at(-1),["onAction",cb]);
 assert.deepEqual([...new Set(calls.map(c=>c[0]))].sort(),[...schema.functions.map(f=>f.name),"onAction"].sort());
 assert.equal(b.search.available(),true);
});
test("no retry, masking, fallback or receiver change on faults",async()=>{
 const {bridge:b,ns,browser}=setup();
 let writes=0;ns.protect=()=>{writes++;return Promise.reject(Error("locked"));};
 await assert.rejects(b.protectedStorage.protect(false,"fixture"),/locked/);assert.equal(writes,1);
 delete ns.searchPage;assert.equal(b.search.available(),false);
 assert.throws(()=>b.search.page("stop"),/not a function/);
 delete browser.classicBird;assert.equal(b.layout.customHeader(),undefined);
 assert.throws(()=>b.mail.show(1),/undefined/);
});
test("event envelope preserves existing emitter variants and drops malformed actions",()=>{
 const {decode}=setup();
 const actions=[
  {kind:"ai",op:"prepare",request:1,body:"fixture"},{kind:"ai",op:"generate",request:1,url:"fixture"},{kind:"ai",op:"cancel",request:1},
  {kind:"aiSettings"},{kind:"manualColumns"},{kind:"note",key:"fixture",value:""},{kind:"note",key:"fixture",value:"text"},
  {kind:"layout",mode:"window",lastSide:"right",remember:true,explicit:false},
  {kind:"templates"},{kind:"contacts"},{kind:"usedTemplate",id:"fixture"},{kind:"settings"},{kind:"settings",section:"timeline"},
  {kind:"search"},{kind:"search",focusOnly:true},{kind:"search",scope:"folder",query:"fixture",folder:"fixture"},
  ...["sender","all","attach"].map(mode=>({kind:"reply",mode,id:1,request:2}))
 ];
 for(const a of actions)assert.deepEqual(JSON.parse(JSON.stringify(decode(JSON.stringify(a)))),a);
 for(const raw of [null,"{","null","[]","{}",'{"kind":"other"}','{"kind":"reply","id":"1","request":2,"mode":"sender"}','{"kind":"note","key":"fixture"}','{"kind":"ai","op":"bad","request":1}','{"kind":"search","query":42}'])assert.equal(decode(raw),null);
});
