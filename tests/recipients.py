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
 if os.getenv("SB_HEADER_THEME")=="light":prefs["ui.systemUsesDarkTheme"]=0
 if headers:optional_headers.configure(prefs)
 offline(prefs)
 (root/'user.js').write_text(''.join('user_pref('+json.dumps(k)+','+json.dumps(val)+');\n' for k,val in prefs.items()))
 with (box/'Marina').open('wb') as f:
  for i,name in enumerate(['Alicja Borowska','Adam Nowak','Alicja Borowska','Marek Kowalski','Julia Mazur','Adam Lis','Jan Nowak','Julia Mazur'],1):
   m=EmailMessage(policy=SMTP);m['From']=name+' <'+name.split()[0].lower()+'@example.test>';m['To']='Biuro Mariny <biuro@example.test>'
   if i==7 and not headers and "--corpus" not in sys.argv:
    m["Reply-To"]="Recepcja <recepcja@example.test>"
   if i==6:
    m["Reply-To"]="Biuro <adam@example.test>"
    if not headers and "--corpus" not in sys.argv:m["Bcc"]="Anna Lis <anna@example.test>"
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
 p=subprocess.Popen([v+'/thunderbird/thunderbird',*([] if os.getenv('SB_DESKTOP_UI')=='1' else ['-headless']),'-no-remote','-profile',str(root),'--marionette','--remote-allow-system-access'],env=dict(os.environ,MOZ_REMOTE_ALLOW_SYSTEM_ACCESS='1',MOZ_HEADLESS_WIDTH='1920',MOZ_HEADLESS_HEIGHT='1080'),stdout=open(v+'.log','w'),stderr=subprocess.STDOUT)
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
  def clipboard():
   return js("""const tr=Cc["@mozilla.org/widget/transferable;1"].createInstance(Ci.nsITransferable);
    tr.init(null);tr.addDataFlavor("text/plain");
    Services.clipboard.getData(tr,Services.clipboard.kGlobalClipboard);
    const value={};tr.getTransferData("text/plain",value);
    return value.value.QueryInterface(Ci.nsISupportsString).data;""")
  def copy_menu(evaluate,selector,email,full,keyboard=False,match=None,left=False):
   # Always poison the clipboard first: a no-op cannot pass using stale content.
   for i,expected in enumerate((email,full)):
    js('Cc["@mozilla.org/widget/clipboardhelper;1"].getService(Ci.nsIClipboardHelper).copyString("ShiftBird QA sentinel")')
    target='Array.from(m.querySelectorAll('+json.dumps(selector)+')).find(x=>x.textContent.trim()==='+json.dumps(match)+')' if match is not None else 'q('+json.dumps(selector)+')'
    opened=evaluate('''const target='''+target+''';if(!target)return [];
     target.scrollIntoView({block:"nearest"});
     const r=target.getClientRects()[0];if(!r?.width||!r?.height)return [];
     const x=r.left+Math.min(r.width/2,20),y=r.top+r.height/2;
     const key='''+json.dumps(keyboard)+''';
     if(key){
      target.closest("button")?.focus();if(!target.closest("button"))target.focus();
      target.dispatchEvent(new b.KeyboardEvent("keydown",{key:"F10",shiftKey:true,bubbles:true,cancelable:true}));
     }else{
      const hit=m.elementFromPoint(x,y);
      if(!hit||!target.contains(hit))return ["hit-test",hit?.outerHTML?.slice(0,200)];
      const left='''+json.dumps(left)+''';
      hit.dispatchEvent(new b.MouseEvent(left?"click":"contextmenu",{bubbles:true,cancelable:true,button:left?0:2,detail:1,clientX:x,clientY:y}));
     }
     const menus=m.querySelectorAll(".cbAddressMenu:popover-open"),menu=menus[0];
     if(menus.length!==1)return [];
     const mr=menu.getBoundingClientRect();
     return [menu.getAttribute("aria-label"),menu.querySelectorAll('[role="menuitem"]').length,mr.left>=0&&mr.top>=0&&mr.right<=b.innerWidth+1&&mr.bottom<=b.innerHeight+1];''')
    assert opened==[email,2,True],(selector,opened)
    assert clipboard()=="ShiftBird QA sentinel","Opening the menu changed the clipboard"
    evaluate('const action=q(".cbAddressMenu:popover-open").querySelectorAll("button")['+str(i)+'];action.click()')
    assert clipboard()==expected,(selector,expected,clipboard())
    assert evaluate('return !q(".cbAddressMenu")')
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
  # Measure visible rows rather than inferring placement from the DOM order.
  misplaced=[]
  def note_style(evaluate,case,selector="#header-view-toolbar"):
   style=evaluate("""const note=q("""+json.dumps(selector+" [data-action=note]")+""");
    if(!note||!note.getBoundingClientRect().width)return null;
    const css=b.getComputedStyle(note);
    return [css.borderTopStyle,parseFloat(css.borderTopWidth),css.borderTopColor,css.backgroundColor];""")
   clear=("rgba(0, 0, 0, 0)","transparent")
   if not style or style[0]=="none" or not style[1] or any(c in clear for c in style[2:]):
    misplaced.append(("Note",case,style))
   print("NOTE",case,style,flush=True)
  def geometry(evaluate,case,below):
   note_style(evaluate,case)
   state=evaluate("""const rect=el=>el.getBoundingClientRect(),
    rows=["to","cc","bcc","reply-to"].map(key=>q("#expanded"+key+"Row"))
      .filter(el=>el&&rect(el).height).map(el=>[el.id,rect(el).top,rect(el).bottom]),
    bar=rect(q("#header-view-toolbar"));
    return [b.innerWidth,bar.top,bar.bottom,rows];""")
   width,top,bottom,rows=state
   assert bottom>top and rows, (case,state)
   ok=all(end<=top+1 for _,start,end in rows) if below else all(start>=bottom-1 for _,start,end in rows)
   print("HEADER",case,state,"OK" if ok else "SPLIT",flush=True)
   if not ok:misplaced.append((case,state))
  for view in (0,1):
   js(f'Services.prefs.setIntPref("mail.threadpane.listview",{view})')
   time.sleep(.6)
   js('a.threadTree.selectedIndex=6')
   time.sleep(.6)
   for position in (0,2):
    js(f'Services.prefs.setIntPref("mail.pane_config.dynamic",{position})')
    time.sleep(.7)
    for width in ([480,599,600,780,930] if position else [0]):
     if width:
      js(f'a.paneLayout.messagePaneSplitter.width={width}')
      time.sleep(.3)
     assert toggle("to")==["to","reply-to"]
     case=("cards" if view==0 else "table")+("-side" if position else "-bottom")+str(width)
     geometry(m,case,bool(position) or m('return b.innerWidth<1120'))
     if width in (0,780):shot(case)
     assert not toggle("to")
   js('Services.prefs.setIntPref("mail.pane_config.dynamic",0)')
   time.sleep(.6)
  js('a.threadTree.selectedIndex=2')
  time.sleep(.7)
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
  print(toggle('to'));geometry(m,'bottom-cc-reply',False);shot('rboth');print('position',before,pos());assert abs(before-pos())<2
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
  # Lock the real CSS state on both Thunderbird and ShiftBird targets.
  assert m("""const sender=q("#expandedfromBox .header-recipient"),recipient=q(".cbSingle");
   const hover=node=>{
    b.InspectorUtils.addPseudoClassLock(node,":hover");
    try{return b.getComputedStyle(node).backgroundColor}
    finally{b.InspectorUtils.removePseudoClassLock(node,":hover")}
   };
   const color=hover(sender);
   return color!=="rgba(0, 0, 0, 0)"&&color===hover(recipient)&&h.getAttribute("cb-style")==="modern";""")
  copy_menu(m,".cbSingle .cbFirst","biuro@example.test","Biuro Mariny <biuro@example.test>")
  copy_menu(m,".cbSingle .cbFirst","biuro@example.test","Biuro Mariny <biuro@example.test>",keyboard=True)
  copy_menu(m,".cbSingle .cbTo","biuro@example.test","Biuro Mariny <biuro@example.test>",left=True)
  js('Services.prefs.setIntPref("mail.pane_config.dynamic",0)');time.sleep(.6)
  copy_menu(m,".cbSingle .cbFirst","biuro@example.test","Biuro Mariny <biuro@example.test>")
  js('Services.prefs.setIntPref("mail.pane_config.dynamic",2)');time.sleep(.6)

  # Custom single-recipient labels must offer the same copy choices without
  # opening a group or the original reader.
  assert m('''const target=q(".cbSingle .cbFirst");target.dispatchEvent(new b.MouseEvent("contextmenu",{bubbles:true,cancelable:true,button:2,clientX:20,clientY:20}));
   const menu=q(".cbAddressMenu:popover-open");return menu?.querySelectorAll('[role="menuitem"]').length===2&&menu.textContent.includes("biuro@example.test")''')
  m('q(".cbAddressMenu button").dispatchEvent(new b.KeyboardEvent("keydown",{key:"Escape",bubbles:true,cancelable:true}))')
  assert m('return !q(".cbAddressMenu")')

  js('a.threadTree.selectedIndex=5');time.sleep(.6)
  assert m('return !!q(".cbSingle")')
  assert toggle("bcc")==["bcc"]
  copy_menu(m,".cbSingle .cbTo","biuro@example.test","Biuro Mariny <biuro@example.test>",left=True)
  copy_menu(m,".cbSingle .cbFirst","biuro@example.test","Biuro Mariny <biuro@example.test>")
  assert m('return q("[data-group=bcc]").getAttribute("aria-expanded")==="true"')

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
  assert toggle('bcc')==['bcc'];geometry(m,'side-bcc',True);shot('rbcc')
  print(toggle('cc'));assert toggle('to')==['to','cc','bcc','reply-to'];geometry(m,'side-all',True);shot('rall')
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
  def thread_eval(code):return js('const b=a.multiMessageBrowser.contentWindow,m=b.document,q=k=>m.querySelector(k);'+code)
  sender=thread_eval('return q(".cbOpen .cbIdentity strong").textContent')
  addresses={"Alicja Borowska":"alicja@example.test","Adam Nowak":"adam@example.test"}
  assert sender in addresses,sender
  email=addresses[sender]
  copy_menu(thread_eval,".cbOpen .cbIdentity strong",email,sender+" <"+email+">")
  copy_menu(thread_eval,".cbOpen .cbAddress",email,sender+" <"+email+">")
  copy_menu(thread_eval,".cbOpen .cbFirst","biuro@example.test","Biuro Mariny <biuro@example.test>")

  assert js('const root=a.multiMessageBrowser.contentDocument.querySelector(".cbOpen");return root.querySelector(".cbFirst").textContent.includes("biuro@example.test")&&!root.querySelector(".cbAddressList").textContent.includes("biuro@example.test")')
  thread_eval('q(".cbOpen [data-group=cc]").click()')
  def check_thread(case):
   note_style(thread_eval,case,".cbOpen .cbLetterTools")
   state=thread_eval("""const rect=s=>q(".cbOpen "+s).getBoundingClientRect(),
    list=rect(".cbAddressList"),bar=rect(".cbLetterTools"),sender=rect(".cbSender");
    return [sender.bottom,list.top,list.bottom,bar.top,bar.bottom];""")
   end,top,bottom,bar,buttons=state
   assert bottom>top and buttons>bar,state
   ok=top>=end-1 and (bottom<=bar+1 or buttons<=end+1 and buttons<=top+1)
   print("HEADER",case,state,"OK" if ok else "SPLIT",flush=True)
   if not ok:misplaced.append((case,state))
  check_thread("conversation-bottom")
  for i in (0,1):
   full=f"Jan Testowy <jan{i}@example.test>"
   copy_menu(thread_eval,".cbOpen .cbAddressList .cbMailAddress",f"jan{i}@example.test",full,match=full)
  js('const z=a.multiMessageBrowser.contentDocument.querySelector(".cbOpen");z.querySelector(".cbViewWrap>.cbBtn").click();z.querySelector("[data-action=messageInfo]").click()');shot('rthreadinfo')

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
   if width in (850,730):check_thread("conversation-side"+str(width))
   if width==730:
    conv('z.querySelector("[data-group=cc]").click();z.querySelector("[data-group=to]").click()');shot('barclosed')
    assert conv('return z.querySelector(".cbAddressList").hidden')
    conv('bar.querySelector(".cbViewWrap>.cbBtn").click()');shot('barmenu')
    conv('menu.querySelector("[data-action=headerDetails]").click()');time.sleep(.3)
    assert conv('return z.hasAttribute("cb-brief")')
    conv('menu.querySelector("[data-action=headerDetails]").click()')
  conv('menu.querySelector("[data-action=tabs]").click()');time.sleep(.8)
  assert js('return !!Services.wm.getMostRecentWindow("mail:messageWindow")')
  def reader_eval(code):return js('const reader=Services.wm.getMostRecentWindow("mail:messageWindow"),b=reader.document.getElementById("messageBrowser").contentWindow,m=b.document,q=k=>m.querySelector(k);'+code)
  for attempt in range(25):
   if reader_eval('return !!q(".cbAddressBrief .cbFirst")'):break
   time.sleep(.1)
  else:raise AssertionError("Reader recipient not available")
  copy_menu(reader_eval,".cbAddressBrief .cbFirst","biuro@example.test","Biuro Mariny <biuro@example.test>")
  assert reader_eval('return !q("#expandedfromRow .header-recipient.cbMailAddress")')
  reader_eval('q("[data-group=to]").click()')
  geometry(reader_eval,"standalone-reply",False)
  shot("standalone-reply")
  assert not misplaced,misplaced
  print("Address copy: bottom, side, standalone, and consecutive conversation addresses passed")

 finally:
  try:send('Marionette:Quit',flags=['eForceQuit']);p.wait(timeout=4)
  except:p.terminate();p.wait()
