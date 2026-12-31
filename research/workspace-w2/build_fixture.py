"""Generate W2 test XPI outside the project. It is never a release artifact."""
from pathlib import Path
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED
import hashlib,json,re,tempfile,subprocess
ROOT=Path(__file__).resolve().parent
PROJECT=ROOT.parent.parent
SOURCES=("background.js","core.js","workspace.js","driver.js","workspace.html","workspace.css")
CSP="default-src 'none'; script-src 'self'; style-src 'self'; object-src 'none'; connect-src 'none'; img-src 'none'; frame-src 'none'; base-uri 'none'; form-action 'none';"
ID_FIELDS=("manifest_version","version","browser_specific_settings","permissions")
def build(target):
    target=Path(target)
    assert target.name=="w2-fixture.xpi" and target.parent.is_dir()
    assert not any(target.resolve().is_relative_to((PROJECT/n).resolve()) for n in ("src","dist"))
    prod=json.loads((PROJECT/"src/manifest.json").read_text())
    m={k:prod[k] for k in ID_FIELDS}
    m.update(name="ShiftBird W2 synthetic test only",background={"scripts":["background.js"]},content_security_policy=CSP)
    with ZipFile(target,"x") as z:
        def add(name,data):
            z.writestr(ZipInfo(name,(2026,12,31,0,0,0)),data,compress_type=ZIP_DEFLATED)
        add("manifest.json",json.dumps(m,indent=2))
        for name in SOURCES:add(name,(ROOT/"fixture"/name).read_bytes())
    verify(target)
    return hashlib.sha256(target.read_bytes()).hexdigest()

def verify(target):
    prod=json.loads((PROJECT/"src/manifest.json").read_text())
    with ZipFile(target) as z:
        assert sorted(z.namelist())==sorted(["manifest.json",*SOURCES]) and z.testzip() is None
        m=json.loads(z.read("manifest.json"))
        for k in ID_FIELDS:assert m[k]==prod[k],k
        assert set(m)==set(ID_FIELDS)|{"name","background","content_security_policy"}
        assert m["content_security_policy"]==CSP and m["background"]=={"scripts":["background.js"]}
        for name in SOURCES:
            data=z.read(name).decode()
            assert not re.search(r"\b(?:ChromeUtils|Components|Services|MailServices|nativeMessaging)\s*(?:\.|\[)|\b(?:fetch|XMLHttpRequest|WebSocket|eval)\s*\(|\.(?:innerHTML|outerHTML)\s*=|\.insertAdjacentHTML\s*\(",data),name
            assert not re.search(r"browser\.(?:storage|compose|contacts)\.|browser\.messages\.(?:update|move|copy|delete|archive|import)\(|browser\.folders\.(?:create|delete|move|rename)\(|browser\.permissions\.request\(",data),name
            if name.endswith(".js"):subprocess.run(["node","--check"],input=data,text=True,check=True)
            if name.endswith(".css"):assert not re.search(r"\burl\s*\(|@import",data,re.I)
        assert not re.search(r"<(?:iframe|img|object|embed|form)\b|\bon\w+\s*=",z.read("workspace.html").decode(),re.I)
if __name__=="__main__":
    with tempfile.TemporaryDirectory() as tmp:
        target=Path(tmp)/"w2-fixture.xpi"
        a=build(target);target.unlink()
        assert a==build(target)
        print("W2 isolated fixture manifest and deterministic SHA256",a)
