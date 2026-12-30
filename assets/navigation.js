// Keep the audio context and its controls alive across public pages.
(() => {
  const root = document.currentScript.dataset.siteRoot;
  const controls = document.getElementById('music-controls');
  const header = document.querySelector('.letter-header');
  const homeStyles = document.getElementById('home-styles');
  const path = url => url.pathname + url.search;
  let current = path(location);
  let pending, frame;
  const scrollPositions = new Map();
  history.scrollRestoration = 'manual';
  let entry = crypto.randomUUID();
  history.replaceState({ ...history.state, entry }, '');

  function route(url) {
    if (url.origin !== location.origin || !url.pathname.startsWith(root)) return;
    const relative = url.pathname.slice(root.length);
    if (relative === 'rabbit-village/' || relative === 'workshop/upload/') return 'isolated';
    if (/^(?:journal\/|moments\/|stories\/.+\/|workshop\/(?:[^/]+\/)?)?$/.test(relative)) return 'page';
  }

  function follow(event) {
    if (event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
    const link = event.target.closest?.('a[href]');
    if (!link || link.hasAttribute('download') || (link.target && link.target !== '_self')) return;
    const url = new URL(link.href);
    if (path(url) === current && url.hash && link.ownerDocument !== document) return;
    if (!route(url)) {
      // Leave the public site at the top level, including links to the editor.
      if (link.ownerDocument !== document && /^https?:$/.test(url.protocol)) {
        event.preventDefault();
        location.assign(url);
      }
      return;
    }
    event.preventDefault();
    visit(url, false);
  }

  // The multiplayer village and uploader each need their own CSP and script lifetime.
  // Create a fresh frame per visit so leaving also tears down its connection and timers.
  function isolatedPage(url, signal) {
    return new Promise((resolve, reject) => {
      const child = document.createElement('iframe');
      child.className = 'site-page-frame';
      child.hidden = true;
      child.allowFullscreen = true;
      child.src = url.href;
      signal.addEventListener('abort', () => {
        child.remove();
        reject(signal.reason);
      }, { once: true });
      child.addEventListener('load', () => {
        const doc = child.contentDocument;
        if (!doc?.querySelector('.village-page, .workshop-upload') || !doc.getElementById('music-controls')) {
          child.remove();
          reject(new Error('Page unavailable'));
          return;
        }
        child.title = doc.title;
        doc.addEventListener('click', follow);
        resolve({ doc, child });
      }, { once: true });
      document.body.append(child);
    });
  }

  async function getPage(url, signal) {
    if (route(url) === 'isolated') return isolatedPage(url, signal);
    const response = await fetch(url, { signal });
    if (!response.ok || response.redirected) throw new Error('Use normal navigation');
    const doc = new DOMParser().parseFromString(await response.text(), 'text/html');
    const main = doc.querySelector('body.public-site > main#main');
    if (!main || !doc.querySelector('script[data-site-root]')) throw new Error('Unknown layout');
    // Initializers are registered by the shared layout, never run scripts from fetched markup.
    main.querySelectorAll('script').forEach(script => script.remove());
    return { doc, main };
  }

  function show(doc, main, child) {
    window.dispatchEvent(new Event('ours:leave'));
    const player = header.querySelector('.letter-song');
    if (controls.parentElement !== player) player.prepend(controls);
    frame?.remove();
    frame = child;
    document.body.classList.toggle('in-page-frame', !!frame);
    document.title = doc.title;
    document.querySelector('link[rel=canonical]').href = doc.querySelector('link[rel=canonical]').href;
    document.querySelector('meta[name=description]').content = doc.querySelector('meta[name=description]').content;
    if (!frame) header.querySelector('nav').replaceWith(doc.querySelector('.letter-nav'));
    const old = document.querySelector('body > main');
    if (frame) {
      const placeholder = document.createElement('main');
      placeholder.hidden = true;
      old.replaceWith(placeholder);
      doc.getElementById('music-controls').replaceWith(controls);
      frame.hidden = false;
      frame.focus({ preventScroll: true });
      return;
    }
    homeStyles.media = main.classList.contains('scrapbook-home') ? 'all' : 'not all';
    old.replaceWith(main);
    window.dispatchEvent(new Event('ours:visit'));
    main.tabIndex = -1;
    main.focus({ preventScroll: true });
  }

  function moveTo(url, back) {
    const previous = back && scrollPositions.get(entry);
    const target = url.hash && document.getElementById(decodeURIComponent(url.hash.slice(1)));
    if (typeof previous === 'number' || !target) {
      (frame?.contentWindow || window).scrollTo(0, previous || 0);
      return;
    }
    target.scrollIntoView();
    if (target.matches('main')) target.tabIndex = -1;
    target.focus({ preventScroll: true });
  }

  async function visit(url, back) {
    pending?.abort();
    const request = new AbortController();
    pending = request;
    try {
      const page = path(url) !== current && await getPage(url, request.signal);
      if (request.signal.aborted) return;
      pending = null;
      // The same article can appear multiple times in browser history.
      scrollPositions.set(entry, (frame?.contentWindow || window).scrollY);
      if (back) {
        entry = history.state?.entry || crypto.randomUUID();
        if (!history.state?.entry) history.replaceState({ ...history.state, entry }, '');
      } else if (url.href !== location.href) {
        entry = crypto.randomUUID();
        history.pushState({ entry }, '', url);
      }
      current = path(url);
      if (page) show(page.doc, page.main, page.child);
      moveTo(url, back);
    } catch (error) {
      if (!request.signal.aborted) location.assign(url);
    }
  }

  document.addEventListener('click', follow);
  window.addEventListener('popstate', () => visit(new URL(location.href), true));
})();
