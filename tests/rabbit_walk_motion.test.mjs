import test from 'node:test';
import assert from 'node:assert/strict';
import { WalkMotion } from '../assets/rabbit-village/walk-motion.mjs';

const still = { x: 0, y: 0, rotation: 0, scaleX: 1, scaleY: 1 };
const player = () => ({ x: 4, y: 5, zone: 'outside', movedAt: 0 });

test('fresh movement timestamps and turning in place do not jiggle a stationary player', () => {
  const gait = new WalkMotion(), p = player();
  for (let time = 0; time <= 600; time += 16) {
    p.movedAt = time; p.heading = time / 100;
    assert.deepEqual(gait.sample('Ella', p, time), still);
  }
});

test('real walking gives a bounded soft wobble, holds between network packets and settles to rest', () => {
  const gait = new WalkMotion(), p = player();
  gait.sample('Ella', p, 0);
  let pose;
  for (let time = 16; time <= 192; time += 16) { p.x += .04; pose = gait.sample('Ella', p, time); }
  assert.ok(Math.abs(pose.rotation) > .01);
  assert.ok(pose.scaleX !== 1 && pose.scaleY !== 1);
  assert.ok(Math.abs(pose.rotation) <= .065 && Math.abs(pose.x) <= .035 && Math.abs(pose.y) <= .045);
  assert.ok(gait.sample('Ella', p, 240).scaleX !== 1);
  for (let time = 256; time <= 768; time += 16) pose = gait.sample('Ella', p, time);
  assert.deepEqual(pose, still);
  assert.deepEqual(gait.sample('Blair', player(), 768), still);
});

test('seating, teleports, time gaps and reduced motion reset the pose without changing game data', () => {
  for (const stop of ['lakeside', 'teleport', 'time-gap', 'reduced']) {
    const gait = new WalkMotion(), p = player(); gait.sample('Ella', p, 0);
    for (let time = 16; time <= 192; time += 16) { p.y += .04; gait.sample('Ella', p, time); }
    if (stop === 'lakeside') p.zone = 'lakeside';
    if (stop === 'teleport') p.x += 2;
    const before = structuredClone(p);
    assert.deepEqual(gait.sample('Ella', p, stop === 'time-gap' ? 900 : 208, stop === 'reduced'), still);
    assert.deepEqual(p, before);
  }
});
