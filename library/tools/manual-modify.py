#!/usr/bin/env python3
"""Extract MODIFY-group entries from the CDP manual (cgromody.htm) into cdp-lib/manual/<key>.js.

Usage: python3 tools/manual-modify.py <path to cgromody.htm> brassage convolve ...
Each entry runs from its <h2 id="..."> to the paragraph that starts "End of" (or the next entry). The navigation
links are dropped, images from the manual's images/ folder are embedded as data URIs, and a link to the online
manual is appended, as in the FILTER and DISTORT manual files.
"""
import base64, json, re, sys
from pathlib import Path

src_path = Path(sys.argv[1])
src = src_path.read_text(encoding='latin-1')
out = Path(__file__).resolve().parent.parent / 'cdp-lib' / 'manual'
ANCHOR = {'brassage': 'BRASSAGE', 'convolve': 'CONVOLVE', 'dshift': 'DSHIFT', 'findpan': 'FINDPAN', 'loudness': 'LOUDNESS',
          'newdelay': 'NEWDELAY', 'phase': 'PHASE', 'radical': 'RADICAL', 'revecho': 'REVECHO', 'sausage': 'SAUSAGE',
          'scaledpan': 'SCALEDPAN', 'shudder': 'SHUDDER', 'space': 'SPACE', 'spaceform': 'SPACEFORM', 'speed': 'SPEED',
          'stack': 'STACK', 'verges': 'VERGES'}

def embed(m):
    path = src_path.parent / m.group(1)
    if not path.exists():
        return m.group(0)
    kind = 'jpeg' if path.suffix.lower() in ('.jpg', '.jpeg') else path.suffix.lower()[1:]
    return 'src="data:image/%s;base64,%s"' % (kind, base64.b64encode(path.read_bytes()).decode())

for key in sys.argv[2:]:
    anchor = ANCHOR[key]
    m = re.search(r'<h2 id=\s*"%s">' % anchor, src)
    if not m:
        sys.exit('entry not found: ' + anchor)
    start = m.start()
    e = re.compile(r'<p>\s*End of |<h2 id=').search(src, m.end())
    body = src[start:e.start() if e else len(src)].rstrip()
    body = re.sub(r'<h2 id=\s*"', '<h2 id="', body)
    body = re.sub(r'<p>\s*<a href="#[^"]*">\s*\[?Return[^<]*</a>\s*</p>', '', body)
    body = re.sub(r'src="(images/[^"]+)"', embed, body)
    body += '\n\n<p><a href="https://www.composersdesktop.com/docs/html/cgromody.htm#%s">Original CDP manual ↗</a></p>' % anchor
    (out / f'{key}.js').write_text('window.CDP_MANUAL=window.CDP_MANUAL||{};\nCDP_MANUAL[%s]=%s;\n' % (json.dumps(key), json.dumps(body, ensure_ascii=False)), encoding='utf-8')
    print(key, len(body), 'chars')
