// Each A4 page embeds the same rendered image used for JPG export.
async function assignmentPDF(pages, progress){
  const parts=[], offsets=[0], encoder=new TextEncoder();
  let length=0;
  function append(value){
    const bytes=typeof value==='string'?encoder.encode(value):value;
    parts.push(bytes);length+=bytes.byteLength;
  }
  function object(number,body){
    offsets[number]=length;append(number+' 0 obj\n');append(body);append('\nendobj\n');
  }
  append('%PDF-1.4\n');
  object(1,'<< /Type /Catalog /Pages 2 0 R >>');
  object(2,'<< /Type /Pages /Count '+pages.length+' /Kids ['+pages.map((_,i)=>(3+i*3)+' 0 R').join(' ')+'] >>');
  for(let i=0;i<pages.length;i++){
    progress(i+1,pages.length);
    const id=3+i*3, jpg=new Uint8Array(await (await jpegPage(pages[i])).arrayBuffer());
    object(id,'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources << /XObject << /Photo '+(id+2)+' 0 R >> >> /Contents '+(id+1)+' 0 R >>');
    const draw='q 595.28 0 0 841.89 0 0 cm /Photo Do Q';
    object(id+1,'<< /Length '+draw.length+' >>\nstream\n'+draw+'\nendstream');
    offsets[id+2]=length;
    append((id+2)+' 0 obj\n<< /Type /XObject /Subtype /Image /Width 1588 /Height 2246 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+jpg.length+' >>\nstream\n');
    append(jpg);append('\nendstream\nendobj\n');
  }
  const xref=length;
  append('xref\n0 '+offsets.length+'\n0000000000 65535 f \n');
  for(const pos of offsets.slice(1))append(String(pos).padStart(10,'0')+' 00000 n \n');
  append('trailer\n<< /Size '+offsets.length+' /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF\n');
  return new Blob(parts,{type:'application/pdf'});
}
$('pdf').onclick=async()=>{
  const button=$('pdf');button.disabled=true;
  try{
    refresh();
    const blob=await assignmentPDF(sheets,(n,total)=>button.textContent='Saving '+n+' / '+total);
    await download(blob,'penroom-assignment.pdf');
  }catch{$('saved').textContent=isAndroidApp()?'Could not save PDF. Check storage and try again.':'PDF export failed. Use Print / Save PDF to save all pages.';}
  finally{button.disabled=false;button.textContent='Save assignment PDF';}
};
