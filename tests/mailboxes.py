"""Receive deterministic messages over loopback, seed two independent stores."""
from email.message import EmailMessage
from email.policy import SMTP
from email.parser import BytesParser
import hashlib
import imaplib
import poplib
import socketserver
import threading

class Peer(socketserver.StreamRequestHandler):
    def handle(self):
        def send(s):
            self.wfile.write(s+b"\r\n")
        msg=self.server.message
        imap=self.server.imap
        self.connection.settimeout(8)
        send(b"* OK test" if imap else b"+OK test")
        while raw:=self.rfile.readline(4096):
            args=raw.split()
            if imap:
                tag,op=args[:2]
                if op==b"CAPABILITY":send(b"* CAPABILITY IMAP4rev1")
                elif op==b"SELECT":send(b"* 1 EXISTS")
                elif op==b"FETCH":
                    send(b"* 1 FETCH (RFC822 {"+str(len(msg)).encode()+b"}")
                    send(msg+b")")
                elif op==b"LOGOUT":
                    send(b"* BYE")
                    return
                send(tag+b" OK done")
            elif args[0]==b"RETR":
                send(b"+OK")
                for line in msg.splitlines():
                    send((b"." if line.startswith(b".") else b"")+line)
                send(b".")
            elif args[0]==b"QUIT":
                send(b"+OK")
                return
            else:
                send(b"+OK")

def receive(label,imap):
    msg=EmailMessage(policy=SMTP)
    msg["From"]=f"Alex <alipski@{label}.example.test>"
    msg["Message-ID"]=f"<{label}@example.test>"
    msg["To"]="Reader <reader@example.test>"
    msg["Subject"]="Cross-account "+label
    msg["Date"]="Wed, 16 Dec 2026 10:00:00 +0100"
    msg["Reply-To"]="team@example.test"
    msg.set_content(".first line\nZażółć 👋 שלום\n")
    msg.add_alternative("<p>Meeting</p>",subtype="html")
    msg.add_attachment(b"attachment\x00"+label.encode(),maintype="application",subtype="octet-stream",filename="Łódź.bin")
    with socketserver.ThreadingTCPServer(("127.0.0.1",0),Peer) as server:
        server.message=msg.as_bytes()
        server.imap=imap
        threading.Thread(target=server.serve_forever,daemon=True).start()
        try:
            if imap:
                with imaplib.IMAP4(*server.server_address,timeout=8) as client:
                    client.login("fixture","dummy")
                    assert client.select()[1]==[b"1"]
                    data=client.fetch("1","(RFC822)")[1][0][1]
            else:
                client=poplib.POP3(*server.server_address,timeout=8)
                try:
                    client.user("fixture")
                    client.pass_("dummy")
                    data=b"\r\n".join(client.retr(1)[1])+b"\r\n"
                finally:
                    client.quit()
        finally:
            server.shutdown()
    assert hashlib.sha256(data).digest()==hashlib.sha256(msg.as_bytes()).digest()
    restored=BytesParser(policy=SMTP).parsebytes(data)
    assert restored.get_body(("plain",)).get_content().startswith(".first line")
    attachment,=restored.iter_attachments()
    assert attachment.get_filename()=="Łódź.bin"
    assert attachment.get_payload(decode=True)==b"attachment\x00"+label.encode()
    return b"From - Wed Dec 16 10:00:00 2026\r\n"+data+b"\r\n"

def configure(root,prefs):
    other=root/"Mail"/"mirror"
    other.mkdir()
    prefs.update({"mail.accountmanager.accounts":"account1,account2",
        "mail.account.account2.server":"server2","mail.account.account2.identities":"id2",
        "mail.identity.id2.useremail":"two@example.test","mail.identity.id2.valid":True,
        "mail.server.server2.name":"Mirror","mail.server.server2.type":"pop3",
        "mail.server.server2.hostname":"127.0.0.1","mail.server.server2.userName":"reader",
        "mail.server.server2.login_at_startup":False,"mail.server.server2.check_new_mail":False,
        "mail.server.server2.directory":str(other),"mail.server.server2.directory-rel":"[ProfD]Mail/mirror"})
    (root/"Mail"/"Local Folders"/"First").write_bytes(receive("one",True))
    (other/"Second").write_bytes(receive("two",False))

if __name__=="__main__":
    for proto in (True,False):print("bytes",len(receive("test",proto)))
