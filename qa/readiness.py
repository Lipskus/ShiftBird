"""Conservative release report: require passing runs tied to this exact commit."""
import json
import os
from pathlib import Path
import subprocess
import sys

REQUIRED={
    "Thunderbird compatibility":"compatibility.yml",
    "Extended regression":"regression.yml",
    "Data and delivery":"quality.yml",
    "Desktop clients":"desktop.yml",
    "Visual regression":"visual.yml",
    "Native scale and endurance":"bench.yml",
}

def assess(runs,sha,repo):
    rows=[]
    for name,file in REQUIRED.items():
        relevant=[r for r in runs if r["head_sha"]==sha and r["head_branch"]=="main"
                  and r["event"] in ("schedule","push","workflow_dispatch")
                  and r["path"]==".github/workflows/"+file
                  and (r.get("head_repository") or {}).get("full_name")==repo]
        run=max(relevant,key=lambda x:x["id"],default=None)
        status="missing" if not run else run.get("conclusion") or run["status"]
        rows.append((name,status,run["id"] if run else None))
    return rows

def report(rows,version,digest,sha,repo):
    lines=[f"## ShiftBird {version} release review",f"Commit `{sha}`",f"XPI SHA-256 `{digest}`","",
           "| Suite | Latest result for this commit |","|---|---|"]
    for name,status,run in rows:
        label=f"[{status}](https://github.com/{repo}/actions/runs/{run})" if run else status
        lines.append(f"| {name} | {label} |")
    automatic=all(row[1]=="success" for row in rows)
    lines+=["","**Manual review required**" if automatic else "**Blocked or incomplete**",
            "","Review any compatibility overrides, timing warnings and the last endurance report.",
            "Confirm physical drag, assistive technology and an unmodified store upgrade on disposable profiles.",
            "This report never publishes a package or widens its support range."]
    return "\n".join(lines)+"\n",automatic

if __name__=="__main__":
    sha=os.environ["GITHUB_SHA"]
    repo=os.environ["GITHUB_REPOSITORY"]
    payload=json.loads(subprocess.check_output(["gh","api","--paginate","--slurp",f"repos/{repo}/actions/runs?head_sha={sha}&per_page=100"]))
    rows=assess([r for page in payload for r in page["workflow_runs"]],sha,repo)
    data=json.loads(Path("report/release.json").read_text())
    output,ok=report(rows,data["name"],data["sha256"],sha,repo)
    Path(os.environ["GITHUB_STEP_SUMMARY"]).write_text(output)
    print(output)
    if not ok:sys.exit(1)
