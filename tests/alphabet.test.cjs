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

test('guided entry wraps to skipped letters and stops at a complete alphabet', () => {
  const samples = {};
  const app = setup(samples);
  assert.equal(app.nextMissingLetter('Z'), 'a');
  assert.equal(app.nextMissingLetter('z'), 'A');
  for (const ch of 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz') samples[ch] = [[500, 'M0 0L50 50']];
  assert.equal(app.nextMissingLetter('A'), undefined);
  delete samples.T;
  assert.equal(app.nextMissingLetter('X'), 'T');
});
