// Build responsive copies; originals and saved crop coordinates remain untouched.
import { readdirSync, readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
const root = process.cwd();
const tool = ['/opt/homebrew/bin/magick', '/usr/bin/magick', '/usr/bin/convert'].find(existsSync);
if (!tool) throw new Error('Install ImageMagick to build responsive image copies.');
const originals = [];
for (const folder of ['assets/photos', 'assets/workshop']) {
  if (existsSync(folder)) for (const file of readdirSync(folder)) if (/\.(png|jpe?g|webp)$/i.test(file)) originals.push(`${folder}/${file}`);
}
originals.push(...['frieren-himmel.png', 'mimic-rescue.png', 'journal-mascot-hd.webp', 'moments-mascot-hd.webp'].map(file => `assets/${file}`));
mkdirSync('assets/optimized', { recursive: true });
mkdirSync('_data', { recursive: true });
const manifest = {};
for (const file of originals) {
  if (!existsSync(file)) continue;
  const [width, height] = execFileSync(tool, [file, '-auto-orient', '-format', '%w %h', 'info:'], { encoding: 'utf8' }).trim().split(' ').map(Number);
  const hash = createHash('sha256').update(readFileSync(file)).digest('hex').slice(0, 16);
  const variants = [...new Set([480, 960, 1600].map(size => Math.min(size, width)))].map(size => {
    const target = `assets/optimized/${hash}-${size}.webp`;
    if (!existsSync(target)) execFileSync(tool, [file, '-auto-orient', '-resize', `${size}x>`, '-strip', '-quality', '84', target]);
    return { width: size, path: '/' + target };
  });
  manifest['/' + file] = { width, height, variants };
}
writeFileSync(path.join(root, '_data/image_variants.json'), JSON.stringify(manifest, null, 2) + '\n');
console.log(`Responsive copies ready for ${originals.length} images. Originals preserved.`);
