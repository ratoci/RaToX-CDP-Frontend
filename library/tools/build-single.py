#!/usr/bin/env python3
"""Build single-file copies of the thin library pages.

Usage: python3 tools/build-single.py [--out DIR] [Page ...]

Run from the library folder (or give pages as paths). With no pages, builds every thin page in the
library folder (an .html file that loads cdp-lib/cdp-lib.js). Each copy inlines the stylesheet and
every local script (engines, manual, legal notices, cdp-lib.js, the definition), so it opens on its
own from any folder. The default output folder is single/ next to the pages.

The copy is the same page: no script is changed, only moved inline. A closing </script inside a
script is written as <\\/script so the browser does not end the element early.
"""
import pathlib, re, sys

args = sys.argv[1:]
out_dir = None
if '--out' in args:
    i = args.index('--out'); out_dir = pathlib.Path(args[i + 1]); del args[i:i + 2]
root = pathlib.Path(__file__).resolve().parent.parent
out_dir = out_dir or root / 'single'

def thin_pages():
    return sorted(p for p in root.glob('*.html') if 'cdp-lib/cdp-lib.js' in p.read_text(encoding='utf-8'))

pages = [pathlib.Path(a) if a.endswith('.html') else root / (a + '.html') for a in args] or thin_pages()
out_dir.mkdir(parents=True, exist_ok=True)

def inline_script(m, base):
    src = m.group(1)
    if re.match(r'^[a-z]+:', src):          # leave remote scripts as they are
        return m.group(0)
    code = (base / src).read_text(encoding='utf-8')
    code = re.sub(r'</(script)', r'<\\/\1', code, flags=re.I)
    return '<script>\n' + code + '\n</script>'

def inline_style(m, base):
    href = m.group(1)
    if re.match(r'^[a-z]+:', href):
        return m.group(0)
    return '<style>\n' + (base / href).read_text(encoding='utf-8') + '\n</style>'

for page in pages:
    base = page.parent
    html = page.read_text(encoding='utf-8')
    html = re.sub(r'<link rel="stylesheet" href="([^"]+)">', lambda m: inline_style(m, base), html)
    html = re.sub(r'<script src="([^"]+)"></script>', lambda m: inline_script(m, base), html)
    html = html.replace('· thin page.', '· single-file build of the thin page.', 1)
    target = out_dir / page.name
    target.write_text(html, encoding='utf-8')
    print(f'{page.name}: {len(html) // 1024} KB -> {target}')
