"""From the project directory run python tests/drag.py 162.0 with Thunderbird unpacked under 162.0/thunderbird/ and the XPI in dist/."""
from pathlib import Path
from package_path import xpi, offline, connect_client, verify_network
import tempfile,sys,time,json,base64,socket,subprocess,os
from email.message import EmailMessage
from email.policy import SMTP
v=sys.argv[1]
light='--light' in sys.argv
port=3181+int("esr" in v)+2*int("--custom" in sys.argv)
with tempfile.TemporaryDirectory(dir='.') as tmp:
 root=Path(tmp).resolve()
 box=root/'Mail/Local Folders';box.mkdir(parents=True)
 prefs={'marionette.port':port,'ui.systemUsesDarkTheme':int(not light),'mail.rights.version':999,'mail.shell.checkDefaultClient':False,'mail.provider.enabled':False,'mail.accountmanager.accounts':'account1','mail.accountmanager.localfoldersserver':'server1','mail.accountmanager.defaultaccount':'account1','mail.account.account1.server':'server1','mail.server.server1.hostname':'Local Folders','mail.server.server1.userName':'nobody','mail.server.server1.type':'none','mail.server.server1.directory':str(box),'mail.server.server1.directory-rel':'[ProfD]Mail/Local Folders','mail.threadpane.listview':1,'mail.pane_config.dynamic':0,'mailnews.start_page.enabled':False,'datareporting.policy.dataSubmissionPolicyBypassNotification':True,'mail.biff.show_alert':False,'mailnews.default_view_flags':1,'mail.account.account1.identities':'id1','mail.identity.id1.useremail':'biuro@example.test','mail.identity.id1.fullName':'Biuro','mail.identity.id1.valid':True}
 (box/'Target').touch()
 offline(prefs)
 if "--smtp" in sys.argv:
  import sink
  server=sink.start(prefs)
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
   if i==3:m.add_attachment(b'PDF-demo',maintype='application',subtype='pdf',filename='Plan.pdf')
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
  send("Addon:Install",path=str(xpi.resolve()),temporary=True)
  time.sleep(2)
  js('t.switchToTab(t.tabInfo[0])');time.sleep(.6)
  js('a.displayFolder("mailbox://nobody@Local%20Folders/Marina")')
  time.sleep(2)
  js('const {MailUtils}=ChromeUtils.importESModule("resource:///modules/MailUtils.sys.mjs");const folder=a.gFolder;MailUtils.openMessageInNewWindow(folder.msgDatabase.getMsgHdrForMessageID("3@example.test"),a.gViewWrapper)')
  time.sleep(2)
  js('const {MailServices}=ChromeUtils.importESModule("resource:///modules/MailServices.sys.mjs");MailServices.compose.OpenComposeWindow(null,null,null,Ci.nsIMsgCompType.New,Ci.nsIMsgCompFormat.HTML,MailServices.accounts.getIdentity("id1"),null,null)')
  time.sleep(2)
  def dragjs(code):return js('const R=Services.wm.getMostRecentWindow("mail:messageWindow"),b=R.document.getElementById("messageBrowser").contentWindow,pick=b.document.querySelector(".cbPick"),c=Services.wm.getMostRecentWindow("msgcompose");'+code)
  # On busy macOS runners the compose window may exist before its drop target.
  for _ in range(100):
   if dragjs('return !!pick?.draggable && !!c?.document.getElementById("attachmentBucket") && !!c?.envelopeDragObserver'):break
   time.sleep(.2)
  else:raise TimeoutError("Attachment drag source or compose drop target was not ready")
  print(dragjs('return [pick?.textContent,pick?.draggable,!!c,typeof b.setupDataTransfer]'))
  assert dragjs("return pick.draggable")
  assert dragjs("""const dt=new b.DataTransfer();
   const accepted=pick.dispatchEvent(new b.DragEvent("dragstart",{dataTransfer:dt,bubbles:true,cancelable:true}));
   if(!accepted||dt.mozItemCount!==1)return false;
   // Headless Thunderbird has no system drag service. Supply only the source node.
   // Both the transfer and the compose drop handler are real.
   c.gDragService={getCurrentSession:()=>({sourceNode:pick})};
   const target=c.document.getElementById("attachmentBucket");
   target.dispatchEvent(new c.DragEvent("drop",{dataTransfer:dt,bubbles:true,cancelable:true}));
   return true""")
  time.sleep(1)
  files=dragjs('return Array.from(c.document.getElementById("attachmentBucket").children,x=>[x.attachment.name,x.attachment.size])')
  print(files)
  assert files==[["Rezerwacja.txt",9]]
  # A constructed DOM DataTransfer permits one item. Capture each native
  # flavor index separately to test multi-selection without an OS drag.
  assert dragjs("""b.document.querySelectorAll(".cbFileItem input").forEach(box=>box.click());
   const slots=[],dt=new b.DataTransfer();
   dt.mozSetDataAt=(flavor,data,index)=>{
    const slot=slots[index]??=new b.DataTransfer();
    slot.mozSetDataAt(flavor,data,0);
   };
   const accepted=pick.dispatchEvent(new b.DragEvent("dragstart",{dataTransfer:dt,bubbles:true,cancelable:true}));
   return accepted&&slots.map(dataTransfer=>c.envelopeDragObserver.getValidAttachments({dataTransfer})[0].name)""")==["Rezerwacja.txt","Plan.pdf"]
  print("Drop and multi-selection OK")
  if "--smtp" in sys.argv:sink.check(server,js)
 finally:
  try:send('Marionette:Quit',flags=['eForceQuit']);p.wait(timeout=4)
  except:p.terminate();p.wait()
