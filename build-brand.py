from pathlib import Path
import os
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from xml.sax.saxutils import escape
import re, subprocess
root=Path(__file__).resolve().parent
brand=root/'brand'
font=TTFont(os.environ['OFFERAGENDA_FONT'])
gs=font.getGlyphSet(); cmap=font.getBestCmap(); widths=font['hmtx'].metrics
def glyphs(text):
    x=0; parts=[]
    for ch in text:
        n=cmap[ord(ch)]; pen=SVGPathPen(gs); gs[n].draw(pen)
        parts.append(f'<path transform="translate({x} 0)" d="{pen.getCommands()}"/>')
        x+=widths[n][0]+14
    return ''.join(parts),x
offer,ow=glyphs('Offer'); agenda,aw=glyphs('Agenda'); total=ow+aw
# The symbol proportions follow Walid's approved option 01 with enlarged arrowhead.
def symbol(id='oa',light=False):
    # The dark-mode symbol uses the dashboard's pale sage accent; the light
    # version uses the exact primary teal and a restrained related gradient.
    r0,r1,inside,mark=('#DBEFB9','#DBEFB9','#173E39','#DBEFB9') if light else ('#096C5A','#096C5A','#E8F0E7','#096C5A')
    return f'''<defs><linearGradient id="{id}-ring" x1="0" y1="1" x2="1" y2="0"><stop stop-color="{r0}"/><stop offset="1" stop-color="{r1}"/></linearGradient></defs>
<circle cx="250" cy="250" r="235" fill="url(#{id}-ring)"/>
<circle cx="250" cy="250" r="190" fill="{inside}"/>
<path d="M107 363 L235 78 H273 L394 354 L357 394 L252 141 L179 286 Z" fill="{mark}"/>
<path d="M105 363 Q247 184 470 105 L438 66 L590 48 L529 187 L503 145 Q270 218 115 374 Z" fill="{mark}" stroke="{inside}" stroke-width="10" stroke-linejoin="round" paint-order="stroke fill"/>
'''
def svg(vb,body,label):
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vb}" role="img" aria-label="{escape(label)}">{body}</svg>'
def letters(light=False):
    return f'<g transform="scale(1 -1)"><g fill="{("#F6FAF4" if light else "#103B3D")}">{offer}</g><g fill="{("#DBEFB9" if light else "#096C5A")}" transform="translate({ow+30} 0)">{agenda}</g></g>'
def export(name,body,vb,label):
    p=brand/name;p.write_text(svg(vb,body,label));return p
export('symbol.svg',symbol(),'0 0 608 500','OfferAgenda symbol')
# Square icon with generous safe padding for home screen/favicon.
icon=export('icon.svg','<rect x="0" y="0" width="512" height="512" rx="108" fill="#102E30"/><g transform="translate(20 64) scale(.77)">'+symbol('icon',True)+'</g>','0 0 512 512','OfferAgenda app icon')
(root/'icon.svg').write_text(icon.read_text())
# Horizontal wordmark for navigation (same mark, accessible two-tone type on dark).
width=total+30
for name,light in [('wordmark.svg',False),('wordmark-on-dark.svg',True)]:
    export(name,'<g transform="translate(0 0) scale(.11)">'+symbol('wm',light)+'</g><g transform="translate(76 40) scale(.034)">'+letters(light)+'</g>',f'0 0 {76+width*.034+2:.2f} 55','OfferAgenda')
# Vertical full logo for external use, with comfortable symbol-to-type spacing.
scale=700/width
export('logo.svg','<g transform="translate(73 6) scale(.95)">'+symbol('full')+'</g><g transform="translate(12 600) scale('+str(scale)+')">'+letters(False)+'</g>','0 0 724 645','OfferAgenda logo')
for source,png,w in [('icon.svg','icon-192.png',192),('icon.svg','icon-512.png',512),('wordmark.svg','wordmark.png',1800),('logo.svg','logo.png',1600)]:
    subprocess.run(['inkscape',str(brand/source),'--export-type=png',f'--export-filename={brand/png}',f'--export-width={w}'],check=True,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
h=root/'index.html';html=h.read_text()
inline=(brand/'wordmark-on-dark.svg').read_text().replace(' role="img"',' class="brand-wordmark" role="img"')
html=re.sub(r'<svg[^>]+class="brand-wordmark".*?</svg>',lambda _:inline,html,count=1,flags=re.S)
html=html.replace('MASAR / مسار','OFFERAGENDA').replace('Masar','OfferAgenda')
h.write_text(html)
