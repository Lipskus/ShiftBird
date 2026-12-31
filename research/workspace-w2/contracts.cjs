const test=require("node:test"),assert=require("node:assert/strict");
const {fixtureTree,validatePage,safePlain}=require("./fixture/core.js");
const f=(id,accountId,name,subFolders=[])=>({id,accountId,name,subFolders});
const accounts=()=>[
 {id:"local",type:"none",rootFolder:{subFolders:[f("a","local","ShiftBirdW2Inbox",[f("b","local","ShiftBirdW2Child")])]}},
 {id:"mirror",type:"pop3",rootFolder:{subFolders:[f("c","mirror","ShiftBirdW2Inbox")]}}
];
test("same display name in two accounts is not an identity",()=>{const n=fixtureTree(accounts());assert.deepEqual(n.map(x=>[x.key,x.folder.id]),[["primary","a"],["child","b"],["mirror","c"]]);});
test("reject additional account, missing child and mismatched account",()=>{
 const a=accounts();assert.throws(()=>fixtureTree([...a,a[0]]));a[0].rootFolder.subFolders[0].subFolders=[];assert.throws(()=>fixtureTree(a));
 const b=accounts();b[1].rootFolder.subFolders[0].accountId="local";assert.throws(()=>fixtureTree(b));
});
test("pagination rejects duplicate or out-of-folder IDs",()=>{
 const n=fixtureTree(accounts())[0],seen=new Set(),m={id:1,folder:n.folder};
 validatePage({messages:[m]},n,seen);assert.throws(()=>validatePage({messages:[m]},n,seen));
 assert.throws(()=>validatePage({messages:[{id:2,folder:{id:"c",accountId:"mirror"}}]},n,seen));
});
const headers={"content-type":["text/plain; charset=utf-8"]};
const plain=()=>({decryptionStatus:"none",contentType:"message/rfc822",parts:[{contentType:"text/plain",body:"<b>literal</b>"}]});
test("plain text returns unmodified strings, never markup",()=>assert.equal(safePlain(headers,plain()),"<b>literal</b>"));
test("reject unsupported MIME and decrypted/ambiguous content",()=>{
 for(const ct of ["text/html","multipart/signed","application/pkcs7-mime"])assert.equal(safePlain({"content-type":[ct]},plain()),null);
 const a=plain();a.decryptionStatus="skipped";assert.equal(safePlain(headers,a),null);
 const b=plain();b.parts.push({contentType:"text/plain",body:"ambiguous"});assert.equal(safePlain(headers,b),null);
 const c=plain();c.parts[0].headers={"content-disposition":["attachment"]};assert.equal(safePlain(headers,c),null);
 const d=plain();d.parts[0].body="x".repeat(4097);assert.equal(safePlain(headers,d),null);
 assert.equal(safePlain({"content-type":["text/plain","text/html"]},plain()),null);
});
