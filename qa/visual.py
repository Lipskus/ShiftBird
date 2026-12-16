"""Render both revisions under the same Chromium engine; never rewrite references."""
from pathlib import Path
import json
import os
import subprocess
import sys
import tempfile
from PIL import Image, ImageChops

def compare(a,b):
    assert a.size==b.size
    diff=ImageChops.difference(a,b)
    r,g,blue=diff.split()
    mask=ImageChops.lighter(ImageChops.lighter(r,g),blue).point(lambda x:255 if x>16 else 0)
    return mask,mask.histogram()[255]

# Positive control so a broken comparator cannot silently pass every frame.
control=Image.new("RGB",(100,100),"black")
shifted=control.copy()
shifted.paste("white",(5,5,45,25))
assert compare(control,shifted)[1]==800
assert compare(control,control)[1]==0

report=Path("report")
report.mkdir(exist_ok=True)
with tempfile.TemporaryDirectory() as tmp:
    def render(name,root):
        dest=Path(tmp)/name
        dest.mkdir()
        subprocess.run([sys.executable,"tests/responsive.py"],check=True,
                       env=dict(os.environ,SHOTS=str(dest),SB_REFERENCE_ROOT=str(root.resolve())))
        return {p.name:p for p in dest.glob("*.png")}
    before=render("reference",Path("reference/src"))
    after=render("candidate",Path("src"))
    assert before.keys()==after.keys() and len(after)==76,(len(before),len(after))
    results={}
    for name in sorted(after):
        a,b=[Image.open(paths[name]).convert("RGB") for paths in (before,after)]
        mask,changed=compare(a,b)
        results[name]=changed
        if changed>24:
            a.save(report/("before-"+name))
            b.save(report/("after-"+name))
            Image.composite(Image.new("RGB",a.size,"magenta"),b.convert("L").convert("RGB"),mask).save(report/("diff-"+name))
    (report/"visual.json").write_text(json.dumps(results,indent=2))
    failures=[k for k,v in results.items() if v>24]
    print(len(results),"comparisons,",len(failures),"require review")
    assert not failures,failures
