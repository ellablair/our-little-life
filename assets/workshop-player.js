import { validateSave, changeSave } from './workshop-saves.js';

function mountProject() {
  const player = document.querySelector('.workshop-player');
  if (!player) return;
  const play = document.getElementById('project-play');
  const full = document.getElementById('project-fullscreen');
  const frame = document.getElementById('project-frame');
  const status = document.getElementById('project-status');
  const saveStatus = document.getElementById('project-save-status');
  const saveKey = 'ours-workshop-save:v1:' + player.dataset.source;
  const savedNotice = 'Progress saves automatically in this browser on this device.';
  let source, session, saved;
  function receive(event) {
    if (event.source !== frame.contentWindow || event.origin !== 'null' || !source) return;
    if (event.data === 'ours-workshop-ready') {
      frame.contentWindow.postMessage({ type: 'ours-workshop-source', html: source, storage: saved, session }, '*');
    } else if (event.data?.type === 'ours-workshop-storage' && event.data.session === session) {
      try {
        saved = changeSave(saved, event.data);
        localStorage.setItem(saveKey, JSON.stringify(saved));
        if (saveStatus.textContent !== savedNotice) saveStatus.textContent = savedNotice;
      } catch {
        saveStatus.textContent = 'Progress could not be saved. Browser storage may be full or disabled. Keep this page open and enable storage to save.';
      }
    }
  }
  window.addEventListener('message', receive);
  window.addEventListener('ours:leave', () => window.removeEventListener('message', receive), { once: true });
  play.addEventListener('click', async () => {
    play.disabled = true; play.setAttribute('aria-busy', 'true');
    status.textContent = 'Opening the project…'; status.dataset.state = '';
    try {
      if (!source) {
        const result = await fetch(player.dataset.source, { cache: 'no-cache', signal: AbortSignal.timeout(15000) });
        if (!result.ok) throw new Error();
        source = await result.text();
      }
      session = crypto.randomUUID();
      try {
        saved = validateSave(JSON.parse(localStorage.getItem(saveKey) || '{}'));
        saveStatus.textContent = savedNotice;
      } catch {
        saved = Object.create(null);
        saveStatus.textContent = 'Saved progress could not be read. The game will open with a fresh session.';
      }
      // A separate document permits inline game code without relaxing the site's CSP.
      frame.src = new URL('../workshop/frame.html?v=saves-1', import.meta.url).href;
      frame.hidden = false; full.hidden = !frame.requestFullscreen;
      play.textContent = 'Reload project'; status.textContent = 'Ready to play.';
      frame.focus();
    } catch {
      status.textContent = 'The project could not open. Please try again after the website finishes rebuilding.';
      status.dataset.state = 'error';
    } finally { play.disabled = false; play.removeAttribute('aria-busy'); }
  });
  full.addEventListener('click', async () => {
    try { await frame.requestFullscreen(); }
    catch { status.textContent = 'Full screen is unavailable in this browser. You can keep playing here.'; }
  });
}

window.addEventListener('ours:visit', mountProject);
mountProject();
