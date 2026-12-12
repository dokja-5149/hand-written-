// The pad baseline maps to y=0 in the same coordinate space as bundled strokes.
const pad=$('pad'), dialog=$('trainer');
let strokes=[], pointer=null, activePath;
function sampleCharacter(){return Array.from($('character').value.trim())[0]||'';}
function padStatus(){
  const ch=sampleCharacter(), count=state.samples[ch]?.length||0;
  $('sampleCount').textContent=ch ? count+' saved for “'+ch+'”' : 'Enter a character.';
  $('saveGlyph').disabled=!ch || !strokes.length;
  $('undoStroke').disabled=!strokes.length;
}
function clearPad(){strokes=[];pointer=null;$('drawn').replaceChildren();padStatus();}
let opener;
function openTrainer(button){
  opener=button;
  clearPad();
  $('pdfPanel').open=button===$('uploadPDF');
  $('alphabetGrid').hidden=button!==$('alphabetPad');
  updateAlphabet();
  dialog.showModal();
  dialog.scrollTop=0;
}
$('capture').onclick=()=>openTrainer($('capture'));
$('uploadPDF').onclick=()=>{
  openTrainer($('uploadPDF'));
  $('samplePDF').click();
};
function closeTrainer(){
  if(dialog.open)dialog.close();
  opener?.focus();
}
$('closeTrainer').onclick=closeTrainer;
dialog.onkeydown=e=>{
  if(e.key==='Escape'){e.preventDefault();closeTrainer();}
};
dialog.oncancel=e=>{e.preventDefault();closeTrainer();};
dialog.onclick=e=>{
  if(e.target!==dialog)return;
  const r=dialog.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeTrainer();
};
$('clearPad').onclick=clearPad;
$('undoStroke').onclick=()=>{
  pointer=null;
  strokes.pop();
  $('drawn').lastElementChild?.remove();
  padStatus();
};
$('character').oninput=clearPad;
function point(e){
  const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(pad.getScreenCTM().inverse());
  return [Math.round(Math.max(0,Math.min(300,p.x))),Math.round(Math.max(0,Math.min(180,p.y)))];
}
pad.onpointerdown=e=>{
  if(pointer!==null || e.button!==0)return;
  pointer=e.pointerId;pad.setPointerCapture(pointer);
  const p=point(e);strokes.push([p]);
  activePath=document.createElementNS('http://www.w3.org/2000/svg','path');
  activePath.setAttribute('d','M'+p+'l.1 .1');$('drawn').append(activePath);padStatus();
};
pad.onpointermove=e=>{
  if(pointer!==e.pointerId)return;
  const stroke=strokes[strokes.length-1],p=point(e);
  if(p.toString()===stroke[stroke.length-1].toString())return;
  stroke.push(p);activePath.setAttribute('d','M'+stroke.join('L'));
};
pad.onlostpointercapture=()=>{pointer=null;};
$('saveGlyph').onclick=()=>{
  const ch=sampleCharacter();if(!ch||!strokes.length)return;
  let left=300,right=0;
  for(const line of strokes)for(const [x] of line){left=Math.min(left,x);right=Math.max(right,x);}
  const d=strokes.map(line=>{
    const points=line.map(([x,y])=>Math.round((x-left)*7+24)+' '+Math.round((135-y)*7));
    return 'M'+points.join('L')+(points.length===1?'L'+points[0]: '');
  }).join(' ');
  saveSample(ch,[Math.max(140,(right-left)*7+94),d]);
};
function saveSample(ch,form){
  saveLetters([[ch,form]]);
}
function saveLetters(entries){
  for(const [ch,form] of entries)(state.samples[ch]??=[]).push(form);
  labels.personal='My handwriting';
  document.querySelector('[data-hand="personal"]')?.remove();
  addStyle('personal',labels.personal);
  $('styles').prepend($('styles').lastElementChild);
  state.hand='personal';
  const next=nextMissingLetter(sampleCharacter());
  if(opener===$('alphabetPad') && next)chooseLetter(next);
  else clearPad();
  updateAlphabet();
  updateControls();
  refresh();
};
