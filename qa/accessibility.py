"""Keyboard and high-contrast checks plus reproducible non-destructive UI stress."""
from pathlib import Path
import os
import random
from playwright.sync_api import sync_playwright

root=Path("src").resolve()
seed=41701
rng=random.Random(seed)
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv("CHROMIUM"))
    page=browser.new_page(offline=True,locale="en-US",reduced_motion="reduce")
    page.set_default_timeout(5000)
    errors=[]
    page.on("pageerror",lambda e:errors.append(str(e)))
    page.add_init_script("""window.browser={
      i18n:{getUILanguage:()=>"en-US"},
      storage:{local:{get:async()=>({}),set:async()=>{}},onChanged:{addListener(){}}},
      accounts:{list:async()=>[]},addressBooks:{list:async()=>[]},
      runtime:{connect:()=>({onMessage:{addListener(){}}}),onMessage:{addListener(){}},sendMessage:async()=>""},
      classicBird:{protect:async(open,v)=>v,layout:async k=>k==="columns"?'{"cols":[]}':"bottom"}
    };""")
    for theme in ["none","active"]:
        page.emulate_media(forced_colors=theme)
        for name,selector in [("search","#go"),("options","#nav1"),("contacts","[data-act=import]"),("templates","[data-act=new]")]:
            page.goto((root/(name+".html")).as_uri())
            item=page.locator(selector).first
            item.wait_for()
            assert item.is_enabled(),(name,selector)
            assert item.evaluate("e=>!!(e.innerText.trim()||e.getAttribute('aria-label')||e.title)")
            item.focus()
            assert item.evaluate("e=>document.activeElement===e")
            focus=set()
            for _ in range(10):
                page.keyboard.press("Tab")
                state=page.evaluate("""()=>{const e=document.activeElement,r=e.getBoundingClientRect();
                  return [e===document.body || (r.width>0&&r.height>0&&!e.disabled),e.outerHTML.slice(0,100)]}""")
                assert state[0],(name,state)
                focus.add(state[1])
            assert len(focus)>2,(name,focus)
            print(name,theme,"keyboard passed")
    page.goto((root/"options.html").as_uri())
    page.wait_for_selector("#nav1")
    for width,height in [(1366,768),(1920,1080),(2560,1440),(3840,2160),(900,620)]:
        page.set_viewport_size(dict(width=width,height=height))
        for _ in range(4):
            seq=[rng.randrange(9) for _ in range(100)]
            page.evaluate("""seq=>{
              for(const i of seq){
                const b=document.getElementById("nav"+i);
                if(!b||b.disabled)throw Error("nav "+i);
                b.click();
              }
            }""",seq)
            page.wait_for_timeout(50)
            assert page.evaluate("document.documentElement.scrollWidth<=innerWidth+1"),width
            assert not errors,errors[:3]
    print("Seed",seed,"2000 navigation events, five viewport sizes")
    browser.close()
