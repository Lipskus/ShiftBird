"""From the project directory run python tests/search_profiles.py 162.0 with Thunderbird unpacked under 162.0/thunderbird/ and the XPI in dist/."""
from pathlib import Path
from package_path import xpi, offline, connect_client, verify_network
import tempfile,sys,time,json,base64,socket,subprocess,os
from email.message import EmailMessage
from email.policy import SMTP
v=sys.argv[1]
light='--light' in sys.argv
workspace='--workspace-fixture' in sys.argv
folder_name='ShiftBirdW1Synthetic' if workspace else 'Marina'
if workspace:
 # The standard-only fixture must not run against a real or online profile.
 assert {line.split(':')[0].strip() for line in Path('/proc/net/dev').read_text().splitlines()[2:]}=={'lo'}
 assert os.environ.get('HOST_NET_NS') and os.environ['HOST_NET_NS']!=os.readlink('/proc/self/ns/net')
 assert not any(flag in sys.argv for flag in ('--accounts','--custom'))

port=3161+int("esr" in v)+2*int("--custom" in sys.argv)
with tempfile.TemporaryDirectory(dir='.') as tmp:
 root=Path(tmp).resolve()
 box=root/'Mail/Local Folders';box.mkdir(parents=True)
 prefs={'marionette.port':port,'ui.systemUsesDarkTheme':int(not light),'mail.rights.version':999,'mail.shell.checkDefaultClient':False,'mail.provider.enabled':False,'mail.accountmanager.accounts':'account1','mail.accountmanager.localfoldersserver':'server1','mail.accountmanager.defaultaccount':'account1','mail.account.account1.server':'server1','mail.server.server1.hostname':'Local Folders','mail.server.server1.userName':'nobody','mail.server.server1.type':'none','mail.server.server1.directory':str(box),'mail.server.server1.directory-rel':'[ProfD]Mail/Local Folders','mail.threadpane.listview':1,'mail.pane_config.dynamic':0,'mailnews.start_page.enabled':False,'datareporting.policy.dataSubmissionPolicyBypassNotification':True,'mail.biff.show_alert':False,'mailnews.default_view_flags':1,'mail.account.account1.identities':'id1','mail.identity.id1.useremail':'biuro@example.test','mail.identity.id1.fullName':'Biuro','mail.identity.id1.valid':True}
 (box/'Target').touch()
 multi="--accounts" in sys.argv
 if multi:
  import mailboxes
  mailboxes.configure(root,prefs)
 offline(prefs)
 (root/'user.js').write_text(''.join('user_pref('+json.dumps(k)+','+json.dumps(val)+');\n' for k,val in prefs.items()))
 with (box/folder_name).open('wb') as f:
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
 p=subprocess.Popen([os.getenv('SB_BINARY',v+'/thunderbird/thunderbird'),*([] if os.getenv("SB_DESKTOP_UI")=="1" else ["-headless"]),'-no-remote','-profile',str(root),'--marionette','--remote-allow-system-access'],env=dict(os.environ,MOZ_REMOTE_ALLOW_SYSTEM_ACCESS='1',MOZ_HEADLESS_WIDTH='1920',MOZ_HEADLESS_HEIGHT='1080'),stdout=open(v+'.log','w'),stderr=subprocess.STDOUT)
 try:
  s=connect_client(p,port)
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
  verify_network(js)
  def m(code):return js('const b=a.messageBrowser.contentWindow,m=b.document,h=m.querySelector("#messageHeader"),q=k=>m.querySelector(k);'+code)
  if workspace:
   js('t.switchToTab(t.tabInfo[0])')
   js('a.displayFolder("mailbox://nobody@Local%20Folders/ShiftBirdW1Synthetic")')
   # Threaded views can collapse several messages into a single row.
   # The native harness checks the folder count, not the visible row count.
   for _ in range(60):
    count=js('return a.gFolder?.name==="ShiftBirdW1Synthetic"?a.gFolder.getTotalMessages(false):null')
    if count==8:break
    time.sleep(.25)
   print("W1 synthetic folder total",count)
   assert count==8, "Synthetic mailbox not ready"
   import hashlib
   mailbox=box/folder_name
   before=hashlib.sha256(mailbox.read_bytes()).hexdigest()
   sys.path.insert(0,str(Path("qa").resolve()))
   from workspace_fixture import build
   pkg=root/'w1-fixture.xpi'
   print("W1 fixture SHA256",build(pkg))
   addon=send("Addon:Install",path=str(pkg),temporary=True)["value"]
   print("W1 temporary fixture installed")
   for _ in range(120):
    titles=js('return t.tabInfo.map(x=>[x.title,x.browser?.contentTitle]).flat()')
    observations=[title for title in titles if isinstance(title,str) and ("QA!PASS W1_STANDARD_WORKSPACE" in title or "ERR W1_STANDARD_WORKSPACE" in title)]
    if observations:break
    time.sleep(.25)
   # Only print fixed fixture status markers; never mail contents or tab URLs.
   print("W1 status",observations)
   assert any("QA!PASS W1_STANDARD_WORKSPACE" in title for title in observations), "Standard workspace did not pass"
   assert hashlib.sha256(mailbox.read_bytes()).hexdigest()==before, "Unexpected mailbox byte changes"
   print("QA!PASS W1_STANDARD_WORKSPACE (8 headers, mailbox bytes unchanged)")
   sys.exit(0)
  import zipfile
  pkg=root/'fixture.xpi'
  with zipfile.ZipFile(xpi) as z,zipfile.ZipFile(pkg,'w') as dst:
   for name in z.namelist():
    data=z.read(name)
    if name=="search.html":data=data.replace(b'</body>',b'<script defer src="driver.js"></script></body>')
    dst.writestr(name,data)
   dst.writestr("driver.js",Path("tests/accounts_driver.js" if multi else "tests/search_driver.js").read_bytes())
  addon=send("Addon:Install",path=str(pkg),temporary=True)["value"]
  time.sleep(2)
  js('t.switchToTab(t.tabInfo[0])');time.sleep(.6)
  js('a.displayFolder("mailbox://nobody@Local%20Folders/Marina")');time.sleep(1)
  def f7():
   js('w.dispatchEvent(new w.KeyboardEvent("keydown",{key:"F7",bubbles:true,cancelable:true}))')
   time.sleep(.8)
   for _ in range(75):
    titles=js('return Array.from(Services.wm.getEnumerator(null),w=>w.document.title)')
    if any("QA!" in t or "ERR " in t for t in titles):break
    time.sleep(.15)
   print(titles)
   assert any("QA!PASS" in title for title in titles)
  if multi:
   for name in ("First","Second"):
    js('const {MailServices}=ChromeUtils.importESModule("resource:///modules/MailServices.sys.mjs");const f=Array.from(MailServices.accounts.allServers).flatMap(s=>Array.from(s.rootFolder.subFolders)).find(x=>x.name==="'+name+'");if(!f)throw Error("missing folder");a.displayFolder(f.URI)')
    time.sleep(.8)
    assert js("return a.gDBView.rowCount")==1
   js("Services.io.offline=true")
  f7()
  if multi:js("Services.io.offline=false")
  f7()
  js('Array.from(Services.wm.getEnumerator(null)).find(v=>v.document.title.includes("QA!PASS")).close()')
  time.sleep(1)
  f7()
  time.sleep(1)
 finally:
  try:send('Marionette:Quit',flags=['eForceQuit']);p.wait(timeout=4)
  except:p.terminate();p.wait()
