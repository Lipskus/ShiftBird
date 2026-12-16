"""Non-forwarding proxy for synthetic macOS profiles. No system policy changes."""
from contextlib import contextmanager
import os
from pathlib import Path
import socketserver
import threading

class Reject(socketserver.StreamRequestHandler):
    def handle(self):
        self.connection.settimeout(4)
        request=self.rfile.readline(2048)
        # Discard URLs and headers. Only count the dedicated .invalid control.
        if request.startswith(b"CONNECT shiftbird-control.invalid:443 "):
            self.server.probes+=1
        self.wfile.write(b"HTTP/1.1 403 Forbidden\r\nConnection: close\r\nContent-Length: 0\r\n\r\n")

@contextmanager
def isolated(binary):
    if os.getenv("SB_RUNNER_TYPE")!="github-hosted" or os.getenv("RUNNER_OS")!="macOS":
        raise RuntimeError("Only supported on disposable GitHub-hosted macOS")
    with socketserver.ThreadingTCPServer(("127.0.0.1",0),Reject) as server:
        server.daemon_threads=True
        server.probes=0
        threading.Thread(target=server.serve_forever,daemon=True).start()
        os.environ["SB_DENY_PROXY"]=str(server.server_address[1])
        # Mail profiles also opt out of the system Contacts directory.
        os.environ["SB_DESKTOP_UI"]="1"
        try:
            yield [],Path.cwd()
            print("Local proxy negative controls",server.probes)
            if server.probes<4:
                raise RuntimeError("Proxy verification incomplete")
        finally:
            os.environ.pop("SB_DENY_PROXY",None)
            os.environ.pop("SB_DESKTOP_UI",None)
            server.shutdown()
