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
      assert.ok(++this.updates < 30, 'the crop control must not enter a render loop');
      this.state = { ...this.state, ...patch };
      this.componentDidUpdate(this.props);
      callback?.();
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
  control.state = control.getInitialState();
  control.props.onChange = value => {
    changes.push(value);
    control.update(control.source(), value);
  };
  return { control, changes };
}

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
