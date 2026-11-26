#!/usr/bin/env python3
"""Extract shared assets from the original single-file editors into cdp-lib/.

Usage: python3 extract.py <project folder> <library folder> Page [Page ...]

Writes, without touching the original pages:
  cdp-lib/cdp-lib.css          the shared stylesheet (from the first page given)
  cdp-lib/legal.js             licence notices
  cdp-lib/engines/core.js      Emscripten glue (as a string) and cdp-core.wasm (base64)
  cdp-lib/engines/<mod>.js     one side module per engine, base64
  cdp-lib/manual/<key>.js      the page's CDP manual dialog content
"""
import json, re, sys, pathlib, hashlib

src, lib = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2])
pages = sys.argv[3:]
out = lib / 'cdp-lib'
(out / 'engines').mkdir(parents=True, exist_ok=True)
(out / 'manual').mkdir(parents=True, exist_ok=True)

def js_assign(target, value):
    return f"{target}={json.dumps(value, ensure_ascii=False)};\n"

for i, page in enumerate(pages):
    t = (src / f'{page}.html').read_text(encoding='utf-8')
    if i == 0:
        css = re.search(r'<style>(.*?)</style>', t, re.S).group(1)
        (out / 'cdp-lib.css').write_text(css.strip() + '\n', encoding='utf-8')
        legal = re.search(r'<script type="text/plain" id="legal">(.*?)</script>', t, re.S).group(1)
        (out / 'legal.js').write_text('window.CDP_LEGAL=' + json.dumps(legal) + ';\n')
    w = re.search(r'<script type="text/plain" id="workerCode">(.*?)</script>', t, re.S).group(1)
    cut = w.index('self.onmessage')
    glue = w[:cut]
    core = re.search(r"atob\('([A-Za-z0-9+/=]+)'\)", w[cut:]).group(1)
    core_file = out / 'engines' / 'core.js'
    if not core_file.exists():
        core_file.write_text('window.CDP_ENGINE=window.CDP_ENGINE||{};\n'
                             + js_assign('CDP_ENGINE.glue', glue)
                             + js_assign("CDP_ENGINE['cdp-core.wasm']", core))
    else:
        existing = core_file.read_text()
        if json.dumps(core) not in existing or json.dumps(glue) not in existing:
            print(f'WARNING {page}: engine glue or core differs from core.js; not replaced')
    names = re.findall(r"dynamicLibraries:\['([a-z0-9]+)\.wasm'\]", w[cut:])
    sides = re.findall(r"data:application/wasm;base64,([A-Za-z0-9+/=]+)", w[cut:])
    for name, b64 in zip(names, sides):
        f = out / 'engines' / f'{name}.js'
        body = 'window.CDP_ENGINE=window.CDP_ENGINE||{};\n' + js_assign(f"CDP_ENGINE['{name}.wasm']", b64)
        if f.exists() and f.read_text() != body:
            print(f'WARNING {page}: side module {name}.wasm differs from the extracted copy')
        f.write_text(body)
    m = re.search(r'<dialog id="manual" class="help">(.*?)</dialog>', t, re.S)
    inner = re.sub(r'^<button onclick="this.parentElement.close\(\)">Close manual</button>', '', m.group(1))
    key = page.lower()
    (out / 'manual' / f'{key}.js').write_text(
        'window.CDP_MANUAL=window.CDP_MANUAL||{};\n' + js_assign(f"CDP_MANUAL['{key}']", inner), encoding='utf-8')
    print(page, 'side modules:', names, 'manual', len(inner), 'chars')
