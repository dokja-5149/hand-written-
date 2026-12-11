const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = readFileSync(path.join(__dirname, '..', 'trace.js'), 'utf8');
// Supply already-rasterized pixels at the Canvas boundary.
function trace(rows) {
  const data = Uint8ClampedArray.from(rows.join('').split('').flatMap(pixel =>
    pixel === '#' ? [0,0,0,255] : [255,255,255,255]));
  const context = { fillRect() {}, drawImage() {}, getImageData: () => ({ data }) };
  const document = { createElement: () => ({ getContext: () => context }) };
  const runtime = vm.createContext({ document });
  vm.runInContext(source, runtime);
  return runtime.traceInk({}, [0, 0, rows[0].length, rows.length], 640);
}

test('a blank sample gives a recoverable crop error', () => {
  assert.throws(() => trace(['...', '...']), /No dark ink found/);
});
