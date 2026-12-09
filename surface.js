// A paper height field lit from the upper left. Fold coordinates are normalized
// to the sheet so ridges, ruling and page edges share the same perspective.
const surfaceCache=new Map();
function paperFolds(seed){
  const r=generator(seed^0x2abe2);
  const seams=[
    [.04,.045,.73,.16,.020,1.0], [.52,-.34,.43,.89,.027,.63],
    [-.12,.61,.75,.49,.035,.57], [.54,.77,1.04,.92,.020,.80],
    [.79,1.08,1.02,.79,.015,.87], [-.04,.28,.15,-.01,.011,.94]
  ];
  return seams.map(([x,y,u,v,w,h])=>{
    x+=r()*.14;y+=r()*.12;u+=r()*.14;v+=r()*.12;
    const dx=u-x,dy=v-y,len=Math.hypot(dx,dy);
    return {x,y,dx:dx/len,dy:dy/len,len,w,h,curve:r()*.048,phase:r()*2};
  });
}
function foldLight(x,y,seams){
  let light=0;
  for(const f of seams){
    const a=x-f.x,b=y-f.y,t=(a*f.dx+b*f.dy)/f.len;
    if(t<0||t>1)continue;
    const d=(b*f.dx-a*f.dy-f.curve*(4*t*(1-t)))/f.w;
    if(Math.abs(d)>4)continue;
    const taper=Math.min(1,t*9,(1-t)*7);
    // A narrow ridge and a broad trough catch light on opposite sides.
    light+=taper*f.h*(20*d*Math.exp(-2.6*d*d)+8*d*Math.exp(-.40*d*d));
  }
  return light;
}
function surfaceImage(settings,plane,seed){
  const {paper,grain,camera,desk}=settings;
  const key=[paper,grain,camera,desk,seed].join('/');
  if(surfaceCache.has(key))return surfaceCache.get(key);
  const canvas=document.createElement('canvas');
  canvas.width=560;canvas.height=792;
  const ctx=canvas.getContext('2d'),buf=ctx.createImageData(canvas.width,canvas.height);
  const color={cotton:[231,224,209],plain:[252,252,249],ruled:[246,245,232],grid:[234,240,232]}[paper];
  const seams=paperFolds(seed),rnd=generator(seed^8123),wear=grain/100;
  const photo=camera!=='flat', wood=desk!=='slate', shift=rnd()*5;
  for(let py=0,i=0;py<canvas.height;py++){
    const Y=(py+.5)/canvas.height;
    const row=Math.sin(Y*51+shift)+Math.sin(Y*90);
    for(let px=0;px<canvas.width;px++,i+=4){
      const X=(px+.5)/canvas.width;
      const den=plane.ia*X+plane.ib*Y+plane.ic;
      const u=(plane.ua*X+plane.ub*Y+plane.uc)/den;
      const v=(plane.va*X+plane.vb*Y+plane.vc)/den;
      const grainNoise=rnd();
      const curl=wear*(.0015*Math.sin(v*17+shift)+.00045*Math.sin(v*81));
      const edge=Math.min(u-curl,1-u+curl,v*1.41,(1-v)*1.41);
      let rgb,shade;
      if(edge>-.0012 || !photo){
        rgb=color;
        const broad=Math.sin(u*5+v*3+shift)*Math.cos(v*6-shift)*3.5;
        const pulp=1.6*Math.sin(u*31+v*11+Math.sin(v*33))*Math.cos(v*23-u*8);
        const crushed=1.32*foldLight(u,v,seams)+broad+pulp+2*Math.sin(19*u-7*v+Math.sin(11*v));
        shade=wear*(crushed+grainNoise*6);
        if(photo){
          shade+=4-10*X-6*Y-4*(X-.4)**2;
          if(edge<.0012){
            const mix=Math.max(0,Math.min(1,.5+edge/.0024));
            const deskColor=wood?[99,73,52]:[63,66,66];
            rgb=color.map((c,i)=>c*mix+deskColor[i]*(1-mix));
          }
        }
      }else{
        rgb=wood?[122,91,66]:[88,91,91];
        const fiber=wood?Math.sin(Y*703+row*1.7+X*5+Math.sin(X*8+Y*19))+
          .75*Math.sin(Y*238+row*2+X*3):Math.sin(X*512)*Math.sin(Y*618);
        const shadow=Math.min(u-.009,1.009-u,(v-.011)*1.41,(1.011-v)*1.41);
        shade=3*row+3.8*fiber+grainNoise*7-12*X-6*Y
          -24*Math.exp(Math.min(0,shadow)*95)-10*Math.exp(edge*280);
      }
      buf.data[i]=rgb[0]+shade;buf.data[i+1]=rgb[1]+shade;buf.data[i+2]=rgb[2]+shade;buf.data[i+3]=255;
    }
  }
  ctx.putImageData(buf,0,0);
  const url=canvas.toDataURL('image/jpeg',.90);
  if(surfaceCache.size>=12)surfaceCache.delete(surfaceCache.keys().next().value);
  surfaceCache.set(key,url);return url;
}
