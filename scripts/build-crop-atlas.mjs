// Normalize the reviewed generated sprites with a shared ground-level anchor.
// Requires ImageMagick 7. The original image remains in editor-auth/crops-v1.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { CROP_COLUMNS as crops, CROP_CELL as cell, CROP_BASELINE as baseline } from '../assets/rabbit-village/crops-v1/frames.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const source = join(root, 'editor-auth/crops-v1/source.png');
const target = join(root, 'assets/rabbit-village/crops-v1');
const temporary = mkdtempSync(join(tmpdir(), 'garden-crop-atlas-'));
const heights = [180, 140, 192, 175, 185, 198, 150, 150];
const rows = [
  { y: 0, cuts: [0,248,496,744,991,1239,1487,1735], scale: .5, boxes: [
    [53,65,196,183],[51,78,184,183],[33,50,203,183],[40,65,203,183],
    [42,49,207,182],[47,37,192,182],[36,62,188,182],[26,59,203,182],
  ] },
  { y: 220, cuts: [0,248,496,744,991,1239,1487,1735], scale: .8, boxes: [
    [37,64,204,223],[40,101,207,224],[12,36,218,224],[17,78,206,222],
    [25,60,211,223],[35,36,209,224],[24,79,204,223],[9,76,221,222],
  ] },
  { y: 480, cuts: [0,248,491,736,991,1239,1486,1724], scale: 1, boxes: [
    [14,53,223,261],[15,96,215,263],[2,35,221,264],[2,46,240,263],
    [4,38,217,264],[12,17,217,265],[2,98,214,264],[2,70,245,261],
  ] },
];

const frames = [];
for (const [stage, row] of rows.entries()) {
  for (const [column, crop] of crops.entries()) {
    const [left, top, right, bottom] = row.boxes[column];
    const x = row.cuts[column] + Math.max(0, left - 2);
    const y = row.y + top - 2;
    const width = right - Math.max(0, left - 2) + 2;
    const height = bottom - top + 4;
    const frame = join(temporary, crop + '-' + stage + '.png');
    execFileSync('magick', [source, '-crop', `${width}x${height}+${x}+${y}`, '+repage',
      '-resize', `${Math.round(190 * row.scale)}x${Math.round(heights[column] * row.scale)}`,
      '-background', 'none', '-gravity', 'south', '-extent', `${cell}x${baseline}`,
      '-gravity', 'north', '-extent', `${cell}x${cell}`, frame]);
    frames.push(frame);
  }
}

const output = join(target, 'plants.webp');
execFileSync('magick', ['montage', ...frames, '-tile', '8x3', '-geometry', '224x224+0+0',
  '-background', 'none', '-quality', '88', '-define', 'webp:alpha-quality=100', output]);
const data = readFileSync(output);
const dimensions = execFileSync('magick', ['identify', '-format', '%w %h %[channels]', output], { encoding: 'utf8' });
const alpha = Number(execFileSync('magick', [output, '-alpha', 'extract', '-format', '%[fx:mean]', 'info:'], { encoding: 'utf8' }));
if (!dimensions.startsWith('1792 672 ') || !dimensions.includes('rgba') || alpha <= 0 || alpha >= 1 || data.length > 350000) {
  throw new Error('Crop atlas dimensions, transparency or download budget failed.');
}
writeFileSync(join(target, 'manifest.json'), JSON.stringify({
  source: 'editor-auth/crops-v1/source.png',
  source_sha256: createHash('sha256').update(readFileSync(source)).digest('hex'),
  tool: 'OpenAI built-in imagegen',
  processing: 'Reviewed source bounds, aspect-preserving resize, shared root baseline, WebP atlas.',
  crops, stages: ['seedling', 'growing', 'ripe'],
  cell, baseline, columns: 8, rows: 3, width: cell * 8, height: cell * 3,
  file: 'plants.webp', bytes: data.length,
  sha256: createHash('sha256').update(data).digest('hex'),
  technical_checks_passed: true,
}, null, 2) + '\n');
console.log('Built crop atlas, ' + data.length + ' bytes.');
