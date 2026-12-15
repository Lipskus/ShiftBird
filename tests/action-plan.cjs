// Run from the project root with node tests/action-plan.cjs.
const fs = require("node:fs");
const vm = require("node:vm");
const assert = require("node:assert/strict");
const planFor = vm.runInNewContext(fs.readFileSync("src/common.js","utf8")+"\nmessageActions", {browser:{}});
const replies = ["reply","all","forward"];
const individual = [...replies,"archive","spam","delete"];
const actions = [...individual,"print"];
let cases=0;
for(const actionLayout of ["smart","classic","extended"]){
 for(const showTools of [true,false]){
  for(const headBar of [true,false]){
   for(let bits=0;bits<2**actions.length;bits++){
    const buttons=Object.freeze(actions.filter((_,i)=>bits & (1<<i)));
    const o=Object.freeze({buttons,actionLayout,showTools,headBar});
    const p=planFor(o);
    const top=showTools?p.main:[];
    for(const k of individual){
     if(headBar) assert(p.header.includes(k)||top.includes(k), k+" missing");
     if(headBar&&actionLayout!=="extended")assert(!(top.includes(k)&&p.header.includes(k)), k+" duplicated");
     if(!headBar)assert.equal(top.includes(k),showTools&&buttons.includes(k));
     assert(p.thread.includes(k));
     if(headBar&&actionLayout==="smart"&&replies.includes(k))assert(p.header.includes(k));
    }
    assert.equal(p.header.includes("note"),headBar);
    assert.equal(p.header.includes("print"),headBar&&showTools&&actionLayout==="classic"&&!buttons.includes("print"));
    assert.deepEqual([...p.main],buttons.filter(k=>!p.moveReplies||!replies.includes(k)));
    cases++;
   }
  }
 }
}
console.log(cases+" toolbar plans OK");
