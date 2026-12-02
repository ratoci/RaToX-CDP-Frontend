#!/usr/bin/env python3
"""Build a folder edition: self-contained pages that open from file:// with no server and no network.

Usage (from the repository root):
  python3 library/tools/build-folder-edition.py --families EXTEND,FILTER [--out DIR] [--zip FILE] [--name NAME]

Picks every page of the named CDP families, grouped as library/index.html groups them (the page's
<meta name="cdp-family">, the first word of its CDP manual heading, the PROGRAM_FAMILY table in
index.html, RTX pages under their CDP page). Writes into DIR (default library/folder-edition/<name>/):

  - one self-contained copy of each page: stylesheet and every local script inline, as build-single.py does;
  - index.html, a static list of those pages by family (no pages.json, no server);
  - README.txt, for the person who receives the folder;
  - with --zip, a ZIP of the folder.

Two changes are made to the inlined code, only in the copies, so the engine runs from file://:
  1. The CDP worker is created as a classic worker instead of a module worker ({type: 'module'} -> {}).
     Browsers refuse a module worker from a blob: URL when the page's origin is file:// (opaque origin).
  2. In the engine glue (cdp-lib/engines/*.js) import.meta.url, which a classic worker cannot use, becomes
     self.location.href. The glue reads it only to locate files, and every WASM file is passed in as base64.
The WASM stays embedded as base64 (cdp-lib/engines/*.js), as in the normal pages. The engine call and the
kernel definitions (defs/filter-kernel.js, defs/synfilt-kernel.js ...) are copied unchanged.

The script then checks each copy: no remaining module worker, no import.meta, no script or stylesheet
loaded from a URL, and every page named in an "Open in" handoff is in the edition (a missing
one is reported, not fatal). Run it again after a merge; the edition is never committed.
"""
import argparse, html, json, pathlib, re, sys, zipfile, datetime

ROOT = pathlib.Path(__file__).resolve().parent.parent          # library/
MANUALS = ROOT / 'cdp-lib' / 'manual'

# ---------- page list and families (same rules as index.html + serve.py) ----------
def program_family():
    text = (ROOT / 'index.html').read_text(encoding='utf-8')
    block = re.search(r'const PROGRAM_FAMILY = \{(.*?)\};', text, re.S).group(1)
    return {k.strip(): v for k, v in re.findall(r"'?([A-Z0-9][A-Z0-9 ]*?)'?\s*:\s*'([A-Z]+)'", block)}

def manual_heading(key):
    path = MANUALS / (key + '.js')
    if not path.is_file():
        return ''
    m = re.search(r'CDP_MANUAL(?:\[[^\]]*\]|\.\w+)\s*=\s*(".*")\s*;?\s*$', path.read_text(encoding='utf-8', errors='replace'), re.S)
    try:
        text = json.loads(m.group(1)) if m else ''
    except ValueError:
        return ''
    h2 = re.search(r'<h2[^>]*>(.*?)</h2>', text, re.S | re.I)
    return ' '.join(html.unescape(re.sub(r'<[^>]+>', '', h2.group(1))).split()) if h2 else ''

def page_entries():
    pf = program_family()
    pages = []
    for path in sorted(ROOT.glob('*.html')):
        if path.name == 'index.html':
            continue
        text = path.read_text(encoding='utf-8', errors='replace')
        if 'cdp-lib/cdp-lib.js' not in text:
            continue
        name = path.stem
        title = re.search(r'<title>([^<]*)</title>', text, re.I)
        meta = re.search(r'<meta\s+name=["\']cdp-family["\']\s+content=["\']([^"\']+)["\']', text, re.I)
        man = re.search(r'cdp-lib/manual/([A-Za-z0-9_-]+)\.js', text)
        heading = manual_heading(man.group(1)) if man else ''
        p = {'file': path.name, 'name': name,
             'title': re.sub(r'\s*·\s*CDP Toolbox\s*$', '', html.unescape(title.group(1))).strip() if title else name,
             'family': meta.group(1).strip().upper() if meta else None, 'cmd': '', 'desc': '', 'rtx': []}
        if heading:
            cmd, *rest = re.split(r'\s[–-]\s?', heading)
            p['cmd'] = f"{cmd.split(' ')[0]} {name}" if re.search(r' and ', cmd, re.I) else cmd.strip()
            p['desc'] = ' – '.join(rest).strip()
            if not p['family']:
                words = cmd.strip().upper().split(' ')
                p['family'] = words[0] if words[0] in ('EXTEND', 'FILTER', 'SYNTH', 'MODIFY') \
                    else pf.get(' '.join(words[:2])) or pf.get(words[0])
        pages.append(p)
    by_name = {p['name'].lower(): p for p in pages}
    top = []
    for p in pages:
        base = p['name'][3:].lower()
        parent = re.match(r'RTX', p['name'], re.I) and (by_name.get(base) or by_name.get(re.sub(r'\d+$', '', base)))
        if parent and parent is not p:
            parent['rtx'].append(p)
        else:
            top.append(p)
    for p in top:
        p['family'] = p['family'] or next((r['family'] for r in p['rtx'] if r['family']), None) or 'Not grouped'
        for r in p['rtx']:
            r['family'] = p['family']
    return top

# ---------- inlining (as build-single.py) + file:// changes ----------
def inline(page):
    base = page.parent
    text = page.read_text(encoding='utf-8')
    def script(m):
        src = m.group(1)
        if re.match(r'^[a-z]+:', src):
            return m.group(0)
        code = (base / src).read_text(encoding='utf-8')
        if src.startswith('cdp-lib/engines/'):
            code = code.replace('import.meta.url', 'self.location.href')
        code = re.sub(r'</(script)', r'<\\/\1', code, flags=re.I)
        return '<script>\n' + code + '\n</script>'
    def style(m):
        href = m.group(1)
        if re.match(r'^[a-z]+:', href):
            return m.group(0)
        return '<style>\n' + (base / href).read_text(encoding='utf-8') + '\n</style>'
    text = re.sub(r'<link rel="stylesheet" href="([^"]+)">', style, text)
    text = re.sub(r'<script src="([^"]+)"></script>', script, text)
    text = text.replace("{type: 'module'}", '{}')
    text = text.replace('· thin page.', '· folder edition (file://) of the thin page.', 1)
    return text

def check(name, text, included):
    problems, notes = [], []
    if re.search(r"type:\s*['\"]module['\"]", text):
        problems.append('module worker left')
    if 'import.meta' in text:
        problems.append('import.meta left')
    for m in re.finditer(r'<(?:script|link|img|iframe)\b[^>]*(?:src|href)=["\'](https?:)?//', text, re.I):
        problems.append('loads from the network: ' + m.group(0)[:80])
    if re.search(r'<script src=|<link rel="stylesheet" href=', text):
        problems.append('external script or stylesheet left')
    for target in sorted(set(re.findall(r"page:\s*'([A-Za-z0-9]+\.html)'", text))):
        if target not in included:
            notes.append(f'"Open in" target {target} is not in this edition')
    return problems, notes

# ---------- index + README ----------
INDEX = '''<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title} · CDP Toolbox</title>
<style>
body{{font:15px/1.45 -apple-system,system-ui,"Segoe UI",sans-serif;margin:0;padding:24px 16px;background:#f7f7f5;color:#1d1d1b}}
main{{max-width:860px;margin:0 auto}} h1{{font-size:22px;margin:0 0 4px}} h2{{font-size:17px;margin:28px 0 8px;border-bottom:1px solid #ccc}}
h2 small{{font-weight:normal;color:#666;margin-left:8px;font-size:13px}} p{{margin:4px 0}} .muted{{color:#666}}
ul{{list-style:none;padding:0;margin:0}} li{{padding:4px 0}} a{{color:#0b57a4;font-weight:600}}
.cmd{{font-family:ui-monospace,Menlo,monospace;font-size:13px;color:#444;margin-left:10px}} .desc{{display:block;color:#555;font-size:13px}}
ul.rtx{{margin-left:22px}} ul.rtx a{{font-weight:normal}}
@media (prefers-color-scheme: dark){{body{{background:#1b1b1a;color:#e8e8e4}} a{{color:#7db4f0}} .cmd,.desc,.muted,h2 small{{color:#aaa}} h2{{border-color:#444}}}}
</style></head><body><main>
<h1>{title}</h1>
<p class="muted">Folder edition, built {date}. Each page opens on its own from this folder; no internet connection is used. See README.txt.</p>
{groups}
</main></body></html>
'''

def index_html(title, groups):
    out = []
    for fam, pages in groups:
        n = sum(1 + len(p['rtx']) for p in pages)
        items = []
        for p in pages:
            rtx = ''.join(f'<li><a href="{html.escape(r["file"])}">{html.escape(r["title"])}</a></li>' for r in p['rtx'])
            items.append(f'<li><a href="{html.escape(p["file"])}">{html.escape(p["title"])}</a>'
                         + (f'<span class="cmd">{html.escape(p["cmd"].lower())}</span>' if p['cmd'] else '')
                         + (f'<span class="desc">{html.escape(p["desc"])}</span>' if p['desc'] else '')
                         + (f'<ul class="rtx">{rtx}</ul>' if rtx else '') + '</li>')
        out.append(f'<section><h2>{html.escape(fam)}<small>{n} page{"s" if n != 1 else ""}</small></h2><ul>{"".join(items)}</ul></section>')
    return INDEX.format(title=html.escape(title), date=datetime.date.today().isoformat(), groups='\n'.join(out))

README = '''{title}
{underline}

This folder holds {count} CDP Toolbox pages ({families}). Each page edits and renders one
CDP process in the web browser. Everything runs on your computer; no internet connection is
needed and no sound leaves your computer.

How to open
1. Unzip the ZIP file (double-click it). Keep all files together in the same folder.
2. Double-click index.html. It lists the pages by CDP family. Click a page to open it.
   You can also double-click any page file (for example Loop.html) directly.
3. On a page: choose a WAV file as the source, set the parameters, press Render.
   Play the result in the page, or download it as a WAV file.

Browser
Use a current version of Chrome, Firefox or Safari on a computer (not a phone).
If a page stays blank or Render does nothing, try Chrome first and tell your teacher which
browser and version did not work.
Safari: if a downloaded file opens instead of saving, use Option-click or the Download button.

Reporting a problem
Send your teacher a short message with:
- the page name (for example FILTER BANK) and the browser you used;
- what you did, step by step, and what you expected;
- what happened instead: copy the text of the status line and of any error box;
- if possible, the preset (Save preset button) and the source WAV, or a screenshot.
One problem per message is easiest to follow.

This is a beta test copy. Some pages show "Engine notes" with IDs such as BANK-001: these are
known faults of the original CDP programs, documented on purpose. Report them only if the page
behaves differently from what the note says.
'''

def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--families', required=True, help='comma-separated CDP families, for example EXTEND,FILTER')
    ap.add_argument('--out', help='output folder (default library/folder-edition/<name>)')
    ap.add_argument('--name', help='folder name inside the ZIP (default CDP-Toolbox-<families>)')
    ap.add_argument('--zip', help='also write this ZIP file')
    a = ap.parse_args()
    fams = [f.strip().upper() for f in a.families.split(',') if f.strip()]
    name = a.name or 'CDP-Toolbox-' + '-'.join(fams)
    out = pathlib.Path(a.out) if a.out else ROOT / 'folder-edition' / name
    out.mkdir(parents=True, exist_ok=True)

    top = page_entries()
    groups = []
    for fam in fams:
        pages = sorted((p for p in top if p['family'] == fam), key=lambda p: p['title'].lower())
        if not pages:
            sys.exit(f'No pages for family {fam}.')
        groups.append((fam, pages))
    files = [p['file'] for _, pages in groups for p in pages] + [r['file'] for _, pages in groups for p in pages for r in p['rtx']]
    included = set(files)

    failed = False
    for f in files:
        text = inline(ROOT / f)
        problems, notes = check(f, text, included)
        (out / f).write_text(text, encoding='utf-8')
        print(f'{f}: {len(text) // 1024} KB' + (' | ' + '; '.join(notes) if notes else ''))
        for p in problems:
            print(f'  ERROR {f}: {p}'); failed = True
    title = 'CDP Toolbox · ' + ' + '.join(fams)
    (out / 'index.html').write_text(index_html(title, groups), encoding='utf-8')
    (out / 'README.txt').write_text(README.format(title=title, underline='=' * len(title), count=len(files),
                                                  families=', '.join(fams)), encoding='utf-8')
    print(f'{len(files)} pages + index.html + README.txt -> {out}')
    if failed:
        sys.exit('Check failed; see ERROR lines.')
    if a.zip:
        z = pathlib.Path(a.zip); z.parent.mkdir(parents=True, exist_ok=True)
        with zipfile.ZipFile(z, 'w', zipfile.ZIP_DEFLATED, compresslevel=9) as zf:
            for p in sorted(out.iterdir()):
                zf.write(p, f'{name}/{p.name}')
        print(f'ZIP: {z} ({z.stat().st_size // 1024} KB)')

if __name__ == '__main__':
    main()
