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

test('a letter counter has the opposite winding to its outline', () => {
  const { loops } = trace(['###', '#.#', '###']);
  function signedArea(points) {
    return points.reduce((sum, [x,y], i) => {
      const [u,v] = points[(i+1) % points.length];
      return sum + x*v - u*y;
    }, 0) / 2;
  }
  assert.deepEqual(Array.from(loops, signedArea).sort((a,b) => a-b), [-1, 9]);
});

test('disconnected graph marks stay in separate contours', () => {
  const { loops } = trace(['#...#', '#...#']);
  assert.equal(loops.length, 2);
  const leftEdges = Array.from(loops, points => Math.min(...points.map(([x]) => x)));
  assert.deepEqual(leftEdges.sort((a,b) => a-b), [0, 4]);
});

test('ink touching the crop edges retains the full outline', () => {
  const { loops, width, height } = trace(['####', '####']);
  assert.equal(loops.length, 1);
  const corners = Array.from(loops[0], point => point.join(',')).sort();
  assert.deepEqual(corners, ['0,0', '0,'+height, width+',0', width+','+height].sort());
});
