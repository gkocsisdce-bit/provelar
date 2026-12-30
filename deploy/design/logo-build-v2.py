#!/usr/bin/env python3
"""Provelar logó, 2. változat (Gábor, 2026-12-30): a P alsó vonala 18°-ban lejt, hajszálnyi rés a szártól,
lekerekített jobb és felső csúcs; a V alsó csúcsa lekerekített, bal szára az eredeti 125%-a, jobb szára annyira
lóg ki a gyűrűn, mint a P szára lefelé. A gyűrű, a felirat és a P–V rés változatlan.

Forrás: deploy/design/src/*.svg és public/favicon-v5.svg (téma szerint váltó fülikon).
Kimenet: public/ – logo*.svg, logo-light-bold-hu.svg, favicon-v6.svg, PNG-ikonok.
Futtatás: python3 deploy/design/logo-build-v2.py
"""
import importlib.util, io, os, re, sys

import cairosvg
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, 'src')
OUT = os.path.join(HERE, '..', '..', 'public')


def _load(name, fname):
    spec = importlib.util.spec_from_file_location(name, os.path.join(HERE, fname))
    mod = importlib.util.module_from_spec(spec)
    argv, sys.argv = sys.argv, ['x']
    spec.loader.exec_module(mod)
    sys.argv = argv
    return mod


lb = _load('lb', 'logo-build.py')
pv = _load('pv', 'logo-p-variant.py')

P_D = pv.p_sloped(theta=18, f=0.52, gap=9, ext=1.14, r_right=34, r_right_in=10, r_top=18, r_top_in=6)
V_D = pv.v_left_scaled(1.25, P_D, 34, 10)
P_SHIFTED = lb.shift(P_D, -lb.GAP)
V_SHIFTED = lb.shift(V_D, lb.GAP)


def build_from_src(svg, bold):
    def rep(m):
        tag, d = m.group(1), m.group(2)
        if d.startswith(lb.P_START):
            d = P_SHIFTED
        elif d.startswith(lb.V_START):
            d = V_SHIFTED
        elif bold and 'url(#pvRing)' in tag:
            d = lb.thicken(d, lb.THICK)
        return f'{tag}d="{d}"'
    return re.sub(r'(<path [^>]*?)d="([^"]+)"', rep, svg)


def main():
    for name in ['logo.svg', 'logo-light.svg', 'logo-mark.svg', 'logo-mark-light.svg']:
        src = open(os.path.join(SRC, name), encoding='utf-8').read()
        open(os.path.join(OUT, name), 'w', encoding='utf-8').write(build_from_src(src, False))
        open(os.path.join(OUT, name.replace('.svg', '-bold.svg')), 'w', encoding='utf-8').write(build_from_src(src, True))

    # Magyar alcímes lábléclogó: a jel csoportját az új logo-light-bold.svg-ből vesszük át.
    new_light = open(os.path.join(OUT, 'logo-light-bold.svg'), encoding='utf-8').read()
    hu_path = os.path.join(OUT, 'logo-light-bold-hu.svg')
    hu = open(hu_path, encoding='utf-8').read()
    grp = re.compile(r'<g transform="translate\(181 128\)[^"]*">.*?</g>', re.S)
    hu = grp.sub(lambda _: grp.search(new_light).group(0), hu, count=1)
    open(hu_path, 'w', encoding='utf-8').write(hu)
    # Világos hátterű magyar változat (megosztási képhez): a sötét logó színeivel.
    hu_dark = hu.replace('#F5F1E7', '#152324').replace('#C7973C', '#B8892F')
    open(os.path.join(OUT, 'logo-bold-hu.svg'), 'w', encoding='utf-8').write(hu_dark)

    # Fülikon: a v5 téma szerint váltó változatból, új fájlnév a böngésző gyorsítótára miatt.
    fav = open(os.path.join(OUT, 'favicon-v5.svg'), encoding='utf-8').read()
    fav = re.sub(r'(<path fill="#(?:F5F1E7|152324)" )d="M252\.66,779\.77[^"]*"', lambda m: f'{m.group(1)}d="{P_SHIFTED}"', fav)
    fav = re.sub(r'(<path fill="#(?:C7973C|B8892F)" )d="M657\.03,583\.39[^"]*"', lambda m: f'{m.group(1)}d="{V_SHIFTED}"', fav)
    assert fav.count(P_SHIFTED) == 2 and fav.count(V_SHIFTED) == 2, 'favicon paths not replaced'
    open(os.path.join(OUT, 'favicon-v6.svg'), 'w', encoding='utf-8').write(fav)
    raster(fav)


def render_svg_text(svg, w):
    png = cairosvg.svg2png(bytestring=svg.encode(), output_width=w)
    return Image.open(io.BytesIO(png)).convert('RGBA')


def render_file(name, w):
    png = cairosvg.svg2png(url=os.path.join(OUT, name), output_width=w)
    return Image.open(io.BytesIO(png)).convert('RGBA')


def raster(fav_svg):
    dark = (20, 32, 32, 255)
    for size, fname in [(512, 'icon-512.png'), (192, 'icon-192.png')]:
        bg = Image.new('RGBA', (size, size), dark)
        w = round(size * 440 / 512)
        mk = render_file('logo-mark-light-bold.svg', w)
        bg.alpha_composite(mk, ((size - w) // 2, (size - w) // 2))
        bg.convert('RGB').save(os.path.join(OUT, fname))
    render_file('logo-mark-light-bold.svg', 112).save(os.path.join(OUT, 'email-logo-mark.png'))
    og = Image.new('RGBA', (1200, 630), (244, 245, 239, 255))
    lg = render_file('logo-bold-hu.svg', 420)
    og.alpha_composite(lg, ((1200 - lg.width) // 2, (630 - lg.height) // 2))
    og.convert('RGB').save(os.path.join(OUT, 'og-image.png'))
    # Sötét fülikon PNG-ben (a .d csoport), Apple-ikon és .ico.
    dark_only = re.sub(r'<style>.*?</style>', '', fav_svg, flags=re.S)
    dark_only = re.sub(r'<g class="l">.*</g></svg>$', '</svg>', dark_only, flags=re.S)
    big = render_svg_text(dark_only, 512)
    big.resize((32, 32), Image.LANCZOS).save(os.path.join(OUT, 'favicon-v6-32.png'))
    big.resize((180, 180), Image.LANCZOS).save(os.path.join(OUT, 'apple-touch-icon-v5.png'))
    big.resize((256, 256), Image.LANCZOS).save(os.path.join(OUT, 'favicon.ico'), sizes=[(16, 16), (32, 32), (48, 48)])


if __name__ == '__main__':
    main()
