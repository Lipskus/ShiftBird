"""Run from the repository root with PYTHONPATH=tests python tests/legacy/message_headers.py 162.0 smart."""
from pathlib import Path
from package_path import xpi
import tempfile,sys,time,json,base64,socket,subprocess,os
from email.message import EmailMessage
from email.policy import SMTP
v=sys.argv[1]
mode=sys.argv[2] if len(sys.argv)>2 else "smart"
port=3191+20*int('light' in sys.argv)+["smart","classic","extended"].index(mode)*2+int("esr" in v)
with tempfile.TemporaryDirectory(dir='.') as tmp:
 root=Path(tmp).resolve()
 box=root/'Mail/Local Folders';box.mkdir(parents=True)
 prefs={'intl.locale.requested':'pl','marionette.port':port,'ui.systemUsesDarkTheme':1,'mail.rights.version':999,'mail.shell.checkDefaultClient':False,'mail.provider.enabled':False,'mail.accountmanager.accounts':'account1','mail.accountmanager.localfoldersserver':'server1','mail.accountmanager.defaultaccount':'account1','mail.account.account1.server':'server1','mail.server.server1.hostname':'Local Folders','mail.server.server1.userName':'nobody','mail.server.server1.type':'none','mail.server.server1.directory':str(box),'mail.server.server1.directory-rel':'[ProfD]Mail/Local Folders','mail.threadpane.listview':1,'mail.pane_config.dynamic':0,'mailnews.start_page.enabled':False,'datareporting.policy.dataSubmissionPolicyBypassNotification':True,'mail.biff.show_alert':False,'mailnews.default_view_flags':1,'mail.account.account1.identities':'id1','mail.identity.id1.useremail':'office@example.test','mail.identity.id1.fullName':'Biuro','mail.identity.id1.valid':True}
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
   if i not in (4,6,9,10,14):m['X-Mozilla-Status']='0005' if i in (3,7,12) else '0001'
   bodies=['Dzień dobry,\n\nDo you have a berth for a 10-metre yacht this weekend? We will need shore power for two nights.\n\nMany thanks,\nEmma','Hi Emma,\n\nBerth B12 is available on the second pontoon. Water and shore power are included. What time do you expect to arrive?\n\nBest,\nJames','Dzień dobry,\n\nDziękuję za odpowiedź. Proszę zarezerwować miejsce B12 od soboty do poniedziałku.\nPlanujemy przypłynąć w sobotę około godziny 16.00.\n\nCzy klucz do bramy możemy odebrać w biurze mariny?\n\nPozdrawiam serdecznie,\nEmma Carter','The revised plan includes the new visitor berths on the east pontoon.','Registration closes this Friday. We have 24 boats on the starting list.','The morning session starts at 10 am in the clubhouse.','Dzień dobry, potwierdzam rezerwację miejsca B12. Klucze będą czekały w biurze mariny.','The replacement cards are ready for collection at reception.','All life rings have been checked and the list is ready for review.','The electricians will start work on the west pier on Tuesday.','Please send any agenda items by the end of the week.','Your order is scheduled to arrive on Wednesday morning.','The first launch slot is now available in March.','The new edition includes the revised approach chart.','We have reserved a table at the sailing club.','The latest inspection covered pontoons A through D.','Please register visiting vehicles at the office.','Welcome to North Pier Marina.']
   body=bodies[i-1].replace('\\n','\n')
   m.set_content(body)
   if i<=3:m.add_alternative('<html><body style="font:16px/1.5 sans-serif;padding:4px 12px">'+body.replace('\n','<br>')+'</body></html>',subtype='html')
   if i in (3,4,9):m.add_attachment(b'North Pier Marina - December 2026',maintype='text',subtype='plain',filename={3:'Szczegóły.txt',4:'Berths.txt',9:'Checklist.txt'}[i])
   if i in (4,5):m.replace_header('From','Alex <alipski@'+('first.test' if i==4 else 'second.test')+'>')
   if i==6:m.replace_header('To','User <ALIPSKI@third.test>')
   if i==7:del m['Received'];m.replace_header('From','Biuro Mariny <office@example.test>');m.replace_header('To','Lena Bell <lena@example.test>')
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
  print(send("Addon:Install",path=str(pkg),temporary=True));time.sleep(2)
  print(js('w.resizeTo(1680,970);t.switchToTab(t.tabInfo[0]);return t.tabInfo.map(x=>x.title)'));time.sleep(.6)
  js('if(t.tabInfo.length>1)t.closeTab(t.tabInfo[1])');time.sleep(.4)
  js('a.displayFolder("mailbox://nobody@Local%20Folders/Marina")');time.sleep(.8)
  js('a.sortController.sortThreaded()');time.sleep(.5)
  light='light' in sys.argv
  js('a.paneLayout.messagePaneSplitter.height=440;if(!a.gDBView.isContainerOpen(0))a.gDBView.toggleOpenState(0);a.threadTree.selectedIndex=2')
  time.sleep(1)
  def pair(name,run):
   print(name,run('return [h.getBoundingClientRect().height,q(".cbDay").textContent,q(".cbDateInfo").textContent]'))
   shot(name)
   run('q(".cbDay").click()')
   time.sleep(.2)
   assert run('return q(".cbDateInfo").matches(":popover-open")')
   shot(name+'-open')
   assert run('q(".cbDateCopy").click();return q(".cbDateCopy span").textContent.includes("✓")')
   run('q(".cbDateInfo").hidePopover()')
  for layout in ['bottom','side','window']:
   if layout=='side':
    js('Services.prefs.setIntPref("mail.pane_config.dynamic",2)');time.sleep(.8)
    js('a.paneLayout.messagePaneSplitter.width=780');time.sleep(.6)
   for i,kind in [(2,'in'),(6,'out')]:
    js('a.threadTree.selectedIndex='+str(i));time.sleep(.7)
    if layout!='window':
     pair(layout+kind,m)
     continue
    main=send("WebDriver:GetWindowHandle")["value"]
    js('const {MailUtils}=ChromeUtils.importESModule("resource:///modules/MailUtils.sys.mjs");MailUtils.openMessageInNewWindow(a.gDBView.getMsgHdrAt('+str(i)+'),a.gViewWrapper)')
    time.sleep(2)
    def reader(code):return js('const R=Services.wm.getMostRecentWindow("mail:messageWindow"),D=R.document,m=D.getElementById("messageBrowser").contentDocument,q=k=>m.querySelector(k),h=q("#messageHeader");'+code)
    for handle in send("WebDriver:GetWindowHandles"):
     send("WebDriver:SwitchToWindow",handle=handle)
     if js('return window.document.documentElement.getAttribute("windowtype")')=='mail:messageWindow':
      reader('R.resizeTo(1440,660)');time.sleep(.6)
      pair(layout+kind,reader);break
    send("WebDriver:SwitchToWindow",handle=main)
    reader('R.close()');time.sleep(.6)
 finally:
  try:send('Marionette:Quit',flags=['eForceQuit']);p.wait(timeout=4)
  except:p.terminate();p.wait()
