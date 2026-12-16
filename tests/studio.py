"""Offline checks for manager, parsing, mapping and sanitizing. Requires Playwright."""
import os,base64,io
from pathlib import Path
from zipfile import ZipFile,ZIP_DEFLATED
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]/'src'
buf=io.BytesIO()
with ZipFile(buf,'w',ZIP_DEFLATED) as z:
 z.writestr('xl/sharedStrings.xml','<sst><si><t>Imię</t></si></sst>')
 z.writestr('xl/worksheets/sheet1.xml','<worksheet><row><c r="A1" t="s"><v>0</v></c></row><row><c r="A2" t="inlineStr"><is><t>Łukasz</t></is></c><c r="C2"><v>10</v></c></row></worksheet>')
with sync_playwright() as pw:
 br=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM'))
 p=br.new_page(viewport={'width':1366,'height':768})
 p.set_default_timeout(3000)
 errors=[];p.on('pageerror',lambda e: errors.append(str(e)))
 p.add_init_script("""window.data={options:{snippets:[{title:'Stary',body:'Tekst'}]}};
 // Opaque test handles stand in for the native profile service.
 const vault=new Map();
 window.browser={classicBird:{protect:async(open,value)=>{
  if(open)return vault.get(value);
  const handle=crypto.randomUUID();vault.set(handle,value);return handle;
 }},i18n:{getUILanguage:()=>'pl'},storage:{onChanged:{addListener(){}},local:{get:async()=>data,set:async o=>Object.assign(data,structuredClone(o))}},accounts:{list:async()=>[]},addressBooks:{list:async()=>[{id:'test',name:'Test',contacts:[],mailingLists:[]}]}};
 """)
 p.goto((root/'templates.html').as_uri())
 p.wait_for_selector('.entry')
 assert p.evaluate("""() => {
  const box=document.createElement('div');
  renderUI(box,'<button onclick="bad()">OK</button><img src="https://example.test/x"><svg onload="bad()"><script>bad()</script></svg>');
  return box.textContent==='OK'&&!box.querySelector('script,img,[onclick],[onload]')&&
   cleanHTML('</template><img src=x onerror=bad()><b>ok</b>').endsWith('<b>ok</b>');
 }""")
 p.click('[data-act=new]');p.fill('#name','Oferta');p.fill('#rich','Tekst testowy')
 p.click('[data-val=code]');p.fill('#source','<p><b>Zażółć</b></p><img src="https://example.com/a"><script>abc</script><a href="javascript:x" onclick="x()">ok</a>')
 p.click('[data-val=preview]');assert p.inner_text('#rich b')=='Zażółć'
 p.click('[data-act=save]');p.wait_for_selector('.entry:nth-child(2)')
 assert p.evaluate('data.library.sbSealed===1 && !JSON.stringify(data.library).includes("Oferta")')
 assert p.evaluate('async()=> (await safeLocal.get("library")).library.items[0].html')=='<p><b>Zażółć</b></p><a>ok</a>'
 assert p.evaluate('async()=> (await safeLocal.get("library")).library.items[1].body')=='Tekst'
 p.goto((root/'contacts.html').as_uri());p.click('[data-act=import]')
 assert p.evaluate('''() => parseCSV('a;b\\r\\n"ab;cd";"1\\n2"',';')''')==[['a','b'],['ab;cd','1\n2']]
 for content,ext in [('BEGIN:VCARD\r\nVERSION:3.0\r\nN:Nowak;Łukasz;;;\r\nEMAIL:user@example.test\r\nEND:VCARD','vcf'),('dn: uid=x\ngivenName:: xYF1a2Fzeg==\nsn: Nowak\nmail: user@example.test','ldif'),('Imię;Nazwisko;E-mail\nŁukasz;Nowak;user@example.test','csv')]:
  p.evaluate("([s,x])=>loadFile(new File([s],'contacts.'+x))",[content,ext])
  p.evaluate("()=>mapping(wizard)")
  assert p.evaluate('wizard.mapping')==['FirstName','LastName','PrimaryEmail']
  assert p.evaluate('wizard.rows[0]')==['Łukasz','Nowak','user@example.test']
 assert p.evaluate("s=>xlsx(Uint8Array.from(atob(s),x=>x.charCodeAt(0)).buffer)",base64.b64encode(buf.getvalue()).decode())==[['Imię'],['Łukasz','','10']]
 assert not errors,errors
 print('PASS: manager, legacy text, HTML cleanup, CSV, LDIF, vCard, XLSX')
 br.close()
