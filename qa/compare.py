"""Flag candidate cost, not a release gate on a single shared runner."""
import json,sys
from pathlib import Path
size=int(sys.argv[1])
a,b=[json.loads(Path(f"report/bench-{size}-{i}.json").read_text()) for i in [0,1]]
assert a["dataset"]==b["dataset"] and a["count"]==b["count"]==size
print("###",size,"messages")
print("| Measurement | Clean | ShiftBird | Relative change |")
print("|---|---:|---:|---:|")
for key in ["switch_ms","interaction_ms","rss_kib"]:
    x,y=a[key]["median"],b[key]["median"]
    print(f"| {key} | {x:.2f} | {y:.2f} | {y/x-1:+.1%} |")
    if y>x*1.2:
        print(f"::warning::Repeat comparison for {key} before interpreting delta",file=sys.stderr)
print(f"\nSearch median {b['search_median_ms']} ms, p95 {b['search_p95_ms']} ms. Warm-up sample excluded.")
