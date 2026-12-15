"""Fixtures and geometry assertions for recipients.py --headers."""
import time

def configure(prefs):
    for field in ('Organization','UserAgent','MessageId','Sender','ListHelp','ListUnsubscribe','ListSubscribe','ListPost','ListOwner','ListArchive','ArchivedAt'):
        prefs['mailnews.headers.show'+field]=True
    prefs['mailnews.headers.extraExpandedHeaders']='X-Project'

def populate(i,msg):
    if i==3:
        msg['List-Id']='Marina <news.port.example.test>'
    if i==4:
        msg['List-Id']='Port <'+'a'*160+'.example.test>'
        msg['Organization']='Port '+'B'*180
        msg['User-Agent']='Mail 1.0'
        msg['Sender']='Office <office@example.test>'
        msg['X-Project']='P'*160
        for field in ('List-Help','List-Unsubscribe','List-Subscribe','List-Post','List-Owner','List-Archive','Archived-At'):
            msg[field]='<https://example.test/'+field+'/'+'z'*120+'>'

def run(js,m,shot):
    js('Services.prefs.setIntPref("mail.pane_config.dynamic",2)')
    time.sleep(.8)
    for index,width in [(2,850),(2,350),(3,850),(3,550),(3,350),(4,850)]:
        js(f'a.paneLayout.messagePaneSplitter.width={width};a.threadTree.selectedIndex={index}')
        time.sleep(.6)
        for expanded in ([False,True] if index==2 else [False]):
            if index==2 and expanded!=m('return !!q("#expandedccRow").clientHeight'):
                m('q("[data-group=cc]").click()')
                time.sleep(.25)
            result=m("""const bar=q('#header-view-toolbar').getBoundingClientRect(),
             rows=[...h.querySelectorAll('.message-header-row')].filter(e=>e.getBoundingClientRect().height);
             return [b.innerWidth,h.clientWidth,h.scrollWidth,bar.top,rows.map(e=>[e.id,e.getBoundingClientRect().bottom,e.scrollWidth-e.clientWidth]),[[h.clientHeight,h.scrollHeight,getComputedStyle(h).overflowY],...[...h.querySelectorAll("*")].filter(e=>e.getBoundingClientRect().right>b.innerWidth+1).slice(0,6).map(e=>[e.id||e.className,e.getBoundingClientRect().right])]]""")
            print(index,width,expanded,result)
            pane,client,scroll,bar,rows,diag=result
            assert pane==width and scroll<=client+1 and bar>0
            assert all(bottom<=bar+1 and overflow<=1 for _,bottom,overflow in rows)
            ids={r[0] for r in rows}
            assert ('expandedlist-id' in ids)==(index!=4)
            assert ('expandedccRow' in ids)==expanded
            if index==3:
                assert {'expandedorganizationRow','expandedsenderRow','expandeduser-agentRow','expandedmessage-idRow','expandedx-projectRow','expandedarchived-at'}<=ids
                assert len([i for i in ids if i.startswith('expandedlist-')])==7
                assert diag[0][0]<diag[0][1] and diag[0][2]=='auto'
                assert m('h.scrollTop=h.scrollHeight;return q("#header-view-toolbar").getBoundingClientRect().bottom<=h.getBoundingClientRect().bottom+1')
                m('h.scrollTop=0')
            if index==2:
                assert m('const stamp=q(".cbTimeline").getBoundingClientRect(),r=q("#header-view-toolbar").getBoundingClientRect();return b.innerWidth>=800?stamp.bottom<r.top:stamp.top>=r.bottom')
            if width==850 and index==2 and not expanded:shot('list-header')
            if width==350 and index==3:shot('stress-header')
    # All headers mode should include native and arbitrary extra fields.
    js('Services.prefs.setIntPref("mail.show_headers",2);a.threadTree.selectedIndex=2')
    time.sleep(.9)
    for width in (850,350):
        js(f'a.paneLayout.messagePaneSplitter.width={width}')
        time.sleep(.45)
        data=m("""const r=q('#header-view-toolbar').getBoundingClientRect();
         return [h.scrollWidth-h.clientWidth,[...h.querySelectorAll('.message-header-row')].filter(e=>e.clientHeight).map(e=>[e.id,r.top-e.getBoundingClientRect().bottom])]""")
        print('all',width,data)
        assert data[0]<=1 and len(data[1])>=6 and all(gap>=-1 for _,gap in data[1])
