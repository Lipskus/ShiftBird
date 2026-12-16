"""From the project directory run python tests/perf.py 162.0 with Thunderbird unpacked under 162.0/thunderbird/ and the XPI in dist/."""
from pathlib import Path
from package_path import xpi, offline
import tempfile,sys,time,json,base64,socket,subprocess,os
from email.message import EmailMessage
from email.policy import SMTP
v=sys.argv[1]
bench="--bench" in sys.argv
count=int(os.getenv("SB_COUNT","3000")) if bench else 3000
enabled="--clean" not in sys.argv
reference="--reference" in sys.argv
if reference:
 assert bench and enabled
 xpi=Path("benchmark-reference")/("probe.xpi" if (Path("benchmark-reference")/"probe.xpi").is_file() else "dist/ShiftBird-1.3.1.xpi")
import hashlib,statistics
digest=hashlib.sha256()
light='--light' in sys.argv
port=3161+int("esr" in v)+2*int("--custom" in sys.argv)
with tempfile.TemporaryDirectory(dir='.') as tmp:
 root=Path(tmp).resolve()
 box=root/'Mail/Local Folders';box.mkdir(parents=True)
 prefs={'marionette.port':port,'ui.systemUsesDarkTheme':int(not light),'mail.rights.version':999,'mail.shell.checkDefaultClient':False,'mail.provider.enabled':False,'mail.accountmanager.accounts':'account1','mail.accountmanager.localfoldersserver':'server1','mail.accountmanager.defaultaccount':'account1','mail.account.account1.server':'server1','mail.server.server1.hostname':'Local Folders','mail.server.server1.userName':'nobody','mail.server.server1.type':'none','mail.server.server1.directory':str(box),'mail.server.server1.directory-rel':'[ProfD]Mail/Local Folders','mail.threadpane.listview':1,'mail.pane_config.dynamic':0,'mailnews.start_page.enabled':False,'datareporting.policy.dataSubmissionPolicyBypassNotification':True,'mail.biff.show_alert':False,'mailnews.default_view_flags':1,'mail.account.account1.identities':'id1','mail.identity.id1.useremail':'biuro@example.test','mail.identity.id1.fullName':'Biuro','mail.identity.id1.valid':True}
 (box/'Target').touch()
 diagnostic=bench and "--diagnose" in sys.argv
 if diagnostic:
  indexer=os.environ["SB_INDEX"]=="1"
  prefs["mailnews.database.global.indexer.enabled"]=indexer
 offline(prefs)
 (root/'user.js').write_text(''.join('user_pref('+json.dumps(k)+','+json.dumps(val)+');\n' for k,val in prefs.items()))
 with (box/'Marina').open('wb') as f:
  for i in range(count):
   record=(f"From - Mon Dec 14 12:00:00 2026\r\nFrom: Alex <alex{i}@example.test>\r\nTo: Office <office@example.test>\r\nSubject: Booking {i}\r\nMessage-ID: <{i}@example.test>\r\nDate: Mon, 14 Dec 2026 10:00:00 +0100\r\nContent-Type: text/plain\r\n\r\nConfirmation {i}\r\n\r\n").encode()
   f.write(record);digest.update(record)
 if bench:
  peer=record.replace(b"Booking ",b"Unrelated ").replace(b"Message-ID: <",b"Message-ID: <peer-")
  (box/"Peer").write_bytes(peer)
  digest.update(peer)
 launch=time.monotonic()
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
  print(recv());ready=time.monotonic()-launch;time.sleep(3)
  send('WebDriver:NewSession',capabilities={'alwaysMatch':{}})
  send('Marionette:SetContext',value='chrome')
  def js(code):
   return send('WebDriver:ExecuteScript',script='const w=Services.wm.getMostRecentWindow("mail:3pane"),d=w.document,t=d.getElementById("tabmail"),a=t.currentAbout3Pane;'+code,args=[],newSandbox=True,sandbox='system')['value']
  if diagnostic:
   sys.path.insert(0,"qa")
   from selection import compare
   base=Path("benchmark-reference")
   compare(js,send,root,count,{"A":base/("probe.xpi" if (base/"probe.xpi").exists() else "dist/ShiftBird-1.3.1.xpi"),"B":xpi},os.environ["SB_ORDER"],indexer)
   sys.exit(0)
  def m(code):return js('const b=a.messageBrowser.contentWindow,m=b.document,h=m.querySelector("#messageHeader"),q=k=>m.querySelector(k);'+code)
  import zipfile
  pkg=root/'fixture.xpi'
  with zipfile.ZipFile(xpi) as z,zipfile.ZipFile(pkg,'w') as dst:
   for name in z.namelist():
    data=z.read(name)
    if name=="search.html":data=data.replace(b'</body>',b'<script defer src="driver.js"></script></body>')
    dst.writestr(name,data)
   dst.writestr("driver.js",Path("qa/large-search.js").read_text().replace("__COUNT__",str(count)) if bench else Path("tests/perf_driver.js").read_bytes())
  if enabled:addon=send("Addon:Install",path=str(pkg),temporary=True)["value"]
  time.sleep(2)
  js('t.switchToTab(t.tabInfo[0])');time.sleep(.6)
  if bench:
   sys.path.insert(0,"qa")
   from workload import measure
   results=measure(js,p,box,count,enabled,8245,int(os.getenv("SB_ITERATIONS","100")),int(os.getenv("SB_SECONDS","0")))
   results.update(reference=reference,xpi_sha256=hashlib.sha256(xpi.read_bytes()).hexdigest() if enabled else None,startup_to_marionette_ms=ready*1000,dataset=digest.hexdigest(),version=v)
  else:
   js('a.displayFolder("mailbox://nobody@Local%20Folders/Marina")');time.sleep(4)
  def f7():
   js('w.dispatchEvent(new w.KeyboardEvent("keydown",{key:"F7",bubbles:true,cancelable:true}))')
   time.sleep(.8)
   for _ in range(1800):
    titles=js('return Array.from(Services.wm.getEnumerator(null),w=>w.document.title)')
    if any("QA!" in t or "ERR " in t for t in titles):break
    time.sleep(.15)
   print(titles)
   assert any("QA!PASS" in title for title in titles)
   if bench:
    values,_=json.JSONDecoder().raw_decode(next(t for t in titles if "QA!PASS " in t).split("QA!PASS ",1)[1])
    results["search_samples"]=values
    results["search_median_ms"]=statistics.median(r[2] for r in values[1:])
    results["search_p95_ms"]=max(r[2] for r in values[1:])
  if enabled:f7()
  if bench:
   Path(f"report/bench-{count}-{2 if reference else int(enabled)}.json").write_text(json.dumps(results,indent=2))
 finally:
  try:send('Marionette:Quit',flags=['eForceQuit']);p.wait(timeout=4)
  except:p.terminate();p.wait()
