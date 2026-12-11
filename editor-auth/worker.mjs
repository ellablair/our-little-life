import { homeRoute, sealHome } from './home-auth.mjs';
export { RabbitHome } from './home-world.mjs';
const SITE_ORIGIN = 'https://ellablair.github.io';
const REPOSITORY = 'ellablair/our-little-life';
const EDITORS = new Set(['125933835', '362587048']);
const COOKIE = '__Host-ours-editor-state';
const MAX_AGE = 600;
const encoder = new TextEncoder();

function base64(bytes) {
  return btoa(String.fromCharCode(...bytes)).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
}

function decode(value) {
  return Uint8Array.from(atob(value.replaceAll('-', '+').replaceAll('_', '/')), c => c.charCodeAt(0));
}

async function signature(value, secret) {
  const key = await crypto.subtle.importKey('raw', encoder.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return new Uint8Array(await crypto.subtle.sign('HMAC', key, encoder.encode('ours-editor-state:' + value)));
}

function cookie(value, age = MAX_AGE) {
  return `${COOKIE}=${value}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${age}`;
}

function response(body, status = 200, headers = {}) {
  return new Response(body, { status, headers: {
    'Cache-Control': 'no-store',
    'Referrer-Policy': 'no-referrer',
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'",
    ...headers,
  } });
}

function popup(payload, failed = false, status = 200) {
  const nonce = base64(crypto.getRandomValues(new Uint8Array(18)));
  const message = `authorization:github:${failed ? 'error' : 'success'}:${JSON.stringify(payload)}`;
  const literal = JSON.stringify(message).replaceAll('<', '\\u003c');
  const script = `const target=${JSON.stringify(SITE_ORIGIN)};const receive=event=>{if(event.origin!==target||event.source!==window.opener||event.data!=='authorizing:github')return;window.opener.postMessage(${literal},target);window.removeEventListener('message',receive);window.close()};window.addEventListener('message',receive);if(window.opener)window.opener.postMessage('authorizing:github',target);`;
  return response(`<!doctype html><html lang="en"><meta charset="utf-8"><title>Ours editor sign-in</title><h1>${failed ? 'Unable to sign in' : 'Signed in'}</h1><p>${failed ? 'Return to the editor for details.' : 'You can return to the editor.'}</p><script nonce="${nonce}">${script}</script></html>`, status, {
    'Content-Type': 'text/html; charset=utf-8',
    'Set-Cookie': cookie('', 0),
    'Content-Security-Policy': `default-src 'none'; script-src 'nonce-${nonce}'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'`,
  });
}

async function github(url, token, fetcher) {
  const result = await fetcher(url, { headers: {
    Accept: 'application/vnd.github+json',
    Authorization: `Bearer ${token}`,
    'User-Agent': 'Ours-editor',
  }, signal: AbortSignal.timeout(10000) });
  if (!result.ok) throw Object.assign(new Error('GitHub could not verify this sign-in. Please try again.'), { status: result.status });
  return result.json();
}

function retrySeconds(result) {
  const value = result.headers.get('Retry-After');
  if (value !== null) {
    const seconds = /^\d+$/.test(value) ? Number(value) : Math.ceil((Date.parse(value) - Date.now()) / 1000);
    if (Number.isFinite(seconds)) return Math.max(0, seconds);
  }
  if (result.headers.get('x-ratelimit-remaining') === '0') {
    const seconds = Math.ceil(Number(result.headers.get('x-ratelimit-reset')) - Date.now() / 1000);
    if (Number.isFinite(seconds) && seconds > 0) return seconds;
  }
  return 60;
}

async function exchangeCode(url, options, fetcher) {
  let result = await fetcher(url, options);
  const delay = result.status === 429 ? retrySeconds(result) : null;
  if (delay !== null && delay <= 3) {
    await result.body?.cancel();
    await new Promise(resolve => setTimeout(resolve, delay * 1000));
    result = await fetcher(url, { ...options, signal: AbortSignal.timeout(10000) });
  }
  if (result.status === 429) {
    const seconds = Math.max(1, retrySeconds(result));
    const minutes = Math.ceil(seconds / 60);
    const wait = seconds < 60 ? `${seconds} ${seconds === 1 ? 'second' : 'seconds'}` : `${minutes} ${minutes === 1 ? 'minute' : 'minutes'}`;
    throw new Error(`GitHub is temporarily limiting sign-ins. Please wait ${wait} before trying again.`);
  }
  return result;
}

async function revoke(token, env, fetcher) {
  try {
    await fetcher(`https://api.github.com/applications/${env.GITHUB_CLIENT_ID}/token`, {
      method: 'DELETE',
      headers: { Authorization: `Basic ${btoa(`${env.GITHUB_CLIENT_ID}:${env.GITHUB_CLIENT_SECRET}`)}`, 'Content-Type': 'application/json', 'User-Agent': 'Ours-editor' },
      body: JSON.stringify({ access_token: token }),
      signal: AbortSignal.timeout(10000),
    });
  } catch { /* A rejected token is never returned to the browser. */ }
}

// An encrypted, purpose-limited comment credential; never expose its GitHub token
// to persistent browser storage. Admin OAuth continues using its existing flow.
const COMMENT_LIFETIME = 30 * 24 * 60 * 60 * 1000;
async function commentKey(env) {
  if (!env.GITHUB_CLIENT_SECRET) throw new Error('Session service unavailable');
  const material = await crypto.subtle.digest('SHA-256', encoder.encode('ours-comment-session-v1:' + env.GITHUB_CLIENT_SECRET));
  return crypto.subtle.importKey('raw', material, 'AES-GCM', false, ['encrypt', 'decrypt']);
}
async function sealComment(token, userId, remember, env) {
  const expires_at = Date.now() + (remember ? COMMENT_LIFETIME : 8 * 60 * 60 * 1000);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encrypted = await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: encoder.encode('ours-comments-only-v1') }, await commentKey(env), encoder.encode(JSON.stringify({ token, userId, expires_at })));
  return { session: 'cs1.' + base64(iv) + '.' + base64(new Uint8Array(encrypted)), expires_at };
}
async function openComment(value, env) {
  if (!value?.startsWith('cs1.')) return null;
  try {
    const [prefix, iv, encrypted, extra] = value.split('.');
    if (prefix !== 'cs1' || !iv || !encrypted || extra || value.length > 4096) return null;
    const raw = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: decode(iv), additionalData: encoder.encode('ours-comments-only-v1') }, await commentKey(env), decode(encrypted));
    const data = JSON.parse(new TextDecoder().decode(raw));
    if (!EDITORS.has(data.userId) || typeof data.token !== 'string' || !data.token || !Number.isFinite(data.expires_at) || data.expires_at <= Date.now() || data.expires_at > Date.now() + COMMENT_LIFETIME) return null;
    return data;
  } catch { return null; }
}
async function commentSession(request, env, fetcher) {
  const headers = { 'Content-Type': 'application/json; charset=utf-8', Vary: 'Origin' };
  const reply = (data, status = 200) => response(JSON.stringify(data), status, headers);
  if (request.headers.get('Origin') !== SITE_ORIGIN) return reply({ error: 'Not allowed.' }, 403);
  headers['Access-Control-Allow-Origin'] = SITE_ORIGIN;
  headers['Access-Control-Allow-Methods'] = 'POST, OPTIONS';
  headers['Access-Control-Allow-Headers'] = 'Authorization, Content-Type';
  if (request.method === 'OPTIONS') return response(null, 204, headers);
  if (request.method !== 'POST') return reply({ error: 'Method not allowed.' }, 405);
  const session = await openComment(request.headers.get('Authorization')?.match(/^Bearer ([^\s]+)$/)?.[1], env);
  if (!session) return reply({ error: 'Sign in again.' }, 401);
  try {
    const user = await github('https://api.github.com/user', session.token, fetcher);
    const repo = await github('https://api.github.com/repos/' + REPOSITORY, session.token, fetcher);
    if (String(user.id) !== session.userId || !EDITORS.has(String(user.id)) || repo.permissions?.push !== true) return reply({ error: 'Sign in again.' }, 403);
    return reply({ user_id: session.userId, expires_at: session.expires_at });
  } catch (error) { return reply({ error: 'Could not verify sign-in.' }, error?.status === 401 ? 401 : 502); }
}
async function comments(request, env, fetcher) {
  const headers = { 'Content-Type': 'application/json; charset=utf-8', Vary: 'Origin' };
  const reply = (data, status = 200) => response(JSON.stringify(data), status, headers);
  if (request.headers.get('Origin') !== SITE_ORIGIN) return reply({ error: 'Comments are only available on Ours.' }, 403);
  headers['Access-Control-Allow-Origin'] = SITE_ORIGIN;
  headers['Access-Control-Allow-Methods'] = 'POST, OPTIONS';
  headers['Access-Control-Allow-Headers'] = 'Authorization, Content-Type';
  if (request.method === 'OPTIONS') return response(null, 204, headers);
  if (request.method !== 'POST') return reply({ error: 'Method not allowed.' }, 405);
  const credential = request.headers.get('Authorization')?.match(/^Bearer ([^\s]{1,4096})$/)?.[1];
  const session = credential?.startsWith('cs1.') ? await openComment(credential, env) : null;
  const token = credential?.startsWith('cs1.') ? session?.token : credential;
  if (!token) return reply({ error: 'Sign in with GitHub to leave a comment.' }, 401);
  if (!request.headers.get('Content-Type')?.startsWith('application/json')) return reply({ error: 'Send a JSON comment.' }, 415);
  if (Number(request.headers.get('Content-Length')) > 20000) return reply({ error: 'This comment is too long.' }, 413);
  try {
    const reader = request.body?.getReader();
    const decoder = new TextDecoder();
    let text = '', size = 0;
    while (reader) {
      const part = await reader.read();
      if (part.done) break;
      size += part.value.byteLength;
      if (size > 20000) { await reader.cancel(); return reply({ error: 'This comment is too long.' }, 413); }
      text += decoder.decode(part.value, { stream: true });
    }
    text += decoder.decode();
    let input;
    try { input = JSON.parse(text); } catch { return reply({ error: 'The comment could not be read.' }, 400); }
    const { post_id: post, body, id, revision, action = 'create' } = input || {};
    const target = typeof post === 'string' && post.length <= 200 ? (
      post === 'section-journal' ? 'journal/index.html' :
      post === 'section-workshop' ? 'workshop/index.html' :
      /^project-[A-Za-z0-9_-]+$/.test(post) ? '_projects/' + post.slice(8) + '.md' :
      /^\d{4}-\d{2}-\d{2}-[A-Za-z0-9._~\-\u00a0-\u{10ffff}]*$/u.test(post) ? '_posts/' + post + '.md' : null
    ) : null;
    if (!target
      || typeof id !== 'string' || !/^\d{13}-[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)
      || !['create', 'update', 'delete'].includes(action)
      || (action !== 'delete' && (typeof body !== 'string' || !body.trim() || body.length > 4000))
      || (action !== 'create' && (typeof revision !== 'string' || !revision || revision.length > 64))) {
      return reply({ error: 'Use a valid comment on a published page, with up to 4,000 characters.' }, 400);
    }
    const user = await github('https://api.github.com/user', token, fetcher);
    if (!EDITORS.has(String(user.id)) || (session && session.userId !== String(user.id))) return reply({ error: 'Only Ella and Blair can leave comments.' }, 403);
    const repo = await github(`https://api.github.com/repos/${REPOSITORY}`, token, fetcher);
    if (repo.permissions?.push !== true) return reply({ error: 'Your account needs writing permission for Ours.' }, 403);
    const apiHeaders = { Accept: 'application/vnd.github+json', Authorization: `Bearer ${token}`, 'User-Agent': 'Ours-comments' };
    const file = path => `https://api.github.com/repos/${REPOSITORY}/contents/${path.split('/').map(encodeURIComponent).join('/')}`;
    const published = await fetcher(file(target) + '?ref=main', { headers: apiHeaders, signal: AbortSignal.timeout(10000) });
    if (published.status === 404) return reply({ error: 'Publish this page before leaving comments.' }, 404);
    if (!published.ok) throw new Error();
    const thread = /^[A-Za-z0-9_-]+$/.test(post) ? post : 'post-' + Array.from(
      new Uint8Array(await crypto.subtle.digest('SHA-256', encoder.encode(post))), byte => byte.toString(16).padStart(2, '0'),
    ).join('');
    const path = `_data/comments/${thread}/${id}.json`;
    const author = String(user.id) === '362587048' ? 'Ella' : 'Blair';
    const readComment = async result => {
      const stored = await result.json();
      const comment = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(stored.content.replace(/\s/g, '')), c => c.charCodeAt(0))));
      return { comment, sha: stored.sha };
    };
    const content = comment => btoa(Array.from(encoder.encode(JSON.stringify(comment, null, 2) + '\n'), byte => String.fromCharCode(byte)).join(''));
    const conflict = () => reply({ error: 'This comment changed in another tab. Refresh the page before editing or deleting it.' }, 409);
    if (action !== 'create') {
      const existing = await fetcher(file(path) + '?ref=main', { headers: apiHeaders, signal: AbortSignal.timeout(10000) });
      if (existing.status === 404) return action === 'delete' ? reply({ deleted: id }) : reply({ error: 'This comment has already been deleted.' }, 404);
      if (!existing.ok) throw new Error();
      const { comment: saved, sha } = await readComment(existing);
      if (saved.id !== id || saved.author_id !== String(user.id)) return reply({ error: 'You can only edit or delete your own comments.' }, 403);
      if (action === 'update' && saved.body === body.trim()) return reply({ comment: saved });
      if (revision !== (saved.updated_at || saved.created_at)) return conflict();
      if (typeof sha !== 'string' || !sha) throw new Error();
      const comment = { ...saved, body: action === 'update' ? body.trim() : saved.body, updated_at: new Date().toISOString() };
      const change = { message: `${action === 'update' ? 'Edit' : 'Delete'} a comment by ${author}`, sha, branch: 'main' };
      if (action === 'update') change.content = content(comment);
      const result = await fetcher(file(path), {
        method: action === 'update' ? 'PUT' : 'DELETE', headers: { ...apiHeaders, 'Content-Type': 'application/json' },
        body: JSON.stringify(change), signal: AbortSignal.timeout(10000),
      });
      if ([409, 422].includes(result.status)) return conflict();
      if (!result.ok) throw new Error();
      return action === 'update' ? reply({ comment }) : reply({ deleted: id });
    }
    const comment = { id, post_id: post, author_id: String(user.id), author, created_at: new Date().toISOString(), body: body.trim() };
    for (let attempt = 0; attempt < 2; attempt++) {
      const existing = await fetcher(file(path) + '?ref=main', { headers: apiHeaders, signal: AbortSignal.timeout(10000) });
      if (existing.ok) {
        const { comment: saved } = await readComment(existing);
        return saved.author_id === comment.author_id && saved.body === comment.body
          ? reply({ comment: saved }) : reply({ error: 'This comment was already saved. Please try a new comment.' }, 409);
      }
      if (existing.status !== 404) throw new Error();
      const saved = await fetcher(file(path), {
        method: 'PUT', headers: { ...apiHeaders, 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: `Add a comment by ${author}`, content: content(comment), branch: 'main' }), signal: AbortSignal.timeout(10000),
      });
      if (saved.ok) return reply({ comment }, 201);
      if (![409, 422].includes(saved.status)) throw new Error();
    }
    return reply({ error: 'Another update arrived at the same time. Your text is still here; please send it again.' }, 409);
  } catch (error) {
    if (error?.status === 401) return reply({ error: 'Your sign-in expired. Sign in to continue.' }, 401);
    return reply({ error: 'The comment could not be saved. Your text is still here; please try again or sign in again.' }, 502);
  }
}

export async function handleRequest(request, env, fetcher = fetch) {
  const url = new URL(request.url);
  if (url.pathname.startsWith('/rabbit-home/')) return homeRoute(request, env, fetcher);
  if (url.pathname === '/comments') return comments(request, env, fetcher);
  if (url.pathname === '/comment-session') return commentSession(request, env, fetcher);
  if (request.method !== 'GET') return response('Method not allowed', 405, { Allow: 'GET' });
  if (url.pathname === '/health') return response(JSON.stringify({ ready: Boolean(env.GITHUB_CLIENT_ID && env.GITHUB_CLIENT_SECRET), extended_comments: true, comment_sessions: true, rabbit_home: Boolean(env.RABBIT_HOME) }), 200, {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': SITE_ORIGIN,
  });
  if (!['/', '/auth', '/callback'].includes(url.pathname)) return response('Not found', 404);
  if (url.pathname === '/') return response('Ours editor sign-in service. Open https://ellablair.github.io/our-little-life/admin/ to write.');
  if (!env.GITHUB_CLIENT_ID || !env.GITHUB_CLIENT_SECRET) return response('Editor sign-in has not been connected yet.', 503);
  if (url.protocol !== 'https:') return response('HTTPS is required.', 400);
  if (url.pathname === '/auth') {
    if (url.searchParams.get('provider') !== 'github' || url.searchParams.get('site_id') !== 'ellablair.github.io') return response('This sign-in is only for the Ours editor.', 400);
    const state = base64(crypto.getRandomValues(new Uint8Array(32)));
    const verifier = base64(crypto.getRandomValues(new Uint8Array(32)));
    const data = base64(encoder.encode(JSON.stringify({ state, verifier, issued: Date.now(), home: url.searchParams.get('purpose') === 'rabbit-home', comment: url.searchParams.get('purpose') === 'comments', remember: url.searchParams.get('remember') === '1' })));
    const signed = `${data}.${base64(await signature(data, env.GITHUB_CLIENT_SECRET))}`;
    const challenge = base64(new Uint8Array(await crypto.subtle.digest('SHA-256', encoder.encode(verifier))));
    const authorize = new URL('https://github.com/login/oauth/authorize');
    authorize.search = new URLSearchParams({ client_id: env.GITHUB_CLIENT_ID, redirect_uri: url.origin + '/callback', scope: 'public_repo', state, code_challenge: challenge, code_challenge_method: 'S256', allow_signup: 'false' });
    return response(null, 302, { Location: authorize.href, 'Set-Cookie': cookie(signed) });
  }
  let token;
  try {
    const stored = request.headers.get('Cookie')?.split(';').map(x => x.trim()).find(x => x.startsWith(COOKIE + '='))?.slice(COOKIE.length + 1);
    const [data, mac, extra] = (stored || '').split('.');
    if (!data || !mac || extra) throw new Error('The sign-in expired. Please start again from the editor.');
    const expected = await signature(data, env.GITHUB_CLIENT_SECRET);
    const supplied = decode(mac);
    let difference = expected.length ^ supplied.length;
    for (let i = 0; i < expected.length; i++) difference |= expected[i] ^ (supplied[i] || 0);
    if (difference) throw new Error('The sign-in could not be verified. Please start again.');
    const session = JSON.parse(new TextDecoder().decode(decode(data)));
    if (Date.now() - session.issued > MAX_AGE * 1000 || session.issued > Date.now() || url.searchParams.get('state') !== session.state || !url.searchParams.get('code')) throw new Error('The sign-in expired or was cancelled. Please start again.');
    const result = await exchangeCode('https://github.com/login/oauth/access_token', {
      method: 'POST',
      headers: { Accept: 'application/json', 'Content-Type': 'application/x-www-form-urlencoded', 'User-Agent': 'Ours-editor' },
      body: new URLSearchParams({ client_id: env.GITHUB_CLIENT_ID.trim(), client_secret: env.GITHUB_CLIENT_SECRET.trim(), code: url.searchParams.get('code'), redirect_uri: url.origin + '/callback', code_verifier: session.verifier }).toString(),
      signal: AbortSignal.timeout(10000),
    }, fetcher);
    const auth = await result.json().catch(() => ({}));
    token = auth.access_token;
    if (!token) {
      const errors = {
        incorrect_client_credentials: 'The GitHub client ID or client secret needs correcting in Cloudflare.',
        incorrect_client_secret: 'The GitHub client secret needs correcting in Cloudflare.',
        redirect_uri_mismatch: 'The GitHub app callback URL must match this sign-in service.',
        bad_verification_code: 'GitHub could not verify this sign-in code. Please sign in again.',
      };
      throw new Error(errors[auth.error] || `GitHub did not complete sign-in (HTTP ${result.status}). Please try again.`);
    }
    const user = await github('https://api.github.com/user', token, fetcher);
    if (!EDITORS.has(String(user.id))) throw new Error('Only Ella and Blair can use this editor.');
    const repo = await github(`https://api.github.com/repos/${REPOSITORY}`, token, fetcher);
    if (repo.permissions?.push !== true) throw new Error('Your GitHub account needs writing permission for the Ours repository.');
    if (session.home) return popup({ ...await sealHome(token, String(user.id), session.remember, env), provider: 'github', user_id: String(user.id) });
    if (session.comment) return popup({ ...await sealComment(token, String(user.id), session.remember, env), provider: 'github', user_id: String(user.id) });
    return popup({ token, provider: 'github', user_id: String(user.id) });
  } catch (error) {
    if (token) await revoke(token, env, fetcher);
    const message = error instanceof Error && !error.message.includes('JSON') ? error.message : 'Sign-in could not be completed. Please try again.';
    return popup({ message, error: message }, true, 403);
  }
}

export default { fetch(request, env) { return handleRequest(request, env); } };
