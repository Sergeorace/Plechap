import os, re

ROOT = r'C:\Users\serge\Desktop\playchap\playchap\branding'
CON = os.path.join(ROOT, 'concepts')
FIN = os.path.join(ROOT, 'final')
os.makedirs(FIN, exist_ok=True)

def inner(path):
    s = open(path, encoding='utf-8').read()
    s = re.sub(r'<title>.*?</title>', '', s, flags=re.S)
    m = re.search(r'<svg[^>]*>(.*)</svg>', s, flags=re.S)
    return m.group(1).strip()

MONO = inner(os.path.join(CON, 'monogramme-p.svg'))
LOGO = inner(os.path.join(CON, 'logotype-sur-mesure.svg'))
LOGO_NO_ACC = re.sub(r'<rect id="accent-point"[^>]*/>', '', LOGO)

def recolor(markup, ink, accent):
    out = markup.replace('fill="#1B2420"', f'fill="{ink}"')
    out = out.replace('fill="#FFF6EA"', f'fill="{ink}"')
    out = out.replace('fill="#F0603A"', f'fill="{accent}"')
    return out

def svg_doc(viewBox, title, body):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{viewBox}" role="img" aria-label="{title}">\n'
            f'  <title>{title}</title>\n{body}\n</svg>\n')

# Lockup metrics (horizontal, viewBox 780x220):
#  - logotype: translate(159,32) scale(0.8) -> x 203..725, baseline y=152, asc top ~41.5, x-height top ~73, desc bottom ~184
#  - monogramme: local bounds x39..161 y29..171, baseline y=139 -> translate(16,13) -> x55..177 y42..184, baseline 152
MONO_T = 'translate(16,13)'
LOGO_T = 'translate(159,32) scale(0.8)'
MONO_T_V = 'translate(50,21)'
LOGO_T_V = 'translate(-10,267) scale(0.42)'

def combo(kind, ink, accent, logo_markup):
    mono = recolor(MONO, ink, accent)
    logo = recolor(logo_markup, ink, accent)
    if kind == 'horizontal':
        vb = '0 0 780 220'
        body = (f'  <g id="monogramme" transform="{MONO_T}">\n{mono}\n  </g>\n'
                f'  <g id="logotype" transform="{LOGO_T}">\n{logo}\n  </g>')
    elif kind == 'vertical':
        vb = '0 0 300 360'
        body = (f'  <g id="monogramme" transform="{MONO_T_V}">\n{mono}\n  </g>\n'
                f'  <g id="logotype" transform="{LOGO_T_V}">\n{logo}\n  </g>')
    else:
        raise ValueError(kind)
    return vb, body

def write(name, vb, title, body):
    p = os.path.join(FIN, name)
    open(p, 'w', encoding='utf-8').write(svg_doc(vb, title, body))
    print('wrote', name)

INK = '#1B2420'; PAPER = '#FFF6EA'; CORAIL = '#F0603A'
variants = [
    ('couleur', INK, CORAIL),
    ('nb', INK, INK),
    ('sombre', PAPER, CORAIL),
]
for suffix, ink, accent in variants:
    vb, body = combo('horizontal', ink, accent, LOGO)
    write(f'logo-horizontal-{suffix}.svg', vb, f'Pléchap logo horizontal {suffix}', body)
    vb, body = combo('vertical', ink, accent, LOGO)
    write(f'logo-vertical-{suffix}.svg', vb, f'Pléchap logo vertical {suffix}', body)
    mono = recolor(MONO, ink, accent)
    write(f'icone-{suffix}.svg', '0 0 200 200', f'Pléchap icône {suffix}', f'  <g id="monogramme">\n{mono}\n  </g>')
    logo = recolor(LOGO, ink, accent)
    write(f'logotype-{suffix}.svg', '45 2 674 196', f'Pléchap logotype {suffix}', f'  <g id="logotype">\n{logo}\n  </g>')
    logo_na = recolor(LOGO_NO_ACC, ink, accent)
    write(f'logotype-sans-accent-{suffix}.svg', '45 2 674 196', f'Pléchap logotype sans accent {suffix}', f'  <g id="logotype">\n{logo_na}\n  </g>')

# App icon: coral rounded square + ink monogram, centered (100,100)
mono_ink = recolor(MONO, INK, INK)
app = (f'  <rect id="app-icon-bg" x="10" y="10" width="180" height="180" rx="42" fill="{CORAIL}"/>\n'
       f'  <g id="monogramme" transform="translate(10,10) scale(0.9)">\n{mono_ink}\n  </g>')
write('icone-app.svg', '0 0 200 200', 'Pléchap icône app', app)
mono_paper = recolor(MONO, PAPER, INK)
app_dark = (f'  <rect id="app-icon-bg" x="10" y="10" width="180" height="180" rx="42" fill="{INK}"/>\n'
            f'  <g id="monogramme" transform="translate(10,10) scale(0.9)">\n{mono_paper}\n  </g>')
write('icone-app-dark.svg', '0 0 200 200', 'Pléchap icône app sombre', app_dark)

# Construction grid for final combo
mono_c = recolor(MONO, '#94A3B8', '#F0603A')
grid = ('  <g id="construction" fill="none" stroke="#CBD5E1" stroke-width="1">\n'
        '    <path d="M0 0H780M0 220H780M0 0V220M780 0V220"/>\n'
        '    <path d="M190 0V220M0 152H780M0 73H780M0 42H780" stroke="#FCA5A5" stroke-dasharray="4 4"/>\n'
        '  </g>\n'
        f'  <g id="monogramme" transform="{MONO_T}" stroke="#94A3B8" fill="none">\n'
        '    <rect x="39" y="29" width="30" height="142"/>\n'
        '    <path d="M87 60H139A22 22 0 0 1 161 82V117A22 22 0 0 1 139 139H87A22 22 0 0 1 65 117V82A22 22 0 0 1 87 60Z"/>\n'
        '    <path d="M99 81H127A5 5 0 0 1 132 86V114A5 5 0 0 1 127 119H99A5 5 0 0 1 94 114V86A5 5 0 0 1 99 81Z" stroke="#F0603A" stroke-dasharray="4 3"/>\n'
        '  </g>\n'
        f'  <g id="logotype" transform="{LOGO_T}" stroke="#94A3B8" fill="none">\n'
        '    <path d="M0 150H760"/>\n'
        '    <path d="M245.37 22V38" stroke="#F0603A"/>\n'
        '  </g>')
write('grille-construction.svg', '0 0 780 220', 'Pléchap grille de construction', grid)
print('DONE')
