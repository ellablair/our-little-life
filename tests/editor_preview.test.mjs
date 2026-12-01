import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

function loadPreviews() {
  const templates = new Map();
  const notice = { hidden: false };
  const CMS = {
    registerPreviewStyle() {},
    registerPreviewTemplate(name, template) { templates.set(name, template); },
    init() {},
  };
  const context = {
    URL, CMS,
    window: { CMS, h: (tag, props, ...children) => ({ tag, props, children }) },
    document: {
      body: { dataset: { authUrl: 'https://ours-editor-auth.example' } },
      getElementById: () => notice,
      addEventListener(_event, handler) { this.start = handler; },
    },
  };
  vm.runInNewContext(readFileSync(new URL('../admin/editor.js', import.meta.url), 'utf8'), context);
  context.document.start();
  return templates;
}

function nodes(tree) {
  return tree && typeof tree === 'object'
    ? [tree, ...(tree.children || []).flatMap(nodes)] : [];
}

function render(template, data, getAsset) {
  return template({
    entry: { getIn: ([, key]) => data[key] },
    widgetFor: () => 'Story text',
    getAsset,
  });
}

test('both post previews display an uploaded cover through the draft asset resolver', () => {
  for (const name of ['journal', 'moments']) {
    const calls = [];
    const tree = render(loadPreviews().get(name), {
      title: 'Our craft', photo: '/assets/photos/craft.jpg', photo_alt: 'A bead Christmas tree',
    }, path => {
      calls.push(path);
      return { toString: () => 'blob:https://ellablair.github.io/draft-photo' };
    });
    const image = nodes(tree).find(node => node.tag === 'img');
    assert.ok(image, `${name} must display its cover photograph`);
    assert.equal(image.props.src, 'blob:https://ellablair.github.io/draft-photo');
    assert.equal(image.props.alt, 'A bead Christmas tree');
    assert.deepEqual(calls, ['/assets/photos/craft.jpg']);
  }
});

test('posts without a cover keep their story preview without an empty image', () => {
  const tree = render(loadPreviews().get('journal'), { title: 'A story' }, () => {
    assert.fail('An empty photograph must not request an asset');
  });
  assert.equal(nodes(tree).some(node => node.tag === 'img'), false);
  assert.ok(nodes(tree).some(node => node.props?.className === 'post-body'));
});

test('changing the cover resolves the new photograph and uses the title as alternative text', () => {
  const template = loadPreviews().get('journal');
  for (const photo of ['/assets/photos/first.jpg', '/assets/photos/second.jpg']) {
    const tree = render(template, { title: 'Our photographs', photo }, path => `blob:${path}`);
    const image = nodes(tree).find(node => node.tag === 'img');
    assert.ok(image);
    assert.equal(image.props.src, `blob:${photo}`);
    assert.equal(image.props.alt, 'Our photographs');
  }
});
