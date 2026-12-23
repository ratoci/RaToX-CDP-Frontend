#!/usr/bin/env python3
"""Writes families.json (page file -> [family, index name]) from the pages and the process list.

  python3 docs/white-book/sources/build/make-data.py
"""
import json, re
from pathlib import Path
import openpyxl

root = Path(__file__).resolve().parents[4]
rows = list(openpyxl.load_workbook(root / 'docs/process-list/CDP-process-list.xlsx')['Processes'].iter_rows(values_only=True))[1:]
key = lambda s: re.sub(r'[^a-z0-9+]', '', s.lower())
result, left = {}, {(r[0], key(r[1])): r[1] for r in rows}
prefixed = {key(r[0] + r[1]): (r[0], key(r[1])) for r in rows}
plain = {}
for r in rows: plain.setdefault(key(r[1]), []).append((r[0], key(r[1])))
for page in sorted((root / 'library').glob('*.html')):
    if page.name == 'index.html': continue
    html = page.read_text(encoding='utf-8')
    meta = re.search(r'name="cdp-family" content="([^"]+)"', html)
    names = [key(page.stem), key(re.search(r'<title>(.*?) · ', html).group(1))]
    hits = [h for n in names for h in ([prefixed[n]] if n in prefixed else []) + plain.get(n, []) if h in left]
    if meta: hits = [h for h in hits if h[0] == meta.group(1)] or hits
    if not hits: print('no match:', page.name, meta and meta.group(1)); continue
    result[page.name] = [hits[0][0], left.pop(hits[0])]
if left: print('left over:', left)
(root / 'docs/white-book/sources/build/families.json').write_text(json.dumps(result, indent=0, ensure_ascii=False) + '\n', encoding='utf-8')
print(len(result), 'pages')
