// Smooth centerline deformation in glyph coordinates keeps each stroke connected.
const centerlines=new Map();
function readStrokes(path){
  if(centerlines.has(path))return centerlines.get(path);
  const lines=path.split('M').filter(Boolean).map(run=>{
    const coords=run.match(/-?\d+(?:\.\d+)?/g).map(Number);
    return Array.from({length:coords.length/2},(_,i)=>[coords[i*2],coords[i*2+1]]);
  });
  if(centerlines.size>2048)centerlines.clear();
  centerlines.set(path,lines);
  return lines;
}
function penTrace(path,amount,rnd){
  if(!amount)return path;
  const lean=rnd()*amount*.28, curl=rnd()*amount*80, pinch=rnd()*amount*.24;
  const phase=rnd()*6, lift=rnd()*amount*.12;
  return readStrokes(path).map(points=>{
    const startPull=rnd()*amount*32, endFlick=rnd()*amount*48, sag=rnd()*amount*.085;
    const expanded=[];
    for(let i=0;i<points.length;i++){
      if(i){
        const [ax,ay]=points[i-1],[bx,by]=points[i],dx=bx-ax,dy=by-ay;
        if(dx*dx+dy*dy>26000)expanded.push([(ax+bx)/2-dy*sag,(ay+by)/2+dx*sag]);
      }
      expanded.push(points[i]);
    }
    const pts=expanded.map(([x,y],i)=>{
      x+=i===0?startPull:i===expanded.length-1?endFlick:0;
      const h=y/700;
      return [Math.round(x+y*lean+curl*Math.sin(Math.PI*h)+x*h*pinch+amount*8*Math.sin(x*.011+y*.003+phase)),
        Math.round(y+x*lift+amount*22*Math.sin(x*.006+phase)*(.4+h))];
    });
    // Round the pen's directional changes; preserve the tips of each stroke.
    let d='M'+pts[0];
    for(let j=1;j<pts.length-1;j++){
      const a=pts[j], b=pts[j+1];
      d+='Q'+a+' '+Math.round((a[0]+b[0])/2)+','+Math.round((a[1]+b[1])/2);
    }
    return d+'L'+pts[pts.length-1];
  }).join('');
}
