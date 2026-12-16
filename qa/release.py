"""Reproduce the XPI in a fresh source tree and record the exact artifact hash."""
import hashlib
import json
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import zipfile

def run(root):
    subprocess.run([sys.executable,"build.py"], cwd=root,check=True)
    return (root/"dist"/name).read_bytes()

m=json.loads(Path("src/manifest.json").read_text())
name=f"ShiftBird-{m['version']}.xpi"
original=run(Path("."))
with tempfile.TemporaryDirectory() as tmp:
    clean=Path(tmp)
    shutil.copytree("src",clean/"src")
    shutil.copy("build.py",clean)
    assert run(clean)==original,"Non-reproducible XPI"
with zipfile.ZipFile(Path("dist")/name) as z:
    assert z.testzip() is None
    assert len(set(z.namelist()))==len(z.namelist())
    assert json.loads(z.read("manifest.json"))==m
    for p in z.namelist():
        assert not p.startswith(("/",".")) and ".." not in p and "\\" not in p
        assert p.endswith((".js",".json",".html",".css",".svg",".png"))
        assert not any(token in p.lower() for token in ("driver.js","fixture","probe.xpi","tests/"))
subprocess.run([sys.executable,"tests/policy.py"],check=True)
Path("report").mkdir(exist_ok=True)
Path("report/release.json").write_text(json.dumps({"name":name,"sha256":hashlib.sha256(original).hexdigest(),
   "id":m["browser_specific_settings"]["gecko"]["id"],"reproducible":True,"manual_signoff":"pending"},indent=2))
