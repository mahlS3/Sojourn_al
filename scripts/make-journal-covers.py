"""Makes the 1200 x 630 link-preview covers for journal posts.
Run from the repo root: python3 scripts/make-journal-covers.py
Each cover is the post's photo on the left and its title on warm paper on the right."""
import re, textwrap
from PIL import Image, ImageDraw, ImageFont

SERIF = "/usr/share/fonts/truetype/liberation/LiberationSerif-Italic.ttf"
SANS = "/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf"
src = open("src/content/journal.ts").read()
for block in src.split('\n    slug: "')[1:]:
    slug = block.split('"')[0]
    title = re.search(r'title: "([^"]+)"', block).group(1)
    kicker = re.search(r'kicker: "([^"]+)"', block).group(1)
    photo = re.search(r'photo: `\$\{S\}/([^`]+)`', block).group(1)
    im = Image.open(f"public/images/story/{photo}").convert("RGB")
    w, h = 520, 630
    s = max(w / im.width, h / im.height)
    im = im.resize((int(im.width * s) + 1, int(im.height * s) + 1))
    im = im.crop(((im.width - w) // 2, (im.height - h) // 2, (im.width - w) // 2 + w, (im.height - h) // 2 + h))
    c = Image.new("RGB", (1200, 630), (251, 247, 240))
    c.paste(im, (0, 0))
    d = ImageDraw.Draw(c)
    d.rectangle((520, 0, 532, 630), fill=(184, 50, 42))
    d.text((580, 70), "Sojournal", font=ImageFont.truetype(SERIF, 34), fill=(20, 37, 61))
    d.text((580, 128), kicker.upper(), font=ImageFont.truetype(SANS, 20), fill=(184, 50, 42))
    size = 54 if len(title) < 60 else 44
    font = ImageFont.truetype(SERIF, size)
    lines = textwrap.wrap(title, width=21 if size == 54 else 26)
    y = 180
    for line in lines[:6]:
        d.text((580, y), line, font=font, fill=(20, 37, 61))
        y += int(size * 1.28)
    d.text((580, 560), "Travel journal guides · free printable pages", font=ImageFont.truetype(SANS, 20), fill=(90, 106, 128))
    c.save(f"public/images/journal/{slug}.jpg", quality=85)
    print(slug)
