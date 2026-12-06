import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

class Element {
  constructor(tag, className = '') {
    Object.assign(this, { tag, className, children: [], dataset: {}, events: {}, value: '', hidden: false, disabled: false, text: '' });
  }
  append(...children) { for (const child of children) { child.parent = this; this.children.push(child); } }
  replaceChildren(...children) { this.children = []; this.append(...children); }
  remove() { if (this.parent) this.parent.children = this.parent.children.filter(child => child !== this); }
  set textContent(text) { this.text = text; this.children = []; }
  get textContent() { return this.text + this.children.map(child => child.textContent).join(''); }
  matches(selector) {
    if (selector === '[data-comment-id]') return Boolean(this.dataset.commentId);
    return selector.startsWith('.') ? this.className.split(' ').includes(selector.slice(1)) : this.tag === selector;
  }
  querySelectorAll(selector) {
    const parts = selector.split(' ');
    const nodes = this.children.flatMap(child => [child, ...child.querySelectorAll('*')]);
    if (selector === '*') return nodes;
    return nodes.filter(node => {
      if (!node.matches(parts.at(-1))) return false;
      if (parts.length === 1) return true;
      for (let parent = node.parent; parent; parent = parent.parent) if (parent.matches(parts[0])) return true;
      return false;
    });
  }
  querySelector(selector) { return this.querySelectorAll(selector)[0]; }
  addEventListener(name, handler) { this.events[name] = handler; }
  async fire(name) { if (!(name === 'click' && this.disabled)) await this.events[name]?.({ preventDefault() {} }); }
  focus() { this.focused = true; }
}

const id = '1796100000000-ca83e855-5d3e-4bfa-843f-2babf66b8801';
const created = '2026-12-01T08:44:00.000Z';
const original = { id, author_id: '125933835', author: 'Blair', body: 'An original note ♡', created_at: created };

function page(comments = [original], stored = new Map()) {
  const section = new Element('section');
  section.dataset = { authUrl: 'https://ours-editor-auth.example', postId: '2026-12-01-' };
  const list = new Element('ol', 'comment-list');
  const empty = new Element('p', 'comments-empty'); empty.hidden = comments.length > 0;
  for (const comment of comments) {
    const item = new Element('li', 'comment');
    item.dataset = { commentId: comment.id, authorId: comment.author_id, revision: created };
    const text = new Element('p', 'comment-body'); text.textContent = comment.body;
    item.append(text); list.append(item);
  }
  const signIn = new Element('button', 'comment-signin');
  const status = new Element('p', 'comments-status');
  const form = new Element('form'); form.hidden = true;
  const label = new Element('label');
  const input = new Element('textarea');
  const send = new Element('button', 'comment-submit');
  const cancel = new Element('button', 'comment-cancel'); cancel.hidden = true;
  form.append(label, input, send, cancel); section.append(list, empty, signIn, form, status);
  const messages = new Map(), calls = [];
  const popup = { closed: false, postMessage() {} };
  const state = { confirm: true, failure: 0 };
  const memory = { getItem: key => stored.get(key) || null, setItem: (key, value) => stored.set(key, value), removeItem: key => stored.delete(key) };
  const window = {
    sessionStorage: memory,
    location: { hostname: 'ellablair.github.io' }, open: () => popup, confirm: () => state.confirm,
    addEventListener: (name, handler) => messages.set(name, handler), removeEventListener: name => messages.delete(name),
  };
  vm.runInNewContext(readFileSync(new URL('../assets/comments.js', import.meta.url), 'utf8'), {
    window, URL, URLSearchParams, AbortSignal, crypto, setInterval: () => 1, clearInterval() {},
    document: { getElementById: () => section, createElement: tag => new Element(tag) },
    fetch: async (_url, options) => {
      if (String(_url).endsWith('/health')) return Response.json({ ready: true, extended_comments: true });
      assert.equal(options.headers.Authorization, 'Bearer test-token');
      const payload = JSON.parse(options.body); calls.push(payload);
      if (state.failure) return Response.json({ error: 'Please retry or sign in.' }, { status: state.failure });
      return Response.json(payload.action === 'delete' ? { deleted: payload.id } : { comment: {
        ...original, id: payload.id, body: payload.body, updated_at: payload.action === 'update' ? '2026-12-01T09:00:00.000Z' : undefined,
      } });
    },
  });
  return {
    section, list, empty, form, label, signIn, input, send, cancel, status, calls, state,
    async login(userId = '125933835') {
      await new Promise(resolve => setImmediate(resolve));
      await signIn.fire('click');
      messages.get('message')({ origin: section.dataset.authUrl, source: popup,
        data: 'authorization:github:success:' + JSON.stringify({ token: 'test-token', user_id: userId }) });
    },
    buttons: () => list.querySelectorAll('.comment-actions button'),
  };
}

test('sign-in disappears and only the signed-in person’s comments get Edit and Delete controls', async () => {
  const p = page([original, { ...original, id: 'ella-note', author_id: '362587048', author: 'Ella' }]);
  await p.login();
  assert.equal(p.signIn.hidden, true);
  assert.equal(p.form.hidden, false);
  assert.deepEqual(p.buttons().map(button => button.textContent), ['Edit', 'Delete']);
  assert.equal(p.list.children[1].querySelector('.comment-actions'), undefined);
});

test('editing saves the correct comment and restores a new note; cancellation preserves both', async () => {
  const p = page(); await p.login();
  p.input.value = 'A new unsent note';
  await p.buttons()[0].fire('click');
  assert.equal(p.input.value, original.body);
  assert.equal(p.send.textContent, 'Save changes');
  assert.equal(p.cancel.hidden, false);
  p.input.value = 'An updated note <script>plain text</script>';
  await p.form.fire('submit');
  assert.equal(p.calls[0].action, 'update');
  assert.equal(p.calls[0].id, id);
  assert.equal(p.calls[0].revision, created);
  assert.equal(p.list.children[0].querySelector('.comment-body').textContent, p.calls[0].body);
  assert.equal(p.list.children[0].dataset.revision, '2026-12-01T09:00:00.000Z');
  assert.equal(p.input.value, 'A new unsent note');
  assert.equal(p.cancel.hidden, true);
  assert.equal(p.send.textContent, 'Post comment');
  await p.buttons()[0].fire('click');
  p.input.value = 'An edit that is cancelled';
  await p.cancel.fire('click');
  assert.equal(p.input.value, 'A new unsent note');
  assert.equal(p.calls.length, 1);
});

test('failed saves preserve text, and deleting requires confirmation and updates the empty state', async () => {
  const p = page(); await p.login();
  await p.buttons()[0].fire('click');
  p.input.value = 'Keep this edit'; p.state.failure = 409;
  await p.form.fire('submit');
  assert.equal(p.input.value, 'Keep this edit');
  assert.equal(p.send.textContent, 'Save changes');
  assert.equal(p.list.children[0].querySelector('.comment-body').textContent, original.body);
  await p.cancel.fire('click');
  p.state.failure = 0; p.state.confirm = false;
  await p.buttons()[1].fire('click');
  assert.equal(p.calls.length, 1);
  p.state.confirm = true;
  await p.buttons()[1].fire('click');
  assert.equal(p.calls[1].action, 'delete');
  assert.equal(p.calls[1].revision, created);
  assert.equal(p.list.children.length, 0);
  assert.equal(p.empty.hidden, false);
});

test('new comments immediately get ownership controls; expired sign-in preserves the draft', async () => {
  const p = page([]); await p.login();
  p.input.value = 'A new note';
  await p.form.fire('submit');
  assert.equal(p.list.children.length, 1);
  assert.equal(p.buttons().length, 2);
  assert.equal(p.input.value, '');
  p.input.value = 'An unsent note'; p.state.failure = 401;
  await p.form.fire('submit');
  assert.equal(p.signIn.hidden, false);
  assert.equal(p.input.value, 'An unsent note');
  assert.equal(p.buttons().length, 0);
  assert.equal(p.send.disabled, true);
  await p.login();
  assert.equal(p.input.value, 'An unsent note');
  assert.equal(p.send.disabled, false);
});

test('a legacy sign-in survives navigation in the same tab without another OAuth popup', async () => {
  const stored = new Map();
  const first = page([original], stored); await first.login();
  const next = page([original], stored);
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(next.signIn.hidden, true);
  assert.equal(next.form.hidden, false);
  assert.equal(next.buttons().length, 2);
  next.input.value = 'A remembered note';
  await next.form.fire('submit');
  assert.equal(next.calls[0].body, 'A remembered note');
});
