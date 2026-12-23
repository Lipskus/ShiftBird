"""Layout checks in two themes. The contacts table scrolls horizontally by design."""
from pathlib import Path
import os
import json
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1] / 'src'
locales = 'pl en de fr es it pt ru uk sv da nb'.split()
reference = os.getenv("SB_REFERENCE_ROOT")
if reference:
    root = Path(reference)
    locales = ["en","pl"]
checked = 0
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM'))
    for theme in ('light','dark'):
      for code in locales:
        page = browser.new_page(viewport={'width': 1280, 'height': 820})
        page.emulate_media(color_scheme=theme)
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.set_default_timeout(3000)
        page.add_init_script('window.code="'+code+'";'+"""
        window.data={options:{lang:'auto'},library:{items:[{id:"s",title:code==="en"?"Booking confirmation":"Nowy kontakt",body:code==="en"?"Thank you for your reservation. Your berth is confirmed.":"Kontakty",format:"text"}],categories:[]}};
        if(code==="en"){
          data.library.items=[
            {id:"b",account:"office",title:"Berth confirmation",category:"Bookings",pinned:true,subject:"Your berth at North Pier",format:"html",body:"Your berth is confirmed.",html:"<p>Hello,</p><p>We have reserved <strong>berth B12</strong> for your visit.</p><ul><li>Arrival from 2 pm</li><li>Departure by 11 am</li></ul><p>Please collect your gate key at the marina office.</p><p>Best wishes,<br>North Pier Marina</p>"},
            {id:"k",account:"",title:"Gate key collection",category:"Arrivals",format:"text",body:"Please collect your key from reception."},
            {id:"w",account:"",title:"Winter storage enquiry",category:"Bookings",format:"text",body:"Thank you for your enquiry."}
          ];
        }
        window.browser={
          i18n:{getUILanguage:()=>code==='nb'?'no-NO':code+'-XX'},
          storage:{local:{get:async()=>structuredClone(data),set:async v=>{for(const [k,x] of Object.entries(v))data[k]=x?.sbSealed?JSON.parse(x.sealed)[1]:x}},onChanged:{addListener(){}}},
          accounts:{list:async()=>code==='en'?[{id:'office',name:'office@example.test',identities:[{id:'demo'}],folders:['Inbox','Sent','Bookings','Suppliers','Archive'].map(name=>({id:name,name}))}]:[]}, addressBooks:{list:async()=>[{id:'test',name:code==='en'?'Marina office':'Kontakty',contacts:[{id:'one',parentId:'test',properties:{DisplayName:'Alicja Borowska',PrimaryEmail:'alicja.borowska@example.test',Company:'Marina'}}],mailingLists:[]}]},
          runtime:{connect:()=>({onMessage:{addListener(){}}}),onMessage:{addListener(){}},sendMessage:async()=>''},
          classicBird:{protect:async(open,v)=>v,layout:async k=>k==='saveColumns'?'ok':k==='columns'?JSON.stringify({name:'Inbox',uri:'demo',cols:['subjectCol','senderCol','dateCol','classicbirdnote'].map((id,i)=>({id,label:['Subject','From','Date','Note'][i],resize:true,visible:true}))}):'bottom'}
        };""")
        for view in ['options','search','templates','contacts','welcome','ai/settings']:
            if view=='ai/settings':page.goto('about:blank')
            page.goto((root/"options.html").as_uri()+"#ai" if view=="ai/settings" else (root/((view if view!='welcome' else 'options')+'.html')).as_uri()+('#welcome' if view=='welcome' else ''))
            page.wait_for_timeout(50)
            if reference and view in ("options","welcome","ai/settings"):
                # Check real labels, then render both revisions with the candidate version.
                label=page.locator("nav > small")
                assert label.inner_text()==json.loads((root/"manifest.json").read_text())["version"]
                label.evaluate("(node,v)=>node.textContent=v",json.loads(Path("src/manifest.json").read_text())["version"])
            for i in range({'options':9,'welcome':3,'contacts':2,'ai/settings':3}.get(view,1)):
                if view=='ai/settings':
                    page.locator('#aiTabs button').nth(i).click()
                    if i==2:page.click('#aiAdd')
                if view=='options':page.locator('#nav'+str(i)).evaluate('(e)=>e.click()')
                if view=='welcome' and i:page.locator('#save').evaluate('(e)=>e.click()')
                if view=='contacts' and i:page.click('[data-act=import]')
                for width,height in ([(1280,720),(680,570),(380,520)] if view=='ai/settings' else [(1280,720),(900,620),(680,570)]):
                    checked += 1
                    page.set_viewport_size(dict(width=width,height=height))
                    if view in ('options','welcome'):
                        info=page.evaluate("""()=>[...document.querySelectorAll('footer.actions button')].filter(e=>e.clientWidth).map(e=>[e.id,parseFloat(getComputedStyle(e).paddingInlineStart),parseFloat(getComputedStyle(e).paddingInlineEnd),e.scrollHeight-e.clientHeight,e.scrollWidth-e.clientWidth])""")
                        assert info and all(min(row[1:3])>=12 and max(row[3:])<=1 for row in info),(code,theme,view,i,width,info)
                        assert page.evaluate('document.querySelector(".brand img").naturalWidth>0 && getComputedStyle(document.querySelector(".brand")).color===getComputedStyle(document.querySelector("nav")).color')
                    assert 'ShiftBird' in page.title(),page.title()
                    over=page.evaluate("""()=>[...document.querySelectorAll('body,*')].filter(e=>e.id!=='grid'&&e.clientWidth>0&&e.scrollWidth>e.clientWidth+6&&!['INPUT','SELECT','TEXTAREA'].includes(e.tagName)&&getComputedStyle(e).overflowX!='hidden').map(e=>[e.id||e.className||e.tagName,e.scrollWidth-e.clientWidth]).slice(0,5)""")
                    assert not over,(theme,code,view,i,width,over)
                    if code in ('pl','en') and width==1280 and os.getenv('SHOTS'):page.screenshot(animations='disabled',caret='hide',path=f"{os.environ['SHOTS']}/{code}-{theme}{view.replace(chr(47),chr(45))}{i}.png")
        assert not errors,errors
        print(theme,code,"OK");page.close()

assert checked == (228 if reference else 1368), checked
print(checked, "layout combinations checked")
