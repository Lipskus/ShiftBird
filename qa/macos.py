"""Restrict a dedicated test process group, preserving the runner's desktop session."""
from contextlib import contextmanager
import os
from pathlib import Path
import re
import subprocess as sp
import sys

@contextmanager
def isolated(binary):
    if os.getenv("SB_RUNNER_TYPE")!="github-hosted" or os.getenv("RUNNER_OS")!="macOS":
        raise RuntimeError("Only supported on disposable GitHub-hosted macOS")
    def pf(*args,body=None):
        proc=sp.run(["sudo","-n","/sbin/pfctl",*args],input=body,text=True,
                    stdout=sp.PIPE,stderr=sp.STDOUT)
        if proc.returncode:
            raise RuntimeError(proc.stdout[:600])
        return proc.stdout
    # Keep the GUI identity. Set a distinct non-privileged effective group for test sockets.
    import grp
    gid=grp.getgrnam("_www").gr_gid
    if gid==0 or gid==os.getgid() or os.getuid()==0:
        raise RuntimeError("Invalid isolation group")
    anchor="com.apple/shiftbird-"+str(os.getpid())
    if 'anchor "com.apple/*"' not in pf("-sr"):
        raise RuntimeError("No active scoped rule anchor")
    token=None
    try:
        rules=f"block return out quick on ! lo0 proto {{ tcp udp }} from any to any user {os.getuid()} group {gid}\n"
        pf("-a",anchor,"-f","-",body=rules)
        enabled=pf("-E")
        token=re.search(r"Token\s*:\s*(\d+)",enabled)
        if "Enabled" not in pf("-si") or "block" not in pf("-a",anchor,"-sr"):
            raise RuntimeError("External traffic restriction unavailable")
        prefix=["sudo","-n","-u","#"+str(os.getuid()),"-g","#"+str(gid),"env","-i",
                "PATH=/usr/bin:/bin:/usr/sbin:/sbin","HOME="+str(Path.home()),
                "TMPDIR="+os.environ["TMPDIR"],"LANG=en_US.UTF-8","PYTHONUTF8=1","MOZ_CRASHREPORTER_DISABLE=1",
                "SB_BINARY="+str(binary),"SHIFTBIRD_PROBE="+os.environ["SHIFTBIRD_PROBE"]]
        sp.run(prefix+[sys.executable,"-c",f"import os;assert os.geteuid()=={os.getuid()} and os.getegid()=={gid}"],check=True)
        yield prefix,Path.cwd()
    finally:
        pf("-a",anchor,"-F","rules")
        if token:pf("-X",token.group(1))
