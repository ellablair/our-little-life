import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { flowerRoomView, drawFlowerRoom } from '../assets/rabbit-village/flower-terrarium.mjs';
import { drawFlowerBed, flowerBedBounds } from '../assets/rabbit-village/flower-patch.mjs';
import { FLOWER_BEDS, FLOWER_BENCH, FLOWER_CROPS, SPACES, spaceExit } from '../assets/rabbit-village/village-spaces.mjs';

const room = SPACES['flower-house'];
const sizes = [[2048,915], [1440,900], [1024,768], [844,390], [390,780], [320,770], [2560,960]];
const epsilon = 1e-6;

test('one continuous flower room painting covers the camera without reflections', () => {
  const seen = new Set();
  for (const [width,height] of sizes) {
    const v = flowerRoomView(width,height);
    const halfW = width / (2 * v.scale), halfH = height / (2 * v.scale);
    assert.ok(v.x <= room.w/2 - halfW + epsilon && v.x + v.w >= room.w/2 + halfW - epsilon);
    assert.ok(v.y <= v.centerY - halfH + epsilon && v.y + v.h >= v.centerY + halfH - epsilon);
    const image = { naturalWidth: 1 }, draws = [];
    drawFlowerRoom({ save(){}, restore(){}, drawImage(...args){draws.push(args);} }, v, image);
    assert.deepEqual(draws, [[image, v.x, v.y, v.w, v.h]]);
    assert.ok(existsSync(new URL('../assets/rabbit-village/spaces-v1/' + v.asset + '.webp', import.meta.url)));
    seen.add(v.asset);
  }
  assert.equal(seen.size, 2);
});

test('desk, in-ground beds and exit stay aligned and reachable after resizing', () => {
  for (const [width,height] of sizes) {
    const v = flowerRoomView(width,height), b = v.bounds;
    assert.ok(Math.abs(b.y + b.height - room.obstacles[0][3]) < epsilon);
    assert.ok(Math.abs(b.x + b.width/2 - FLOWER_BENCH.x) < .1);
    for (const [x,y] of v.desk) {
      assert.ok(x >= b.x - epsilon && x <= b.x + b.width + epsilon);
      assert.ok(y >= b.y - epsilon && y <= b.y + b.height + epsilon);
    }
    for (const {x,y} of [...FLOWER_BEDS, spaceExit(room)]) {
      assert.ok(Math.abs(x - room.w/2) + .85 < width / (2 * v.scale));
      assert.ok(y - 1 > b.y + b.height);
      assert.ok(y + .5 < v.centerY + height / (2 * v.scale));
    }
  }
});

test('all twelve beds have separate tap areas and leave the centre path clear', () => {
  const bounds = FLOWER_BEDS.map(flowerBedBounds);
  assert.equal(bounds.length, 12);
  for (const [i, a] of bounds.entries()) {
    assert.ok(a.x + a.width < FLOWER_BENCH.x - .95 || a.x > FLOWER_BENCH.x + .95);
    assert.ok(a.y > room.obstacles[0][3]);
    for (const b of bounds.slice(i + 1)) {
      assert.ok(a.x + a.width <= b.x || b.x + b.width <= a.x ||
        a.y + a.height <= b.y || b.y + b.height <= a.y);
    }
  }
});

test('dry earth, watered sprouts and all seven clumps use the same plot through harvest', () => {
  const soil = {naturalWidth: 1024, naturalHeight: 512}, damp = {};
  const blooms = {naturalWidth: 960, naturalHeight: 640};
  const nemophila = {naturalWidth: 576, naturalHeight: 192};
  const sprites = { soil, damp, blooms, nemophila };
  const draws = [], cells = new Set();
  const g = {
    drawImage(...args) { draws.push(args); }, save(){}, restore(){}, translate(){},
    beginPath(){}, ellipse(){}, fill(){}, moveTo(){}, lineTo(){}, quadraticCurveTo(){}, stroke(){},
  };
  function at(bed, time) {
    draws.length = 0;
    drawFlowerBed(g, FLOWER_BEDS[2], bed, time, 2, sprites);
    return draws.map(row => row[0]);
  }
  for (const [crop, spec] of Object.entries(FLOWER_CROPS)) {
    const bed = { crop, wateredAt: null, durationMs: spec.minutes * 60000 };
    assert.deepEqual(at(bed, 0), [soil]);
    bed.wateredAt = 0;
    assert.deepEqual(at(bed, bed.durationMs - 1), [damp]);
    assert.deepEqual(at(bed, bed.durationMs), [damp, crop === "nemophila" ? nemophila : blooms]);
    const [sheet,x,y,w,h] = draws[1];
    assert.ok(x >= 0 && y >= 0 && x+w <= sheet.naturalWidth && y+h <= sheet.naturalHeight);
    cells.add([sheet === blooms,x,y].join(','));
    assert.deepEqual(at({crop:null, wateredAt:null}, bed.durationMs + 1), [soil]);
  }
  assert.equal(cells.size, 7);
  for (const name of ['garden-blooms','nemophila','garden-earth','village-glasshouse']) {
    assert.ok(existsSync(new URL('../assets/rabbit-village/spaces-v1/' + name + '.webp', import.meta.url)));
  }
});
