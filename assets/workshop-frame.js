// Refuse execution if this public helper is embedded without an opaque sandbox.
if (window.parent !== window && window.origin === 'null') {
  const siteOrigin = new URL(window.location.href).origin;
  const receive = event => {
    if (event.source !== window.parent || event.origin !== siteOrigin || event.data?.type !== 'ours-workshop-source' || typeof event.data.html !== 'string') return;
    window.removeEventListener('message', receive);
    document.open(); document.write(event.data.html); document.close();
  };
  window.addEventListener('message', receive);
  window.parent.postMessage('ours-workshop-ready', '*');
}
