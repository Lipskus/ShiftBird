"""Test an upgrade from a synthetic same-ID baseline using a disposable Thunderbird profile."""
from pathlib import Path
from package_path import xpi, offline
import tempfile,sys,time,json,base64,socket,subprocess,os
from email.message import EmailMessage
from email.policy import SMTP
v=sys.argv[1]
mode=sys.argv[2] if len(sys.argv)>2 else "smart"
port=3061+["smart","classic","extended"].index(mode)*2+int("esr" in v)
with tempfile.TemporaryDirectory(dir='.') as tmp:
 root=Path(tmp).resolve()
 box=root/'Mail/Local Folders';box.mkdir(parents=True)
 prefs={'marionette.port':port,'ui.systemUsesDarkTheme':1,'mail.rights.version':999,'mail.shell.checkDefaultClient':False,'mail.provider.enabled':False,'mail.accountmanager.accounts':'account1','mail.accountmanager.localfoldersserver':'server1','mail.accountmanager.defaultaccount':'account1','mail.account.account1.server':'server1','mail.server.server1.hostname':'Local Folders','mail.server.server1.userName':'nobody','mail.server.server1.type':'none','mail.server.server1.directory':str(box),'mail.server.server1.directory-rel':'[ProfD]Mail/Local Folders','mail.threadpane.listview':1,'mail.pane_config.dynamic':0,'mailnews.start_page.enabled':False,'datareporting.policy.dataSubmissionPolicyBypassNotification':True,'mail.biff.show_alert':False,'mailnews.default_view_flags':1,'mail.account.account1.identities':'id1','mail.identity.id1.useremail':'biuro@example.test','mail.identity.id1.fullName':'Biuro','mail.identity.id1.valid':True}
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
   time.sleep(.5);Path(v+name+'.png').write_bytes(base64.b64decode(send('WebDriver:TakeScreenshot',full=False)['value']))
  import zipfile
  pkg=xpi.resolve()

  old=Path(os.environ.get('BASELINE_XPI',pkg))
  if "--historical" in sys.argv:
   import hashlib
   version=sys.argv[sys.argv.index("--historical")+1]
   digest={"1.0.3":"e995c65a753a3965caa5ef41a7da4c58c98782f10f6cc46a12284ae176f850e2",
           "1.1.4":"0443a45347b15fd34572588160d064e8b7a5072412398a49d98daa32b52a8432",
           "1.2.0":"53af30c38dfe68d8843acda81a008ef9c50ac826a758bb965af83912f3e23457",
           "1.2.1":"8d2c1910800c1a438e030c1bd5e7c860da310634774d020606ed130e9132a417"}[version]
   old=Path("qa/fixtures" if version.startswith("1.2.") else "downloads")/f"ShiftBird-{version}.xpi"
   assert hashlib.sha256(old.read_bytes()).hexdigest()==digest
  with zipfile.ZipFile(old) as src,zipfile.ZipFile(root/'baseline.xpi','w') as out:
   for name in src.namelist():
    data=src.read(name)
    if name=='manifest.json':
     manifest=json.loads(data)
     assert manifest['browser_specific_settings']['gecko']['id']=='{565b5f33-1ed0-4c2e-95d2-6235940dd277}'
     ceiling=manifest["browser_specific_settings"]["gecko"].get("strict_max_version","0")
     if int(v.split(".")[0])>int(ceiling.split(".")[0]):
      manifest["browser_specific_settings"]["gecko"]["strict_max_version"]=v.split(".")[0]+".*"
      data=json.dumps(manifest).encode()
     if old==pkg:
      manifest['version']='1.0.3pre1'
      data=json.dumps(manifest).encode()
    if name=='background.js':
     data+=b'\nstarted.then(()=>api.storage.local.set({options:{...defaults,lang:"en",actionLayout:"classic",buttons:["get","new","forward","delete"],templateButtonVersion:1},welcomeSeen:true}));'
    out.writestr(name,data)
  for label,path in [('baseline',root/'baseline.xpi'),('current',pkg)]:
   assert send('Addon:Install',path=str(path),temporary=True)['value']=='{565b5f33-1ed0-4c2e-95d2-6235940dd277}'
   time.sleep(3)
   js('w.resizeTo(1660,850);t.switchToTab(t.tabInfo[0])')
   time.sleep(1)
   print(label,js('return [t.tabInfo.map(x=>x.title),d.querySelector(".cbBrand")?.textContent,[...d.querySelectorAll("#cbBar>[data-action]")].map(b=>b.dataset.action)]'))
   if label=='baseline':
    js('while(t.tabInfo.length>1)t.closeTab(t.tabInfo[t.tabInfo.length-1])')
    time.sleep(.5)
   else:
    assert js('return t.tabInfo.length===1 && d.querySelectorAll("#cbBar").length===1 && d.querySelector(".cbBrand").textContent.includes("ShiftBird") && !!d.querySelector("#cbBar>[data-action=forward]")&&!d.querySelector("#cbBar>[data-action=archive]")')
    if old!=pkg and os.getenv("EXPECT_LEGACY"):assert js('return d.documentElement.hasAttribute("cb-legacy-tools")')
    print("Upgrade OK")
 finally:
  try:send('Marionette:Quit',flags=['eForceQuit']);p.wait(timeout=4)
  except:p.terminate();p.wait()
