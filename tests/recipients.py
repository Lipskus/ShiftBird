"""From the project directory run python tests/recipients.py 162.0 with Thunderbird unpacked under 162.0/thunderbird/ and the XPI in dist/."""
from pathlib import Path
from package_path import xpi, offline
import tempfile,sys,time,json,base64,socket,subprocess,os
from email.message import EmailMessage
from email.policy import SMTP
v=sys.argv[1]
headers='--headers' in sys.argv
if headers:import optional_headers
with tempfile.TemporaryDirectory(dir='.') as tmp:
 root=Path(tmp).resolve()
 box=root/'Mail/Local Folders';box.mkdir(parents=True)
 prefs={'marionette.port':2851,'ui.systemUsesDarkTheme':1,'mail.rights.version':999,'mail.shell.checkDefaultClient':False,'mail.provider.enabled':False,'mail.accountmanager.accounts':'account1','mail.accountmanager.localfoldersserver':'server1','mail.accountmanager.defaultaccount':'account1','mail.account.account1.server':'server1','mail.server.server1.hostname':'Local Folders','mail.server.server1.userName':'nobody','mail.server.server1.type':'none','mail.server.server1.directory':str(box),'mail.server.server1.directory-rel':'[ProfD]Mail/Local Folders','mail.threadpane.listview':1,'mail.pane_config.dynamic':0,'mailnews.start_page.enabled':False,'datareporting.policy.dataSubmissionPolicyBypassNotification':True,'mail.biff.show_alert':False,'mailnews.default_view_flags':1,'mail.account.account1.identities':'id1','mail.identity.id1.useremail':'biuro@example.test','mail.identity.id1.fullName':'Biuro','mail.identity.id1.valid':True}
 if headers:optional_headers.configure(prefs)
 offline(prefs)
 (root/'user.js').write_text(''.join('user_pref('+json.dumps(k)+','+json.dumps(val)+');\n' for k,val in prefs.items()))
 with (box/'Marina').open('wb') as f:
  for i,name in enumerate(['Alicja Borowska','Adam Nowak','Alicja Borowska','Marek Kowalski','Julia Mazur','Adam Lis','Jan Nowak','Julia Mazur'],1):
   m=EmailMessage(policy=SMTP);m['From']=name+' <'+name.split()[0].lower()+'@example.test>';m['To']='Biuro Mariny <biuro@example.test>'
   if i==6:m["Reply-To"]="Biuro <adam@example.test>"
   if i==4:m.replace_header("From","Biuro rezerwacji i obsługi technicznej portu jachtowego <kontakt.rezerwacje.serwis.techniczny@example.test>")
   if i in (3,4):
    m.replace_header('To','Biuro Mariny <biuro@example.test>, Marek Lis <marek@example.test>')
    m['Cc']=', '.join(f'Jan Testowy <jan{j}@example.test>' for j in range(5 if i==3 else 37))
    m['Reply-To']='Rezerwacje <rezerwacje@example.test>'
    if i==4:m['Bcc']='Anna Lis <anna@example.test>'
   m['Message-ID']=f'<{i}@example.test>';m['Subject']='Rezerwacja miejsca w marinie' if i<=3 else ['Aktualizacja harmonogramu prac na kolejny sezon · planowanie postojów i uzgodnienia z kapitanatem portu w sprawie rezerwacji miejsc','Regaty zimowe – lista zgłoszeń','Odbiór kluczy do hangaru','Zapytanie o postój sezonowy','Nowy plan miejsc'][i-4]
   if i in (2,3):m['References']='<1@example.test>';m['In-Reply-To']='<1@example.test>'
   m['Date']=f'Mon, 14 Dec 2026 {11+i if i<=3 else 15-i:02}:18:42 +0100';m['Received']=f'from smtp.example.test by mail.example.test; Mon, 14 Dec 2026 {11+i if i<=3 else 15-i:02}:18:47 +0100'
   if i==5:del m["Received"]
   m.set_content(['Czy w sobotę będzie wolne miejsce dla jachtu?','Proponuję miejsce B12 przy drugim pomoście.','Dzień dobry,\n\nproszę o rezerwację miejsca B12 od soboty do poniedziałku.\nCzy klucz do bramy możemy odebrać w biurze mariny?\n\nPozdrawiam serdecznie,\nAlicja Borowska'][i-1] if i<=3 else 'Dzień dobry, przesyłam szczegóły.',charset='utf-8')
   if i==3:m.add_attachment(b'Berth B12',maintype='text',subtype='plain',filename='Rezerwacja.txt')
   if headers:optional_headers.populate(i,m)
   f.write(b'From - Mon Dec 14 12:00:00 2026\r\n'+m.as_bytes()+b'\r\n')
 if "--corpus" in sys.argv:
  sys.path.insert(0,"qa")
  import corpus
  corpus.seed(box)
 p=subprocess.Popen([v+'/thunderbird/thunderbird','-headless','-no-remote','-profile',str(root),'--marionette','--remote-allow-system-access'],env=dict(os.environ,MOZ_REMOTE_ALLOW_SYSTEM_ACCESS='1',MOZ_HEADLESS_WIDTH='1920',MOZ_HEADLESS_HEIGHT='1080'),stdout=open(v+'.log','w'),stderr=subprocess.STDOUT)
 try:
  for _ in range(80):
   try:s=socket.create_connection(('127.0.0.1',2851),timeout=15);break
   except:time.sleep(.25)
  def recv():
   b=b''
   while (x:=s.recv(1))!=b':':
    if not x:raise EOFError
    b+=x
   n=int(b);b=b''
   while len(b)<n:b+=s.recv(n-len(b))
   return json.loads(b)
  seq=0
  def send(cmd,**a):
   global seq
   seq+=1;data=json.dumps([0,seq,cmd,a]).encode();s.sendall(str(len(data)).encode()+b':'+data);r=recv()
   if r[2]:raise Exception(str(r[2])[:330])
   return r[3]
  print(recv());time.sleep(3)
  send('WebDriver:NewSession',capabilities={'alwaysMatch':{}})
  send('Marionette:SetContext',value='chrome')
  def js(code):
   return send('WebDriver:ExecuteScript',script='const w=Services.wm.getMostRecentWindow("mail:3pane"),d=w.document,t=d.getElementById("tabmail"),a=t.currentAbout3Pane;'+code,args=[],newSandbox=True,sandbox='system')['value']
  def m(code):return js('const b=a.messageBrowser.contentWindow,m=b.document,h=m.querySelector("#messageHeader"),q=k=>m.querySelector(k);'+code)
  def shot(name):
   time.sleep(.5);Path(v+name+'.png').write_bytes(base64.b64decode(send('WebDriver:TakeScreenshot',full=False)['value']))
  print(send('Addon:Install',path=os.path.abspath(xpi),temporary=True));time.sleep(2)
  print(js('w.resizeTo(1780,960);t.switchToTab(t.tabInfo[0]);return t.tabInfo.map(x=>x.title)'));time.sleep(.6)
  js('a.displayFolder("mailbox://nobody@Local%20Folders/Marina")');time.sleep(.8)
  if "--corpus" in sys.argv:
   corpus.inspect(js,m,shot)
   sys.exit(0)
  js('a.sortController.sortThreaded()');time.sleep(.5)
  js('a.paneLayout.messagePaneSplitter.height=440;if(!a.gDBView.isContainerOpen(0))a.gDBView.toggleOpenState(0);a.threadTree.selectedIndex=2');time.sleep(.9)
  if headers:
   optional_headers.run(js,m,shot)
   sys.exit(0)
  for vt in (1,0,1):
   js('Services.prefs.setIntPref("mail.threadpane.listview",'+str(vt)+')');time.sleep(.8)
   details=js('return [...a.document.querySelectorAll("#threadTree tr[cb-branch]")].map(r=>[r.index,r.querySelector("[cb-preview]")?.getAttribute("cb-preview"),r.getBoundingClientRect().height,r.getAttribute("aria-selected")])')
   print(details)
   shot('list7'+str(vt))
   assert len(details)==3 and 'Proponuję' in details[1][1] and details[1][2]==details[0][2]
   assert js('return a.threadTree.selectedIndex===2')
  def toggle(k):
   return m('q("[data-group='+k+']").click();return ["to","cc","bcc","reply-to"].filter(k=>q("#expanded"+k+"Row").clientHeight)')
  assert m('return !q("[data-group=reply-to]")')
  assert js('return t.tabInfo.length>1&&d.querySelector("#cbBar>.cbTabs").hidden')
  def checkdate(side=False):
   if side:
    assert m('''const rect=s=>q(s).getBoundingClientRect(),r=rect(".cbTimeline"),f=rect("#expandedfromRow"),bar=rect("#header-view-toolbar");
     const inline=b.innerWidth>=600;
     return h.hasAttribute("cb-side")&&(inline?Math.abs(f.top+f.bottom-r.top-r.bottom)<2&&r.left>=f.right&&r.bottom<=bar.top:r.top>=bar.bottom-1)''')
    return
   assert m('return q(".cbDay").getBoundingClientRect().top>=q("#header-view-toolbar").getBoundingClientRect().bottom-1 && q(".cbDay").textContent.includes("14.12.2026")')
  checkdate()
  pos=lambda:m('return q(".cbDay").getBoundingClientRect().top')
  before=pos()
  shot('rwide')
  assert toggle('cc')==['cc'];shot('rcc')
  print(toggle('to'));shot('rboth');print('position',before,pos());assert abs(before-pos())<2
  js('Services.prefs.setIntPref("mail.pane_config.dynamic",2)');time.sleep(.8)
  toggle("to");toggle("cc")
  for width in [850,800,799,690,640,550,500,350,930]:
   js(f'a.paneLayout.messagePaneSplitter.width={width}');time.sleep(.4)
   checkdate(True)
   result=m('const bar=q("#header-view-toolbar");return [b.innerWidth,h.getAttribute("cb-buttons"),bar.clientWidth,bar.scrollWidth,[...bar.querySelectorAll(".toolbarbutton-text")].filter(e=>e.clientWidth&&e.scrollWidth>e.clientWidth+1).length,bar.getBoundingClientRect().right]')
   print(result)
   if result[2]<=680:
    assert result[1] in ('tiny','icons')
    assert m('return ![...q("#header-view-toolbar").querySelectorAll(".toolbarbutton-text,.cbHeaderAction>span,.cbViewWrap>.cbBtn>span")].some(el=>el.getBoundingClientRect().width)')
   if width==930:assert result[1]=="full"
   edges=m('''const rect=s=>q(s).getBoundingClientRect(),bar=rect("#header-view-toolbar"),row=rect(".cbTimeline");
    return [getComputedStyle(q("#header-view-toolbox")).borderTopWidth,rect(".cbDay").right-row.right,rect(".cbViewWrap").right-rect(".cbDay").right,row.top-bar.bottom,bar.left+bar.right-b.innerWidth]''')
   print("alignment",width,edges)
   assert edges[0]=="0px" and max(map(abs,[edges[1],edges[2],edges[4]]))<=1 and (edges[3]<0 if width>=600 else 0<=edges[3]<=8)
   shot("side"+str(width))
   assert m('return q(".cbTimeline").scrollWidth<=q(".cbTimeline").clientWidth+1&&q(".cbSent")&&!q(".cbSent").clientWidth&&!!q(".cbDay").clientWidth&&!!q(".cbReceived")')
   assert result[2]>=result[3]-1 and not result[4] and result[5]<=result[0]+1
  js('a.paneLayout.messagePaneSplitter.width=780;a.threadTree.selectedIndex=4');time.sleep(.6)
  assert m('return q(".cbAddressBrief").children.length===1 && !q(".cbAddressBrief").textContent.includes("Adresy")')
  js('a.paneLayout.messagePaneSplitter.width=640');time.sleep(.45)
  assert m('return h.getAttribute("cb-buttons")==="icons"')
  checkdate(True);shot('single640')
  for width in (599,600):
   js(f'a.paneLayout.messagePaneSplitter.width={width}');time.sleep(.4)
   checkdate(True);shot('single'+str(width))
  assert m('return q(".cbTimeline").scrollWidth<=q(".cbTimeline").clientWidth+1&&q(".cbSent")&&!q(".cbSent").clientWidth&&!!q(".cbDay").clientWidth&&q(".cbReceived strong").textContent==="—"')
  js('a.paneLayout.messagePaneSplitter.width=780');time.sleep(.45)
  checkdate(True);shot('rone');assert m('return !!q(".cbSingle")&&!q("[data-group=to]")')
  # Custom single-recipient labels must offer the same copy choices without
  # opening a group or the original reader.
  assert m('''const target=q(".cbSingle .cbFirst");target.dispatchEvent(new b.MouseEvent("contextmenu",{bubbles:true,cancelable:true,button:2,clientX:20,clientY:20}));
   const menu=q(".cbAddressMenu:popover-open");return menu?.querySelectorAll('[role="menuitem"]').length===2&&menu.textContent.includes("biuro@example.test")''')
  m('q(".cbAddressMenu button").dispatchEvent(new b.KeyboardEvent("keydown",{key:"Escape",bubbles:true,cancelable:true}))')
  assert m('return !q(".cbAddressMenu")')

  js('a.threadTree.selectedIndex=5');time.sleep(.6)
  assert m('return !!q(".cbSingle")')
  m('q(".cbViewWrap>.cbBtn").click();q("[data-action=messageInfo]").click()')
  for attempt in range(25):
   if m('return q(".cbInfo").textContent.includes("Odpowiedz do")'):break
   time.sleep(.08)
  else:raise AssertionError("Missing Reply-To in message details")
  shot("equalreply")
  m('q(".cbInfo").hidePopover()')
  js('a.threadTree.selectedIndex=3');time.sleep(.6)
  assert m('return h.getAttribute("cb-groups")==="" && q("[data-group=bcc]").textContent.includes("1")')
  js('a.paneLayout.messagePaneSplitter.width=850');time.sleep(.45);checkdate(True);shot('longSender')
  shot('rmulti')
  assert toggle('bcc')==['bcc'];shot('rbcc')
  print(toggle('cc'));assert toggle('to')==['to','cc','bcc','reply-to'];shot('rall')
  m('q(".cbViewWrap>.cbBtn").click();q("[data-action=messageInfo]").click()');shot('rinfo')
  print(m('return q(".cbInfo").textContent.slice(0,100)'))
  m('q(".cbInfo").hidePopover()')
  js('a.paneLayout.messagePaneSplitter.width=480');time.sleep(.4)
  m('q(".cbHeaderDetails").click()');shot('rcompact')
  print(toggle('to'));print(toggle('cc'));assert not toggle('bcc')
  js('Services.prefs.setIntPref("mail.pane_config.dynamic",0)');time.sleep(.8)
  js('a.paneLayout.messagePaneSplitter.height=610;a.threadTree.selectedIndex=-1;if(a.gDBView.isContainerOpen(0))a.gDBView.toggleOpenState(0);a.threadTree.selectedIndex=0');time.sleep(1);shot('closedrthread')
  print(js('const z=a.multiMessageBrowser.contentDocument;return [z.documentElement.getAttribute("cb-thread"),z.querySelectorAll(".cbLetter").length,z.querySelector(".cbOpen .cbLetterText")?.textContent.slice(0,60)]'))
  js('a.multiMessageBrowser.contentDocument.querySelector(".cbOpen .cbAddressFold").click()');shot('rthread')
  assert js('''const md=a.multiMessageBrowser.contentDocument,mw=md.defaultView,addr=md.querySelector(".cbOpen .cbAddress");
   addr.dispatchEvent(new mw.MouseEvent("contextmenu",{bubbles:true,cancelable:true,button:2,clientX:20,clientY:20}));
   const menu=md.querySelector(".cbAddressMenu:popover-open");return menu?.querySelectorAll('[role="menuitem"]').length===2&&menu.textContent.includes("@example.test")''')
  js('const md=a.multiMessageBrowser.contentDocument;md.querySelector(".cbAddressMenu button").click()')
  assert js('return !a.multiMessageBrowser.contentDocument.querySelector(".cbAddressMenu")')

  assert js('const root=a.multiMessageBrowser.contentDocument.querySelector(".cbOpen");return root.querySelector(".cbFirst").textContent.includes("biuro@example.test")&&!root.querySelector(".cbAddressList").textContent.includes("biuro@example.test")')
  js('const z=a.multiMessageBrowser.contentDocument.querySelector(".cbOpen");z.querySelector("[data-group=cc]").click();z.querySelector(".cbViewWrap>.cbBtn").click();z.querySelector("[data-action=messageInfo]").click()');shot('rthreadinfo')

  js('a.multiMessageBrowser.contentDocument.querySelector(".cbInfo:popover-open").hidePopover();Services.prefs.setIntPref("mail.pane_config.dynamic",2)');time.sleep(.8)
  for width in [850,730,640,480,350]:
   js(f'a.paneLayout.messagePaneSplitter.width={width}');time.sleep(.5)
   def conv(script):return js('const z=a.multiMessageBrowser.contentDocument.querySelector(".cbOpen"),bar=z.querySelector(".cbLetterTools"),menu=bar.querySelector(".cbViewMenu");'+script)
   print(width,conv('return [bar.clientWidth,bar.scrollWidth,bar.dataset.fit,z.querySelector(".cbAddressList").textContent.slice(-50)]'))
   assert conv('return z.querySelector(".cbTimes").getBoundingClientRect().top>=bar.getBoundingClientRect().bottom-1')
   assert conv('return bar.clientWidth>680||![...bar.querySelectorAll(":scope>.cbBtn>span,:scope>.cbViewWrap>.cbBtn>span")].some(el=>el.getBoundingClientRect().width)')
   shot('bar'+str(width))
   assert conv('return z.querySelector(".cbTimes .cbDay").clientWidth>0&&!z.querySelector(".cbDateInfo").clientWidth')
   assert conv('return bar.clientWidth>0&&bar.scrollWidth<=bar.clientWidth+1&&!bar.querySelector(":scope>[data-action=tabs]")&&!!menu.querySelector("[data-action=tabs]")&&!z.querySelector("[data-group=reply-to]")')
   if width==730:
    conv('z.querySelector("[data-group=cc]").click();z.querySelector("[data-group=to]").click()');shot('barclosed')
    assert conv('return z.querySelector(".cbAddressList").hidden')
    conv('bar.querySelector(".cbViewWrap>.cbBtn").click()');shot('barmenu')
    conv('menu.querySelector("[data-action=headerDetails]").click()');time.sleep(.3)
    assert conv('return z.hasAttribute("cb-brief")')
    conv('menu.querySelector("[data-action=headerDetails]").click()')
  conv('menu.querySelector("[data-action=tabs]").click()');time.sleep(.8)
  assert js('return !!Services.wm.getMostRecentWindow("mail:messageWindow")')
 finally:
  try:send('Marionette:Quit',flags=['eForceQuit']);p.wait(timeout=4)
  except:p.terminate();p.wait()
