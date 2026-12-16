"""Call attention to repeated differences. No automatic release decisions."""
import json,sys,statistics
from pathlib import Path
size=int(sys.argv[1])
pairs=[[json.loads(Path(f"report/round-{run}-{size}-{i}.json").read_text()) for i in [0,1]] for run in (1,2)]
assert len({d["dataset"] for pair in pairs for d in pair})==1
assert all(d["count"]==size and bool(index)==d["enabled"] for pair in pairs for index,d in enumerate(pair))
print("###",size,"messages")
print("| Measurement | Clean median | Enabled median | Change A | Change B |")
print("|---|---:|---:|---:|---:|")
for key in ["switch_ms","interaction_ms","rss_kib"]:
    a,b=[[r[key]["median"] for r in pair] for pair in pairs]
    changes=[y/x-1 for x,y in [a,b]]
    x,y=[statistics.median(samples) for samples in zip(a,b)]
    print(f"| {key} | {x:.2f} | {y:.2f} | {changes[0]:+.1%} | {changes[1]:+.1%} |")
    if min(changes)>.20:
        print(f"::warning::Repeatable change over 20% for {key} on {size} messages",file=sys.stderr)
samples=[v[2] for pair in pairs for v in pair[1]["search_samples"][1:]]
print(f"\nSearch median {statistics.median(samples)} ms, p95 {max(samples)} ms. Two warm-ups excluded.")
