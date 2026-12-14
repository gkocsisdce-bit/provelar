import re,sys
# P (#152324 / #F5F1E7 / #000000 first P path) balra-le, V (#B8892F / #C7973C) jobbra-fel tolása a rés mentén (merőlegesen).
def widen(svg, k, pcolors, vcolors):
    dx,dy = 0.789*k, -0.614*k
    def rep(m):
        tag=m.group(0); fill=re.search(r'fill="([^"]*)"',tag).group(1)
        if fill in vcolors: return tag.replace('<path ', f'<path transform="translate({dx:.2f} {dy:.2f})" ',1)
        if fill in pcolors: return tag.replace('<path ', f'<path transform="translate({-dx:.2f} {-dy:.2f})" ',1)
        return tag
    return re.sub(r'<path [^>]*?fill="[^"]*"', rep, svg)
