"""Reproducible, source-only inventory of ShiftBird's privileged bridge.

Line-oriented lexical probes intentionally include comments and dynamic call sites.
They are an aid to the manual audit, not a JS parser or proof of absent privilege.
CSS rule estimates include nested selectors and exclude @ directives.
Run from the root: python3 qa/architecture_inventory.py > report/architecture-inventory.json
"""
from collections import Counter
import hashlib
import json
from pathlib import Path
import re

base = Path("src")
sources = ["native.js", "search-match.js", "ai/native.js", "header.js",
           "thread.js", "threadContent.js", "notes.js", "attachments.js"]
patterns = {
    "moduleImport": r'ChromeUtils\.importESModule\(\s*["\']([^"\']+)["\']',
    "xpcomContract": r'Cc\[["\']([^"\']+)["\']\]',
    "xpcomInterface": r'\bCi\.(\w+)',
    "services": r'\bServices\.(\w+)',
    "mailServices": r'\bMailServices\.(\w+)',
    "mailUtils": r'\bMailUtils\.(\w+)',
    "extensionInternals": r'\bext\.(messageManager|folderManager|tabManager|rootURI|baseURI)(?:\??\.([\w]+))?',
    "preferenceLiteral": r'\b(?:pref|(?:get|set|clearUser|prefHasUser|prefIsLocked)(?:Int|Bool|String)?Pref)\(\s*["\']([^"\']+)["\']',
    "preferenceMutation": r'\b(?:pref|setIntPref|setStringPref|setBoolPref|clearUserPref)\s*\(',
    "nativeState": r'\b(?:gDBView|gViewWrapper|gFolder|gMessageURI|gMessage|gMsgCompose|gMessageListeners|paneLayout|threadPane|threadTree|sortController|quickFilterBar|gCurrentFilterList|tabmail|browsingContext|goDoCommand|windowUtils|toImport|openTab|DBViewWrapper|ThreadPaneColumns|MsgHdrToMimeMessage|AttachmentInfo)\b',
    "eventHook": r'\b(?:listen|addEventListener|removeEventListener|addObserver|removeObserver|MutationObserver|ResizeObserver|registerNotification|unregisterNotification|callOnClose)\s*\(',
    "handlerAssignment": r'\.on[a-z]+\s*=(?!=)',
    "selectorCall": r'\b(?:id|querySelectorAll|querySelector|closest|matches|getElementById)\s*\(',
}
schema = json.loads((base / "schema.json").read_text())[0]
methods = sorted(f["name"] for f in schema["functions"])
events = sorted(f["name"] for f in schema["events"])
layout = sorted(next(f for f in schema["functions"] if f["name"] == "layout")["parameters"][0]["enum"])
assert methods == sorted("configure open show finishReply layout finishNote nativeImport nativeContacts aiResult protect searchPage".split())
assert events == ["onAction"]
assert layout == sorted("diagnose customHeader current folder bottom right window date flat thread view density columns saveColumns".split())
entries = {}
counts = Counter()
for name in sources:
    path = base / name
    data = path.read_text()
    rows = {}
    for key, pattern in patterns.items():
        matches = []
        for match in re.finditer(pattern, data):
            line = data.count("\n", 0, match.start()) + 1
            value = ".".join(g for g in match.groups() if g) if match.groups() else match.group(0)
            matches.append([line, value])
        if matches:
            rows[key] = matches
            counts[key] += len(matches)
    entries[name] = {"sha256": hashlib.sha256(path.read_bytes()).hexdigest(),
                     "lines": len(data.splitlines()), "counts": {k: len(v) for k,v in rows.items()},
                     "references": rows}
# Enumerate direct consumer sites separately, including optional chaining.
consumers = {}
for path in sorted(base.rglob("*.js")):
    if path.relative_to(base).as_posix() in sources:
        continue
    sites = [[i, line.strip()[:240]] for i,line in enumerate(path.read_text().splitlines(),1)
             if re.search(r'\b(?:api|browser)\.classicBird\b', line)]
    if sites:
        consumers[path.relative_to(base).as_posix()] = sites
css = {}
for path in [base/"native.css", *sorted((base/"styles").glob("*.css"))]:
    data = re.sub(r"/\*.*?\*/", "", path.read_text(), flags=re.S)
    # Approximation: excludes at-rule headers, includes each selector group once.
    rules = [m.strip() for m in re.findall(r"([^{}]+)\{", data)
             if m.strip() and not m.strip().startswith("@")]
    css[path.relative_to(base).as_posix()] = {"ruleHeaderEstimate":len(rules), "sha256":hashlib.sha256(path.read_bytes()).hexdigest()}
result = {"methods":methods,"events":events,"layout":layout,"sourceCounts":dict(counts),
          "consumerLines":sum(map(len,consumers.values())), "consumers":consumers,
          "css":css,"sources":entries}
print(json.dumps(result, indent=2, ensure_ascii=False))
