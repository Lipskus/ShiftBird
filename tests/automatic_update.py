"""Install only the older XPI in a disposable profile. Let Thunderbird fetch its successor."""
from contextlib import contextmanager
from pathlib import Path
import hashlib
import os
import socket
import subprocess
import sys
import tempfile
import time
from marionette import Marionette

ID = "{565b5f33-1ed0-4c2e-95d2-6235940dd277}"


class Session:
    def __init__(self, connection):
        self.connection = connection
        connection.send("Marionette:SetContext", {"value": "chrome"})
        connection.send("WebDriver:SetTimeouts", {"script": 35000})

    def run(self, script, *args):
        result = self.connection.execute("""
          const done=arguments[arguments.length-1], params=Array.from(arguments).slice(0,-1);
          const {AddonManager,AddonManagerPrivate}=ChromeUtils.importESModule("resource://gre/modules/AddonManager.sys.mjs");
          const id=params.shift();
          const win=Services.wm.getMostRecentWindow("mail:3pane");
          const tabs=win?.document.getElementById("tabmail");
          (async()=>{""" + script + """})().then(v=>done({value:v??null}),e=>done({error:String(e)}));
        """, ID, *args, async_=True)
        assert "value" in result, result
        return result["value"]

    def version(self):
        return self.run("const a=await AddonManager.getAddonByID(id); return a?.isActive && a.version;")

    def settings(self, write=False):
        self.run("""
          const {ExtensionParent}=ChromeUtils.importESModule("resource://gre/modules/ExtensionParent.sys.mjs");
          const ext=ExtensionParent.GlobalManager.getExtension(id);
          tabs.openTab("contentTab",{url:ext.baseURI.resolve("options.html")});
        """)
        for _ in range(80):
            time.sleep(.25)
            value = self.run("""
              const t=tabs.currentTabInfo, b=t.browser||tabs.getBrowserForTab(t);
              if (!b?.currentURI.spec.endsWith("/options.html")) return null;
              return b.browsingContext.currentWindowGlobal.getActor("MarionetteCommands").executeScript(`
                const [write,done]=arguments;
                if (!document.querySelector("nav small") || typeof browser==="undefined") {
                  done(null);
                } else (async()=>{
                  const note="note:update-test";
                  const hash=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(note));
                  const key="noteHash:"+Array.from(new Uint8Array(hash),b=>b.toString(16).padStart(2,"0")).join("");
                  const protect=browser.classicBird.protect;
                  const seal=async(k,v)=>({sbSealed:1,sealed:await protect(false,JSON.stringify([k,v]))});
                  const read=async item=>JSON.parse(await protect(true,item.sealed))[1];
                  if(write) await browser.storage.local.set({
                    options:await seal("options",{lang:"pl",actionLayout:"classic"}),
                    [key]:await seal(note,"shiftbird-test-note")
                  });
                  const stored=await browser.storage.local.get(["options",key]);
                  const options=await read(stored.options);
                  return [options.lang,options.actionLayout,await read(stored[key]),stored.options.sbSealed];
                })().then(done,e=>done(String(e)));
              `,params,{async:true,timeout:30000});
            """, write)
            if value is not None:
                return value
        raise TimeoutError("Options not ready")


@contextmanager
def session(binary, profile):
    with socket.socket() as sock:
        sock.bind(("127.0.0.1", 0))
        port = sock.getsockname()[1]
    (profile/"user.js").write_text(f'user_pref("marionette.port",{port});\n'
        'user_pref("mailnews.start_page.enabled",false);\nuser_pref("mail.shell.checkDefaultClient",false);\n')
    process = subprocess.Popen([binary, "--headless", "--no-remote", "--profile", str(profile),
                                "--marionette", "--remote-allow-system-access"],
                               env=dict(os.environ, MOZ_REMOTE_ALLOW_SYSTEM_ACCESS="1"),
                               stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    connection = None
    try:
        for _ in range(250):
            try:
                connection = Marionette(port)
                break
            except ConnectionRefusedError:
                time.sleep(.1)
        if not connection:
            raise TimeoutError("Thunderbird did not start")
        client = Session(connection)
        time.sleep(2)
        yield client
    finally:
        if connection:
            try:
                connection.execute("Services.startup.quit(Ci.nsIAppStartup.eForceQuit);return true")
            except (OSError, EOFError, RuntimeError):
                pass
        try:
            process.wait(timeout=10)
        except subprocess.TimeoutExpired:
            process.kill()
            process.wait()
            raise


def test(binary, old, before, target, digest):
    with tempfile.TemporaryDirectory() as temp:
        profile = Path(temp)
        with session(binary, profile) as client:
            client.run("""
              const f=Cc["@mozilla.org/file/local;1"].createInstance(Ci.nsIFile);
              f.initWithPath(params[0]);
              const install=await AddonManager.getInstallForFile(f);
              await install.install();
            """, str(Path(old).resolve()))
            assert client.version() == before
            print("Installed", before)
            time.sleep(2)
            expected = client.settings(True)
            assert expected == ["pl", "classic", "shiftbird-test-note", 1], expected
            client.run("""
              // Restore updates disabled by Marionette in this disposable profile.
              Services.prefs.setBoolPref("extensions.update.enabled",true);
              Services.prefs.setBoolPref("extensions.getAddons.cache.enabled",false);
              const a=await AddonManager.getAddonByID(id);
              if (!AddonManager.shouldAutoUpdate(a) || !(a.permissions & AddonManager.PERM_CAN_UPGRADE))
                throw Error("Background upgrades unavailable");
              AddonManagerPrivate.backgroundUpdateCheck();
            """)
            for _ in range(120):
                if client.version() == target:
                    break
                time.sleep(1)
            assert client.version() == target, client.version()
            print("Background update", before, "->", target)
        installed = profile/"extensions"/(ID+".xpi")
        assert hashlib.sha256(installed.read_bytes()).hexdigest() == digest
        with session(binary, profile) as client:
            assert client.version() == target
            assert client.settings() == expected
            print("PASS SHA-256, restart, settings and private note")


if __name__ == "__main__":
    test(*sys.argv[1:])
