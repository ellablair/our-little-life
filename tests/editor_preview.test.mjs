import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

function loadPreviews() {
  const templates = new Map();
  const widgets = new Map();
  const notice = { hidden: false };
  const CMS = {
    getLocale() { return { editor: { editorToolbar: { publish: 'Publish' } } }; },
    registerLocale() {},
    registerPreviewStyle() {},
    registerPreviewTemplate(name, template) { templates.set(name, template); },
    init() {},
    getWidget() { return { control: 'NativeControl', preview: 'NativePreview', schema: { type: 'string' } }; },
    registerWidget(widget) { widgets.set(widget.name, widget); },
  };
  const context = {
    URL, CMS,
    window: { CMS, h: (tag, props, ...children) => ({ tag, props, children }), createClass: component => component },
    document: {
      body: { dataset: { authUrl: 'https://ours-editor-auth.example' } },
      getElementById: () => notice,
      addEventListener(_event, handler) { this.start = handler; },
    },
  };
  vm.runInNewContext(readFileSync(new URL('../admin/editor.js', import.meta.url), 'utf8'), context);
  context.document.start();
  return { templates, widgets };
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
    const tree = render(loadPreviews().templates.get(name), {
      title: 'Our craft', photo: '/assets/photos/craft.jpg', photo_alt: 'A bead Christmas tree',
    }, path => {
      calls.push(path);
      return { toString: () => 'blob:https://ellablair.github.io/draft-photo' };
    });
    const image = nodes(tree).find(node => node.tag === 'img');
    assert.ok(image, `${name} must display its cover photograph`);
    assert.equal(image.props.src, 'blob:https://ellablair.github.io/draft-photo');
    assert.equal(image.props.alt, 'A bead Christmas tree');
    assert.deepEqual(calls, ['craft.jpg']);
  }
});

test('posts without a cover keep their story preview without an empty image', () => {
  const tree = render(loadPreviews().templates.get('journal'), { title: 'A story' }, () => {
    assert.fail('An empty photograph must not request an asset');
  });
  assert.equal(nodes(tree).some(node => node.tag === 'img'), false);
  assert.ok(nodes(tree).some(node => node.props?.className === 'post-body'));
});

test('changing the cover resolves the new photograph and uses the title as alternative text', () => {
  const template = loadPreviews().templates.get('journal');
  for (const photo of ['/assets/photos/first.jpg', '/assets/photos/second.jpg']) {
    const tree = render(template, { title: 'Our photographs', photo }, path => `blob:${path}`);
    const image = nodes(tree).find(node => node.tag === 'img');
    assert.ok(image);
    assert.equal(image.props.src, `blob:${photo.split('/').pop()}`);
    assert.equal(image.props.alt, 'Our photographs');
  }
});

test('image, file and story widgets resolve site media URLs from draft assets while preserving other URLs', () => {
  const { widgets } = loadPreviews();
  for (const name of ['image', 'file', 'richtext']) {
    const widget = widgets.get(name);
    const field = {};
    const calls = [];
    const props = { value: 'Original value', getAsset: (path, receivedField) => {
      calls.push([path, receivedField]);
      return `resolved:${path}`;
    } };
    const controlTree = widget.controlComponent.render.call({ props });
    const control = name === 'richtext' ? controlTree.children[0] : controlTree;
    const preview = name === 'richtext'
      ? widget.previewComponent.render.call({ props }).children[0] : widget.previewComponent(props);
    for (const component of [control, preview]) {
      for (const [input, expected] of [
        ['/assets/photos/pindou.jpg', 'pindou.jpg'],
        ['/our-little-life/assets/photos/pindou.jpg', 'pindou.jpg'],
        ['pindou.jpg', 'pindou.jpg'],
        ['/our-little-life/assets/photos/回忆.mp4', '回忆.mp4'],
        ['blob:https://ellablair.github.io/upload', 'blob:https://ellablair.github.io/upload'],
        ['https://example.com/photo.jpg', 'https://example.com/photo.jpg'],
        ['/other/photo.jpg', '/other/photo.jpg'],
      ]) {
        assert.equal(component.props.getAsset(input, field), `resolved:${expected}`);
        assert.deepEqual(calls.at(-1), [expected, field]);
      }
    }
    assert.equal(widget.schema.type, 'string');
    assert.equal(widget.controlComponent.getValidateValue.call({ props }), props.value);
    assert.equal(widget.controlComponent.getValidateValue.call({
      props, control: { getValidateValue: () => 'Native validated value' },
    }), 'Native validated value');
    const nativeControl = { shouldComponentUpdate: () => true };
    assert.equal(widget.controlComponent.getWrappedInstance.call({ control: nativeControl }), nativeControl,
      'Decap must reach the native control so picker selections trigger its update lifecycle');
  }
});

test('embedded media fields and picker buttons are isolated before pointer or keyboard focus', () => {
  const widget = loadPreviews().widgets.get('richtext');
  const wrapper = widget.controlComponent.render.call({ props: { value: 'Our story' } });
  const writes = [];
  for (const event of ['onPointerDownCapture', 'onFocusCapture']) {
    const control = { closest: selector => selector === '.slate-shortcode'
      ? { firstElementChild: { setAttribute: (name, value) => writes.push([name, value]) } } : null };
    const target = {
      value: '窗边的咖啡',
      closest: selector => selector === 'input, textarea, select, button, label' ? control : null,
    };
    wrapper.props[event]({ target });
    assert.equal(target.value, '窗边的咖啡', 'Focusing must preserve the existing metadata.');
    wrapper.props[event]({ target: { ...target, closest: () => null } });
    wrapper.props[event]({ target: { closest: () => ({ closest: () => null }) } });
    wrapper.props[event]({ target: {} });
  }
  assert.deepEqual(writes, [['data-slate-editor', 'false'], ['data-slate-editor', 'false']]);
  assert.equal(wrapper.children[0].tag, 'NativeControl', 'Keep the native editor and its normal input handlers.');
});
