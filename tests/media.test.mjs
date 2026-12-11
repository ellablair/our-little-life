import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

let component;
const components = new Map();
const events = new Map();
const origin = 'https://ellablair.github.io';
const window = {
  location: { origin },
  h: (tag, props, ...children) => ({ tag, props, children }),
  CMS: { registerEditorComponent(value) { component = value; components.set(value.id, value); },
    registerEventListener({ name, handler }) { events.set(name, handler); } },
};
vm.runInNewContext(readFileSync(new URL('../admin/media.js', import.meta.url), 'utf8'), { window });

test('inline photo crops round-trip with escaped metadata and preserve the original source', () => {
  const cropWindow = { h: window.h };
  vm.runInNewContext(readFileSync(new URL('../admin/crop.js', import.meta.url), 'utf8'), { window: cropWindow });
  window.OursCrop = cropWindow.OursCrop;
  const image = components.get('image');
  const data = { image: '/assets/photos/我们的照片.jpg', alt: 'Our [shared] photo', title: 'A "little" moment', caption: '我们的回忆 & together',
    crop: window.OursCrop.rectangle('/assets/photos/我们的照片.jpg', 1000, 800, '1', 2, 40, 60) };
  const block = image.toBlock(data), parsed = image.fromBlock(block.match(image.pattern));
  assert.ok(block.includes('<svg'));
  assert.equal(parsed.image, '/our-little-life' + data.image);
  assert.equal(parsed.crop.source, parsed.image);
  for (const key of ['alt', 'title', 'caption']) assert.equal(parsed[key], data[key]);
  assert.equal(parsed.crop.width, data.crop.width);
  assert.equal(image.toPreview(data, () => 'blob:photo').children[0].tag, 'svg');
  assert.ok(!image.toBlock({ ...data, crop: { ...data.crop, x: 99999 } }).includes('<svg'));
  assert.doesNotThrow(() => image.fromBlock(block.replace(/data-crop="[^"]*"/, 'data-crop="not JSON"').match(image.pattern)));
});

test('inline videos round-trip through Markdown with a safe caption and project path', () => {
  const data = { video: '/assets/photos/一起生活.MP4', caption: 'Our "hello" & <script>plain text</script>' };
  const block = component.toBlock(data);
  assert.match(block, /src="\/our-little-life\/assets\/photos\/一起生活.MP4"/);
  assert.ok(block.includes('&lt;script&gt;plain text&lt;/script&gt;'));
  assert.ok(!block.includes('<script>'));
  assert.match(block, /controls playsinline preload="metadata"/);
  assert.match(block, /aria-label=/);
  assert.doesNotMatch(block, /autoplay/);
  const parsed = component.fromBlock(block.match(component.pattern));
  assert.equal(parsed.video, '/our-little-life' + data.video);
  assert.equal(parsed.caption, data.caption);
  const combined = 'A paragraph before.\n\n' + block + '\n\nA paragraph after.';
  assert.ok(combined.split('\n\n')[1].match(component.pattern));
  assert.equal(component.pattern.flags.includes('m'), false);
  assert.equal(component.fromBlock(component.toBlock({ video: data.video }).match(component.pattern)).caption, '');
});

test('photo descriptions, tooltip quotes, captions and Chinese paths survive an edit round-trip', () => {
  const image = components.get('image');
  const data = { image: '/our-little-life/assets/photos/一起生活.jpg', alt: 'Our [little] tree & <green> leaves',
    title: 'She said "hello"', caption: 'Made together <script>plain text</script>' };
  const block = image.toBlock(data);
  assert.ok(!block.includes('<script>'));
  assert.deepEqual(JSON.parse(JSON.stringify(image.fromBlock(block.match(image.pattern)))), data);
  assert.equal(image.fields.find(field => field.name === 'image').choose_url, false);
  assert.equal(image.fields.find(field => field.name === 'caption').widget, 'string');
});

test('existing Markdown photos remain editable, including escaped brackets, parentheses and quotes', () => {
  const image = components.get('image');
  const old = '![Our \\[little\\] tree](/our-little-life/assets/photos/our(tree).jpg "A \\"shared\\" day")';
  const parsed = image.fromBlock(old.match(image.pattern));
  assert.equal(parsed.alt, 'Our [little] tree');
  assert.equal(parsed.title, 'A "shared" day');
  assert.equal(parsed.image, '/our-little-life/assets/photos/our(tree).jpg');
  const reopened = image.fromBlock(image.toBlock(parsed).match(image.pattern));
  assert.equal(reopened.alt, parsed.alt);
  assert.equal(reopened.title, parsed.title);
});

test('photo previews resolve draft images and render captions as text', () => {
  const image = components.get('image');
  const preview = image.toPreview({ image: '/assets/photos/中文.jpg', alt: 'Our photo', caption: '<b>A caption</b>' },
    path => { assert.equal(path, '/our-little-life/assets/photos/中文.jpg'); return { toString: () => 'blob:photo' }; });
  assert.equal(preview.children[0].props.src, 'blob:photo');
  assert.equal(preview.children[0].props.alt, 'Our photo');
  assert.equal(preview.children[1].children[0], '<b>A caption</b>');
});

test('saving and publishing reject incomplete media without modifying the draft', () => {
  const entry = body => ({ getIn: () => body });
  for (const event of ['preSave', 'prePublish']) {
    const validate = events.get(event);
    assert.throws(() => validate({ entry: entry(component.toBlock({})) }), /Video: choose/);
    assert.throws(() => validate({ entry: entry(components.get('image').toBlock({})) }), /Image: choose/);
    const body = component.toBlock({ video: '/assets/photos/clip.mp4' }) + '\n\n![Original](/our-little-life/assets/photos/中文.jpg)';
    assert.doesNotThrow(() => validate({ entry: entry(body) }));
    assert.doesNotThrow(() => validate({ entry: entry('```html\n' + component.toBlock({}) + '\n```') }));
    assert.doesNotThrow(() => validate({ entry: entry(undefined) }));
  }
});

test('only uploaded MP4/WebM paths become playable videos', () => {
  for (const video of ['', 'javascript:alert(1)', 'https://example.com/clip.mp4', '/other/clip.mp4', '/assets/photos/photo.jpg', '/assets/photos/.mp4', '/assets/photos/../clip.mp4', '/assets/photos/%2fclip.mp4']) {
    const preview = component.toPreview({ video }, () => assert.fail('Invalid media must not be resolved.'));
    assert.equal(preview.tag, 'p');
    assert.ok(component.toBlock({ video }).includes('src=""'));
  }
  const field = component.fields.find(field => field.name === 'video');
  assert.equal(field.widget, 'file');
  assert.equal(field.required, true);
  assert.equal(field.choose_url, false);
  assert.equal(field.media_library.config.max_file_size, 25 * 1024 * 1024);
  const allowed = new RegExp(field.pattern[0]);
  assert.ok(allowed.test('clip.MP4'));
  assert.ok(allowed.test('clip.webm'));
  assert.ok(!allowed.test('photo.jpg'));
});

test('removed photos and videos are omitted from saved Markdown without deleting their source files', () => {
  for (const id of ['image', 'video']) {
    const definition = components.get(id);
    const data = { [id]: '/assets/photos/file.' + (id === 'image' ? 'jpg' : 'mp4'), caption: 'Keep this caption', removed: true };
    assert.equal(definition.toBlock(data), '');
    assert.equal(data.caption, 'Keep this caption');
    assert.ok(data[id]);
    assert.doesNotThrow(() => events.get('preSave')({ entry: { getIn: () => definition.toBlock(data) } }));
    assert.ok(definition.toBlock({ ...data, removed: false }).includes(data.caption));
  }
});

test('uploaded video previews use the draft asset resolver and include native playback controls', () => {
  const file = { get: name => name === 'widget' ? 'file' : undefined };
  const source = `blob:${origin}/uploaded-video`;
  const preview = component.toPreview({ video: '/assets/photos/clip.mp4', caption: 'A shared moment' }, (path, field) => {
    assert.equal(path, '/our-little-life/assets/photos/clip.mp4');
    assert.equal(field, file);
    return { toString: () => source };
  }, [file]);
  assert.equal(preview.tag, 'figure');
  const video = preview.children[0];
  assert.equal(video.tag, 'video');
  assert.equal(video.props.src, source);
  assert.equal(video.props.controls, true);
  assert.equal(video.props.playsInline, true);
  assert.equal(video.props.preload, 'metadata');
  assert.equal(video.props['data-ours-video-src'], source);
  assert.equal(preview.children[1].children[0], 'A shared moment');
});

test('sanitized previews restore only same-origin blob video URLs without state updates', () => {
  const writes = [];
  const node = (source, current) => ({
    getAttribute: name => name === 'src' ? current : source,
    setAttribute(name, value) { writes.push([name, value]); },
  });
  const source = `blob:${origin}/preview`;
  const nodes = [node(source, null), node(source, source), node('blob:https://evil.example/preview', null),
    node('blob:https://ellablair.github.io.evil.example/preview', null), node('javascript:alert(1)', null)];
  window.OursMedia.restoreVideoPreviews({ querySelectorAll: () => nodes });
  assert.deepEqual(writes, [['src', source]]);
  window.OursMedia.restoreVideoPreviews(null);
});


test('standalone and inline bunny emojis never become large photo blocks or fail upload validation', () => {
  const image = components.get('image');
  const sticker = '![开心](https://ellablair.github.io/our-little-life/assets/bunny-emojis/happy.svg)';
  assert.equal(image.pattern.test(sticker), false);
  assert.equal(image.pattern.test(sticker.replace('https://ellablair.github.io', '')), false);
  assert.equal(image.pattern.test('![Original](/our-little-life/assets/photos/中文.jpg)'), true);
  const newSticker = '![抱抱](https://ellablair.github.io/our-little-life/assets/bunny-emojis/hug.svg)';
  assert.equal(image.pattern.test(newSticker), false);
  for (const body of [sticker, newSticker, '今天好开心' + sticker + '明天见。', '想你' + newSticker]) {
    for (const name of ['preSave', 'prePublish']) {
      assert.doesNotThrow(() => events.get(name)({ entry: { getIn: () => body } }));
    }
  }
});
