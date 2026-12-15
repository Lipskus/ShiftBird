"""Instrument a disposable package only. No test hooks in the production XPI."""
import time,zipfile

def instrument(pkg,root):
    path=root/'probe.xpi'
    with zipfile.ZipFile(pkg) as src,zipfile.ZipFile(path,'w') as dest:
        for name in src.namelist():
            data=src.read(name)
            if name=='native.js':
                anchor=b'owner.cleanup=cleanup;'
                assert data.count(anchor)==1
                data=data.replace(anchor,anchor+b"""
                main().cbProbe=()=>[docs.size,reading.size,loading.size,queued.size,waiting.size];
                main().cbOpen=h=>{
                 const win=openOne(h);
                 reading.set(win.browsingContext.id,{index:0,ids:[1]});
                 return openOne(h)===win;
                };
                """)
            dest.writestr(name,data)
    return path

def run(js):
    def until(code):
        for _ in range(80):
            if js(code):return
            time.sleep(.1)
        raise AssertionError((code,js('return w.cbProbe()')))
    until('return w.cbProbe().slice(1).every(n=>n===0)')
    before=js('return w.cbProbe()')
    for i in range(5):
        assert js(f'return w.cbOpen(a.gDBView.getMsgHdrAt({i}))')
        until('return w.cbProbe()[1]===1 && !w.cbProbe()[2] && Services.wm.getMostRecentWindow("mail:messageWindow")?.document.querySelector("#cbBar")!=null')
        print('open',i,js('return w.cbProbe()'))
        js('Services.wm.getMostRecentWindow("mail:messageWindow").close()')
        until('return w.cbProbe().join()=== '+repr(','.join(map(str,before))))
        print('closed',i,js('return w.cbProbe()'))
    js('delete w.cbProbe;delete w.cbOpen')
