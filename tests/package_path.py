"""Resolve the current package from its manifest. Tests run from the project root."""
import os
import json
from pathlib import Path
manifest = json.loads(Path("src/manifest.json").read_text(encoding="utf-8"))
xpi = Path("dist") / f"{manifest['name']}-{manifest['version']}.xpi"
if os.getenv("SHIFTBIRD_PROBE") == "1":
    xpi = Path("probe.xpi")


def offline(prefs):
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
