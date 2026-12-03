import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { validateSave, changeSave } from '../assets/workshop-saves.js';

test('save operations support ordinary and prototype-like keys without changing other data', () => {
  const initial = validateSave({ coins: '12', room: '{}' });
  const changed = changeSave(initial, { action: 'set', key: '__proto__', value: 'safe' });
  assert.equal(Object.getPrototypeOf(changed), null);
  assert.equal(changed.__proto__, 'safe');
  assert.equal(initial.__proto__, undefined);
  assert.equal(changeSave(changed, { action: 'remove', key: 'coins' }).coins, undefined);
  assert.deepEqual(Object.keys(changeSave(changed, { action: 'clear' })), []);
  for (const value of [null, [], { coins: 12 }, { data: 'x'.repeat(262144) }, Object.fromEntries(Array.from({ length: 129 }, (_, i) => [i, 'x']))]) assert.throws(() => validateSave(value));
  for (const message of [{ action: 'read' }, { action: 'set', key: 'x', value: {} }, { action: 'set', key: 'x'.repeat(257), value: '' }]) assert.throws(() => changeSave(initial, message));
});

test('the sandbox installs synchronous per-game storage before scripts and sends bounded changes only to its parent', () => {
  let receive, written;
  const messages = [];
  const parent = { postMessage: (...args) => messages.push(args) };
  const window = { parent, origin: 'null', location: { href: 'https://example.com/workshop/frame.html' }, addEventListener: (_, fn) => { receive = fn; }, removeEventListener() {} };
  vm.runInNewContext(readFileSync(new URL('../assets/workshop-frame.js', import.meta.url), 'utf8'), {
    window, URL, DOMException,
    document: { open() {}, close() {}, write(html) { written = html; assert.equal(window.localStorage.getItem('coins'), '8'); } },
  });
  const payload = { type: 'ours-workshop-source', html: '<html></html>', storage: { coins: '8' }, session: 'this-play' };
  receive({ source: {}, origin: 'https://example.com', data: payload });
  receive({ source: parent, origin: 'https://attacker.example', data: payload });
  assert.equal(written, undefined);
  receive({ source: parent, origin: 'https://example.com', data: payload });
  assert.equal(written, '<html></html>');
  const storage = window.localStorage;
  storage.setItem('coins', 15);
  assert.equal(storage.getItem('coins'), '15');
  assert.equal(storage.length, 1); assert.equal(storage.key(0), 'coins'); assert.equal(storage.key(1), null);
  assert.equal(messages.at(-1)[0].session, 'this-play'); assert.equal(messages.at(-1)[1], 'https://example.com');
  assert.throws(() => storage.setItem('large', 'x'.repeat(262144)), { name: 'QuotaExceededError' });
  assert.equal(storage.getItem('large'), null);
  storage.removeItem('coins'); assert.equal(storage.getItem('coins'), null);
  storage.setItem('room', '{}'); storage.clear(); assert.equal(storage.length, 0);
});

function game(name, initial = {}) {
  const data = new Map(Object.entries(initial)), nodes = new Map(), intervals = [];
  const context2d = new Proxy({}, { get: () => () => {} });
  const node = id => {
    if (!nodes.has(id)) nodes.set(id, {
      textContent: '', hidden: false, value: '', style: {}, dataset: {}, events: {},
      classList: { add() {}, remove() {}, toggle() {} },
      addEventListener(type, fn) { (this.events[type] ||= []).push(fn); },
      querySelectorAll: () => [], setAttribute() {}, focus() {}, getContext: () => context2d,
    });
    return nodes.get(id);
  };
  const document = { getElementById: node, querySelectorAll: () => [], addEventListener() {}, documentElement: {} };
  const window = { devicePixelRatio: 1, addEventListener() {}, scrollTo() {} };
  const context = vm.createContext({ document, window, localStorage: { getItem: key => data.get(key) ?? null, setItem: (key, value) => data.set(key, value) }, requestAnimationFrame() {}, setInterval(fn) { intervals.push(fn); }, setTimeout() {} });
  const source = readFileSync(new URL(`../workshop/files/${name}.html.txt`, import.meta.url), 'utf8').match(/<script>([\s\S]*?)<\/script>/i)[1];
  vm.runInContext(source, context);
  return { data, node, context, document, checkpoint() { intervals.forEach(fn => fn()); }, click(id) { node(id).events.click.forEach(fn => fn()); } };
}

test('Breakout restores bricks, points, trials, language and paused play; bad saves start safely', () => {
  const first = game('breakout');
  vm.runInContext('bricks.splice(0, 7); score = 7; trials = 2; setLanguage("zh-CN"); setState("playing"); saveProgress();', first.context);
  const reopened = game('breakout', Object.fromEntries(first.data));
  assert.equal(reopened.node('score').textContent, 7);
  assert.equal(reopened.node('remaining').textContent, 93);
  assert.equal(reopened.node('trials').textContent, 2);
  assert.equal(reopened.node('overlay').hidden, false);
  assert.equal(reopened.node('action').textContent, '继续游戏');
  assert.equal(reopened.document.documentElement.lang, 'zh-CN');
  for (const broken of ['{', JSON.stringify({ version: 1, state: 'invalid' })]) {
    const fresh = game('breakout', { 'breakout-progress-v1': broken });
    assert.equal(fresh.node('remaining').textContent, 100);
  }
  reopened.click('restart');
  assert.equal(JSON.parse(reopened.data.get('breakout-progress-v1')).score, 0);
});

test('Bunny Sweets restores an unfinished round without awarding it twice and preserves coins, records and room data', () => {
  const initial = game('bunny-sweets'); initial.checkpoint();
  const snapshot = JSON.parse(initial.data.get('bunny-sweets-progress-v1'));
  snapshot.state = 'playing'; snapshot.mode = 'challenge'; snapshot.selected = 'clock';
  Object.assign(snapshot.round, { score: 245, time: 41.5, hearts: 2, runCoins: 9 });
  snapshot.run.treats = 9;
  const saved = { 'bunny-sweets-progress-v1': JSON.stringify(snapshot), 'bunny-sweets-v3-coins': '37', 'bunny-sweets-v3-room': '{"pillow":true}' };
  const reopened = game('bunny-sweets', saved);
  assert.equal(reopened.node('score').textContent, '245');
  assert.equal(reopened.node('time').textContent, '42s');
  assert.equal(reopened.node('walletTop').textContent, 37);
  assert.equal(reopened.node('overlay').hidden, false);
  assert.equal(reopened.node('popTitle').textContent, '兔兔小憩中');
  reopened.checkpoint();
  assert.equal(JSON.parse(reopened.data.get('bunny-sweets-progress-v1')).state, 'paused');
  assert.equal(reopened.data.get('bunny-sweets-v3-coins'), '37');
  assert.equal(reopened.data.get('bunny-sweets-v2-records'), undefined, 'Resuming must not finish or count the round again.');
  assert.equal(reopened.data.get('bunny-sweets-v3-room'), '{"pillow":true}');
  const invalid = game('bunny-sweets', { ...saved, 'bunny-sweets-progress-v1': '{' });
  assert.equal(invalid.node('walletTop').textContent, 37);
});
