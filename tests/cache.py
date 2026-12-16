"""Run the actual native photo cache and preference helpers with stub services."""
from pathlib import Path
import subprocess
source=(Path(__file__).resolve().parents[1]/'src/native.js').read_text()
def extract(start,end):
 return source[source.index(start):source.index(end,source.index(start))]
subprocess.run(['node'],check=True,text=True,input=extract('   const photos=new Map();','   const rendered=')+extract('  const prefBackup=', '  function applyPrefs')+'''
const assert=require("node:assert/strict");
let calls=0;
const MailServices={ab:{cardForEmailAddress(addr){
 calls++;
 if(addr==="bad")return {photoURL:"https://example.test/remote"};
 if(addr==="huge")return {photoURL:"data:image/png;base64,"+"a".repeat(2200000)};
 if(addr.startsWith("img"))return {photoURL:"data:image/png;base64,"+"a".repeat(200000)};
 return {photoURL:"file:///"+addr};
}}};
for(let i=0;i<500;i++)photoFor(String(i));
assert.equal(photoFor("0"),"file:///0");
assert.equal(calls,500);
photoFor("500");
assert.equal(photos.size,500);
assert(photos.has("0")&&!photos.has("1"));
assert.equal(photoFor("bad"),"");
assert.equal(photoFor("bad"),"");
assert.equal(calls,502);
for(let i=0;i<500;i++)photoFor("img"+i);
assert(photoChars<=2097152&&photos.size===10);
assert.equal(photoChars,[...photos].reduce((n,[k,v])=>n+k.length+v.length,0));
assert(photoFor("huge").length>2097152&&!photos.has("huge"));
const data=new Map(),locked=new Set();
const Services={prefs:{prefIsLocked:k=>locked.has(k),prefHasUserValue:k=>data.has(k),getIntPref:(k,d)=>data.get(k)??d,setIntPref:(k,v)=>data.set(k,v),getStringPref:k=>data.get(k),setStringPref:(k,v)=>data.set(k,v),clearUserPref:k=>data.delete(k)}};
data.set(prefBackup+"invalid","{");
pref("invalid",1);pref("invalid",null);assert(!data.has("invalid"));
locked.add("locked");pref("locked",1);assert(!data.has("locked"));
pref("a",1);pref("a",null);assert(!data.has("a"));
data.set("b",2);pref("b",1);pref("b",3);pref("b",null);assert.equal(data.get("b"),2);
data.set("c",2);pref("c",1);data.set("c",5);pref("c",null);assert.equal(data.get("c"),5);
console.log("PASS: photo eviction, size, remote URL rejection, preference handling");
''')

# Repeated decoration must not rewrite a stable subject or leak metadata on reuse.
subprocess.run(['node'],check=True,text=True,input=extract('   function clearThread(row)', '   // Count UTF-16')+'''
const assert=require("node:assert/strict");
let changes=0;
function element(){
 const attrs=new Map();
 return {hasAttribute:k=>attrs.has(k),getAttribute:k=>attrs.get(k)??null,
 setAttribute(k,v){changes++;attrs.set(k,v)},removeAttribute(k){if(attrs.delete(k))changes++},
 toggleAttribute(k,on){if(on!==attrs.has(k))on?this.setAttribute(k,""):this.removeAttribute(k)}};
}
const subject=element(),label=element(),row=element();
row.index=1;
row.querySelector=k=>k===".subject-line"||k==="[data-total]"?subject:label;
const o={counts:true,excerpt:true},w={gViewWrapper:{showThreaded:true}},mine=new Set(["me@example.test"]);
const MailServices={headerParser:{extractHeaderAddressMailboxes:s=>s}};
const hdr={author:"me@example.test",mime2DecodedSubject:"Re: Test"};
const thread={numChildren:2,getChildHdrAt:()=>({mime2DecodedSubject:"Test"})};
const view={getLevel:i=>i===1?1:0,rowCount:3,isContainer:i=>i===0,getThreadContainingIndex:()=>thread,getMsgHdrAt:()=>hdr};
const excerpt=()=>"Example";
for(const i of [0,1,2]){
 row.index=i;decorate(view,row);
 assert.equal(label.getAttribute("cb-preview"),i===1?"Example":null);
 assert.equal(subject.getAttribute("data-total"),i===0?"2":null);
 assert.equal(row.hasAttribute("cb-end"),i===1);
 assert.equal(row.hasAttribute("cb-own"),i!==2);
 changes=0;
 for(let n=0;n<100;n++)decorate(view,row);
 assert.equal(changes,0);
}
console.log("PASS: row reuse and stable decorations");
''')

# Run the production observer queue and refresh on a synthetic virtual tree.
subprocess.run(['node'],check=True,text=True,input='''
const assert=require("node:assert/strict");
let next=0,frame=0,disposed=false,scans=0,visited=[];
const o={smartThreads:true},state={listen(){}};
const w={gDBView:{rowCount:40000},requestAnimationFrame:()=>++next};
const rows=Array.from({length:60},(_,index)=>({index,nodeType:1,closest(){return this},classList:{contains:()=>false}}));
const tree={contains:row=>rows.includes(row),querySelectorAll:()=>{scans++;return rows}};
function decorate(view,row){visited.push(row.index)}
function clearThread(){throw Error("unexpected reset")}
'''+extract('   const expanded=new Set();','   tree.toggleAttribute("cb-no-tags"')+'''
queue();refresh();
assert.equal(scans,1);assert.equal(visited.length,60);
visited=[];
for(let i=0;i<100;i++)queue([{target:rows[5],attributeName:"data-properties"}]);
queue([{target:{nodeType:3,parentElement:rows[2]}}]);
assert.equal(next,2);refresh();
assert.deepEqual(visited,[5,2]);assert.equal(scans,1);
for(const event of [{target:rows[4],attributeName:"aria-expanded"},{target:rows[3],attributeName:"id"},{target:{nodeType:1,closest:()=>null}}]){
 visited=[];queue([event]);refresh();assert.equal(visited.length,60);
}
visited=[];queue([{target:rows[7]}]);w.gDBView={rowCount:40000};refresh();assert.equal(visited.length,60);
visited=[];queue([{target:rows[9]}]);rows.splice(9,1);refresh();assert.equal(visited.length,0);
queue();refresh();assert.equal(visited.length,59);
const prior=next;disposed=true;queue();assert.equal(next,prior);
console.log("PASS: localized changes, coalescing, invalidation, removed rows and disposal");
''')

# Multiple button mutations plus height-only header changes should not
# repeatedly flush layout. Include a same-width toolbar content change.
subprocess.run(['node'],check=True,text=True,input='''
const assert=require("node:assert/strict");
let next=0,pending=new Map(),reads=0,mutate,resizeCallback;
const w={
 requestAnimationFrame(fn){pending.set(++next,fn);return next},
 cancelAnimationFrame(id){pending.delete(id)},
 MutationObserver:class{constructor(fn){mutate=fn}observe(){}disconnect(){}},
 ResizeObserver:class{constructor(fn){resizeCallback=fn}observe(){}disconnect(){}}
};
const fitActions=()=>reads++;
const state={listen(){},unload:[]},h={removeAttribute(){}},toolbar={parentElement:{}};
function flush(){for(const fn of pending.values())fn();pending.clear()}
function change(target,width,height){resizeCallback([{target,contentRect:{width,height}}])}
'''+extract('    let fitFrame=null,closed=false;', '\n   }')+'''
change(h,900,120);change(toolbar,600,26);
for(let i=0;i<100;i++)mutate();
assert.equal(pending.size,1);assert.equal(reads,0);
flush();assert.equal(reads,1);
change(h,900,155);flush();assert.equal(reads,1);
mutate();flush();assert.equal(reads,2);
change(toolbar,600,52);flush();assert.equal(reads,3);
change(h,620,155);flush();assert.equal(reads,4);
mutate();state.unload[0]();mutate();assert.equal(pending.size,0);
console.log("PASS: header batching, resize, same-width mutations and cleanup");
''')

# Use setters that count *all* writes, including assigning the same value.
subprocess.run(['node'],check=True,text=True,input='''
const assert=require("node:assert/strict");
let writes=0,events={};
function element(){
 const data={hidden:false,disabled:false,value:"",textContent:""};
 return new Proxy(data,{set(t,k,v){writes++;t[k]=v;return true}});
}
const row=element(),input=element(),toggle=element(),actions=element(),openReply=element();
const span=element(),button=element(),w={gMessageURI:"one",gMessage:{folder:{}}};
const state={listen(el,name,fn){events[name]=fn}},drafts=new Map(),requests=new Map();
const tr=(a,b)=>b,update=()=>{};
input.addEventListener=(k,fn)=>events[k]=fn;
toggle.querySelector=()=>span;
toggle.getAttribute=k=>toggle[k];
toggle.setAttribute=(k,v)=>toggle[k]=v;
actions.querySelectorAll=()=>[button];
'''+extract('    const visibility=(el,hidden)=>','    const reply=(mode="sender")')+'''
sync();assert.equal(openReply.hidden,true);
writes=0;
for(let i=0;i<100;i++){w.gMessageURI="id"+i;sync()}
assert.equal(writes,0);
input.value="private draft";events.input();
assert.equal(openReply.hidden,false);
events.MsgLoading();assert.equal(openReply.hidden,true);
w.gMessageURI="other";events.MsgLoaded();
assert.equal(input.value,"");assert.equal(openReply.hidden,true);
w.gMessageURI="id99";events.MsgLoaded();
assert.equal(input.value,"private draft");assert.equal(openReply.hidden,false);
requests.set(1,{uri:"id99"});sync();assert(openReply.disabled&&button.disabled);
requests.clear();sync();assert(!openReply.disabled&&!button.disabled);
console.log("PASS: empty drafts, visibility, draft isolation and pending state");
''')

subprocess.run(['node'],check=True,text=True,input=extract('  function routeActions(w,st,a)', '  function routeHeader(')+'''
const assert=require("node:assert/strict");
const reply={dataset:{action:"reply"},hidden:false,disabled:false};
const id=()=>({querySelectorAll:()=>[reply]}),commands={reply:"cmd_reply"};
const o={actionPlan:{moveReplies:true,replies:["reply"]}};
let calls=0;
const a={gDBView:{numSelected:1},messageBrowser:{hidden:false},
 commandController:{isCommandEnabled(cmd){calls++;return false}}};
routeActions({}, {}, a);assert(reply.hidden);assert.equal(calls,0);
a.messageBrowser.hidden=true;
routeActions({}, {}, a);assert(!reply.hidden&&reply.disabled);assert.equal(calls,1);
console.log("PASS: command state refreshed when replies reappear");
''')
