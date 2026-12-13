import { PEOPLE } from './model.mjs?v=east-road-20261213';

export const SESSION_KEY = 'ours-rabbit-home-session-v1';
const valid = value => typeof value?.session === 'string' && value.session.startsWith('rh1.') && Object.hasOwn(PEOPLE, value.user_id) && Number.isFinite(value.expires_at) && value.expires_at > Date.now();

export function rememberSession(value, scope = globalThis) {
  if (!valid(value)) return false;
  for (const name of ['localStorage', 'sessionStorage']) {
    try {
      scope[name].setItem(SESSION_KEY, JSON.stringify(value));
      if (name === 'localStorage') { try { scope.sessionStorage.removeItem(SESSION_KEY); } catch {} }
      return name === 'localStorage';
    } catch { /* A blocked storage area must not prevent playing. */ }
  }
  return false;
}

export function readSession(scope = globalThis) {
  let saved = null;
  for (const name of ['localStorage', 'sessionStorage']) {
    try {
      const value = JSON.parse(scope[name].getItem(SESSION_KEY) || 'null');
      if (valid(value) && (!saved || value.expires_at > saved.expires_at)) saved = value;
    } catch { /* Invalid or unavailable storage can be ignored. */ }
  }
  if (saved) rememberSession(saved, scope);
  return saved;
}

export function clearSession(scope = globalThis) {
  for (const name of ['localStorage', 'sessionStorage']) {
    try { scope[name].removeItem(SESSION_KEY); } catch {}
  }
}
