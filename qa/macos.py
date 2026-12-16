"""Per-user outbound filter for ephemeral macOS runners, leaving Gecko sandboxing intact."""
from contextlib import contextmanager
import os
from pathlib import Path
import re
import shutil
import subprocess as sp
import tempfile

@contextmanager
def isolated(binary):
    if os.getenv("RUNNER_ENVIRONMENT")!="github-hosted" or os.getenv("RUNNER_OS")!="macOS":
        raise RuntimeError("Only supported on disposable GitHub-hosted macOS")
    def pf(*args,body=None):
        return sp.run(["sudo","-n","/sbin/pfctl",*args],input=body,text=True,check=True,
                      stdout=sp.PIPE,stderr=sp.STDOUT).stdout
    # Use a non-login service identity without host credentials or access to the runner's home.
    account="_www"
    uid=sp.check_output(["id","-u",account],text=True).strip()
    if not uid.isdecimal() or int(uid)<=0 or int(uid)==os.getuid():
        raise RuntimeError("Invalid isolated account")
    anchor="com.apple/shiftbird-"+str(os.getpid())
    if 'anchor "com.apple/*"' not in pf("-sr"):
        raise RuntimeError("No active scoped rule anchor")
    with tempfile.TemporaryDirectory(dir="/private/tmp") as tmp:
        folder=Path(tmp)
        folder.chmod(0o711)
        for directory in ["tests","src","dist"]:
            shutil.copytree(directory,folder/directory)
        if Path("probe.xpi").exists():
            shutil.copy("probe.xpi",folder)
        sp.run(["ditto","client.app",str(folder/"client.app")],check=True)
        executable=folder/binary.relative_to(Path.cwd())
        sp.run(["sudo","-n","chown","-R",account,str(folder)],check=True)
        token=None
        try:
            rules=f"block return out quick on ! lo0 proto {{ tcp udp }} from any to any user {uid}\n"
            pf("-a",anchor,"-f","-",body=rules)
            enabled=pf("-E")
            token=re.search(r"Token\s*:\s*(\d+)",enabled)
            if "Enabled" not in pf("-si") or "block" not in pf("-a",anchor,"-sr"):
                raise RuntimeError("External traffic restriction unavailable")
            yield (["sudo","-n","-u",account,"env","-i","PATH=/usr/bin:/bin:/usr/sbin:/sbin",
                    "HOME="+tmp,"TMPDIR="+tmp,"LANG=en_US.UTF-8","PYTHONUTF8=1","MOZ_CRASHREPORTER_DISABLE=1",
                    "SB_BINARY="+str(executable),"SHIFTBIRD_PROBE="+os.environ["SHIFTBIRD_PROBE"]],folder)
        finally:
            pf("-a",anchor,"-F","rules")
            if token:pf("-X",token.group(1))
            sp.run(["sudo","-n","chown","-R",str(os.getuid()),str(folder)],check=True)
