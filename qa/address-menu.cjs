/* Check the actual custom address menu's command routing using a fake DOM. */
const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const copies=[];
let d;
class Element{
 constructor(tag,cls="",value=""){
  this.tag=tag;this.className=cls;this.textContent=value;this.children=[];this.events={};this.style={};
  this.ownerDocument=d;this.classList={add:()=>{}};this.isConnected=true;
 }
 append(...children){this.children.push(...children);}
 setAttribute(){}
 addEventListener(name,fn){this.events[name]=fn;}
 matches(){return !!this.open;}
 showPopover(){this.open=true;}
 hidePopover(){this.open=false;}
 remove(){this.isConnected=false;d.body.children=d.body.children.filter(e=>e!==this);}
 querySelector(){return this.children.find(e=>e.tag==="button");}
 querySelectorAll(){return this.children.filter(e=>e.tag==="button");}
 focus(){d.activeElement=this;}
 contains(e){return this===e||this.children.includes(e);}
 getBoundingClientRect(){return {left:20,bottom:40};}
 getClientRects(){return [this.getBoundingClientRect()];}
 fire(type,extra={}){
  const event={type,target:this,clientX:10,clientY:20,preventDefault(){this.prevented=true;},stopPropagation(){},...extra};
  this.events[type]?.(event);return event;
 }
}
d={defaultView:{innerWidth:800,innerHeight:600,MutationObserver:class{observe(){}disconnect(){}}}};
d.body=new Element("body");d.documentElement=new Element("html");
const ctx=vm.createContext({
 make:(doc,tag,cls,value)=>new Element(tag,cls,value),
 button:(doc,key,label,fn)=>{const b=new Element("button","",label);b.click=fn;return b;},
 tr:(pl,en)=>en,
 Cc:{"@mozilla.org/widget/clipboardhelper;1":{getService:()=>({copyString:v=>copies.push(v)})}},
 Ci:{nsIClipboardHelper:{}}
});
const bind=vm.runInContext(fs.readFileSync("src/header.js","utf8")+"\nbindAddressMenu",ctx);
const target=new Element("span"),address={name:"Test User",email:"test@example.test"};
bind(target,address);
assert.equal(target.tabIndex,0);
assert.equal(target.fire("contextmenu").prevented,true);
let menu=d.body.children[0];
assert.equal(menu.open,true);
assert.deepEqual(copies,[]);
menu.querySelectorAll()[0].click();
assert.deepEqual(copies,["test@example.test"]);
assert.equal(d.body.children.length,0);
target.fire("keydown",{key:"F10",shiftKey:true});
menu=d.body.children[0];
menu.querySelectorAll()[1].click();
assert.deepEqual(copies,["test@example.test","Test User <test@example.test>"]);
target.fire("contextmenu");
menu=d.body.children[0];
menu.fire("keydown",{key:"Escape"});
assert.equal(d.body.children.length,0);
assert.equal(d.activeElement,target);
const group=new Element("button"),label=new Element("span");
group.append(label);bind(label,address,group);
group.fire("contextmenu",{target:label});
assert.equal(d.body.children.length,1);
group.fire("contextmenu",{target:label});
assert.equal(d.body.children.length,1);
d.body.children[0].querySelectorAll()[0].click();
assert.equal(copies.at(-1),address.email);
const single=new Element("button"),toLabel=new Element("span","","To"),singleAddress=new Element("span");
single.append(toLabel,singleAddress);
bind(singleAddress,address,single,true);
single.fire("click",{target:toLabel,detail:1});
assert.equal(d.body.children.length,1,"Single To label must open the menu");
d.body.children[0].querySelectorAll()[0].click();
assert.equal(copies.at(-1),address.email);
single.fire("click",{target:single,detail:0});
assert.equal(d.body.children.length,1,"Keyboard-activated single To must open the menu");
d.body.children[0].querySelectorAll()[1].click();
assert.equal(copies.at(-1),"Test User <test@example.test>");
single.fire("contextmenu",{target:toLabel});
assert.equal(d.body.children.length,1);
d.body.children[0].fire("keydown",{key:"Escape"});
assert.equal(d.body.children.length,0);
console.log("Address context menu: copy email/name, single To left/right click, keyboard and cleanup passed");
