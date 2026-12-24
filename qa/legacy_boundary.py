"""W1 baseline assertions; intentionally fail if privileged source or contract changes."""
import hashlib
import json
from pathlib import Path
import re
from zipfile import ZipFile

src = Path("src")
pins = json.loads(Path("qa/legacy-control.json").read_text())
for name, expected in pins.items():
    assert hashlib.sha256((src / name).read_bytes()).hexdigest() == expected, name
for path in src.rglob("*.js"):
    name = path.relative_to(src).as_posix()
    if name in pins:
        continue
    source = path.read_text()
    if name == "common.js":
        bridge, source = source.split("// Only the privileged adapter", 1)
        references = re.findall(r"api\.classicBird\??\.?(\w+)", bridge)
        expected = set("configure open show finishReply layout finishNote nativeImport nativeContacts aiResult protect searchPage onAction".split())
        assert set(references) == expected, references
    assert not re.search(r"\bclassicBird\b|\b(?:ChromeUtils|Components|MailServices|Services|Cc|Ci)\s*(?:\.|\[)", source), name

m = json.loads((src / "manifest.json").read_text())
with ZipFile(Path("dist") / f"{m['name']}-{m['version']}.xpi") as z:
    assert z.read("manifest.json") == (src / "manifest.json").read_bytes()
    assert z.read("schema.json") == (src / "schema.json").read_bytes()
    assert not any("workspace" in name.lower() or name.startswith("qa/") for name in z.namelist())
print("Legacy contract, pinned native sources and direct-consumer guard OK")
