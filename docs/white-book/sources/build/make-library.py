#!/usr/bin/env python3
"""Builds the commented library volume (Word) from the source files in library/cdp-lib.

  pip install python-docx ; LibreOffice and poppler (pdftotext) for the page numbers of the contents
  python3 docs/white-book/sources/build/make-library.py [output.docx] [copy.pdf]

Comments that stand on their own lines become text; code lines stay code. No line of code is left out: the script checks
this at the end.
"""
import re, sys
from pathlib import Path
from docx import Document
from docx.shared import Cm, Pt
sys.path.insert(0, str(Path(__file__).parent))
import docx_tools as T

ROOT = Path(__file__).resolve().parents[4]; LIB = ROOT / 'library/cdp-lib'
FILES = [('cdp-lib.js', 'The shared library'), ('maquette.js', 'The mixfile editor (maquette)'), ('texture.js', 'The texture editor'), ('theme.js', 'Dark and light mode'), ('cdp-lib.css', 'The style sheet')]
INTRO = (Path(__file__).parent / 'library-intro.md').read_text(encoding='utf-8')
CSS = '''The source file puts many rules on one line. Here each rule has its own line; nothing else is changed. The first rule (`:root`) holds all the colours as variables, so that dark mode only has to replace them. The rules that follow it set the general page: text, header, buttons, sections, plots, players and tables. After them come the rules of single modules, in the order in which the modules were added. The dark theme is the last block.'''
MARK = re.compile(r'^(\s*)// (-{3,})\s*(.+?)\s*$')
kept = []


def comment_text(group):
    """Consecutive // lines as one paragraph. A group with indented lines (lists, formats) keeps its own line breaks."""
    lines = [re.sub(r'^//\s?', '', t).rstrip() for t in group]
    if any(l.startswith('  ') for l in lines): return '\n'.join(re.sub(r'^ +', lambda m: '\u00a0' * len(m[0]), l) for l in lines), True
    return re.sub(r' ?\n\n ?', '\n', ' '.join(l.strip() or '\n\n' for l in lines)), False


def code_line(doc, line):
    depth = len(line) - len(line.lstrip()); p = doc.add_paragraph(style='Code Line'); body = line.strip(); f = p.paragraph_format
    f.left_indent, f.first_line_indent = Cm(.5 + min(depth, 24) * .15), Cm(-.5)
    m = re.search(r'(?<=[;{},)(\]])\s+// (?![^\'"`]*[\'"`]\s*[;,)])[^\'"`]*$', body)     # a comment at the end of a code line
    p.add_run(body[:m.start()] if m else body)
    if m: r = p.add_run(body[m.start():]); r.font.color.rgb = T.GREEN
    return p


def section(doc, name, title):
    src = (LIB / name).read_text(encoding='utf-8').rstrip().split('\n'); doc.add_heading(name + ' · ' + title, 1)
    if name.endswith('.css'): md(doc, CSS)
    group, group_indent, block = [], 0, False
    def flush():
        nonlocal group
        if group:
            text, table = comment_text(group); p = doc.add_paragraph(text, style='Code Comment')
            if table: p.runs[0].font.size = Pt(9)
            p.paragraph_format.left_indent = Cm(.3 + min(group_indent, 24) * .15); group = []
    gap = False
    for no, line in enumerate(src, 1):
        kept.append(line.strip()); m = MARK.match(line)
        if m and not block:
            flush(); top = len(m[2]) > 40; t = re.sub(r'^MODULE: ', '', m[3])
            if len(t) > 95 and '. ' in t: t, rest = t.split('. ', 1)
            else: rest = ''
            long = len(t) > 100
            if long: t, rest = (t.split(':', 1)[0], t) if ':' in t[:90] else (t[:90].rsplit(' ', 1)[0] + ' …', t)
            h = doc.add_heading(t[0].upper() + t[1:], 2 if top and not m[1] else 3)
            q = doc.add_paragraph(name + ', line ' + str(no), style='Caption Text'); q.paragraph_format.keep_with_next = True
            if rest: doc.add_paragraph(rest, style='Code Comment')
            gap = False; continue
        s = line.strip()
        if name.endswith('.js') and no == 1 and s.startswith('/*'): block = True
        if name.endswith('.css') and s.startswith('/*') and (s.endswith('*/') or '*/' not in s): block = True
        if block:
            group.append('//' + ' ' + re.sub(r'^\s*/?\*+/?\s?|\s*\*/$', '', line if line.startswith(' *') else s)); group_indent = 0
            if '*/' in s: block = False; flush()
            continue
        if s.startswith('//'):
            ind = len(line) - len(line.lstrip())
            if group and ind != group_indent: flush()
            group.append(s); group_indent = ind; continue
        flush()
        if not s: gap = True; continue
        rules = re.findall(r'[^{}]*\{[^{}]*\}|[^{}]+\{|\}|[^{}]+$', s) if name.endswith('.css') else [line]      # one CSS rule per line
        p = [code_line(doc, r) for r in rules if r.strip()][0]
        if gap: p.paragraph_format.space_before = Pt(5); gap = False
    flush()


def md(doc, text):
    """The small part of Markdown used by library-intro.md: headings, paragraphs, lists and one kind of table."""
    for part in re.split(r'\n\s*\n', text.strip()):
        if part.startswith('#'): n = len(part.split()[0]); doc.add_heading(part[n + 1:], n)
        elif part.startswith('|'):
            rows = [[c.strip() for c in r.strip('|').split('|')] for r in part.split('\n') if not re.match(r'^\|[-| ]+$', r)]
            t = doc.add_table(0, len(rows[0]), style='Table Grid')
            for i, r in enumerate(rows):
                for c, v in zip(t.add_row().cells, r): c.paragraphs[0].style = 'Table Text'; rich(c.paragraphs[0], v, i == 0)
            doc.add_paragraph()
        elif part.startswith('- '):
            for l in re.split(r'\n(?=- )', part): rich(doc.add_paragraph(style='List Bullet'), ' '.join(l[2:].split()))
        else: rich(doc.add_paragraph(), ' '.join(part.split()))


def rich(p, text, bold=False):
    for i, bit in enumerate(re.split(r'(`[^`]+`|\*\*[^*]+\*\*)', text)):
        if not bit: continue
        r = p.add_run(bit.strip('`') if bit[0] == '`' else bit.strip('*') if bit.startswith('**') else bit); r.bold = bold or bit.startswith('**')
        if bit[0] == '`': r.font.name = T.MONO; r.font.size = Pt(9.5)


def build(pages):
    kept.clear(); doc = Document(); T.setup(doc, 'CDP Frontend · Commented library')
    doc.add_paragraph('CDP Frontend', style='Front Title'); doc.add_paragraph('Commented library', style='Front Text'); doc.add_paragraph('Version 1 · 23 December 2026 · RaToX', style='Front Text')
    p = doc.add_paragraph('Contents'); p.runs[0].bold = True; p.runs[0].font.size = Pt(18); p.paragraph_format.page_break_before = True
    anchor = doc.add_paragraph()
    md(doc, INTRO)
    for f in FILES: section(doc, *f)
    # Check: every source line is in the document.
    want = [l.strip() for n, _ in FILES for l in (LIB / n).read_text(encoding='utf-8').rstrip().split('\n')]
    assert kept == want
    have = {re.sub(r'\s+', '', x.text) for x in doc.paragraphs if x.style.name == 'Code Line'}
    for n, _ in FILES:
        for l in (LIB / n).read_text(encoding='utf-8').split('\n'):
            s = l.strip()
            if s and not re.match(r'//|/\*|\*', s) and re.sub(r'\s+', '', s) not in have and not n.endswith('.css'): raise SystemExit(n + ': line missing: ' + s[:90])
    T.contents(doc, anchor, pages); return doc


out = sys.argv[1] if len(sys.argv) > 1 else ROOT / 'docs/white-book/sources/out/CDP-Frontend-commented-library.docx'
T.finish(build, out, sys.argv[2] if len(sys.argv) > 2 else None)
