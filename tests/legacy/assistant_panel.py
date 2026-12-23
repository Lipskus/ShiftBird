"""Run from the repository root with PYTHONPATH=tests python tests/legacy/assistant_panel.py 162.0 smart."""
from pathlib import Path
from package_path import xpi
import tempfile,sys,time,json,base64,socket,subprocess,os
from email.message import EmailMessage
from email.policy import SMTP
v=sys.argv[1]
mode=sys.argv[2] if len(sys.argv)>2 else "smart"
port=3470+20*int('light' in sys.argv)+["smart","classic","extended"].index(mode)*2+int("esr" in v)
with tempfile.TemporaryDirectory(dir='.') as tmp:
 root=Path(tmp).resolve()
 box=root/'Mail/Local Folders';box.mkdir(parents=True)
 prefs={'intl.locale.requested':'pl','marionette.port':port,'ui.systemUsesDarkTheme':1,'mail.rights.version':999,'mail.shell.checkDefaultClient':False,'mail.provider.enabled':False,'mail.accountmanager.accounts':'account1','mail.accountmanager.localfoldersserver':'server1','mail.accountmanager.defaultaccount':'account1','mail.account.account1.server':'server1','mail.server.server1.hostname':'Local Folders','mail.server.server1.userName':'nobody','mail.server.server1.type':'none','mail.server.server1.directory':str(box),'mail.server.server1.directory-rel':'[ProfD]Mail/Local Folders','mail.threadpane.listview':1,'mail.pane_config.dynamic':0,'mailnews.start_page.enabled':False,'datareporting.policy.dataSubmissionPolicyBypassNotification':True,'mail.biff.show_alert':False,'mailnews.default_view_flags':1,'mail.account.account1.identities':'id1','mail.identity.id1.useremail':'office@example.test','mail.identity.id1.fullName':'Biuro','mail.identity.id1.valid':True}
 prefs['extensions.webextensions.remote']=False
 if os.getenv('AI_EN'):prefs['intl.locale.requested']='en-US'
 prefs.update({'mail.server.server1.name':'North Pier Marina','mail.identity.id1.useremail':'office@example.test','mail.identity.id1.fullName':'Biuro Mariny','ui.systemUsesDarkTheme':int('light' not in sys.argv),'mail.threadpane.listview':0 if 'light' in sys.argv else 1})
 for entry in ['Bookings','Crew','Events','Invoices','Maintenance','Operations','Suppliers','Travel','Winter storage']:
  (box/entry).touch()
 for folder,children in [('Bookings',['Arrivals','Departures','Seasonal berths']),('Events',['Regattas','Training']),('Operations',['Dock plans','Safety'])]:
  sub=box/(folder+'.sbd');sub.mkdir()
  for entry in children:(sub/entry).touch()
 (root/'user.js').write_text(''.join('user_pref('+json.dumps(k)+','+json.dumps(val)+');\n' for k,val in prefs.items()))
 with (box/'Marina').open('wb') as f:
  subjects=['Rezerwacja miejsca w marinie na weekend – potwierdzenie terminu i godziny przypłynięcia']*3+['Updated dock plan for January','Winter regatta entries','Saturday sailing workshop','Potwierdzenie rezerwacji miejsca B12 i odbiór kluczy w biurze mariny','New gate access cards','Safety equipment checklist','Dock lighting schedule','Annual club meeting','Supplier delivery confirmation','Spring launch dates','Harbour guide update','Team lunch on Friday','Pontoon inspection report','Visitor parking permits','New members welcome pack']
  names=['Emma Carter','James Brooks','Emma Carter','Olivia Bennett','Ethan Wilson','Grace Ellis','Lucas Moore','Daniel Scott','Chloe Hayes','Nora Reed','Alex Chen','Maya Nolan','Ryan Allen','Sophie King','Noah Wells','Owen Ford','Ella Taylor','Sam Young']
  for i,name in enumerate(names,1):
   m=EmailMessage(policy=SMTP);m['From']=name+' <'+name.lower().replace(" ",".")+'@example.test>';m['To']='Biuro Mariny <office@example.test>'
   if i==3:m['Cc']='James Brooks <james.brooks@example.test>, Mia Lane <mia.lane@example.test>'
   m['Message-ID']=f'<{i}@example.test>';m['Subject']=subjects[i-1]
   if i in (2,3):m['References']='<1@example.test>';m['In-Reply-To']='<1@example.test>'
   day=14 if i<9 else 13
   hr=[12,13,14][i-1] if i<=3 else (15-i if i<9 else 26-i)
   stamp=f'{"Mon" if day==14 else "Sun"}, {day} Dec 2026 {hr:02}:{i*11%60:02}:'
   m['Date']=stamp+'42 +0000';m['Received']='from smtp.example.test by mail.example.test; '+stamp+'47 +0000'
   if i==3:
    from email.utils import formatdate
    m.replace_header('Received','from smtp.example.test by mail.example.test; '+formatdate(localtime=True))
   if i not in (4,6,9,10,14):m['X-Mozilla-Status']='0005' if i in (3,7,12) else '0001'
   bodies=['Dzień dobry,\n\nDo you have a berth for a 10-metre yacht this weekend? We will need shore power for two nights.\n\nMany thanks,\nEmma','Hi Emma,\n\nBerth B12 is available on the second pontoon. Water and shore power are included. What time do you expect to arrive?\n\nBest,\nJames','Dzień dobry,\n\nDziękuję za odpowiedź. Proszę zarezerwować miejsce B12 od soboty do poniedziałku.\nPlanujemy przypłynąć w sobotę około godziny 16.00.\n\nCzy klucz do bramy możemy odebrać w biurze mariny?\n\nPozdrawiam serdecznie,\nEmma Carter','The revised plan includes the new visitor berths on the east pontoon.','Registration closes this Friday. We have 24 boats on the starting list.','The morning session starts at 10 am in the clubhouse.','Dzień dobry, potwierdzam rezerwację miejsca B12. Klucze będą czekały w biurze mariny.','The replacement cards are ready for collection at reception.','All life rings have been checked and the list is ready for review.','The electricians will start work on the west pier on Tuesday.','Please send any agenda items by the end of the week.','Your order is scheduled to arrive on Wednesday morning.','The first launch slot is now available in March.','The new edition includes the revised approach chart.','We have reserved a table at the sailing club.','The latest inspection covered pontoons A through D.','Please register visiting vehicles at the office.','Welcome to North Pier Marina.']
   body=bodies[i-1].replace('\\n','\n')
   m.set_content(body)
   if i<=3:m.add_alternative('<html><body style="font:16px/1.5 sans-serif;padding:4px 12px">'+body.replace('\n','<br>')+'</body></html>',subtype='html')
   if i in (3,4,9):m.add_attachment(b'North Pier Marina - December 2026',maintype='text',subtype='plain',filename={3:'Szczegóły.txt',4:'Berths.txt',9:'Checklist.txt'}[i])
   if i in (4,5):m.replace_header('From','Alex <alipski@'+('first.test' if i==4 else 'second.test')+'>')
   if i==6:m.replace_header('To','User <ALIPSKI@third.test>')
   if i==7:del m['Received'];m.replace_header('From','Biuro Mariny <office@example.test>');m.replace_header('To','Lena Bell <lena@example.test>')
   if os.getenv("AI_EN"):
    if i<=3:
     m.replace_header("Subject","Weekend berth reservation and gate access")
     m.replace_header("To","Marina Office <office@example.test>")
     m.clear_content()
     m.set_content(["Hello, could you reserve a berth for my yacht this weekend?","Berth B12 is available. What time will you arrive?","Hello, I will arrive at 19:30 on Friday. Can I pick up the gate key from the harbour office? Please confirm berth B12. Thank you, Emma"][i-1])
    if i==7:m.replace_header("Subject","Berth B12 and gate access")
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
   time.sleep(.5);Path('promo-'+name+'.png').write_bytes(base64.b64decode(send('WebDriver:TakeScreenshot',full=False)['value']))
  import zipfile
  pkg=xpi.resolve()
  if mode!="smart":
   with zipfile.ZipFile(pkg) as src,zipfile.ZipFile(root/"variant.xpi","w") as out:
    for name in src.namelist():
     data=src.read(name)
     if name=="common.js": data=data.replace(b'actionLayout:"smart"',b'actionLayout:"'+mode.encode()+b'"')
     out.writestr(name,data)
   pkg=root/"variant.xpi"
  if os.environ.get("SECONDS_BASELINE"):
   with zipfile.ZipFile(os.environ["SECONDS_BASELINE"]) as old,zipfile.ZipFile(root/"seconds.xpi","w") as out:
    for name in old.namelist():
     data=old.read(name)
     if name=="background.js":
      data+=b'\nstarted.then(()=>api.storage.local.set({options:{...defaults,lang:"pl",timeSeconds:true},welcomeSeen:true}));'
     out.writestr(name,data)
   send("Addon:Install",path=str(root/"seconds.xpi"),temporary=True)
   time.sleep(3)
   js('t.switchToTab(t.tabInfo[0]);if(t.tabInfo.length>1)t.closeTab(t.tabInfo[1])')
   js('a.displayFolder("mailbox://nobody@Local%20Folders/Marina")');time.sleep(1)
   js("a.threadTree.selectedIndex=1");time.sleep(1)
   before=m('return q(".cbDay")?.textContent')
   print("Baseline",before)
   assert before and before.count(":")==2
   js("a.threadTree.selectedIndex=-1")
  print(send("Addon:Install",path=str(pkg),temporary=True));time.sleep(2)
  print(js('w.resizeTo(1680,970);t.switchToTab(t.tabInfo[0]);return t.tabInfo.map(x=>x.title)'));time.sleep(.6)
  js('if(t.tabInfo.length>1)t.closeTab(t.tabInfo[1])');time.sleep(.4)
  js('a.displayFolder("mailbox://nobody@Local%20Folders/Marina")');time.sleep(.8)
  js('a.sortController.sortThreaded()');time.sleep(.5)
  light='light' in sys.argv
  from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
  import threading
  calls=[]
  answer='Emma requests confirmation of berth B12 and asks about gate access for a Friday arrival at 19:30.' if os.getenv('AI_EN') else 'Test odpowiedzi.'
  class Test(BaseHTTPRequestHandler):
   def do_GET(self):
    calls.append(self.path);self.send_response(200);self.send_header("Content-Type","application/json");self.end_headers();self.wfile.write(b'{"data":[{"id":"demo"}]}')
   def do_POST(self):
    payload=json.loads(self.rfile.read(int(self.headers['content-length'])))
    calls.append(payload)
    self.send_response(200);self.send_header("Content-Type","text/event-stream");self.end_headers()
    reply=answer
    if "JSON array" in payload["messages"][0]["content"]:
     reply='[]' if "no-items" in payload["messages"][1]["content"] else '[{"task":"Potwierdzić rezerwację","deadline":"unknown"}]'
    for piece in [reply[:5],reply[5:]]:
     self.wfile.write(('data: '+json.dumps({'choices':[{'delta':{'content':piece}}]})+'\n\n').encode())
    self.wfile.write(b'data: [DONE]\n\n')
  srv=ThreadingHTTPServer(('127.0.0.1',0),Test)
  threading.Thread(target=srv.serve_forever,daemon=True).start()
  js('a.paneLayout.messagePaneSplitter.height=440;if(!a.gDBView.isContainerOpen(0))a.gDBView.toggleOpenState(0);a.threadTree.selectedIndex=2')
  time.sleep(1)
  assert m('return !q("[data-action=ai]")')
  js('const url=WebExtensionPolicy.getByID("{565b5f33-1ed0-4c2e-95d2-6235940dd277}").getURL("ai/settings.html");t.openTab("contentTab",{url, triggeringPrincipal:Services.scriptSecurityManager.getSystemPrincipal()})')
  time.sleep(1)
  def settings(code):
   return js('const br=t.currentTabInfo.browser,pg=br.contentDocument,el=k=>pg.getElementById(k);'+code)
  print(settings('return [br.currentURI.spec,!!pg,br.remoteType,el("url")?.value,typeof br.contentWindow.wrappedJSObject.browser]'))
  def press(k):
   settings('const u=br.contentWindow.windowUtils.setHandlingUserInput(true);try{el("'+k+'").click()}finally{u.destruct()}')

  assert not settings('return el("reviewFirst").checked')
  settings('el("enabled").checked=true;el("model").value="demo";el("url").value="http://127.0.0.1:'+str(srv.server_port)+'/v1"')
  press('save');time.sleep(1)
  print(settings('return [el("status").textContent,[...d.querySelectorAll("panel")].filter(x=>x.state==="open").map(x=>x.id)]'))
  shot('permission'+v)
  js('const p=d.getElementById("notification-popup");[...p.children].find(x=>x.id==="addon-webext-permissions-notification"&&!x.hidden&&x.button)?.button.click()')
  time.sleep(2)
  print(settings('return el("status").textContent'))
  press('test');time.sleep(1);print(settings('return el("status").textContent'));assert calls==['/v1/models']
  shot('ai-config'+v)
  js('t.closeTab(t.currentTabInfo)');time.sleep(1.3)
  print(m('return [!!q("[data-action=ai]"),w.document.querySelectorAll(".sbAI").length]'))
  m('q("[data-action=ai]").click()')
  time.sleep(.4)
  def ui(code):
   return js('const box=d.querySelector(".sbAI"),q=k=>box.querySelector(k);'+code)
  print(ui('return [box.textContent.slice(0,120),box.getBoundingClientRect().width]'))
  shot('ai-start'+v)
  ui('q(".sbPreview").click()');time.sleep(.7)
  print(ui('return [q(".sbStatus").textContent,q(".sbReview textarea")?.value.slice(0,64)]'))
  assert ui('return !q(".sbReview").hidden&&q(".sbReview textarea").value.includes("messages")')
  shot('ai-preview'+v)
  ui('q(".sbPreview").click()')
  assert ui('return q(".sbReview").hidden&&q(".sbReview textarea").value===""')
  ui('q(".sbPreview").click()');time.sleep(.7)
  expected=json.loads(ui('return q(".sbReview textarea").value'))
  assert not any(isinstance(c,dict) for c in calls)
  ui('q(".primary").click()');time.sleep(1)
  print(ui('return [q(".sbStatus").textContent,q(".sbOutput")?.value]'))
  assert ui('return q(".sbOutput").value')==answer
  assert calls[-1]==expected
  assert ui('return q(".sbBody textarea").isConnected&&!q(".sbResult").hidden&&q(".sbReview").hidden')
  shot('ai-result'+v)
  ui('q(".sbActions .sbRow").lastChild.click()');time.sleep(.4)
  assert m('return q(".cbNoteEditor textarea").value')==answer
  m('q("[data-action=cancelNote]").click()')
  assert not any("Szczegóły.txt" in str(c) for c in calls)
  m('q("[data-action=ai]").click()')
  ui('box.querySelectorAll("select")[1].value="thread";q(".sbPreview").click()')
  time.sleep(1)
  print(ui('return q(".sbStatus").textContent'))
  assert ui('return q(".sbReview textarea").value.includes("berth") || q(".sbReview textarea").value.includes("Dzień dobry")')
  ui('const el=q(".sbBody textarea");el.value="brief";el.dispatchEvent(new Event("input",{bubbles:true}))')
  assert ui('return q(".sbReview").hidden&&!q(".sbReview textarea").value')
  ui('q(".sbHead button:last-child").click()')
  assert len([c for c in calls if isinstance(c,dict)])==1
  m('q("[data-action=ai]").click()')
  assert ui('return /optional|opcjonalne/.test(q(".sbBody textarea").parentElement.textContent)')
  ui('q("select").value="tasks";q(".sbGenerate").click()');time.sleep(1)
  assert ui('return q(".sbOutput").value')=='• Potwierdzić rezerwację'
  shot('ai-tasks'+v)
  ui('q(".sbBody textarea").value="no-items";q(".sbGenerate").click()');time.sleep(1)
  assert ui('return q(".sbResult").hidden && /Brak zadań|No pending tasks/.test(q(".sbStatus").textContent)')
  ui('q(".sbHead button:last-child").click()')
  m('q("[data-action=ai]").click()')
  ui('box.querySelector("select").value="reply";q(".primary").click()');time.sleep(.7)
  assert ui('return q(".sbOutput").value')==answer
  ui('q(".sbActions .primary").click()');time.sleep(2)
  assert 'emma.carter@example.test' in js('return Services.wm.getMostRecentWindow("msgcompose").document.getElementById("toAddrContainer").querySelector("mail-address-pill").fullAddress').__str__().lower()
  print(js('return Services.wm.getMostRecentWindow("msgcompose")?.GetCurrentEditorElement().contentDocument.body.textContent.slice(0,42)'))
  assert answer in js('return Services.wm.getMostRecentWindow("msgcompose")?.GetCurrentEditorElement().contentDocument.body.textContent')
  js('Services.wm.getMostRecentWindow("msgcompose").close()')
  time.sleep(.6)
  js('a.threadTree.selectedIndex=-1;if(a.gDBView.isContainerOpen(0))a.gDBView.toggleOpenState(0);a.threadTree.selectedIndex=0')
  time.sleep(1.3)
  js('a.multiMessageBrowser.contentDocument.querySelector(".cbOpen [data-action=ai]").click()')
  ui('q(".sbPreview").click()');time.sleep(1)
  print(ui('return q(".sbStatus").textContent'))
  shot('ai-thread'+v)
  assert ui('return q(".sbStatus").textContent.endsWith("3")')
  ui('q(".sbHead button:last-child").click()')
  js('const {MailServices}=ChromeUtils.importESModule("resource:///modules/MailServices.sys.mjs");MailServices.compose.OpenComposeWindow(null,null,null,Ci.nsIMsgCompType.New,Ci.nsIMsgCompFormat.HTML,MailServices.accounts.getIdentity("id1"),null,null)')
  time.sleep(2)
  def editor(code):
   return js('const c=Services.wm.getMostRecentWindow("msgcompose"),doc=c.document,frame=doc.getElementById("messageEditor"),body=frame.contentDocument.body,sig=body.querySelector(".moz-signature"),style=el=>frame.contentWindow.getComputedStyle(el);'+code)
  editor('c.GetCurrentEditor().insertText("Wiadomość testowa");const range=body.ownerDocument.createRange();range.selectNodeContents(body.firstChild);const s=frame.contentWindow.getSelection();s.removeAllRanges();s.addRange(range);doc.querySelector("[data-action=ai]").click()')
  time.sleep(.4)
  print(editor('return doc.querySelector(".sbAI")?.textContent.slice(0,100)'))
  editor('doc.querySelector(".sbAI .primary").click()');time.sleep(.8)
  assert editor('return doc.querySelector(".sbAI .sbOutput").value')==answer
  editor('doc.querySelector(".sbAI .sbActions .primary").click()');time.sleep(.4)
  print(editor('return body.textContent.slice(0,90)'))
  assert answer in editor('return body.textContent')
  print('PASS',v)
 finally:
  try:send('Marionette:Quit',flags=['eForceQuit']);p.wait(timeout=4)
  except:p.terminate();p.wait()
