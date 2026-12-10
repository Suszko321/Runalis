"""Build the Bellwade sprite atlases from the original transparent masters."""
from collections import deque
from pathlib import Path

from PIL import Image, ImageColor, ImageFilter

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "assets/art/source/bellwade"
SPRITES = ROOT / "assets/art/sprites"

BLOOM_PALETTE = """
12191b 182124 202a2a 293535 344343 435654 5c7069 7d9080
242724 33382f 444a39 565d44 6b7053 818365 999577
2c2523 41342c 584536 725a40 947450 a78b62
69544e 8c6d62 a78a79 c2a898 ddcbc0 e9ddcf
""".split()
RITUAL_PALETTE = """
181619 282123 39302a 514239 6c5e52 8d7c69 b7a994
40261f 633526 874931 a5603a a17d52 c7a16a dec38b
67331e 9f4a1f d16e29 e49639 f9b75b f8d38c ffe7b2
""".split()


def palette(values):
    return [ImageColor.getrgb("#" + value) for value in values]


def extract(image, col, row, cols, rows, trim=None):
    cell = image.crop((col * image.width // cols, row * image.height // rows,
                       (col + 1) * image.width // cols, (row + 1) * image.height // rows))
    if trim:
        cell = cell.crop(trim)
    mask = cell.getchannel("A").point(lambda a: 255 if a >= 180 else 0)
    return cell.crop(mask.getbbox())


def remove_specks(image):
    """Preserve connected clusters and remove isolated downsampled debris."""
    pixels = image.load()
    opaque = {(x, y) for y in range(image.height) for x in range(image.width) if pixels[x, y][3]}
    while opaque:
        first = opaque.pop()
        cluster = [first]
        queue = deque([first])
        while queue:
            x, y = queue.popleft()
            for dy in (-1, 0, 1):
                for dx in (-1, 0, 1):
                    near = (x + dx, y + dy)
                    if near in opaque:
                        opaque.remove(near)
                        queue.append(near)
                        cluster.append(near)
        if len(cluster) < 3:
            for at in cluster:
                pixels[at] = (0, 0, 0, 0)


def clean(source, size, colors):
    # Area sampling resolves the oversized guide, then the chosen material
    # ramps and binary alpha define the final native grid.
    small = source.resize(size, Image.Resampling.BOX)
    output = Image.new("RGBA", size)
    values = []
    for r, g, b, a in getattr(small, "get_flattened_data", small.getdata)():
        if a < 150:
            values.append((0, 0, 0, 0))
            continue
        best = min(colors, key=lambda p:
                   2 * (p[0] - r) ** 2 + 3 * (p[1] - g) ** 2 + (p[2] - b) ** 2)
        values.append((*best, 255))
    output.putdata(values)
    remove_specks(output)
    mask = output.getchannel("A")
    inset = mask.filter(ImageFilter.MinFilter(3))
    pixels = output.load()
    # A one-pixel ink edge separates dark roots from the old mill floor.
    for y in range(size[1]):
        for x in range(size[0]):
            if mask.getpixel((x, y)) and not inset.getpixel((x, y)):
                r, g, b, _ = pixels[x, y]
                pixels[x, y] = (*colors[0], 255) if r + g + b < 255 else (*colors[1], 255)
    return output


def pack_bloom():
    master = Image.open(SOURCE / "tavin-source.png").convert("RGBA")
    mercy = Image.open(SOURCE / "tavin-mercy-source.png").convert("RGBA")
    atlas = Image.new("RGBA", (560, 200))
    # Anchor the root cradle beneath the pelvis in every pose. The wider
    # casting tendrils and reaching hand have space to move on either side.
    cradle = (199, 193, 194, 199, 184, 197, 194, 191)
    trims = {4: (0, 0, 416, 443), 5: (1, 0, 436, 443)}
    for index, ground_x in enumerate(cradle):
        col, row = index % 4, index // 4
        source = extract(master, col, row, 4, 2, trims.get(index))
        size = tuple(round(value * .236) for value in source.size)
        sprite = clean(source, size, palette(BLOOM_PALETTE))
        atlas.alpha_composite(sprite, (col * 112 + 56 - round(ground_x * .236), row * 100 + 93 - sprite.height))
    for row, ground_x in enumerate((435, 440)):
        source = extract(mercy, row, 0, 2, 1)
        size = tuple(round(value * .105) for value in source.size)
        sprite = clean(source, size, palette(BLOOM_PALETTE))
        atlas.alpha_composite(sprite, (4 * 112 + 56 - round(ground_x * .105), row * 100 + 93 - sprite.height))
    atlas.save(SPRITES / "bellwade-drowned-bloom.png", optimize=True)


def pack_ritual_kit():
    master = Image.open(SOURCE / "lysa-source.png").convert("RGBA")
    atlas = Image.new("RGBA", (72, 24))
    for col, size in enumerate(((9, 8), (14, 18), (15, 13))):
        source = extract(master, col, 0, 3, 1)
        sprite = clean(source, size, palette(RITUAL_PALETTE))
        atlas.alpha_composite(sprite, (col * 24 + (24 - sprite.width) // 2, (24 - sprite.height) // 2))
    atlas.save(SPRITES / "bellwade-ritual-kit.png", optimize=True)


def pack_debris():
    # Hand-placed contact fragments. Right is the direction along a lane.
    stamps = (
        (".....xx...", "...xxgx.xx", "..xggxxggx", "xxggxxgxx.", ".xxx.xx..."),
        ("........xx..", "......xxggxx", ".....xggxx..", "....xggx....",
         "..xxggx.....", "xxgggx......", ".xxx.x......"),
        (".......~....", "......~W~~..", "....~~WWWW~.", "..~~WW~~..~.",
         "~~WWW~......", ".~~~....~..."),
        ("....x...", "...xoxx.", "..xooox.", "...xxx..", "......o."),
    )
    ink = {key: ImageColor.getrgb(color) for key, color in {
        "x": "#192524", "g": "#91aa81", "~": "#7badae", "W": "#d3ebe0", "o": "#978872"
    }.items()}
    atlas = Image.new("RGBA", (64, 16))
    for col, rows in enumerate(stamps):
        for y, row in enumerate(rows):
            for x, pixel in enumerate(row):
                if pixel in ink:
                    atlas.putpixel((col * 16 + 2 + x, 3 + y), (*ink[pixel], 255))
    atlas.save(SPRITES / "bellwade-impact-debris.png", optimize=True)


if __name__ == "__main__":
    pack_bloom()
    pack_ritual_kit()
    pack_debris()
