"""Build the no-Experiment fixture only in a disposable directory; never in dist/."""
import hashlib
import json
from pathlib import Path
import tempfile
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED

ROOT = Path(__file__).resolve().parent
PRODUCTION = ROOT.parent / "src/manifest.json"
SOURCES = ("background.js", "workspace.html", "workspace.js")
CSP = "default-src 'none'; script-src 'self'; object-src 'none'; connect-src 'none'; img-src 'none'; frame-src 'none'; base-uri 'none'; form-action 'none';"


def build(target):
    target = Path(target)
    assert target.parent.is_dir() and target.name == "w1-fixture.xpi"
    assert not any(target.resolve().is_relative_to((ROOT.parent / name).resolve()) for name in ("src", "dist"))
    prod = json.loads(PRODUCTION.read_text())
    manifest = {
        "manifest_version": prod["manifest_version"],
        "name": "ShiftBird W1 test fixture (not for distribution)",
        "version": prod["version"],
        "browser_specific_settings": prod["browser_specific_settings"],
        "permissions": prod["permissions"],
        "background": {"scripts": ["background.js"]},
        "content_security_policy": CSP,
    }
    # No optional network grants and no Experiment, content scripts or native helpers.
    with ZipFile(target, "x") as z:
        def add(name, data):
            z.writestr(ZipInfo(name, (2026, 12, 24, 0, 0, 0)), data, compress_type=ZIP_DEFLATED)
        add("manifest.json", json.dumps(manifest, indent=2))
        for name in SOURCES:
            add(name, (ROOT / "workspace" / name).read_bytes())
    verify(target)
    return hashlib.sha256(target.read_bytes()).hexdigest()


def verify(target):
    import re
    prod = json.loads(PRODUCTION.read_text())
    with ZipFile(target) as z:
        assert sorted(z.namelist()) == sorted(["manifest.json", *SOURCES])
        assert z.testzip() is None
        m = json.loads(z.read("manifest.json"))
        for k in ("manifest_version", "version", "browser_specific_settings", "permissions"):
            assert m[k] == prod[k], k
        assert set(m) == {"manifest_version", "name", "version", "browser_specific_settings", "permissions", "background", "content_security_policy"}
        assert m["content_security_policy"] == CSP
        for name in SOURCES:
            data = z.read(name).decode()
            assert not re.search(r"\b(?:ChromeUtils|Components|Services|MailServices|nativeMessaging)\s*(?:\.|\[)|\.innerHTML\s*=|\bfetch\s*\(|\bXMLHttpRequest\b", data)
            assert not re.search(r"browser\.(?:storage|compose|contacts|addressBooks)\.|browser\.messages\.(?:update|move|delete|archive|import)\(",data)


if __name__ == "__main__":
    with tempfile.TemporaryDirectory() as tmp:
        first = build(Path(tmp) / "w1-fixture.xpi")
        (Path(tmp) / "w1-fixture.xpi").unlink()
        second = build(Path(tmp) / "w1-fixture.xpi")
        assert first == second
        print("W1 fixture policy and reproducibility OK:", first)
