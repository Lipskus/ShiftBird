"""Check the built package against the reviewed permission and page policy baseline."""
import json
from zipfile import ZipFile
from package_path import xpi

with ZipFile(xpi) as z:
    assert z.testzip() is None
    m=json.loads(z.read('manifest.json'))
    assert set(m['permissions'])=={'accountsRead','messagesRead','storage','compose','addressBooks'}
    assert not any(m.get(k) for k in ['host_permissions','content_scripts','externally_connectable'])
    assert set(m['experiment_apis'])=={'classicBird'}
    assert m['experiment_apis']['classicBird']['parent']['script']=='native.js'
    assert b'cbProbe' not in z.read('native.js')
    policy={}
    for rule in m['content_security_policy'].split(';'):
        if not rule.strip():continue
        name,*values=rule.split()
        assert name not in policy
        policy[name]=values
    for name in ['object-src','frame-src','base-uri','form-action']:
        assert policy[name]==["'none'"]
    assert set(m["optional_permissions"])=={"https://*/*","http://127.0.0.1/*","http://localhost/*"}
    assert policy["connect-src"]==["https:","http://127.0.0.1:*","http://localhost:*"]
    assert policy['script-src']==["'self'"]
    assert policy['img-src']==["'self'",'data:']
print("Manifest and page policy baseline OK")
