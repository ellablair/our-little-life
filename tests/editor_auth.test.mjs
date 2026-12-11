import test from 'node:test';
import assert from 'node:assert/strict';
import { handleRequest } from '../editor-auth/worker.mjs';

const env = { GITHUB_CLIENT_ID: 'test-client', GITHUB_CLIENT_SECRET: 'test-client-secret' };
const origin = 'https://ours-editor-auth.example.workers.dev';
const start = origin + '/auth?provider=github&site_id=ellablair.github.io&scope=repo';
const json = data => Response.json(data);

test('the website can read comment capabilities without exposing sign-in secrets', async () => {
  for (const configured of [env, {}]) {
    const result = await handleRequest(new Request(origin + '/health', { headers: { Origin: 'https://ellablair.github.io' } }), configured);
    assert.equal(result.status, 200);
    assert.equal(result.headers.get('Access-Control-Allow-Origin'), 'https://ellablair.github.io');
    assert.equal(result.headers.get('Cache-Control'), 'no-store');
    assert.deepEqual(await result.json(), { ready: Boolean(configured.GITHUB_CLIENT_ID), extended_comments: true, comment_sessions: true, rabbit_home: false });
  }
});

async function begin() {
  const response = await handleRequest(new Request(start), env);
  assert.equal(response.status, 302);
  const redirect = new URL(response.headers.get('Location'));
  return { redirect, cookie: response.headers.get('Set-Cookie').split(';')[0] };
}

function callback(session, state = session.redirect.searchParams.get('state')) {
  return new Request(origin + '/callback?' + new URLSearchParams({ code: 'test-code', state }), { headers: { Cookie: session.cookie } });
}

test('unconfigured sign-in fails closed and foreign sites are rejected', async () => {
  assert.equal((await handleRequest(new Request(start), {})).status, 503);
  assert.equal((await handleRequest(new Request(start.replace('ellablair.github.io', 'attacker.example')), env)).status, 400);
  assert.equal((await handleRequest(new Request(start.replace('provider=github', 'provider=other')), env)).status, 400);
  assert.equal((await handleRequest(new Request(start, { method: 'POST' }), env)).status, 405);
});

test('sign-in uses PKCE, a protected cookie, and public repository scope', async () => {
  const response = await handleRequest(new Request(start), env);
  const redirect = new URL(response.headers.get('Location'));
  assert.equal(redirect.origin, 'https://github.com');
  assert.equal(redirect.searchParams.get('redirect_uri'), origin + '/callback');
  assert.equal(redirect.searchParams.get('scope'), 'public_repo');
  assert.equal(redirect.searchParams.get('code_challenge_method'), 'S256');
  assert.match(redirect.searchParams.get('code_challenge'), /^[A-Za-z0-9_-]{43}$/);
  assert.match(response.headers.get('Set-Cookie'), /HttpOnly; Secure; SameSite=Lax; Max-Age=600/);
});

test('a changed state, cookie, missing cookie, or expired sign-in cannot exchange a code', async () => {
  const session = await begin();
  const forbiddenFetch = () => assert.fail('Invalid sign-in must not call GitHub');
  assert.equal((await handleRequest(callback(session, 'wrong-state'), env, forbiddenFetch)).status, 403);
  const tampered = { ...session, cookie: session.cookie + 'tampered' };
  assert.equal((await handleRequest(callback(tampered), env, forbiddenFetch)).status, 403);
  assert.equal((await handleRequest(new Request(origin + '/callback?state=anything&code=test'), env, forbiddenFetch)).status, 403);
  const now = Date.now;
  try {
    Date.now = () => now() + 601000;
    assert.equal((await handleRequest(callback(session), env, forbiddenFetch)).status, 403);
  } finally { Date.now = now; }
});

test('each permanent account ID can sign in after a username change; the popup targets only our website', async () => {
  for (const id of [125933835, 362587048]) {
    const session = await begin();
    const fetcher = async (url, options) => {
      if (url.endsWith('/access_token')) {
        const input = Object.fromEntries(new URLSearchParams(options.body));
        assert.equal(input.redirect_uri, origin + '/callback');
        assert.equal(input.code, 'test-code');
        const challenge = Buffer.from(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(input.code_verifier))).toString('base64url');
        assert.equal(challenge, session.redirect.searchParams.get('code_challenge'));
        return json({ access_token: 'allowed-token' });
      }
      assert.equal(options.headers.Authorization, 'Bearer allowed-token');
      if (url.endsWith('/user')) return json({ id, login: 'renamed-account' });
      assert.equal(url, 'https://api.github.com/repos/ellablair/our-little-life');
      return json({ permissions: { push: true } });
    };
    const response = await handleRequest(callback(session), env, fetcher);
    const body = await response.text();
    assert.equal(response.status, 200);
    assert.match(body, /authorization:github:success:/);
    assert.ok(body.includes(String(id)), 'The verified account ID is returned for comment ownership controls.');
    assert.match(body, /event\.origin!==target\|\|event\.source!==window\.opener/);
    assert.match(body, /https:\/\/ellablair\.github\.io/);
    assert.doesNotMatch(body, /test-client-secret|postMessage\([^;]*['"]\*['"]/);
    assert.equal(response.headers.get('Cache-Control'), 'no-store');
    assert.match(response.headers.get('Set-Cookie'), /Max-Age=0/);
    assert.match(response.headers.get('Content-Security-Policy'), /script-src 'nonce-/);
  }
});

test('a matching username with a different account ID is denied and its token revoked', async () => {
  const session = await begin();
  let revoked = false;
  const fetcher = async (url, options) => {
    if (url.endsWith('/access_token')) return json({ access_token: 'denied-token' });
    if (url.endsWith('/user')) return json({ id: 999, login: 'JunBlairGeng' });
    assert.equal(options.method, 'DELETE');
    revoked = true;
    return new Response(null, { status: 204 });
  };
  const response = await handleRequest(callback(session), env, fetcher);
  const body = await response.text();
  assert.equal(response.status, 403);
  assert.match(body, /Only Ella and Blair/);
  assert.doesNotMatch(body, /denied-token|test-client-secret/);
  assert.equal(revoked, true);
});

test('an allowed editor without repository writing permission is denied', async () => {
  const session = await begin();
  const fetcher = async (url, options) => {
    if (options.method === 'DELETE') return new Response(null, { status: 204 });
    if (url.endsWith('/access_token')) return json({ access_token: 'revoked-access-token' });
    if (url.endsWith('/user')) return json({ id: 362587048 });
    return json({ permissions: { push: false } });
  };
  const response = await handleRequest(callback(session), env, fetcher);
  const body = await response.text();
  assert.equal(response.status, 403);
  assert.match(body, /writing permission/);
  assert.doesNotMatch(body, /revoked-access-token/);
});

test('token errors explain setup problems without returning credentials or upstream descriptions', async () => {
  const session = await begin();
  const response = await handleRequest(callback(session), env, async () => json({ error: 'incorrect_client_credentials', error_description: 'test-client-secret must not be shown' }));
  const body = await response.text();
  assert.equal(response.status, 403);
  assert.match(body, /needs correcting in Cloudflare/);
  assert.doesNotMatch(body, /test-client-secret|must not be shown/);
});

test('a short GitHub throttle is retried once with the same verified code and PKCE', async () => {
  const session = await begin();
  const requests = [];
  const fetcher = async (url, options) => {
    if (url.endsWith('/access_token')) {
      requests.push(options.body);
      return requests.length === 1 ? new Response('', { status: 429, headers: { 'Retry-After': '0' } }) : json({ access_token: 'allowed-token' });
    }
    if (url.endsWith('/user')) return json({ id: 125933835 });
    return json({ permissions: { push: true } });
  };
  const response = await handleRequest(callback(session), env, fetcher);
  assert.equal(response.status, 200);
  assert.equal(requests.length, 2);
  assert.equal(requests[0], requests[1]);
});

test('long, repeated and headerless throttles stop instead of hammering GitHub and explain the wait', async () => {
  for (const headers of [{ 'Retry-After': '120' }, {}, { 'x-ratelimit-remaining': '0', 'x-ratelimit-reset': String(Math.ceil(Date.now() / 1000) + 90) }]) {
    const session = await begin(); let requests = 0;
    const response = await handleRequest(callback(session), env, async () => { requests++; return new Response('upstream detail not shown', { status: 429, headers }); });
    const body = await response.text();
    assert.equal(requests, 1);
    assert.equal(response.status, 403);
    assert.match(body, /GitHub is temporarily limiting sign-ins/);
    assert.doesNotMatch(body, /upstream detail|test-client-secret/);
  }
  const session = await begin(); let requests = 0;
  const response = await handleRequest(callback(session), env, async () => { requests++; return new Response('', { status: 429, headers: { 'Retry-After': '0' } }); });
  assert.equal(requests, 2);
  assert.match(await response.text(), /Please wait 1 second/);
});

test('comment-specific OAuth returns an encrypted credential, not a raw GitHub token', async () => {
  const first = await handleRequest(new Request(start + '&purpose=comments&remember=1'), env);
  const session = { redirect: new URL(first.headers.get('Location')), cookie: first.headers.get('Set-Cookie').split(';')[0] };
  const fetcher = async (url, options) => {
    if (url.endsWith('/access_token')) return json({ access_token: 'private-github-token' });
    assert.equal(options.headers.Authorization, 'Bearer private-github-token');
    if (url.endsWith('/user')) return json({ id: 125933835 });
    return json({ permissions: { push: true } });
  };
  const result = await handleRequest(callback(session), env, fetcher);
  const body = await result.text();
  assert.equal(result.status, 200);
  assert.doesNotMatch(body, /private-github-token/);
  const credential = body.match(/cs1\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/)[0];
  const verify = (token, site = 'https://ellablair.github.io') => handleRequest(new Request(origin + '/comment-session', {method:'POST', headers:{Origin:site,Authorization:'Bearer '+token}}), env, fetcher);
  const restored = await verify(credential);
  assert.equal(restored.status, 200);
  const data = await restored.json();
  assert.equal(data.user_id, '125933835');
  assert.ok(data.expires_at > Date.now() + 29 * 86400000);
  assert.equal((await verify(credential + 'x')).status, 401);
  assert.equal((await verify(credential, 'https://attacker.example')).status, 403);
  const now = Date.now;
  try { Date.now = () => now() + 31 * 86400000; assert.equal((await verify(credential)).status, 401); }
  finally { Date.now = now; }
});
test('game-specific OAuth returns only a separate encrypted game credential', async () => {
  const first = await handleRequest(new Request(start + '&purpose=rabbit-home'), env);
  const session = { redirect: new URL(first.headers.get('Location')), cookie: first.headers.get('Set-Cookie').split(';')[0] };
  const fetcher = async url => url.endsWith('/access_token') ? json({ access_token: 'game-private-github-token' }) : url.endsWith('/user') ? json({ id: 362587048 }) : json({ permissions: { push: true } });
  const result = await handleRequest(callback(session), env, fetcher), body = await result.text();
  assert.equal(result.status, 200);assert.doesNotMatch(body, /game-private-github-token/);assert.match(body, /rh1\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/);assert.doesNotMatch(body, /cs1\./);
});
