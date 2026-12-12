"""Slice generated inventory families, preserve alpha, and pack padded runtime atlases.

Sources are retained unchanged under editor-auth; only normalization/compression happens here.
Run with a Python environment containing Pillow, for example data/inventory-art-tools/bin/python.
"""
import hashlib
import json
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SOURCE = ROOT / 'editor-auth/inventory-painted-v1'
DEST = ROOT / 'assets/rabbit-village/inventory-painted-v1'
REVIEW = ROOT / 'data/inventory-art-review'
CELL, INSET = 256, 16
FAMILIES = {
    'harvest': [
        'wood', 'stone', 'material:plank', 'material:glass',
        'supply:compost', 'crop:carrot', 'crop:radish', 'crop:lettuce',
        'crop:tomato', 'crop:potato', 'crop:corn', 'crop:strawberry',
        'crop:pumpkin', 'fish:minnow', 'fish:carp', 'fish:perch',
    ],
    'home': [
        'furniture:bed', 'furniture:table', 'furniture:chair', 'furniture:sofa',
        'furniture:shelf', 'furniture:lamp', 'furniture:plant', 'furniture:rug',
        'project:house', 'project:cottage', 'project:beds', 'project:tools',
        'project:irrigation', 'project:kitchen', 'project:greenhouse', 'coins',
    ],
    'pantry': [
        'seed:carrot', 'seed:radish', 'seed:lettuce', 'seed:tomato',
        'seed:potato', 'seed:corn', 'seed:strawberry', 'seed:pumpkin',
        'meal:stew', 'meal:salad', 'meal:berryjam', 'fallback',
    ],
}

def cut_at_gap(values, expected, radius):
    """Choose an empty gutter close to the intended grid division, not a hard cell edge."""
    lo, hi = max(2, round(expected-radius)), min(len(values)-3, round(expected+radius))
    return min(range(lo, hi+1), key=lambda i: (sum(values[i-2:i+3]), abs(i-expected)))

def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()

def main():
    DEST.mkdir(parents=True, exist_ok=True)
    (REVIEW/'icons').mkdir(parents=True, exist_ok=True)
    metadata = {
        'version': 1, 'style': 'Painted woodland inventory with volumetric materials',
        'cell_size': CELL, 'transparent_padding': INSET,
        'source': {'kind': 'generated', 'tool': 'built-in image_gen',
                   'prompts': 'editor-auth/inventory-painted-v1/prompts.json',
                   'license': 'Original assets generated for this project; no copied game artwork or external asset pack.'},
        'normalization': 'Find transparent grid gutters, trim alpha bounds, contain at 224px, center in transparent 256px cells. Preserve source PNGs unchanged.',
        'sheets': {}, 'items': {}, 'technical_checks_passed': False,
    }
    runtime, sheets = {}, {}
    for family, names in FAMILIES.items():
        rows = len(names)//4
        path = SOURCE/(family+'-source.png')
        image = Image.open(path).convert('RGBA')
        alpha = image.getchannel('A')
        assert alpha.getextrema()[0] == 0 and alpha.getextrema()[1] > 128, 'Expected real alpha transparency'
        solid = alpha.point(lambda a: 255 if a >= 32 else 0)
        y_density = list(solid.resize((1, image.height), Image.Resampling.BOX).tobytes())
        ys = [0] + [cut_at_gap(y_density, image.height*r/rows, image.height/rows*.08) for r in range(1, rows)] + [image.height]
        atlas = Image.new('RGBA', (CELL*4, CELL*rows))
        slices = []
        for row in range(rows):
            row_mask = solid.crop((0, ys[row], image.width, ys[row+1]))
            density = list(row_mask.resize((image.width, 1), Image.Resampling.BOX).tobytes())
            xs = [0] + [cut_at_gap(density, image.width*c/4, image.width/4*.08) for c in range(1, 4)] + [image.width]
            for col in range(4):
                key = names[row*4+col]
                box = (xs[col], ys[row], xs[col+1], ys[row+1])
                raw = image.crop(box)
                bounds = raw.getchannel('A').point(lambda a: 255 if a >= 32 else 0).getbbox()
                assert bounds, key+' is empty'
                left, top, right, bottom = bounds
                # A thin allowance preserves antialiased contours beyond the measured solid body.
                trim = (max(0, left-3), max(0, top-3), min(raw.width, right+3), min(raw.height, bottom+3))
                sprite = raw.crop(trim)
                sprite.thumbnail((CELL-INSET*2, CELL-INSET*2), Image.Resampling.LANCZOS)
                tile = Image.new('RGBA', (CELL, CELL))
                tile.alpha_composite(sprite, ((CELL-sprite.width)//2, (CELL-sprite.height)//2))
                assert tile.getchannel('A').getbbox()[0] >= INSET, key+' has insufficient gutter'
                assert tile.getchannel('A').getbbox()[1] >= INSET, key+' has insufficient gutter'
                tile.save(REVIEW/'icons'/(key.replace(':','-')+'.png'))
                atlas.alpha_composite(tile, (col*CELL, row*CELL))
                record = {'sheet': family, 'x': col*CELL, 'y': row*CELL, 'size': CELL}
                runtime[key] = record
                metadata['items'][key] = {**record, 'source_cell': list(box), 'source_content_bounds': list(bounds),
                    'pivot': [0.5, 0.5], 'display_sizes': [29,52,58,70,100],
                    'collision': 'none; decorative inventory art', 'technical_checks_passed': True}
                slices.append({'key': key, 'crop': list(box), 'alpha_bounds': list(bounds)})
        target = DEST/(family+'-atlas.webp')
        atlas.save(target, 'WEBP', quality=92, method=6, exact=True)
        with Image.open(target) as final:
            assert final.size == atlas.size
            assert final.getchannel('A').getextrema()[0] == 0
        sheets[family] = {'file': family+'-atlas.webp', 'width': atlas.width, 'height': atlas.height}
        metadata['sheets'][family] = {**sheets[family], 'bytes': target.stat().st_size,
            'sha256': sha(target), 'source_file': str(path.relative_to(ROOT)), 'source_sha256': sha(path),
            'source_size': list(image.size), 'filter': 'linear / browser image resampling', 'technical_checks_passed': True}
        (REVIEW/(family+'-slices.json')).write_text(json.dumps(slices, indent=2))
        atlas.save(REVIEW/(family+'-normalized.png'))
    metadata['technical_checks_passed'] = True
    metadata['review'] = 'See editor-auth/inventory-painted-v1/README.md for native-scale review and approval status.'
    (DEST/'manifest.json').write_text(json.dumps(metadata, indent=2)+'\n')
    js = '// Generated by scripts/build-inventory-atlases.py; padded decorative sprites only.\n'
    js += 'export const PAINTED_ITEMS = '+json.dumps(runtime)+';\n'
    js += 'export const PAINTED_SHEETS = '+json.dumps(sheets)+';\n'
    (DEST/'regions.mjs').write_text(js)
    print(json.dumps({'items': len(runtime), 'sheets': len(sheets), 'runtime_bytes': sum(v['bytes'] for v in metadata['sheets'].values())}))

if __name__ == '__main__':
    main()
