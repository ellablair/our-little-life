import test from 'node:test';
import assert from 'node:assert/strict';
import { handleRequest } from '../editor-auth/worker.mjs';

const endpoint = 'https://ours-editor-auth.example.workers.dev/comments';
const id = '1796100000000-ca83e855-5d3e-4bfa-843f-2babf66b8801';
const input = { id, post_id: '2026-11-30-', body: 'A note together ♡ 你好' };
const request = (body = input, origin = 'https://ellablair.github.io') => new Request(endpoint, {
  method: 'POST', headers: { Origin: origin, Authorization: 'Bearer test-token', 'Content-Type': 'application/json' }, body: JSON.stringify(body),
});
const json = (value, status = 200) => Response.json(value, { status });

function backend({ authorId = 125933835, push = true, post = true, stored, conflict = false, mutationStatus } = {}) {
  const writes = [];
  const methods = [];
  const read = () => stored
    ? json({ sha: 'a'.repeat(40), content: Buffer.from(JSON.stringify(stored)).toString('base64') }) : json({}, 404);
  const fetcher = async (url, options = {}) => {
    assert.equal(options.headers.Authorization, 'Bearer test-token');
    if (url.endsWith('/user')) return json({ id: authorId, login: 'a-renamed-account' });
    if (url.endsWith('/our-little-life')) return json({ permissions: { push } });
    if (url.includes('/contents/_posts/')) return json({}, post ? 200 : 404);
    assert.ok(url.includes(`/_data/comments/${input.post_id}/${id}.json`));
    if (!['PUT', 'DELETE'].includes(options.method)) return read();
    writes.push(JSON.parse(options.body));
    methods.push(options.method);
    if (mutationStatus) return json({}, mutationStatus);
    if (conflict && writes.length === 1) return json({}, 409);
    stored = options.method === 'DELETE' ? undefined : JSON.parse(Buffer.from(writes.at(-1).content, 'base64').toString());
    return json({}, 201);
  };
  return { fetcher, writes, methods };
}

test('comments reject other origins, missing sign-in, and invalid bodies before any GitHub call', async () => {
  const noFetch = () => assert.fail('Rejected input must not call GitHub');
  assert.equal((await handleRequest(request(input, 'https://attacker.example'), {}, noFetch)).status, 403);
  assert.equal((await handleRequest(new Request(endpoint, { method: 'POST', headers: { Origin: 'https://ellablair.github.io' } }), {}, noFetch)).status, 401);
  for (const body of [{ ...input, post_id: '../../secret' }, { ...input, post_id: '2026-12-01-..%2Fsecret' }, { ...input, post_id: '2026-12-01-..\\secret' }, { ...input, post_id: '2026-12-01-照片?other' }, { ...input, id: 'invalid' }, { ...input, body: '' }, { ...input, body: 'a'.repeat(4001) }]) {
    assert.equal((await handleRequest(request(body), {}, noFetch)).status, 400);
  }
});

test('published Chinese titles use encoded paths for comments, including edits and deletion', async () => {
  for (const post of ['2026-12-01-我要举报', '2026-12-01-一起生活！♡', '2026-12-01-回忆📷']) {
    let stored, sha = 'b'.repeat(40);
    const postPath = `/_posts/${encodeURIComponent(post)}.md?ref=main`;
    const hash = Buffer.from(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(post))).toString('hex');
    const commentPath = `/_data/comments/post-${hash}/${id}.json`;
    const fetcher = async (url, options = {}) => {
      if (url.endsWith('/user')) return json({ id: 125933835 });
      if (url.endsWith('/our-little-life')) return json({ permissions: { push: true } });
      if (url.endsWith(postPath)) return json({});
      assert.ok(url.endsWith(commentPath) || url.endsWith(commentPath + '?ref=main'), 'Only the encoded post comment path may be accessed.');
      if (!options.method) return stored ? json({ sha, content: Buffer.from(JSON.stringify(stored)).toString('base64') }) : json({}, 404);
      const write = JSON.parse(options.body);
      if (stored) assert.equal(write.sha, sha);
      stored = options.method === 'DELETE' ? undefined : JSON.parse(Buffer.from(write.content, 'base64').toString());
      return json({}, 201);
    };
    const create = await handleRequest(request({ ...input, post_id: post }), {}, fetcher);
    assert.equal(create.status, 201);
    const original = (await create.json()).comment;
    assert.equal(original.post_id, post);
    const update = await handleRequest(request({ ...input, post_id: post, action: 'update', revision: original.created_at, body: 'Updated ♡' }), {}, fetcher);
    assert.equal(update.status, 200);
    const edited = (await update.json()).comment;
    const remove = await handleRequest(request({ ...input, post_id: post, action: 'delete', revision: edited.updated_at }), {}, fetcher);
    assert.equal(remove.status, 200);
  }
});

test('only the two permanent account IDs with repository writing permission may comment', async () => {
  for (const options of [{ authorId: 999 }, { push: false }]) {
    const { fetcher, writes } = backend(options);
    assert.equal((await handleRequest(request(), {}, fetcher)).status, 403);
    assert.equal(writes.length, 0);
  }
  for (const [authorId, author] of [[125933835, 'Blair'], [362587048, 'Ella']]) {
    const { fetcher, writes } = backend({ authorId });
    const response = await handleRequest(request(), {}, fetcher);
    assert.equal(response.status, 201);
    const saved = JSON.parse(Buffer.from(writes[0].content, 'base64').toString());
    assert.equal(saved.body, input.body);
    assert.equal(saved.author, author);
    assert.equal(saved.author_id, String(authorId));
    assert.equal(writes[0].branch, 'main');
    assert.equal(response.headers.get('Access-Control-Allow-Origin'), 'https://ellablair.github.io');
  }
});

test('drafts cannot receive public comments, and retrying a saved comment does not duplicate it', async () => {
  const unpublished = backend({ post: false });
  assert.equal((await handleRequest(request(), {}, unpublished.fetcher)).status, 404);
  assert.equal(unpublished.writes.length, 0);
  const stored = { ...input, author_id: '125933835', author: 'Blair' };
  const existing = backend({ stored });
  assert.equal((await handleRequest(request(), {}, existing.fetcher)).status, 200);
  assert.equal(existing.writes.length, 0);
});

test('a simultaneous repository update is retried without overwriting another comment', async () => {
  const { fetcher, writes } = backend({ conflict: true });
  assert.equal((await handleRequest(request(), {}, fetcher)).status, 201);
  assert.equal(writes.length, 2);
  assert.equal(writes[0].content, writes[1].content);
});

test('preflight is restricted to the site and service errors do not leak credentials', async () => {
  const options = new Request(endpoint, { method: 'OPTIONS', headers: { Origin: 'https://ellablair.github.io' } });
  assert.equal((await handleRequest(options, {})).status, 204);
  const response = await handleRequest(request(), { GITHUB_CLIENT_SECRET: 'private-secret' }, () => { throw new Error('test-token private-secret'); });
  assert.equal(response.status, 502);
  assert.doesNotMatch(await response.text(), /test-token|private-secret/);
});

const created = '2026-12-01T08:44:00.000Z';
const savedComment = authorId => ({ id, body: input.body, author_id: String(authorId), author: authorId === 125933835 ? 'Blair' : 'Ella', created_at: created });

test('each person may update or delete their own comment, using the exact stored file revision', async () => {
  for (const authorId of [125933835, 362587048]) {
    for (const action of ['update', 'delete']) {
      const stored = savedComment(authorId);
      const { fetcher, writes, methods } = backend({ authorId, stored });
      const response = await handleRequest(request({ ...input, action, revision: created, body: action === 'update' ? 'An edited note ♡' : undefined, author_id: '999', author: 'Forged' }), {}, fetcher);
      assert.equal(response.status, 200);
      assert.equal(writes.length, 1);
      assert.equal(methods[0], action === 'update' ? 'PUT' : 'DELETE');
      assert.equal(writes[0].sha, 'a'.repeat(40));
      assert.equal(writes[0].branch, 'main');
      const result = await response.json();
      if (action === 'delete') {
        assert.equal(result.deleted, id);
        assert.equal(writes[0].content, undefined);
      } else {
        const saved = JSON.parse(Buffer.from(writes[0].content, 'base64').toString());
        assert.equal(saved.body, 'An edited note ♡');
        assert.equal(saved.author_id, stored.author_id);
        assert.equal(saved.author, stored.author);
        assert.equal(saved.created_at, created);
        assert.ok(saved.updated_at);
        assert.deepEqual(result.comment, saved);
      }
    }
  }
});

test('neither person may edit or delete the other person’s comment', async () => {
  for (const authorId of [125933835, 362587048]) {
    for (const action of ['update', 'delete']) {
      const { fetcher, writes } = backend({ authorId, stored: savedComment(authorId === 125933835 ? 362587048 : 125933835) });
      assert.equal((await handleRequest(request({ ...input, body: 'changed', action, revision: created }), {}, fetcher)).status, 403);
      assert.equal(writes.length, 0);
    }
  }
});

test('stale tabs and changes arriving during a save cannot overwrite or delete a newer comment', async () => {
  for (const action of ['update', 'delete']) {
    const { fetcher, writes } = backend({ stored: { ...savedComment(125933835), updated_at: '2026-12-01T08:45:00.000Z' } });
    assert.equal((await handleRequest(request({ ...input, action, body: 'changed', revision: created }), {}, fetcher)).status, 409);
    assert.equal(writes.length, 0);
    const race = backend({ stored: savedComment(125933835), mutationStatus: 409 });
    assert.equal((await handleRequest(request({ ...input, action, body: 'changed', revision: created }), {}, race.fetcher)).status, 409);
    assert.equal(race.writes.length, 1);
  }
});

test('retrying an edit or deletion succeeds without repeating the mutation', async () => {
  const edit = backend({ stored: savedComment(125933835) });
  const payload = { ...input, action: 'update', body: 'Edited', revision: created };
  assert.equal((await handleRequest(request(payload), {}, edit.fetcher)).status, 200);
  assert.equal((await handleRequest(request(payload), {}, edit.fetcher)).status, 200);
  assert.equal(edit.writes.length, 1);
  const deletion = backend({ stored: savedComment(125933835) });
  const remove = { ...input, action: 'delete', revision: created };
  assert.equal((await handleRequest(request(remove), {}, deletion.fetcher)).status, 200);
  assert.equal((await handleRequest(request(remove), {}, deletion.fetcher)).status, 200);
  assert.equal(deletion.writes.length, 1);
});

test('invalid actions and revisions are rejected, and an expired token requests sign-in again', async () => {
  const noFetch = () => assert.fail('Invalid requests must not reach GitHub');
  for (const payload of [{ ...input, action: 'other' }, { ...input, action: 'delete' }, { ...input, action: 'update', revision: created, body: '' }, { ...input, action: 'delete', revision: 'a'.repeat(65) }]) {
    assert.equal((await handleRequest(request(payload), {}, noFetch)).status, 400);
  }
  const response = await handleRequest(request(), {}, async () => json({}, 401));
  assert.equal(response.status, 401);
  assert.match((await response.json()).error, /Sign in/);
});


test('section and project Notes use independent published targets and keep existing authorization rules', async () => {
  for (const [post_id, target] of [
    ['section-journal', 'journal/index.html'],
    ['section-workshop', 'workshop/index.html'],
    ['project-breakout', '_projects/breakout.md'],
    ['project-bunny-sweets', '_projects/bunny-sweets.md'],
  ]) {
    let stored;
    let published = true;
    const fetcher = async (url, options = {}) => {
      if (url.endsWith('/user')) return json({ id: 125933835 });
      if (url.endsWith('/our-little-life')) return json({ permissions: { push: true } });
      if (url.endsWith('/contents/' + target + '?ref=main')) return json({}, published ? 200 : 404);
      assert.ok(url.includes('/contents/_data/comments/' + post_id + '/' + id + '.json'));
      if (!options.method) return stored ? json({ sha: 'a'.repeat(40), content: Buffer.from(JSON.stringify(stored)).toString('base64') }) : json({}, 404);
      if (options.method === 'DELETE') { stored = undefined; return json({}); }
      stored = JSON.parse(Buffer.from(JSON.parse(options.body).content, 'base64').toString());
      return json({}, 201);
    };
    const first = await handleRequest(request({ ...input, post_id }), {}, fetcher);
    assert.equal(first.status, 201);
    assert.equal(stored.post_id, post_id);
    const update = await handleRequest(request({ ...input, post_id, action: 'update', revision: stored.created_at, body: 'Edited note' }), {}, fetcher);
    assert.equal(update.status, 200);
    assert.equal(stored.body, 'Edited note');
    const remove = await handleRequest(request({ ...input, post_id, action: 'delete', revision: stored.updated_at }), {}, fetcher);
    assert.equal(remove.status, 200);
    assert.equal(stored, undefined);
    published = false;
    assert.equal((await handleRequest(request({ ...input, post_id }), {}, fetcher)).status, 404);
  }
  for (const post_id of ['section-other', 'project-', 'project-../secret', 'project-x%2Fy', 'project-x/y', 'project-x.md']) {
    assert.equal((await handleRequest(request({ ...input, post_id }), {}, () => assert.fail('Invalid targets must not access GitHub'))).status, 400);
  }
});
