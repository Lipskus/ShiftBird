"""Language resolution, page initialization, data preservation and import checks."""
from pathlib import Path
import os
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1] / 'src'
locales = 'pl en de fr es it pt ru uk sv da nb'.split()
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM'))
    for code in locales:
        page = browser.new_page(viewport={'width': 1280, 'height': 820})
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.set_default_timeout(3000)
        page.add_init_script('window.code="'+code+'";'+"""
        window.data={options:{lang:'auto'},library:{items:[{id:"s",title:"Nowy kontakt",body:"Kontakty",format:"text"}],categories:[]}};
        window.browser={
          i18n:{getUILanguage:()=>code==='nb'?'no-NO':code+'-XX'},
          storage:{local:{get:async()=>structuredClone(data),set:async v=>{for(const [k,x] of Object.entries(v))data[k]=x?.sbSealed?JSON.parse(x.sealed)[1]:x}},onChanged:{addListener(){}}},
          accounts:{list:async()=>[]}, addressBooks:{list:async()=>[{id:'test',name:'Kontakty',contacts:[],mailingLists:[]}]},
          runtime:{connect:()=>({onMessage:{addListener(){}}}),onMessage:{addListener(){}},sendMessage:async()=>''},
          classicBird:{protect:async(open,v)=>v,layout:async k=>k==='saveColumns'?'ok':k==='columns'?JSON.stringify({name:'Inbox',uri:'demo',cols:['subjectCol','senderCol','dateCol','classicbirdnote'].map((id,i)=>({id,label:['Subject','From','Date','Note'][i],resize:true,visible:true}))}):'bottom'}
        };""")
        for view in ['options','search','templates','contacts','ai/settings']:
            page.goto((root/"options.html").as_uri()+"#ai" if view=="ai/settings" else (root/(view+'.html')).as_uri())
            page.wait_for_function("document.documentElement.lang===code && typeof cbLanguages!=='undefined'")
            if view=='options':
                assert page.locator('#lang option').count()==13
                assert not page.is_checked('#tabSwitcher')
                page.click('#nav2')
                page.keyboard.press('Tab')
                assert page.evaluate('document.activeElement.id')=='nav6'
                page.keyboard.press('Enter')
                page.locator('.colRow button').nth(1).click()
                assert page.evaluate('document.activeElement.closest(".colRow")===document.querySelectorAll(".colRow")[1]')
                page.click('#nav0')
                page.check('#tabSwitcher')
                page.click('#nav8')
                assert page.is_checked('#smartThreads')
                page.uncheck('#smartThreads')
                page.click('#nav3')
                assert page.locator('#timeline input:checked').count()==0
                assert page.input_value('#headerButtons')=='auto'
                assert page.input_value('#headerStyle')=='modern'
                assert page.input_value('#recipientLimit')=='first'
                page.select_option('#headerStyle','dense')
                page.select_option('#recipientLimit','n6')
                assert '+3' in page.inner_text('.preview header')
                page.select_option('#recipientLimit','all')
                assert 'mail9@example.org' in page.inner_text('.preview header')
                page.select_option('#recipientLimit','n6')
                assert page.input_value('#datePlace')=='inline'
                assert page.locator('.preview header p .timeline').count()==1
                page.select_option('#datePlace','below')
                assert page.locator('.preview header p + .timeline').count()==1
                previous=page.locator('.preview .timeline').inner_text()
                page.select_option('#headerButtons','icons')
                assert page.locator('#timeSeconds').count()==0
                page.check('#timeZone')
                assert page.locator('.preview .timeline').inner_text()!=previous
                page.click('#save')
                page.wait_for_function("data.options.headerStyle==='dense' && data.options.recipientLimit==='n6' && data.options.smartThreads===false && data.options.tabSwitcher===true && data.options.datePlace==='below' && data.options.headerButtons==='icons' && data.options.timeSeconds===undefined && data.options.timeZone===true")
                page.click('#nav0')
                page.select_option('#lang','uk')
                assert page.evaluate('document.documentElement.lang')=='uk'
                page.select_option('#lang','auto')
                assert page.evaluate('document.documentElement.lang')==code
                assert page.evaluate("resolveLang({lang:'xx'})")== 'en'
                assert page.locator("#sbAssistant").count()==1
            if view=="ai/settings":
                page.wait_for_function('document.querySelector("#url").value.includes("11434")')
                assert not page.is_checked("#enabled")
                assert not page.is_checked("#reviewFirst")
                assert page.is_checked("#mask")
                page.locator("#aiTabs button").nth(2).click()
                assert page.is_disabled('#del') and page.is_disabled('#export') and page.locator('#vars button').first.is_disabled()
                page.click("#aiAdd")
                assert page.is_enabled('#del') and page.is_enabled('#export')
                page.fill("#name","Demo")
                page.locator("#vars button").nth(2).click()
                assert page.input_value("#text")=="{{message}}"
                assert page.evaluate('document.body.scrollWidth <= innerWidth')
            if view=='search':
                page.click('#add')
                page.locator('.rule button').first.click()
                assert page.evaluate('document.activeElement===document.querySelector(".rule input")')
                assert page.get_attribute('#prev','aria-label')
            if view=='templates':
                assert page.locator('#tools button[aria-label]').count()==12
                assert page.evaluate("""[...document.querySelectorAll('#tools button, .meta select, #source, #rich')].every(b=>b.ariaLabel && b.ariaLabel!=='undefined')""")
                assert page.locator('[data-act=pin]').get_attribute('aria-pressed')=='false'
                if code=='en':assert page.get_attribute('[data-val=bold]','aria-label')=='Bold' 
                assert page.input_value('#name')=='Nowy kontakt'
            if view=='contacts':
                assert page.locator('#pager button:disabled').count()==2
                assert page.evaluate('guess("Imię")')=='FirstName'
                assert page.evaluate('guess(labels.FirstName)')=='FirstName'
                for field in ('FirstName','LastName','Company','JobTitle','Department','WorkCity','WorkZipCode'):
                    assert page.evaluate('k=>guess(labels[k])',field)==field, (code,field)
                assert page.evaluate('guess("Прізвище")')=='LastName'
                assert page.evaluate('guess("Фамилия")')=='LastName'
                assert page.evaluate('guess("???")')==''
                page.click('[data-act=import]')
                page.wait_for_selector('#drop')
                assert page.locator('.step').count()==5
            if view in ('templates','contacts'):
                assert not page.locator('#toast').is_visible(), page.locator('#toast').inner_text()
            if os.getenv('CB_SCREENSHOTS'):
                page.screenshot(path=os.getenv('CB_SCREENSHOTS')+'/'+code+view.replace('/','-')+'.png')
            assert not errors, (code,view,errors)
        print(code,'OK',flush=True)
        page.close()
    browser.close()
