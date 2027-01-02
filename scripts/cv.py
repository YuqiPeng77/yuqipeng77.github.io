"""Typeset the same article as the online CV, using the built HTML as input."""
from pathlib import Path
from html import escape
from urllib.parse import urljoin
from lxml import html
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.colors import HexColor
from reportlab.lib.pagesizes import letter
from reportlab.platypus import SimpleDocTemplate, Paragraph, PageBreak, HRFlowable

root = Path('dist')
home = html.fromstring((root / 'index.html').read_text())
cv = html.fromstring((root / 'cv/index.html').read_text())
base = home.xpath('//link[@rel="canonical"]/@href')[0]
name = home.findtext('.//h1')
email = home.xpath('//a[starts-with(@href,"mailto:")]/@href')[0]
out = root / 'files/Yuqi_Peng_CV.pdf'
out.parent.mkdir(exist_ok=True)
doc = SimpleDocTemplate(str(out), pagesize=letter, topMargin=32, bottomMargin=40,
                        leftMargin=41, rightMargin=41, title=name+' | Curriculum Vitae',
                        author=name, invariant=1)
ink, rust = '#152f43', '#934423'
story = []


def paragraph(text, size=10, font='Helvetica', color=ink, before=0, bullet=False, keep=False):
    style = ParagraphStyle('cv', fontName=font, fontSize=size, leading=size*1.28,
                           textColor=HexColor(color), spaceBefore=before, spaceAfter=3,
                           leftIndent=13 if bullet else 0, bulletFontSize=8,
                           keepWithNext=keep)
    story.append(Paragraph(text, style, bulletText='•' if bullet else None))


def inline(node):
    result = escape(node.text or '')
    for child in node:
        content = inline(child)
        if child.tag == 'a':
            href = escape(urljoin(base, child.get('href')))
            result += f'<a href="{href}" color="{rust}">{content}</a>'
        elif child.tag == 'strong':
            result += f'<b>{content}</b>'
        elif child.tag == 'em':
            result += f'<i>{content}</i>'
        result += escape(child.tail or '')
    return result.strip()


def footer(canvas, doc):
    canvas.setFillColor(HexColor(ink))
    canvas.setFont('Helvetica', 9)
    canvas.drawString(47, 24, name+'   /   Curriculum Vitae')
    canvas.drawRightString(letter[0]-47, 24, str(doc.page))


paragraph(escape(name), 25, 'Times-Bold')
paragraph(f'<a href="{email}">{email[7:]}</a>', color=rust)
for item in cv.xpath('//article[@data-cv-body]/*'):
    if item.tag == 'h2':
        if item.get('id') == 'projects':
            story.append(PageBreak())
        paragraph(inline(item), 15, 'Times-Bold', rust, before=7, keep=True)
        story.append(HRFlowable(width='100%', thickness=.4, color=HexColor('#bbcbd3'),
                                spaceAfter=5))
        story[-1].keepWithNext = True
    elif item.get('class') == 'cv-entry-heading':
        paragraph(inline(item[0]), 11, 'Helvetica-Bold', keep=True)
        paragraph(inline(item[1]), 10, 'Helvetica-Oblique', rust, keep=True)
    elif item.tag == 'ul':
        for li in item:
            nested = li.find('ul')
            paragraph(inline(li), bullet=nested is None, keep=nested is not None)
            if nested is not None:
                paragraph(' · '.join(inline(row) for row in nested), 9.5)
    elif item.tag == 'p':
        heading = item.find('strong') is not None
        paragraph(inline(item), before=4 if heading else 0, keep=heading)
    elif item.get('class') == 'links':
        paragraph(inline(item).replace(' →', ''))
    else:
        raise ValueError('Unsupported CV element: '+item.tag)
doc.build(story, onFirstPage=footer, onLaterPages=footer)
