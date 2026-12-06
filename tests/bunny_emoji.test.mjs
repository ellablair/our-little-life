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
test('the picker contains twelve distinct published transparent sticker assets', () => {
  const { emoji } = setup();
  assert.equal(emoji.definitions.length, 12);
  assert.equal(new Set(emoji.definitions.map(item => item.id)).size, 12);
  for (const item of emoji.definitions) {
    assert.ok(existsSync(new URL('../assets/bunny-emojis/' + item.id + '.svg', import.meta.url)));
    assert.equal(emoji.isAsset(item.url), true);
    assert.match(readFileSync(new URL('../assets/bunny-emojis/' + item.id + '.svg', import.meta.url), 'utf8'), /viewBox="0 0 40 40"/);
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
