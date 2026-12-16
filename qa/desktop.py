"""Install a verified client inside a disposable hosted desktop runner."""
import hashlib
import json
import os
from pathlib import Path
import re
import shutil
import subprocess as sp
import sys
import urllib.parse
sys.path.insert(0, "ci")
from thunderbird import fetch, ROOT, REPORT, META, prepare

win = sys.platform == "win32"


def install():
    v = json.loads(fetch("https://product-details.mozilla.org/1.0/thunderbird_versions.json"))["LATEST_THUNDERBIRD_VERSION"]
    assert re.fullmatch(r"[0-9]+(?:\.[0-9]+){1,3}", v)
    root = ROOT + "/releases/" + v
    name = f"win64/pl/Thunderbird Setup {v}.exe" if win else f"mac/pl/Thunderbird {v}.dmg"
    sha, = [line.split()[0] for line in fetch(root + "/SHA512SUMS").splitlines()
            if line.split(maxsplit=1)[-1].lstrip("*") == name]
    dest = Path("setup" + Path(name).suffix)
    fetch(root + "/" + urllib.parse.quote(name), dest)
    assert hashlib.sha512(dest.read_bytes()).hexdigest() == sha
    if win:
        sp.run(["7z", "x", str(dest), "-oclient", "-y"], check=True, stdout=sp.DEVNULL)
        binary = Path("client/core/thunderbird.exe").resolve()
        # Block egress for this disposable copy only. Never change host-wide policy.
        sp.run(["pwsh", "-NoProfile", "-Command", """
        $ErrorActionPreference='Stop'
        if ((Get-NetFirewallProfile | Where-Object Enabled -ne True)) {throw 'Firewall unavailable'}
        Get-ChildItem client/core -Recurse -Filter *.exe | ForEach-Object {
          New-NetFirewallRule -DisplayName ('ShiftBird CI '+$_.Name) -Program $_.FullName -Direction Outbound -Action Block | Out-Null
        }
        """], check=True)
    else:
        mount = Path("volume").resolve()
        sp.run(["hdiutil","attach",str(dest),"-readonly","-nobrowse","-mountpoint",str(mount)],check=True)
        try:
            app, = mount.glob("*.app")
            sp.run(["ditto",str(app),"client.app"],check=True)
        finally:
            sp.run(["hdiutil","detach",str(mount)],check=True)
        binary = Path("client.app/Contents/MacOS/thunderbird").resolve()
    assert binary.is_file()
    REPORT.mkdir(exist_ok=True)
    META.write_text(json.dumps(dict(channel="stable",version=v,sha512=sha,platform=sys.platform)))
    prepare()
    return binary


if __name__ == "__main__":
    if os.getenv("GITHUB_ACTIONS") != "true" or sys.platform not in ("darwin","win32"):
        sys.exit("Requires a disposable Windows or macOS runner")
    binary = install()
    meta = json.loads(META.read_text())
    os.environ.update(SHIFTBIRD_PROBE=str(int(meta["compatibility_probe"])), SB_BINARY=str(binary),
                      MOZ_CRASHREPORTER_DISABLE="1", PYTHONUTF8="1")
    if win:
        from contextlib import nullcontext
        execution = nullcontext(([],Path.cwd()))
    else:
        from macos import isolated
        execution = isolated(binary)
    with execution as (prefix,cwd):
        failed = []
        for case in ("search_profiles","drag","ai_restart"):
            try:
                result = sp.run(prefix+[sys.executable,"-u",f"tests/{case}.py",meta["version"]],
                                cwd=cwd,timeout=150,stdout=sp.PIPE,stderr=sp.STDOUT)
                ok = result.returncode == 0
                if not ok:
                    print(result.stdout.decode(errors="replace")[-1200:])
            except sp.TimeoutExpired:
                ok = False
            print(case, "PASS" if ok else "FAIL",flush=True)
            if not ok:
                failed.append(case)
                for log in cwd.glob(meta["version"] + "*.log"):
                    lines = log.read_text(errors="replace").splitlines()
                    for line in lines[-22:]:
                        if not any(x in line.lower() for x in ("synthetic_", "authorization", "password", "secret")):
                            print(line[:200])
                    if win: log.unlink()
        if failed:
            sys.exit(str(failed))
