#!/usr/bin/env python3
"""Local web server for the editor pages, with browser caching turned off.

Usage (from the repository root):  python3 library/tools/serve.py [port]
Then open http://localhost:8000/ : it shows the index page (library/index.html), which lists every page
grouped by CDP family. A single page opens directly, for example http://localhost:8000/library/Loop.html.

/library/pages.json lists every *.html page in library/ with its title, its optional
<meta name="cdp-family"> tag and the first heading of its CDP manual (cdp-lib/manual/<key>.js). The index
page needs only this one file, so it opens without reading every page and manual. The list is kept in
memory and rebuilt only when a page or manual file is added, removed or changed, so new pages appear
without any hand edit.

`python3 -m http.server` lets Safari keep an old cdp-lib.js in its memory cache after you switch
branches or pull; a page whose definition needs a newer cdp-lib.js then stays blank. This server sends
Cache-Control: no-store, so every reload reads the files on disk.
"""
import http.server, sys, functools, os, json, glob, re, html, threading

LIBRARY = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
MANUALS = os.path.join(LIBRARY, 'cdp-lib', 'manual')
_cache = {'stamp': None, 'body': b''}
_lock = threading.Lock()

def _read(path):
    with open(path, encoding='utf-8', errors='replace') as f:
        return f.read()

def _manual_heading(key):
    """First <h2> of cdp-lib/manual/<key>.js as plain text, or ''."""
    path = os.path.join(MANUALS, key + '.js')
    if not os.path.isfile(path):
        return ''
    m = re.search(r'CDP_MANUAL(?:\[[^\]]*\]|\.\w+)\s*=\s*(".*")\s*;?\s*$', _read(path), re.S)
    try:
        text = json.loads(m.group(1)) if m else ''
    except ValueError:
        return ''
    h2 = re.search(r'<h2[^>]*>(.*?)</h2>', text, re.S | re.I)
    return ' '.join(html.unescape(re.sub(r'<[^>]+>', '', h2.group(1))).split()) if h2 else ''

def _page_entry(path):
    name = os.path.basename(path)[:-5]
    text = _read(path)
    title = re.search(r'<title>([^<]*)</title>', text, re.I)
    meta = re.search(r'<meta\s+name=["\']cdp-family["\']\s+content=["\']([^"\']+)["\']', text, re.I)
    man = re.search(r'cdp-lib/manual/([A-Za-z0-9_-]+)\.js', text)
    return {
        'file': name + '.html', 'name': name,
        'title': re.sub(r'\s*·\s*CDP Toolbox\s*$', '', html.unescape(title.group(1))).strip() if title else name,
        'family': meta.group(1).strip().upper() if meta else None,
        'heading': _manual_heading(man.group(1)) if man else '',
    }

def pages_json():
    """The page list for the index, rebuilt only when a page or manual file changes."""
    files = sorted(f for f in glob.glob(os.path.join(LIBRARY, '*.html')) if os.path.basename(f) != 'index.html')
    watched = files + sorted(glob.glob(os.path.join(MANUALS, '*.js')))
    stamp = tuple((f, os.stat(f).st_mtime_ns) for f in watched)
    with _lock:
        if stamp != _cache['stamp']:
            _cache['body'] = json.dumps([_page_entry(f) for f in files], ensure_ascii=False).encode('utf-8')
            _cache['stamp'] = stamp
        return _cache['body']

class NoCache(http.server.SimpleHTTPRequestHandler):
    def do_GET(self):
        path = self.path.split('?', 1)[0]
        if path in ('/', '/index.html'):
            self.send_response(302)
            self.send_header('Location', '/library/')
            self.end_headers()
            return
        if path == '/library/pages.json':
            body = pages_json()
            self.send_response(200)
            self.send_header('Content-Type', 'application/json; charset=utf-8')
            self.send_header('Content-Length', str(len(body)))
            self.end_headers()
            self.wfile.write(body)
            return
        super().do_GET()

    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()

port = int(sys.argv[1]) if len(sys.argv) > 1 else 8000
root = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
handler = functools.partial(NoCache, directory=root)
print(f'Serving {root}. Open http://localhost:{port}/ for the index (no caching). Ctrl+C stops.')
http.server.ThreadingHTTPServer(('', port), handler).serve_forever()
