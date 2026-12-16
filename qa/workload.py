"""Metrics for a disposable native Thunderbird run. Invoked from tests/perf.py."""

import json
import math
from pathlib import Path
import platform
import random
import statistics
import time


def measure(js, proc, box, count, enabled, seed, iterations, duration):
    rng=random.Random(seed)
    start=time.monotonic
    metrics={"switch_ms":[],"interaction_ms":[],"rss_kib":[]}
    def rss():
        lines=Path(f"/proc/{proc.pid}/status").read_text().splitlines()
        return int(next(l for l in lines if l.startswith("VmRSS:")).split()[1])
    def folder(name,n):
        t=start()
        js(f'a.displayFolder("mailbox://nobody@Local%20Folders/{name}")')
        for _ in range(2400):
            if js("return a.gDBView?.rowCount")==n:
                return (start()-t)*1000
            time.sleep(.05)
        raise TimeoutError(name)
    first=folder("Marina",count)
    for _ in range(5):
        folder("Peer",1)
        metrics["switch_ms"].append(folder("Marina",count))
    t0=start()
    i=0
    while i<iterations or start()-t0<duration:
        n=rng.randrange(count)
        if i%50==0:
            metrics["rss_kib"].append(rss())
            view=(i//50)%2
            js(f'Services.prefs.setIntPref("mail.threadpane.listview",{view})')
            time.sleep(.2)
        if i%200==199:
            folder("Peer",1)
            metrics["switch_ms"].append(folder("Marina",count))
        t=start()
        js(f'a.threadTree.scrollToIndex({n},true);a.threadTree.selectedIndex={n}')
        assert js("return a.threadTree.selectedIndex")==n
        metrics["interaction_ms"].append((start()-t)*1000)
        i+=1
        time.sleep(.035 if duration==0 else .25)
    metrics["rss_kib"].append(rss())
    assert js("return a.gDBView.rowCount")==count
    assert js('return d.querySelectorAll("#cbBar").length')==int(enabled)
    with (box/"Marina").open("rb") as file:
        # Hash immutable generated inputs separately in the generator.
        size=file.seek(0,2)
    result=dict(enabled=enabled,seed=seed,count=count,iterations=i,first_open_ms=first,
                machine=platform.platform(),bytes=size,elapsed=start()-t0)
    for key,values in metrics.items():
        result[key]=dict(median=statistics.median(values),p95=sorted(values)[math.ceil(.95*len(values))-1],
                         first=values[0],last=values[-1],max=max(values))
    return result
