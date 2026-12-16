"""Portable UI checks with synthetic messages. Requires Playwright + Chromium."""
import os,shutil
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
with sync_playwright() as pw:
 br=pw.chromium.launch(executable_path=os.environ.get("CHROMIUM"))
 page=br.new_page(viewport={"width":1250,"height":830})
 page.set_default_timeout(3200)
 errors=[]
 page.on('pageerror',lambda e: errors.append(str(e)))
 page.add_init_script("""window.data={};window.calls=[];window.browser={
 i18n:{getUILanguage:()=>"pl"},storage:{local:{get:async k=>data,set:async v=>Object.assign(data,v)},onChanged:{addListener(){}}},
 runtime:{connect:()=>({onMessage:{addListener(fn){window.layoutChanged=fn;}}}),onMessage:{addListener(){}},sendMessage:async()=>""},
 accounts:{list:async()=>[{name:"Demo",folders:[{id:"in",name:"Inbox",subFolders:[{name:"Sub",id:"sub"}]},{id:"bin",name:"Trash",type:"trash"}]}]},
 messages:{query:async q=>{calls.push(q);window.q=q;return "A"},
 continueList:async key=>({id:key==="A"?"B":null,messages:Array.from({length:65},(_,i)=>i+(key==="A"?1:66)).filter(i=>(!q.author||i%2===0)&&(!q.subject||i<=10)).map(i=>({id:i,author:i%2===0?"T":"B",subject:"Test "+i,date:new Date(2026,1,i),folder:{name:"Demo",path:"/Demo",id:"in"}}))}),
 listInlineTextParts:async()=>[{contentType:"text/plain",content:"<img src=x onerror=alert()>"}]},
 classicBird:{layout:async v=>{if(v==="view")return "table";if(v==="density")return "compact";if(v!=="current")window.layout=v;return window.layout||"bottom";},open:async (ids,index)=>{window.opened=ids[index]},show:async id=>{window.shown=id}}
 };""")
 def click(i): page.locator('#'+i).click()
 def count(n): page.wait_for_function('document.getElementById("count").textContent==="Wyniki ('+str(n)+')"')
 page.goto((root/'src/search.html').as_uri())
 click('go');count(130)
 assert page.evaluate('calls[0].folderId.join()')=='in,sub'
 assert page.locator('#results tr').count()==100
 click('next');assert page.locator('#results tr').count()==30
 click('open');assert page.evaluate('opened')==30
 click('show');assert page.evaluate('shown')==30
 assert page.locator('#body img').count()==0 and '<img' in page.inner_text('#body')
 click('clear');page.fill('.rule input','Test');click('add')
 page.locator('.rule input').last.fill('T');click('go');count(5)
 click('or');click('go');count(70)
 click('flagged');click('attachment');click('unread');click('go')
 assert page.evaluate('calls.at(-1).flagged && calls.at(-1).unread && calls.at(-1).attachment')
 click('save');page.fill('#title','Test');click('store');click('clear');page.select_option('#saved','0')
 assert page.locator('.rule').count()==2
 click('none');click('go');assert 'Wybierz' in page.inner_text('#status')
 page.evaluate("""() => {
   const api=browser.messages;
   const hit=(id,author,recipients=[])=>({id,subject:'Mail',author,recipients,date:new Date(2026,1,id),folder:{name:'Demo',id:'in'}});
   api.query=async q=>q.fullText?'native':'headers';
   api.continueList=async key=>({id:null,messages:key==='native'?[hit(1,'alipski@one.test')]:[
    hit(1,'alipski@one.test'),hit(2,'Adam <ALIPSKI@two.test>'),hit(3,'Dan',['alipski@third.test']),hit(4,'unrelated@one.test')
   ]});
 }""")
 for field,n in [('author',2),('recipients',1),('fullText',3)]:
  click('clear');page.select_option('.rule select',field);page.fill('.rule input','alipski');click('go');count(n)
 print('OK: address substrings, recipient domains, mixed case, duplicate suppression.')
 # Delayed pages, cancellation and repeated IDs. An old operation must not touch the new one.
 page.evaluate("""() => {
   const api=browser.messages;
   const hit=id=>({id,subject:'Test '+id,author:'Demo',date:new Date(2026,1,id),folder:{name:'Demo',id:'in'}});
   api.query=async q=>q.subject;
   api.abortList=async key=>{window.aborted=key};
   api.continueList=async key=>{
     if(key==='old')return {id:'wait',messages:[hit(1),hit(1),hit(2)]};
     if(key==='wait')return new Promise(resolve=>{window.late=()=>resolve({id:null,messages:[hit(9)]})});
     return {id:null,messages:[hit(5)]};
   };
 }""")
 click('clear');page.fill('.rule input','old');click('go');count(2)
 assert page.locator('#stop').is_visible()
 page.locator('#results tr').first.click()
 click('stop')
 assert page.evaluate('aborted')=='wait'
 page.fill('.rule input','new');click('go');count(1)
 page.evaluate("late()");page.wait_for_timeout(125)
 assert page.inner_text('#count')=='Wyniki (1)' and 'Test 5' in page.inner_text('#subject')
 assert 'zakończone' in page.inner_text('#status')
 print('OK: partial results, duplicate IDs, cancellation, delayed page after new search.')
 page.goto((root/'src/options.html').as_uri())
 page.wait_for_selector('#nav1')
 # Toolbar and reading preview must agree for standard and custom selections.
 page.click('#nav4')
 def keys(selector):
  return page.locator(selector+' [data-preview-action]').evaluate_all('(nodes)=>nodes.map(n=>n.dataset.previewAction)')
 for mode in ('smart','classic','extended'):
  page.select_option('#actionLayout',mode)
  top,head=keys('.pvbar'),keys('.tools2')
  assert ('reply' in top)==(mode!='smart')
  assert ('reply' in head)==(mode!='classic')
  assert ('print' in head)==(mode=='classic')
  assert ('archive' in head)==(mode=='extended')
  assert {'note','dots','advanced'}<=set(head)
  page.uncheck('[data-id=archive] input')
  assert 'archive' not in keys('.pvbar') and 'archive' in keys('.tools2')
  page.check('[data-id=archive] input')
 page.select_option('#actionLayout','smart')
 page.uncheck('#showTools')
 assert not keys('.pvbar') and {'reply','spam','archive','delete'}<=set(keys('.tools2'))
 page.check('#showTools')
 page.click('#nav0')
 page.evaluate("window.browser.windows={openDefaultBrowser:async url=>window.coffeeURL=url}")
 assert page.evaluate('!window.coffeeURL')
 assert page.inner_text('#coffee')=='Postaw mi kawę'
 page.click('#coffee')
 assert page.evaluate("window.coffeeURL")=="https://buycoffee.to/lipskus"
 page.select_option('#lang','en')
 assert page.inner_text('#coffee')=='Buy me a coffee'
 page.evaluate("()=>{window.browser.windows.openDefaultBrowser=async()=>{throw Error('offline')}}")
 page.focus('#coffee');page.keyboard.press("Enter")
 assert 'https://buycoffee.to/lipskus' in page.inner_text('#coffeeFallback')
 page.select_option('#lang','pl')
 print('OK: BuyCoffee PL/EN, URL, fallback.')
 click('nav1');page.click('input[value="right"]')
 assert page.evaluate('window.layout') is None
 click('save')
 assert page.evaluate('window.layout')=='right'
 page.evaluate('layoutChanged({mode:"bottom"})')
 assert page.locator('input[value="bottom"]').is_checked()
 page.click('input[value="window"]')
 assert page.locator('#doubleClick').is_disabled()
 page.click('input[value="bottom"]')
 assert not page.locator('#doubleClick').is_disabled()
 click('nav3');assert not page.is_checked('#compactHeader')
 click('nav0');assert not page.is_checked('#hideSpaces')
 click('nav3');click('compactHeader');click('nav0');click('hideSpaces');click('nav1')
 click('rememberSizes');click('rememberLayout');click('doubleClick')
 click('nav0');page.click('input[value=dark]');page.evaluate("data.options={snippets:[{title:'Test',body:'Hi',pinned:true}]}")
 click('save');assert page.evaluate('data.options.snippets[0].body')=='Hi';assert page.evaluate('data.options.snippets[0].pinned')
 assert page.evaluate('data.options.theme')=='dark'
 assert page.evaluate('data.options.compactHeader && data.options.hideSpaces')
 assert page.evaluate('!data.options.rememberSizes && !data.options.rememberLayout && !data.options.doubleClick')
 assert not errors,errors
 click('nav2');page.click('[data-list=false]');assert page.locator('[data-list=false]').get_attribute('aria-pressed')=='true';click('cancel')
 assert page.locator('[data-list=true]').get_attribute('aria-pressed')=='true'
 page.fill('#lookup','strefa czasowa');assert page.is_visible('#timeZone') and not page.locator('#timeSeconds').count()
 page.fill('#lookup','');click('nav4')
 assert page.input_value('#actionLayout')=='smart'
 page.select_option('#actionLayout','classic');click('save');assert page.evaluate('data.options.actionLayout')=='classic'
 click('nav4');page.select_option('#actionLayout','smart')
 page.locator('#buttons button').first.press('ArrowDown')
 click('save');assert page.evaluate('data.options.buttons[0]')=='new'
 before=page.evaluate('JSON.stringify(data)')
 click('wizard');page.click('input[value=cards]');click('save')
 assert page.is_checked('input[value=right]')
 click('save');click('cancel');click('reset')
 assert page.evaluate('JSON.stringify(data)')==before
 assert not errors,errors
 print('OK: pagination, folders, preview, navigation, AND/OR, flags, saved criteria, validation, preferences, snippets.')

 br.close()
