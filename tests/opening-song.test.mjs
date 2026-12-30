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
    dataset: { track: 'flower-legato.mp3' },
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
      return { numberOfChannels: 2, length: samples.length, duration: samples.length / this.sampleRate,
        getChannelData: () => samples };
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
  const fetch = async url => {
    assert.equal(url, 'flower-legato.mp3');
    return { ok: true, arrayBuffer: async () => new Float32Array([1, 2, 3, 4, 5]) };
  };
  const window = { AudioContext, addEventListener(name, handler) { listeners[name] = handler; } };
  vm.runInNewContext(script, { document, fetch, AudioContext, sessionStorage, localStorage, window });
  await new Promise(resolve => setImmediate(resolve));
  return { sources, button, document, slider, localStorage, leave() { listeners.pagehide(); return saved; } };
}

test('the homepage plays Flower and loops the entire track', async () => {
  const { sources, button } = await player('running');
  assert.equal(sources.length, 1);
  const [source] = sources;
  assert.equal(source.buffer.numberOfChannels, 2);
  for (const channel of [0, 1]) assert.deepEqual([...source.buffer.getChannelData(channel)], [1, 2, 3, 4, 5]);
  assert.equal(source.output.gain.value, 0.5);
  assert.equal(source.output.output, source.context.destination);
  assert.equal(source.loop, true);
  assert.equal(source.loopStart, 0);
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
  original.sources[0].context.currentTime = 13 / 44100; // two full repeats and three extra frames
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
