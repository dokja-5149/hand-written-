let readerPromise, sampleDoc, samplePage=1, generation=0, crop, origin;
const sampleCanvas=$('pdfPage');
async function moduleURL(encoded){
  const bytes=Uint8Array.from(atob(encoded),ch=>ch.charCodeAt(0));
  const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
  return URL.createObjectURL(new Blob([await new Response(stream).arrayBuffer()],{type:'text/javascript'}));
}
async function getReader(){
  if(!readerPromise)readerPromise=(async()=>{
    const url=await moduleURL(pdfModules.reader);
    try{
      const lib=await import(url);
      lib.GlobalWorkerOptions.workerSrc=await moduleURL(pdfModules.worker);
      return lib;
    }finally{URL.revokeObjectURL(url);}
  })().catch(err=>{readerPromise=null;throw err;});
  return readerPromise;
}
function resetCrop(){
  crop=null;origin=null;$('cropBox').hidden=true;$('useCrop').disabled=true;
}
async function renderSamplePage(pageNo,token){
  clearReview();resetCrop();$('pdfView').hidden=true;
  const page=await sampleDoc.getPage(pageNo),natural=page.getViewport({scale:1});
  const view=page.getViewport({scale:1800/Math.max(natural.width,natural.height)});
  const buffer=document.createElement('canvas');
  buffer.width=Math.ceil(view.width);buffer.height=Math.ceil(view.height);
  await page.render({canvasContext:buffer.getContext('2d'),viewport:view}).promise;
  if(token!==generation)return;
  sampleCanvas.width=buffer.width;sampleCanvas.height=buffer.height;
  sampleCanvas.getContext('2d').drawImage(buffer,0,0);
  samplePage=pageNo;$('pdfView').hidden=false;
  $('sampleBack').disabled=pageNo===1;$('sampleNext').disabled=pageNo===sampleDoc.numPages;
  $('pdfStatus').textContent='Page '+pageNo+' of '+sampleDoc.numPages+'. Drag a box around one letter.';
}
$('samplePDF').onchange=async e=>{
  const file=e.target.files[0];if(!file)return;
  const token=++generation;
  clearReview();resetCrop();$('pdfView').hidden=true;$('pdfStatus').textContent='Opening PDF…';
  try{
    const previous=sampleDoc;
    sampleDoc=null;
    if(previous)await previous.destroy();
    if(token!==generation)return;
    const lib=await getReader();
    const doc=await lib.getDocument({data:await file.arrayBuffer(),isEvalSupported:false,useSystemFonts:true}).promise;
    if(token!==generation){await doc.destroy();return;}
    sampleDoc=doc;await renderSamplePage(1,token);
  }catch{if(token===generation)$('pdfStatus').textContent='Could not open this page. Try an unlocked PDF with a clear handwriting scan.';}
  finally{if(token===generation)e.target.value='';}
};
for(const [name,step] of [['sampleBack',-1],['sampleNext',1]]){
  $(name).onclick=async()=>{
    const token=++generation;
    try{await renderSamplePage(samplePage+step,token);}
    catch{
      if(token!==generation)return;
      $('pdfView').hidden=false;
      $('pdfStatus').textContent='Could not render that page. Showing page '+samplePage+'.';
    }
  };
}
function cropPoint(e){
  const r=sampleCanvas.getBoundingClientRect();
  return [Math.max(0,Math.min(1,(e.clientX-r.left)/r.width)),Math.max(0,Math.min(1,(e.clientY-r.top)/r.height))];
}
function selectArea(e){
  if(!origin)return;
  const [x,y]=cropPoint(e),left=Math.min(x,origin[0]),top=Math.min(y,origin[1]);
  const w=Math.abs(x-origin[0]),h=Math.abs(y-origin[1]);
  Object.assign($('cropBox').style,{left:left*100+'%',top:top*100+'%',width:w*100+'%',height:h*100+'%'});
  $('cropBox').hidden=false;
  crop=[left*sampleCanvas.width,top*sampleCanvas.height,w*sampleCanvas.width,h*sampleCanvas.height];
  $('useCrop').disabled=w*sampleCanvas.width<3 || h*sampleCanvas.height<3;
}
sampleCanvas.onpointerdown=e=>{if(e.button!==0)return;resetCrop();origin=cropPoint(e);sampleCanvas.setPointerCapture(e.pointerId);};
sampleCanvas.onpointermove=selectArea;
sampleCanvas.onpointerup=e=>{selectArea(e);origin=null;};
sampleCanvas.onpointercancel=resetCrop;
$('useCrop').onclick=()=>{
  const ch=sampleCharacter();
  if(!ch){$('pdfStatus').textContent='Enter the character first.';return;}
  try{
    saveSample(ch,readLetter(ch,crop));
    resetCrop();$('pdfStatus').textContent='Saved “'+ch+'”. Select another letter to continue.';
  }catch(error){$('pdfStatus').textContent=error.message;}
};

function readLetter(ch,box){
    const {loops}=traceInk(sampleCanvas,box,110);
    let left=Infinity,top=Infinity,right=0,bottom=0;
    for(const loop of loops)for(const [x,y] of loop){
      left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);
    }
    const descends=/^[gjpqy]$/.test(ch),short=/^[aceimnorsuvwxz]$/.test(ch);
    const scale=(short?480:700)/Math.max(1,bottom-top);
    const path=contourPath(loops,(x,y)=>[Math.round((x-left)*scale+20),Math.round((bottom-y)*scale-(descends?190:0))]);
    return [Math.round((right-left)*scale+85),path,'outline'];
}
