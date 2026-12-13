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

test('collected bouquets can decorate the main room and return to their original private inbox', () => {
  const world = setup();
  world.inventory['flower:bouquet'] = 1;
  const sent = applyCommand(world, Ella, florist(Ella), now);
  const gift = sent.bouquetGifts[0].id;
  const display = { id: 'display-one-bouquet', action: 'place-bouquet', gift, x: 2, y: 3, rotation: 2 };
  assert.throws(() => applyCommand(sent, Blair, display, now), /先回主屋/);
  Object.assign(sent.players[Blair], { zone: 'inside', x: 5, y: 6 });
  assert.throws(() => applyCommand(sent, Blair, display, now), /先在信箱收下/);
  const received = applyCommand(sent, Blair, { action: 'receive-bouquet', id: 'receive-for-display', gift }, now + 1);
  Object.assign(received.players[Ella], { zone: 'inside', x: 6, y: 6 });
  assert.throws(() => applyCommand(received, Ella, display, now + 2), /先在信箱收下/);
  assert.throws(() => applyCommand(received, Blair, { ...display, x: -1 }, now + 2), /超出房间/);

  const placed = applyCommand(received, Blair, display, now + 2);
  assert.deepEqual(placed.house.furniture, [{ id: display.id, item: 'gift-bouquet', x: 2, y: 3, rotation: 2 }]);
  assert.equal(publicWorld(placed, Blair).bouquetInbox[0].furnitureId, display.id);
  assert.ok(placed.progress.bouquetDisplayStarted);
  assert.equal(publicWorld(placed, Ella).bouquetInbox.length, 0);
  assert.equal(JSON.stringify(publicWorld(placed)).includes(received.bouquetGifts[0].text), false);
  assert.strictEqual(applyCommand(placed, Blair, display, now + 3), placed);
  assert.throws(() => applyCommand(placed, Blair, { ...display, id: 'display-second-copy' }, now + 3), /已经摆在主屋/);

  const reloaded = migrateWorld(JSON.parse(JSON.stringify(placed)));
  const moved = applyCommand(reloaded, Ella, { id: 'move-received-bouquet', action: 'rearrange',
    furniture: display.id, expected: { x: 2, y: 3, rotation: 2 }, x: 3, y: 2, rotation: 1 }, now + 4);
  assert.equal(moved.house.furniture[0].x, 3);
  const packed = applyCommand(moved, Ella, { id: 'pack-received-bouquet', action: 'pack', furniture: display.id }, now + 5);
  assert.equal(packed.house.furniture.length, 0);
  assert.equal(packed.bouquetGifts[0].furnitureId, undefined);
  assert.equal(packed.bouquetGifts[0].text, placed.bouquetGifts[0].text);
  assert.deepEqual(packed.inventory, received.inventory);
  assert.equal(applyCommand(packed, Blair, { ...display, id: 'display-bouquet-again' }, now + 6).house.furniture.length, 1);
});
