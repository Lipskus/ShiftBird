"""Resolve the current package from its manifest. Tests run from the project root."""
import json
from pathlib import Path
manifest = json.loads(Path("src/manifest.json").read_text(encoding="utf-8"))
xpi = Path("dist") / f"{manifest['name']}-{manifest['version']}.xpi"
