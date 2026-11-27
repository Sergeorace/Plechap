import os, re, subprocess, html
from svglib.svglib import svg2rlg
from reportlab.graphics import renderPDF, renderPS
from PIL import Image

ROOT = r'C:\Users\serge\Desktop\playchap\playchap\branding\final'
RENDER = os.path.join(ROOT, '_render')
PNG = os.path.join(ROOT, 'png'); PDF = os.path.join(ROOT, 'pdf'); EPS = os.path.join(ROOT, 'eps')
for d in [RENDER, PNG, PDF, EPS]: os.makedirs(d, exist_ok=True)
CHROME = r'C:\Program Files\Google\Chrome\Application\chrome.exe'

def viewbox(path):
    s = open(path, encoding='utf-8').read(2000)
    m = re.search(r'viewBox="([^"]+)"', s)
    return [float(x) for x in m.group(1).split()]

def shot(svg_path, out_png, width, height=None, bg='00000000', html_extra=''):
    vb = viewbox(svg_path)
    aspect = vb[3] / vb[2]
    if height is None:
        height = max(1, round(width * aspect))
    name = os.path.splitext(os.path.basename(out_png))[0] + '.html'
    hp = os.path.join(RENDER, name)
    uri = 'file:///' + svg_path.replace('\\', '/')
    open(hp, 'w', encoding='utf-8').write(
        '<!doctype html><html><head><meta charset="utf-8"><style>'
        'html,body{margin:0;padding:0;background:transparent}'
        f'img{{display:block;width:{width}px;height:auto}}{html_extra}'
        '</style></head><body><img src="' + uri + '" alt=""></body></html>')
    cmd = [CHROME, '--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-sandbox',
           f'--screenshot={out_png}', f'--window-size={width},{height}',
           f'--default-background-color={bg}', 'file:///' + hp.replace('\\', '/')]
    subprocess.run(cmd, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, check=True)

svgs = [f for f in os.listdir(ROOT) if f.endswith('.svg') and f != 'grille-construction.svg']
for f in sorted(svgs):
    p = os.path.join(ROOT, f)
    stem = os.path.splitext(f)[0]
    # vector exports
    try:
        d = svg2rlg(p)
        renderPDF.drawToFile(d, os.path.join(PDF, stem + '.pdf'))
        renderPS.drawToFile(d, os.path.join(EPS, stem + '.eps'))
    except Exception as e:
        print('vector ERR', f, e)
    # png exports
    for w in (1024, 512, 256):
        shot(p, os.path.join(PNG, f'{stem}-{w}.png'), w)
print('exports done', len(svgs))

# favicon.ico from icone-app at 48/32/16
icon48 = os.path.join(PNG, 'icone-app-256.png')  # will resize from 256? better shot 48 directly
shot(os.path.join(ROOT, 'icone-app.svg'), os.path.join(PNG, 'icone-app-48.png'), 48)
ims = []
for s in (16, 32, 48):
    src = os.path.join(PNG, 'icone-app-48.png') if s == 48 else os.path.join(PNG, f'icone-app-{s}.png')
    if not os.path.exists(src):
        shot(os.path.join(ROOT, 'icone-app.svg'), src, s)
    ims.append(Image.open(src).convert('RGBA'))
ims[0].save(os.path.join(ROOT, 'favicon.ico'), format='ICO', sizes=[(16,16),(32,32),(48,48)])
# copy favicon.svg
import shutil
shutil.copy(os.path.join(ROOT, 'icone-app.svg'), os.path.join(ROOT, 'favicon.svg'))

# apple-touch-icon / manifest icons: full-bleed coral square + ink monogram
for size, name in [(180, 'apple-touch-icon.png'), (192, 'icon-192.png'), (512, 'icon-512.png')]:
    hp = os.path.join(RENDER, f'{name}.html')
    open(hp, 'w', encoding='utf-8').write(
        '<!doctype html><html><head><meta charset="utf-8"><style>'
        f'html,body{{margin:0;padding:0;background:#F0603A;width:{size}px;height:{size}px;display:flex;align-items:center;justify-content:center}}'
        f'img{{width:{int(size*0.62)}px;height:auto}}'
        '</style></head><body><img src="file:///' + os.path.join(ROOT, 'icone-couleur.svg').replace('\\','/') + '" alt=""></body></html>')
    subprocess.run([CHROME,'--headless=new','--disable-gpu','--hide-scrollbars','--no-sandbox',
                    f'--screenshot={os.path.join(ROOT,name)}', f'--window-size={size},{size}',
                    'file:///' + hp.replace('\\','/')], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, check=True)

# og-image 1200x630
hp = os.path.join(RENDER, 'og.html')
logo_uri = 'file:///' + os.path.join(ROOT, 'logo-horizontal-couleur.svg').replace('\\','/')
open(hp,'w',encoding='utf-8').write(f'''<!doctype html><html><head><meta charset="utf-8"><style>
html,body{{margin:0;padding:0;background:#FFF6EA;color:#1B2420;font-family:Arial,Helvetica,sans-serif}}
.wrap{{width:1200px;height:630px;display:flex;align-items:center;justify-content:space-between;padding:80px 96px;box-sizing:border-box}}
.left img{{width:520px;height:auto}}
.right{{max-width:480px}}
h1{{font-size:64px;margin:0 0 18px;letter-spacing:-1px}}
p{{font-size:28px;line-height:1.4;color:#334155;margin:0 0 28px}}
.tag{{display:inline-block;background:#F0603A;color:#FFF6EA;padding:12px 18px;border-radius:999px;font-size:22px;font-weight:700}}
</style></head><body><div class="wrap"><div class="left"><img src="{logo_uri}" alt="Pléchap"></div><div class="right"><h1>Livraison locale sécurisée à Lomé</h1><p>Adresses par point de repère, suivi en direct, code de remise et paiement protégé.</p><span class="tag">Pléchap</span></div></div></body></html>''')
subprocess.run([CHROME,'--headless=new','--disable-gpu','--hide-scrollbars','--no-sandbox',
                f'--screenshot={os.path.join(ROOT,"og-image.png")}', '--window-size=1200,630',
                'file:///' + hp.replace('\\','/')], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, check=True)

# social profile 800x800 and banner 1500x500
hp = os.path.join(RENDER, 'profile.html')
icon_uri = 'file:///' + os.path.join(ROOT, 'icone-app.svg').replace('\\','/')
open(hp,'w',encoding='utf-8').write(f'''<!doctype html><html><head><meta charset="utf-8"><style>
html,body{{margin:0;padding:0;background:#FFF6EA;display:flex;align-items:center;justify-content:center}}
img{{width:560px;height:auto}}
</style></head><body><img src="{icon_uri}" alt="Pléchap"></body></html>''')
subprocess.run([CHROME,'--headless=new','--disable-gpu','--hide-scrollbars','--no-sandbox',
                f'--screenshot={os.path.join(ROOT,"social-profile.png")}', '--window-size=800,800',
                'file:///' + hp.replace('\\','/')], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, check=True)

hp = os.path.join(RENDER, 'banner.html')
hlogo = 'file:///' + os.path.join(ROOT, 'logo-vertical-sombre.svg').replace('\\','/')
open(hp,'w',encoding='utf-8').write(f'''<!doctype html><html><head><meta charset="utf-8"><style>
html,body{{margin:0;padding:0;background:#101815;color:#FFF6EA;font-family:Arial,Helvetica,sans-serif}}
.wrap{{width:1500px;height:500px;display:flex;align-items:center;justify-content:center;gap:48px}}
img{{width:360px;height:auto}}
.right{{max-width:620px}}
h1{{font-size:56px;margin:0 0 14px}}
p{{font-size:26px;line-height:1.4;color:#B9C7C2;margin:0}}
</style></head><body><div class="wrap"><img src="{hlogo}" alt=""><div class="right"><h1>Pléchap</h1><p>Livraison locale sécurisée à Lomé — commerçants, livreurs et clients reliés en toute confiance.</p></div></div></body></html>''')
subprocess.run([CHROME,'--headless=new','--disable-gpu','--hide-scrollbars','--no-sandbox',
                f'--screenshot={os.path.join(ROOT,"social-banner.png")}', '--window-size=1500,500',
                'file:///' + hp.replace('\\','/')], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, check=True)
print('social done')