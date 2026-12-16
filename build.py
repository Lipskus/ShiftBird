"""Build the XPI offline, validating syntax and structure."""
from pathlib import Path
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED
import json, subprocess, re
base=Path(__file__).resolve().parent
root=base/'src'
manifest=json.loads((root/"manifest.json").read_text(encoding="utf-8"))
version=manifest["version"]
assert f'<small>{version}</small>' in (root/'options.html').read_text(encoding='utf-8')
assert manifest['browser_specific_settings']['gecko']['id']=='{565b5f33-1ed0-4c2e-95d2-6235940dd277}'
for size,icon in manifest['icons'].items():
 data=(root/icon).read_bytes()
 assert data.startswith(b'\x89PNG') and all(int.from_bytes(data[i:i+4],'big')==int(size) for i in [16,20])
pkg=base/'dist'/f"{manifest['name']}-{version}.xpi" 
pkg.parent.mkdir(exist_ok=True)
# Preserve cascade order and fail if a new stylesheet is missing or loaded twice.
css=(root/'native.css').read_text(encoding="utf-8")
for sheet in sorted((root/'styles').glob('*.css')):
 marker=f"/* include {sheet.stem} */"
 assert css.count(marker)==1, marker
 css=css.replace(marker,sheet.read_text(encoding="utf-8"))
assert '/* include ' not in css and css.count('{')==css.count('}')
tmp=pkg.with_suffix('.tmp')
with ZipFile(tmp,'w') as z:
 for f in sorted([*root.iterdir(), *[p for p in (root/"ai").iterdir() if p.name!="native.js"]]):
  if f.name in ('native.css','attachments.js','notes.js','thread.js','threadContent.js','header.js') or f.suffix not in ('.js','.json','.html','.css','.svg','.png'):continue
  data=f.read_bytes()
  if f.name=='native.js':
   assert data.count(b'/*CSS*/""')==data.count(b"/*ATTACHMENTS*/")==1
   data=data.replace(b'/*CSS*/""',json.dumps(css).encode())
   data=data.replace(b"/*SEARCH_MATCH*/",(root/"search-match.js").read_bytes())
   data=data.replace(b"/*AI*/",(root/"ai/native.js").read_bytes())
   data=data.replace(b"/*HEADER*/",(root/"header.js").read_bytes())
   data=data.replace(b"/*THREAD*/",(root/"thread.js").read_bytes())
   data=data.replace(b"/*CONTENT*/",(root/"threadContent.js").read_bytes())
   data=data.replace(b"/*NOTES*/",(root/"notes.js").read_bytes())
   data=data.replace(b"/*ATTACHMENTS*/",(root/"attachments.js").read_bytes())
  if f.suffix in ('.js','.css','.html','.json'):
   assert b'ClassicBird' not in data and b'wing.svg' not in data, f"Outdated branding in {f.name}"
  if f.suffix=='.js':
   assert not re.search(rb'\.(?:innerHTML|outerHTML)\s*\+?=(?!=)|\.insertAdjacentHTML\s*\(',data), f.name
   subprocess.run(['node','--check'],input=data,check=True)
  if f.suffix=='.json':json.loads(data)
  info=ZipInfo(f.relative_to(root).as_posix(),(2026,12,14,0,0,0))
  info.create_system=3
  info.external_attr=0o100644<<16
  z.writestr(info,data,compress_type=ZIP_DEFLATED)
with ZipFile(tmp) as z:assert not z.testzip()
tmp.replace(pkg)
print(pkg.name)
