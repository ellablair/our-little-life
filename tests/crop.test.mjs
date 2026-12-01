import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const window = {};
vm.runInNewContext(readFileSync(new URL('../admin/crop.js', import.meta.url), 'utf8'), { window });
const { rectangle, valid } = window.OursCrop;

test('crop shapes, zoom, and positions stay within the original photograph', () => {
  for (const [width, height] of [[2400, 4267], [4000, 2000], [700, 700]]) {
    for (const shape of ['1', '1.5', '1.7777777777777777', '0.5625', 'original']) {
      for (const zoom of [1, 2.5, 4]) {
        for (const horizontal of [0, 50, 100]) {
          const crop = rectangle('photo.jpg', width, height, shape, zoom, horizontal, 100);
          assert.equal(valid(crop, 'photo.jpg'), true);
          const expected = shape === 'original' ? width / height : Number(shape);
          assert.ok(Math.abs(crop.width / crop.height - expected) < 0.015);
          assert.equal(crop.y + crop.height, height);
        }
      }
    }
  }
});

test('a crop for another photo, broken dimensions, or an out-of-bounds crop is rejected', () => {
  const crop = rectangle('original.jpg', 1200, 800, '1.5', 1, 50, 50);
  assert.equal(valid(crop, 'replacement.jpg'), false);
  assert.equal(valid({ ...crop, width: -1 }, 'original.jpg'), false);
  assert.equal(valid({ ...crop, x: 1200 }, 'original.jpg'), false);
  assert.equal(valid({ ...crop, width: NaN }, 'original.jpg'), false);
  assert.equal(rectangle('bad.jpg', 0, 800, '1', 1, 50, 50), null);
});

test('the original shape without zoom retains the whole image and does not modify its source', () => {
  const crop = rectangle('/assets/photos/original.jpg', 1080, 1920, 'original', 1, 0, 100);
  assert.equal(crop.source, '/assets/photos/original.jpg');
  assert.deepEqual([crop.x, crop.y, crop.width, crop.height], [0, 0, 1080, 1920]);
});
