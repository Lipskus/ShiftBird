"""Generate synthetic MIME samples with no customer data for repeatable manual checks."""
from email.message import EmailMessage
from email.policy import SMTP
from email.parser import BytesParser
from pathlib import Path
import tempfile
import sys
import hashlib
import json

def cases():
    for i,kind in enumerate(("office","webmail","mobile","ticket","list","calendar","receipt","vacation",
                             "forward","duplicates","rtl","legacy","deep","large","inline","long","empty","broken")):
        m=EmailMessage(policy=SMTP)
        m["From"]="Demo <sender@example.test>"
        m["To"]="Reader <reader@example.test>"
        m["Subject"]=kind+" fixture"
        m["Message-ID"]=f"<sample-{i}@example.test>"
        m["Date"]="Sun, 29 Mar 2026 01:59:55 +0100"
        m["Received"]="from relay.example.test by inbox.example.test; Sun, 29 Mar 2026 03:00:05 +0200"
        m.set_content("Test body, Łódź")
        if kind in ["office","webmail","mobile","inline"]:
            content={"office":"<table><tr><td>Report</td></tr></table>","webmail":"<blockquote>Old</blockquote>",
                     "mobile":"<div>Sent from my phone</div>","inline":'<img src="cid:local">' }[kind]
            m.add_alternative("<p>Test body</p>"+content+'<img src="https://invalid.example.test/pixel">',subtype="html")
            if kind=="inline":
                m.get_payload()[1].add_related(Path("src/shiftbird-16.png").read_bytes(),maintype="image",subtype="png",cid="<local>")
        if kind=="ticket":
            m["Reply-To"]="ticket@example.test"
            m["X-Ticket"]="007"
        if kind=="list":
            m["List-Id"]="Announce <news.example.test>"
            m["List-Unsubscribe"]="<mailto:remove@example.test>"
            m["Cc"]=", ".join(f"member-{n}@example.test" for n in range(120))
        if kind=="calendar":
            m.add_alternative("BEGIN:VCALENDAR\nVERSION:2.0\nMETHOD:REQUEST\nBEGIN:VEVENT\nUID:1@example.test\nDTSTAMP:20260329T010000Z\nDTSTART:20260330T100000Z\nDTEND:20260330T110000Z\nSUMMARY:Test\nEND:VEVENT\nEND:VCALENDAR",subtype="calendar",params={"method":"REQUEST"})
        if kind=="receipt":m["Disposition-Notification-To"]="receipt@example.test"
        if kind=="vacation":m["Auto-Submitted"]="auto-replied"
        if kind=="forward":
            child=EmailMessage(policy=SMTP)
            child["Subject"]="Nested message"
            child.set_content("Forwarded text")
            m.add_attachment(child)
        if kind=="duplicates":
            for data in [b"first",b"second",b""]:
                m.add_attachment(data,maintype="application",subtype="octet-stream",filename="Plan ą.bin")
        if kind=="rtl":m.set_content("שלום مرحبا Łódź 📬")
        if kind=="legacy":m.set_content("Zażółć gęślą jaźń",charset="iso-8859-2")
        if kind=="deep":m["References"]=" ".join(f"<prior-{n}@example.test>" for n in range(120))
        if kind=="large":m.set_content("Sample body\n"*90000)
        if kind=="long":m.replace_header("Subject","Message "*200)
        if kind=="empty":m.set_content("")
        if kind=="broken":
            m.clear_content()
            m["Content-Type"]='multipart/mixed; boundary="missing"'
            m.set_payload("Missing boundary")
        for idx,part in enumerate(m.walk()):
            if part.is_multipart() and part.get_content_maintype()=="multipart":part.set_boundary(f"sb-{kind}-{idx}")
        yield kind,m.as_bytes()

def write(folder):
    folder.mkdir(exist_ok=True,parents=True)
    hashes={}
    for kind,body in cases():
        m=BytesParser(policy=SMTP).parsebytes(body)
        assert bool(m.defects)==(kind=="broken"),kind
        if kind=="duplicates":assert [a.get_payload(decode=True) for a in m.iter_attachments()]==[b"first",b"second",b""]
        if kind=="legacy":assert "Zażółć" in m.get_content()
        if kind=="list":assert len(m["Cc"].addresses)==120
        if kind=="calendar":assert m.get_payload(1).get_content_type()=="text/calendar"
        if kind=="large":assert len(body)>1000000
        if kind=="inline":assert any(p.get("Content-ID")=="<local>" for p in m.walk())
        if kind=="deep":assert len(m["References"].split())==120
        if kind=="ticket":assert m["Reply-To"].addresses[0].addr_spec=="ticket@example.test"
        assert not (folder/f"{kind}.eml").exists()
        (folder/f"{kind}.eml").write_bytes(body)
        hashes[kind]=hashlib.sha256(body).hexdigest()
    assert len(hashes)==18
    (folder/"checksums.json").write_text(json.dumps(hashes,indent=2))
    print(len(hashes),"MIME specimens generated and parsed")
if __name__=="__main__":
    if len(sys.argv)>1:write(Path(sys.argv[1]))
    else:
        with tempfile.TemporaryDirectory() as tmp:write(Path(tmp))

def seed(box):
    with (box/"Marina").open("wb") as target:
        for _,raw in cases():
            target.write(b"From - Sun Mar 29 01:59:55 2026\r\n"+raw+b"\r\n")

def inspect(js,m,shot):
    import time
    js('a.paneLayout.messagePaneSplitter.height=440')
    for layout in (0,2):
        js(f'Services.prefs.setIntPref("mail.pane_config.dynamic",{layout})')
        time.sleep(.8)
        if layout:js('a.paneLayout.messagePaneSplitter.width=725')
        assert js("return a.gDBView.rowCount")==18
        seen=set()
        for i in range(18):
            mid=js(f'a.threadTree.selectedIndex={i};return a.gDBView.getMsgHdrAt({i}).messageId')
            assert mid not in seen
            seen.add(mid)
            try:
                for _ in range(60):
                    time.sleep(.15)
                    if m('return b.gMessage?.messageId==='+json.dumps(mid)+' && !!q(".cbDay")'):break
                else:raise AssertionError(("message not ready",mid))
                time.sleep(.2)
                metrics=m("""const bar=q("#header-view-toolbar"),day=q(".cbDay"),date=day.getBoundingClientRect();
                  return [h.clientWidth,h.scrollWidth,bar.clientWidth,bar.scrollWidth,date.width,date.right,b.innerWidth]""")
                assert metrics[0]>0 and metrics[1]<=metrics[0]+2 and metrics[2]>0 and metrics[3]<=metrics[2]+2,metrics
                assert metrics[4]>0 and metrics[5]<=metrics[6]+1,metrics
                print(layout,mid,metrics)
            except Exception:
                shot("corpus-"+str(layout)+"-"+str(i))
                raise
        assert seen=={f"sample-{n}@example.test" for n in range(18)}
