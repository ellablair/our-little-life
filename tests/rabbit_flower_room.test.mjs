import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { flowerRoomView, drawFlowerRoom } from '../assets/rabbit-village/flower-terrarium.mjs';
import { FLOWER_BEDS, FLOWER_BENCH, SPACES, spaceExit } from '../assets/rabbit-village/village-spaces.mjs';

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

test('desk, planters and exit stay aligned and reachable after resizing', () => {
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
