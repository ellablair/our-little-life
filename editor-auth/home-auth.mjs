import { villageAppVersion } from '../assets/rabbit-village/connection-version.mjs';

const ORIGIN = 'https://ellablair.github.io', encoder = new TextEncoder();
const ids = ['125933835', '362587048'];
const encode = bytes => btoa(String.fromCharCode(...bytes)).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
const decode = text => Uint8Array.from(atob(text.replaceAll('-', '+').replaceAll('_', '/')), c => c.charCodeAt(0));
async function key(env) { if (!env.GITHUB_CLIENT_SECRET) throw new Error('Sign-in is not configured'); return crypto.subtle.importKey('raw', await crypto.subtle.digest('SHA-256', encoder.encode('ours-rabbit-home-session-v1:' + env.GITHUB_CLIENT_SECRET)), 'AES-GCM', false, ['encrypt', 'decrypt']); }
export async function sealHome(token, user_id, remember, env) {
  const expires_at = Date.now() + (remember ? 30 * 86400000 : 8 * 3600000), iv = crypto.getRandomValues(new Uint8Array(12));
  const cipher = await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: encoder.encode('rabbit-home-only-v1') }, await key(env), encoder.encode(JSON.stringify({ token, user_id, expires_at })));
  return { session: 'rh1.' + encode(iv) + '.' + encode(new Uint8Array(cipher)), expires_at };
}
export async function openHome(value, env) {
  try {
    const [prefix, iv, cipher, extra] = String(value).split('.');
    if (prefix !== 'rh1' || extra || value.length > 4096) return null;
    const data = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: decode(iv), additionalData: encoder.encode('rabbit-home-only-v1') }, await key(env), decode(cipher))));
    return ids.includes(data.user_id) && typeof data.token === 'string' && data.token && data.expires_at > Date.now() && data.expires_at <= Date.now() + 30 * 86400000 ? data : null;
  } catch { return null; }
}
export async function homeRoute(request, env, fetcher = fetch) {
  const url = new URL(request.url), allowed = env.RABBIT_DEV_ORIGIN || ORIGIN;
  const headers = { 'Access-Control-Allow-Origin': allowed, 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS', 'Access-Control-Allow-Headers': 'Authorization, Content-Type', 'Cache-Control': 'no-store', Vary: 'Origin' };
  const reply = (data, status = 200) => Response.json(data, { status, headers });
  if (request.headers.get('Origin') !== allowed && !(url.pathname === '/rabbit-home/world' && request.method === 'GET')) return reply({ error: 'This world belongs to Ours.' }, 403);
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers });
  if (!env.RABBIT_HOME) return reply({ error: '家园服务还没有连接好，请稍后再来。' }, 503);
  const path = url.pathname.slice('/rabbit-home'.length);
  const internal = new URL('https://rabbit.internal' + path);
  const app=villageAppVersion(url);
  if(app>1)internal.searchParams.set('app',String(app));
  const forwarded = new Headers();
  let renewed;
  if (path === '/ticket' && request.method === 'POST') {
    const value = request.headers.get('Authorization')?.match(/^Bearer (.+)$/)?.[1], session = await openHome(value, env);
    if (!session) return reply({ error: '请重新登录。' }, 401);
    try {
      const options = { headers: { Authorization: 'Bearer ' + session.token, Accept: 'application/vnd.github+json', 'User-Agent': 'Ours-rabbit-home' }, signal: AbortSignal.timeout(10000) };
      const [userResult, repoResult] = await Promise.all([fetcher('https://api.github.com/user', options), fetcher('https://api.github.com/repos/ellablair/our-little-life', options)]);
      if (!userResult.ok || !repoResult.ok) return reply({ error: '暂时无法验证登录，请重试。' }, userResult.status === 401 ? 401 : 502);
      const user = await userResult.json(), repo = await repoResult.json();
      if (String(user.id) !== session.user_id || !ids.includes(String(user.id)) || repo.permissions?.push !== true) return reply({ error: '只有 Ella 和 Blair 可以操作家园。' }, 403);
      renewed = await sealHome(session.token, session.user_id, true, env);
      forwarded.set('X-Home-Actor', session.user_id); forwarded.set('X-Home-Expires', String(renewed.expires_at));
    } catch { return reply({ error: '暂时无法验证登录，请重试。' }, 502); }
  } else if (path === '/socket' && request.method === 'GET') {
    forwarded.set('Upgrade', request.headers.get('Upgrade') || '');
    forwarded.set('Sec-WebSocket-Protocol', request.headers.get('Sec-WebSocket-Protocol') || '');
  } else if (!(path === '/world' && request.method === 'GET')) return reply({ error: 'Not found' }, 404);
  try {
    const result = await env.RABBIT_HOME.get(env.RABBIT_HOME.idFromName('ella-blair-v1')).fetch(new Request(internal, { method: request.method, headers: forwarded }));
    if (result.status === 101) return result;
    if (renewed && result.ok) return reply({ ...await result.json(), session: renewed.session }, result.status);
    return new Response(result.body, { status: result.status, headers: { ...headers, 'Content-Type': 'application/json' } });
  } catch { return reply({ error: '家园暂时离线，已保存的进度不会丢失。' }, 503); }
}
