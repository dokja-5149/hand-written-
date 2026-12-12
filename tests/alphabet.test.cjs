const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function setup(samples = {}) {
  const grid = {children: [], append(button) { this.children.push(button); }};
  const runtime = vm.createContext({
    state: {samples},
    document: {createElement: () => ({classList: {toggle() {}}, setAttribute() {}})},
    sampleCharacter: () => 'A',
    $: id => id === 'alphabetGrid' ? grid : {addEventListener() {}}
  });
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'alphabet.js'), 'utf8'), runtime);
  return runtime;
}

test('the worksheet labels all 52 separate cells inside A4 boundaries', () => {
  const app = setup();
  const cells = app.alphabetCells();
  assert.equal(cells.map(cell => cell.ch).join(''), 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz');
  assert.equal(new Set(cells.map(cell => [cell.x,cell.y].join(','))).size, 52);
  for (const {x,y,w,h} of cells) {
    assert.ok(x >= 0 && y >= 0 && x+w <= 794 && y+h <= 1123);
  }
});

test('missing cells do not shift the letter assigned to later samples', () => {
  const app = setup();
  const result = app.scanAlphabet({width:1588,height:2246}, (letter, box) => {
    if (!['A','z'].includes(letter)) throw Error('No dark ink found.');
    return box;
  });
  assert.equal(result.length, 2);
  assert.equal(result[1][0], 'z');
  assert.deepEqual(Array.from(result[0][1]), [102,206,204,162]);
  assert.throws(() => app.scanAlphabet({width:794,height:1123}, () => {
    throw Error('Unreadable scan');
  }), /Unreadable scan/);
});

test('guided entry wraps to skipped letters and stops at a complete alphabet', () => {
  const samples = {};
  const app = setup(samples);
  assert.equal(app.nextMissingLetter('Z'), 'a');
  assert.equal(app.nextMissingLetter('z'), 'A');
  for (const {ch} of app.alphabetCells()) samples[ch] = [[500, 'M0 0L50 50']];
  assert.equal(app.nextMissingLetter('A'), undefined);
  delete samples.T;
  assert.equal(app.nextMissingLetter('X'), 'T');
});
