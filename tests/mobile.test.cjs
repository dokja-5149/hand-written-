const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function editor(PenroomFiles) {
  const controls = {print:{}, pdf:{}, saved:{}};
  const runtime = vm.createContext({
    PenroomFiles, Blob, btoa, TextEncoder, $: key => controls[key],
    jpegPage: async bytes => new Blob([bytes])
  });
  for (const file of ['export-pdf.js', 'native/android/mobile.js']) {
    vm.runInContext(readFileSync(path.join(__dirname, '..', file), 'utf8'), runtime);
  }
  return {runtime, controls};
}

test('Android passes every PDF byte through the export bridge across chunk boundaries', async () => {
  const chunks = [];
  let filename;
  const {runtime} = editor({
    begin: () => true,
    append(data) { chunks.push(Buffer.from(data, 'base64')); return true; },
    finish(name) { filename = name; }
  });
  const pdf = await runtime.assignmentPDF([Buffer.alloc(35001, 255), Buffer.alloc(123, 128)], () => {});
  await runtime.download(pdf, 'assignment.pdf');
  assert.equal(filename, 'assignment.pdf');
  assert.ok(chunks.length >= 3);
  assert.deepEqual(Buffer.concat(chunks), Buffer.from(await pdf.arrayBuffer()));
});

test('Android keeps the active export when another save starts', async () => {
  const {runtime, controls} = editor({begin: () => false});
  await runtime.download(new Blob(['one']), 'page.svg');
  assert.match(controls.saved.textContent, /current export/);
});
