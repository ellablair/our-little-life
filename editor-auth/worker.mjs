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
  if (!result.ok) throw new Error('GitHub could not verify this sign-in. Please try again.');
  return result.json();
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

export async function handleRequest(request, env, fetcher = fetch) {
  const url = new URL(request.url);
  if (request.method !== 'GET') return response('Method not allowed', 405, { Allow: 'GET' });
  if (url.pathname === '/health') return response(JSON.stringify({ ready: Boolean(env.GITHUB_CLIENT_ID && env.GITHUB_CLIENT_SECRET) }), 200, { 'Content-Type': 'application/json' });
  if (!['/', '/auth', '/callback'].includes(url.pathname)) return response('Not found', 404);
  if (url.pathname === '/') return response('Ours editor sign-in service. Open https://ellablair.github.io/our-little-life/admin/ to write.');
  if (!env.GITHUB_CLIENT_ID || !env.GITHUB_CLIENT_SECRET) return response('Editor sign-in has not been connected yet.', 503);
  if (url.protocol !== 'https:') return response('HTTPS is required.', 400);
  if (url.pathname === '/auth') {
    if (url.searchParams.get('provider') !== 'github' || url.searchParams.get('site_id') !== 'ellablair.github.io') return response('This sign-in is only for the Ours editor.', 400);
    const state = base64(crypto.getRandomValues(new Uint8Array(32)));
    const verifier = base64(crypto.getRandomValues(new Uint8Array(32)));
    const data = base64(encoder.encode(JSON.stringify({ state, verifier, issued: Date.now() })));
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
    const result = await fetcher('https://github.com/login/oauth/access_token', {
      method: 'POST',
      headers: { Accept: 'application/json', 'Content-Type': 'application/x-www-form-urlencoded', 'User-Agent': 'Ours-editor' },
      body: new URLSearchParams({ client_id: env.GITHUB_CLIENT_ID.trim(), client_secret: env.GITHUB_CLIENT_SECRET.trim(), code: url.searchParams.get('code'), redirect_uri: url.origin + '/callback', code_verifier: session.verifier }).toString(),
      signal: AbortSignal.timeout(10000),
    });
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
    return popup({ token, provider: 'github' });
  } catch (error) {
    if (token) await revoke(token, env, fetcher);
    const message = error instanceof Error && !error.message.includes('JSON') ? error.message : 'Sign-in could not be completed. Please try again.';
    return popup({ message, error: message }, true, 403);
  }
}

export default { fetch(request, env) { return handleRequest(request, env); } };
