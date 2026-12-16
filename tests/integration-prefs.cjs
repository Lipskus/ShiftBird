const vm=require("node:vm"),fs=require("node:fs"),assert=require("node:assert/strict");
const code=fs.readFileSync("src/common.js","utf8");
async function read(data,custom=true){
 const browser={storage:{local:{get:async()=>structuredClone(data)}},classicBird:{layout:async()=>custom?"yes":"no"}};
 return vm.runInNewContext(code+"\nprefs()",{browser});
}
(async()=>{
 for(const data of [{},{welcomeSeen:true,integrationVersion:2}]){
  const fresh=await read(data);
  assert.equal(fresh.integration,"shiftbird");
  for(const key of ["replaceMain","replaceReader","replaceCompose","replaceHeader","keepExtensions","hideDuplicates"])assert.equal(fresh[key],true);
 }
 for(const custom of [true,false]){
  const old=await read({welcomeSeen:true,integrationVersion:1},custom);
  assert.equal(old.integration,"hybrid");
  assert.equal(old.replaceHeader,!custom);
  assert.equal(old.replaceMain,false);
 }
 for(const integration of ["shiftbird","hybrid","native","legacy"]){
  const updated=await read({options:{integration,keepExtensions:false,replaceMain:false,replaceHeader:false}});
  assert.equal(updated.integration,integration);
  assert.equal(updated.keepExtensions||updated.replaceMain||updated.replaceHeader,false);
 }
 assert.equal((await read({welcomeSeen:true})).integration,"legacy");
 console.log("First run, skipped wizard and upgrade preferences OK");
})().catch(err=>{console.error(err);process.exitCode=1;});
