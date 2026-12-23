"""Run native scenarios in a loopback-only Linux network namespace."""
import json
import os
from pathlib import Path
import re
import signal
import subprocess
import sys
import time
from suites import SUITES

report = Path("report")
errors = re.compile(r"JavaScript error: .*?(moz-extension://|shiftbird|probe\.xpi)|console\.error: WebExtensions", re.I)


def scenario(test, version):
    script, *args = test.split()
    test = "-".join(test.split()).replace("---", "-")
    start = time.monotonic()
    log = report / (test + ".log")
    with log.open("w") as out:
        command = [sys.executable, "-u", f"tests/{script}.py", version, *args]
        env = dict(os.environ)
        # A real, isolated X11 clipboard is required for the address copy assertions.
        if script == "recipients" and not args:
            command = ["xvfb-run", "-a", "-s", "-screen 0 1920x1080x24", *command]
            env["SB_DESKTOP_UI"] = "1"
        proc = subprocess.Popen(command, env=env,
                                stdout=out, stderr=subprocess.STDOUT, start_new_session=True)
        try:
            code = proc.wait(timeout=330 if test == "perf" else 180)
            status = "PASS" if code == 0 else f"FAIL ({code})"
        except subprocess.TimeoutExpired:
            os.killpg(proc.pid, signal.SIGKILL)
            proc.wait()
            status = "TIMEOUT"
    for pattern in ("promo-*.png", version + "*.png"):
        for path in Path(".").glob(pattern):
            path.replace(report / (test + "-" + path.name))
    native = Path(version + ("restart" if script == "ai_restart" else "") + ".log")
    if native.exists():
        native = native.replace(report / f"{test}-thunderbird.log")
        if errors.search(native.read_text(errors="replace")):
            status = "FAIL (extension console)"
    if status != "PASS":
        print(log.read_text(errors="replace")[-1500:])
    return status, round(time.monotonic() - start, 1)


def main():
    interfaces = {s.split(":")[0].strip() for s in Path("/proc/net/dev").read_text().splitlines()[2:]}
    if interfaces != {"lo"} or os.getenv("HOST_NET_NS", os.readlink("/proc/self/ns/net")) == os.readlink("/proc/self/ns/net"):
        sys.exit("Refusing to start Thunderbird outside a loopback-only namespace")
    meta = json.loads((report / "build.json").read_text())
    version = meta["version"]
    probe = meta["compatibility_probe"]
    os.environ["SHIFTBIRD_PROBE"] = "1" if probe else "0"
    suite = sys.argv[1] if len(sys.argv) > 1 else "core"
    failed = []
    with (report / "summary.md").open("w") as out:
        print(f"## {suite} · {meta['channel']} · {version} · {meta['buildID']}", file=out)
        print("Test-only maximum override" if probe else "Original compatibility range", file=out)
        print("\n| Scenario | Result | Seconds |\n|---|---|---:|", file=out)
        for test in SUITES[suite]:
            status, elapsed = scenario(test, version)
            print(test, status, elapsed, flush=True)
            print(f"| {test} | {status} | {elapsed} |", file=out, flush=True)
            if status != "PASS":
                failed.append(test)
    if failed:
        sys.exit("Failed scenarios: " + ", ".join(failed))


if __name__ == "__main__":
    main()

