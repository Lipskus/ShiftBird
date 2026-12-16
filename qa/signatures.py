"""Generate disposable OpenPGP and CMS examples. No account or network required."""
from pathlib import Path
import subprocess as sp
import tempfile
import time
import os

def main(folder):
    folder.chmod(0o700)
    def run(*cmd,data=None,fail=False):
        result=sp.run(cmd,cwd=folder,input=data,capture_output=True,timeout=25)
        if bool(result.returncode)!=fail:
            raise AssertionError((cmd[0],cmd[1],result.stderr.decode(errors="replace")[-400:]))
        return result.stdout
    body=b"Content-Type: text/plain\r\n\r\nSynthetic meeting 10:30.\r\n"
    changed=body.replace(b"10:30",b"11:30")
    run("openssl","req","-x509","-newkey","rsa:2048","-nodes","-days","1","-subj","/CN=Fixture/emailAddress=qa@example.test","-keyout","key","-out","cert")
    signature=run("openssl","cms","-sign","-binary","-signer","cert","-inkey","key","-outform","DER",data=body)
    (folder/"signature.der").write_bytes(signature)
    verify=["openssl","cms","-verify","-binary","-inform","DER","-in","signature.der","-content","mail","-CAfile","cert"]
    (folder/"mail").write_bytes(body)
    assert run(*verify)==body
    run(*verify,"-attime",str(int(time.time())+172800),fail=True)
    (folder/"mail").write_bytes(changed)
    run(*verify,fail=True)
    print("CMS valid, expired at future verification time and modified body verified")
    gpg=["gpg","--homedir",str(folder),"--batch","--no-auto-key-retrieve","--pinentry-mode","loopback","--passphrase",""]
    try:
        run(*gpg,"--quick-generate-key","QA <qa@example.test>","ed25519","sign","1d")
        (folder/"mail").write_bytes(body)
        run(*gpg,"--armor","--detach-sign","mail")
        args=["--status-fd","1","--verify","mail.asc","mail"]
        assert b"GOODSIG" in run(*gpg,*args)
        assert b"EXPKEYSIG" in run(*gpg,"--faked-system-time",str(int(time.time())+172800),*args)
        (folder/"mail").write_bytes(changed)
        assert b"BADSIG" in run(*gpg,*args,fail=True)
        print("OpenPGP valid, expired key and tamper checks passed")
    finally:
        sp.run(["gpgconf","--homedir",str(folder),"--kill","gpg-agent"],check=False)

if __name__=="__main__":
    with tempfile.TemporaryDirectory() as tmp:main(Path(tmp).resolve())
