js('a.paneLayout.messagePaneSplitter.height=440;if(!a.gDBView.isContainerOpen(0))a.gDBView.toggleOpenState(0);a.threadTree.selectedIndex=2')
time.sleep(1)
def pair(name,run):
 position=run("""const star=q('#starMessageButton'),r=star.getBoundingClientRect(),face=q('#expandedfromBox .recipient-avatar').getBoundingClientRect();
 return [Math.round(r.x-face.right),Math.round(r.y-face.bottom),star.contains(m.elementFromPoint(r.x+10,r.y+10)),star.getAttribute('aria-pressed')]""")
 print(name,position)
 assert position[:3]==[-15,-16,True]
 info=run('const el=q(".cbDay"); const r=el.getBoundingClientRect();if(!el.contains(m.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))throw Error("covered");el.click(); return [el.textContent,el.localName,!!q(".cbDateInfo"),el.scrollWidth<=el.clientWidth+1]')
 print(name,info)
 import re
 assert re.fullmatch(r'\d{2}:\d{2}' if name.endswith('in') else r'\d{2}\.\d{2}\.\d{4} \d{2}:\d{2}',info[0])
 assert info[1:]==["button",True,True]
 time.sleep(.2)
 detail=run("""const p=q(".cbDateInfo"),r=p.getBoundingClientRect();return [p.matches(":popover-open"),p.innerText,r.width>0&&r.left>=0&&r.right<=m.defaultView.innerWidth&&r.bottom<=m.defaultView.innerHeight,p.querySelector(".cbElapsed strong").textContent]""")
 print(name,detail)
 assert detail[0] and detail[2] 
 if name.endswith("out"):assert detail[3]=="—"
 elif name.endswith("in"):assert detail[3]!="—"
 else:assert detail[3].startswith("5")
 shot("date"+name+v)
 assert run('const p=q(".cbDateInfo");return m.activeElement===p&&!p.querySelector("button,code")&&p.children.length===4&&p.lastElementChild.matches(".cbElapsed")')
 if name.endswith("in"):
  run('q(".cbDateInfo").dispatchEvent(new m.defaultView.KeyboardEvent("keydown",{key:"Escape",bubbles:true,cancelable:true}))')
  assert run('return m.activeElement===q(".cbDay")')
 else:run('q(".cbDay").click()')
 assert run('return !q(".cbDateInfo").matches(":popover-open")')
 shot(name+v)
 def flag():
  return run('return m.defaultView.gMessage.isFlagged')
 original=flag()
 run('q("#starMessageButton").click()');time.sleep(.32)
 assert flag()!=original
 if name=="bottomin":shot("empty"+v)
 run('q("#starMessageButton").click()');time.sleep(.32)
 assert flag()==original
 assert run("""h.setAttribute("cb-noavatar","");const r=q("#starMessageButton").getBoundingClientRect(),box=q("#expandedsubjectBox").getBoundingClientRect();
 const ok=r.width>0&&r.right<=box.left&&r.left>=0;h.removeAttribute("cb-noavatar");return ok""")
 if name=="sideout":
  js('a.paneLayout.messagePaneSplitter.width=480');time.sleep(.5)
  assert run('const r=q("#starMessageButton").getBoundingClientRect();return r.width>0&&r.right<=q("#expandedsubjectBox").getBoundingClientRect().left')
  shot("narrow"+v)
  js('a.paneLayout.messagePaneSplitter.width=780');time.sleep(.4)
for layout in ['bottom','side','window']:
 if layout=='side':
  js('Services.prefs.setIntPref("mail.pane_config.dynamic",2)');time.sleep(.8)
  js('a.paneLayout.messagePaneSplitter.width=780');time.sleep(.6)
 for i,kind in [(2,'in'),(6,'out'),(3,'delay')]:
  js('a.threadTree.selectedIndex='+str(i));time.sleep(.7)
  if layout!='window':
   pair(layout+kind,m)
   continue
  main=send("WebDriver:GetWindowHandle")["value"]
  js('const {MailUtils}=ChromeUtils.importESModule("resource:///modules/MailUtils.sys.mjs");MailUtils.openMessageInNewWindow(a.gDBView.getMsgHdrAt('+str(i)+'),a.gViewWrapper)')
  time.sleep(2)
  def reader(code):return js('const R=Services.wm.getMostRecentWindow("mail:messageWindow"),D=R.document,m=D.getElementById("messageBrowser").contentDocument,q=k=>m.querySelector(k),h=q("#messageHeader");'+code)
  for handle in send("WebDriver:GetWindowHandles"):
   send("WebDriver:SwitchToWindow",handle=handle)
   if js('return window.document.documentElement.getAttribute("windowtype")')=='mail:messageWindow':
    reader('R.resizeTo(1440,660)');time.sleep(.6)
    pair(layout+kind,reader)
    for width in [1099,1119,1120,900,640,480,1440]:
     reader(f'R.resizeTo({width},740)');time.sleep(.32)
     metrics=reader("""const day=q('.cbDay').getBoundingClientRect(),to=q('.cbAddressFold').getBoundingClientRect();
      return [m.defaultView.innerWidth,Math.round(day.top-to.top),Math.round(day.left-to.right),Math.round(h.getBoundingClientRect().right-day.right),h.scrollWidth-h.clientWidth]""")
     print(kind,metrics)
     if width==1099:shot('resized-'+kind+v)
     if not os.environ.get('MEASURE_ONLY'):
      assert abs(metrics[1])<=6 and metrics[2]>=0 and 0<=metrics[3]<=22 and metrics[4]<=1,metrics
    break
  send("WebDriver:SwitchToWindow",handle=main)
  reader('R.close()');time.sleep(.6)

js('Services.prefs.setIntPref("mail.pane_config.dynamic",0)');time.sleep(.8)
js('a.paneLayout.messagePaneSplitter.height=610;a.threadTree.selectedIndex=-1;if(a.gDBView.isContainerOpen(0))a.gDBView.toggleOpenState(0);a.threadTree.selectedIndex=0');time.sleep(1.6)
def flags():
 return js('return [...a.multiMessageBrowser.contentDocument.querySelectorAll(".cbLetter .cbFlagFace [data-action=star]")].map(el=>el.getAttribute("aria-pressed"))')
original=flags()
print('Thread', original)
assert len(original)==3
shot('thread'+v)
for i in range(2):
 js('a.multiMessageBrowser.contentDocument.querySelector(".cbFlagFace [data-action=star]").click()')
 time.sleep(.4)
 assert flags()[1:]==original[1:] and (flags()[0]!=original[0])==(i==0)
for kind in [".cbOpen .cbTimes",":not(.cbOpen).cbLetter .cbWhen"]:
 result=js('const z=a.multiMessageBrowser.contentDocument,ctl=z.querySelector("'+kind+' .cbDay");if(!ctl)return null;ctl.click();const p=z.querySelector(".cbDateInfo:popover-open");return [p?.innerText,p?.offsetWidth,ctl.offsetWidth]')
 print(kind,result)
 assert result and result[1]>0 and result[2]>0
 js('a.multiMessageBrowser.contentDocument.querySelector(".cbDateInfo:popover-open").hidePopover()')
print("PASS",v)
