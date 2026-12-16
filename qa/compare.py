"""Flag repeated differences against the clean client and the pinned extension."""
import json,sys,statistics
from pathlib import Path
size=int(sys.argv[1])
pairs=[[json.loads(Path(f"report/round-{run}-{size}-{i}.json").read_text()) for i in range(3)] for run in (1,2)]
for field in ("dataset","seed","iterations","version"):
    assert len({d[field] for pair in pairs for d in pair})==1,field
for i in range(3):
    assert pairs[0][i]["xpi_sha256"]==pairs[1][i]["xpi_sha256"]
    for row in pairs:
        assert row[i]["count"]==size and row[i]["enabled"]==(i!=0) and row[i]["reference"]==(i==2)
print("###",size,"messages")
print("| Measurement | Clean | Original | Current | vs original A / B | vs clean A / B |")
print("|---|---:|---:|---:|---:|---:|")
for key in ["switch_ms","interaction_ms","interaction_view0_ms","interaction_view1_ms","scroll_view0_ms","select_view0_ms","scroll_view1_ms","select_view1_ms","rss_kib","search_median_ms"]:
    for stat in (["median","p95"] if key.startswith(("interaction","scroll","select")) else ["median"]):
        def read(d):
            return d[key][stat] if isinstance(d[key],dict) else d[key]
        original,now=([read(pair[i]) for pair in pairs] for i in (2,1))
        clean=[read(pair[0]) for pair in pairs] if key!="search_median_ms" else []
        def change(base,label,threshold):
            if not base or min(base)<=0:return "—"
            delta=[a/b-1 for a,b in zip(now,base)]
            if min(delta)>threshold and min(a-b for a,b in zip(now,base))>=2:
                print(f"::warning::Repeatable slowdown vs {label} for {key} {stat} on {size} messages ({min(delta):+.1%} or more)",file=sys.stderr)
            return " / ".join(f"{n:+.1%}" for n in delta)
        goal=.05 if size==100000 else .10
        x=f"{statistics.median(clean):.2f}" if clean else "—"
        print(f"| {key} {stat} | {x} | {statistics.median(original):.2f} | {statistics.median(now):.2f} | {change(original,'original',.10 if stat=='median' else .20)} | {change(clean,'clean',goal if stat=='median' and key.startswith(('interaction','scroll','select')) else .20)} |")
print("\nView 0 = cards, view 1 = table. Combined measurements include automation.")
for idx,row in enumerate(pairs,1):
    for key in ("interaction_ms","interaction_view0_ms","interaction_view1_ms"):
        print(f"- Round {idx} {key}, clean / original / current (ms): " +
              " / ".join(f"{row[i][key]['median']:.2f}" for i in [0,2,1]))
samples=[v[2] for pair in pairs for v in pair[1]["search_samples"][1:]]
print(f"\nSearch median {statistics.median(samples)} ms, p95 {max(samples)} ms. Two warm-ups excluded.")
