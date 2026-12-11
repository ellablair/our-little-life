import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

function setup(environment = {}) {
  const widgets = new Map(), calls = [];
  const CMS = {
    getWidget: name => ({ control: name === 'object' ? 'NativeObject' : 'NativeString', schema: {} }),
    registerWidget: definition => widgets.set(definition.name, definition),
  };
  const h = (tag, props, ...children) => ({ tag, props, children });
  const window = { h, createClass: definition => definition,
    OursCrop: { Control: 'CropControl' },
    OursMedia: { definitions: Object.fromEntries(['image', 'video'].map(id => [id, {
      toPreview: (data, getAsset) => h('figure', { src: getAsset(data[id]).toString() }),
    }])) },
  };
  vm.runInNewContext(readFileSync(new URL('../admin/integrated.js', import.meta.url), 'utf8'), { ...environment, window, CMS });
  return { widgets, calls, window };
}
const nodes = node => node && typeof node === 'object' ? [node, ...(node.children || []).flatMap(nodes)] : [];

test('the integrated title uses existing post data and becomes read-only in read view', () => {
  const { widgets } = setup(), title = widgets.get('journal-title').controlComponent;
  const data = { author: 'Ella', date: '2026-12-02', location: 'At home' };
  const props = { value: 'Our <shared> memory', forID: 'title', entry: { getIn: ([, key]) => data[key] } };
  const write = title.render.call({ props, state: { view: 'write' } });
  assert.ok(nodes(write).some(node => node.props?.className === 'integrated-editor-subtitle' && node.children[0] === 'Journal Room'));
  assert.ok(nodes(write).some(node => node.props?.className === 'integrated-writing-logo' && node.props.src.endsWith('/journal-room-logo.webp')));
  const input = nodes(write).find(node => node.tag === 'textarea');
  assert.equal(input.props.value, props.value);
  assert.equal(input.props.readOnly, false);
  assert.ok(nodes(write).some(node => node.props?.className === 'integrated-byline' && node.children[0].includes('Ella · December 2, 2026 · At home')));
  const read = title.render.call({ props, state: { view: 'read' } });
  assert.equal(nodes(read).find(node => node.tag === 'textarea').props.readOnly, true);
  data.date = 'not a date';
  assert.ok(!JSON.stringify(title.render.call({ props, state: { view: 'write' } })).includes('Invalid Date'));
  assert.equal(title.getValidateValue.call({ props }), props.value);
});

test('inline media previews use draft files and keep the native metadata controls mounted', () => {
  for (const id of ['image', 'video']) {
    const { widgets } = setup(), media = widgets.get('story-media').controlComponent;
    const data = { [id]: `/our-little-life/assets/photos/memory.${id === 'image' ? 'jpg' : 'mp4'}` };
    const props = {
      value: { toJS: () => data },
      field: { get: key => key === 'id' ? id : { toArray: () => [] } },
      getAsset: path => { assert.ok(!path.startsWith('/')); return `blob:${path}`; },
    };
    const tree = media.render.call({ props, state: { editing: false } });
    assert.ok(nodes(tree).find(node => node.tag === 'figure').props.src.startsWith('blob:memory.'));
    const native = nodes(tree).find(node => node.tag === 'NativeObject');
    assert.equal(native.props.value, props.value);
    assert.equal(nodes(tree).find(node => node.props?.className === 'integrated-media-fields').props.hidden, true);
    const control = {};
    assert.equal(media.getWrappedInstance.call({ control }), control);
    assert.equal(widgets.get('story-media').allowMapValue, true);
  }
});

test('cropping an inline photo updates that media object and uses its source rather than the cover', () => {
  const { widgets } = setup(), media = widgets.get('story-media').controlComponent;
  const data = { image: '/assets/photos/inline.jpg', caption: 'Keep this caption' }, writes = [];
  const value = { toJS: () => data, set: (key, crop) => ({ ...data, [key]: crop }) };
  const props = { value, field: { get: key => key === 'id' ? 'image' : { toArray: () => [] } },
    getAsset: path => path, onChange: value => writes.push(value) };
  const tree = media.render.call({ props, state: { editing: true } });
  const crop = nodes(tree).find(node => node.tag === 'CropControl');
  assert.equal(crop.props.entry.getIn(['data', 'photo']), data.image);
  crop.props.onChange({ width: 100 });
  assert.equal(writes[0].caption, data.caption);
  assert.equal(writes[0].crop.width, 100);
});


test('screen-size changes resize the title, and leaving the editor removes the listener', () => {
  const events = new Map(), removed = [], header = {};
  const pane = {
    closest: () => ({ firstElementChild: header }),
    classList: { add() {}, remove() {} },
    addEventListener() {}, removeEventListener() {}, removeAttribute() {},
  };
  let resizes = 0;
  const { widgets, window } = setup({
    document: { createElement: () => ({ remove() {} }), body: { appendChild() {} } },
    MutationObserver: class { observe() {} disconnect() {} },
  });
  window.addEventListener = (name, handler) => events.set(name, handler);
  window.removeEventListener = (name, handler) => removed.push([name, handler]);
  const title = widgets.get('journal-title').controlComponent;
  const control = { element: { closest: () => pane }, syncView: () => resizes++ };
  title.componentDidMount.call(control);
  assert.equal(resizes, 1);
  events.get('resize')();
  assert.equal(resizes, 2);
  title.componentWillUnmount.call(control);
  assert.deepEqual(removed, [['resize', control.syncView]]);
});

test('author selector writes the real author field and retains a legacy author until deliberately changed', () => {
  const author = setup().widgets.get('story-author').controlComponent;
  for (const [value, tone] of [['Ella','ella'], ['Blair','blair'], ['Ella & Blair','together']]) {
    const writes = [];
    const props = { value, forID: 'author', onChange: next => writes.push(next) };
    const tree = author.render.call({ props });
    const select = nodes(tree).find(node => node.tag === 'select');
    assert.equal(tree.props['data-author-tone'], tone);
    assert.equal(select.props.value, value);
    assert.deepEqual(Array.from(nodes(tree).filter(node => node.tag === 'option'), node => node.props.value), ['Ella', 'Blair', 'Ella & Blair']);
    select.props.onChange({ target: { value: 'Blair' } });
    select.props.onChange({ target: { value: 'Unexpected author' } });
    assert.deepEqual(writes, ['Blair']);
    assert.equal(author.getValidateValue.call({ props }), value);
  }
  const legacy = author.render.call({ props: { value: 'A previous author', isDisabled: true } });
  assert.equal(nodes(legacy).find(node => node.tag === 'select').props.disabled, true);
  assert.ok(nodes(legacy).some(node => node.tag === 'option' && node.props.value === 'A previous author'));
});

test('new photos open the native picker once, and existing photos do not auto-open it', () => {
  let opened = 0, scheduled = 0;
  const { widgets } = setup({ requestAnimationFrame: fn => { scheduled++; fn(); return 1; } });
  const media = widgets.get('story-media').controlComponent;
  const props = { isNewEditorComponent: true, field: { get: () => [{ get: () => 'image' }] },
    value: { toJS: () => ({}) } };
  const instance = { props, element: { isConnected: true, querySelectorAll: () => [
    { textContent: 'Choose an image', disabled: false, click: () => opened++ },
    { textContent: 'Cancel insertion', click: () => assert.fail('Must not cancel insertion') },
  ] }, choosePhoto: media.choosePhoto };
  media.componentDidMount.call(instance);
  assert.equal(scheduled, 1); assert.equal(opened, 1);
  media.componentDidMount.call({ ...instance, props: { ...props, isNewEditorComponent: false } });
  media.componentDidMount.call({ ...instance, props: { ...props, value: { toJS: () => ({ image: '/assets/photos/old.jpg' }) } } });
  assert.equal(opened, 1);
});
test('removing a photo leaves no visible undo card and retains the original file reference', () => {
  const media = setup().widgets.get('story-media').controlComponent;
  const data = { image: '/assets/photos/memory.jpg', caption: 'A memory' };
  const writes = [];
  const props = { value: { toJS: () => data, set: (key, value) => ({ ...data, [key]: value }) },
    field: { get: key => key === 'id' ? 'image' : { toArray: () => [] } },
    getAsset: value => value, onChange: value => writes.push(value) };
  const tree = media.render.call({ props, state: { editing: false } });
  nodes(tree).find(node => node.props?.className === 'integrated-media-remove').props.onClick();
  assert.equal(writes[0].removed, true);
  assert.equal(writes[0].image, data.image);
  const hidden = media.render.call({ props: { ...props, value: { toJS: () => writes[0] } }, state: { editing: false } });
  assert.equal(hidden.props.hidden, true);
  assert.equal(nodes(hidden).some(node => node.tag === 'button' && node.children.includes('Undo')), false);
  assert.equal(nodes(hidden).some(node => node.tag === 'figure'), false);
});
