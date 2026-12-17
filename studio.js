const $ = id => document.getElementById(id);
const example = `Subject: Software Engineering
Section: CSE         Assignment: 04

# Software test cases
Project: Library lending system

A record of functional checks for the lending desk.

TC No. | Feature | Test input / action | Expected result | Actual
TC01 | Search | Enter a book title | Matching titles appear | Pass
TC02 | Issue book | Scan an available copy | Due date is recorded | Pass
TC03 | Return | Scan the issued copy | Copy becomes available | Pass
TC04 | Renewal | Renew an active loan | Due date is extended | Pass
TC05 | Hold | Reserve a checked-out title | Reader joins the queue | Pass
TC06 | History | Open the reader profile | Previous loans appear | Pass

# Observations
All six checks passed with the sample catalogue.
Repeat the return and renewal checks after the next update.`;
const initial={text:example,samples:{},diagrams:{},wobble:35,hand:'arpit',size:22,ink:'#28365b',mistakes:4,variation:83,dirt:0,blur:0,grain:100,camera:"reference",framing:"pdf",paper:'cotton',seed:417,marks:true,inkOnly:false};
const state={...initial}, key='penroom-draft-v1';
const colors={'Blue ink':'#28365b','Graphite':'#34332f','Forest':'#335843','Burgundy':'#863d4a'};
const labels={arpit:'Arpit’s notebook',arpitJoined:'Arpit · Connected',arpitCompact:'Arpit · Compact',arpitItalic:'Arpit · Slanted',fieldNotes:'SE field notes',titleBlock:'Assignment small caps',everyday:'Everyday semi-cursive',letterScript:'Letter cursive',storybook:'Storybook hand',lecture:'Lecture cursive',margin:'Margin print',drafting:'Drafting notes',notebook:'Notebook print',script:'Flowing cursive',journal:'Journal hand',cnLoops:'CN assignment · looped',sePrint:'SE assignment · print'};
try {
  const draft=JSON.parse(localStorage.getItem(key));
  if(draft && typeof draft.text==='string'){
    state.text=draft.text;
    for(const [name,min,max] of [['mistakes',0,20],['size',15,36],['variation',0,100],['grain',0,300],['dirt',0,100],['blur',0,100],['wobble',0,100],['mistakeSeed',0,4294967295],['seed',0,4294967295]]){
      if(Number.isInteger(draft[name]) && draft[name]>=min && draft[name]<=max)state[name]=draft[name];
    }
    if(draft.diagrams && typeof draft.diagrams==='object'){
      for(const [id,d] of Object.entries(draft.diagrams)){
        if(/^\d+$/.test(id) && d && d.width>0 && d.width<=640 && d.height>0 && d.height<=640 &&
          Array.isArray(d.loops) && d.loops.every(loop=>Array.isArray(loop) && loop.every(p=>Array.isArray(p) && p.length===2 && p.every(Number.isFinite))))state.diagrams[id]=d;
      }
    }
    if(draft.samples && typeof draft.samples==='object'){
      for(const [ch,forms] of Object.entries(draft.samples)){
        if(Array.from(ch).length!==1 || !Array.isArray(forms))continue;
        const safe=forms.filter(f=>Array.isArray(f)&&Number.isFinite(f[0])&&f[0]>0&&typeof f[1]==='string'&&(f[2]==='outline'?/^[MLZ0-9., -]+$/:/^[ML0-9., -]+$/).test(f[1]));
        if(safe.length)state.samples[ch]=safe;
      }
    }
    if(Object.keys(state.samples).length)labels.personal='My handwriting';
    if(Object.hasOwn(labels,draft.hand))state.hand=draft.hand;
    if(Object.values(colors).includes(draft.ink))state.ink=draft.ink;
    if(['flat','reference','first','second'].includes(draft.camera))state.camera=draft.camera;
    // Earlier drafts used an illustrated desk and synthetic texture strength.
    if(!draft.framing && draft.camera!=='flat')state.grain=100;
    if(['pdf','tight'].includes(draft.framing))state.framing=draft.framing;
    if(['plain','cotton','grid','ruled','bordered','dots'].includes(draft.paper))state.paper=draft.paper;
    for(const k of ['marks','inkOnly'])if(typeof draft[k]==='boolean')state[k]=draft[k];
  }
} catch {}
let sheets=[], page=0, timer;
function persist(){
  try {localStorage.setItem(key,JSON.stringify(state));$('saved').textContent='Saved on this device';}
  catch {$('saved').textContent='Session only';}
}
function showPage(){
  page=Math.max(0,Math.min(sheets.length-1,page));
  $('preview').innerHTML=sheets[page];
  $('prev').disabled=page===0;$('next').disabled=page===sheets.length-1;
  $('pagecount').textContent='Page '+(page+1)+' of '+sheets.length;
}
function refresh(){clearTimeout(timer);sheets=renderSheets(state);showPage();persist();}
function updateControls(){
  for(const name of ['mistakes','wobble','dirt','blur','grain','variation','size']){
    $(name).value=state[name];$(name+'val').value=name==='size'?state[name]+' px':state[name]+'%';
  }
  $('remix').disabled=!state.mistakes;
  $('source').value=state.text;for(const name of ['paper','camera','framing'])$(name).value=state[name];
  for(const name of ['marks','inkOnly'])$(name).checked=state[name];
  for(const b of document.querySelectorAll('[data-hand]'))b.setAttribute('aria-pressed',b.dataset.hand===state.hand);
  for(const b of document.querySelectorAll('[data-ink]'))b.setAttribute('aria-pressed',b.dataset.ink===state.ink);
  $('dirt').disabled=$('blur').disabled=$('grain').disabled=$('paper').disabled=$('camera').disabled=state.inkOnly;
  $('framing').disabled=state.inkOnly||state.camera==='flat';
}
function tab(name){
  for(const b of document.querySelectorAll('[data-tab]')){
    const active=b.dataset.tab===name;
    $(b.dataset.tab).hidden=!active;b.setAttribute('aria-pressed',active);
  }
}
for(const b of document.querySelectorAll('[data-tab]'))b.onclick=()=>tab(b.dataset.tab);
function addStyle(hand,label){
  const b=document.createElement('button');b.className='style';b.dataset.hand=hand;b.textContent=label;
  const [sample]=renderSheets({...initial,hand,samples:state.samples,text:'Notes',size:24,specimen:true});
  b.insertAdjacentHTML('beforeend',sample);
  b.onclick=()=>{state.hand=hand;updateControls();refresh();};
  if(hand==='personal')$('styles').prepend(b);
  else $('styles').append(b);
}
for(const [hand,label] of Object.entries(labels))addStyle(hand,label);
for(const [name,color] of Object.entries(colors)){
  const b=document.createElement('button');b.className='swatch';b.title=name;b.setAttribute('aria-label',name);b.dataset.ink=color;b.style.setProperty('--color',color);
  b.onclick=()=>{state.ink=color;updateControls();refresh();};$('inks').append(b);
}
$('source').oninput=e=>{state.text=e.target.value;page=0;clearTimeout(timer);timer=setTimeout(refresh,180);};
for(const name of ['mistakes','size','variation','wobble','dirt','blur','grain','paper','camera','framing','marks','inkOnly']){
  $(name).oninput=e=>{
    state[name]=e.target.type==='checkbox'?e.target.checked:['paper','camera','framing'].includes(name)?e.target.value:Number(e.target.value);
    updateControls();refresh();
  };
}
function insertBlock(marker){
  const source=$('source'),start=source.selectionStart,end=source.selectionEnd;
  const before=start && source.value[start-1]!=='\n'?'\n':'';
  const after=source.value[end]==='\n'?'':'\n';
  source.setRangeText(before+marker+after,start,end,'end');
  source.dispatchEvent(new Event('input'));
}
$('pageBreak').onclick=()=>{insertBlock('[page break]');$('source').focus();};
$('underline').onclick=()=>{
  const source=$('source'),a=source.selectionStart,b=source.selectionEnd;
  const selected=source.value.slice(a,b);
  const surrounded=source.value.slice(Math.max(0,a-3),a)==='<u>' && source.value.slice(b,b+4)==='</u>';
  const replacement=surrounded?selected:selected.includes('<u>')?
    selected.replace(/<u>(.*?)<\/u>/g,'$1'):
    (selected||'text').split(/([|\n])/).map(part=>{
      const core=part.trim();
      if(!core || core==='|' || /^\[(diagram:\d+|page break)\]$/.test(core))return part;
      return part.replace(/^(\s*(?:#\s+)?)(.*?)(\s*)$/, '$1<u>$2</u>$3');
    }).join('');
  source.setRangeText(replacement,surrounded?a-3:a,surrounded?b+4:b,'select');
  source.focus();
  if(!selected && !surrounded)source.setSelectionRange(a+3,a+7);
  source.dispatchEvent(new Event('input'));
};
$('source').addEventListener('keydown',event=>{
  if((event.ctrlKey||event.metaKey) && event.key.toLowerCase()==='u'){
    event.preventDefault();$('underline').click();
  }
});
$('correct').onclick=()=>{
  const source=$('source'),start=source.selectionStart,end=source.selectionEnd;
  const wrong=source.value.slice(start,end)||'wrong';
  source.setRangeText('[['+wrong+'=>correction]]',start,end,'end');
  source.focus();source.setSelectionRange(start+wrong.length+4,start+wrong.length+14);
  source.dispatchEvent(new Event('input'));
};
$('remix').onclick=()=>{
  state.mistakeSeed=crypto.getRandomValues(new Uint32Array(1))[0];
  refresh();
};
$('shuffle').onclick=()=>{state.seed=crypto.getRandomValues(new Uint32Array(1))[0];refresh();};
$('prev').onclick=()=>{page--;showPage();};$('next').onclick=()=>{page++;showPage();};
$('print').onclick=()=>isAndroidApp()?$('pdf').click():window.print();
window.addEventListener('beforeprint',()=>{refresh();$('preview').replaceChildren();$('printPages').innerHTML=sheets.join('');});
window.addEventListener('afterprint',()=>{$('printPages').replaceChildren();showPage();});
function isAndroidApp(){
  return window.Capacitor?.getPlatform?.()==='android';
}
async function download(blob,name){
  if(isAndroidApp()){
    const bytes=await new Promise((resolve,reject)=>{
      const reader=new FileReader();
      reader.onload=()=>resolve(reader.result.split(',')[1]);
      reader.onerror=()=>reject(reader.error);
      reader.readAsDataURL(blob);
    });
    try{
      await window.Capacitor.nativePromise('PenroomSave','save',{name,type:blob.type,bytes});
      $('saved').textContent='Saved '+name;
    }catch(error){
      if(error.code!=='CANCELLED')throw error;
      $('saved').textContent='Save cancelled';
    }
    return;
  }
  const url=URL.createObjectURL(blob),link=document.createElement('a');
  link.href=url;link.download=name;document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
}
$('svg').onclick=async()=>{
  try{
    refresh();await download(new Blob([sheets[page]],{type:'image/svg+xml'}),'penroom-page-'+(page+1)+'.svg');
  }catch{$('saved').textContent='Could not save SVG. Check storage and try again.';}
};
async function jpegPage(svg){
  const image=new Image();
  const url=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml'}));
  const canvas=document.createElement('canvas');
  try{
    await new Promise((resolve,reject)=>{
      image.onload=resolve;
      image.onerror=()=>reject(Error('Could not load the page image'));
      image.src=url;
    });
    canvas.width=1588;canvas.height=2246;
    const ctx=canvas.getContext('2d');
    ctx.fillStyle='white';ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.drawImage(image,0,0,canvas.width,canvas.height);
    return await new Promise((resolve,reject)=>canvas.toBlob(blob=>
      blob?.type==='image/jpeg'?resolve(blob):reject(Error('JPEG encoding failed')),'image/jpeg',.94));
  }finally{
    URL.revokeObjectURL(url);
    canvas.width=canvas.height=0;
  }
}
$('jpg').onclick=async()=>{
  const button=$('jpg');button.disabled=true;
  try{
    refresh();const number=page+1,blob=await jpegPage(sheets[page]);
    await download(blob,'penroom-page-'+number+'.jpg');
  }catch{$('saved').textContent='JPEG export failed. Save SVG or use Print / PDF.';}
  finally{button.disabled=false;}
};
window.addEventListener('pagehide',persist);
updateControls();tab('writing');refresh();
