// Exercise the real persistence adapter against deterministic storage faults.
// The vault models opaque handles. The native restart suite tests profile encryption.
const fs=require("node:fs"),vm=require("node:vm"),assert=require("node:assert/strict");
const test=require("node:test");
const source=fs.readFileSync("src/common.js","utf8").split("// These presets")[0];
assert(source.includes("return {get:read"));
function profile(initial={}){
  const disk=structuredClone(initial),vault=new Map(),fault={};
  const api={storage:{local:{
    async get(keys){
      if(fault.read) throw Error("offline");
      const wanted=keys===null?Object.keys(disk):[].concat(keys);
      return structuredClone(Object.fromEntries(wanted.filter(k=>Object.hasOwn(disk,k)).map(k=>[k,disk[k]])));
    },
    async set(batch){
      if(fault.write)throw Error("disk full");
      Object.assign(disk,structuredClone(batch));
    },
    async remove(keys){
      if(fault.remove)throw Error("interrupted");
      for(const key of [].concat(keys))delete disk[key];
    }
  }},classicBird:{async protect(open,data){
    if(fault.lock)return "";
    if(open){assert(vault.has(data),"invalid handle");return vault.get(data);}
    const id=String(vault.size+1);vault.set(id,data);return id;
  }}};
  const restart=()=>vm.runInNewContext(source+"\nsafeLocal",{browser:api,crypto:require("node:crypto").webcrypto,TextEncoder});
  return {restart,disk,vault,fault};
}
const keys=["note:private-case","library","assistant","options","aiSecret","saved","importUndo","map:private"];
function plain(x){return JSON.parse(JSON.stringify(x));}
for(const key of keys){
  const payload={[key]:{text:"private-case 👩‍💻 שלום",items:["a","b",0,false]}};
  test(key+" / save, reload, delete",async()=>{
    const p=profile();await p.restart().set(payload);
    assert(!JSON.stringify(p.disk).includes("private-case"));
    assert.deepEqual(plain(await p.restart().get(key)),payload);
    await p.restart().remove(key);assert.deepEqual(p.disk,{});
  });
  test(key+" / migrate twice",async()=>{
    const p=profile(payload);await p.restart().migrate();
    const snapshot=structuredClone(p.disk);await p.restart().migrate();
    assert.deepEqual(p.disk,snapshot);
    assert.equal(Object.keys(p.disk).length,1);
    assert(!JSON.stringify(p.disk).includes("private-case"));
    assert.deepEqual(plain(await p.restart().get(null)),payload);
  });
  for(const kind of ["write","lock","read"]){
    test(key+" / "+kind+" fault preserves last saved data",async()=>{
      const p=profile();await p.restart().set(payload);
      const backup=structuredClone(p.disk);
      p.fault[kind]=true;
      await assert.rejects(kind==="read"?p.restart().get(key):p.restart().set({[key]:"replacement"}));
      assert.deepEqual(p.disk,backup);
      p.fault[kind]=false;assert.deepEqual(plain(await p.restart().get(null)),payload);
    });
  }
}
test("resume migration after interrupted legacy cleanup",async()=>{
  const p=profile({"note:a":"v1"});p.fault.remove=true;
  await assert.rejects(p.restart().migrate(),/interrupted/);
  await p.restart().set({"note:a":"v2"});p.fault.remove=false;await p.restart().migrate();
  assert.deepEqual(plain(await p.restart().get(null)),{"note:a":"v2"});
  assert.equal(Object.keys(p.disk).length,1);
});
test("reject swapped and corrupt records, restore backup",async()=>{
  const p=profile(),data={saved:[1,2],assistant:{model:"demo"}};
  await p.restart().set(data);const backup=structuredClone(p.disk);
  p.disk.saved=p.disk.assistant;await assert.rejects(p.restart().get(null),/mismatch/);
  p.disk.saved={sbSealed:1,sealed:"missing"};await assert.rejects(p.restart().get(null));
  Object.assign(p.disk,backup);assert.deepEqual(plain(await p.restart().get(null)),data);
});
test("two windows, concurrent writes, 512 unique notes",async()=>{
  const p=profile(),windows=[p.restart(),p.restart()];
  const items=Array.from({length:512},(_,i)=>["note:"+i,String(i)]);
  await Promise.all(items.map(([key,v],i)=>windows[i%2].set({[key]:v})));
  assert.deepEqual(plain(await p.restart().get(null)),Object.fromEntries(items));
});
