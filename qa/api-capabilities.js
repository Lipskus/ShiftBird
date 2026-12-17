/* Test-only code, injected into the finder of a disposable XPI by search_profiles.py.
 * No writes to mail, credentials, or real profiles. Read-only behavior checks.
 * Report presence separately from behavioral evidence and from parity.
 */
(async () => {
 const paths={
  mailTabs:["query","get","getCurrent","update","setSelectedMessages","getSelectedMessages","setQuickFilter","getListedMessages","onDisplayedFolderChanged","onSelectedMessagesChanged"],
  messageDisplay:["open","getDisplayedMessages","onMessagesDisplayed"],
  messages:["get","list","query","continueList","abortList","getFull","getRaw","listInlineTextParts","listAttachments","getAttachmentFile","openAttachment","update","archive","move","delete"],
  accounts:["list","get"],folders:["get","query","getFolderInfo"],
  spaces:["query","open"],addressBooks:["openUI","closeUI","list"],contacts:["query","list"],mailingLists:["list"],
  compose:["beginReply","getComposeDetails","setComposeDetails","addAttachment","listAttachments"],
  composeScripts:["register"],messageDisplayScripts:["register"],
  menus:["create"],commands:["getAll"],tabs:["query","update","onActivated"],
  windows:["getLastFocused","update"],runtime:["sendMessage","onMessage"],
  storage:["local"],downloads:["download"],
  // These names are probes for missing API surfaces, not supported API proposals.
  prefs:["get","set"],messageList:["addColumn"],filters:["list"],secretStorage:["get"]
 };
 try{
  const result={available:{},folder:{},mail:{},readonly:{}};
  for(const [ns,methods] of Object.entries(paths)){
   result.available[ns]=methods.filter(name=>{
    try{const item=browser[ns]?.[name];return typeof item==="function"||typeof item==="object"&&item!==null;}
    catch{return false;}
   });
  }
  // The finder is a popup. Do not query just the active tab of this window.
  const tabs=await browser.mailTabs.query({});
  const matches=tabs.filter(t=>t.displayedFolder?.name==="Marina");
  if(matches.length!==1)throw Error("Expected one synthetic Marina mail tab");
  const tab=matches[0],folder=tab.displayedFolder;
  const [uri,name]=JSON.parse(await browser.classicBird.layout("folder"));
  const verified=await browser.folders.get(folder.id);
  result.folder={nameMatches:name===verified.name&&name==="Marina",folderIdMatches:verified.id===folder.id,
    accountMatches:verified.accountId===folder.accountId,legacyUriEqualsId:uri===folder.id,
    layout:tab.layout,viewType:tab.viewType,sortType:tab.sortType,sortOrder:tab.sortOrder,
    messagePaneVisible:tab.messagePaneVisible,publicPropertyNames:Object.keys(tab).sort()};
  if(!result.folder.nameMatches||!result.folder.folderIdMatches||!result.folder.accountMatches)
   throw Error("Folder identity failed");
  result.readonly.nativeView=await browser.classicBird.layout("view");
  result.readonly.nativeDensity=await browser.classicBird.layout("density");
  result.readonly.nativeLayout=await browser.classicBird.layout("current");
  const list=await browser.messages.query({folderId:folder.id});
  const ids=new Set(),counts={total:0,withAttachment:0,attachmentBytes:false,inlineText:false};
  let page=list;
  do{
   for(const msg of page.messages){
    if(ids.has(msg.id))throw Error("Duplicate fixture message");
    ids.add(msg.id);counts.total++;
    const attachments=await browser.messages.listAttachments(msg.id);
    if(attachments.length){
      counts.withAttachment++;
      const part=await browser.messages.getAttachmentFile(msg.id,attachments[0].partName);
      counts.attachmentBytes=(await part.text())==="Berth B12";
    }
    const parts=await browser.messages.listInlineTextParts(msg.id);
    if(parts.some(p=>p.contentType==="text/plain"&&p.content.includes("B12")))counts.inlineText=true;
   }
   page=page.id?await browser.messages.continueList(page.id):null;
  }while(page);
  result.mail=counts;
  if(counts.total!==8||counts.withAttachment!==1||!counts.attachmentBytes||!counts.inlineText)
   throw Error("Synthetic fixture data mismatch");
  const bookList=await browser.addressBooks.list(false);
  result.readonly.addressBookListRead=Array.isArray(bookList);
  result.readonly.cryptoSubtle=typeof crypto.subtle?.encrypt==="function";
  result.readonly.profileEncryptionPublicNamespace=!!browser.secretStorage;
  document.title="QA!PASS API_CAPABILITIES "+JSON.stringify(result);
 }catch(error){document.title="ERR API_CAPABILITIES "+String(error);}
})();
