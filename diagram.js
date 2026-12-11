$('diagramFile').onchange=async e=>{
  const file=e.target.files[0];if(!file)return;
  const url=URL.createObjectURL(file),status=$('diagramStatus');
  try{
    const img=new Image();img.src=url;await img.decode();
    const d=traceInk(img,[0,0,img.naturalWidth,img.naturalHeight],640);
    const id=String(Date.now());state.diagrams[id]=d;
    const source=$('source'),start=source.selectionStart,end=source.selectionEnd;
    const before=start && source.value[start-1]!=='\n'?'\n':'';
    const after=source.value[end]==='\n'?'':'\n';
    source.setRangeText(before+'[diagram:'+id+']'+after,start,end,'end');
    source.dispatchEvent(new Event('input'));status.textContent='Drawing inserted.';
  }catch(error){status.textContent=error.message||'Could not read this image.';}
  finally{URL.revokeObjectURL(url);e.target.value='';}
};
