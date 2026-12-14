"""Build the XPI offline, validating syntax and structure."""
from pathlib import Path
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED
import json, subprocess
base=Path(__file__).resolve().parent
root=base/'src'
version=json.loads((root/'manifest.json').read_text(encoding="utf-8"))['version']
assert f'<small>{version}</small>' in (root/'options.html').read_text(encoding='utf-8')
pkg=base/'dist'/f'ClassicBird-{version}.xpi'
pkg.parent.mkdir(exist_ok=True)
tmp=pkg.with_suffix('.tmp')
with ZipFile(tmp,'w') as z:
 for f in sorted(root.iterdir()):
  if f.name in ('native.css','attachments.js','notes.js') or f.suffix not in ('.js','.json','.html','.css','.svg'):continue
  data=f.read_bytes()
  if f.name=='native.js':
   assert data.count(b'/*CSS*/""')==data.count(b"/*ATTACHMENTS*/")==1
   data=data.replace(b'/*CSS*/""',json.dumps((root/'native.css').read_text(encoding='utf-8')).encode())
   data=data.replace(b"/*NOTES*/",(root/"notes.js").read_bytes())
   data=data.replace(b"/*ATTACHMENTS*/",(root/"attachments.js").read_bytes())
  if f.suffix=='.js':subprocess.run(['node','--check'],input=data,check=True)
  if f.suffix=='.json':json.loads(data)
  info=ZipInfo(f.name,(2026,12,14,0,0,0))
  info.create_system=3
  info.external_attr=0o100644<<16
  z.writestr(info,data,compress_type=ZIP_DEFLATED)
with ZipFile(tmp) as z:assert not z.testzip()
tmp.replace(pkg)
print(pkg.name)
