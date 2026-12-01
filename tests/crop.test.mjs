import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

let Control;
const window = {
  h: (type, props, ...children) => ({ type, props, children }),
  createClass: specification => specification,
  CMS: { registerWidget: widget => { Control = widget.controlComponent; } },
};
vm.runInNewContext(readFileSync(new URL('../admin/crop.js', import.meta.url), 'utf8'), { window });
const { rectangle, valid } = window.OursCrop;

function editor(photo, crop = null) {
  const entry = photo => ({ getIn: () => photo });
  const changes = [];
  const control = Object.assign(Object.create(Control), {
    props: { entry: entry(photo), value: crop, getAsset: path => path },
    updates: 0,
    setState(patch, callback) {
      this.updates++;
      this.depth = (this.depth || 0) + 1;
      try {
        assert.ok(this.depth < 30, 'the crop control must not enter a render loop');
        this.state = { ...this.state, ...patch };
        this.componentDidUpdate(this.props);
        callback?.();
      } finally { this.depth--; }
    },
    update(photo, value = this.props.value) {
      const previous = this.props;
      this.props = { ...this.props, entry: entry(photo), value };
      this.componentDidUpdate(previous);
    },
    load(width, height) {
      this.render().children[0].props.onLoad({ currentTarget: { naturalWidth: width, naturalHeight: height } });
    },
  });
  for (const [name, method] of Object.entries(Control)) control[name] = method.bind(control);
  control.state = control.getInitialState();
  control.props.onChange = value => {
    changes.push(value);
    control.update(control.source(), value);
  };
  return { control, changes };
}

function cropEditor() {
  const result = editor('photo.jpg');
  const { control } = result;
  control.load(2400, 1600);
  const listeners = new Map();
  const surface = {
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 600, height: 400 }),
    setPointerCapture() {},
    addEventListener(name, handler, options) {
      assert.equal(options.passive, false);
      listeners.set(name, handler);
    },
    removeEventListener(name, handler) {
      assert.equal(listeners.get(name), handler);
      listeners.delete(name);
    },
  };
  control.open();
  control.bindSurface(surface);
  return {
    ...result, surface, listeners,
    pointer(pointerId, x, y) { return { pointerId, clientX: x, clientY: y, button: 0, currentTarget: surface }; },
    wheel(deltaY, extra = {}) {
      let prevented = false;
      listeners.get('wheel')({ deltaY, deltaMode: 0, clientX: 300, clientY: 200,
        preventDefault() { prevented = true; }, ...extra });
      assert.equal(prevented, true, 'zoom must not scroll or zoom the page');
    },
  };
}

const closeTo = (actual, expected) => assert.ok(Math.abs(actual - expected) <= 1, `${actual} should be within one pixel of ${expected}`);

test('two-finger pinch zooms at the fingertips and continues smoothly as a one-finger drag', () => {
  const { control, pointer } = cropEditor();
  control.startDrag(pointer(1, 100, 100));
  control.startDrag(pointer(2, 300, 100));
  control.moveDrag(pointer(1, 50, 150));
  control.moveDrag(pointer(2, 450, 150));
  const crop = control.current();
  assert.equal(control.state.zoom, 2);
  assert.equal(valid(crop, 'photo.jpg'), true);
  closeTo(crop.x + crop.width * 250 / 600, 800);
  closeTo(crop.y + crop.height * 150 / 400, 400);
  control.endDrag(pointer(2, 450, 150));
  control.moveDrag(pointer(1, 50, 150));
  closeTo(control.current().x, crop.x);
  closeTo(control.current().y, crop.y);
  control.moveDrag(pointer(1, 75, 175));
  assert.ok(control.current().x < crop.x);
  assert.ok(control.current().y < crop.y);
  control.endDrag(pointer(1, 75, 175));
  const updates = control.updates;
  control.moveDrag(pointer(1, 400, 400));
  assert.equal(control.updates, updates);
});

test('vertical pinch, zoom limits, and cancelled touches keep crops within the photograph', () => {
  const { control, pointer } = cropEditor();
  control.startDrag(pointer(1, 300, 150));
  control.startDrag(pointer(2, 300, 250));
  control.moveDrag(pointer(2, 300, 350));
  assert.equal(control.state.zoom, 2);
  control.moveDrag(pointer(2, 300, 2000));
  assert.equal(control.state.zoom, 4);
  control.moveDrag(pointer(2, 300, 160));
  assert.equal(control.state.zoom, 1);
  assert.equal(valid(control.current(), 'photo.jpg'), true);
  const preview = control.render().children.find(child => child?.type === 'dialog').children.find(child => child?.type === 'svg');
  preview.props.onPointerCancel(pointer(1, 300, 150));
  preview.props.onLostPointerCapture(pointer(2, 300, 160));
  assert.equal(control.pointers.size, 0);
  assert.equal(control.drag, null);
});

test('trackpad pinch and wheel zoom both directions without changing the image under the cursor', () => {
  const { control, wheel } = cropEditor();
  wheel(-50, { ctrlKey: true, clientX: 150, clientY: 100 });
  const crop = control.current();
  assert.ok(control.state.zoom > 1);
  closeTo(crop.x + crop.width * 150 / 600, 600);
  closeTo(crop.y + crop.height * 100 / 400, 400);
  wheel(50, { ctrlKey: true, clientX: 150, clientY: 100 });
  assert.equal(control.state.zoom, 1);
  wheel(-50000);
  assert.equal(control.state.zoom, 4);
  wheel(50000);
  assert.equal(control.state.zoom, 1);
  wheel(-1, { deltaMode: 1 });
  assert.ok(control.state.zoom > 1);
  wheel(-1, { deltaMode: 2 });
  assert.ok(control.state.zoom > 2);
  assert.equal(valid(control.current(), 'photo.jpg'), true);
});

test('zoom and drag use the visible square frame rather than its surrounding empty space', () => {
  const { control, pointer } = cropEditor();
  control.setState({ shape: '1' });
  control.zoomTo(2, { x: 200, y: 100 });
  let crop = control.current();
  // A square fills 400px of the 600px-wide preview, with 100px on each side.
  closeTo(crop.x + crop.width / 4, 800);
  closeTo(crop.y + crop.height / 4, 400);
  const beforeX = crop.x;
  control.startDrag(pointer(1, 200, 100));
  control.moveDrag(pointer(1, 250, 100));
  crop = control.current();
  closeTo(beforeX - crop.x, crop.width * 50 / 400);
  assert.equal(valid(crop, 'photo.jpg'), true);
  control.endDrag(pointer(1, 250, 100));
  control.startDrag(pointer(1, 300, 200));
  control.startDrag(pointer(2, 300, 200));
  control.moveDrag(pointer(2, 300, 200));
  assert.equal(valid(control.current(), 'photo.jpg'), true);
});

test('Safari gestures, zoom buttons, and keyboard share the same bounds; closing clears gestures', () => {
  const { control, listeners, pointer } = cropEditor();
  control.open();
  let prevented = 0;
  const event = { preventDefault() { prevented++; } };
  listeners.get('gesturestart')(event);
  listeners.get('gesturechange')({ ...event, scale: 2 });
  assert.equal(control.state.zoom, 2);
  listeners.get('gesturechange')({ ...event, scale: 0.5 });
  assert.equal(control.state.zoom, 1);
  listeners.get('gestureend')(event);
  assert.equal(prevented, 4);
  assert.equal(control.nativeGesture, null);
  const buttons = control.render().children.find(child => child?.type === 'dialog').children.find(child => child?.props?.className === 'crop-zoom-buttons');
  buttons.children[2].props.onClick();
  assert.equal(control.state.zoom, 1.2);
  buttons.children[0].props.onClick();
  assert.equal(control.state.zoom, 1);
  control.moveKey({ ...event, key: '+' });
  assert.equal(control.state.zoom, 1.2);
  control.moveKey({ ...event, key: '-' });
  assert.equal(control.state.zoom, 1);
  control.startDrag(pointer(1, 100, 100));
  control.close();
  assert.equal(control.pointers.size, 0);
  assert.equal(control.drag, null);
  control.componentWillUnmount();
  assert.equal(listeners.size, 0);
});

test('new posts and empty photo fields remain stable when the editor updates', () => {
  const { control, changes } = editor(undefined);
  for (const empty of [undefined, null, '', undefined]) control.update(empty);
  assert.equal(control.updates, 0);
  assert.deepEqual(changes, []);
  assert.equal(control.render().children[0], 'Choose a photograph above to crop it.');
});

test('selecting, replacing, and removing photos does not loop or retain an unrelated crop', () => {
  const { control, changes } = editor(undefined);
  control.update('/assets/photos/first.jpg');
  control.load(1080, 1920);
  control.open();
  control.setState({ zoom: 2 });
  control.save();
  assert.equal(valid(changes[0], '/assets/photos/first.jpg'), true);
  control.open();
  control.update('/assets/photos/replacement.jpg');
  assert.equal(control.state.editing, false);
  assert.equal(control.state.width, 0);
  assert.deepEqual(changes.slice(1), [null]);
  control.load(1200, 800);
  control.update(undefined);
  control.update(undefined);
  assert.equal(control.state.width, 0);
  assert.deepEqual(changes.slice(1), [null]);
});

test('editing other fields and loading dimensions preserve a saved crop', () => {
  const crop = rectangle('photo.jpg', 1200, 800, '1', 2, 25, 75);
  const { control, changes } = editor('photo.jpg', crop);
  control.update('photo.jpg');
  control.load(1200, 800);
  control.open();
  assert.equal(control.state.shape, '1');
  assert.equal(control.state.zoom, 2);
  control.close();
  control.update('photo.jpg');
  control.load(1200, 800);
  assert.deepEqual(changes, []);
  assert.equal(control.props.value, crop);
});

test('crop shapes, zoom, and positions stay within the original photograph', () => {
  for (const [width, height] of [[2400, 4267], [4000, 2000], [700, 700]]) {
    for (const shape of ['1', '1.5', '1.7777777777777777', '0.5625', 'original']) {
      for (const zoom of [1, 2.5, 4]) {
        for (const horizontal of [0, 50, 100]) {
          const crop = rectangle('photo.jpg', width, height, shape, zoom, horizontal, 100);
          assert.equal(valid(crop, 'photo.jpg'), true);
          const expected = shape === 'original' ? width / height : Number(shape);
          assert.ok(Math.abs(crop.width / crop.height - expected) < 0.015);
          assert.equal(crop.y + crop.height, height);
        }
      }
    }
  }
});

test('a crop for another photo, broken dimensions, or an out-of-bounds crop is rejected', () => {
  const crop = rectangle('original.jpg', 1200, 800, '1.5', 1, 50, 50);
  assert.equal(valid(crop, 'replacement.jpg'), false);
  assert.equal(valid({ ...crop, width: -1 }, 'original.jpg'), false);
  assert.equal(valid({ ...crop, x: 1200 }, 'original.jpg'), false);
  assert.equal(valid({ ...crop, width: NaN }, 'original.jpg'), false);
  assert.equal(rectangle('bad.jpg', 0, 800, '1', 1, 50, 50), null);
});

test('the original shape without zoom retains the whole image and does not modify its source', () => {
  const crop = rectangle('/assets/photos/original.jpg', 1080, 1920, 'original', 1, 0, 100);
  assert.equal(crop.source, '/assets/photos/original.jpg');
  assert.deepEqual([crop.x, crop.y, crop.width, crop.height], [0, 0, 1080, 1920]);
});
