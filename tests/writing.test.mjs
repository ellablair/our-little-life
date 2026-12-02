import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

function writing(segmenter = Intl) {
  const listeners = new Map();
  const notice = { hidden: true };
  const navigator = { onLine: true };
  const window = { h: (tag, props, ...children) => ({ tag, props, children }),
    addEventListener: (name, handler) => listeners.set(name, handler) };
  const document = { getElementById: () => notice, addEventListener: (_, handler) => handler() };
  vm.runInNewContext(readFileSync(new URL('../admin/writing.js', import.meta.url), 'utf8'), { window, document, navigator, Intl: segmenter });
  return { ...window.OursWriting, notice, navigator, listeners };
}

test('writing statistics count English and Chinese text without counting file URLs or markup', () => {
  const { statistics } = writing();
  assert.equal(statistics('Hello **from our story**.').words, 4);
  assert.equal(statistics('![Our photograph](/our-little-life/assets/photos/long-name.jpg)').words, 0);
  assert.equal(statistics('[Our story](https://example.com/a/very/long/path)').words, 2);
  assert.equal(statistics('<figure><img alt="Not story text"><figcaption>Together &amp; happy</figcaption></figure>').words, 2);
  assert.ok(statistics('我们一起做的圣诞树').words > 1);
  assert.equal(statistics('A '.repeat(221)).minutes, 2);
  assert.equal(statistics('').minutes, 0);
  assert.equal(writing({}).statistics('一起写作 hello world').words, 6);
});

test('offline feedback appears and clears without changing or claiming to save any draft', () => {
  const { notice, navigator, listeners } = writing();
  assert.equal(notice.hidden, true);
  navigator.onLine = false; listeners.get('offline')();
  assert.equal(notice.hidden, false);
  navigator.onLine = true; listeners.get('online')();
  assert.equal(notice.hidden, true);
});
