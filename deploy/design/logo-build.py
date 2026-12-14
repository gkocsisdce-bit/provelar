#!/usr/bin/env python3
"""ProVelar logó változatai (Gábor, 2026-12-15).

Alap: nagyobb rés a P és a V között (P balra-le, V jobbra-fel, a résre merőlegesen 15 egységgel a 704-es nézetben).
Vastag változat („-bold”): ugyanez, de az arany gyűrű vastagabb, a stílus (elvékonyodó végek) megtartásával: minden pont
gyűrű-középvonaltól mért távolságát szorozzuk (a középvonal szögenként a belső és a külső perem átlaga).

Forrás: deploy/design/src/*.svg (a módosítás előtti fájlok). Kimenet: public/.
Futtatás: python3 deploy/design/logo-build.py [vastagítási szorzó, alap 1.8]
"""
import math, re, sys, os

SRC = os.path.join(os.path.dirname(__file__), 'src')
OUT = os.path.join(os.path.dirname(__file__), '..', '..', 'public')
GAP = 15.0
DIR = (0.789, -0.614)  # a résre merőleges irány (V felé)
THICK = next((float(a) for a in sys.argv[1:] if a.replace('.', '', 1).isdigit()), 1.8)
CX = CY = 512.0

P_START = 'M264.49,770.56'
V_START = 'M645.19,592.60'
RING_START_FAVICON = 'M708.6,236.4'

NUM = re.compile(r'-?\d+(?:\.\d+)?')


def map_points(d, fn):
    nums = [float(x) for x in NUM.findall(d)]
    it = iter(range(0, len(nums), 2))
    out = []
    pairs = [(nums[i], nums[i + 1]) for i in range(0, len(nums) - 1, 2)]
    mapped = [fn(x, y) for x, y in pairs]
    flat = [v for xy in mapped for v in xy]
    k = [0]

    def rep(_m):
        v = flat[k[0]]
        k[0] += 1
        return f'{v:.2f}'
    return NUM.sub(rep, d)


def _ring_profile(d):
    """A gyűrű mérése raszterből: szögenként (0,5 fok) a belső és a külső perem sugara (704-es egységben)."""
    import cairosvg, io
    from PIL import Image
    SZ = 2816  # 4 px / egység
    svg = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="160 160 704 704"><path fill="#000" d="{d}"/></svg>'
    png = cairosvg.svg2png(bytestring=svg.encode(), output_width=SZ, output_height=SZ)
    im = Image.open(io.BytesIO(png)).convert('RGBA')
    px = im.load()
    k = SZ / 704.0
    prof = []
    for j in range(720):
        ang = math.radians(j / 2)
        rs = []
        r = 315.0
        while r <= 365.0:
            x = (CX + r * math.cos(ang) - 160) * k
            y = (CY + r * math.sin(ang) - 160) * k
            if 0 <= x < SZ and 0 <= y < SZ and px[int(x), int(y)][3] > 127:
                rs.append(r)
            r += 0.05
        prof.append((min(rs), max(rs)) if rs else None)
    return prof


def thicken(d, f):
    """Vastagabb gyűrű, ugyanazzal a formával: a gyűrű vastagságprofilját (szögenként a külső és a belső perem
    távolsága) lemérjük, kisimítjuk, f-szeresre növeljük, és sima sokszögként (0,5 fokonként) újrarajzoljuk.
    Az elvékonyodó végek és a két rés a helyén marad."""
    prof = _ring_profile(d)
    nb = len(prof)
    present = [p is not None for p in prof]
    start = next(i for i in range(nb) if not present[i])
    runs, cur = [], []
    for kk in range(1, nb + 1):
        i = (start + kk) % nb
        if present[i]:
            cur.append(i)
        elif cur:
            runs.append(cur)
            cur = []
    if cur:
        runs.append(cur)
    out = []
    for run in runs:
        if len(run) < 10:
            continue
        t = [prof[i][1] - prof[i][0] for i in run]
        m = [(prof[i][1] + prof[i][0]) / 2 for i in run]

        def smooth(v, w):
            res = []
            for j in range(len(v)):
                a0, a1 = max(0, j - w), min(len(v), j + w + 1)
                res.append(sum(v[a0:a1]) / (a1 - a0))
            return res
        t = smooth(t, 4)
        m = smooth(m, 10)
        n = len(run)
        outer, inner = [], []
        for j in range(n):
            ang = math.radians(run[j] / 2)
            ro = m[j] + t[j] * f / 2
            ri = m[j] - t[j] * f / 2
            outer.append((CX + ro * math.cos(ang), CY + ro * math.sin(ang)))
            inner.append((CX + ri * math.cos(ang), CY + ri * math.sin(ang)))
        poly = outer + inner[::-1]
        out.append('M' + ' L'.join(f'{x:.2f},{y:.2f}' for x, y in poly) + 'Z')
    return ''.join(out)


def shift(d, k):
    dx, dy = DIR[0] * k, DIR[1] * k
    return map_points(d, lambda x, y: (x + dx, y + dy))


def transform_svg(svg, bold, favicon=False):
    def rep(m):
        tag, d = m.group(1), m.group(2)
        if d.startswith(P_START):
            d = shift(d, -GAP)
        elif d.startswith(V_START):
            d = shift(d, GAP)
        elif bold and not favicon and 'url(#pvRing)' in tag:
            d = thicken(d, THICK)
        return f'{tag}d="{d}"'
    return re.sub(r'(<path [^>]*?)d="([^"]+)"', rep, svg)


def main():
    for name in ['logo.svg', 'logo-light.svg', 'logo-mark.svg', 'logo-mark-light.svg']:
        src = open(os.path.join(SRC, name), encoding='utf-8').read()
        open(os.path.join(OUT, name), 'w', encoding='utf-8').write(transform_svg(src, False))
        bold = name.replace('.svg', '-bold.svg')
        open(os.path.join(OUT, bold), 'w', encoding='utf-8').write(transform_svg(src, True))
    # Böngészőfül-ikon: a gyűrűje eleve vastag; itt csak a rés nő. Új fájlnév a gyorsítótár miatt.
    fav = open(os.path.join(SRC, 'favicon-v3.svg'), encoding='utf-8').read()
    open(os.path.join(OUT, 'favicon-v4.svg'), 'w', encoding='utf-8').write(transform_svg(fav, False, favicon=True))


if __name__ == '__main__':
    main()


def raster():
    """PNG/ICO ikonok a vektoros változatokból (kis méretben a vastag gyűrűs változat)."""
    import cairosvg, io
    from PIL import Image

    def render(name, w):
        png = cairosvg.svg2png(url=os.path.join(OUT, name), output_width=w)
        return Image.open(io.BytesIO(png)).convert('RGBA')

    dark = (20, 32, 32, 255)
    for size, fname in [(512, 'icon-512.png'), (192, 'icon-192.png'), (180, 'apple-touch-icon-v3.png')]:
        bg = Image.new('RGBA', (size, size), dark)
        w = round(size * 440 / 512)
        mk = render('logo-mark-light-bold.svg', w)
        bg.alpha_composite(mk, ((size - w) // 2, (size - w) // 2))
        bg.convert('RGB').save(os.path.join(OUT, fname))
    render('logo-mark-light-bold.svg', 112).save(os.path.join(OUT, 'email-logo-mark.png'))
    og = Image.new('RGBA', (1200, 630), (244, 245, 239, 255))
    lg = render('logo.svg', 420)
    og.alpha_composite(lg, ((1200 - lg.width) // 2, (630 - lg.height) // 2))
    og.convert('RGB').save(os.path.join(OUT, 'og-image.png'))
    fav = render('favicon-v4.svg', 256)
    fav.resize((32, 32), Image.LANCZOS).save(os.path.join(OUT, 'favicon-v4-32.png'))
    fav.save(os.path.join(OUT, 'favicon.ico'), sizes=[(16, 16), (32, 32), (48, 48)])


if __name__ == '__main__' and '--raster' in sys.argv:
    raster()
