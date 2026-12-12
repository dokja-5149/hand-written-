const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.resolve(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const runtime = vm.createContext({});
for (const [, file] of html.matchAll(/<script src="([^"]+)"/g)) {
  if (file === 'studio.js') break;
  vm.runInContext(fs.readFileSync(path.join(root, file), 'utf8'), runtime);
}
const options = {
  text: 'My assignment', hand: 'everyday', size: 22, ink: '#28365b',
  variation: 50, grain: 100, paper: 'plain', seed: 42, camera: 'flat'
};
function pages(changes) {
  return runtime.renderSheets({ ...options, ...changes });
}

test('overflow and explicit section breaks retain page order', () => {
  const first = pages({ text: 'Part one' });
  const split = pages({ text: 'Part one\n[page break]\nPart two' });
  assert.equal(split.length, 2);
  assert.equal(split[0], first[0]);
  assert.ok(pages({ text: 'Continuation\n'.repeat(75) }).length > 2);
});

test('corrections in prose and tables leave the expected strike', () => {
  for (const text of ['[[teh=>the]]', '# [[teh=>the]]', 'Word | Result\n[[teh=>the]] | OK']) {
    const [marked] = pages({ text });
    const [plain] = pages({ text: text.replace('[[teh=>the]]', 'teh the') });
    const count = svg => (svg.match(/<path /g) || []).length;
    assert.equal(count(marked), count(plain) + 1);
  }
});

test('paper and camera effects reproduce exactly and respect ink-only export', () => {
  const effects = { grain: 250, dirt: 70, blur: 65 };
  assert.equal(pages(effects)[0], pages(effects)[0]);
  assert.match(pages(effects)[0], /filter:blur/);
  assert.doesNotMatch(pages({ ...effects, inkOnly: true })[0], /filter:blur|<image/);
});

test('an imported diagram wraps onto a fresh page and responds to line variation', () => {
  const diagram = { width: 200, height: 150, loops: [[[1,1],[199,1],[199,4],[1,4]]] };
  const settings = { diagrams: { 1: diagram }, text: 'Line\n'.repeat(22)+'[diagram:1]' };
  const straight = pages({ ...settings, wobble: 0 }), rough = pages({ ...settings, wobble: 90 });
  assert.equal(straight.length, 2);
  assert.equal(straight[0], rough[0]);
  assert.notEqual(straight[1], rough[1]);
});

test('both additional reference hands and a cropped letter render distinct ink', () => {
  const text = 'a';
  assert.notEqual(pages({ text, hand: 'fieldNotes' })[0], pages({ text, hand: 'titleBlock' })[0]);
  const [page] = pages({ text, hand: 'personal', samples: { a: [[550,'M0,0L400,400L500,0Z','outline']] } });
  assert.match(page, /M0,0L400,400L500,0Z/);
});

test('automatic mistakes preserve the original word and skip protected syntax', () => {
  const source = '# Heading\n[page break]\n[diagram:19]\n[[wrnog=>wrong]] NASA 2026 https://example.com\nExample!';
  const output = runtime.automaticCorrections(source, 4, 42);
  assert.equal(output.split('\n').slice(0,-1).join('\n'), source.slice(0,source.lastIndexOf('\n')));
  assert.match(output, /\[\[(?!Example=>)[a-zA-Z]+=>Example\]\]!$/);
  assert.equal(runtime.automaticCorrections(source, 0, 42), source);
});

test('mistakes are stable across exports and respond to frequency and shuffle', () => {
  const text = 'example '.repeat(100);
  const corrected = runtime.automaticCorrections(text, 4, 42);
  assert.equal(corrected.match(/=>/g).length, 4);
  assert.equal(runtime.automaticCorrections(text, 20, 42).match(/=>/g).length, 20);
  assert.notEqual(corrected, runtime.automaticCorrections(text, 4, 43));
  assert.deepEqual(pages({text, mistakes:4}), pages({text:corrected}));
});

test('the built-in notebook alphabet supplies all 52 letters and keeps digit fallback', () => {
  const text = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
  const {arpit, notebook} = vm.runInContext('hands', runtime);
  for (const ch of text) {
    assert.ok(arpit[ch][0] > 0);
    assert.match(arpit[ch][1], /^M[ML0-9 ,-]+$/);
    assert.notEqual(arpit[ch][1], notebook[ch][1]);
  }
  assert.deepEqual(arpit['5'], notebook['5']);
  const svg = pages({text, hand:'arpit', inkOnly:true, variation:100}).join('');
  assert.equal(svg.match(/<path /g).length, 52);
  assert.doesNotMatch(svg, /<text|NaN|undefined/);
});

test('notebook variants produce distinct, repeatable handwriting across the alphabet', () => {
  const text = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ\nabcdefghijklmnopqrstuvwxyz';
  const styles = ['arpit', 'arpitCompact', 'arpitItalic', 'arpitJoined'];
  const results = styles.map(hand => {
    const settings = {hand, text, inkOnly:true, variation:100};
    const svg = pages(settings).join('');
    assert.doesNotMatch(svg, /NaN|undefined|<text/);
    assert.equal(svg, pages(settings).join(''));
    return svg;
  });
  assert.equal(new Set(results).size, styles.length);
});

test('connected lowercase runs lift at punctuation and word boundaries', () => {
  const settings = {hand:'arpitJoined', inkOnly:true, variation:0};
  const [joined] = pages({...settings, text:'hello world'});
  assert.equal(joined.match(/<path /g).length, 2);
  assert.match(joined, /C[0-9]/);
  const [split] = pages({...settings, text:'hello,world'});
  assert.equal(split.match(/<path /g).length, 3);
});
