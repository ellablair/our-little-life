import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const source = join(root, 'editor-auth/action-arms-v1/source.png');
const cells = JSON.parse(readFileSync(join(root, 'editor-auth/action-arms-v1/cells.json')));
const temporary = mkdtempSync(join(tmpdir(), 'bunny-action-bodies-'));
const frames = [];
for (const cell of cells) {
  const [sx, sy, sw, sh] = cell.source, [x, y, width, height] = cell.target;
  const frame = join(temporary, cell.row + '-' + cell.column + '.png');
  execFileSync('magick', [source, '-crop', `${sw}x${sh}+${sx}+${sy}`, '+repage',
    '-resize', `${width}x${height}!`, '-background', 'none', '-gravity', 'northwest',
    '-extent', '384x384', '-roll', `+${x}+${y}`, frame]);
  frames.push(frame);
}
const output = join(root, 'assets/rabbit-village/action-arms-v1/bodies.webp');
execFileSync('magick', ['montage', ...frames, '-tile', '2x4', '-geometry', '384x384+0+0',
  '-background', 'none', '-quality', '91', '-define', 'webp:alpha-quality=100', output]);
const data = readFileSync(output);
const dimensions=execFileSync('magick',['identify','-format','%w %h %[channels]',output],{encoding:'utf8'});
const alpha=Number(execFileSync('magick',[output,'-alpha','extract','-format','%[fx:mean]','info:'],{encoding:'utf8'}));
if(!dimensions.startsWith('768 1536 ')||!dimensions.includes('rgba')||alpha<=0||alpha>=1||data.length>180000){
  throw new Error('Action body dimensions, transparency or download budget failed.');
}
writeFileSync(join(root, 'assets/rabbit-village/action-arms-v1/manifest.json'), JSON.stringify({
  source: 'editor-auth/action-arms-v1/source.png',
  source_sha256: createHash('sha256').update(readFileSync(source)).digest('hex'),
  tool: 'OpenAI built-in imagegen edit',
  processing: 'Armless bodies normalized to the existing per-character sprite bounds and feet anchors.',
  width: 768, height: 1536, columns: 2, rows: 4, cell: 384,
  file: 'bodies.webp', bytes: data.length,
  sha256: createHash('sha256').update(data).digest('hex'),
  technical_checks_passed: true,
}, null, 2) + '\n');
console.log('Built action body atlas, ' + data.length + ' bytes.');
