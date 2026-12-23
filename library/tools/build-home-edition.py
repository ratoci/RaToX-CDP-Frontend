#!/usr/bin/env python3
"""Build the home edition: the whole frontend as one folder (and ZIP) that opens from file://, with no server.

Usage (from the repository root):
  python3 library/tools/make-engine-source.py /tmp/engine-source.zip          (once; needs the network)
  python3 library/tools/build-home-edition.py --version 1.0 --engine-source /tmp/engine-source.zip --zip FILE
Without --engine-source the folder is for your own tests only: the engines' licence (LGPL) asks for their source code
when they are given to other people, so --zip needs it.

Unlike build-folder-edition.py (one self-contained copy per page, for a few families), this keeps the normal
layout, so the shared engine files are stored once and the ZIP stays small. Output (default
library/folder-edition/<NAME>/, git-ignored):

  <NAME>/Open CDP Toolbox.html   double-click: forwards to library/index.html
  <NAME>/README.txt              for the person who receives the folder
  <NAME>/*.pdf                   the student guides in docs/student-guide/
  <NAME>/LICENCES/               LICENCES.txt (credits, then the texts of cdp-lib/legal.js) and engine-source.zip
  <NAME>/library/                every page, index.html, cdp-lib/, defs/, test-sounds/, wavetable/ (RTX Cycles)

Changes made only in the copy, so every page runs from file://:
  1. Workers are classic workers instead of module workers ({type: 'module'} -> {}). Browsers refuse a module
     worker from a blob: URL when the page's origin is file:// (opaque origin).
  2. In the engine glue (cdp-lib/engines/*.js) import.meta.url, which a classic worker cannot use, becomes
     self.location.href. The glue reads it only to locate files; every WASM file is passed in as base64.
  3. index.html gets its page list inline (the pages.json that serve.py builds), since fetch() of a local file
     is refused from file://.
  4. wavetable/ moves into library/ (pages load ../wavetable/ -> wavetable/): Safari does not let a file:// page
     load files from outside its own folder.
  5. RTX MORPH WORKSPACE's "Test sound" menu: when fetch() of the WAV is refused, it loads the same WAV from
     test-sounds/<name>.js (base64), written by this script.
Engine calls, kernels and definitions are otherwise copied unchanged. Tests, tools and notes are left out.
The script checks the copy for any remaining module worker, import.meta, network load or parent-folder load,
and stops if one of the patches no longer applies (the source changed). Run it again after a merge.
"""
import argparse, base64, datetime, types, json, pathlib, re, shutil, sys, zipfile

LIB = pathlib.Path(__file__).resolve().parent.parent            # library/
REPO = LIB.parent

def load_serve():
    """serve.py's page-list functions (the part before it starts the server), so the index gets the same list."""
    src = (LIB / 'tools' / 'serve.py').read_text(encoding='utf-8')
    src = src[:src.index('\nport = ')]
    mod = types.ModuleType('serve'); mod.__file__ = str(LIB / 'tools' / 'serve.py')
    exec(compile(src, mod.__file__, 'exec'), mod.__dict__)
    return mod

def must_replace(text, old, new, where, count=None):
    if old not in text:
        sys.exit(f'Patch no longer applies to {where}: {old[:70]!r} not found. Update build-home-edition.py.')
    return text.replace(old, new) if count is None else text.replace(old, new, count)

INDEX_FETCH = """const r = await fetch('pages.json', {cache: 'no-store'});
    if (!r.ok) throw new Error(r.status);
    files = (await r.json())"""

TEST_SOUND_HELPER = """// Home edition: fetch() of a local file is refused from file://, so the test sound also comes as test-sounds/<name>.js.
window.CDP_testSound = async (n) => {
  try { const r = await fetch('test-sounds/' + n); if (r.ok) return await r.arrayBuffer(); } catch (e) {}
  await new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'test-sounds/' + n + '.js'; s.onload = ok; s.onerror = no; document.head.append(s); });
  const b = atob(window.CDP_TEST_SOUNDS[n]), u = new Uint8Array(b.length);
  for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i);
  return u.buffer;
};
"""

START = '''<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>CDP Toolbox</title>
<meta http-equiv="refresh" content="0; url=library/index.html"></head>
<body style="font:16px -apple-system,system-ui,sans-serif;padding:24px">
<p>Opening the CDP Toolbox… If nothing happens, open <a href="library/index.html">library/index.html</a>.</p>
</body></html>
'''

README = '''CDP Toolbox {version}
============{line}

Built {date} from the CDP Frontend ({count} pages).

Each page edits and renders one CDP (Composers Desktop Project) process in your web browser.
Everything runs on your own computer. No internet connection is needed and no sound leaves
your computer.

How to start
1. Unzip the ZIP file (double-click it; on Windows, right-click it and choose Extract All).
   Keep the folder together: do not move single files out of it.
2. Open the folder and double-click "Open CDP Toolbox.html".
   The index lists every page by CDP family. Click a page to open it.
   Pages listed in orange (RTX) are extensions written for this frontend; they are not part
   of the original CDP.
3. Read the student guide, in this folder in English and Italian (PDF). It explains how a
   page works and suggests 50 processes to start with.
   Two test sounds are in library/test-sounds/: bellae48.wav (a bell) and vox48.wav (a voice),
   both mono, 48000 Hz.

Browser
Use a current Chrome, Firefox, Edge or Safari on a computer (not a phone or tablet).
If a page stays blank or Render does nothing, try Chrome and tell your teacher which browser
and version did not work.
Some pages offer "Open in <another page>": this needs the browser to allow pop-up windows
for local files. If nothing opens, save the file and load it on the other page.

Reporting a problem
Send your teacher a short message with:
- the version of this folder ({version}), the page name (for example FILTER BANK) and the
  browser you used;
- what you did, step by step, and what you expected;
- what happened instead: copy the text of the status line and of any error box;
- if possible, the preset (Save preset button) and the source WAV, or a screenshot.
One problem per message is easiest to follow.
"Engine notes", at the bottom of many pages, lists known faults of the original CDP
programs. Read it first: report a fault only if it is not described there.

Licences
The Toolbox and the CDP programs are free software (GNU LGPL 2.1 or later). The CDP manual
texts, the test sounds and the student guides are not covered by that licence. Credits,
licence texts and the source code of the programs are in the LICENCES folder. Keep that
folder with the rest if you copy the Toolbox.
'''

CREDITS = '''CDP Toolbox {version}: credits and licences
============{line}======================

CDP Toolbox pages and code (everything not listed below)
  Copyright (c) 2026 RaToX. GNU Lesser General Public License 2.1 or later; full text below.
  Some of this code is translated from the CDP8 C source. The files in library/ are the source code.
  The build tools and tests are in the author's repository; ask for them if you need them.

CDP programs (library/cdp-lib/engines/)
  Copyright (c) 1983-2023 Trevor Wishart, Richard Dobson, Martin Atkins and Composers Desktop
  Project Ltd. GNU Lesser General Public License 2.1 or later; full text below.
  Compiled to WebAssembly. {source}
  You may replace an engine with your own build: each file in library/cdp-lib/engines/ holds one
  program as base64 text.

WebAssembly port and JavaScript glue (cdp-wasm)
  Copyright (c) 2026 Oliver Larkin. MIT licence; full text below.
  https://github.com/cdp-wasm-suite/cdp-wasm

CDP manual texts (the "CDP manual" button on each page)
  From the CDP Release 8 documentation, Composers Desktop Project.
  Not covered by the licences in this file. The texts belong to their authors.
  The complete documentation is at https://www.composersdesktop.com

Test sounds (library/test-sounds/) and student guides (PDF)
  Not covered by the licences in this file.

The CDP Toolbox is an independent interface. It is not a product of the Composers Desktop Project.

----------------------------------------------------------------------

'''

def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--out', help='output folder (default library/folder-edition/<name>)')
    ap.add_argument('--name', default='CDP-Toolbox', help='folder name, also inside the ZIP (default CDP-Toolbox)')
    ap.add_argument('--zip', help='also write this ZIP file')
    ap.add_argument('--version', default='test copy', help='version shown in README.txt, for example 1.0')
    ap.add_argument('--engine-source', help='ZIP written by make-engine-source.py; required with --zip')
    a = ap.parse_args()
    if a.zip and not a.engine_source:
        ap.error('--zip needs --engine-source (run make-engine-source.py first): the engines are LGPL')
    out = pathlib.Path(a.out) if a.out else LIB / 'folder-edition' / a.name
    if out.exists():
        shutil.rmtree(out)
    dst = out / 'library'
    dst.mkdir(parents=True)

    # ---- copy
    pages = sorted(p for p in LIB.glob('*.html'))
    for p in pages:
        shutil.copy2(p, dst / p.name)
    skip = lambda d, names: [n for n in names if n.endswith(('.png', '.md')) or n in ('inventory', '__pycache__', '.DS_Store')]
    for d in ('cdp-lib', 'defs', 'test-sounds'):
        shutil.copytree(LIB / d, dst / d, ignore=skip)
    (dst / 'wavetable').mkdir()
    for f in ('dsp.js', 'app.js'):
        shutil.copy2(REPO / 'wavetable' / f, dst / 'wavetable' / f)

    # ---- patches
    for f in sorted(dst.rglob('*.js')) + sorted(dst.glob('*.html')):
        text = orig = f.read_text(encoding='utf-8')
        text = re.sub(r"\{\s*type:\s*'module'\s*\}", '{}', text)
        if f.parent.name == 'engines':
            text = text.replace('import.meta.url', 'self.location.href')
        text = text.replace('src="../wavetable/', 'src="wavetable/')
        if text != orig:
            f.write_text(text, encoding='utf-8')

    serve = load_serve()
    serve.LIBRARY = str(LIB); serve.MANUALS = str(LIB / 'cdp-lib' / 'manual')
    page_list = json.loads(serve.pages_json())
    idx = dst / 'index.html'
    text = must_replace(idx.read_text(encoding='utf-8'), INDEX_FETCH, 'files = (window.CDP_PAGES || [])', 'index.html')
    text = must_replace(text, '<script>', '<script>window.CDP_PAGES = ' + json.dumps(page_list, ensure_ascii=False)
                        .replace('</', '<\\/') + ';</script>\n<script>', 'index.html', 1)
    idx.write_text(text, encoding='utf-8')

    ws = dst / 'defs' / 'rtxmorphworkspace.js'
    if ws.exists():
        text = must_replace(ws.read_text(encoding='utf-8'), "await (await fetch('test-sounds/' + n)).arrayBuffer()",
                            'await CDP_testSound(n)', ws.name)
        ws.write_text(TEST_SOUND_HELPER + text, encoding='utf-8')
        for w in sorted((dst / 'test-sounds').glob('*.wav')):
            (w.parent / (w.name + '.js')).write_text(
                'window.CDP_TEST_SOUNDS = window.CDP_TEST_SOUNDS || {};\nCDP_TEST_SOUNDS[' + json.dumps(w.name) + '] = "'
                + base64.b64encode(w.read_bytes()).decode() + '";\n', encoding='utf-8')

    (out / 'Open CDP Toolbox.html').write_text(START, encoding='utf-8')
    count = len(pages) - 1
    (out / 'README.txt').write_text(README.format(version=a.version, line='=' * len(a.version), date=datetime.date.today().isoformat(), count=count), encoding='utf-8')
    guides = sorted((REPO / 'docs' / 'student-guide').glob('*.pdf'))
    if not guides:
        sys.exit('No student guide in docs/student-guide/, but README.txt points to it.')
    for g in guides:
        shutil.copy2(g, out / g.name)
    lic = out / 'LICENCES'
    lic.mkdir()
    legal = (LIB / 'cdp-lib' / 'legal.js').read_text(encoding='utf-8')
    legal = json.loads(legal[legal.index('"'):legal.rindex('"') + 1])
    source = 'The source code is in engine-source.zip, in this folder.' if a.engine_source else 'Test copy without source code: do not pass it on.'
    (lic / 'LICENCES.txt').write_text(CREDITS.format(version=a.version, line='=' * len(a.version), source=source) + legal, encoding='utf-8')
    if a.engine_source:
        shutil.copy2(a.engine_source, lic / 'engine-source.zip')

    # ---- checks
    problems = []
    for f in sorted(dst.rglob('*')):
        if f.suffix not in ('.js', '.html', '.css'):
            continue
        text = f.read_text(encoding='utf-8', errors='replace')
        rel = f.relative_to(out)
        if re.search(r"type:\s*['\"]module['\"]", text): problems.append(f'{rel}: module worker left')
        if 'import.meta' in text: problems.append(f'{rel}: import.meta left')
        if f.suffix == '.html':
            for m in re.finditer(r'<(?:script|link|img|iframe)\b[^>]*(?:src|href)=["\']((?:https?:)?//|\.\./)', text, re.I):
                problems.append(f'{rel}: loads from outside the folder: {m.group(0)[:80]}')
            for m in re.finditer(r'<(?:script|link)\b[^>]*(?:src|href)=["\']([^"\':]+)["\']', text, re.I):
                if not (f.parent / m.group(1)).exists():
                    problems.append(f'{rel}: missing file {m.group(1)}')
    for p in problems:
        print('ERROR', p)
    if problems:
        sys.exit('Check failed; see ERROR lines.')
    print(f'{count} pages + index.html -> {out}')

    if a.zip:
        z = pathlib.Path(a.zip); z.parent.mkdir(parents=True, exist_ok=True)
        with zipfile.ZipFile(z, 'w', zipfile.ZIP_DEFLATED, compresslevel=9) as zf:
            for f in sorted(out.rglob('*')):
                zi = zipfile.ZipInfo.from_file(f, f'{a.name}/{f.relative_to(out).as_posix()}')
                if f.is_dir():
                    zf.writestr(zi, b'')
                else:
                    zf.writestr(zi, f.read_bytes(), compress_type=zipfile.ZIP_DEFLATED, compresslevel=9)
        print(f'ZIP: {z} ({z.stat().st_size / 1e6:.1f} MB)')

if __name__ == '__main__':
    main()
