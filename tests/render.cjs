const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const read=file=>fs.readFileSync(file,'utf8');
const ctx=vm.createContext({Blob,TextEncoder,$:()=>({})});
const run=code=>vm.runInContext(code,ctx);
for(const [,file] of read('index.html').matchAll(/src="([^"]+\.js)"/g)){
  if(file==='studio.js')break;
  run(read(file));
}
run(read('studio.js').slice(read('studio.js').indexOf('const example'),read('studio.js').indexOf('const initial=')));
run('const initial='+read('studio.js').split('const initial=')[1].split(';')[0]);
run('const graph={width:80,height:20,loops:[[[0,3],[80,3],[80,6],[0,6]]]}');
assert.equal(run('penStrokes(graph).length'),1);
assert.ok(run('penStrokes(graph)[0].length')>70);
const render=opts=>run('renderSheets({...initial,...'+JSON.stringify(opts)+'})');
const opts={text:'<u>'+('word '.repeat(45)).trim()+'</u>\nA | <u>[[teh=>the]]</u>\n[page break]\n[diagram:1]',diagrams:{1:run('graph')}};
const pages=render(opts);
assert.equal(pages.length,2);
assert.ok(pages[0].match(/class="underline"/g).length>=4);
assert.match(pages[1],/graph-ink/);
assert.doesNotMatch(render({...opts,wobble:0})[1],/graph-ink/);
assert.equal(pages.join(),render(opts).join());
for(const paper of ['plain','bordered','cotton','grid','dots','ruled']){
  assert.doesNotMatch(render({paper}).join().replace(/href="[^"]*"/g,""),/NaN|undefined|Infinity/);
}
run(read('export-pdf.js'));
ctx.jpegPage=async()=>new Blob([new Uint8Array([255,216,255,217])]);
run('assignmentPDF([1,2],()=>{})').then(async blob=>{
  const pdf=Buffer.from(await blob.arrayBuffer()).toString('latin1');
  assert.match(pdf,/\/Count 2/);
  const offset=Number(pdf.match(/startxref\n(\d+)/)[1]);
  assert.equal(pdf.slice(offset,offset+4),'xref');
  pdf.slice(offset).split('\n').slice(3,11).forEach((line,i)=>{
    assert.ok(pdf.startsWith((i+1)+' 0 obj',Number(line.slice(0,10))));
  });
  console.log('Page layout, graph, underline and PDF structure checks passed');
});
