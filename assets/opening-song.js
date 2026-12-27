(() => {
  const controls = document.getElementById('music-controls');
  const button = document.getElementById('opening-song');
  const slider = document.getElementById('music-volume');
  if (!controls || !button || !slider || !window.AudioContext || window.frameElement?.classList.contains('site-page-frame')) return;

  const context = new AudioContext({ sampleRate: 44100 });
  const volume = context.createGain();
  const volumeKey = 'ours:music:volume';
  try {
    const saved = localStorage.getItem(volumeKey);
    if (saved !== null && /^(?:[0-9]{1,2}|100)$/.test(saved)) slider.value = saved;
  } catch { /* The slider also works without storage. */ }

  function updateVolume() {
    const level = Number(slider.value);
    const percent = level + '%';
    slider.setAttribute('aria-valuetext', percent);
    slider.title = 'Music volume ' + percent;
    slider.style.setProperty('--level', percent);
    controls.classList.toggle('muted', level === 0);
    return level / 100;
  }

  volume.gain.value = updateVolume();
  volume.connect(context.destination);
  slider.addEventListener('input', () => {
    const level = updateVolume();
    const now = context.currentTime;
    const gain = volume.gain;
    // Ease live changes briefly so dragging the thumb doesn't introduce clicks.
    const current = gain.value;
    gain.cancelScheduledValues(now);
    if (context.state === 'running') {
      gain.setValueAtTime(current, now);
      gain.linearRampToValueAtTime(level, now + 0.015);
    } else {
      gain.setValueAtTime(level, now);
    }
  });
  slider.addEventListener('change', () => {
    try { localStorage.setItem(volumeKey, slider.value); } catch { /* Optional. */ }
  });

  let paused = false;
  let failed = false;
  let startedAt;
  let offset = 0;
  const key = 'ours:music:handoff';

  // A hard reload or a direct visit to a standalone page can replace the document.
  // Consume a short-lived, per-tab handoff in that case. Normal visits keep the source.
  try {
    const saved = JSON.parse(sessionStorage.getItem(key));
    sessionStorage.removeItem(key);
    if (saved && Date.now() - saved.time < 60000 && Number.isFinite(saved.offset)) {
      offset = saved.offset;
      paused = saved.paused;
      if (paused) context.suspend().catch(() => {});
    }
  } catch { /* Storage is optional. */ }
  window.addEventListener('pagehide', () => {
    if (startedAt === undefined) return;
    try {
      sessionStorage.setItem(key, JSON.stringify({
        offset: offset + context.currentTime - startedAt, paused, time: Date.now(),
      }));
    } catch { /* The live player works without storage. */ }
  });

  function updateButton() {
    const playing = !failed && !paused && context.state === 'running';
    const label = failed ? 'Retry music' : playing ? 'Pause music' : 'Play music';
    button.classList.toggle('playing', playing);
    button.setAttribute('aria-label', label);
    button.title = label;
  }

  async function decode(url) {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`Music request failed (${response.status})`);
    return context.decodeAudioData(await response.arrayBuffer());
  }

  async function loadSong() {
    failed = false;
    button.setAttribute('aria-busy', 'true');
    updateButton();
    try {
      const [intro, loop] = await Promise.all([decode(button.dataset.intro), decode(button.dataset.loop)]);
      // A single source keeps both transitions on the audio clock, even in a background tab.
      const track = context.createBuffer(intro.numberOfChannels, intro.length + loop.length, context.sampleRate);
      for (let channel = 0; channel < track.numberOfChannels; channel++) {
        track.copyToChannel(intro.getChannelData(channel), channel);
        track.copyToChannel(loop.getChannelData(channel), channel, intro.length);
      }
      const source = context.createBufferSource();
      source.buffer = track;
      source.loop = true;
      source.loopStart = intro.duration;
      source.loopEnd = track.duration;
      source.connect(volume);
      if (offset >= track.duration) offset = intro.duration + (offset - intro.duration) % loop.duration;
      startedAt = context.currentTime;
      source.start(0, offset);
    } catch (error) {
      failed = true;
      console.warn('Could not load the homepage music', error);
    } finally {
      button.removeAttribute('aria-busy');
      updateButton();
    }
  }

  function resume() {
    context.resume().catch(updateButton);
  }

  // A fresh visit may leave Web Audio suspended until a user gesture.
  document.addEventListener('click', event => {
    if (!paused && !failed && context.state !== 'running' && !button.contains(event.target)) resume();
  }, true);
  button.addEventListener('click', () => {
    paused = button.classList.contains('playing');
    if (paused) {
      context.suspend().catch(updateButton);
    } else {
      resume();
      if (failed) loadSong();
    }
    updateButton();
  });
  context.onstatechange = updateButton;
  controls.hidden = false;
  loadSong();
})();
