// Follow the exposed edges of dark pixels. Opposite winding preserves counters
// in letters and open spaces inside a graph without a white rectangle.
function traceInk(canvas,box,limit){
  const [x,y,w,h]=box;
  const scale=Math.min(limit/Math.max(w,h),1);
  const tile=document.createElement('canvas');
  tile.width=Math.max(1,Math.round(w*scale));tile.height=Math.max(1,Math.round(h*scale));
  const ctx=tile.getContext('2d',{willReadFrequently:true});
  ctx.fillStyle='white';ctx.fillRect(0,0,tile.width,tile.height);
  ctx.drawImage(canvas,x,y,w,h,0,0,tile.width,tile.height);
  const {width,height}=tile, data=ctx.getImageData(0,0,width,height).data;
  const mask=new Uint8Array(width*height), histogram=new Uint32Array(256);
  let sum=0;
  for(let i=0;i<mask.length;i++){
    const [r,g,b]=[data[4*i],data[4*i+1],data[4*i+2]];
    const luma=Math.round(.55*(.3*r+.59*g+.11*b)+.45*Math.min(r,g,b));
    mask[i]=luma;histogram[luma]++;sum+=luma;
  }
  let best=0,threshold=165,count=0,subtotal=0;
  for(let t=0;t<245;t++){
    count+=histogram[t];subtotal+=histogram[t]*t;
    if(!count||count===mask.length)continue;
    const delta=subtotal/count-(sum-subtotal)/(mask.length-count);
    const variance=count*(mask.length-count)*delta*delta;
    if(variance>best){best=variance;threshold=t;}
  }
  threshold=Math.min(205,Math.max(145,threshold));
  const stride=width+1,edges=new Map();
  function edge(a,b){
    if(!edges.has(a))edges.set(a,[]);
    edges.get(a).push(b);
  }
  for(let j=0;j<height;j++)for(let i=0;i<width;i++){
    const k=j*width+i,p=j*stride+i;
    if(mask[k]>threshold)continue;
    if(!j||mask[k-width]>threshold)edge(p,p+1);
    if(i+1===width||mask[k+1]>threshold)edge(p+1,p+stride+1);
    if(j+1===height||mask[k+width]>threshold)edge(p+stride+1,p+stride);
    if(!i||mask[k-1]>threshold)edge(p+stride,p);
  }
  const loops=[];
  while(edges.size){
    const start=edges.keys().next().value,points=[];
    let cur=start,lastDirection=null;
    do{
      const targets=edges.get(cur),next=targets.pop(),direction=next-cur;
      if(!targets.length)edges.delete(cur);
      if(direction!==lastDirection)points.push([cur%stride,Math.floor(cur/stride)]);
      lastDirection=direction;cur=next;
    }while(cur!==start);
    if(points.length>=3)loops.push(points);
  }
  if(!loops.length)throw Error('No dark ink found. Use a closer crop or a clearer image.');
  return {width,height,loops};
}
function contourPath(loops,project,maxStep=Infinity){
  return loops.map(points=>{
    const mapped=[];
    for(let i=0;i<points.length;i++){
      const [x,y]=points[i],[u,v]=points[(i+1)%points.length];
      const steps=Math.max(1,Math.ceil(Math.hypot(u-x,v-y)/maxStep));
      for(let k=0;k<steps;k++)mapped.push(project(x+(u-x)*k/steps,y+(v-y)*k/steps).join(','));
    }
    return 'M'+mapped.join('L')+'Z';
  }).join('');
}

// Rebuild an ink mask from saved contours so existing drafts also get pen strokes.
const diagramStrokes=new WeakMap();
function penStrokes(diagram){
  if(diagramStrokes.has(diagram))return diagramStrokes.get(diagram);
  const {width,height,loops}=diagram, stride=width+2;
  const pixels=new Uint8Array(stride*(height+2));
  for(const loop of loops){
    if(!loop.length)continue;
    let [x,y]=loop[loop.length-1];
    for(const [u,v] of loop){
      if(x===u && x>=0 && x<=width)for(let row=Math.max(0,Math.min(y,v));row<Math.min(height,Math.max(y,v));row++)
        pixels[(row+1)*stride+x+1]^=1;
      x=u;y=v;
    }
  }
  for(let y=1;y<=height;y++)for(let x=2;x<=width;x++)
    pixels[y*stride+x]^=pixels[y*stride+x-1];
  const dirs=[-stride,1-stride,1,stride+1,stride,stride-1,-1,-stride-1];
  // Zhang-Suen thinning preserves endpoints and junctions.
  let changed;
  do{
    changed=false;
    for(let pass=0;pass<2;pass++){
      const remove=[];
      for(let p=stride+1;p<pixels.length-stride-1;p++){
        if(!pixels[p])continue;
        const n=dirs.map(d=>pixels[p+d]);
        const count=n.reduce((a,b)=>a+b);
        if(count<2||count>6)continue;
        if(n.filter((v,i)=>!v && n[(i+1)%8]).length!==1)continue;
        if(pass ? n[0]*n[6]*(n[2]+n[4]) : n[2]*n[4]*(n[0]+n[6]))continue;
        remove.push(p);
      }
      if(remove.length)changed=true;
      for(const p of remove)pixels[p]=0;
    }
  }while(changed);

  // Ignore diagonal shortcuts at corners. Walk each edge once, including cycles.
  const links=new Map(), strokes=[];
  for(let p=0;p<pixels.length;p++)if(pixels[p]){
    const adjacent=dirs.filter((d,i)=>pixels[p+d] && (!(i%2) ||
      !(pixels[p+dirs[i-1]]||pixels[p+dirs[(i+1)%8]])));
    links.set(p,new Set(adjacent.map(d=>p+d)));
  }
  const point=p=>[p%stride-.5,Math.floor(p/stride)-.5];
  function walk(start){
    for(const next of links.get(start)){
      let a=start,b=next;
      const path=[point(a)];
      while(true){
        links.get(a).delete(b);links.get(b).delete(a);
        path.push(point(b));
        if(links.get(b).size!==1)break;
        a=b;b=links.get(a).values().next().value;
      }
      strokes.push(path);
    }
  }
  for(const [p,edges] of links)if(!edges.size)strokes.push([point(p)]);
  for(const [p,edges] of links)if(edges.size!==2)walk(p);
  for(const p of links.keys())walk(p);
  diagramStrokes.set(diagram,strokes);
  return strokes;
}
