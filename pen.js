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
function penTrace(path,amount,rnd,keepJunctions=false){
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
      if(!keepJunctions)x+=i===0?startPull:i===expanded.length-1?endFlick:0;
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

// Advance the pen through one lowercase run. Entry and exit points use the
// same baseline function at a shared x, including when a letter has a dot.
function connectedRun(letters,advances,x,y,em,amount,rnd,ink,plane,scans,inkOnly){
  const origin=x,phase=rnd()*5,slope=rnd()*.035*amount,lean=.09+rnd()*.18*amount;
  const baseline=u=>y+(u-origin)*slope+em*.07*amount*Math.sin((u-origin)/em+phase);
  const output=[];
  for(let i=0;i<letters.length;i++){
    const native=scans?.[letters[i]]?.[0],step=advances[i];
    if(native){
      const [width,outline,centerline]=native;
      const sx=step/width,sy=-em/1000;
      const transform='translate('+x+' '+baseline(x)+') scale('+sx+' '+sy+')';
      const paint=inkOnly?'fill="none" stroke="'+ink+'" stroke-width="52"':'fill="'+ink+'" stroke="none" fill-rule="evenodd"';
      output.push('<path transform="'+transform+'" d="'+(inkOnly?centerline:outline)+'" '+paint+'/>');
      x+=step;continue;
    }
    const [width,data]=hands.lecture[letters[i]];
    const height=em*(1+rnd()*amount*.17)/1000;
    function point([u,v]){
      const aboveJoin=(v-95)*height;
      const px=x+u/width*step+lean*aboveJoin;
      return px.toFixed(2)+' '+(baseline(px)-aboveJoin-.095*em).toFixed(2);
    }
    const path=readStrokes(data).map(line=>'M'+line.map(point).join('L')).join('');
    const weight=em*((scans ? .062 : .054)+rnd()*amount*.011);
    output.push('<path d="'+path+'" stroke-width="'+weight.toFixed(2)+'"/>');x+=step;
  }
  return '<g transform="'+plane.local(origin,y)+'" fill="none" stroke="'+ink+'" stroke-linecap="round" stroke-linejoin="round">'+output.join('')+'</g>';
}

// Pick a few easy-to-write joins, then lift for a printed letter. Long words
// always contain both gestures. Digits, capitals and punctuation stay separate.
function mixedGroups(letters,amount,rnd){
  const groups=[];
  let i=0, hadJoin=false;
  // Some short words are written in one motion. Longer words may start
  // with a printed initial before the writer settles into a joined run.
  if(letters.length===3 && rnd()+.5<.26+amount*.23)return [{start:0,count:3,joined:true}];
  if(letters.length>=4 && rnd()+.5<.42){groups.push({start:0,count:1,joined:false});i++;}
  while(i<letters.length){
    const left=letters.length-i, pair=letters[i]+(letters[i+1]||'');
    const easy=/^(th|he|in|an|er|on|en|ll|le|st|ou|re|nd|ri|ti|te)$/i.test(pair);
    const start=!hadJoin && letters.length>=4 && (i===0||left<=3);
    const join=left>=2 && (start||rnd()+.5<(easy?.80:.38)+amount*.12);
    let count=1;
    if(join){
      count=2;
      if(left>3 && rnd()+.5<.28+amount*.34)count++;
      if(start && i===0)count=Math.min(count,left-1);
      hadJoin=true;
    }
    groups.push({start:i,count,joined:join});i+=count;
    if(join && i<letters.length){groups.push({start:i,count:1,joined:false});i++;}
  }
  return groups;
}
function mixedWord(letters,advances,x,y,em,amount,rnd,ink,plane){
  const origin=x,phase=rnd()*5,tilt=rnd()*.026*amount;
  const baseline=u=>y+(u-origin)*tilt+Math.sin((u-origin)/(em*2)+phase)*em*.055*amount;
  const groups=mixedGroups(letters,amount,rnd),out=[];
  for(const group of groups){
    const at=group.start,steps=advances.slice(at,at+group.count),height=baseline(x);
    if(group.joined){
      // Reserve room for the pen lift at the end of this run.
      const last=steps.length-1, gap=Math.min(steps[last]*.15,em*.065);
      steps[last]-=gap;
      out.push(connectedRun(letters.slice(at,at+group.count),steps,x,height,em,amount,rnd,ink,plane,null,false));
      x+=steps.reduce((s,w)=>s+w,0)+gap;
    }else{
      const ch=letters[at], alternate=printAlternates[ch];
      const [w,d]=alternate && rnd()>0?alternate:hands.margin[ch];
      const sx=steps[0]/w*.91,sy=-em/1000*(1+rnd()*amount*.11);
      const tr=plane.local(x,height)+'translate('+x+' '+height+') skewX('+(-5+rnd()*amount*6)+') scale('+sx+' '+sy+')';
      out.push('<path d="'+penTrace(d,amount*.47,rnd)+'" transform="'+tr+'" fill="none" stroke="'+ink+'" stroke-width="'+(53+rnd()*amount*10)+'" stroke-linejoin="round" stroke-linecap="round"/>');
      x+=steps[0];
    }
  }
  return out.join('');
}
