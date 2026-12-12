const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = readFileSync(path.join(__dirname, '..', 'export-pdf.js'), 'utf8');
function exporter(jpegPage = async page => new Blob([page])) {
  const runtime = vm.createContext({ Blob, TextEncoder, jpegPage, $: () => ({}) });
  vm.runInContext(source, runtime);
  return runtime.assignmentPDF;
}
async function pdfText(pages) {
  const doc = await exporter()(pages, () => {});
  return Buffer.from(await doc.arrayBuffer()).toString('latin1');
}

test('every exported sheet has A4 portrait dimensions', async () => {
  const pdf = await pdfText(['first', 'second']);
  const boxes = [...pdf.matchAll(/\/MediaBox \[([^\]]+)\]/g)].map(match => match[1].split(' ').map(Number));
  assert.deepEqual(boxes, [[0,0,595.28,841.89], [0,0,595.28,841.89]]);
});

test('the PDF page tree preserves assignment order', async () => {
  const labels = ['first', 'second', 'third'];
  const pdf = await pdfText(labels);
  const kids = pdf.match(/\/Count 3 \/Kids \[([^\]]+)\]/)[1];
  function object(id) {
    return pdf.match(new RegExp('^' + id + ' 0 obj\\n([\\s\\S]*?)\\nendobj', 'm'))[1];
  }
  const contents = [...kids.matchAll(/(\d+) 0 R/g)].map(([, id]) => {
    const photo = object(id).match(/\/Photo (\d+) 0 R/)[1];
    return object(photo).match(/\nstream\n(.*?)\nendstream/s)[1];
  });
  assert.deepEqual(contents, labels);
});

test('xref entries point to exact byte offsets after binary images', async () => {
  const pdf = await pdfText([Uint8Array.of(0, 10, 128, 255), 'next']);
  const offset = Number(pdf.match(/startxref\n(\d+)/)[1]);
  const lines = pdf.slice(offset).split('\n');
  assert.equal(lines[0], 'xref');
  const count = Number(lines[1].split(' ')[1]);
  for (let id = 1; id < count; id++) {
    const start = Number(lines[id + 2].slice(0, 10));
    assert.ok(pdf.startsWith(id + ' 0 obj\n', start));
  }
});

test('PDF image stream lengths preserve arbitrary binary bytes', async () => {
  const image = Buffer.from([255,216,0,10,101,110,100,115,116,114,101,97,109,255,217]);
  const pdf = await pdfText([image]);
  const header = /\/DCTDecode \/Length (\d+) >>\nstream\n/.exec(pdf);
  assert.equal(Number(header[1]), image.length);
  const start = header.index + header[0].length;
  assert.deepEqual(Buffer.from(pdf.slice(start, start + image.length), 'latin1'), image);
});

test('a failed page conversion stops the assignment export', async () => {
  const attempted = [];
  const build = exporter(async page => {
    attempted.push(page);
    if (page === 'broken') throw Error('Image decode failed');
    return new Blob([page]);
  });
  await assert.rejects(build(['first', 'broken', 'last'], () => {}), /Image decode failed/);
  assert.deepEqual(attempted, ['first', 'broken']);
});
