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

function extraCreases(settings,frame){
  if(settings.inkOnly || settings.grain<=100)return '';
  const intensity=(settings.grain-100)/200;
  const x=frame.x*sheetWidth,y=frame.y*sheetHeight,w=frame.w*sheetWidth,h=frame.h*sheetHeight;
  const transform=frame.index?'translate('+ (2*x+w)+' 0) scale(-1 1)':'';
  return '<image x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" transform="'+transform+'" preserveAspectRatio="none" opacity="'+intensity+'" href="'+creaseTexture+'"/>';
}
