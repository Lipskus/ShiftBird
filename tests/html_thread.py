"""From the project directory run python tests/recipients.py 162.0 with Thunderbird unpacked under 162.0/thunderbird/ and the XPI in dist/."""
from pathlib import Path
from package_path import xpi, offline
import tempfile,sys,time,json,base64,socket,subprocess,os
from email.message import EmailMessage
from email.policy import SMTP
v=sys.argv[1]
with tempfile.TemporaryDirectory(dir='.') as tmp:
 root=Path(tmp).resolve()
 box=root/'Mail/Local Folders';box.mkdir(parents=True)
 prefs={'marionette.port':2851,'ui.systemUsesDarkTheme':1,'mail.rights.version':999,'mail.shell.checkDefaultClient':False,'mail.provider.enabled':False,'mail.accountmanager.accounts':'account1','mail.accountmanager.localfoldersserver':'server1','mail.accountmanager.defaultaccount':'account1','mail.account.account1.server':'server1','mail.server.server1.hostname':'Local Folders','mail.server.server1.userName':'nobody','mail.server.server1.type':'none','mail.server.server1.directory':str(box),'mail.server.server1.directory-rel':'[ProfD]Mail/Local Folders','mail.threadpane.listview':1,'mail.pane_config.dynamic':0,'mailnews.start_page.enabled':False,'datareporting.policy.dataSubmissionPolicyBypassNotification':True,'mail.biff.show_alert':False,'mailnews.default_view_flags':1,'mail.account.account1.identities':'id1','mail.identity.id1.useremail':'biuro@example.test','mail.identity.id1.fullName':'Biuro','mail.identity.id1.valid':True}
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
   if i==3:
    m.add_alternative("""<html><body><h3>Potwierdzenie rezerwacji</h3><p>Dzień dobry, proszę o rezerwację <strong>miejsca B12</strong>.</p><table><tr><th>Termin</th><th>Miejsce</th><th>Godzina</th></tr><tr><td>19–21 grudnia</td><td>B12</td><td>16:00</td></tr></table><p><a href="https://example.test/marina">Plan mariny</a> · Czy klucz do bramy można odebrać w biurze?</p><img src="cid:logo@test" alt="Marina"><img src="https://example.test/pixel" alt=""><blockquote>Proponuję miejsce przy drugim pomoście.</blockquote></body></html>""",subtype="html")
    pic=base64.b64decode("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=")
    m.get_payload()[1].add_related(pic,maintype="image",subtype="png",cid="<logo@test>",filename="logo.png",disposition="inline")
    m.add_attachment(pic,maintype="image",subtype="png",filename="Marina.png")
    m.add_attachment(b'Nr 215 / B12',maintype="text",subtype="plain",filename="Warunki.txt")
   if i==3:m.add_attachment(b'Berth B12',maintype='text',subtype='plain',filename='Rezerwacja.txt')
   f.write(b'From - Mon Dec 14 12:00:00 2026\r\n'+m.as_bytes()+b'\r\n')
 p=subprocess.Popen([v+'/thunderbird/thunderbird','-headless','-no-remote','-profile',str(root),'--marionette','--remote-allow-system-access'],env=dict(os.environ,MOZ_REMOTE_ALLOW_SYSTEM_ACCESS='1',MOZ_HEADLESS_WIDTH='1920',MOZ_HEADLESS_HEIGHT='1080'),stdout=open(v+'.log','w'),stderr=subprocess.STDOUT)
 try:
  for _ in range(80):
   try:s=socket.create_connection(('127.0.0.1',2851),timeout=15);break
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

  js('a.paneLayout.messagePaneSplitter.height=710;if(a.gDBView.isContainerOpen(0))a.gDBView.toggleOpenState(0);a.threadTree.selectedIndex=0');time.sleep(1.3)
  def conv(code):return js('const z=a.multiMessageBrowser.contentDocument,root=z.querySelector(".cbOpen"),q=k=>root.querySelector(k);'+code)
  print(conv('return [q(".cbLetterText").innerHTML.slice(0,1200),root.querySelectorAll(".cbThreadFile").length]'))
  shot('rich')
  assert conv('return !!q(".cbRich table")&&!!q(".cbRich strong")&&!q(".cbRich img")&&!!q(".cbWebLink")&&!!q(".cbRemote")')
  assert conv('return root.querySelectorAll(".cbThreadFile").length===3')
  conv('q(".cbInlineImage").click()');time.sleep(.6)
  print(conv('return q(".cbRich").textContent.slice(-175)'))
  assert conv('return !!q(".cbRich canvas")')
  conv('q("[data-action=pickFile]").click()');time.sleep(.6)
  assert conv('return !!q(".cbStageBody canvas")')
  conv('root.querySelectorAll("[data-action=pickFile]")[1].click()');time.sleep(.6)
  shot('txt')
  assert conv('return q(".cbStageBody").textContent.includes("B12")')
  conv('q(".cbFileHeading button").click()')
  assert conv('return q(".cbFileTiles").hidden && q(".cbThreadStage").hidden')
  conv('q(".cbFileHeading button").click();q(".cbViewWrap>.cbBtn").click();q("[data-action=format]").click()')
  assert conv('return !!q(".cbTextBody")&&!q(".cbRich")')
  shot('plain')
  conv('q(".cbViewWrap>.cbBtn").click();q("[data-action=format]").click()')
  assert conv('return !!q(".cbRich table")')
  js('Services.prefs.setIntPref("mail.pane_config.dynamic",2)');time.sleep(.7)
  for width in [730,480,350]:
   js(f'a.paneLayout.messagePaneSplitter.width={width}');time.sleep(.5)
   shot('rich'+str(width))
   print(conv('return [root.clientWidth,root.scrollWidth,q(".cbThreadFiles").clientWidth,q(".cbThreadFiles").scrollWidth]'))
   assert conv('return root.scrollWidth<=root.clientWidth+1&&q(".cbThreadFiles").scrollWidth<=q(".cbThreadFiles").clientWidth+1')
 finally:
  p.terminate();p.wait()
