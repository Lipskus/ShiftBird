"""From the project directory run python tests/ai_restart.py 162.0 with Thunderbird unpacked under 162.0/thunderbird/ and the XPI in dist/."""
from pathlib import Path
from package_path import xpi, offline
import hashlib
import tempfile,sys,time,json,base64,socket,subprocess,os
from email.message import EmailMessage
from email.policy import SMTP
v=sys.argv[1]
light='--light' in sys.argv
port=3361+int("esr" in v)+2*int("--custom" in sys.argv)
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
 for expected in ["QA-STORED","QA-RESTORED"]:
  binary=os.getenv("SB_BINARY",v+"/thunderbird/thunderbird")
  if "--cross-client" in sys.argv and expected=="QA-STORED":binary=os.environ["ESR_BINARY"]
  print("Client:",binary)
  p=subprocess.Popen([binary,'-headless','-no-remote','-profile',str(root),'--marionette','--remote-allow-system-access'],env=dict(os.environ,MOZ_REMOTE_ALLOW_SYSTEM_ACCESS='1',MOZ_HEADLESS_WIDTH='1920',MOZ_HEADLESS_HEIGHT='1080'),stdout=open(v+'restart.log','w' if expected=='QA-STORED' else 'a'),stderr=subprocess.STDOUT)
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
   import zipfile
   pkg=root/'fixture.xpi'
   package=xpi
   if "--from-130" in sys.argv and expected=="QA-STORED":
    package=Path("downloads/ShiftBird-1.3.0.xpi")
    assert hashlib.sha256(package.read_bytes()).hexdigest()=="a2c0c74e1c396dd4b288cad40c716fae76561a371df35826b9fa98d8b0245bf0"
   print(expected,package)
   with zipfile.ZipFile(package) as z,zipfile.ZipFile(pkg,'w') as dst:
    for name in z.namelist():
     data=z.read(name)
     if name=="manifest.json" and package!=xpi and int(v.split(".")[0])>162:
      manifest=json.loads(data)
      manifest["browser_specific_settings"]["gecko"]["strict_max_version"]=v.split(".")[0]+".*"
      data=json.dumps(manifest).encode()
      print("Test-only ceiling override for historical fixture")
     if name=="background.js":data+=b'\nsetTimeout(()=>panel("options","ai"),2400);'
     if name=="options.html":data=data+b'<script defer src="driver.js"></script>'
     dst.writestr(name,data)
    dst.writestr("driver.js",Path("tests/ai_restart_driver.js").read_bytes())
   addon=send("Addon:Install",path=str(pkg),temporary=True)["value"]
   time.sleep(2)
   for i in range(65):
    time.sleep(.2)
    title=js('return t.currentTabInfo.title')
    if title and 'QA-' in title:break
   print(title)
   assert expected in title
   assert js('return t.tabInfo.length')==2,'duplicate settings tab'
   js('while(t.tabInfo.length>1)t.closeTab(t.tabInfo.at(-1))')
  finally:
   if "--crash" in sys.argv and expected=="QA-STORED":
    # Kill only the disposable client after the acknowledged writes.
    p.kill();p.wait(timeout=10);s.close();time.sleep(1)
   else:
    try:send('Marionette:Quit',flags=['eForceQuit']);p.wait(timeout=4)
    except:p.terminate();p.wait()

  for file in root.rglob("*"):
   if file.is_file() and not file.is_symlink() and file.stat().st_size<64000000:
    data=file.read_bytes()
    assert not any("Synthetic_Key-93".encode(enc) in data for enc in ["utf-8","utf-16le"]),file
  print("Synthetic marker scan OK")
