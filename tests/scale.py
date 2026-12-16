"""From the project directory run python tests/scale.py 162.0 with Thunderbird unpacked under 162.0/thunderbird/ and the XPI in dist/."""
from pathlib import Path
from package_path import xpi, offline
import tempfile,sys,time,json,base64,socket,subprocess,os
from email.message import EmailMessage
from email.policy import SMTP
v=sys.argv[1]
dark=int('--dark' in sys.argv)
port=2891+2*dark+int('esr' in v)
with tempfile.TemporaryDirectory(dir='.') as tmp:
 root=Path(tmp).resolve()
 box=root/'Mail/Local Folders';box.mkdir(parents=True)
 prefs={'marionette.port':port,'ui.systemUsesDarkTheme':dark,'mail.rights.version':999,'mail.shell.checkDefaultClient':False,'mail.provider.enabled':False,'mail.accountmanager.accounts':'account1','mail.accountmanager.localfoldersserver':'server1','mail.accountmanager.defaultaccount':'account1','mail.account.account1.server':'server1','mail.server.server1.hostname':'Local Folders','mail.server.server1.userName':'nobody','mail.server.server1.type':'none','mail.server.server1.directory':str(box),'mail.server.server1.directory-rel':'[ProfD]Mail/Local Folders','mail.threadpane.listview':1,'mail.pane_config.dynamic':0,'mailnews.start_page.enabled':False,'datareporting.policy.dataSubmissionPolicyBypassNotification':True,'mail.biff.show_alert':False,'mailnews.default_view_flags':1,'mail.account.account1.identities':'id1','mail.identity.id1.useremail':'biuro@example.test','mail.identity.id1.fullName':'Biuro','mail.identity.id1.valid':True}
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
  print(send('Addon:Install',path=os.path.abspath(xpi),temporary=True));time.sleep(2)
  print(js('w.resizeTo(1780,960);t.switchToTab(t.tabInfo[0]);return t.tabInfo.map(x=>x.title)'));time.sleep(.6)
  js('a.displayFolder("mailbox://nobody@Local%20Folders/Marina")');time.sleep(.8)
  js('a.sortController.sortThreaded()');time.sleep(.5)
  js('a.paneLayout.messagePaneSplitter.height=440;if(!a.gDBView.isContainerOpen(0))a.gDBView.toggleOpenState(0);a.threadTree.selectedIndex=2');time.sleep(.9)

  if '--peer' in sys.argv:
   import zipfile
   peer=root/'peer.xpi'
   with zipfile.ZipFile(peer,'w') as archive:
    archive.writestr('manifest.json',json.dumps({'manifest_version':2,'name':'Header companion','version':'1.0','browser_specific_settings':{'gecko':{'id':'companion@example.test'}},'message_display_action':{'default_title':'Review message details','default_icon':'icon.png'}}))
    archive.write('src/shiftbird-16.png','icon.png')
   print(send('Addon:Install',path=str(peer),temporary=True));time.sleep(1)
   print(m('return [...q("#header-view-toolbar").children].map(e=>e.id)'))
  for scale in ('1.0','1.25','1.5','1.75','2.0'):
   js(f'Services.prefs.setCharPref("layout.css.devPixelsPerPx","{scale}")');time.sleep(.65)
   js(f'w.resizeTo({int(1860/float(scale))},{int(1020/float(scale))})');time.sleep(.65)
   for layout in [0,2]:
    js(f'Services.prefs.setIntPref("mail.pane_config.dynamic",{layout})');time.sleep(.75)
    if layout:js('a.paneLayout.messagePaneSplitter.width=480');time.sleep(.5)
    info=m('''const bar=q("#header-view-toolbar"),day=q(".cbDay"),r=bar.getBoundingClientRect();
     return [w.devicePixelRatio,b.innerWidth,h.getAttribute("cb-buttons"),bar.scrollWidth-bar.clientWidth,r.right-b.innerWidth,day.textContent,day.clientWidth,[...bar.querySelectorAll(".toolbarbutton-text,.cbHeaderAction>span")].filter(e=>e.clientWidth&&e.scrollWidth>e.clientWidth+1).length]''')
    strip=js("""const s=a.document.querySelector('.cbStrip');
     return [s.clientWidth,s.scrollWidth,[...s.children].filter(x=>x.title&&x.getAttribute('aria-label')&&(x.querySelector('span').clientWidth||x.querySelector('svg')?.getBoundingClientRect().width)).length]""")
    print(scale,layout,info,strip)
    assert strip[0]>0 and strip[0]+1>=strip[1] and strip[2]==4
    if '--peer' in sys.argv:
     assert m("""const p=q('[id^="companion_example_test-"]'),r=p.getBoundingClientRect();return r.width>0&&r.left>=0&&r.right<=b.innerWidth+1""")
    shot(("dark" if dark else "light")+"scale"+scale+"-"+str(layout))
    assert abs(info[0]-float(scale))<.03 and info[3]<=2 and info[4]<=2 and info[5] and info[6] and not info[7]
 finally:
  try:send('Marionette:Quit',flags=['eForceQuit']);p.wait(timeout=4)
  except:p.terminate();p.wait()
