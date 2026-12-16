const test=require("node:test"),assert=require("node:assert/strict"),vm=require("node:vm"),fs=require("node:fs");
process.env.TZ="Europe/Warsaw";
const source=fs.readFileSync("src/native.js","utf8");
const ctx={o:{lang:"pl"},Ci:{nsMsgFolderFlags:{SentMail:512}},Date:class extends Date{
 constructor(...args){super(...(args.length?args:["2026-03-29T18:00:00Z"]))}
}};
vm.runInNewContext(source.slice(source.indexOf("function stampData("),source.indexOf("function dateControl(")),ctx);
for(const [label,iso,expected] of [
 ["before spring shift","2026-03-29T00:59:53Z","01:59"],
 ["after spring shift","2026-03-29T01:00:52Z","03:00"],
 ["previous local day","2026-03-28T22:59:59Z","28.03.2026 23:59"],
 ["current local midnight","2026-03-28T23:00:00Z","00:00"],
 ["first autumn hour","2026-10-25T00:19:00Z","25.10.2026 02:19"],
 ["second autumn hour","2026-10-25T01:19:00Z","25.10.2026 02:19"],
 ["leap day","2024-02-29T12:23:09Z","29.02.2024 13:23"],
 ["broken","broken",""]
])test("date / "+label,()=>assert.equal(ctx.headerStamp(Date.parse(iso)),expected));
const base=Date.parse("2026-03-29T00:59:53Z");
for(const [label,out,delta,raw,main,receipt] of [
 ["inbox",false,10,base,base+10000,true],["sent",true,10,base,base,true],
 ["no receipt",false,null,base,base,false],["clock skew",false,-4,base,base-4000,true],
 ["mirrored date",false,0,base,base,false],["missing header",false,0,NaN,base,false],
 ["different raw send",false,0,base-9000,base,true]
])test("stamp / "+label,()=>{
 const x=ctx.stampData({date:base*1000,getUint32Property:()=>delta===null?0:base/1000+delta,
  folder:{isSpecialFolder:f=>out&&f===512}},raw);
 assert.equal(x.main,main);assert.equal(Number.isFinite(x.received),receipt);
});
const p=vm.runInNewContext(fs.readFileSync("src/parse.js","utf8")+"\n;({cards,parseCSV,csvCell,guess})",
 {atob,TextDecoder,cbLanguages:{},tr:s=>s});
for(const [label,h,k] of [["given","givenName","FirstName"],["national","Nazwisko","LastName"],["company","organizacja","Company"],["mobile","komórka","CellularNumber"],["mail","E-mail","PrimaryEmail"],["unknown","???",""]]){
 test("map / "+label,()=>assert.equal(p.guess(h),k));
}
for(const [label,sep,text] of [["quotes",",",'a"b'],["multiline",";","A\nB"],["tab","\t","x\ty"],["semicolon",";","a;b"],["emoji",",","Łódź ⚓"],["RTL",";","שלום عربي"],["spaces",";","   x  "]]){
 test("CSV / "+label,()=>assert.equal(p.parseCSV("i"+sep+p.csvCell(text),sep)[0][1],text));
}
for(const x of ["=1","+x","-x","@x","   =1","\t+x"]){
 test("spreadsheet text / "+JSON.stringify(x),()=>assert.equal(p.parseCSV(p.csvCell(x),";")[0][0],"'"+x));
}
test("CSV / unclosed quote",()=>assert.throws(()=>p.parseCSV('"aaa',",")));
test("CSV / 257 columns",()=>assert.throws(()=>p.parseCSV("a,".repeat(256)+"a",",")));
test("CSV / 256 columns",()=>assert.equal(p.parseCSV("a,".repeat(255)+"a",",")[0].length,256));
test("CSV / row limit",()=>assert.throws(()=>p.parseCSV("a\n".repeat(10001),",")));
test("vCard / unsupported encoding",()=>assert.throws(()=>p.cards("BEGIN:VCARD\nFN;ENCODING=QUOTED-PRINTABLE:test",true)));
test("LDIF / group ignored",()=>assert.equal(p.cards("objectClass: groupOfNames\ncn: Team",false).length,1));
test("LDIF / unicode",()=>assert.equal(p.cards("cn:: xYF1a2Fzeg==",false)[1][0],"Łukasz"));
test("vCard / two addresses and folded name",()=>{
 const [names,row]=p.cards("BEGIN:VCARD\r\nFN:May\r\n a\r\nEMAIL:a@example.test\r\nEMAIL:b@example.test\r\nEND:VCARD",true);
 const get=k=>row[names.indexOf(k)];
 assert.equal(get("DisplayName"),"Maya");assert.equal(get("PrimaryEmail"),"a@example.test");assert.equal(get("SecondEmail"),"b@example.test");
});
