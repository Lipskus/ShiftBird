"""Reinstall both XPIs in one disposable profile. No data leaves the test client."""
import json
from pathlib import Path
import random
import statistics
import time
import zipfile

def instrument(package, dest):
    # Instrument the unpacked test copy only. Wall time includes nested calls.
    with zipfile.ZipFile(package) as src,zipfile.ZipFile(dest,"w") as out:
        for name in src.namelist():
            data=src.read(name)
            if name=="native.js":
                s=data.decode()
                for key,begin,end in [
                    ("toolbar","const fitActions=()=>{","\n    };"),
                    ("rows","const refresh=()=>{\n    frame=0;","\n   };"),
                    ("window","function refresh(w){","\n  }\n  // One initial"),
                    ("actions","function routeActions(w,st,a){","\n  }\n  function routeHeader"),
                    ("addresses","function update(){\n    const m=w.gMessage;","\n   }\n   const listener"),
                    ("history","function conversation(w,state,h){","\n  }\n  // Use Thunderbird")
                ]:
                    if key=="history":
                        begin='const render=()=>{\n    list.replaceChildren();'
                        end='\n   };'
                    assert s.count(begin)==1,key
                    i=s.index(begin)+len(begin)
                    j=s.index(end,i)
                    s=s[:i]+"const __start=Date.now();try{"+s[i:j]+"""
                    }finally{
                     const metrics=Services.wm.getMostRecentWindow("mail:3pane")?.__sbMetrics;
                     if(metrics){
                      const m=metrics["""+json.dumps(key)+"""]??=[0,0];
                      m[0]++;m[1]+=Date.now()-__start;
                     }
                    }"""+s[j:]
                data=s.encode()
            out.writestr(name,data)

def compare(js,send,root,count,packages,order,indexer):
    def wait(expr):
        deadline=time.monotonic()+120
        while not js("return "+expr):
            if time.monotonic()>deadline:raise TimeoutError(expr)
            time.sleep(.2)
    assert order in ("ABBA","BAAB")
    assert js('return Services.prefs.getBoolPref("mailnews.database.global.indexer.enabled")')==indexer
    for name,pkg in packages.items():
        instrument(pkg,root/(name+".xpi"))
    js('a.displayFolder("mailbox://nobody@Local%20Folders/Marina")')
    wait(f"a.gDBView?.rowCount==={count}")
    rng=random.Random(8245)
    targets=[[rng.randrange(count) for _ in range(60)] for view in range(2)]
    def index_bytes():
        return sum(f.stat().st_size for f in root.glob("global-messages-db.sqlite*") if f.is_file())
    for block,name in enumerate(order):
        send("Addon:Install",path=str(root/(name+".xpi")),temporary=True)
        time.sleep(2)
        js("t.switchToTab(t.tabInfo[0])")
        wait('d.querySelectorAll("#cbBar").length===1')
        wait(f"a.gDBView?.rowCount==={count}")
        for view in (0,1):
            js(f'Services.prefs.setIntPref("mail.threadpane.listview",{view})')
            time.sleep(.6)
            values=[]
            for i,n in enumerate(targets[view]):
                if i==10:
                    js("w.__sbMetrics={}")
                    initial=index_bytes()
                t=time.perf_counter()
                times=js(f"""const tree=a.threadTree, start=a.performance.now();
                  tree.scrollToIndex({n},true);
                  const middle=a.performance.now();
                  tree.selectedIndex={n};
                  return [middle-start,a.performance.now()-middle]""")
                mid=time.perf_counter()
                assert js("return a.threadTree.selectedIndex")==n
                end=time.perf_counter()
                if i>=10:values.append([1000*(end-t),1000*(end-mid),*times])
                time.sleep(.035)
            metrics=js("""const data=w.__sbMetrics;delete w.__sbMetrics;
                return [data,a.document.querySelectorAll('#threadTree tr').length,
                  a.gDBView.rowCount,Services.prefs.getIntPref("mail.threadpane.listview")]""")
            assert 0<metrics[1]<500 and metrics[2:]==[count,view] and metrics[0].get('rows')
            print("PROFILE",json.dumps(dict(index=indexer,block=block,variant=name,view=view,
                medians=[round(statistics.median(col),2) for col in zip(*values)],
                p95=round(sorted(v[0] for v in values)[47],2),calls_ms=metrics[0],rows=metrics[1],
                index_growth=index_bytes()-initial)),flush=True)
        send("Addon:Uninstall",id="{565b5f33-1ed0-4c2e-95d2-6235940dd277}")
        time.sleep(1.2)
        wait('!d.querySelector("#cbBar")')
