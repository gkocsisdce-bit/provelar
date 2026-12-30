#!/usr/bin/env python3
"""Provelar logó: P-változatok a lejtő alsó vonallal és lekerekített csúcsokkal (Gábor, 2026-12-29/30).

A forrás (deploy/design/src) traced P- és V-alakja helyett tiszta sokszöget rajzol, ugyanazokkal a sarokpontokkal,
majd a logo-build.py eltolását (rés a P és a V között) és vastag gyűrűjét alkalmazza.
Futtatás: python3 deploy/design/logo-p-variant.py  -> /home/claude/out/... összehasonlító kép
"""
import importlib.util, io, math, os, re, sys

import cairosvg
from PIL import Image, ImageDraw, ImageFont
from shapely.geometry import Polygon
from shapely.ops import unary_union

HERE = os.path.dirname(os.path.abspath(__file__))
_spec = importlib.util.spec_from_file_location('lb', os.path.join(HERE, 'logo-build.py'))
lb = importlib.util.module_from_spec(_spec)
_argv, sys.argv = sys.argv, ['x']
_spec.loader.exec_module(lb)
sys.argv = _argv

SRC_LIGHT = open(os.path.join(HERE, 'src', 'logo-mark-light.svg'), encoding='utf-8').read()

# A forrás sarokpontjai (704-es nézet, 160..864).
A = (429.0, 347.0)      # P felső csúcsa (külső)
T0 = (264.49, 770.56)   # P szárának alsó hegye
R = (622.0, 595.0)      # P jobb csúcsa (külső)
S0 = (387.0, 594.0)     # P alsó vonalának bal hegye
Q0 = (553.0, 562.0)     # P jobb belső sarka
I = (439.0, 423.0)      # P felső belső csúcsa
VB = (645.19, 592.60); VL = (504.0, 411.0); VI = (635.0, 528.0); VR = (767.0, 271.0)


def add(p, q, k=1.0): return (p[0] + k * q[0], p[1] + k * q[1])
def sub(p, q): return (p[0] - q[0], p[1] - q[1])


def inter(p, d, q, e):
    det = d[0] * (-e[1]) - d[1] * (-e[0])
    t = ((q[0] - p[0]) * (-e[1]) - (q[1] - p[1]) * (-e[0])) / det
    return add(p, d, t)


def fillet(prev, v, nxt, r, n=18):
    u1 = sub(prev, v); u2 = sub(nxt, v)
    l1 = math.hypot(*u1); l2 = math.hypot(*u2)
    u1 = (u1[0] / l1, u1[1] / l1); u2 = (u2[0] / l2, u2[1] / l2)
    ang = math.acos(max(-1.0, min(1.0, u1[0] * u2[0] + u1[1] * u2[1])))
    t = min(r / math.tan(ang / 2), 0.45 * l1, 0.45 * l2)
    r = t * math.tan(ang / 2)
    p1 = add(v, u1, t); p2 = add(v, u2, t)
    bis = (u1[0] + u2[0], u1[1] + u2[1]); bl = math.hypot(*bis); bis = (bis[0] / bl, bis[1] / bl)
    c = add(v, bis, r / math.sin(ang / 2))
    a1 = math.atan2(p1[1] - c[1], p1[0] - c[0]); a2 = math.atan2(p2[1] - c[1], p2[0] - c[0])
    da = a2 - a1
    while da > math.pi: da -= 2 * math.pi
    while da < -math.pi: da += 2 * math.pi
    return [(c[0] + r * math.cos(a1 + da * i / n), c[1] + r * math.sin(a1 + da * i / n)) for i in range(n + 1)]


def round_vertices(coords, targets):
    """coords: zárt sokszög csúcsai (ismétlés nélkül); targets: [(pont, sugár)] – a legközelebbi csúcsot kerekíti."""
    idx = {}
    for pt, r in targets:
        i = min(range(len(coords)), key=lambda k: math.dist(coords[k], pt))
        if math.dist(coords[i], pt) < 2.0 and r > 0:
            idx[i] = r
    out = []
    n = len(coords)
    for i, c in enumerate(coords):
        if i in idx:
            out += fillet(coords[i - 1], c, coords[(i + 1) % n], idx[i])
        else:
            out.append(c)
    return out


def to_d(polys):
    d = ''
    for p in polys:
        d += 'M' + ' L'.join(f'{x:.2f},{y:.2f}' for x, y in p) + 'Z'
    return d


def p_sloped(theta, f=0.52, gap=9.0, ext=1.14, wedge=11.0, r_right=0.0, r_right_in=0.0, r_top=0.0, r_top_in=0.0):
    """Lejtő alsó vonalú P. theta: a vonal lejtése fokban (balra lefelé)."""
    T = add(A, sub(T0, A), ext)
    M = add(I, sub(T, I), f)
    th = math.radians(theta)
    up = (math.cos(th), -math.sin(th))
    Rn = inter(M, up, A, sub(R, A))
    a = math.atan2(up[1], up[0]) - math.radians(wedge)
    e = (math.cos(a), math.sin(a))
    S = add(M, up, gap)
    Q = inter(S, e, I, sub(R, A))
    g = unary_union([Polygon([T, A, I]), Polygon([A, Rn, S, Q, I])]).buffer(0)
    polys = [g] if g.geom_type == 'Polygon' else list(g.geoms)
    out = []
    for p in polys:
        c = list(p.exterior.coords)[:-1]
        c = round_vertices(c, [(Rn, r_right), (Q, r_right_in), (A, r_top), (I, r_top_in)])
        out.append(c)
    return to_d(out)


def p_current(r_right=0.0, r_right_in=0.0, r_top=0.0, r_top_in=0.0):
    c = [T0, A, R, S0, Q0, I]
    c = round_vertices(c, [(R, r_right), (Q0, r_right_in), (A, r_top), (I, r_top_in)])
    return to_d([c])


def v_shape(r_bottom=0.0, r_bottom_in=0.0):
    c = [VB, VL, VI, VR]
    c = round_vertices(c, [(VB, r_bottom), (VI, r_bottom_in)])
    return to_d([c])


def svg(p_d, v_d=None, viewbox='130 160 734 734'):
    s = SRC_LIGHT
    mp = re.search(r'<path fill="#F5F1E7"[^>]*?d="([^"]+)"', s)
    s = s.replace(mp.group(1), p_d)
    if v_d:
        mv = re.search(r'<path fill="#C7973C"[^>]*?d="([^"]+)"', s)
        s = s.replace(mv.group(1), v_d)

    def rep(m):
        tag, d = m.group(1), m.group(2)
        if 'F5F1E7' in tag: d = lb.shift(d, -lb.GAP)
        elif 'C7973C' in tag: d = lb.shift(d, lb.GAP)
        elif 'url(#pvRing)' in tag: d = lb.thicken(d, lb.THICK)
        return f'{tag}d="{d}"'
    s = re.sub(r'(<path [^>]*?)d="([^"]+)"', rep, s)
    return s.replace('viewBox="160 160 704 704"', f'viewBox="{viewbox}"')


def render(svg_text, w=340, bg='#152324'):
    png = cairosvg.svg2png(bytestring=svg_text.encode(), output_width=w, background_color=bg)
    return Image.open(io.BytesIO(png)).convert('RGB')


def live_svg(viewbox='130 160 734 734'):
    s = open(os.path.join(HERE, '..', '..', 'public', 'logo-mark-light-bold.svg'), encoding='utf-8').read()
    return s.replace('viewBox="160 160 704 704"', f'viewBox="{viewbox}"')


def sheet(tiles, fname, w=340):
    out = Image.new('RGB', (w * len(tiles), w + 40), '#0f1a1a')
    dr = ImageDraw.Draw(out)
    font = ImageFont.truetype('/usr/share/fonts/opentype/inter/Inter-Medium.otf', 18)
    for i, (label, s) in enumerate(tiles):
        out.paste(render(s, w), (i * w, 0))
        dr.text((i * w + 12, w + 10), label, fill='#F5F1E7', font=font)
    out.save(fname)


# --- V igazítása a P-hez (Gábor, 2026-12-30) ---
CX = CY = 512.0
SHIFT_P = (-lb.DIR[0] * lb.GAP, -lb.DIR[1] * lb.GAP)
SHIFT_V = (lb.DIR[0] * lb.GAP, lb.DIR[1] * lb.GAP)


def ring_outer_radius():
    """A vastag gyűrű külső sugara (a külső perem pontjainak mediánja)."""
    s = SRC_LIGHT
    m = re.search(r'<path [^>]*url\(#pvRing\)[^>]*?d="([^"]+)"', s)
    d = lb.thicken(m.group(1), lb.THICK)
    nums = [float(x) for x in re.findall(r'-?\d+(?:\.\d+)?', d)]
    rs = sorted(math.hypot(nums[i] - CX, nums[i + 1] - CY) for i in range(0, len(nums) - 1, 2))
    outer = rs[len(rs) // 2:]
    return outer[len(outer) // 2]


def p_points_final(p_d):
    nums = [float(x) for x in re.findall(r'-?\d+(?:\.\d+)?', p_d)]
    return [(nums[i] + SHIFT_P[0], nums[i + 1] + SHIFT_P[1]) for i in range(0, len(nums) - 1, 2)]


def v_adjusted(p_d, r_bottom=0.0, r_bottom_in=0.0, match_top=True, match_overshoot=True):
    """A V bal szárának hegye a P legfelső pontjának magasságáig ér; a jobb szár hegye annyira lóg túl a gyűrűn,
    mint a P szára lefelé. Minden számítás a végleges (eltolt) helyzetben történik, majd vissza a forrásba."""
    pp = p_points_final(p_d)
    top_y = min(y for _, y in pp)
    tip = max(pp, key=lambda q: q[1])                       # a P szárának alsó hegye
    ro = ring_outer_radius()
    over = math.hypot(tip[0] - CX, tip[1] - CY) - ro       # ennyivel lóg ki a P szára
    vb = add(VB, SHIFT_V); vl = add(VL, SHIFT_V); vi = add(VI, SHIFT_V); vr = add(VR, SHIFT_V)
    if match_top:
        d = sub(vl, vb); t = (top_y - vb[1]) / d[1]; vl = add(vb, d, t)
    if match_overshoot:
        d = sub(vr, vb); dl = math.hypot(*d); d = (d[0] / dl, d[1] / dl)
        lo, hi = 0.0, 600.0
        for _ in range(60):
            mid = (lo + hi) / 2
            q = add(vb, d, mid)
            if math.hypot(q[0] - CX, q[1] - CY) - ro < over: lo = mid
            else: hi = mid
        vr = add(vb, d, lo)
    back = lambda q: sub(q, SHIFT_V)
    c = [back(vb), back(vl), back(vi), back(vr)]
    c = round_vertices(c, [(c[0], r_bottom), (c[2], r_bottom_in)])
    return to_d([c]), dict(top_y=top_y, overshoot=over, ring=ro)


def v_left_scaled(k, p_d, r_bottom=0.0, r_bottom_in=0.0):
    """Mint a v_adjusted, de a bal szár hossza az eredeti k-szorosa (a jobb szár a P-szár túlnyúlásához igazítva)."""
    vd, info = v_adjusted(p_d, match_top=False)
    nums = [float(x) for x in re.findall(r'-?\d+(?:\.\d+)?', vd)]
    pts = [(nums[i], nums[i + 1]) for i in range(0, 8, 2)]
    vb, vl, vi, vr = pts
    vl = add(vb, sub(VL, VB), k)
    c = round_vertices([vb, vl, vi, vr], [(vb, r_bottom), (vi, r_bottom_in)])
    return to_d([c])
