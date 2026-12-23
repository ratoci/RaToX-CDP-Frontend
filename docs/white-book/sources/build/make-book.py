#!/usr/bin/env python3
"""Builds the white book (Word) from chapters/, appendices/, data/, figures/ and the repository itself.

  pip install python-docx pillow ; LibreOffice and poppler (pdftotext) for the page numbers of the contents
  python3 docs/white-book/sources/build/make-book.py [output.docx] [copy.pdf]

The chapters are Markdown. A line {{…}} is replaced:
  {{file:path}}              the whole file as code            {{lines:path:a:b}}        lines a to b
  {{section:path:Heading}}   a section of a Markdown file      {{section:path:TABLE}}    its first table
  {{keys}}                   the parts of a definition         {{fig:name.png:caption}}  a picture from figures/, {{fig:name.png|12:caption}} at most 12 cm wide
  {{part:Title:Text}}        a page that opens a part of the book
A link [](#Title) becomes the number and title of that chapter or appendix, and leads to it.
"""
import difflib, json, re, sys
from pathlib import Path
from docx import Document
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Cm, Pt
from docx.table import _Cell as Cell
from PIL import Image
sys.path.insert(0, str(Path(__file__).parent))
import docx_tools as T

HERE = Path(__file__).resolve().parents[1]; ROOT = HERE.parents[2]
read = lambda p: Path(p).read_text(encoding='utf-8')
small = [False]                    # appendices: 9.5 pt text
figures = [0]
LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
REFERENCE = ['The pages', 'The parts of a definition', 'Parts of the shared library', 'Catalogue of the interface modules', 'The fault register', 'The two bug lists', 'The versions of the note roll', 'The pull requests']
chapters = sorted((HERE / 'chapters').glob('*.md'))
titles = lambda text: [m for m in re.findall(r'^# (.+)$', re.sub(r'^```.*?^```', '', text, flags=re.M | re.S), re.M)]
# Number and bookmark of every chapter and appendix: title -> (number as printed in the heading, words of a reference, bookmark).
PLACES = {}
for t in [t for f in chapters for t in titles(read(f))]: n = len(PLACES) + 1; PLACES[t] = ('%d  ' % n, 'chapter %d, “%s”' % (n, t), 'place%02d' % n)
for a, t in zip(LETTERS, REFERENCE + titles(read(HERE / 'appendices/end.md'))): PLACES[t] = ('Appendix %s. ' % a, 'Appendix %s, “%s”' % (a, t), 'place' + a)
parts = [0]


def trim(doc):
    """Drops the empty line after a table when a new page follows; it could end up alone on a page."""
    if doc.paragraphs and not doc.paragraphs[-1].text and doc.paragraphs[-1]._p.getprevious().tag == qn('w:tbl'): doc.paragraphs[-1]._p.getparent().remove(doc.paragraphs[-1]._p)


def chapter(doc, title):
    """A numbered chapter or appendix heading, with the bookmark that references lead to."""
    trim(doc); number, _, mark = PLACES[title]; h = doc.add_heading(number + title, 1); a, b = OxmlElement('w:bookmarkStart'), OxmlElement('w:bookmarkEnd')
    i = str(100 + list(PLACES).index(title)); a.set(qn('w:id'), i); a.set(qn('w:name'), mark); b.set(qn('w:id'), i); h._p.find(qn('w:r')).addprevious(a); h._p.append(b)


def part(doc, title, text):
    trim(doc); parts[0] += 1; n = ['I', 'II', 'III', 'IV'][parts[0] - 1] if parts[0] < 5 else ''
    doc.add_paragraph('Part %s. %s' % (n, title) if n else title, style='Part Title'); doc.add_paragraph(text, style='Front Text')


# ---------------------------------------------------------------- Markdown to Word
TOKEN = re.compile(r'(``[^`]+``|`[^`]+`|\*\*.+?\*\*|(?<![\w*])\*[^*\s][^*]*\*(?![\w*])|\[[^\]]+\]\([^)\s]+\)|\[\]\(#[^)]+\))')

def link(p, text, url):
    a = OxmlElement('w:hyperlink')
    if url[0] == '#': a.set(qn('w:anchor'), url[1:])
    else: a.set(qn('r:id'), p.part.relate_to(url, 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/hyperlink', is_external=True))
    r = p.add_run(text); r.font.color.rgb = T.BLUE; r.font.underline = url[0] != '#'; a.append(r._r); p._p.append(a); return r


def rich(p, text, bold=False, size=None):
    for bit in TOKEN.split(text):
        if not bit: continue
        clean = lambda s: re.sub(r'\\([\\`*_{}\[\]()#+.!|<>~-])', r'\1', s)
        if bit.startswith('[](#'): _, words, mark = PLACES[bit[4:-1]]; r = link(p, words, '#' + mark); continue
        m = re.fullmatch(r'\[([^\]]+)\]\(([^)\s]+)\)', bit)
        if m:
            t = m[1].strip('`')
            r = link(p, t, m[2]) if m[2].startswith('http') else p.add_run(t)
        elif bit[0] == '`' and len(bit) > 2: r = p.add_run(bit.strip('`')); r.font.name = T.MONO; r.font.size = Pt((size or 11) - 1.5)
        elif bit.startswith('**') and len(bit) > 4:
            rich(p, bit[2:-2], True, size); continue
        elif bit[0] == '*' and len(bit) > 2 and TOKEN.fullmatch(bit): r = p.add_run(clean(bit[1:-1])); r.italic = True
        else: r = p.add_run(clean(bit))
        if bold: r.bold = True
        if size and r.font.size is None: r.font.size = Pt(size)


def para(doc, text, style=None, size=None):
    p = doc.add_paragraph(style=style); rich(p, text, size=size or (9.5 if small[0] else None))
    if small[0]: p.paragraph_format.space_after = Pt(4); p.paragraph_format.line_spacing = 1.0
    return p


def cells(row): return [c.strip().replace('\\|', '|') for c in re.split(r'(?<!\\)\|', row.strip().strip('|'))]


def margins(t):
    m = OxmlElement('w:tblCellMar')
    for side, v in (('top', 45), ('left', 90), ('bottom', 30), ('right', 90)): x = OxmlElement('w:' + side); x.set(qn('w:w'), str(v)); x.set(qn('w:type'), 'dxa'); m.append(x)
    t._tbl.tblPr.append(m)


def table(doc, rows, widths=None, size=None):
    n = len(rows[0]); t = doc.add_table(len(rows), n, style='Table Grid'); t.autofit = False; margins(t); size = size or (8.5 if small[0] else 9.5)
    if not widths:                                                             # widths follow the amount of text
        # a column is never narrower than its longest unbreakable word
        plain = lambda s: re.sub(r'\]\([^)]*\)|[*`\[]', '', s)
        word = [max(max((len(w) for w in re.split(r'[\s/]+', plain(r[i]))), default=1) for r in rows if i < len(r)) for i in range(n)]
        text = [min(80, max(6, sum(min(len(plain(r[i])), 160) for r in rows if i < len(r)) / len(rows))) for i in range(n)]
        low = [min(w * .0212 * size + .5, 16 / n * 1.3) for w in word]; rest = max(0, 16 - sum(low)); widths = [l + rest * x / sum(text) for l, x in zip(low, text)]
        widths = [w * 16 / sum(widths) for w in widths]
    grid = t._tbl.tblGrid
    for g, w in zip(grid.findall(qn('w:gridCol')), widths): g.set(qn('w:w'), str(int(w * 567)))
    for i, (tr, row) in enumerate(zip(t._tbl.tr_lst, rows)):
        pr = tr.get_or_add_trPr(); x = OxmlElement('w:cantSplit')
        if max(map(len, row)) < 900: pr.append(x)
        if i == 0: pr.append(OxmlElement('w:tblHeader'))
        for tc, w, v in zip(tr.tc_lst, widths, row + [''] * n):
            tc.width = Cm(w); p = Cell(tc, t).paragraphs[0]; p.style = 'Table Text'
            for k, part in enumerate(re.split(r'<br\s*/?>', v)):
                if k: p.add_run().add_break()
                rich(p, part, i == 0, size)
            if i == 0: s = OxmlElement('w:shd'); s.set(qn('w:val'), 'clear'); s.set(qn('w:fill'), 'E6EEE9'); tc.get_or_add_tcPr().append(s)
    q = doc.add_paragraph(); q.paragraph_format.space_after = Pt(0); q.paragraph_format.line_spacing = Pt(8)


def code(doc, text):
    lines = text.rstrip('\n').split('\n')
    for i, l in enumerate(lines):
        p = doc.add_paragraph(style='Code Line'); f = p.paragraph_format; d = len(l) - len(l.lstrip(' '))
        f.left_indent, f.first_line_indent = Cm(.5 + min(d, 30) * .16), Cm(-.3); T.shade(p, 'F4F6F3')
        s = l.strip(); r = p.add_run(s); r.font.size = Pt(8 if small[0] else 8.5)
        if s.startswith(('//', '#')): r.font.color.rgb = T.GREEN
        if len(lines) < 9 and i < len(lines) - 1: f.keep_with_next = True
    if lines: p.paragraph_format.space_after = Pt(9)


def picture(doc, name, caption):
    name, _, most = name.partition('|'); f = HERE / 'figures' / name; w, h = Image.open(f).size; width = min(float(most or 16), 17.5 * w / h); figures[0] += 1
    p = doc.add_paragraph(); p.alignment = 1; p.paragraph_format.keep_with_next = True; p.paragraph_format.space_before = Pt(4); p.paragraph_format.space_after = Pt(3)
    p.add_run().add_picture(str(f), width=Cm(width)); d = p._p.find('.//' + qn('wp:docPr')); d.set('descr', caption); d.set('name', name)
    c = doc.add_paragraph('Figure %d. ' % figures[0] + caption, style='Caption Text'); c.alignment = 1


def special(doc, text, shift):
    kind, _, rest = text.partition(':')
    if kind == 'file': caption(doc, rest); code(doc, read(ROOT / rest))
    elif kind == 'lines': f, a, b = rest.split(':'); caption(doc, f + ', lines ' + a + ' to ' + b); code(doc, '\n'.join(read(ROOT / f).split('\n')[int(a) - 1:int(b)]))
    elif kind == 'fig': picture(doc, *rest.split(':', 1))
    elif kind == 'keys': table(doc, [['Part', 'Meaning']] + [['`' + k + '`', v] for k, v in json.loads(read(HERE / 'build/keys.json')).items()])
    elif kind == 'section':
        f, name = rest.split(':'); src = read(ROOT / f)
        if name == 'TABLE': md(doc, re.search(r'(?:^\|.*\n?)+', src, re.M)[0], shift)
        else: md(doc, re.search(r'^## ' + re.escape(name) + r'\n(.*?)(?=^## |\Z)', src, re.M | re.S)[1], shift + 1)
    elif kind == 'part': part(doc, *rest.split(':', 1))
    else: raise SystemExit('unknown: ' + text)


def caption(doc, text): p = doc.add_paragraph(text, style='Caption Text'); p.paragraph_format.space_after = Pt(3); p.paragraph_format.keep_with_next = True


def md(doc, text, shift=0, level=None):
    """shift: how many levels the headings go down. level: a function (depth, title) that decides the level itself."""
    L = text.split('\n'); i = 0; counter = 0
    while i < len(L):
        l = L[i]
        if not l.strip(): i += 1; continue
        m = re.match(r'(#{1,6}) +(.*)', l)
        if m:
            if len(m[1]) + shift == 1 and not level: chapter(doc, m[2]); i += 1; continue
            n = level(len(m[1]), m[2]) if level else min(len(m[1]) + shift, 4); h = doc.add_heading('', n); rich(h, re.sub(r'[`*]', '', m[2])); i += 1; counter = 0; continue
        if l.startswith('{{'): special(doc, l.strip()[2:-2], shift); i += 1; continue
        if l.startswith('```'):
            j = i + 1
            while not L[j].startswith('```'): j += 1
            code(doc, '\n'.join(L[i + 1:j])); i = j + 1; continue
        if l.startswith('|'):
            rows = []
            while i < len(L) and L[i].startswith('|'):
                if not re.fullmatch(r'\|[\s:|-]+', L[i].strip()): rows.append(cells(L[i]))
                i += 1
            table(doc, rows); continue
        m = re.match(r'(\s*)([-*]|\d+\.) +(.*)', l)
        if m:
            body = [m[3]]; i += 1
            while i < len(L) and L[i].strip() and not re.match(r'\s*([-*]|\d+\.) |[#|`{]', L[i]): body.append(L[i].strip()); i += 1
            deep = len(m[1]) >= 2; p = para(doc, ' '.join(body), None if m[2][0].isdigit() else 'List Bullet 2' if deep else 'List Bullet'); p.paragraph_format.space_after = Pt(3)
            if m[2][0].isdigit():                                              # typed numbers, so each list starts where it should
                p.paragraph_format.left_indent, p.paragraph_format.first_line_indent = Cm(1.6 if deep else .8), Cm(-.8); p.paragraph_format.tab_stops.add_tab_stop(Cm(1.6 if deep else .8))
                r = OxmlElement('w:r'); t = OxmlElement('w:t'); t.text = m[2]; r.append(t); r.append(OxmlElement('w:tab')); p._p.insert(1 if p._p.pPr is not None else 0, r)
                if small[0]: q = OxmlElement('w:rPr'); z = OxmlElement('w:sz'); z.set(qn('w:val'), '19'); q.append(z); r.insert(0, q)
            continue
        body = []
        while i < len(L) and L[i].strip() and not re.match(r'#{1,6} |\||```|\{\{|\s*([-*]|\d+\.) ', L[i]): body.append(L[i].strip().lstrip('> ')); i += 1
        if not body: body = [l]; i += 1
        para(doc, ' '.join(body))


# ---------------------------------------------------------------- Appendices made from the repository
def pages(doc):
    data = json.loads(read(HERE / 'data/pages.json')); index = read(ROOT / 'library/index.html'); fam = {}
    for p in data: fam.setdefault(p['family'], []).append(p)
    chapter(doc, 'The pages')
    para(doc, 'All %d pages, by family in alphabetical order. "Modes" is the number of modes offered on the page, 1 if the process has none. "Controls" counts the parameters, with those that can be drawn as curves in brackets. The text is the first sentence shown on the page.' % len(data))
    for f in sorted(fam):
        doc.add_heading('%s (%d)' % (f, len(fam[f])), 3)
        rows = [['Page', 'Command', 'Modes', 'Controls', 'What it does']]
        for p in sorted(fam[f], key=lambda p: p['name'].lower()):
            first = re.split(r'(?<=[.!?])\s+(?=[A-Z])', p.get('intro') or '')[0]
            rows.append([p['name'], '`' + (p.get('command') or '').strip() + '`' if p.get('command') else '', str(p.get('modes') or 1), str(p['params']) + (' (%d)' % p['curves'] if p['curves'] else '') if p.get('params') else '', first])
        table(doc, rows, [3.1, 3.9, 1.5, 1.7, 5.8], 8.5)


def functions(doc):
    """Reference of the shared code: every marked part with the text that explains it and the public names it defines."""
    chapter(doc, 'Parts of the shared library')
    para(doc, 'The parts of the shared code in the order of the files, with the comment that opens each part and the public names it defines. The code itself, with a comment on every block, is in the companion volume "Commented library".')
    for name in ('cdp-lib.js', 'maquette.js', 'texture.js'):
        doc.add_heading(name, 2); L = read(ROOT / 'library/cdp-lib' / name).split('\n')
        marks = [i for i, l in enumerate(L) if re.match(r'\s*// -{3,} *\S', l)] + [len(L)]
        for a, b in zip(marks, marks[1:]):
            t = re.sub(r'^\s*// -+ *(MODULE: )?', '', L[a]).strip(); extra = []
            if len(t) > 80 and re.search(r'[.:] ', t): t, x = re.split(r'(?<=[.:]) ', t, maxsplit=1); extra = [x]; t = t.rstrip('.:')
            j = a + 1
            while j < b and L[j].strip().startswith('//'): extra.append(re.sub(r'^\s*//\s?', '', L[j]).strip()); j += 1
            names = list(dict.fromkeys(re.findall(r'^\s*(CDP\.[\w.]+)\s*=(?!=)', '\n'.join(L[a:b]), re.M)))
            h = doc.add_heading(t[0].upper() + t[1:], 4); 
            text = ' '.join(x for x in extra if x) or first_comment(L[j:b])
            if text: para(doc, re.sub(r'([*_])', r'\\\1', text) if '*' in text and text.count('*') % 2 else text)
            p = para(doc, 'Lines %d to %d.' % (a + 1, b) + (' Defines ' + ', '.join('`' + n + '`' for n in names[:14]) + ('.' if len(names) < 15 else ' and %d more.' % (len(names) - 14)) if names else ''), 'Caption Text')
            for r in p.runs: r.font.size = Pt(8.5)


def first_comment(L):
    out = []
    for l in L[:12]:
        s = l.strip()
        if s.startswith('//'): out.append(s.lstrip('/ '))
        elif out: break
    return ' '.join(out)


def catalogue(doc, src):
    """The two tables of the working document, joined: what the module does, and how a definition uses it."""
    named = {}
    for r in re.search(r'^## Named modules\n(.*?)^## ', src, re.M | re.S)[1].split('\n'):
        if r.startswith('| **') or r.startswith('| <'): c = cells(r); named[c[0]] = c[1:]
    use = {}
    for r in re.search(r'^## Using a module in a definition\n(.*?)^### ', src, re.M | re.S)[1].split('\n'):
        if r.startswith('| **'): c = cells(r); use[c[0]] = c[1:]
    chapter(doc, 'Catalogue of the interface modules')
    para(doc, 'For each module: what it shows and how it is handled, then how a definition uses it. The text comes from the working document `docs/CDP-interface-modules.md`, which also lists the processes that use each module.')
    key = lambda s: re.sub(r'[*`]', '', s)
    for k in list(named) + [k for k in use if k not in named]:
        doc.add_heading(re.sub(r'[*`]', '', k), 4)
        if k in named: para(doc, named[k][0] if len(named[k]) < 3 else named[k][1])
        if k in use: para(doc, 'Where: ' + use[k][0] + '. In a definition: ' + use[k][1])
        elif len(named.get(k, [])) >= 3: para(doc, 'Where: ' + named[k][0])
    return len(named), len(use)


def register(doc, src):
    chapter(doc, 'The fault register')
    para(doc, 'The complete register as it stood on 23 December 2026, copied from `docs/CDP-interface-modules.md`. It is a working document: entries were written at different times, by different authors and in different detail. Later entries can correct earlier ones. An entry says that something was observed, not that it is an error of CDP. The number is the search key.')
    body = src[src.index('## Frontend bug report'):]
    def level(n, title): return 4 if re.match(r'[A-Z0-9]+(?:-[A-Z]+)*-\d+', title) else 3
    md(doc, body, level=level)


def keys(doc):
    chapter(doc, 'The parts of a definition')
    para(doc, 'Every name that a definition can contain, as the shared library reads it. A definition uses only the parts it needs.'); special(doc, 'keys', 0)


def bugs(doc):
    chapter(doc, 'The two bug lists')
    para(doc, 'The lists as they stood on 23 December 2026, one for each project. They had not been reviewed by RaToX or sent to the authors at that time. [](#The faults) explains how they were made.')
    for f, title in (('cdp-wasm-bug-list.md', 'List 1. cdp-wasm'), ('CDP8-bug-list.md', 'List 2. The CDP8 programs')):
        doc.add_heading(title, 2); md(doc, re.sub(r'^# .*\n+(?:Dec \d+, 2026.*\n+)?', '', read(ROOT / 'docs/bug-lists' / f)), 1)


def rolls(doc):
    chapter(doc, 'The versions of the note roll'); md(doc, read(HERE / 'appendices/roll-intro.md')); R = ROOT / 'archive/roll-versions'
    for s in json.loads(read(HERE / 'appendices/roll-steps.json')):
        doc.add_heading(s['title'], 2); para(doc, s['text'])
        for l in list(difflib.unified_diff(read(R / s['from']).split('\n'), read(R / s['to']).split('\n'), lineterm='', n=0))[2:]:
            p = doc.add_paragraph(style='Code Line'); f = p.paragraph_format
            if l.startswith('@@'):
                p.add_run('Line ' + re.search(r'\+(\d+)', l)[1]).bold = True; f.space_before = Pt(5); f.keep_with_next = True; continue
            b = l[1:].strip(); f.left_indent, f.first_line_indent = Cm(.5), Cm(-.5); r = p.add_run(l[0] + ' ' + b); r.font.size = Pt(8); r.font.color.rgb = T.INK if l[0] == '+' else T.GREY
            if not b: p._p.getparent().remove(p._p)


def pulls(doc):
    chapter(doc, 'The pull requests')
    para(doc, 'Every change to the repository went through a pull request. The list shows the course of the work. "Closed" means that the change was replaced or taken over by another one.')
    rows = [['No.', 'Title', 'Opened', 'Merged']]
    for l in read(HERE / 'data/pulls.tsv').rstrip('\n').split('\n'): n, t, o, m, s = l.split('\t'); rows.append([n, t.replace('*', '\\*'), o, m or ('open' if s == 'open' else 'closed')])
    table(doc, rows, [1.1, 10.3, 2.3, 2.3], 8.5)


def build(pages_):
    figures[0] = parts[0] = 0; small[0] = False; doc = Document(); T.setup(doc, 'CDP Frontend · White book')
    for n in ('List Bullet', 'List Bullet 2'): doc.styles[n].paragraph_format.space_after = Pt(3)
    doc.add_paragraph('CDP Frontend', style='Front Title'); doc.add_paragraph('White book', style='Front Text'); doc.add_paragraph('The browser frontend for the Composers Desktop Project: story, principles, structure, interfaces, faults, and how to repeat the work', style='Front Text'); doc.add_paragraph('Version 1 · 23 December 2026 · RaToX', style='Front Text')
    p = doc.add_paragraph('Contents'); p.runs[0].bold = True; p.runs[0].font.size = Pt(18); p.paragraph_format.page_break_before = True
    anchor = doc.add_paragraph()
    for f in chapters: md(doc, read(f))
    part(doc, 'Reference', 'Lists and tables to look things up in: the pages and their commands, the parts of the code, the complete fault register, the bug lists, a glossary and the credits.')
    small[0] = True; src = read(ROOT / 'docs/CDP-interface-modules.md')
    pages(doc); keys(doc); functions(doc); catalogue(doc, src); register(doc, src); bugs(doc); rolls(doc); pulls(doc); md(doc, read(HERE / 'appendices/end.md'))
    T.contents(doc, anchor, pages_); return doc


out = sys.argv[1] if len(sys.argv) > 1 else HERE / 'out/CDP-Frontend-white-book.docx'
T.finish(build, out, sys.argv[2] if len(sys.argv) > 2 else None)
