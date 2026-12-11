import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const bundle = Array.from({length:11}, (_, i) => {
  const part = readFileSync(new URL('../_includes/decap-delete-fix/part-' + String(i).padStart(2,'0') + '.txt', import.meta.url), 'utf8');
  assert.ok(part.startsWith('{% raw %}') && part.endsWith('{% endraw %}'));
  return part.slice(9, -12);
}).join('');
const plate = bundle.match(/m=!!f&&f\.length===1&&0===f\[0\].*?,y=(!!f&&f\.length===1&&f\[0\]>=0.*?);return mc\(kCe/);
const slate = bundle.match(/const a=!!i&&i\.length===1&&0===i\[0\].*?,s=(i\?r\.children\[i\[0\]\+1\]:void 0),l=(!!i&&i\.length===1&&i\[0\]>=0.*?);return mc\("div"/);
assert.ok(plate && slate, 'Both shipped render paths must contain the guard');
const photo = { type: 'shortcode' }, paragraph = { type: 'paragraph' };
function run(kind, children, path) {
  const calls = [];
  const isVoid = node => { calls.push(node); return node.type === 'shortcode'; };
  const editor = { children, isVoid };
  const result = kind === 'plate'
    ? vm.runInNewContext(plate[1], { f: path, n: editor, t: editor })
    : vm.runInNewContext('const s=' + slate[1] + ';' + slate[2], { i: path, r: editor });
  return { result, calls };
}
for (const kind of ['plate', 'slate']) {
  test(kind + ': deleting the last block or a selected range cannot call isVoid on an absent node', () => {
    for (const [children,path] of [[[],[0]],[[paragraph],[2]],[[paragraph],undefined],[[photo],[-1]],[[paragraph],[]],[[paragraph],[0,0]],[[photo,undefined,paragraph],[0]]]) {
      const actual = run(kind, children, path);
      assert.equal(actual.result, false);
      assert.equal(actual.calls.length, 0);
    }
  });
  test(kind + ': valid adjacent media and last-block insertion points still work', () => {
    assert.equal(run(kind, [photo], [0]).result, true);
    assert.equal(run(kind, [photo,photo], [0]).result, true);
    assert.equal(run(kind, [photo,paragraph], [0]).result, false);
    assert.deepEqual(run(kind, [photo,paragraph], [0]).calls, [paragraph]);
  });
}
