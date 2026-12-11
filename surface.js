// Bounds of each photograph on the A4 PDF, normalized to the page.
const photographedSheets=[
  {top:.04266, corners:[[.016,.051],[.969,.009],[.982,.968],[.020,.980]]},
  {top:.02980, corners:[[.009,.058],[.973,.040],[.988,.982],[.028,.991]]}
];
function photoFrame(camera,framing,page){
  const flat=camera==='flat';
  const index=camera==='first'?0:camera==='second'?1:page%photographedSheets.length;
  const plate=photographedSheets[index];
  const border=!flat && framing!=='tight';
  const x=border?.025:0,y=border?plate.top:0;
  return {index,x,y,w:1-2*x,h:1-2*y,corners:plate.corners,flat};
}
function surfaceLayer(settings,frame){
  const {index,x,y,w,h}=frame;
  const bounds=' x="'+x*sheetWidth+'" y="'+y*sheetHeight+'" width="'+w*sheetWidth+'" height="'+h*sheetHeight+'"';
  const base={cotton:'#cec7bd',plain:'#fff',ruled:'#f2eee4',grid:'#edf2e8',bordered:'#fff',dots:'#f7f6ef'}[settings.paper];
  const tint=settings.paper==='cotton'?1:settings.paper==='bordered'?.08:settings.paper==='plain'?.37:.65;
  return '<rect width="794" height="1123" fill="white"/><rect'+bounds+' fill="'+base+'"/><image'+bounds+' preserveAspectRatio="none" opacity="'+(Math.min(100,settings.grain)/100*tint)+'" href="'+paperPhotos[index]+'"/>';
}

function paperWear(settings,frame,page){
  const dirt=(settings.dirt||0)/100, folds=Math.max(0,(settings.grain-100)/200);
  if(!folds && !dirt)return '';
  const rnd=generator(settings.seed+page*7919+126), random=()=>rnd()+.5;
  const parts=[];
  // Build tapered ridges with a soft shadow on one side of a shared crease.
  for(let i=0;i<10 && folds;i++){
    const x=random()*794,y=random()*1123,length=75+random()*275;
    const bend=rnd()*19, angle=random()*180, spread=3+random()*7;
    const shape='M0 0 Q'+length*.5+' '+bend+' '+length+' 0 Q'+length*.48+' ';
    parts.push('<g transform="translate('+x+' '+y+') rotate('+angle+')" style="filter:blur(1.5px)"><path d="'+shape+(bend+spread)+' 0 0" fill="#67594a" opacity="'+folds*.19+'"/><path d="'+shape+(bend-spread*.65)+' 0 0" fill="white" opacity="'+folds*.26+'"/></g>');
  }
  for(let i=0;i<65 && dirt;i++){
    const edge=i%3===0, x=edge?(i%2?0:794)+rnd()*44:random()*794,y=random()*1123;
    const radius=edge?22+random()*64:1+random()*6;
    parts.push('<ellipse cx="'+x+'" cy="'+y+'" rx="'+radius+'" ry="'+radius*(.3+random())+'" fill="#775f46" opacity="'+dirt*(.025+random()*.085)+'" style="filter:blur('+Math.max(.6,radius*.32)+'px)"/>');
  }
  return '<svg x="'+frame.x*794+'" y="'+frame.y*1123+'" width="'+frame.w*794+'" height="'+frame.h*1123+'" viewBox="0 0 794 1123" preserveAspectRatio="none">'+parts.join('')+'</svg>';
}
