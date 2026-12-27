import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const script = readFileSync(new URL('../assets/opening-song.js', import.meta.url), 'utf8');

async function player(state, saved = null, savedLevel = null) {
  const listeners = {};
  const sessionStorage = {
    getItem() { return JSON.stringify(saved); },
    removeItem() { saved = null; },
    setItem(key, value) { saved = JSON.parse(value); },
  };
  const localStorage = {
    getItem() { return savedLevel; },
    setItem(key, value) { savedLevel = value; },
  };
  const sources = [];
  const classes = new Set();
  const button = {
    dataset: { intro: 'intro.wav', loop: 'loop.wav' },
    classList: {
      contains: key => classes.has(key),
      toggle: (key, on) => on ? classes.add(key) : classes.delete(key),
    },
    addEventListener(type, handler) { this[type] = handler; },
    setAttribute(key, value) { this[key] = value; },
    removeAttribute(key) { delete this[key]; },
    contains(target) { return target === this; },
  };
  const controls = { classList: button.classList };
  const slider = {
    value: '50',
    addEventListener: button.addEventListener,
    setAttribute: button.setAttribute,
    style: { setProperty(name, value) { this[name] = value; } },
  };
  const elements = { 'music-controls': controls, 'music-volume': slider, 'opening-song': button };
  const document = {
    getElementById: id => elements[id],
    addEventListener(type, handler) { this[type] = handler; },
  };
  class AudioContext {
    state = state;
    currentTime = 0;
    sampleRate = 44100;
    async resume() { this.state = 'running'; this.onstatechange?.(); }
    async suspend() { this.state = 'suspended'; this.onstatechange?.(); }
    async decodeAudioData(samples) {
      return { ...this.createBuffer(2, samples.length), getChannelData: () => samples };
    }
    createBuffer(numberOfChannels, length) {
      const data = Array.from({length: numberOfChannels}, () => new Float32Array(length));
      return { numberOfChannels, length, duration: length / this.sampleRate, data,
        copyToChannel: (samples, channel, offset) => data[channel].set(samples, offset) };
    }
    destination = {};
    createGain() {
      const gain = {
        value: 1,
        cancelScheduledValues() {},
        setValueAtTime(value) { this.value = value; },
        linearRampToValueAtTime(value) { this.value = value; },
      };
      return { gain, connect(output) { this.output = output; } };
    }
    createBufferSource() {
      return {
        context: this,
        connect(output) { this.output = output; },
        start(when, offset) { this.offset = offset; sources.push(this); },
      };
    }
  }
  const parts = { 'intro.wav': [1, 2], 'loop.wav': [3, 4, 5] };
  const fetch = async url => ({ ok: true, arrayBuffer: async () => parts[url] });
  const window = { AudioContext, addEventListener(name, handler) { listeners[name] = handler; } };
  vm.runInNewContext(script, { document, fetch, AudioContext, sessionStorage, localStorage, window });
  await new Promise(resolve => setImmediate(resolve));
  return { sources, button, document, slider, localStorage, leave() { listeners.pagehide(); return saved; } };
}

test('the homepage starts one stereo track and loops only the second recording', async () => {
  const { sources, button } = await player('running');
  assert.equal(sources.length, 1);
  const [source] = sources;
  for (const channel of source.buffer.data) assert.deepEqual([...channel], [1, 2, 3, 4, 5]);
  assert.equal(source.output.gain.value, 0.5);
  assert.equal(source.output.output, source.context.destination);
  assert.equal(source.loop, true);
  assert.equal(source.loopStart, 2 / 44100);
  assert.equal(source.loopEnd, 5 / 44100);
  assert.equal(button['aria-label'], 'Pause music');
});

test('a tap unlocks the music, but later taps respect a manual pause', async () => {
  const { sources, button, document } = await player('suspended');
  assert.equal(button['aria-label'], 'Play music');
  document.click({ target: {} });
  assert.equal(button['aria-label'], 'Pause music');
  button.click();
  document.click({ target: {} });
  assert.equal(button['aria-label'], 'Play music');
  button.click();
  assert.equal(button['aria-label'], 'Pause music');
  assert.equal(sources.length, 1);
});

test('a hard navigation resumes inside the loop and preserves a deliberate pause', async () => {
  const original = await player('running');
  original.sources[0].context.currentTime = 9 / 44100; // two intro frames, two repeats and one extra frame
  original.button.click();
  const next = await player('running', original.leave());
  assert.equal(next.button['aria-label'], 'Play music');
  assert.equal(next.sources[0].context.state, 'suspended');
  assert.equal(Math.round(next.sources[0].offset * 44100), 3);
  next.button.click();
  assert.equal(next.sources.length, 1);
  assert.equal(next.sources[0].context.state, 'running');
});

test('the music slider changes the live source and remembers zero without resuming a pause', async () => {
  const { sources, button, slider, localStorage } = await player('running');
  const [source] = sources;
  slider.value = '27';
  slider.input();
  assert.equal(source.output.gain.value, 0.27);
  assert.equal(slider['aria-valuetext'], '27%');
  button.click();
  slider.value = '0';
  slider.input();
  slider.change();
  assert.equal(source.context.state, 'suspended');
  assert.equal(source.output.gain.value, 0);
  assert.equal(sources.length, 1);
  const next = await player('running', null, localStorage.getItem());
  assert.equal(next.slider.value, '0');
  assert.equal(next.sources[0].output.gain.value, 0);
});

test('invalid stored volume falls back to the original quieter level', async () => {
  const { sources } = await player('running', null, '123');
  assert.equal(sources[0].output.gain.value, 0.5);
});
