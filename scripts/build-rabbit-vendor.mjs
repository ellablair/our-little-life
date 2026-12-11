import { mkdir, copyFile } from 'node:fs/promises';
const target = new URL('../assets/rabbit-village/vendor/', import.meta.url);
await mkdir(target, { recursive: true });
for (const file of ['three.module.js', 'three.core.js']) await copyFile(new URL('../node_modules/three/build/' + file, import.meta.url), new URL(file, target));
await copyFile(new URL('../node_modules/three/LICENSE', import.meta.url), new URL('LICENSE.txt', target));
