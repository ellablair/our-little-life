import test from 'node:test';
import assert from 'node:assert/strict';
import { WorldRenderer } from '../assets/rabbit-village/render-forest-v6.mjs';
import { CROPS, cropDuration } from '../assets/rabbit-village/homestead.mjs';
import { CROP_COLUMNS, CROP_CELL, cropStage } from '../assets/rabbit-village/crops-v1/frames.mjs';

test('fruit appears at harvest time, including fertilized, regrowing and older saved crops', () => {
  for (const crop of Object.keys(CROPS)) {
    for (const durationMs of [undefined, 30000, 64000]) {
      const plot = { x: 5, y: 11, crop, wateredAt: 0, durationMs };
      const duration = cropDuration(plot);
      assert.equal(cropStage({ ...plot, wateredAt: null }, duration * 10), 0);
      assert.equal(cropStage(plot, 0), 0);
      assert.equal(cropStage(plot, duration / 2), 1);
      assert.equal(cropStage(plot, duration - 1), 1);
      assert.equal(cropStage(plot, duration), 2);
      const calls = [];
      const renderer = Object.create(WorldRenderer.prototype);
      renderer.cropArt = { complete: true, naturalWidth: 1792 };
      renderer.g = { drawImage: (...args) => calls.push(args) };
      renderer.crop(plot, duration - 1);
      assert.equal(calls[0][1], CROP_COLUMNS.indexOf(crop) * CROP_CELL);
      assert.equal(calls[0][2], CROP_CELL);
    }
  }
});
