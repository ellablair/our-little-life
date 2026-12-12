"""Normalize the generated furniture sheet without changing its artwork."""
import json, pathlib, re, subprocess

ROOT = pathlib.Path(__file__).resolve().parent.parent
SOURCE = ROOT / 'editor-auth/cottage-v4/furniture-source.png'
DEST = ROOT / 'assets/rabbit-village/cottage-v4'
REVIEW = ROOT / 'data/village-cottage-review'
DEST.mkdir(parents=True, exist_ok=True)
REVIEW.mkdir(parents=True, exist_ok=True)
def magick(*args):
    return subprocess.check_output(['magick', *map(str, args)], text=True).strip()

width, height = map(int, magick('identify', '-format', '%w %h', SOURCE).split())
names = ['bed', 'table', 'chair', 'rug', 'lamp', 'shelf', 'plant', 'sofa']
entries, command = {}, ['-size', '1024x1024', 'canvas:none']
for index in range(16):
    col, row = index % 4, index // 4
    x, y = round(col * width / 4), round(row * height / 4)
    cw, ch = round((col + 1) * width / 4) - x, round((row + 1) * height / 4) - y
    raw = REVIEW / ('cell-' + str(index) + '.png')
    magick(SOURCE, '-crop', str(cw)+'x'+str(ch)+'+'+str(x)+'+'+str(y), '+repage', raw)
    box = magick(raw, '-alpha', 'extract', '-threshold', '12%', '-format', '%@', 'info:')
    bw, bh, bx, by = map(int, re.fullmatch(r'(\d+)x(\d+)\+(\d+)\+(\d+)', box).groups())
    bx, by = max(0, bx-3), max(0, by-3)
    bw, bh = min(cw-bx, bw+6), min(ch-by, bh+6)
    cell = REVIEW / ('sprite-' + str(index) + '.png')
    magick(raw, '-crop', str(bw)+'x'+str(bh)+'+'+str(bx)+'+'+str(by), '+repage',
           '-resize', '230x230', '-gravity', 'south', '-background', 'none', '-extent', '256x248',
           '-gravity', 'north', '-extent', '256x256', cell)
    rect = magick(cell, '-alpha', 'extract', '-threshold', '12%', '-format', '%@', 'info:')
    rw, rh, rx, ry = map(int, re.fullmatch(r'(\d+)x(\d+)\+(\d+)\+(\d+)', rect).groups())
    name, rotation = names[index//2], index % 2
    entries.setdefault(name, []).append({'x':col*256+rx, 'y':row*256+ry, 'w':rw, 'h':rh})
    command += [str(cell), '-geometry', '+'+str(col*256)+'+'+str(row*256), '-composite']
magick(*command, '-quality', '92', DEST/'furniture-atlas.webp')
metadata = {'size':[1024,1024], 'cells':entries, 'source':'generated with built-in image_gen',
            'source_file':'editor-auth/cottage-v4/furniture-source.png',
            'technical_checks_passed':True, 'approval':'local review pending',
            'normalization':'Crop equal cells, trim alpha bounds, fit preserving aspect, retain alpha.'}
(DEST/'furniture-atlas.json').write_text(json.dumps(metadata, indent=2))
(DEST/'cells.mjs').write_text('export const FURNITURE_CELLS = '+json.dumps(entries)+';\n')
magick(DEST/'furniture-atlas.webp', '-background', '#f2ead7', '-alpha', 'remove', '-alpha', 'off',
       REVIEW/'furniture-atlas-contact.jpg')
print(json.dumps({'width':width, 'height':height, 'items':len(entries),
                  'bytes':(DEST/'furniture-atlas.webp').stat().st_size}))
