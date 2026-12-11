import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

class Element {
  constructor() { this.children = []; this.attributes = {}; this.style = {}; this.dataset = {}; this.textContent = ''; }
  addEventListener(type, handler) { this.listeners ||= {}; this.listeners[type] = handler; }
  append(...children) { this.children.push(...children); }
  replaceChildren(...children) { this.children = children; this.replacements = (this.replacements || 0) + 1; if (children[0]?.html) this.innerHTML = children[0].html; }
  hasChildNodes() { return this.children.length > 0; }
  setAttribute(name, value) { this.attributes[name] = value; }
  getAttribute(name) { return this.attributes[name]; }
  removeAttribute(name) { delete this.attributes[name]; }
  closest() { return this; }
  focus() { this.focused = true; }
  querySelector(selector) {
    if (selector.startsWith('[data-day=')) return this.children.find(child => child.dataset.day === selector.split('"')[1]) || null;
    return null;
  }
  querySelectorAll(selector) { return selector === 'button' ? this.children : this.children.flatMap(child => child.links || []); }
  contains(element) { return this.querySelectorAll().includes(element); }
}

async function homepage({ unchanged = false, offline = false, start = '2020-01-01', project = false, indexed = false } = {}) {
  const nodes = new Map(['love-days', 'month', 'days', 'day-details', 'prev', 'next', 'journal', 'moments', 'workshop', 'love-milestone', 'milestone-title', 'milestone-date', 'milestone-left', 'milestone-bar'].map(id => [id, new Element()]));
  const link = href => ({ getAttribute: () => href, closest() { return this; }, focus() { this.focused = true; } });
  const oldLink = link('/our-little-life/stories/old/');
  const restoredLink = link('/our-little-life/stories/old/');
  const journal = nodes.get('journal');
  journal.innerHTML = 'old story'; journal.children = [{ links: [oldLink] }];
  const freshJournal = new Element(); freshJournal.innerHTML = unchanged ? 'old story' : 'old story and a new story';
  freshJournal.childNodes = [{ html: freshJournal.innerHTML, links: [restoredLink, link('/our-little-life/stories/new/')] }];
  const card = { dataset: { date: '2026-12-02' }, getAttribute: () => '/our-little-life/stories/new/', querySelector: () => ({ textContent: '新的故事' }) };
  const projectCard = { dataset: { date: '2026-12-02', entryTitle: 'Our finished game', entryKind: 'project' }, getAttribute: () => '/our-little-life/workshop/breakout/', querySelector: () => null };
  const calendarIndex = indexed ? { content: { querySelectorAll: () => [card, projectCard] } } : null;
  const fresh = { getElementById: id => id === 'calendar-entries' ? calendarIndex : id === 'journal' ? freshJournal : nodes.get(id), querySelector: () => ({}), querySelectorAll: () => project ? [card, projectCard] : [card] };
  const document = {
    activeElement: oldLink, getElementById: id => id === 'calendar-entries' ? calendarIndex : nodes.get(id),
    createElement: () => new Element(), importNode: node => node,
    querySelector: selector => selector === '.love-calendar' ? { dataset: { start } } : { href: 'https://ellablair.github.io/our-little-life/' },
    querySelectorAll: () => [],
  };
  vm.runInNewContext(readFileSync(new URL('../assets/ours.js', import.meta.url), 'utf8'), {
    Date: class extends Date { constructor(...args) { super(...(args.length ? args : ['2026-12-02T12:00:00Z'])); } },
    document, URL, location: { hash: '' }, window: { addEventListener() {} }, setInterval() {},
    DOMParser: class { parseFromString() { return fresh; } },
    fetch: async () => { if (offline) throw new Error('offline'); return { ok: true, text: async () => 'homepage' }; },
  });
  await new Promise(resolve => setImmediate(resolve));
  return { journal, restoredLink, nodes };
}

test('a refreshed homepage updates visible posts as well as calendar links and preserves keyboard focus', async () => {
  const { journal, restoredLink, nodes } = await homepage();
  assert.equal(journal.innerHTML, 'old story and a new story');
  assert.equal(journal.querySelectorAll().length, 2);
  assert.equal(restoredLink.focused, true);
  assert.ok(nodes.get('days').children.some(day => day.attributes['aria-label']?.includes('entries')));
});

test('unchanged posts and a failed refresh preserve the existing page', async () => {
  assert.equal((await homepage({ unchanged: true })).journal.replacements, undefined);
  const { journal, nodes } = await homepage({ offline: true });
  assert.equal(journal.innerHTML, 'old story');
  assert.equal(journal.replacements, undefined);
  assert.match(nodes.get('day-details').textContent, /Showing saved entries/);
});

test('a missing legacy together-since date never displays NaN days', async () => {
  assert.equal((await homepage({ start: '' })).nodes.get('love-days').textContent, '—');
});

test('completed Workshop games share their date with journal entries and link to the player', async () => {
  const { nodes } = await homepage({ project: true });
  const day = nodes.get('days').children.find(day => day.attributes['aria-label']?.includes('2 entries'));
  assert.ok(day);
  day.onclick();
  const links = nodes.get('day-details').children.filter(item => item.href);
  assert.equal(links.length, 2);
  assert.equal(links[0].hidden, true);
  const envelope = nodes.get('day-details').children.find(item => item.className === 'love-envelope-toggle');
  assert.equal(envelope.textContent, 'Open our love letter');
  envelope.onclick();
  assert.equal(nodes.get('day-details').children.filter(item => item.href)[0].hidden, false);
  assert.equal(nodes.get('day-details').attributes['data-letter-state'], 'paper');
  assert.ok(nodes.get('day-details').children.some(item => item.className === 'letter-postage'));
  assert.ok(nodes.get('day-details').children.some(item => item.className === 'letter-paper-signoff'));
  assert.ok(!nodes.get('day-details').children.some(item => item.className === 'love-envelope-toggle'));
  day.onclick();
  assert.ok(!nodes.get('day-details').children.some(item => item.className === 'love-envelope-toggle'));
  assert.equal(nodes.get('day-details').children.filter(item => item.href)[0].hidden, false);
  assert.equal(links[1].children.find(item => item.className === 'letter-entry-title').textContent, 'Our finished game');
  assert.equal(links[1].href, 'https://ellablair.github.io/our-little-life/workshop/breakout/');
});

test('milestones count inclusively from the first day', async () => {
  const { nodes } = await homepage({ start: '2026-11-12' });
  assert.equal(nodes.get('love-days').textContent, 21);
  assert.equal(nodes.get('milestone-title').textContent, '30 days together');
  assert.equal(nodes.get('milestone-left').textContent, 9);
  assert.ok(nodes.get('days').children.some(day => day.attributes['aria-label']?.includes('30 days together')));
});

test('empty dates and milestones without posts do not show an envelope', async () => {
  const { nodes } = await homepage({ start: '2026-11-12' });
  const cells=nodes.get('days').children;
  const details=nodes.get('day-details');
  cells.find(day=>day.attributes['aria-label']==='December 4, 2026').onclick();
  assert.ok(!details.children.some(item=>item.className==='love-envelope-toggle'));
  assert.equal(details.children.length, 0);
  assert.equal(details.textContent, '');
  cells.find(day=>day.attributes['aria-label']?.includes('30 days together')).onclick();
  assert.ok(!details.children.some(item=>item.className==='love-envelope-toggle'));
  assert.ok(details.children.some(item=>item.textContent.includes('30 days together') && !item.hidden));
  cells.find(day=>day.attributes['aria-label']?.includes('entries')).onclick();
  assert.ok(details.children.some(item=>item.textContent==='Open our love letter'));
});


test('the complete calendar index takes precedence over limited visible previews, including after refresh', async () => {
  const { nodes } = await homepage({ indexed: true });
  const day = nodes.get('days').children.find(day => day.attributes['aria-label']?.includes('2 entries'));
  assert.ok(day, 'both indexed entries should appear even when visible cards are limited');
  day.onclick();
  assert.equal(nodes.get('day-details').children.filter(item => item.href).length, 2);
});

test('calendar arrow keys cross a month boundary and retain one keyboard entry point', async () => {
  const { nodes } = await homepage();
  const grid = nodes.get('days');
  const last = grid.children.find(day => day.dataset.day === '2026-12-31');
  let prevented = false;
  grid.listeners.keydown({ target: last, key: 'ArrowRight', preventDefault() { prevented = true; } });
  assert.equal(prevented, true);
  assert.match(nodes.get('month').textContent, /January 2027/);
  const first = grid.children.find(day => day.dataset.day === '2027-01-01');
  assert.equal(first.focused, true);
  assert.equal(grid.children.filter(day => day.tabIndex === 0).length, 1);
  assert.equal(first.tabIndex, 0);
});
