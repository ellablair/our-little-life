import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

function fixture(overrides = {}) {
  const context = {window: {}, document: {addEventListener() {}}};
  vm.runInNewContext(readFileSync(new URL('../admin/publishing.js', import.meta.url), 'utf8'), context);
  const entry = {collection: 'journal', path: '_posts/test.md', data: {title: 'A memory', body: 'Our story'}, fields: [{name: 'title'}, {name: 'body'}], hasChanged: true};
  const calls = [], messages = [];
  let listener;
  const actions = {
    current: () => structuredClone(entry), online: () => true, published: () => false,
    notify: (...message) => messages.push(message), lock: value => calls.push(value ? 'lock' : 'unlock'),
    watch: callback => { listener = callback; return () => { listener = null; }; },
    restore: newer => { entry.data = newer.data; entry.hasChanged = true; calls.push('dirty'); },
    save: async () => { calls.push('save'); entry.hasChanged = false; },
    ready: async () => { calls.push('ready'); }, publish: async () => { calls.push('publish'); },
    ...overrides,
  };
  return {entry, calls, messages, actions, change: () => listener?.(structuredClone(entry)), api: context.window.OursPublishing, publisher: context.window.OursPublishing.createPublisher(actions)};
}

test('one Publish saves the latest edits, then makes the saved draft ready and publishes it', async () => {
  const {publisher, calls, messages} = fixture();
  await publisher.publish();
  assert.deepEqual(calls, ['lock', 'save', 'ready', 'publish', 'unlock']);
  assert.match(messages.at(-1)[0], /^Published/);
});

test('manual Save draft saves without changing its status or publishing', async () => {
  const {publisher, calls} = fixture();
  await publisher.saveDraft(); await publisher.saveDraft();
  assert.deepEqual(calls, ['save']);
});

test('Publish waits for an in-flight autosave and double-clicks never publish twice', async () => {
  let finish;
  const f = fixture({save: () => new Promise(resolve => { finish = () => { f.entry.hasChanged = false; f.calls.push('saved'); resolve(); }; })});
  const saving = f.publisher.saveDraft();
  const publishing = f.publisher.publish();
  const again = f.publisher.publish();
  assert.equal(publishing, again);
  assert.equal(f.calls.includes('publish'), false);
  finish(); await saving; await publishing;
  assert.deepEqual(f.calls, ['lock', 'saved', 'ready', 'publish', 'unlock']);
});

test('save failures and offline editing never advance to Ready or Publish', async () => {
  for (const overrides of [{save: async () => { throw new Error('GitHub rejected the save'); }}, {online: () => false}]) {
    const {publisher, calls, entry, messages} = fixture(overrides);
    await publisher.publish();
    assert.deepEqual(calls, ['lock', 'unlock']);
    assert.equal(entry.hasChanged, true);
    assert.equal(messages.at(-1)[1], true);
  }
});

test('edits made during autosave remain dirty and are saved by the next Publish', async () => {
  const f = fixture();
  f.actions.save = async () => { f.calls.push('save'); f.entry.data.body = 'Text typed while saving'; f.change(); f.entry.hasChanged = false; f.entry.data.body = 'Our story'; };
  await f.publisher.saveDraft();
  assert.equal(f.entry.hasChanged, true);
  assert.equal(f.entry.data.body, 'Text typed while saving');
  assert.match(f.messages.at(-1)[0], /New edits/);
  f.actions.save = async () => { f.calls.push('save'); f.entry.hasChanged = false; };
  await f.publisher.publish();
  assert.deepEqual(f.calls, ['save', 'dirty', 'lock', 'save', 'ready', 'publish', 'unlock']);
});

test('a status failure and a navigation to another post stop publication', async () => {
  for (const failure of ['status', 'navigation']) {
    const f = fixture();
    f.actions.ready = async () => {
      if (failure === 'status') throw new Error('Status update failed');
      f.entry.path = '_posts/another.md';
    };
    await f.publisher.publish();
    assert.equal(f.calls.includes('publish'), false);
    assert.equal(f.messages.at(-1)[1], true);
  }
});

test('incomplete required fields wait for the author before autosaving', async () => {
  const f = fixture(); f.entry.data.title = '';
  await f.publisher.saveDraft();
  assert.deepEqual(f.calls, []);
  f.entry.fields.push({name: 'photo'});
  f.entry.data.title = 'A photo'; f.entry.data.photo = '';
  await f.publisher.saveDraft(); assert.deepEqual(f.calls, []);
  f.entry.data.photo = '/assets/photos/memory.jpg';
  await f.publisher.saveDraft(); assert.deepEqual(f.calls, ['save']);
});

test('a clean published post does not wait for a draft status that does not exist', async () => {
  const f = fixture({published: () => true}); f.entry.hasChanged = false;
  await f.publisher.publish();
  assert.deepEqual(f.calls, []);
  assert.equal(f.messages.at(-1)[0], 'Already published.');
});

test('new-post reloads restore typing made during the first save', async () => {
  const f = fixture();
  f.entry.path = ''; f.entry.newRecord = true;
  f.actions.save = async () => {
    f.entry.data.title = 'A better title'; f.entry.data.body = 'Newer text'; f.change();
    f.entry.data = {title: 'A memory', body: 'Our story\n'};
    f.entry.path = '_posts/a-memory.md'; f.entry.newRecord = false; f.entry.hasChanged = false;
  };
  await f.publisher.saveDraft();
  assert.equal(f.entry.data.title, 'A better title');
  assert.equal(f.entry.data.body, 'Newer text');
  assert.equal(f.entry.hasChanged, true);
});

test('backend formatting of a saved post does not create false unsaved edits', async () => {
  const f = fixture();
  f.actions.save = async () => { f.entry.data.body += '\n'; f.entry.hasChanged = false; };
  await f.publisher.saveDraft();
  assert.equal(f.entry.hasChanged, false);
  assert.equal(f.messages.at(-1)[0], 'Draft saved to GitHub.');
});

test('an editor still loading cannot start publication', async () => {
  const f = fixture({current: () => null});
  await f.publisher.publish();
  assert.deepEqual(f.calls, []);
  assert.equal(f.messages.at(-1)[1], true);
});


test('background events cannot invoke remote save or navigation', () => {
  const source = readFileSync(new URL('../admin/publishing.js', import.meta.url), 'utf8');
  assert.doesNotMatch(source, /setInterval\s*\(/);
  assert.doesNotMatch(source, /addEventListener\(['"]visibilitychange/);
  assert.equal((source.match(/publisher\.saveDraft\(/g) || []).length, 1);
  assert.match(source, /save\.addEventListener\('click', async event/);
  assert.match(source, /local draft backups/);
});
test('typing in a different existing article cannot restore that article into the previous draft', async () => {
  const f = fixture();
  f.actions.save = async () => {
    f.entry.path = '_posts/other.md';
    f.entry.data.body = 'Different article';
    f.change();
    f.entry.hasChanged = false;
  };
  await f.publisher.saveDraft();
  assert.equal(f.calls.includes('dirty'), false);
  assert.equal(f.messages.at(-1)[1], true);
});
