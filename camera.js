// Homography of a unit sheet into the normalized camera frame.
function paperPlane(camera,seed){
  const r=generator(seed^0xacba), jitter=()=>r()*.025;
  const angles={
    left:[[.10,.088],[.898,.028],[.971,.931],[.039,.977]],
    right:[[.08,.027],[.931,.102],[.957,.98],[.029,.921]],
    overhead:[[.055,.051],[.955,.04],[.944,.953],[.047,.959]],
    flat:[[0,0],[1,0],[1,1],[0,1]]
  };
  const [p,q,s,t]=(angles[camera]||angles.flat).map(([x,y])=>camera==='flat'?[x,y]:[x+jitter(),y+jitter()]);
  const dx1=q[0]-s[0], dx2=t[0]-s[0], dy1=q[1]-s[1],dy2=t[1]-s[1];
  const dx3=p[0]-q[0]+s[0]-t[0],dy3=p[1]-q[1]+s[1]-t[1],det=dx1*dy2-dx2*dy1;
  const g=(dx3*dy2-dx2*dy3)/det,h=(dx1*dy3-dx3*dy1)/det;
  const a=q[0]-p[0]+g*q[0],b=t[0]-p[0]+h*t[0],c=p[0];
  const d=q[1]-p[1]+g*q[1],e=t[1]-p[1]+h*t[1],f=p[1];
  function project(x,y){
    const u=x/sheetWidth,v=y/sheetHeight,w=1+g*u+h*v;
    return [sheetWidth*(a*u+b*v+c)/w,sheetHeight*(d*u+e*v+f)/w];
  }
  function local(x,y){
    if(camera==='flat')return '';
    const [X,Y]=project(x,y),[hx,hy]=project(x+1,y),[vx,vy]=project(x,y+1);
    const j=hx-X,k=hy-Y,l=vx-X,m=vy-Y;
    return 'matrix('+[j,k,l,m,X-j*x-l*y,Y-k*x-m*y].map(n=>n.toFixed(5)).join(' ')+') ';
  }
  return {project,local,ua:e-f*h,ub:c*h-b,uc:b*f-c*e,va:f*g-d,vb:a-c*g,vc:c*d-a*f,
    ia:d*h-e*g,ib:b*g-a*h,ic:a*e-b*d};
}
function pageScenery(settings,plane,seed,step){
  const image=surfaceImage(settings,plane,seed);
  let art='<image width="794" height="1123" preserveAspectRatio="none" href="'+image+'"/>';
  const rules=[];
  function segment(x,y,u,v){rules.push('M'+plane.project(x,y).join(',')+'L'+plane.project(u,v).join(','));}
  if(settings.paper==='ruled')for(let y=104%step;y<sheetHeight;y+=step)segment(0,y,sheetWidth,y);
  if(settings.paper==='grid'){
    for(let y=0;y<sheetHeight;y+=20)segment(0,y,sheetWidth,y);
    for(let x=0;x<sheetWidth;x+=20)segment(x,0,x,sheetHeight);
  }
  if(rules.length)art+='<path d="'+rules.join('')+'" fill="none" stroke="#8d9f9d" opacity=".50" stroke-width=".8"/>';
  return art;
}
