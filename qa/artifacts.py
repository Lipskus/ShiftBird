"""Restrict reports to diagnostics and discard untrusted output before upload."""
from pathlib import Path
import sys
import re

def verify(folder):
    rejected=[]
    for f in folder.rglob("*"):
        if f.is_symlink() or f.suffix not in {".json",".log",".md",".txt",".png"}:
            if not f.is_symlink() and f.is_dir():
                continue
            rejected.append(f)
            continue
        data=f.read_bytes()
        if f.suffix==".png" and not data.startswith(b"\x89PNG\r\n\x1a\n"):
            rejected.append(f)
        elif any(marker.encode(enc) in data for marker in ("Synthetic_Key-93","BEGIN PRIVATE KEY","BEGIN RSA PRIVATE KEY","QA_PRIVATE_CANARY") for enc in ("utf-8","utf-16le","utf-16be")):
            rejected.append(f)
        elif re.search(rb"(?i)authorization:\s*(bearer|basic)\s+\S+",data):
            rejected.append(f)
    for f in rejected:
        f.unlink()
    if rejected:
        raise ValueError(f"Withheld {len(rejected)} unsafe artifacts")
if __name__=="__main__":
    verify(Path(sys.argv[1]))
