const test=require("node:test"),assert=require("node:assert/strict"),vm=require("node:vm"),fs=require("node:fs");
const code=["core","service"].map(k=>fs.readFileSync("src/ai/"+k+".js","utf8")).join("\n");
function setup(){
  const sent=[],events=[];
  const data={assistant:{enabled:true,model:"demo",timeout:2,url:"http://127.0.0.1:19876/v1"}};
  const ctx={URL,AbortController,TextDecoder,TextEncoder,setTimeout,clearTimeout,
    api:{runtime:{onMessage:{addListener(){}}},permissions:{contains:async()=>ctx.allowed},
    classicBird:{aiResult:async msg=>events.push(JSON.parse(msg))}},
    allowed:true,safeLocal:{get:async()=>data},respond:()=>Response.json({choices:[{message:{content:"OK"}}]}),
    fetch:async(url,opt)=>{sent.push({url,opt});return ctx.respond()}};
  vm.runInNewContext(fs.readFileSync("src/common.js","utf8").split("// Only the privileged adapter")[0].replace("const api=browser;","")+code,ctx);
  const a={op:"prepare",request:4,body:"Plan private@example.test +48 500 123 456",url:data.assistant.url,action:"summary",language:"pl",tone:"neutral",length:"short"};
  return {ctx,data,sent,events,go:(opts={})=>ctx.aiRequest({...a,...opts})};
}
for(const [label,settings,expected] of [
  ["off",{enabled:false},"disabled"],["missing model",{model:""},"disabled"],
  ["different provider",{url:"https://other.example/v1"},"disabled"],
  ["key deleted",{requiresKey:true},"key"],["revoked permission",{},"permission"]
]){
  test("no transfer / "+label,async()=>{
    const {ctx,data,sent,events,go}=setup();
    Object.assign(data.assistant,settings);if(label==="revoked permission")ctx.allowed=false;
    await go();assert.equal(sent.length,0);assert.equal(events.at(-1).error,expected);
  });
}
for(const [label,body,expected] of [
  ["invalid JSON","<html>private-case</html>","connection"],["missing choices","{}","response"],
  ["no choices",'{"choices":[]}',"response"],["blank response",'{"choices":[{"message":{"content":" "}}]}',"response"],
  ["invalid type",'{"choices":[{"message":{"content":42}}]}',"response"],
  ["size limit","x".repeat(2097153),"limit"]
]){
 test("bad provider / "+label,async()=>{
  const {ctx,events,go}=setup();ctx.respond=()=>new Response(body);
  await go();assert.equal(events.at(-1).error,expected);
  assert(!JSON.stringify(events).includes("private-case"));
 });
}
for(const status of [400,401,403,404,408,413,429,500,502,503,504]){
 test("HTTP "+status+" hides provider body",async()=>{
  const {ctx,events,go,sent}=setup();ctx.respond=()=>new Response("private-case",{status});
  await go();assert.equal(events.at(-1).error,"HTTP "+status);assert.equal(sent.length,1);
  assert(!JSON.stringify(events).includes("private-case"));
 });
}
test("preview, masking, immutable approval, no retry",async()=>{
 const {sent,events,go}=setup();await go({preview:true});
 const preview=JSON.parse(events.at(-1).preview);
 assert.equal(sent.length,0);assert(!/private@|500 123/.test(JSON.stringify(preview)));
 await go({op:"generate",body:"unexpected"});
 const {url,opt}=sent[0];assert.deepEqual(JSON.parse(opt.body),preview);
 assert.equal(url,"http://127.0.0.1:19876/v1/chat/completions");
 assert.deepEqual([opt.redirect,opt.credentials,opt.cache,opt.referrerPolicy],["error","omit","no-store","no-referrer"]);
 await go({op:"generate"});assert.equal(sent.length,1);
});
test("fragmented UTF-8 SSE",async()=>{
 const {ctx,events,go}=setup();
 const bytes=new TextEncoder().encode('data: {"choices":[{"delta":{"content":"Łódź ⚓"}}]}\r\n\r\ndata: [DONE]\n');
 ctx.respond=()=>new Response(new ReadableStream({start(c){for(const b of bytes)c.enqueue(Uint8Array.of(b));c.close()}}),{headers:{"Content-Type":"text/event-stream"}});
 await go();assert.equal(events.at(-1).result,"Łódź ⚓");
});
test("parallel previews stay attached to their own window",async()=>{
 const {sent,go}=setup();
 await Promise.all([1,2].map(request=>go({request,preview:true,body:"case-"+request})));
 await go({op:"cancel",request:1});await go({op:"generate",request:2});
 assert.equal(sent.length,1);assert(sent[0].opt.body.includes("case-2"));assert(!sent[0].opt.body.includes("case-1"));
});
