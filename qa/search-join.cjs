/* Exercise the actual finder draft state and storage without Thunderbird. */
const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const source=fs.readFileSync("src/search.js","utf8").replace(/\ninit\(\)\.catch\(error\);\s*$/,"");
const elements={},data={};
const el=id=>elements[id]??=( {checked:false,value:"",disabled:false,hidden:false} );
for(const id of ["and","or"]){
 Object.defineProperty(el(id),"checked",{
  get(){return this.on===true;},
  set(value){this.on=value;if(value)el(id==="and"?"or":"and").on=false;}
 });
}
const ctx=vm.createContext({el,document:{querySelectorAll:()=>[]},
 safeLocal:{set:async values=>Object.assign(data,JSON.parse(JSON.stringify(values)))},
 console});
const run=code=>vm.runInContext(code,ctx);
run(source);
(async()=>{
 run('setJoin(true); active="0"; baseline=JSON.stringify(read())');
 assert.equal(run("read().and"),true);
 run("setJoin(false); remember()");
 await run("remembering");
 assert.deepEqual(data,{lastSearchProfile:"0",lastSearchJoin:false});
 run('setJoin(true); restoreJoin("0",false)');
 assert.equal(run("read().and"),false);
 assert.equal(el("update").disabled,false);
 assert.equal(el("dirty").hidden,false);
 run('setJoin(true); restoreJoin("1",false)');
 assert.equal(run("read().and"),true);
 run('restoreJoin("0",undefined)');
 assert.equal(run("read().and"),true);
 run("remember()");
 await run("remembering");
 assert.equal(data.lastSearchJoin,true);
 run('active=""; setJoin(false); remember()');
 await run("remembering");
 assert.deepEqual(data,{lastSearchProfile:"",lastSearchJoin:false});
 console.log("Search join draft: AND/OR persistence, profile isolation, dirty state and legacy fallback passed");
})().catch(err=>{console.error(err);process.exitCode=1;});
