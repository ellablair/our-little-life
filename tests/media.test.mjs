import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

let component;
const origin = 'https://ellablair.github.io';
const window = {
  location: { origin },
  h: (tag, props, ...children) => ({ tag, props, children }),
  CMS: { registerEditorComponent(value) { component = value; } },
};
vm.runInNewContext(readFileSync(new URL('../admin/media.js', import.meta.url), 'utf8'), { window });

test('inline videos round-trip through Markdown with a safe caption and project path', () => {
  const data = { video: '/assets/photos/一起生活.MP4', caption: 'Our "hello" & <script>plain text</script>' };
  const block = component.toBlock(data);
  assert.match(block, /src="\/our-little-life\/assets\/photos\/一起生活.MP4"/);
  assert.ok(block.includes('&lt;script&gt;plain text&lt;/script&gt;'));
  assert.ok(!block.includes('<script>'));
  assert.match(block, /controls playsinline preload="metadata"/);
  assert.doesNotMatch(block, /autoplay/);
  const parsed = component.fromBlock(block.match(component.pattern));
  assert.equal(parsed.video, '/our-little-life' + data.video);
  assert.equal(parsed.caption, data.caption);
  const combined = 'A paragraph before.\n\n' + block + '\n\nA paragraph after.';
  assert.ok(combined.match(component.pattern));
  assert.equal(component.fromBlock(component.toBlock({ video: data.video }).match(component.pattern)).caption, '');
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
