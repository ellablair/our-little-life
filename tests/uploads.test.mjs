import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

function uploader() {
  const listeners = new Map();
  const warning = { open: false, shown: 0, addEventListener() {}, showModal() { this.open = true; this.shown++; }, close() { this.open = false; } };
  const message = { textContent: '' };
  let close;
  const elements = { 'upload-warning': warning, 'upload-warning-message': message,
    'upload-warning-title': { textContent: '' },
    'upload-warning-close': { addEventListener(name, handler) { assert.equal(name, 'click'); close = handler; } } };
  const document = {
    getElementById: id => elements[id],
    addEventListener(name, handler, capture) {
      if (name === 'DOMContentLoaded') this.start = handler;
      else { assert.equal(capture, true, 'Validation must run before the native uploader.'); listeners.set(name, handler); }
    },
  };
  vm.runInNewContext(readFileSync(new URL('../admin/uploads.js', import.meta.url), 'utf8'), { document });
  document.start();
  return {
    warning, message, close: () => close(),
    select(names, type = 'change') {
      const files = names.map(name => typeof name === 'string' ? { name } : name);
      const picker = { type: 'file', files, value: 'selected files' };
      const event = { type, target: type === 'change' ? picker : {}, prevented: false, stopped: false,
        preventDefault() { this.prevented = true; }, stopImmediatePropagation() { this.stopped = true; } };
      if (type === 'drop') event.dataTransfer = { files };
      if (type === 'paste') event.clipboardData = { files };
      listeners.get(type)(event);
      return { event, picker, files };
    },
  };
}

test('unnamed files are rejected before picker, drop and paste uploads start', () => {
  for (const type of ['change', 'drop', 'paste']) {
    for (const name of ['.jpg', '.PNG', ' .jpeg ', '...webp']) {
      const { select, warning, message } = uploader();
      const { event, picker, files } = select([name], type);
      assert.equal(event.prevented, true);
      assert.equal(event.stopped, true);
      assert.equal(warning.open, true);
      assert.match(message.textContent, /no name before the extension/);
      assert.match(message.textContent, /our-memory\.jpg/);
      assert.equal(files[0].name, name, 'The original file must remain unchanged.');
      if (type === 'change') assert.equal(picker.value, '', 'Clear the invalid selection so it can be chosen again after renaming.');
    }
  }
});

test('hidden names and formats that will not display are rejected before uploading', () => {
  for (const name of ['.holiday.jpg', '_holiday.png', '#holiday.webp', '~holiday.mp4', 'phone.HEIC', 'movie.MOV', 'file.pdf']) {
    const { select, message } = uploader();
    assert.equal(select([name]).event.stopped, true, name);
    assert.match(message.textContent, /No files from this selection were uploaded/);
  }
  const { select } = uploader();
  assert.equal(select(['photo.AVIF', 'movie.MP4', '动画.gif', 'clip.webm']).event.stopped, false);
});

test('photo and video size limits are enforced consistently in every upload route', () => {
  for (const type of ['change', 'drop', 'paste']) {
    const { select, message } = uploader();
    assert.equal(select([{ name: 'photo.jpg', size: 10 * 1024 * 1024 }], type).event.stopped, false);
    assert.equal(select([{ name: 'photo.jpg', size: 10 * 1024 * 1024 + 1 }], type).event.stopped, true);
    assert.match(message.textContent, /Photos can be up to 10 MB/);
    assert.equal(select([{ name: 'clip.mp4', size: 25 * 1024 * 1024 }], type).event.stopped, false);
    assert.equal(select([{ name: 'clip.mp4', size: 25 * 1024 * 1024 + 1 }], type).event.stopped, true);
  }
});

test('ordinary and Chinese filenames pass through unchanged', () => {
  for (const type of ['change', 'drop', 'paste']) {
    const { select, warning } = uploader();
    const names = ['pindou.jpg', '我要举报.jpg', 'our.memory.jpeg', '回忆📷.png'];
    const { event, picker, files } = select(names, type);
    assert.equal(event.prevented, false);
    assert.equal(event.stopped, false);
    assert.equal(warning.shown, 0);
    assert.equal(picker.value, 'selected files');
    assert.deepEqual(files.map(file => file.name), names);
  }
});

test('mixed selections pause as a whole and the warning can be dismissed and shown again', () => {
  const { select, warning, message, close } = uploader();
  const { event } = select(['our-memory.jpg', '.jpg', '.png']);
  assert.equal(event.stopped, true);
  assert.match(message.textContent, /“.jpg”, “.png”/);
  assert.match(message.textContent, /No files from this selection were uploaded/);
  assert.doesNotMatch(message.textContent, /“our-memory.jpg”/);
  close();
  assert.equal(warning.open, false);
  assert.equal(select(['renamed.jpg']).event.stopped, false);
  select(['.webp'], 'drop');
  assert.equal(warning.shown, 2);
  assert.equal(warning.open, true);
});

test('empty selections and ordinary paste operations do not show a warning', () => {
  const { select, warning } = uploader();
  for (const type of ['change', 'drop', 'paste']) assert.equal(select([], type).event.stopped, false);
  assert.equal(warning.shown, 0);
});
