"""Shared Word helpers for the white book and the library volume: page, styles, header, footer and a contents list whose
page numbers are taken from a LibreOffice rendering (Word can update it later with F9)."""
import json, re, subprocess, tempfile
from pathlib import Path
from docx import Document
from docx.enum.style import WD_STYLE_TYPE
from docx.enum.text import WD_ALIGN_PARAGRAPH, WD_TAB_ALIGNMENT, WD_TAB_LEADER
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Cm, Pt, RGBColor

INK, GREEN, BLUE, GREY = RGBColor(0x17, 0x2d, 0x31), RGBColor(0x2f, 0x5a, 0x47), RGBColor(0x2b, 0x5c, 0x78), RGBColor(0x5b, 0x68, 0x66)
BODY, MONO = 'Calibri', 'Courier New'


def font(style, name, size=None, color=None, bold=None, italic=None):
    f = style.font; f.name = name
    fonts = style.element.get_or_add_rPr().get_or_add_rFonts()
    for a in ('w:ascii', 'w:hAnsi', 'w:cs', 'w:eastAsia'): fonts.set(qn(a), name)
    for a in ('w:asciiTheme', 'w:hAnsiTheme', 'w:cstheme', 'w:eastAsiaTheme'):
        if fonts.get(qn(a)) is not None: del fonts.attrib[qn(a)]
    if size: f.size = Pt(size)
    if color is not None: f.color.rgb = color
    if bold is not None: f.bold = bold
    if italic is not None: f.italic = italic


def shade(style_or_par, fill):
    p = style_or_par.element.get_or_add_pPr() if hasattr(style_or_par, 'element') else style_or_par._p.get_or_add_pPr()
    s = OxmlElement('w:shd'); s.set(qn('w:val'), 'clear'); s.set(qn('w:color'), 'auto'); s.set(qn('w:fill'), fill); p.append(s)


def left_bar(style, color='7FA08F'):
    p = style.element.get_or_add_pPr(); b = OxmlElement('w:pBdr'); l = OxmlElement('w:left')
    for k, v in (('val', 'single'), ('sz', '12'), ('space', '6'), ('color', color)): l.set(qn('w:' + k), v)
    b.append(l); p.append(b)


def setup(doc, title, author='RaToX'):
    """A4, margins 2.5 cm, Calibri 11 pt, headings, code, comment and table styles."""
    s = doc.sections[0]
    s.page_width, s.page_height = Cm(21), Cm(29.7)
    s.left_margin = s.right_margin = s.top_margin = s.bottom_margin = Cm(2.5)
    st = doc.styles
    font(st['Normal'], BODY, 11, INK); st['Normal'].paragraph_format.space_after = Pt(7); st['Normal'].paragraph_format.line_spacing = 1.12
    for n, size, before, after, color in ((1, 22, 0, 12, INK), (2, 15, 18, 6, GREEN), (3, 12.5, 12, 4, BLUE), (4, 11, 9, 3, INK)):
        h = st['Heading %d' % n]; font(h, BODY, size, color, True, False)
        h.paragraph_format.space_before, h.paragraph_format.space_after, h.paragraph_format.keep_with_next = Pt(before), Pt(after), True
    st['Heading 1'].paragraph_format.page_break_before = True
    def add(name, base='Normal'):
        try: return st[name]
        except KeyError: x = st.add_style(name, WD_STYLE_TYPE.PARAGRAPH); x.base_style = st[base]; return x
    c = add('Code Line'); font(c, MONO, 8.5, INK); c.paragraph_format.space_after = Pt(0); c.paragraph_format.line_spacing = 1.0
    c = add('Code Comment'); font(c, BODY, 11, GREEN); c.paragraph_format.space_before, c.paragraph_format.space_after = Pt(6), Pt(3); c.paragraph_format.line_spacing = 1.0; c.paragraph_format.keep_with_next = True; left_bar(c)
    c = add('Table Text'); font(c, BODY, 9.5, INK); c.paragraph_format.space_after = Pt(1); c.paragraph_format.line_spacing = 1.0
    c = add('Caption Text'); font(c, BODY, 9.5, GREY); c.paragraph_format.space_after = Pt(8)
    c = add('Front Title'); font(c, BODY, 32, INK, True); c.paragraph_format.space_before = Pt(170); c.paragraph_format.space_after = Pt(6)
    c = add('Part Title'); font(c, BODY, 28, GREEN, True); f = c.paragraph_format; f.page_break_before = True; f.space_before, f.space_after = Pt(200), Pt(14)
    o = OxmlElement('w:outlineLvl'); o.set(qn('w:val'), '0'); c.element.get_or_add_pPr().append(o)
    c = add('Front Text'); font(c, BODY, 13, GREY); c.paragraph_format.space_after = Pt(4)
    for i in (1, 2):
        t = add('TOC %d' % i) if ('TOC %d' % i) not in [x.name for x in st] else st['TOC %d' % i]
        font(t, BODY, 11 if i == 1 else 10, INK, i == 1); f = t.paragraph_format
        f.left_indent, f.space_after, f.space_before, f.line_spacing = Cm(0 if i == 1 else .6), Pt(1), Pt(5 if i == 1 else 0), 1.0
        f.tab_stops.add_tab_stop(Cm(16), WD_TAB_ALIGNMENT.RIGHT, WD_TAB_LEADER.DOTS)
    p = doc.core_properties; p.title, p.author, p.comments, p.language = title, author, '', 'en-GB'
    s.different_first_page_header_footer = True
    h = s.header.paragraphs[0]; r = h.add_run(title); r.font.size, r.font.color.rgb = Pt(9), GREY
    f = s.footer.paragraphs[0]; f.alignment = WD_ALIGN_PARAGRAPH.RIGHT; field(f, 'PAGE', '1', 9)


def field(par, code, result, size=None):
    for kind, text in (('begin', None), (None, code), ('separate', None), ('text', result), ('end', None)):
        r = par.add_run()
        if size: r.font.size, r.font.color.rgb = Pt(size), GREY
        if kind == 'text': r.text = text
        elif kind is None:
            t = OxmlElement('w:instrText'); t.set(qn('xml:space'), 'preserve'); t.text = ' ' + text + ' '; r._r.append(t)
        else:
            c = OxmlElement('w:fldChar'); c.set(qn('w:fldCharType'), kind); r._r.append(c)


def headings(doc):
    return [(1 if p.style.name == 'Part Title' else int(p.style.name[-1]), p.text, p) for p in doc.paragraphs if re.match(r'Heading [12]$|Part Title$', p.style.name)]


def contents(doc, anchor, pages):
    """Writes the contents list before the paragraph anchor. pages: page number of each heading (levels 1 and 2)."""
    items = headings(doc)
    for i, (_, _, p) in enumerate(items):
        name = '_Toc%06d' % (i + 1)
        if any(b.get(qn('w:name')) == name for b in p._p.iter(qn('w:bookmarkStart'))): continue
        a, b = OxmlElement('w:bookmarkStart'), OxmlElement('w:bookmarkEnd')
        a.set(qn('w:id'), str(9000 + i)); a.set(qn('w:name'), name); b.set(qn('w:id'), str(9000 + i))
        first = p._p.find(qn('w:r')); first.addprevious(a); p._p.append(b)
    for i, (level, text, _) in enumerate(items):
        q = anchor.insert_paragraph_before(style='TOC %d' % level)
        if i == 0:
            for kind in ('begin', None, 'separate'):
                r = q.add_run()._r
                if kind: c = OxmlElement('w:fldChar'); c.set(qn('w:fldCharType'), kind); r.append(c)
                else: t = OxmlElement('w:instrText'); t.set(qn('xml:space'), 'preserve'); t.text = ' TOC \\o "1-2" \\h \\z \\u '; r.append(t)
        link = OxmlElement('w:hyperlink'); link.set(qn('w:anchor'), '_Toc%06d' % (i + 1)); link.set(qn('w:history'), '1')
        run = q.add_run(text + '\t' + str(pages[i] if i < len(pages) else ''))._r; q._p.append(link); link.append(run)
        if i == len(items) - 1:
            r = q.add_run()._r; c = OxmlElement('w:fldChar'); c.set(qn('w:fldCharType'), 'end'); r.append(c)


# Bookmarks open beside the text; pictures at 220 dpi, so that the file stays small enough for GitHub's viewer.
PDF = 'pdf:writer_pdf_Export:' + json.dumps({k: {'type': t, 'value': v} for k, t, v in (
    ('ExportBookmarks', 'boolean', 'true'), ('InitialView', 'long', '1'), ('ReduceImageResolution', 'boolean', 'true'),
    ('MaxImageResolution', 'long', '300'), ('Quality', 'long', '92'))})


def to_pdf(path, folder):
    with tempfile.TemporaryDirectory() as prof:
        subprocess.run(['soffice', '-env:UserInstallation=file://' + prof, '--headless', '--convert-to', PDF, '--outdir', str(folder), str(path)], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    return Path(folder) / (Path(path).stem + '.pdf')


def heading_pages(pdf, items):
    """Page of each heading, found in reading order in the text of the PDF, after the contents list."""
    text = subprocess.run(['pdftotext', '-layout', str(pdf), '-'], check=True, capture_output=True, text=True).stdout.split('\f')
    squash = lambda s: re.sub(r'\s+', '', s)
    rows = [[squash(l) for l in t.splitlines()] for t in text]
    # The contents end before the first page on which the first heading stands without a page number.
    first = squash(items[0][1]); page = next(i for i, r in enumerate(rows) if first in r); line = 0; found = []
    for level, title, _ in items:
        want = squash(title); hit = None
        for i in range(page, len(rows)):
            for j in range(line if i == page else 0, len(rows[i])):
                if rows[i][j] == want or (rows[i][j] and len(rows[i][j]) > 12 and want.startswith(rows[i][j])): hit = (i, j); break
            if hit: break
        if hit: page, line = hit[0], hit[1] + 1; found.append(page + 1)
        else: found.append(None); print('heading not found in the PDF:', title)
    return found, len([r for r in rows if r])


ORDER = {
    'pPr': 'pStyle keepNext keepLines pageBreakBefore framePr widowControl numPr suppressLineNumbers pBdr shd tabs suppressAutoHyphens kinsoku wordWrap overflowPunct topLinePunct autoSpaceDE autoSpaceDN bidi adjustRightInd snapToGrid spacing ind contextualSpacing mirrorIndents suppressOverlap jc textDirection textAlignment textboxTightWrap outlineLvl divId cnfStyle rPr sectPr pPrChange'.split(),
    'tblPr': 'tblStyle tblpPr tblOverlap bidiVisual tblStyleRowBandSize tblStyleColBandSize tblW jc tblCellSpacing tblInd tblBorders shd tblLayout tblCellMar tblLook tblCaption tblDescription'.split(),
    'tcPr': 'cnfStyle tcW gridSpan hMerge vMerge tcBorders shd noWrap tcMar textDirection tcFitText vAlign hideMark'.split()}


def tidy(doc):
    """Word is strict about the order of these elements, LibreOffice is not: put them in the order of the standard."""
    for root in (doc.element, doc.styles.element):
        for tag, order in ORDER.items():
            for e in root.iter(qn('w:' + tag)):
                rank = lambda c: order.index(c.tag.split('}')[1]) if c.tag.split('}')[1] in order else 99
                kids = list(e); right = sorted(kids, key=rank)
                if kids != right:
                    for c in kids: e.remove(c)
                    for c in right: e.append(c)


def finish(build, target, keep_pdf=None):
    """build(pages) returns the document. Built twice: the first pass measures the page numbers for the contents."""
    target = Path(target); target.parent.mkdir(parents=True, exist_ok=True); pages = []
    with tempfile.TemporaryDirectory() as tmp:
        for _ in range(2):
            doc = build(pages); draft = Path(tmp) / target.name; doc.save(draft); pdf = to_pdf(draft, tmp)
            old, (pages, total) = pages, heading_pages(pdf, headings(doc))
            if old == pages: break
        else:
            doc = build(pages); doc.save(draft); pdf = to_pdf(draft, tmp); again, total = heading_pages(pdf, headings(doc))
            if again != pages: print('warning: page numbers still moved')
        tidy(doc); doc.save(target)
        if keep_pdf: Path(keep_pdf).parent.mkdir(parents=True, exist_ok=True); Path(keep_pdf).write_bytes(pdf.read_bytes())
    print(target.name, total, 'pages')
