"""Real Thunderbird W2, isolated network and fresh synthetic profile only.
The privileged Marionette harness seeds/observes native UI; fixture itself is standard-only.
"""
from pathlib import Path
from datetime import datetime,timedelta,timezone
from email.message import EmailMessage
from email.policy import SMTP
from email.utils import format_datetime
import base64,hashlib,json,os,subprocess,sys,tempfile,time
from build_fixture import build,PROJECT
sys.path.insert(0,str(PROJECT/"tests"))
from package_path import offline,connect_client,verify_network

def require(cond,stage):
    if not cond:raise AssertionError(stage)

def wait(fn,stage,seconds=35):
    deadline=time.monotonic()+seconds
    while time.monotonic()<deadline:
        val=fn()
        if val:return val
        time.sleep(.15)
    raise AssertionError(stage)

def seed(path,kind,count):
    with path.open("wb") as f:
        for i in range(count):
            m=EmailMessage(policy=SMTP)
            name="message" if kind=="primary" else kind
            m["From"]=f"Synthetic {kind} <{kind}@example.test>"
            m["To"]="Reader <reader@example.test>"
            m["Message-ID"]=f"<w2-{kind}-{i}@example.test>"
            m["Subject"]=f"W2 {name} {i:03d}"
            m["Date"]=format_datetime(datetime(2026,12,15,12,tzinfo=timezone.utc)+timedelta(minutes=i))
            m["X-Mozilla-Status"]="0000" if i%4==0 else "0001"
            m["X-Mozilla-Status2"]="00000000"
            m.set_content(f"W2 body {i:03d} · Zażółć <b>literal</b>")
            f.write(b"From - Tue Dec 15 12:00:00 2026\r\n"+m.as_bytes()+b"\r\n")

def run(version):
    require({x.split(":")[0].strip() for x in Path("/proc/net/dev").read_text().splitlines()[2:]}=={"lo"},"loopback only")
    require(os.environ.get("HOST_NET_NS") and os.environ["HOST_NET_NS"]!=os.readlink("/proc/self/ns/net"),"isolated namespace")
    require(not os.getenv("SHIFTBIRD_PROBE"),"no override")
    report=PROJECT/"report";report.mkdir(exist_ok=True)
    port=3178
    with tempfile.TemporaryDirectory(prefix="shiftbird-w2-") as tmp:
        root=Path(tmp).resolve()
        local=root/"Mail"/"Local Folders";local.mkdir(parents=True)
        other=root/"Mail"/"mirror";other.mkdir()
        (local/"ShiftBirdW2Inbox.sbd").mkdir()
        paths=[local/"ShiftBirdW2Inbox",local/"ShiftBirdW2Inbox.sbd"/"ShiftBirdW2Child",other/"ShiftBirdW2Inbox"]
        for path,kind,count in zip(paths,("primary","child","mirror"),(125,3,4)):seed(path,kind,count)
        prefs={
            "marionette.port":port,"ui.systemUsesDarkTheme":0,"mail.rights.version":999,
            "mail.shell.checkDefaultClient":False,"mail.provider.enabled":False,
            "mail.accountmanager.accounts":"account1,account2","mail.accountmanager.localfoldersserver":"server1","mail.accountmanager.defaultaccount":"account1",
            "mail.account.account1.server":"server1","mail.server.server1.hostname":"Local Folders","mail.server.server1.userName":"nobody","mail.server.server1.type":"none",
            "mail.server.server1.directory":str(local),"mail.server.server1.directory-rel":"[ProfD]Mail/Local Folders",
            "mail.account.account1.identities":"id1","mail.identity.id1.useremail":"reader@example.test","mail.identity.id1.fullName":"Synthetic Reader","mail.identity.id1.valid":True,
            "mail.account.account2.server":"server2","mail.account.account2.identities":"id2","mail.identity.id2.useremail":"mirror@example.test","mail.identity.id2.valid":True,
            "mail.server.server2.name":"W2 Mirror","mail.server.server2.type":"pop3","mail.server.server2.hostname":"127.0.0.1",
            "mail.server.server2.userName":"reader","mail.server.server2.login_at_startup":False,"mail.server.server2.check_new_mail":False,
            "mail.server.server2.directory":str(other),"mail.server.server2.directory-rel":"[ProfD]Mail/mirror",
            "mail.threadpane.listview":1,"mail.pane_config.dynamic":2,"mail.uidensity":2,"mail.openMessageBehavior":1,
            "mailnews.start_page.enabled":False,"mail.biff.show_alert":False,"mailnews.default_view_flags":1,
            "mailnews.mark_message_read.auto":False,"mailnews.database.global.indexer.enabled":False,
        }
        offline(prefs)
        (root/"user.js").write_text("".join(f"user_pref({json.dumps(k)},{json.dumps(v)});\n" for k,v in prefs.items()))
        target=root/"w2-fixture.xpi"
        print("W2 fixture SHA256",build(target),flush=True)
        manifest=json.loads((PROJECT/"src/manifest.json").read_text())
        addon_id=manifest["browser_specific_settings"]["gecko"]["id"]
        binary=PROJECT/version/"thunderbird/thunderbird"
        process=subprocess.Popen([str(binary),"-headless","-no-remote","-profile",str(root),"--marionette","--remote-allow-system-access"],env=dict(os.environ,MOZ_REMOTE_ALLOW_SYSTEM_ACCESS="1",MOZ_HEADLESS_WIDTH="1920",MOZ_HEADLESS_HEIGHT="1080"),stdout=(root/"client.log").open("w"),stderr=subprocess.STDOUT)
        conn=None
        try:
            conn=connect_client(process,port)
            def receive():
                b=b""
                while (x:=conn.recv(1))!=b":":
                    if not x:raise EOFError
                    b+=x
                n=int(b);b=b""
                while len(b)<n:
                    x=conn.recv(n-len(b))
                    if not x:raise EOFError
                    b+=x
                return json.loads(b)
            seq=0
            def send(command,**args):
                nonlocal seq
                seq+=1;raw=json.dumps([0,seq,command,args]).encode()
                conn.sendall(str(len(raw)).encode()+b":"+raw)
                reply=receive()
                if reply[2]:raise RuntimeError("Marionette command failed: "+command)
                return reply[3]
            receive();time.sleep(3)
            send("WebDriver:NewSession",capabilities={"alwaysMatch":{}})
            send("Marionette:SetContext",value="chrome")
            def js(code):
                return send("WebDriver:ExecuteScript",script='const w=Services.wm.getMostRecentWindow("mail:3pane"),d=w.document,t=d.getElementById("tabmail"),a=t.currentAbout3Pane;'+code,args=[],newSandbox=True,sandbox="system")["value"]
            verify_network(js)
            js("w.resizeTo(1780,960);t.switchToTab(t.tabInfo[0])")
            def native_folder(server,child=False):
                # Native harness only: load exact preseeded folders to initialize their indexes.
                stmt='const {MailServices}=ChromeUtils.importESModule("resource:///modules/MailServices.sys.mjs");const s=Array.from(MailServices.accounts.allServers).find(x=>x.type==='+json.dumps(server)+');let f=Array.from(s.rootFolder.subFolders).find(x=>x.name==="ShiftBirdW2Inbox");'
                if child:stmt+='f=Array.from(f.subFolders).find(x=>x.name==="ShiftBirdW2Child");'
                return stmt
            def select_folder(server,child,count,unread):
                stmt=native_folder(server,child)
                uri=js(stmt+"a.displayFolder(f.URI);return f.URI;")
                require(bool(uri),"fixture folder URI")
                expected=js(stmt+"return f.URI;")
                wait(lambda:js("return a.gFolder?.URI==="+json.dumps(expected)+"&&a.gFolder.getTotalMessages(false)==="+str(count)+"&&a.gFolder.getNumUnread(false)==="+str(unread)),"native folder count "+server+(" child" if child else ""))
            select_folder("pop3",False,4,1)
            select_folder("none",True,3,1)
            select_folder("none",False,125,32)
            def hashes():return [hashlib.sha256(p.read_bytes()).hexdigest() for p in paths]
            before=hashes()
            def snapshot():
                return js('''const p=Services.prefs;return {
                   prefs:["mail.pane_config.dynamic","mail.uidensity","mail.openMessageBehavior","mail.threadpane.listview"].map(k=>p.getIntPref(k,-1)),
                   folder:a?.gFolder?.URI, tabs:t.tabInfo.length,
                   spaces:[...d.querySelectorAll("#spacesToolbar button[id],#spacesToolbar toolbarbutton[id]")].map(b=>b.id).sort()
                };''')
            baseline=snapshot()
            require(baseline["tabs"]==1 and baseline["spaces"],"native baseline")
            send("Addon:Install",path=str(target),temporary=True)
            print("W2 temporary install; initialized 2 accounts, 3 folders, 132 messages",flush=True)
            def titles():
                vals=js("return t.tabInfo.map(x=>[x.title,x.browser?.contentTitle]).flat()")
                return [v for v in vals if isinstance(v,str) and (v.startswith("QA!") or v.startswith("ERR W2"))]
            captures=set()
            def state():
                ts=titles()
                for val in ts:
                    if val.startswith("ERR W2"):raise AssertionError(val)
                for mode in ("TABLE","CARDS"):
                    if mode not in captures and "QA!W2 "+mode+" CAPTURE" in ts:
                        raw=send("WebDriver:TakeScreenshot",full=False)["value"]
                        (report/("w2-"+mode.lower()+".png")).write_bytes(base64.b64decode(raw));captures.add(mode)
                return "QA!PASS W2 WORKSPACE" in ts
            wait(state,"workspace UI stage timeout",90)
            require(captures=={"TABLE","CARDS"},"both view captures")
            print("W2 real UI: identity, counts, both sorted paginations and plain readers, exact native tab/window and cross-account tab, contacts reuse, both captures",flush=True)
            require(snapshot()["tabs"]==2,"no extra native tabs")
            require(snapshot()["spaces"]!=baseline["spaces"],"Space toolbar registration")
            # Close actual extension tab through native tabmail; the test-only background
            # reopens the same standard Space once via spaces.open on tab removal.
            js('const x=t.tabInfo.find(x=>x.title==="QA!PASS W2 WORKSPACE"||x.browser?.contentTitle==="QA!PASS W2 WORKSPACE");if(!x)throw Error("missing QA tab");t.closeTab(x);')
            wait(lambda:"QA!PASS W2 REOPEN" in titles(),"real close/reopen")
            require(snapshot()["tabs"]==2,"no duplicate Space tab")
            send("Addon:Uninstall",id=addon_id)
            wait(lambda:snapshot()==baseline,"native original tab/prefs/Space restoration")
            require(not titles(),"extension tab residue")
            # Native reader can modify read flags under ordinary preferences; here
            # native auto-mark-read was disabled and the revealed fixture is already read.
            for server,child,count,unread in (("pop3",False,4,1),("none",True,3,1),("none",False,125,32)):
                select_folder(server,child,count,unread)
            require(hashes()==before,"synthetic mailbox bytes changed")
            require(snapshot()==baseline,"native baseline drift")
            record={"accounts":2,"folders":3,"messages":132,"primary_messages":125,"primary_unread":32,
                    "table":"pass","cards":"pass","plain_reader_table":"pass","plain_reader_cards":"pass","native_tab":"pass","native_window":"pass","cross_account_tab":"pass","contacts_reuse":"pass",
                    "reopen":"pass","uninstall_native_snapshot":"pass","mailbox_hashes_unchanged":True,
                    "captures":sorted(captures),"temporary_install":True,"compatibility_override":False}
            (report/"w2-result.json").write_text(json.dumps(record,indent=2)+"\n")
            print("QA!PASS W2_STANDARD_WORKSPACE (132 messages; two views; native handoffs; teardown; mailbox bytes unchanged)",flush=True)
        finally:
            try:send("Marionette:Quit",flags=["eForceQuit"]);process.wait(timeout=5)
            except Exception:
                process.terminate()
                try:process.wait(timeout=5)
                except subprocess.TimeoutExpired:process.kill();process.wait()
            if conn:conn.close()

if __name__=="__main__":
    run(sys.argv[1])
