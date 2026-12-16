"""From the project directory run python tests/smime.py 162.0 with Thunderbird unpacked under 162.0/thunderbird/ and the XPI in dist/."""
from email.utils import formatdate
from pathlib import Path
from package_path import xpi, offline
import tempfile,sys,time,json,base64,socket,subprocess,os
from email.message import EmailMessage
from email.policy import SMTP
v=sys.argv[1]
with tempfile.TemporaryDirectory(dir='.') as tmp:
 root=Path(tmp).resolve()
 box=root/'Mail/Local Folders';box.mkdir(parents=True)
 prefs={'marionette.port':2897+int("esr" in v),'ui.systemUsesDarkTheme':1,'mail.rights.version':999,'mail.shell.checkDefaultClient':False,'mail.provider.enabled':False,'mail.accountmanager.accounts':'account1','mail.accountmanager.localfoldersserver':'server1','mail.accountmanager.defaultaccount':'account1','mail.account.account1.server':'server1','mail.server.server1.hostname':'Local Folders','mail.server.server1.userName':'nobody','mail.server.server1.type':'none','mail.server.server1.directory':str(box),'mail.server.server1.directory-rel':'[ProfD]Mail/Local Folders','mail.threadpane.listview':1,'mail.pane_config.dynamic':0,'mailnews.start_page.enabled':False,'datareporting.policy.dataSubmissionPolicyBypassNotification':True,'mail.biff.show_alert':False,'mailnews.default_view_flags':1,'mail.account.account1.identities':'id1','mail.identity.id1.useremail':'biuro@example.test','mail.identity.id1.fullName':'Biuro','mail.identity.id1.valid':True}
 offline(prefs)
 (root/'user.js').write_text(''.join('user_pref('+json.dumps(k)+','+json.dumps(val)+');\n' for k,val in prefs.items()))

 key=root/'test.key';cert=root/'test.crt'
 # Trust an ephemeral CA only in the isolated test profile.
 ca=root/'ca.crt';cak=root/'ca.key';csr=root/'test.csr';ext=root/'test.ext'
 ext.write_text('basicConstraints=CA:FALSE\nkeyUsage=digitalSignature\nextendedKeyUsage=emailProtection\nsubjectAltName=email:sender@example.test\n')
 def command(*args):subprocess.run(args,check=True,stderr=subprocess.DEVNULL)
 command('openssl','req','-x509','-newkey','rsa:2048','-nodes','-subj','/CN=Local Test CA','-addext','basicConstraints=critical,CA:TRUE','-keyout',cak,'-out',ca,'-days','1')
 command('openssl','req','-new','-newkey','rsa:2048','-nodes','-subj','/CN=Test/emailAddress=sender@example.test','-keyout',key,'-out',csr)
 command('openssl','x509','-req','-in',csr,'-CA',ca,'-CAkey',cak,'-CAcreateserial','-out',cert,'-days','1','-extfile',ext)
 command('certutil','-N','-d','sql:'+str(root),'--empty-password')
 command('certutil','-A','-d','sql:'+str(root),'-n','Local Test CA','-t',',C,','-i',ca)
 signed=subprocess.check_output(['openssl','smime','-sign','-nodetach','-signer',cert,'-inkey',key,'-outform','SMIME'],input=b'Content-Type: text/plain\r\n\r\nSigned example.\r\n')
 with (box/'Marina').open('wb') as f:
  for i,subject in enumerate(['Project update','Quarterly planning and review of the proposed delivery milestones for our next release '*2,'Unsigned']):
   f.write((f'From - Mon Dec 14 12:00:00 2026\nFrom: Alex <sender@example.test>\nTo: Test <biuro@example.test>\nDate: {formatdate(localtime=True)}\nSubject: {subject}\nMessage-ID: <{i}@example.test>\n').encode())
   f.write((signed if i<2 else b'Content-Type: text/plain\n\nUnsigned').replace(b'\r\n',b'\n')+b'\n\n')
 p=subprocess.Popen([v+'/thunderbird/thunderbird','-headless','-no-remote','-profile',str(root),'--marionette','--remote-allow-system-access'],env=dict(os.environ,MOZ_REMOTE_ALLOW_SYSTEM_ACCESS='1',MOZ_HEADLESS_WIDTH='1920',MOZ_HEADLESS_HEIGHT='1080'),stdout=open(v+'.log','w'),stderr=subprocess.STDOUT)
 try:
  for _ in range(80):
   try:s=socket.create_connection(('127.0.0.1',2897+int("esr" in v)),timeout=15);break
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

  js('a.paneLayout.messagePaneSplitter.height=440')
  for layout in [0,2,0]:
   js(f'Services.prefs.setIntPref("mail.pane_config.dynamic",{layout})');time.sleep(.65)
   if layout:js('a.paneLayout.messagePaneSplitter.width=700');time.sleep(.3)
   for i in range(3):
    js(f'a.threadTree.selectedIndex={i}');time.sleep(.85)
    data=m('''const rect=k=>q(k).getBoundingClientRect(),btn=rect("#encryptionTechBtn"),star=rect("#starMessageButton");
    return [a.gDBView.getMsgHdrAt(a.threadTree.selectedIndex).mime2DecodedSubject.slice(0,12),q(".crypto-label").textContent,btn.width,btn.left-star.right,btn.right,b.innerWidth,rect("#signedHdrIcon").width,h.hasAttribute("cb-side"),b.gSignatureStatus]''')
    print(layout,data)
    if data[0]=='Unsigned':
     assert not data[2];continue
    gap=m("""const rect=k=>q(k).getBoundingClientRect(),r=m.createRange(),title=q("#expandedsubjectBox");r.selectNodeContents(title);
    return [rect("#encryptionTechBtn").left-Math.min(r.getBoundingClientRect().right,rect("#expandedsubjectBox").right),...["#expandedsubjectRow","#expandedsubjectBox","#expandedButtonsBox","#cryptoBox","#encryptionTechBtn"].map(k=>[k,rect(k).x,rect(k).width,b.getComputedStyle(q(k)).flex]) ]""")
    print("spacing",gap)
    shot('secure'+str(layout)+str(i))
    assert data[1]=='S/MIME' and data[2]>0 and data[6]>0 and data[4]<=data[5] and data[7]==bool(layout)
    if not layout:
     assert data[3]>=0
     assert 0<=gap[0]<=16,gap
 finally:
  try:send('Marionette:Quit',flags=['eForceQuit']);p.wait(timeout=4)
  except:p.terminate();p.wait()
