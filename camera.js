// Homography of a unit sheet into the normalized camera frame.
function paperPlane(frame){
  // The landmarks are the four ink corner marks photographed on each sheet.
  // Map their inset positions to the measured pixels, leaving the PDF border clear.
  const [p,q,s,t]=frame.corners.map(([x,y])=>[frame.x+x*frame.w,frame.y+y*frame.h]);
  const dx1=q[0]-s[0], dx2=t[0]-s[0], dy1=q[1]-s[1],dy2=t[1]-s[1];
  const dx3=p[0]-q[0]+s[0]-t[0],dy3=p[1]-q[1]+s[1]-t[1],det=dx1*dy2-dx2*dy1;
  const g=(dx3*dy2-dx2*dy3)/det,h=(dx1*dy3-dx3*dy1)/det;
  const a=q[0]-p[0]+g*q[0],b=t[0]-p[0]+h*t[0],c=p[0];
  const d=q[1]-p[1]+g*q[1],e=t[1]-p[1]+h*t[1],f=p[1];
  function project(x,y){
    if(frame.flat)return [x,y];
    const u=(x-30)/734,v=(y-30)/1064,w=1+g*u+h*v;
    return [sheetWidth*(a*u+b*v+c)/w,sheetHeight*(d*u+e*v+f)/w];
  }
  function local(x,y){
    if(frame.flat)return '';
    const [X,Y]=project(x,y),[hx,hy]=project(x+1,y),[vx,vy]=project(x,y+1);
    const j=hx-X,k=hy-Y,l=vx-X,m=vy-Y;
    return 'matrix('+[j,k,l,m,X-j*x-l*y,Y-k*x-m*y].map(n=>n.toFixed(5)).join(' ')+') ';
  }
  return {project,local};
}
function pageScenery(settings,plane,frame,step){
  let art=surfaceLayer(settings,frame);
  const rules=[];
  function segment(x,y,u,v){rules.push('M'+plane.project(x,y).join(',')+'L'+plane.project(u,v).join(','));}
  if(settings.paper==='ruled')for(let y=104%step;y<sheetHeight;y+=step)segment(0,y,sheetWidth,y);
  if(settings.paper==='grid'){
    for(let y=0;y<sheetHeight;y+=20)segment(0,y,sheetWidth,y);
    for(let x=0;x<sheetWidth;x+=20)segment(x,0,x,sheetHeight);
  }
  if(settings.paper==='dots'){
    const dots=[];
    for(let y=22;y<sheetHeight-16;y+=22)for(let x=22;x<sheetWidth-16;x+=22){
      const [u,v]=plane.project(x,y);
      if(u>=frame.x*sheetWidth && u<=(frame.x+frame.w)*sheetWidth && v>=frame.y*sheetHeight && v<=(frame.y+frame.h)*sheetHeight)
        dots.push('M'+u.toFixed(1)+' '+v.toFixed(1)+'h.1');
    }
    art+='<path d="'+dots.join('')+'" fill="none" stroke="#8b9593" stroke-width="1.8" stroke-linecap="round" opacity=".65"/>';
  }
  if(rules.length)art+='<svg x="'+frame.x*sheetWidth+'" y="'+frame.y*sheetHeight+'" width="'+frame.w*sheetWidth+'" height="'+frame.h*sheetHeight+'" viewBox="'+[frame.x*sheetWidth,frame.y*sheetHeight,frame.w*sheetWidth,frame.h*sheetHeight].join(' ')+'">' +'<path d="'+rules.join('')+'" fill="none" stroke="#8d9f9d" opacity=".50" stroke-width=".8"/></svg>';
  return art;
}
