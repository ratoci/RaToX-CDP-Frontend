#!/usr/bin/env python3
"""Extract FILTER-group entries from the CDP manual (cgrofilt.htm) into cdp-lib/manual/<key>.js.

Usage: python3 tools/manual-filter.py <path to cgrofilt.htm> userbank variable ...
Each entry runs from its <h2 id="..."> to the paragraph that starts "End of"; the
navigation links are dropped and a link to the online manual is appended, as in the
EXTEND manual files.
"""
import json, re, sys
from pathlib import Path

src = Path(sys.argv[1]).read_text(encoding='latin-1')
out = Path(__file__).resolve().parent.parent / 'cdp-lib' / 'manual'
ANCHOR = {'userbank': 'USERBANK', 'variable': 'VARIABLE', 'varibank': 'VARIBANK', 'varibank2': 'VARIBANK',
          'bank': 'BANK', 'bankfrqs': 'BANKFRQS', 'fixed': 'FIXED', 'lohi': 'LOHI', 'sweeping': 'SWEEPING',
          'iterated': 'ITERATED', 'phasing': 'PHASING', 'vfilters': 'VFILTERS', 'phasor': 'PHASOR', 'filtrage': 'FILTRAGE'}
for key in sys.argv[2:]:
    anchor = ANCHOR[key]
    m = re.search(r'<h2 id="%s">.*?(?=<p>\s*End of )' % anchor, src, re.S)
    if not m:
        sys.exit('entry not found: ' + anchor)
    body = m.group(0).rstrip()
    body += '\n\n<p><a href="https://www.composersdesktop.com/docs/html/cgrofilt.htm#%s">Original CDP manual ↗</a></p>' % anchor
    (out / f'{key}.js').write_text('window.CDP_MANUAL=window.CDP_MANUAL||{};\nCDP_MANUAL[%s]=%s;\n' % (json.dumps(key), json.dumps(body, ensure_ascii=False)), encoding='utf-8')
    print(key, len(body), 'chars')
