const player = document.querySelector('.workshop-player');
const play = document.getElementById('project-play');
const full = document.getElementById('project-fullscreen');
const frame = document.getElementById('project-frame');
const status = document.getElementById('project-status');
let source;
window.addEventListener('message', event => {
  if (event.source !== frame.contentWindow || event.origin !== 'null' || event.data !== 'ours-workshop-ready' || !source) return;
  frame.contentWindow.postMessage({ type: 'ours-workshop-source', html: source }, '*');
});
play.addEventListener('click', async () => {
  play.disabled = true; play.setAttribute('aria-busy', 'true');
  status.textContent = 'Opening the project…'; status.dataset.state = '';
  try {
    if (!source) {
      const result = await fetch(player.dataset.source, { signal: AbortSignal.timeout(15000) });
      if (!result.ok) throw new Error();
      source = await result.text();
    }
    // A separate document permits inline game code without relaxing the site's CSP.
    frame.src = new URL('../workshop/frame.html', import.meta.url).href;
    frame.hidden = false; full.hidden = !frame.requestFullscreen;
    play.textContent = 'Restart project'; status.textContent = 'Ready to play.';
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
