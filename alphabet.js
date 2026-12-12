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
