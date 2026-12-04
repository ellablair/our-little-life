import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { EDITORS, MAX_HTML_BYTES, readProject, publishProject } from '../assets/workshop-api.js';

const id = 'f0ad9956-1aef-48f5-a1a2-a9cd69af0100';
const html = '<!doctype html><html><body><script>window.game = true;</script></body></html>';
const project = { title: '兔兔: "甜点"', description: 'A little game\nwith music', html, download_name: '兔兔.html' };
const file = (name, text = html, size = Buffer.byteLength(text)) => ({ name, size, text: async () => text });

test('HTML uploads accept Chinese names and the two real projects without changing source', async () => {
  const result = await readProject(file('兔兔.html'), '  Bunny  ', '  Rain  ');
  assert.equal(result.title, 'Bunny'); assert.equal(result.description, 'Rain'); assert.equal(result.html, html);
  for (const name of ['breakout', 'bunny-sweets']) {
    const source = readFileSync(new URL(`../workshop/files/${name}.html.txt`, import.meta.url), 'utf8');
    assert.equal((await readProject(file(`${name}.html`, source), name, '')).html, source);
  }
});

test('bad types, hidden names, oversized files, incomplete HTML, and missing titles are rejected', async () => {
  for (const name of ['.html', '_game.html', '#game.html', '~game.html', 'game.js', 'game.html.txt']) await assert.rejects(readProject(file(name), 'Game', ''), /named HTML/);
  await assert.rejects(readProject(file('game.html', html, MAX_HTML_BYTES + 1), 'Game', ''), /5 MB/);
  await assert.rejects(readProject(file('game.html', '---\nlayout: default\n---\n<html></html>'), 'Game', ''), /complete HTML/);
  await assert.rejects(readProject(file('game.html', '<html><script>'), 'Game', ''), /complete HTML/);
  await assert.rejects(readProject(file('game.html'), ' ', ''), /title/);
  await assert.rejects(readProject(file('game.html'), 'Game', 'a'.repeat(241)), /description/);
});

test('completion dates are optional, validated, and recorded only when supplied', async () => {
  assert.equal((await readProject(file('game.html'), 'Game', '', '2026-11-17')).completed_on, '2026-11-17');
  for (const date of ['2026-02-30', 'tomorrow', '2026-13-01']) await assert.rejects(readProject(file('game.html'), 'Game', '', date), /completion date/);
  const { fetcher, calls } = github();
  await publishProject('editor-token', { ...project, completed_on: '2026-11-17' }, id, fetcher);
  assert.ok(calls.find(call => call.url.endsWith('/git/trees')).body.tree[1].content.includes('completed_on: "2026-11-17"'));
});

function github({ user = '125933835', push = true, failAt, failure = 409 } = {}) {
  const calls = [];
  const fetcher = async (url, options) => {
    assert.equal(options.headers.Authorization, 'Bearer editor-token');
    const method = options.method; const body = options.body && JSON.parse(options.body);
    calls.push({ url, method, body });
    if (url === failAt) return Response.json({ message: 'conflict' }, { status: failure });
    if (url.endsWith('/user')) return Response.json({ id: user, login: 'renamed-account' });
    if (url.endsWith('/our-little-life')) return Response.json({ permissions: { push } });
    if (url.endsWith('/git/ref/heads/main')) return Response.json({ object: { sha: 'latest-head' } });
    if (url.endsWith('/git/commits/latest-head')) return Response.json({ tree: { sha: 'latest-tree' } });
    if (url.endsWith('/git/trees')) return Response.json({ sha: 'new-tree' }, { status: 201 });
    if (url.endsWith('/git/commits')) return Response.json({ sha: 'new-commit' }, { status: 201 });
    if (url.endsWith('/git/refs/heads/main')) return Response.json({ object: { sha: 'new-commit' } });
    assert.fail('Unexpected GitHub request ' + url);
  };
  return { calls, fetcher };
}

test('only both permanent account IDs with repository access can publish', async () => {
  for (const user of EDITORS) {
    const { fetcher, calls } = github({ user });
    const result = await publishProject('editor-token', project, id, fetcher);
    assert.equal(result.name, 'project-' + id);
    const tree = calls.find(call => call.url.endsWith('/git/trees')).body;
    assert.equal(tree.base_tree, 'latest-tree');
    assert.equal(tree.tree.length, 2);
    assert.equal(tree.tree[0].path, `workshop/files/project-${id}.html.txt`);
    assert.equal(tree.tree[0].content, html);
    assert.equal(tree.tree[1].path, `_projects/project-${id}.md`);
    assert.ok(tree.tree[1].content.includes('title: ' + JSON.stringify(project.title)));
    assert.ok(tree.tree[1].content.includes(`author: "${user === '362587048' ? 'Ella' : 'Blair'}"`));
    assert.deepEqual(calls.find(call => call.url.endsWith('/git/commits')).body.parents, ['latest-head']);
    assert.deepEqual(calls.at(-1).body, { sha: 'new-commit', force: false });
  }
  for (const input of [{ user: '999' }, { push: false }]) {
    const { fetcher, calls } = github(input);
    await assert.rejects(publishProject('editor-token', project, id, fetcher), /Only Ella|writing permission/);
    assert.equal(calls.filter(call => call.method !== 'GET').length, 0);
  }
});

test('concurrent writes and expired sign-ins preserve the selected project and never force a ref', async () => {
  const endpoint = 'https://api.github.com/repos/ellablair/our-little-life/git/refs/heads/main';
  const conflicting = github({ failAt: endpoint });
  await assert.rejects(publishProject('editor-token', project, id, conflicting.fetcher), /Another change/);
  assert.equal(conflicting.calls.at(-1).body.force, false);
  const expired = github({ failAt: 'https://api.github.com/user', failure: 401 });
  await assert.rejects(publishProject('editor-token', project, id, expired.fetcher), error => error.status === 401);
  assert.equal(expired.calls.length, 1);
  await assert.rejects(publishProject('editor-token', project, '../../bad', conflicting.fetcher), /select your file/);
  assert.equal(project.html, html);
});

test('the public player isolates game scripts and the uploader never persists a token', () => {
  const layout = readFileSync(new URL('../_layouts/project.html', import.meta.url), 'utf8');
  assert.match(layout, /sandbox="allow-scripts allow-forms"/);
  assert.doesNotMatch(layout, /allow-same-origin|src=".*files/);
  const player = readFileSync(new URL('../assets/workshop-player.js', import.meta.url), 'utf8');
  assert.match(player, /event\.source !== frame\.contentWindow \|\| event\.origin !== 'null'/);
  assert.match(player, /frame\.src = new URL\('\.\.\/workshop\/frame\.html\?v=/);
  const frame = readFileSync(new URL('../assets/workshop-frame.js', import.meta.url), 'utf8');
  assert.match(frame, /event\.source !== window\.parent/);
  assert.match(frame, /window\.origin === 'null'/);
  assert.match(frame, /event\.origin !== siteOrigin/);
  const upload = readFileSync(new URL('../assets/workshop-upload.js', import.meta.url), 'utf8');
  assert.doesNotMatch(upload, /localStorage|sessionStorage/);
  assert.match(upload, /event\.origin !== service\.origin \|\| event\.source !== popup/);
});
