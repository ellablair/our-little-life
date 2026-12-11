import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import vm from 'node:vm';

function setup(visual = true) {
  let activeRange, dispatched;
  const node = { nodeType: 1, closest: () => null };
  const editor = { contains: value => value === node, getAttribute: () => 'false',
    focus() {}, dispatchEvent: event => { dispatched = event; event.defaultPrevented = true; return false; } };
  const range = { startContainer: node, endContainer: node, cloneRange() { return this; } };
  activeRange = range;
  const selection = { get rangeCount() { return activeRange ? 1 : 0; }, getRangeAt: () => activeRange,
    removeAllRanges() { activeRange = null; }, addRange(value) { activeRange = value; } };
  const root = { querySelector: selector => selector.startsWith('[data-slate-editor') ? editor : visual ? {} : null };
  const window = { getSelection: () => selection };
  class DataTransfer {
    constructor() { this.data = {}; }
    setData(type, value) { this.data[type] = value; }
    getData(type) { return this.data[type] || ''; }
  }
  class ClipboardEvent {
    constructor(type, options) { this.type = type; Object.assign(this, options); }
  }
  vm.runInNewContext(readFileSync(new URL('../admin/bunny-emojis.js', import.meta.url), 'utf8'), { window, DataTransfer, ClipboardEvent });
  return { emoji: window.OursBunnyEmoji, root, editor, range, selection, get dispatched() { return dispatched; } };
}
test('the picker contains 36 distinct published high-resolution transparent sticker assets', () => {
  const { emoji } = setup();
  assert.equal(emoji.definitions.length, 36);
  assert.equal(new Set(emoji.definitions.map(item => item.id)).size, 36);
  for (const item of emoji.definitions) {
    assert.ok(existsSync(new URL('../assets/bunny-emojis/' + item.id + '.svg', import.meta.url)));
    assert.equal(emoji.isAsset(item.url), true);
    const svg = readFileSync(new URL('../assets/bunny-emojis/' + item.id + '.svg', import.meta.url), 'utf8');
    assert.match(svg, /viewBox="0 0 128 128"/);
    assert.doesNotMatch(svg, /<script\b/);
    const embedded = svg.match(/data:image\/webp;base64,([A-Za-z0-9+/=]+)"/);
    assert.ok(embedded, 'Each sticker must contain its own transparent HD image');
    const raw = Buffer.from(embedded[1], 'base64');
    assert.equal(raw.toString('ascii', 0, 4), 'RIFF');
    assert.equal(raw.toString('ascii', 8, 16), 'WEBPVP8X');
    assert.ok(raw[20] & 16, 'The WebP must include alpha');
    assert.equal(raw.readUIntLE(24, 3) + 1, 128);
    assert.equal(raw.readUIntLE(27, 3) + 1, 128);
    assert.equal(raw.readUInt32LE(4) + 8, raw.length);
  }
  assert.equal(emoji.isAsset('https://evil.example/happy.svg'), false);
});
test('native rich text insertion pastes an inline image at the restored cursor; Markdown mode uses image syntax', () => {
  for (const visual of [true, false]) {
    const p = setup(visual);
    const saved = p.emoji.capture(p.root);
    p.selection.removeAllRanges();
    assert.equal(p.emoji.restore(p.root, saved), p.editor);
    assert.equal(p.emoji.paste(p.root, p.editor, 'kiss'), true);
    assert.equal(p.dispatched.type, 'paste');
    assert.match(p.dispatched.clipboardData.getData('text/plain'), /^!\[亲亲\]\(https:\/\/ellablair\.github\.io\/our-little-life\/assets\/bunny-emojis\/kiss\.svg\)$/);
    if (visual) assert.match(p.dispatched.clipboardData.getData('text/html'), /<p><img src="https:\/\/ellablair\.github\.io\/our-little-life\/assets\/bunny-emojis\/kiss\.svg" alt="亲亲" \/><\/p>/);
    else assert.equal(p.dispatched.clipboardData.getData('text/html'), '');
    assert.equal(p.emoji.paste(p.root, p.editor, 'not-a-sticker'), false);
  }
});
test('insertion fails safely rather than appending to the article when a cursor is missing', () => {
  const p = setup();
  p.selection.removeAllRanges();
  assert.equal(p.emoji.capture(p.root), null);
  assert.equal(p.emoji.paste(p.root, p.editor, 'happy'), false);
  assert.equal(p.emoji.restore(p.root, { startContainer: {}, endContainer: {} }), null);
});

test('the picker shows twelve stickers per category and changes categories without inserting a sticker', () => {
  const { emoji } = setup();
  const h = (tag, props, ...children) => ({tag, props, children});
  const nodes = value => value && typeof value === 'object' ? [value, ...(value.children || []).flatMap(nodes)] : [];
  for (const category of emoji.categories) {
    const insertions = [], changes = [];
    const tree = emoji.picker(h, id => insertions.push(id), () => {}, () => {}, category.id, id => changes.push(id));
    const options = nodes(tree).filter(node => node.props?.className === 'bunny-emoji-option');
    assert.equal(options.length, 12);
    const categories = nodes(tree).filter(node => node.props?.className === 'bunny-emoji-category');
    assert.equal(categories.length, 3);
    assert.equal(categories.filter(node => node.props['aria-pressed']).length, 1);
    categories[2].props.onClick({stopPropagation(){}});
    assert.deepEqual(changes, ['daily']);
    assert.deepEqual(insertions, []);
    options[0].props.onClick({stopPropagation(){}});
    assert.equal(insertions[0], emoji.definitions.find(item => item.category === category.id).id);
  }
});
