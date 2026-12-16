"""From the project directory run python tests/recipients.py 162.0 with Thunderbird unpacked under 162.0/thunderbird/ and the XPI in dist/."""
from pathlib import Path
from package_path import xpi, offline
import tempfile,sys,time,json,base64,socket,subprocess,os
from email.message import EmailMessage
from email.policy import SMTP
v=sys.argv[1]
scheme='light' if '--light' in sys.argv else 'dark'
port=2887+int('esr' in v)+10*('--dialogs' in sys.argv)+20*(scheme=='light')
with tempfile.TemporaryDirectory(dir='.') as tmp:
 root=Path(tmp).resolve()
 box=root/'Mail/Local Folders';box.mkdir(parents=True)
 prefs={'marionette.port':port,'ui.systemUsesDarkTheme':int(scheme=='dark'),'mail.rights.version':999,'mail.shell.checkDefaultClient':False,'mail.provider.enabled':False,'mail.accountmanager.accounts':'account1','mail.accountmanager.localfoldersserver':'server1','mail.accountmanager.defaultaccount':'account1','mail.account.account1.server':'server1','mail.server.server1.hostname':'Local Folders','mail.server.server1.userName':'nobody','mail.server.server1.type':'none','mail.server.server1.directory':str(box),'mail.server.server1.directory-rel':'[ProfD]Mail/Local Folders','mail.threadpane.listview':1,'mail.pane_config.dynamic':0,'mailnews.start_page.enabled':False,'datareporting.policy.dataSubmissionPolicyBypassNotification':True,'mail.biff.show_alert':False,'mailnews.default_view_flags':1,'mail.account.account1.identities':'id1','mail.identity.id1.useremail':'biuro@example.test','mail.identity.id1.fullName':'Biuro','mail.identity.id1.valid':True}
 prefs.update({"mail.identity.id1.htmlSigText":'<strong style="color:#348dd1">Marina</strong><br>Biuro rezerwacji',"mail.identity.id1.htmlSigFormat":True,"mail.identity.id1.compose_html":True})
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

  def capture(kind,name):
   for handle in reversed(send('WebDriver:GetWindowHandles')):
    send('WebDriver:SwitchToWindow',handle=handle)
    if js('return window.document.documentElement.getAttribute("windowtype")')==kind:
     assert js('return window.document.documentElement.hasAttribute("cb-window")')
     shot(name);return
   raise AssertionError(kind)
  if '--dialogs' in sys.argv:
   js('a.displayFolder("mailbox://nobody@Local%20Folders/Marina")');time.sleep(1)
   js('w.setTimeout(()=>w.MsgFilters(),0)');time.sleep(1.5)
   capture('mailnews:filterlist','-rules-'+scheme)
   js('const f=Services.wm.getMostRecentWindow("mailnews:filterlist");f.setTimeout(()=>f.document.getElementById("newButton").click(),0)')
   time.sleep(1.5)
   capture('mailnews:filtereditor','-rule-editor-'+scheme)
   sys.exit(0)
  js('const {MailServices}=ChromeUtils.importESModule("resource:///modules/MailServices.sys.mjs");MailServices.compose.OpenComposeWindow(null,null,null,Ci.nsIMsgCompType.New,Ci.nsIMsgCompFormat.HTML,MailServices.accounts.getIdentity("id1"),null,null)')
  time.sleep(2)
  def editor(code):
   return js('const c=Services.wm.getMostRecentWindow("msgcompose"),doc=c.document,frame=doc.getElementById("messageEditor"),body=frame.contentDocument.body,sig=body.querySelector(".moz-signature"),style=el=>frame.contentWindow.getComputedStyle(el);'+code)
  print(editor('return [body.innerHTML,!!doc.querySelector(".cbTemplates")]'))
  editor('const quote=body.ownerDocument.createElement("blockquote");quote.setAttribute("type","cite");quote.textContent="Potwierdzam rezerwację.";body.append(quote)')
  original=editor('return body.innerHTML')
  def colors():
   return editor('const button=doc.querySelector("#composeToolbar2 [data-action=sun]");return [doc.documentElement.getAttribute("cb-theme"),c.getComputedStyle(doc.getElementById("composeToolbar2")).backgroundColor,c.getComputedStyle(doc.getElementById("msgSubjectContainer")).backgroundColor,style(body).backgroundColor,button.title,button.querySelector("path").getAttribute("d")]')
  initial=colors()
  for theme in [scheme,'dark' if scheme=='light' else 'light',scheme]:
   values=editor('return [style(sig).borderInlineStartWidth,style(sig).paddingInlineStart,style(sig.querySelector("strong")).color,style(body.querySelector("blockquote")).borderInlineStartWidth,!!doc.querySelector(".cbTemplates")]')
   print(theme,values)
   assert values[:3]==["0px","0px","rgb(52, 141, 209)"] and values[4]
   assert editor('return body.innerHTML')==original
   current=colors()
   capture("msgcompose","-compose-"+scheme+"-"+theme)
   print(current[:5])
   assert current[:3]==initial[:3]
   if theme==scheme:assert current==initial
   else:assert current[3]==("rgb(255, 255, 255)" if theme=="light" else "rgb(20, 29, 42)") and all(current[i]!=initial[i] for i in [3,4,5])
   assert editor('return doc.querySelector("#composeToolbar2 [data-action=sun]").getAttribute("aria-label")')==current[4]
   editor('doc.querySelector("#composeToolbar2 [data-action=sun]").click()');time.sleep(.25)
 finally:
  p.terminate();p.wait()
