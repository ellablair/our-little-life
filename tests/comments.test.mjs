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

function backend({ authorId = 125933835, push = true, post = true, stored, conflict = false } = {}) {
  const writes = [];
  const read = () => stored
    ? json({ content: Buffer.from(JSON.stringify(stored)).toString('base64') }) : json({}, 404);
  const fetcher = async (url, options = {}) => {
    assert.equal(options.headers.Authorization, 'Bearer test-token');
    if (url.endsWith('/user')) return json({ id: authorId, login: 'a-renamed-account' });
    if (url.endsWith('/our-little-life')) return json({ permissions: { push } });
    if (url.includes('/contents/_posts/')) return json({}, post ? 200 : 404);
    assert.ok(url.includes(`/_data/comments/${input.post_id}/${id}.json`));
    if (options.method !== 'PUT') return read();
    writes.push(JSON.parse(options.body));
    if (conflict && writes.length === 1) return json({}, 409);
    return json({}, 201);
  };
  return { fetcher, writes };
}

test('comments reject other origins, missing sign-in, and invalid bodies before any GitHub call', async () => {
  const noFetch = () => assert.fail('Rejected input must not call GitHub');
  assert.equal((await handleRequest(request(input, 'https://attacker.example'), {}, noFetch)).status, 403);
  assert.equal((await handleRequest(new Request(endpoint, { method: 'POST', headers: { Origin: 'https://ellablair.github.io' } }), {}, noFetch)).status, 401);
  for (const body of [{ ...input, post_id: '../../secret' }, { ...input, id: 'invalid' }, { ...input, body: '' }, { ...input, body: 'a'.repeat(4001) }]) {
    assert.equal((await handleRequest(request(body), {}, noFetch)).status, 400);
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
