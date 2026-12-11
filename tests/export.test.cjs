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
