import assert from 'node:assert/strict';
import test from 'node:test';
import { applyCommand, migrateWorld, newWorld, publicWorld } from '../assets/rabbit-village/model.mjs';
import { primaryInteraction } from '../assets/rabbit-village/gameplay.mjs';
import { FLOWER_BENCH } from '../assets/rabbit-village/village-spaces.mjs';

const Ella = '362587048', Blair = '125933835', now = 1_000_000;
const florist = actor => ({ action: 'send-bouquet', id: 'send-one-' + actor, text: ' 今天的花开了，留一束给你。 🌷 ' });
function setup() {
  const world = newWorld();
  world.house = { level: 1, site: 1, furniture: [] };
  Object.assign(world.players[Ella], { ...FLOWER_BENCH, y: FLOWER_BENCH.y + .55, zone: 'flower-house' });
  return world;
}

test('the workshop makes a bouquet available to send with a private note', () => {
  let world = setup();
  const input = florist(Ella);
  const target = { ...FLOWER_BENCH, kind: 'flower-bench' };
  assert.equal(primaryInteraction(publicWorld(world, Ella), Ella, target, now).menu, 'bouquet-workshop');
  assert.throws(() => applyCommand(world, Ella, input, now), /先扎一束花/);
  world.inventory['flower:tulip'] = world.inventory['flower:daisy'] = 1;
  world = applyCommand(world, Ella, { id: 'make-bouquet-1', action: 'make-bouquet' }, now);
  const sent = applyCommand(world, Ella, input, now);
  assert.equal(sent.inventory['flower:bouquet'], 0);
  assert.deepEqual(publicWorld(sent, Ella).bouquetInbox, []);
  assert.deepEqual(publicWorld(sent, Blair).bouquetInbox, [
    { id: input.id, actor: Ella, recipient: Blair, text: input.text.trim(), createdAt: now, openedAt: null },
  ]);
  assert.equal(Object.hasOwn(publicWorld(sent), 'bouquetInbox'), false);
  assert.equal(Object.hasOwn(publicWorld(sent, 'visitor'), 'bouquetGifts'), false);
  assert.equal(JSON.stringify(publicWorld(sent)).includes(input.text.trim()), false);
  assert.strictEqual(applyCommand(sent, Ella, input, now + 100), sent);
  sent.recent = [];
  assert.strictEqual(applyCommand(sent, Ella, input, now + 100), sent);
  assert.throws(() => applyCommand(sent, Ella, { ...input, text: '另一条留言' }, now), /已经用过了/);
});

test('blank, oversized and remote sends leave the bouquet in the shared inventory', () => {
  const world = setup();
  world.inventory['flower:bouquet'] = 1;
  const input = florist(Ella);
  assert.throws(() => applyCommand(world, Ella, { ...input, text: '  \t  ' }, now), /先写一句话/);
  assert.throws(() => applyCommand(world, Ella, { ...input, text: '花'.repeat(241) }, now), /最多 240 个字/);
  assert.throws(() => applyCommand(world, Blair, input, now), /走近花艺工作台/);
  assert.throws(() => applyCommand(world, 'visitor', input, now), /才?可以操作/);
  assert.equal(world.inventory['flower:bouquet'], 1);
  assert.equal(world.bouquetGifts, undefined);
});

test('only the recipient can collect a bouquet and it remains in their inbox after reloading', () => {
  const world = setup();
  world.inventory['flower:bouquet'] = 1;
  const gift = florist(Ella);
  const sent = applyCommand(world, Ella, gift, now);
  const receive = { id: 'receive-bouquet-1', action: 'receive-bouquet', gift: gift.id };
  assert.throws(() => applyCommand(sent, Ella, receive, now + 1), /找不到这束花/);
  const received = applyCommand(sent, Blair, receive, now + 1);
  assert.equal(received.inventory['flower:bouquet'], 0);
  const reloaded = migrateWorld(JSON.parse(JSON.stringify(received)));
  assert.equal(publicWorld(reloaded, Blair).bouquetInbox[0].openedAt, now + 1);
  assert.strictEqual(applyCommand(reloaded, Blair, { ...receive, id: 'another-receipt-1' }, now + 2), reloaded);
});
