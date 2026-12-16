"""From the project directory run python tests/lifecycle.py 162.0 with Thunderbird unpacked under 162.0/thunderbird/ and the XPI in dist/."""
from pathlib import Path
from package_path import xpi, offline
import tempfile,sys,time,json,base64,socket,subprocess,os
from email.message import EmailMessage
from email.policy import SMTP
v=sys.argv[1]
with tempfile.TemporaryDirectory(dir='.') as tmp:
 root=Path(tmp).resolve()
 box=root/'Mail/Local Folders';box.mkdir(parents=True)
 prefs={'marionette.port':2895,'ui.systemUsesDarkTheme':1,'mail.rights.version':999,'mail.shell.checkDefaultClient':False,'mail.provider.enabled':False,'mail.accountmanager.accounts':'account1','mail.accountmanager.localfoldersserver':'server1','mail.accountmanager.defaultaccount':'account1','mail.account.account1.server':'server1','mail.server.server1.hostname':'Local Folders','mail.server.server1.userName':'nobody','mail.server.server1.type':'none','mail.server.server1.directory':str(box),'mail.server.server1.directory-rel':'[ProfD]Mail/Local Folders','mail.threadpane.listview':1,'mail.pane_config.dynamic':2,'mail.uidensity':2,'mail.openMessageBehavior':1,'mailnews.start_page.enabled':False,'datareporting.policy.dataSubmissionPolicyBypassNotification':True,'mail.biff.show_alert':False,'mailnews.default_view_flags':1,'mail.account.account1.identities':'id1','mail.identity.id1.useremail':'biuro@example.test','mail.identity.id1.fullName':'Biuro','mail.identity.id1.valid':True}
 offline(prefs)
 (root/'user.js').write_text(''.join('user_pref('+json.dumps(k)+','+json.dumps(val)+');\n' for k,val in prefs.items()))

 count=50000 if "--large" in sys.argv else 10000
 with (box/'Marina').open('wb') as f:
  for i in range(count):
   f.write((f'From - Mon Dec 14 12:00:00 2026\r\nFrom: Contact {i} <test{i}@example.test>\r\nTo: Test <biuro@example.test>\r\nMessage-ID: <{i}@example.test>\r\nSubject: Test {i}\r\nDate: Mon, 14 Dec 2026 12:00:00 +0100\r\n\r\nContent {i}\r\n\r\n').encode())
 p=subprocess.Popen([v+'/thunderbird/thunderbird','-headless','-no-remote','-profile',str(root),'--marionette','--remote-allow-system-access'],env=dict(os.environ,MOZ_REMOTE_ALLOW_SYSTEM_ACCESS='1',MOZ_HEADLESS_WIDTH='1920',MOZ_HEADLESS_HEIGHT='1080'),stdout=open(v+'.log','w'),stderr=subprocess.STDOUT)
 try:
  for _ in range(80):
   try:s=socket.create_connection(('127.0.0.1',2895),timeout=15);break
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
   time.sleep(.5);Path(v+name+'.png').write_bytes(base64.b64decode(send('WebDriver:TakeScreenshot',full=False)['value']))

  def snapshot():
   return js('''const p=Services.prefs;return ["mail.pane_config.dynamic","mail.uidensity","mail.openMessageBehavior","mail.threadpane.listview","mail.threadpane.cardsview.rowcount"].map(k=>p.getIntPref(k,-1)).concat(a.paneLayout.messagePaneSplitter.isCollapsed)''')
  js('w.resizeTo(1660,940);a.displayFolder("mailbox://nobody@Local%20Folders/Marina")')
  for _ in range(120):
   if js("return a.gDBView?.rowCount") == count:break
   time.sleep(.25)
  assert js("return a.gDBView.rowCount")==count
  def residue():return js('''return [...new Set([d,a.document,a.messageBrowser.contentDocument].flatMap(doc=>[...doc.querySelectorAll("*")].flatMap(e=>[...e.getAttributeNames().filter(n=>n.startsWith("cb-")),...[...e.classList,e.id].filter(k=>/^cb[A-Z]/.test(k)),...[...e.style||[]].filter(n=>n.startsWith("--cb-"))])))].concat(Services.prefs.getChildList("extensions.classicbird.saved."))''')
  def switch(action):
   js('const {AddonManager}=ChromeUtils.importESModule("resource://gre/modules/AddonManager.sys.mjs");w.cbTestDone=false;AddonManager.getAddonByID("{565b5f33-1ed0-4c2e-95d2-6235940dd277}").then(addon=>addon.'+action+'()).then(()=>w.cbTestDone=true)')
   for _ in range(60):
    if js('return w.cbTestDone'):break
    time.sleep(.2)
   assert js('const ok=w.cbTestDone;delete w.cbTestDone;return ok')
   time.sleep(1.5)
  before=snapshot()
  print("initial",before)
  for cycle in range(2):
   send("Addon:Install",path=os.path.abspath(xpi),temporary=True)
   time.sleep(2)
   js('t.switchToTab(t.tabInfo[0])');time.sleep(.6)
   assert js('return d.querySelectorAll("#cbBar").length')==1
   js('d.querySelector("#cbLayoutPopup [data-layout=bottom]").doCommand()');time.sleep(.6)
   print("installed",snapshot())
   assert snapshot()[:3]==[0,2,0]
   for view in (1,0):
    js(f'Services.prefs.setIntPref("mail.threadpane.listview",{view})');time.sleep(.6)
    for i in (0,500,count//4,3*count//4,count-1,100):
     js(f'a.threadTree.scrollToIndex({i},true);a.threadTree.selectedIndex={i}')
     time.sleep(.16)
    time.sleep(.6)
    stats=js('return [a.gDBView.rowCount,a.threadTree.selectedIndex,a.document.querySelectorAll("#threadTree tr").length]')
    print(view,stats)
    assert stats[:2]==[count,100] and 0<stats[2]<500
   if cycle==0:
    js('Services.prefs.setIntPref("mail.threadpane.listview",1)');time.sleep(.6)
    switch("disable")
    print("disabled",snapshot(),residue())
    assert snapshot()==before and not residue()
    switch("enable")
    assert js('return d.querySelectorAll("#cbBar").length')==1
   if cycle:js('Services.prefs.setIntPref("mail.openMessageBehavior",2)')
   js('d.querySelector("#cbLayoutPopup [data-layout=window]").doCommand()');time.sleep(.45)
   assert snapshot()[-1]
   send("Addon:Uninstall",id="{565b5f33-1ed0-4c2e-95d2-6235940dd277}");time.sleep(1.2)
   leftovers=residue()
   expected=before.copy()
   if cycle:expected[3]=0;expected[2]=2
   print("removed",snapshot(),leftovers)
   assert snapshot()==expected and not leftovers
 finally:
  try:send('Marionette:Quit',flags=['eForceQuit']);p.wait(timeout=4)
  except:p.terminate();p.wait()
