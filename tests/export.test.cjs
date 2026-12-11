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
