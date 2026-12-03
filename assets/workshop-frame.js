// Refuse execution if this public helper is embedded without an opaque sandbox.
if (window.parent !== window && window.origin === 'null') {
  const siteOrigin = new URL(window.location.href).origin;
  const receive = event => {
    if (event.source !== window.parent || event.origin !== siteOrigin || event.data?.type !== 'ours-workshop-source' || typeof event.data.html !== 'string') return;
    window.removeEventListener('message', receive);
    const session = event.data.session;
    const values = new Map(Object.entries(event.data.storage || {}));
    const send = change => window.parent.postMessage({ type: 'ours-workshop-storage', session, ...change }, siteOrigin);
    // Games receive only their own save data, never the editor's browser storage.
    Object.defineProperty(window, 'localStorage', { value: Object.freeze({
      get length() { return values.size; },
      key(index) { return Array.from(values.keys())[Number(index) >>> 0] ?? null; },
      getItem(key) { return values.get(String(key)) ?? null; },
      setItem(key, value) {
        key = String(key); value = String(value);
        const next = new Map(values); next.set(key, value);
        if (key.length > 256 || next.size > 128 || JSON.stringify(Object.fromEntries(next)).length > 262144) throw new DOMException('Game save is too large.', 'QuotaExceededError');
        values.set(key, value); send({ action: 'set', key, value });
      },
      removeItem(key) { key = String(key); values.delete(key); send({ action: 'remove', key }); },
      clear() { values.clear(); send({ action: 'clear' }); },
    }) });
    document.open(); document.write(event.data.html); document.close();
  };
  window.addEventListener('message', receive);
  window.parent.postMessage('ours-workshop-ready', '*');
}
