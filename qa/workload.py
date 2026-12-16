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
    # Measure inside the client, excluding Marionette calls. Settle the
    # virtual list before selecting. Two rAFs give one paint opportunity,
    # not a guarantee of full message load.
    for view in (0,1):
        js(f'Services.prefs.setIntPref("mail.threadpane.listview",{view})')
        time.sleep(.25)
        split=random.Random(seed+view)
        indices=[split.randrange(count) for _ in range(24)]
        js("""
          const indices="""+json.dumps(indices)+""", tree=a.threadTree;
          const out=a.__sbBench={scroll:[],select:[],done:false};
          const frame=()=>new Promise(resolve=>a.requestAnimationFrame(resolve));
          (async()=>{
           for(const n of indices){
            await frame();
            let start=a.performance.now();
            tree.scrollToIndex(n,true);
            await frame();await frame();
            out.scroll.push(a.performance.now()-start);
            start=a.performance.now();
            tree.selectedIndex=n;
            await frame();await frame();
            if(tree.selectedIndex!==n)throw Error("Wrong selection");
            out.select.push(a.performance.now()-start);
           }
           out.done=true;
          })().catch(()=>{out.error=true;out.done=true;});
        """)
        deadline=start()+90
        while not js("return a.__sbBench.done"):
            if start()>deadline:raise TimeoutError("Split interaction")
            time.sleep(.2)
        data=js("const result=a.__sbBench;delete a.__sbBench;return result")
        assert not data.get("error")
        for op in ("scroll","select"):
            assert len(data[op])==len(indices)
            metrics[f"{op}_view{view}_ms"]=data[op][4:]
    by_view=[[],[]]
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
        by_view[view].append(metrics["interaction_ms"][-1])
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
    for view,values in enumerate(by_view):
        if values:metrics[f"interaction_view{view}_ms"]=values
    for key,values in metrics.items():
        result[key]=dict(median=statistics.median(values),p95=sorted(values)[math.ceil(.95*len(values))-1],
                         first=values[0],last=values[-1],max=max(values))
    return result
