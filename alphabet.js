const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
const grid=$('alphabetGrid');
function updateAlphabet(){
  let count=0;
  for(const button of grid.children){
    const ch=button.textContent;
    const saved=!!state.samples[ch]?.length;
    if(saved)count++;
    button.classList.toggle('sampled',saved);
    button.setAttribute('aria-pressed',String(ch===sampleCharacter()));
    button.setAttribute('aria-label',ch+(saved?' saved':' missing'));
  }
  $('letterProgress').textContent=count+' of 52 letters saved';
}
function chooseLetter(ch){
  $('character').value=ch;
  clearPad();
  updateAlphabet();
}
function nextMissingLetter(ch){
  const start=alphabet.indexOf(ch)+1;
  const sequence=alphabet.slice(start)+alphabet.slice(0,start);
  return Array.from(sequence).find(letter=>!state.samples[letter]?.length);
}
for(const ch of alphabet){
  const button=document.createElement('button');
  button.textContent=ch;
  button.onclick=()=>chooseLetter(ch);
  grid.append(button);
}
$('alphabetPad').onclick=()=>{
  openTrainer($('alphabetPad'));
  chooseLetter(nextMissingLetter('')||'A');
};
$('character').addEventListener('input',updateAlphabet);
updateAlphabet();

// Coordinates use the same A4 viewBox as the page renderer.
function alphabetCells(){
  return Array.from(alphabet,(ch,i)=>({
    ch,x:43+(i%6)*118,y:80+Math.floor(i/6)*112,w:118,h:112
  }));
}
function alphabetSheet(){
  const cells=alphabetCells().map(({ch,x,y,w,h})=>
    '<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" stroke="#9da8ad" fill="none"/>'+
    '<text x="'+(x+5)+'" y="'+(y+17)+'" font-size="15" fill="#536477">'+ch+'</text>'
  ).join('');
  return '<svg xmlns="http://www.w3.org/2000/svg" width="794" height="1123" viewBox="0 0 794 1123" font-family="sans-serif">'+
    '<rect width="794" height="1123" fill="white"/>'+
    '<text x="43" y="35" font-size="22">Penroom alphabet</text>'+
    '<text x="43" y="59" font-size="14">Write one letter in dark ink below each label. Leave the borders clear. Scan the full page upright.</text>'+
    cells+'</svg>';
}
$('worksheet').onclick=async()=>{
  const button=$('worksheet');
  button.disabled=true;
  try{
    const pdf=await assignmentPDF([alphabetSheet()],()=>{});
    download(pdf,'Penroom-alphabet.pdf');
  }catch{
    $('letterProgress').textContent='Could not create the worksheet. Try again.';
  }finally{button.disabled=false;}
};

function scanAlphabet(canvas,read){
  const samples=[];
  for(const {ch,x,y,w,h} of alphabetCells()){
    // Exclude the printed labels and leave space on all sides for scan drift.
    const box=[(x+8)*canvas.width/794,(y+23)*canvas.height/1123,
      (w-16)*canvas.width/794,(h-31)*canvas.height/1123];
    try{
      const form=read(ch,box);
      samples.push([ch,form]);
    }catch(error){
      if(!error.message.startsWith('No dark ink'))throw error;
    }
  }
  return samples;
}
function clearReview(){
  $('reviewGrid').replaceChildren();
  $('letterReview').hidden=true;
  $('applyLetters').onclick=null;
}
$('scanSheet').onclick=()=>{
  clearReview();
  try{
    const samples=scanAlphabet(sampleCanvas,readLetter);
    if(!samples.length){
      $('pdfStatus').textContent='No letters found. Use a filled worksheet with dark ink.';
      return;
    }
    const selected=new Map(samples);
    function countSelected(){
      $('applyLetters').textContent='Save '+selected.size+' letters';
      $('applyLetters').disabled=!selected.size;
    }
    for(const [ch,form] of samples){
      const button=document.createElement('button');
      button.textContent=ch;
      button.setAttribute('aria-pressed','true');
      const [width,path]=form;
      const svg='<svg viewBox="0 -760 '+width+' 1010" aria-hidden="true">'+
        '<path transform="scale(1 -1)" fill-rule="evenodd" fill="currentColor" d="'+path+'"/></svg>';
      button.insertAdjacentHTML('beforeend',svg);
      button.onclick=()=>{
        if(selected.has(ch))selected.delete(ch);
        else selected.set(ch,form);
        button.setAttribute('aria-pressed',String(selected.has(ch)));
        countSelected();
      };
      $('reviewGrid').append(button);
    }
    countSelected();
    $('applyLetters').onclick=()=>{
      if(!selected.size)return;
      saveLetters(Array.from(selected));
      clearReview();
      $('pdfStatus').textContent='Saved '+selected.size+' letters to My handwriting.';
      $('pdfStatus').scrollIntoView({block:'nearest'});
    };
    $('letterReview').hidden=false;
    $('letterReview').scrollIntoView({block:'start'});
  }catch(error){$('pdfStatus').textContent=error.message;}
};
