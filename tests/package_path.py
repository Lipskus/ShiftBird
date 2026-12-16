"""Resolve the current package from its manifest. Tests run from the project root."""
import os
import json
from pathlib import Path
manifest = json.loads(Path("src/manifest.json").read_text(encoding="utf-8"))
xpi = Path("dist") / f"{manifest['name']}-{manifest['version']}.xpi"
if os.getenv("SHIFTBIRD_PROBE") == "1":
    xpi = Path("probe.xpi")


def offline(prefs):
    if os.getenv("SB_DENY_PROXY"):
        port=int(os.environ["SB_DENY_PROXY"])
        assert 1024<=port<=65535
        prefs.update({
            # Use only synthetic address books, never the system Contacts database.
            "ldap_2.servers.osx.dirType":-1,
            "gfx.webrender.software":True,
            "network.proxy.type":1,"network.proxy.no_proxies_on":"localhost,127.0.0.1",
            "network.proxy.failover_direct":False,"network.proxy.allow_hijacking_localhost":False,
            "network.dns.forceResolve":"127.0.0.1","network.trr.mode":5,
            "network.dns.disablePrefetch":True,"network.prefetch-next":False,
            "network.http.speculative-parallel-limit":0,"network.http.http3.enable":False,
            "network.proxy.socks_remote_dns":True,"network.proxy.socks_version":5,
            "media.peerconnection.enabled":False,"app.normandy.enabled":False,
            "toolkit.telemetry.archive.enabled":False,
        })
        for protocol in ("http","ssl","socks"):
            prefs["network.proxy."+protocol]="127.0.0.1"
            prefs["network.proxy."+protocol+"_port"]=port
    prefs.pop("datareporting.policy.dataSubmissionPolicyBypassNotification", None)
    prefs.update({
        "datareporting.healthreport.uploadEnabled": False,
        "datareporting.policy.dataSubmissionEnabled": False,
        "toolkit.telemetry.enabled": False,
        "toolkit.telemetry.unified": False,
        "toolkit.telemetry.server": "http://127.0.0.1:9",
        "app.update.auto": False,
        "extensions.update.enabled": False,
        "network.captive-portal-service.enabled": False,
        "network.connectivity-service.enabled": False,
    })


def connect_client(process, port):
    import socket
    import time
    deadline = time.monotonic() + 40
    last = None
    while time.monotonic() < deadline:
        if process.poll() is not None:
            raise RuntimeError(f"Thunderbird exited before Marionette was ready ({process.returncode})")
        try:
            return socket.create_connection(("127.0.0.1", port), timeout=30)
        except OSError as err:
            last = err
            time.sleep(.25)
    raise TimeoutError(f"Marionette not listening on loopback port {port}") from last


def verify_network(js):
    if os.getenv("SB_DENY_PROXY"):
        assert js("""const p=Services.prefs;
        if(p.getBoolPref('datareporting.healthreport.uploadEnabled') ||
           p.getBoolPref('datareporting.policy.dataSubmissionEnabled') ||
           p.getIntPref('network.proxy.type')!==1 ||
           p.getStringPref('network.proxy.ssl')!=='127.0.0.1' ||
           p.getBoolPref('network.proxy.failover_direct')) return false;
        w.fetch("https://shiftbird-control.invalid/",{credentials:"omit",cache:"no-store"}).catch(()=>{});
        return true;"""), "Unexpected profile network policy"
