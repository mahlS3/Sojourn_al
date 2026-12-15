"""Builds the sojourn(al) wordmark, icons, favicons and the home link preview.

Fonts: Instrument Serif (Regular, Italic) and Inter, free from github.com/google/fonts (OFL).
Run:  python3 scripts/make-logo.py /path/to/fonts
Writes public/brand/*, src/app/icon.png, apple-icon.png, favicon.ico, opengraph-image.png.
"""
import os, sys
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from PIL import Image, ImageDraw, ImageFont

FONTS = sys.argv[1] if len(sys.argv) > 1 else os.path.expanduser('~/fonts')
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BRAND = os.path.join(ROOT, 'public', 'brand'); os.makedirs(BRAND, exist_ok=True)
APP = os.path.join(ROOT, 'src', 'app')
REG = os.path.join(FONTS, 'InstrumentSerif-Regular.ttf'); ITA = os.path.join(FONTS, 'InstrumentSerif-Italic.ttf')
INK, GREY = '#121212', '#9A9A9A'
PAREN_PULL = -45 / 760  # em: tucks "(" in toward "sojourn"

def runs_for(word):
    if word == 'wordmark':
        return [('sojourn', REG, 'ink', 0.0), ('(', ITA, 'grey', PAREN_PULL), ('al', ITA, 'ink', 0.0), (')', ITA, 'grey', 0.0)]
    return [('(', ITA, 'grey', 0.0), ('al', ITA, 'ink', 0.0), (')', ITA, 'grey', 0.0)]

def outline(word):
    """Glyph paths in font units (y down), positioned with HarfBuzz/raqm kerning via PIL."""
    paths, x = [], 0.0
    for text, path, colour, pull in runs_for(word):
        x += pull * 1000
        tt = TTFont(path); gs = tt.getGlyphSet(); cmap = tt.getBestCmap()
        pf = ImageFont.truetype(path, 1000, layout_engine=ImageFont.Layout.RAQM)
        for i, ch in enumerate(text):
            gx = x + pf.getlength(text[:i])
            pen = SVGPathPen(gs)
            gs[cmap[ord(ch)]].draw(TransformPen(pen, (1, 0, 0, -1, gx, 0)))
            paths.append((colour, pen.getCommands()))
        x += pf.getlength(text)
    return paths, x

def svg(word, ink=INK, grey=GREY, pad=40):
    paths, w = outline(word)
    top, bot = -990, 310  # ascent/descent of Instrument Serif
    # measure tight bounds from a raster to crop nicely
    vb = (-pad, top + 180 - pad, w + 2 * pad, (bot - 60) - (top + 180) + 2 * pad)
    body = ''.join(f'<path fill="{ink if c == "ink" else grey}" d="{d}"/>' for c, d in paths)
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vb[0]:.0f} {vb[1]:.0f} {vb[2]:.0f} {vb[3]:.0f}" '
            f'role="img" aria-label="Sojournal">{body}</svg>\n')

def raster(word, height, ink=(18, 18, 18, 255), grey=(154, 154, 154, 255)):
    """Transparent PNG of the mark, cropped tight, cap-to-descender about `height` px."""
    size = int(height * 1.25); x = int(size * 0.2); y = int(size * 1.2)
    im = Image.new('RGBA', (int(size * 7), int(size * 1.8)), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    for text, path, colour, pull in runs_for(word):
        x += pull * size
        f = ImageFont.truetype(path, size, layout_engine=ImageFont.Layout.RAQM)
        d.text((x, y), text, font=f, fill=ink if colour == 'ink' else grey, anchor='ls'); x += f.getlength(text)
    return im.crop(im.getchannel('A').getbbox())

def on(bg, mark, W, H, frac):
    s = min(W * frac / mark.width, H * frac / mark.height)
    m = mark.resize((round(mark.width * s), round(mark.height * s)), Image.LANCZOS)
    out = Image.new('RGBA', (W, H), bg); out.alpha_composite(m, ((W - m.width) // 2, (H - m.height) // 2)); return out

for name, word in (('sojournal-wordmark', 'wordmark'), ('sojournal-icon', 'icon')):
    open(os.path.join(BRAND, name + '.svg'), 'w').write(svg(word))
    open(os.path.join(BRAND, name + '-cream.svg'), 'w').write(svg(word, ink='#F3E6D0', grey='#A99F90'))

WHITE = (255, 255, 255, 255)
wm = raster('wordmark', 600); wm.save(os.path.join(BRAND, 'sojournal-wordmark.png'))
on(WHITE, wm, 2400, 1000, 0.8).convert('RGB').save(os.path.join(BRAND, 'sojournal-wordmark-white.png'))
ic = raster('icon', 900)
sq = on(WHITE, ic, 1080, 1080, 0.6); sq.convert('RGB').save(os.path.join(BRAND, 'sojournal-profile-1080.png'))
tight = on(WHITE, ic, 1024, 1024, 0.9)
tight.resize((512, 512), Image.LANCZOS).convert('RGB').save(os.path.join(APP, 'icon.png'))
on(WHITE, ic, 1080, 1080, 0.72).resize((180, 180), Image.LANCZOS).convert('RGB').save(os.path.join(APP, 'apple-icon.png'))
tight.save(os.path.join(APP, 'favicon.ico'), sizes=[(16, 16), (32, 32), (48, 48)])

# Home link preview: Bangkok sunrise on the left, the wordmark on white on the right.
og = Image.new('RGB', (1200, 630), (255, 255, 255))
photo = Image.open(os.path.join(ROOT, 'public/images/story/bangkok-sunrise.jpg')).convert('RGB')
s = max(560 / photo.width, 630 / photo.height); photo = photo.resize((round(photo.width * s), round(photo.height * s)), Image.LANCZOS)
og.paste(photo.crop(((photo.width - 560) // 2, (photo.height - 630) // 2, (photo.width - 560) // 2 + 560, (photo.height - 630) // 2 + 630)), (0, 0))
m = raster('wordmark', 100); og.paste(m, (624, 120), m)
d = ImageDraw.Draw(og); inter = os.path.join(FONTS, 'Inter.ttf')
f40 = ImageFont.truetype(inter, 40); f26 = ImageFont.truetype(inter, 26); f24 = ImageFont.truetype(inter, 24)
d.multiline_text((626, 290), 'A travel journal\nfor every taste', font=f40, fill='#121212', spacing=10)
pill = 'Free printable pages & stickers'; pw = d.textlength(pill, font=f26)
d.rounded_rectangle([626, 392, 626 + pw + 44, 444], radius=26, fill='#B8322A'); d.text((648, 418), pill, font=f26, fill='#FFFFFF', anchor='lm')
d.text((626, 500), 'Vintage · Minimalist · Emo · Anime · Party', font=f24, fill='#6B6B6B')
og.save(os.path.join(APP, 'opengraph-image.png'))
print('ok')
