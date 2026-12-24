"""From the project directory run python tests/integration.py 162.0 with Thunderbird unpacked under 162.0/thunderbird/ and the XPI in dist/."""
from pathlib import Path
from package_path import xpi, offline
import tempfile,sys,time,json,base64,socket,subprocess,os
from email.message import EmailMessage
from email.policy import SMTP
v=sys.argv[1]
light='--light' in sys.argv
port=3161+int("esr" in v)+2*int("--custom" in sys.argv)
with tempfile.TemporaryDirectory(dir='.') as tmp:
 root=Path(tmp).resolve()
 box=root/'Mail/Local Folders';box.mkdir(parents=True)
 prefs={'marionette.port':port,'ui.systemUsesDarkTheme':int(not light),'mail.rights.version':999,'mail.shell.checkDefaultClient':False,'mail.provider.enabled':False,'mail.accountmanager.accounts':'account1','mail.accountmanager.localfoldersserver':'server1','mail.accountmanager.defaultaccount':'account1','mail.account.account1.server':'server1','mail.server.server1.hostname':'Local Folders','mail.server.server1.userName':'nobody','mail.server.server1.type':'none','mail.server.server1.directory':str(box),'mail.server.server1.directory-rel':'[ProfD]Mail/Local Folders','mail.threadpane.listview':1,'mail.pane_config.dynamic':0,'mailnews.start_page.enabled':False,'datareporting.policy.dataSubmissionPolicyBypassNotification':True,'mail.biff.show_alert':False,'mailnews.default_view_flags':1,'mail.account.account1.identities':'id1','mail.identity.id1.useremail':'biuro@example.test','mail.identity.id1.fullName':'Biuro','mail.identity.id1.valid':True}
 (box/'Target').touch()
 offline(prefs)
 (root/'user.js').write_text(''.join('user_pref('+json.dumps(k)+','+json.dumps(val)+');\n' for k,val in prefs.items()))
 with (box/'Marina').open('wb') as f:
  for i,name in enumerate(['Alicja Borowska','Adam Nowak','Alicja Borowska','Marek Kowalski','Julia Mazur','Adam Lis','Jan Nowak','Julia Mazur'],1):
   m=EmailMessage(policy=SMTP);m['From']=name+' <'+name.split()[0].lower()+'@example.test>';m['To']='Biuro Mariny <biuro@example.test>'
   if i==6:m["Reply-To"]="Biuro <adam@example.test>"
   if i in (3,4):
    m.replace_header('To','Biuro Mariny <biuro@example.test>, Marek Lis <marek@example.test>')
    m['Cc']=', '.join(f'Jan Testowy <jan{j}@example.test>' for j in range(5 if i==3 else 37))
    m['Reply-To']='Rezerwacje <rezerwacje@example.test>'
    if i==4:m['Bcc']='Anna Lis <anna@example.test>'
   m['Message-ID']=f'<{i}@example.test>';m['Subject']='Rezerwacja miejsca w marinie' if i<=3 else ['Aktualizacja harmonogramu prac na kolejny sezon · planowanie postojów i uzgodnienia z kapitanatem portu w sprawie rezerwacji miejsc','Regaty zimowe – lista zgłoszeń','Odbiór kluczy do hangaru','Zapytanie o postój sezonowy','Nowy plan miejsc'][i-4]
   if i in (2,3):m['References']='<1@example.test>';m['In-Reply-To']='<1@example.test>'
   m['Date']=f'Mon, 14 Dec 2026 {11+i if i<=3 else 15-i:02}:18:42 +0100';m['Received']=f'from smtp.example.test by mail.example.test; Mon, 14 Dec 2026 {11+i if i<=3 else 15-i:02}:18:47 +0100'
   m.set_content(['Czy w sobotę będzie wolne miejsce dla jachtu?','Proponuję miejsce B12 przy drugim pomoście.','Dzień dobry,\n\nproszę o rezerwację miejsca B12 od soboty do poniedziałku.\nCzy klucz do bramy możemy odebrać w biurze mariny?\n\nPozdrawiam serdecznie,\nAlicja Borowska'][i-1] if i<=3 else 'Dzień dobry, przesyłam szczegóły.',charset='utf-8')
   if i==3:m.add_attachment(b'Berth B12',maintype='text',subtype='plain',filename='Rezerwacja.txt')
   f.write(b'From - Mon Dec 14 12:00:00 2026\r\n'+m.as_bytes()+b'\r\n')
 p=subprocess.Popen([v+'/thunderbird/thunderbird','-headless','-no-remote','-profile',str(root),'--marionette','--remote-allow-system-access'],env=dict(os.environ,MOZ_REMOTE_ALLOW_SYSTEM_ACCESS='1',MOZ_HEADLESS_WIDTH='1920',MOZ_HEADLESS_HEIGHT='1080'),stdout=open(v+'.log','w'),stderr=subprocess.STDOUT)
 try:
  for _ in range(80):
   try:s=socket.create_connection(('127.0.0.1',port),timeout=15);break
   except:time.sleep(.25)
  def recv():
   b=b''
   while (x:=s.recv(1))!=b':':
    if not x:raise EOFError
    b+=x
   n=int(b);b=b''
   while len(b)<n:b+=s.recv(n-len(b))
   return json.loads(b)
  seq=0
  def send(cmd,**a):
   global seq
   seq+=1;data=json.dumps([0,seq,cmd,a]).encode();s.sendall(str(len(data)).encode()+b':'+data);r=recv()
   if r[2]:raise Exception(str(r[2])[:330])
   return r[3]
  print(recv());time.sleep(3)
  send('WebDriver:NewSession',capabilities={'alwaysMatch':{}})
  send('Marionette:SetContext',value='chrome')
  def js(code):
   return send('WebDriver:ExecuteScript',script='const w=Services.wm.getMostRecentWindow("mail:3pane"),d=w.document,t=d.getElementById("tabmail"),a=t.currentAbout3Pane;'+code,args=[],newSandbox=True,sandbox='system')['value']
  def m(code):return js('const b=a.messageBrowser.contentWindow,m=b.document,h=m.querySelector("#messageHeader"),q=k=>m.querySelector(k);'+code)
  store='chrome://messenger/content/messenger.xhtml'
  layout='{"showAvatar":false,"subjectLarge":false,"hideLabels":false,"buttonStyle":"default"}'
  if '--custom' in sys.argv:
   js('Services.xulStore.setValue("'+store+'","messageHeader","layout",'+json.dumps(layout)+')')
  # Test driver lives only in a temporary copy of the options page.
  import zipfile
  pkg=root/'fixture.xpi'
  with zipfile.ZipFile(xpi) as src,zipfile.ZipFile(pkg,'w') as dst:
   for name in src.namelist():
    data=src.read(name)
    if name=='options.js':
     data+=b'''
if(location.hash==="#welcome"&&location.search===""){
 const skip=setInterval(()=>{
  const mode=document.querySelector("input[name=integration]:checked");
  if(mode?.value==="shiftbird"){
   clearInterval(skip);
   document.querySelector("#reset").click();
  }
 },50);
}
if(location.search){
      const timer=setInterval(()=>{
       if(!document.querySelector("#restoreNative"))return;
       clearInterval(timer);
       const mode=location.search.slice(1).split("&")[0];
       if(mode.startsWith("addresses-")){
        document.querySelector("#nav3").click();
        const limit=mode.slice(10);
        for(const [id,value] of [["recipientLimit",limit],["headerStyle",limit==="n6"?"dense":"modern"]]){
         const input=document.getElementById(id);
         input.value=value;
         input.dispatchEvent(new Event("change",{bubbles:true}));
        }
        document.querySelector("#save").click();
        return;
       }
       if(mode==="diag"){
        runDiagnostics().then(()=>document.title="TEST "+document.querySelector("#diagnosis").innerText);
        return;
       }
       if(mode==="hide")document.querySelector("#keepExtensions").click();
       else document.querySelector(mode==="restore"?"#restoreNative":"[name=integration][value="+mode+"]").click();
       document.querySelector("#save").click();
      },50);
     }'''
    dst.writestr(name,data)
  print(send("Addon:Install",path=str(pkg),temporary=True));time.sleep(2)
  print(js('w.resizeTo(1850,905);t.switchToTab(t.tabInfo[0]);return t.tabInfo.map(x=>x.title)'));time.sleep(.6)
  assert js('return t.tabInfo.length')==1, "Wizard did not skip with ShiftBird selected"
  js('a.displayFolder("mailbox://nobody@Local%20Folders/Marina")');time.sleep(.8)
  js('a.sortController.sortThreaded()');time.sleep(.5)
  js('a.paneLayout.messagePaneSplitter.height=420;if(!a.gDBView.isContainerOpen(0))a.gDBView.toggleOpenState(0);a.threadTree.selectedIndex=2');time.sleep(.9)

  js('const {MailUtils}=ChromeUtils.importESModule("resource:///modules/MailUtils.sys.mjs");MailUtils.openMessageInNewWindow(a.gDBView.getMsgHdrAt(2),a.gViewWrapper)')
  time.sleep(2)
  def reader(code):return js('const R=Services.wm.getMostRecentWindow("mail:messageWindow"),D=R.document,M=D.getElementById("messageBrowser").contentDocument,Q=k=>M.querySelector(k);'+code)
  js('const {MailServices}=ChromeUtils.importESModule("resource:///modules/MailServices.sys.mjs");MailServices.compose.OpenComposeWindow(null,null,null,Ci.nsIMsgCompType.New,Ci.nsIMsgCompFormat.HTML,MailServices.accounts.getIdentity("id1"),null,null)')

  time.sleep(2)
  addon='{565b5f33-1ed0-4c2e-95d2-6235940dd277}'
  def select(key):
   js('const url=WebExtensionPolicy.getByID("'+addon+'").getURL("options.html?'+key+'&'+str(time.time_ns())+'");t.openTab("contentTab",{url,triggeringPrincipal:Services.scriptSecurityManager.getSystemPrincipal()})')
   time.sleep(2)
   if key=="diag":
    title=js('return t.currentTabInfo.title')
    print("diagnostics",title)
    assert 'Powielony przycisk' in title and 'Nakładanie przycisków' in title and 'Ucięta zawartość' in title
   js('t.switchToTab(t.tabInfo[0])')
   time.sleep(1)
  def check():
   result=reader('''const C=Services.wm.getMostRecentWindow("msgcompose").document;
    const visible=x=>!!x?.getBoundingClientRect().width;
    return [visible(d.querySelector('#cbBar')),!!Q('#messageHeader[cb-modern]'),visible(D.querySelector('#mail-bar3')),!!C.querySelector('[data-action=saveDraft]'),d.documentElement.hasAttribute('cb-native-tools'),d.documentElement.hasAttribute('cb-full-main'),d.documentElement.hasAttribute('cb-dedup'),d.querySelectorAll('#cbBar').length];''')
   print('state',result)
   return result
  own='--custom' not in sys.argv
  assert check()==[True,True,False,True,False,True,True,1]
  if own:
   # Message 3 has two direct recipients, five copies and a distinct Reply-To.
   for limit,style,cc in [("n6","dense",4),("all","modern",5)]:
    select("addresses-"+limit)
    probe="""const list=q(".cbAddressBrief"),head=q("#messageHeader");
     const count=k=>list.querySelectorAll('[data-field="'+k+'"] .cbContact').length;
     const date=q(".cbTimeline").getBoundingClientRect();
     return [head.getAttribute("cb-style"),count("to"),count("cc"),
       list.querySelector('[data-more="cc"]')?.textContent||"",
       date.width>0&&date.right>head.getBoundingClientRect().right-40,
       list.scrollWidth<=list.clientWidth+1];"""
    for result in [m(probe),reader("const q=Q;"+probe)]:
     assert result==[style,2,cc,"+1" if cc==4 else "",True,True],result
    if cc==4:
     assert m("""q('[data-more="cc"]').click();
      const nodes=[...m.querySelectorAll('.cbAddressBrief :is([data-field="to"],[data-field="cc"]) .cbContact')];
      return nodes.length===7&&new Set(nodes.map(n=>n.title)).size===7;""")
     assert m("""q('[data-more="cc"]').click();return q('[data-more="cc"]').getAttribute("aria-expanded")==="false" """)
   select("addresses-first")
   assert m('return !!q(".cbAddressBrief [data-group=to]")&&!q(".cbListed")')
  js("""const bar=d.querySelector("#cbBar");
   for(let i=0;i<2;i++){
    const el=d.createElementNS("http://www.w3.org/1999/xhtml","button");
    el.dataset.action="fixture";el.textContent="Truncated test button";el.style.cssText="position:absolute;left:200px;top:3px;width:16px;overflow:hidden;white-space:nowrap";bar.append(el);
   }""")
  select("diag")
  js('d.querySelectorAll("[data-action=fixture]").forEach(el=>el.remove())')
  for key in ['hybrid','shiftbird','hide','restore','hybrid']:
   select(key)
   result=check()
   assert result=={'hide':[True,True,False,True,False,True,True,1],'hybrid':[True,own,True,False,False,False,True,1],'shiftbird':[True,True,False,True,False,True,True,1],'restore':[False,False,True,False,True,False,False,1]}[key]
   # Simulate late-added native, unknown and extension buttons without writing toolbar state.
   buttons=js("""const target=d.querySelector('#unifiedToolbarContent');
    return ['write-message','test-custom','ext-example@test'].map(key=>{
     const x=d.createElementNS("http://www.w3.org/1999/xhtml","li");
     x.setAttribute("item-id",key);x.textContent="Test";target.append(x);
     const visible=w.getComputedStyle(x).display!=="none";x.remove();return visible;
    })""")
   print("custom buttons",buttons)
   assert buttons==[key=="restore",key not in ("hide","shiftbird"),key!="hide"]
   assert js('return !!d.querySelector("[item-id=search-bar]").clientWidth')==(key=="restore")
   js('t.switchToTab(t.tabInfo.at(-1))')
   time.sleep(.5)
  js('t.switchToTab(t.tabInfo[0])')
  send('Addon:Uninstall',id=addon);time.sleep(1)
  assert check()==[False,False,True,False,False,False,False,0]
  if not own:assert js('return Services.xulStore.getValue("'+store+'","messageHeader","layout")')==layout
  print("Integration OK")
 finally:
  try:send('Marionette:Quit',flags=['eForceQuit']);p.wait(timeout=4)
  except:p.terminate();p.wait()
