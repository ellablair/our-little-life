import test from 'node:test';
import assert from 'node:assert/strict';
import { SESSION_KEY, readSession, rememberSession, clearSession } from '../assets/rabbit-village/session.mjs';

const storage = () => { const values = new Map(); return { getItem: k => values.get(k) ?? null, setItem: (k,v) => values.set(k,v), removeItem: k => values.delete(k) }; };
const scope = () => ({ localStorage: storage(), sessionStorage: storage() });
const credential = (user_id = '362587048', expires_at = Date.now() + 3600000) => ({ session: 'rh1.test.opaque', user_id, expires_at });

test('an existing tab-only login is remembered for reopening without extending its expiry', () => {
  const browser = scope(), value = credential();
  browser.sessionStorage.setItem(SESSION_KEY, JSON.stringify(value));
  assert.deepEqual(readSession(browser), value);
  assert.equal(browser.sessionStorage.getItem(SESSION_KEY), null);
  const reopened = { localStorage: browser.localStorage, sessionStorage: storage() };
  assert.deepEqual(readSession(reopened), value);
});

test('the newest valid game credential wins and invalid or expired identities cannot restore', () => {
  const browser = scope(), old = credential('125933835'), latest = credential('125933835', old.expires_at + 1000);
  rememberSession(old, browser); browser.sessionStorage.setItem(SESSION_KEY, JSON.stringify(latest));
  assert.deepEqual(readSession(browser), latest);
  for (const value of [{...old,session:'cs1.comment'}, {...old,user_id:'visitor'}, {...old,user_id:'toString'}, {...old,expires_at:Date.now()-1}, {...old,session:12}]) {
    const broken = scope(); broken.localStorage.setItem(SESSION_KEY, JSON.stringify(value)); assert.equal(readSession(broken), null); assert.equal(rememberSession(value,broken),false);
  }
});

test('blocked persistent storage falls back to this tab and fully blocked storage does not crash', () => {
  const browser = { get localStorage() { throw new Error('blocked'); }, sessionStorage: storage() }, value = credential();
  assert.equal(rememberSession(value,browser),false); assert.deepEqual(readSession(browser),value);
  const blocked = { get localStorage() { throw new Error('blocked'); }, get sessionStorage() { throw new Error('blocked'); } };
  assert.equal(rememberSession(value,blocked),false); assert.equal(readSession(blocked),null); assert.doesNotThrow(()=>clearSession(blocked));
});

test('sign-out clears both storage areas so neither refresh nor reopening restores the account', () => {
  const browser = scope(); rememberSession(credential(),browser); browser.sessionStorage.setItem(SESSION_KEY,JSON.stringify(credential('125933835')));
  clearSession(browser); assert.equal(readSession(browser),null); assert.equal(readSession({...browser,sessionStorage:storage()}),null);
});
