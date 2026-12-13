"""Slice the matching reverse-view sprites onto a padded transparent atlas."""
import json
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SOURCE = ROOT / 'editor-auth/furniture-turns/source.png'
DEST = ROOT / 'assets/rabbit-village/cottage-v4'
image = Image.open(SOURCE).convert('RGBA')
atlas = Image.new('RGBA', (1024, 512))
cells = {}
for index, name in enumerate(['bed', 'bed', 'chair', 'chair', 'shelf', 'shelf', 'sofa', 'sofa']):
    col, row = index % 4, index // 4
    crop = image.crop((col * image.width // 4, row * image.height // 2,
                       (col + 1) * image.width // 4, (row + 1) * image.height // 2))
    bounds = crop.getchannel('A').point(lambda a: 255 if a > 32 else 0).getbbox()
    assert bounds and bounds[0] > 0 and bounds[1] > 0
    bounds = (max(0, bounds[0]-2), max(0, bounds[1]-2),
              min(crop.width, bounds[2]+2), min(crop.height, bounds[3]+2))
    sprite = crop.crop(bounds)
    sprite.thumbnail((230, 230), Image.Resampling.LANCZOS)
    x, y = col * 256 + (256-sprite.width)//2, row * 256 + 248-sprite.height
    atlas.paste(sprite, (x, y))
    cells.setdefault(name, []).append(dict(x=x, y=y, w=sprite.width, h=sprite.height))
atlas.save(DEST / 'furniture-reverse.webp', quality=92, method=6)
(DEST / 'reverse-cells.mjs').write_text('export const REVERSE_CELLS = '+json.dumps(cells)+';\n')
metadata = dict(size=[1024, 512], cells=cells, source='Built-in image_gen',
                source_file='editor-auth/furniture-turns/source.png',
                technical_checks_passed=True)
(DEST / 'furniture-reverse.json').write_text(json.dumps(metadata, indent=2))
preview = Image.new('RGBA', atlas.size, '#eadcc4')
preview.alpha_composite(atlas)
preview.convert('RGB').save(ROOT / 'data/review/reverse-contact.jpg')
print('Normalized', sum(map(len, cells.values())), 'reverse views')
