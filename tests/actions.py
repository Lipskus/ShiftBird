"""From the project directory run python tests/actions.py 162.0 with Thunderbird unpacked under 162.0/thunderbird/ and the XPI in dist/."""
from pathlib import Path
from package_path import xpi, offline
import tempfile,sys,time,json,base64,socket,subprocess,os
from email.message import EmailMessage
from email.policy import SMTP
v=sys.argv[1]
mode=sys.argv[2] if len(sys.argv)>2 else "smart"
light='--light' in sys.argv
port=2911+10*light+["smart","classic","extended"].index(mode)*2+int("esr" in v)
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
  def shot(name):
   time.sleep(.5);Path(v+('light-' if light else '')+name+'.png').write_bytes(base64.b64decode(send('WebDriver:TakeScreenshot',full=False)['value']))
  import zipfile
  pkg=xpi.resolve()
  if "--probe" in sys.argv:
   import reader_probe
   pkg=reader_probe.instrument(pkg,root)
  if mode!="smart":
   with zipfile.ZipFile(pkg) as src,zipfile.ZipFile(root/"variant.xpi","w") as out:
    for name in src.namelist():
     data=src.read(name)
     if name=="common.js": data=data.replace(b'actionLayout:"smart"',b'actionLayout:"'+mode.encode()+b'"')
     out.writestr(name,data)
   pkg=root/"variant.xpi"
  print(send("Addon:Install",path=str(pkg),temporary=True));time.sleep(2)
  print(js('w.resizeTo(1850,905);t.switchToTab(t.tabInfo[0]);return t.tabInfo.map(x=>x.title)'));time.sleep(.6)
  js('a.displayFolder("mailbox://nobody@Local%20Folders/Marina")');time.sleep(.8)
  js('a.sortController.sortThreaded()');time.sleep(.5)
  js('a.paneLayout.messagePaneSplitter.height=420;if(!a.gDBView.isContainerOpen(0))a.gDBView.toggleOpenState(0);a.threadTree.selectedIndex=2');time.sleep(.9)

  def state():
   return m('''const bar=d.querySelector("#cbBar"),list=el=>[...el.children].filter(x=>x.clientWidth).map(x=>(x.dataset.action||x.id||x.className)+(x.disabled?"!":""));return [a.gDBView.numSelected,h.getAttribute("cb-actions"),list(bar),list(q("#header-view-toolbar"))]''')
  print("main",state())
  n,layout,bar,header=state()
  assert n==1 and "fileTo" in bar
  assert ("reply" in bar)==(mode!="smart")
  assert ("hdrForwardButton" in header)==(mode!="classic")
  assert ("hdrTrashButton" in header)==(mode=="extended")
  if mode!="smart":
   shot("actions-"+mode)
   sys.exit()
  if "--probe" in sys.argv:
   reader_probe.run(js)
   sys.exit(0)
  shot("actions-main")
  js('d.querySelector("#cbBar [data-action=fileTo]").click()');time.sleep(.6)
  print(js('return [...d.querySelectorAll("menupopup[mode=filing]")].map(x=>[x.state,x.children.length])'))
  js('for(const menu of d.querySelectorAll("menupopup[mode=filing]"))menu.hidePopup()')
  js('a.paneLayout.messagePaneSplitter.isCollapsed=true');time.sleep(.75);print("collapsed",state());assert "reply" in state()[2];shot("actions-list")
  js('a.paneLayout.messagePaneSplitter.isCollapsed=false;Services.prefs.setIntPref("mail.pane_config.dynamic",2)');time.sleep(.8)
  js('a.paneLayout.messagePaneSplitter.width=885');time.sleep(.45);print("side",state());assert "reply" not in state()[2];shot("actions-side")
  js('a.threadTree.selectedIndices=[2,3]');time.sleep(.6);print("multi",state());assert state()[0]==2 and "archive" in state()[2] and "reply" not in state()[2]
  js('a.threadTree.selectedIndex=2');time.sleep(.6)
  js('const {MailUtils}=ChromeUtils.importESModule("resource:///modules/MailUtils.sys.mjs");MailUtils.openMessageInNewWindow(a.gDBView.getMsgHdrAt(2),a.gViewWrapper)')
  time.sleep(2)
  def reader(code):return js('const R=Services.wm.getMostRecentWindow("mail:messageWindow"),D=R.document,M=D.getElementById("messageBrowser").contentDocument,Q=k=>M.querySelector(k);'+code)
  geom=reader('return [D.querySelector("#cbBar").clientWidth,Q("#messageHeader").getAttribute("cb-actions"),Q("#header-view-toolbar").getBoundingClientRect().top,Q("#expandedsubjectRow").getBoundingClientRect().top]');print(geom);assert geom[:2]==[0,'reader'] and geom[2]<geom[3]
  # Escape dismisses the active layer and restores the trigger, keeping the reader alive.
  for detail in (False,True):
   reader('Q(".cbViewWrap>.cbBtn").click()')
   assert reader('return M.activeElement===Q(".cbViewMenu [data-action=messageInfo]")')
   if detail:reader('M.activeElement.click()')
   assert reader('return !!Q(".cbViewWrap > :popover-open")')
   reader('R.dispatchEvent(new R.KeyboardEvent("keydown",{key:"Escape",bubbles:true,cancelable:true}))')
   time.sleep(.15)
   assert reader('return !Q(".cbViewWrap > :popover-open")&&M.activeElement===Q(".cbViewWrap>.cbBtn")')
  print("reader Escape OK")
  mainHandle=send("WebDriver:GetWindowHandle")["value"]
  for handle in send("WebDriver:GetWindowHandles"):
   send("WebDriver:SwitchToWindow",handle=handle)
   if js('return window.document.documentElement.getAttribute("windowtype")')=='mail:messageWindow':
    reader('R.resizeTo(1520,610)');shot("actions-reader")
    assert reader('return M.defaultView.getComputedStyle(Q("#header-view-toolbox")).borderBottomWidth==="0px"')
    reader('R.resizeTo(640,590)');shot("actions-small")
    assert reader('return M.defaultView.getComputedStyle(Q("#header-view-toolbox")).borderBottomWidth==="0px"')
    break
  send("WebDriver:SwitchToWindow",handle=mainHandle)
  reader('R.close()');time.sleep(.6)
  js('d.querySelector("#cbBar [data-action=fileTo]").click()');time.sleep(.4)
  js('const pop=[...d.querySelectorAll("menupopup[mode=filing]")].find(x=>x.state==="open");[...pop.children].find(x=>x._folder?.isServer).openMenu(true)');time.sleep(.45)
  print(js('const pop=[...d.querySelectorAll("menupopup[mode=filing]")].find(x=>x.state==="open");const dest=[...pop.querySelectorAll("menuitem")].find(x=>x._folder?.name==="Target");if(dest)dest.doCommand();return [...pop.querySelectorAll("menuitem")].map(x=>x.label)'))
  time.sleep(1)
  print("after move",js('return a.gDBView.rowCount'))
  assert (box/'Target').stat().st_size>0
 finally:
  try:send('Marionette:Quit',flags=['eForceQuit']);p.wait(timeout=4)
  except:p.terminate();p.wait()
