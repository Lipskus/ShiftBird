"""Loopback-only sink; accepts one synthetic submission, never relays."""
import email
import email.policy
import hashlib
import queue
import socketserver
import threading


class Handler(socketserver.StreamRequestHandler):
    def handle(self):
        def respond(message):
            self.wfile.write((message+"\r\n").encode())
        self.connection.settimeout(20)
        recipients = []
        respond("220 localhost ESMTP")
        while line := self.rfile.readline(65536):
            cmd = line.split()[0].upper()
            if cmd == b"EHLO":
                respond("250-localhost\r\n250 8BITMIME")
            elif cmd == b"RCPT":
                recipients.append(line.split(b"<")[1].split(b">")[0].decode())
                respond("250 OK")
            elif cmd == b"DATA":
                respond("354 send message")
                raw = bytearray()
                while len(raw) < 1024*1024:
                    part = self.rfile.readline(65536)
                    if not part:
                        return
                    if part == b".\r\n":
                        self.server.messages.put((recipients, bytes(raw)))
                        respond("250 accepted")
                        break
                    raw.extend(part[1:] if part.startswith(b"..") else part)
                else:
                    respond("552 message too large")
                    return
            elif cmd == b"QUIT":
                respond("221 Bye")
                return
            elif cmd == b"RSET":
                recipients = []
                respond("250 OK")
            elif cmd in (b"HELO", b"MAIL", b"NOOP"):
                respond("250 OK")
            else:
                respond("502 Unsupported")


def start(prefs):
    server = socketserver.ThreadingTCPServer(("127.0.0.1", 0), Handler)
    server.daemon_threads = True
    server.messages = queue.Queue()
    threading.Thread(target=server.serve_forever,daemon=True).start()
    prefs.update({"mail.smtpservers":"smtp1","mail.smtp.defaultserver":"smtp1",
                  "mail.smtpserver.smtp1.hostname":"127.0.0.1",
                  "mail.smtpserver.smtp1.port":server.server_address[1],
                  "mail.smtpserver.smtp1.authMethod":1,"mail.smtpserver.smtp1.try_ssl":0,
                  "mail.identity.id1.smtpServer":"smtp1","mail.identity.id1.fcc":False,
                  "mail.identity.id1.compose_html":False,"mail.SpellCheckBeforeSend":False,
                  "mail.warn_on_send_accel_key":False,"mailnews.sendInBackground":False})
    return server


def check(server, js):
    try:
        js("""const c=Services.wm.getMostRecentWindow('msgcompose');
        c.awAddRecipients(c.gMsgCompose.compFields,'addr_to','one@example.test');
        c.awAddRecipients(c.gMsgCompose.compFields,'addr_cc','two@example.test');
        c.awAddRecipients(c.gMsgCompose.compFields,'addr_bcc','hidden@example.test');
        c.document.getElementById('msgSubject').value='Delivery check';
        c.GetCurrentEditor().insertText('Synthetic attachment test');
        c.SendMessage();""")
        addresses, raw = server.messages.get(timeout=25)
        msg = email.message_from_bytes(raw, policy=email.policy.default)
        assert sorted(addresses) == ["hidden@example.test","one@example.test","two@example.test"],addresses
        assert msg["Bcc"] is None and b"hidden@example.test" not in raw
        assert msg["From"].addresses[0].addr_spec=="biuro@example.test"
        assert msg["To"].addresses[0].addr_spec=="one@example.test"
        assert msg["Cc"].addresses[0].addr_spec=="two@example.test"
        attachment, = msg.iter_attachments()
        assert attachment.get_filename()=="Rezerwacja.txt"
        assert hashlib.sha256(attachment.get_payload(decode=True)).digest()==hashlib.sha256(b"Berth B12").digest()
        print("SMTP envelope, Bcc, recipient headers and SHA-256 verified")
    finally:
        server.shutdown()
        server.server_close()
