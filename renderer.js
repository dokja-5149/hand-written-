// All geometry is in a 794 × 1123 A4 coordinate system.
const sheetWidth = 794, sheetHeight = 1123;

const escaped = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
function generator(seed) {
  let state = seed >>> 0;
  return () => ((state = (Math.imul(1664525, state) + 1013904223) >>> 0) / 4294967296 - 0.5);
}
function renderSheets(options) {
  const {text,hand,size,ink,variation,grain,paper,seed,marks,inkOnly} = options;
  const face = hand==='everyday'?hands.margin:(hands[hand] || hands.notebook), rnd = generator(seed), strength = variation / 100;
  const notebookStyle=hand.startsWith('arpit');
  const bordered=paper==='bordered',margin=bordered?87:55;
  const usable=sheetWidth-2*margin, firstBaseline=bordered?143:100;
  const pages = [],frames=[];
  let y, body, plane;
  const camera=inkOnly?"flat":options.camera;
  const step = Math.ceil(size * 1.6);
  const variants = ch => hand==='personal' ? options.samples?.[ch] : null;
  const sampleBank=hand==='cnLoops'?referenceInk.loop:hand==='sePrint'?referenceInk.report:null;
  const joinKeys=hand==='cnLoops' && sampleBank?Object.keys(sampleBank).sort((a,b)=>b.length-a.length):[];
  function units(str){
    if(!joinKeys.length)return Array.from(str);
    const tokens=[];
    for(let i=0;i<str.length;){
      const token=joinKeys.find(k=>str.startsWith(k,i))||String.fromCodePoint(str.codePointAt(i));
      tokens.push(token);i+=token.length;
    }
    return tokens;
  }
  const width=(ch,em)=>{
    const raw=sampleBank?.[ch]?.[0]?.[0]??variants(ch)?.[0]?.[0]??face[ch]?.[0]??1000;
    if(hand==='everyday' && /^[a-z]$/.test(ch))return (hands.margin[ch][0]+hands.lecture[ch][0])*.0005*em;
    const tracking=(hand==='lecture'||hand==='cnLoops')&&/^[a-z]+$/.test(ch)?0:hand==='cnLoops'?.012:.055;
    return (raw/1000+tracking)*em;
  };
  const measure=(str,em)=>units(str).reduce((sum,ch)=>sum+width(ch,em),0);
  function write(line,x,baseline,em,strikes=[],underlines=[]){
    const letters=units(line),phase=rnd()*6,origin=x;
    const drift=rnd()*strength*.020;
    let pace=1,slant=0,lift=0;
    const movements=letters.map((ch,i)=>{
      if(i===0||letters[i-1]===' '){
        pace=1+rnd()*strength*.31;slant=rnd()*strength*12;lift=rnd()*em*strength*.11;
      }
      const advance=width(ch,em)*(ch===' '?1+rnd()*strength*.60:pace+rnd()*strength*.085);
      return {advance,slant,lift};
    });
    const total=movements.reduce((sum,m)=>sum+m.advance,0);
    const fit=total?measure(line,em)/total:1;
    const positions=[x];
    if(strikes.length||underlines.length){
      letters.forEach((ch,i)=>{
        const left=positions[positions.length-1], step=movements[i].advance*fit/ch.length;
        for(let j=1;j<=ch.length;j++)positions.push(left+step*j);
      });
    }
    let resume=0;
    letters.forEach((ch,i)=>{
      if(i<resume)return;
      if((hand==='lecture'||hand==='cnLoops'||hand==='everyday'||hand==='arpitJoined') && /^[a-z]+$/.test(ch)){
        let end=i+1;while(end<letters.length && /^[a-z]+$/.test(letters[end]))end++;
        const steps=movements.slice(i,end).map(m=>m.advance*fit);
        const run=letters.slice(i,end),y=baseline+movements[i].lift;
        const args=[run,steps,x,y,em,strength,rnd,ink,plane];
        if(hand==='arpitJoined')body.push(notebookWord(...args));
        else if(hand==='everyday')body.push(mixedWord(...args));
        else body.push(connectedRun(...args,sampleBank,inkOnly));
        x+=steps.reduce((a,b)=>a+b,0);resume=end;return;
      }
      const m=movements[i],noise=()=>rnd()*strength;
      if(ch!==' '){
        const dx=noise()*em*.075;
        const dy=(x-origin)*drift + m.lift + em*(noise()*.072+strength*.060*Math.sin(phase+x/53));
        const transform=plane.local(x+dx,baseline+dy)+'translate('+(x+dx).toFixed(2)+' '+(baseline+dy).toFixed(2)+') rotate('+(noise()*8).toFixed(2)+') skewX('+m.slant.toFixed(2)+')';
        const choices=variants(ch), glyph=choices?.length?choices[Math.floor((rnd()+.5)*choices.length)]:face[ch];
        let shape;
        const scans=sampleBank?.[ch];
        if(scans){
          const [w,d]=scans[Math.floor((rnd()+.5)*scans.length)];
          const sx=em/1000*scans[0][0]/w*(1+noise()*.08),sy=-em/1000*(1+noise()*.08);
          shape='<path d="'+d+'" transform="'+transform+' scale('+sx+' '+sy+')" fill="none" stroke="'+ink+'" stroke-width="49" stroke-linejoin="round" stroke-linecap="round" opacity="'+(.93+noise()*.10)+'"/>';
        }else if(glyph?.[2]==='outline'){
          const sx=em/1000*choices[0][0]/glyph[0],sy=-em/1000;
          shape='<path d="'+glyph[1]+'" transform="'+transform+' scale('+sx+' '+sy+')" fill="'+ink+'" fill-rule="evenodd"/>';
        }else if(glyph){
          const widthRatio=choices?.length?choices[0][0]/glyph[0]:1;
          const alternate=hand==='margin' && printAlternates[ch] && rnd()>0?printAlternates[ch]:glyph;
          const sx=em/1000*widthRatio*glyph[0]/alternate[0]*(1+noise()*.13),sy=-em/1000*(1+noise()*.19);
          shape='<path d="'+penTrace(alternate[1],notebookStyle ? strength*.36 : strength,rnd,notebookStyle||hand==='cnLoops'||hand==='sePrint')+'" transform="'+transform+' scale('+sx+' '+sy+')" fill="none" stroke="'+ink+'" stroke-linejoin="round" stroke-linecap="round" stroke-width="'+(55+noise()*38)+'" opacity="'+(.93+noise()*.13)+'"/>';
        }else shape='<text transform="'+transform+'" fill="'+ink+'" font-size="'+em+'" font-family="cursive">'+escaped(ch)+'</text>';
        body.push(shape);
      }
      x+=m.advance*fit;
    });
    for(const [a,b] of underlines){
      const left=positions[a],span=positions[b]-left;
      const count=Math.max(2,Math.ceil(span/48));
      const point=t=>plane.project(left+span*t,baseline+em*(.28+strength*(.046*Math.sin(phase+6*t)+drift*3*t)));
      let d='M'+point(0);
      for(let k=1;k<=count;k++)d+=' Q'+point((k-.5)/count)+' '+point(k/count);
      body.push('<path class="underline" d="'+d+'" stroke="'+ink+'" stroke-width="'+em*(notebookStyle?.063:.055)+'" stroke-linecap="round" fill="none"/>');
    }
    for(const [a,b] of strikes)strike(positions[a],baseline,positions[b]-positions[a],em);
  }
  function wrap(str,max,em) {
    const lines=[]; let line='';
    for(const word of str.trim().split(/\s+/)) {
      if(line && measure(line+' '+word,em)>max) {lines.push(line);line='';}
      if(line) line+=' ';
      let used=measure(line,em);
      for(const ch of units(word)) {
        if(line && used+width(ch,em)>max){lines.push(line);line='';used=0;}
        line+=ch;used+=width(ch,em);
      }
    }
    lines.push(line); return lines;
  }
  function newPage(){
    body=[];y=firstBaseline;
    const frame=photoFrame(camera,options.framing,pages.length);
    plane=paperPlane(frame);
    pages.push(body);frames.push(frame);
    if(!inkOnly)body.push(pageScenery(options,plane,frame,step)+paperWear(options,frame,pages.length-1));
    if(bordered){
      if(!inkOnly)body.push(assignmentBorder(plane));
      if(marks && text.trim())write(String(pages.length),675,71,17);
    }else if(marks){
      for(const [x,y,h,v] of [[30,30,25,26],[764,31,-25,24],[30,1094,25,-26],[765,1092,-25,-25]]){
        const pts=[[x+h,y-1],[x,y],[x+1,y+v]].map(([u,w])=>plane.project(u,w));
        body.push('<path d="M'+pts.join('L')+'" stroke="'+ink+'" opacity=".8" fill="none" stroke-width="1.5"/>');
      }
      write('Page No. '+pages.length, sheetWidth-167,60,16);
    }
  }
  function ensure(h){if(y+h>sheetHeight-65)newPage();}
  function table(rows){
    const count=rows.reduce((n,r)=>Math.max(n,r.length),0), gap=12, em=Math.max(13,size*.78);
    // Reserve the longest word in each column before sharing spare space.
    const mins=Array(count).fill(20), desired=Array(count).fill(20);
    for(const row of rows)row.forEach((raw,i)=>{
      const cell=correctionText(raw).visible;
      for(const word of cell.split(/\s+/))mins[i]=Math.max(mins[i],measure(word,em)+gap+2);
      desired[i]=Math.max(desired[i],Math.min(350,measure(cell,em)+gap+2));
    });
    const minimum=mins.reduce((a,b)=>a+b,0);
    const weights=desired.map((v,i)=>Math.max(1,v-mins[i]));
    const sum=weights.reduce((a,b)=>a+b,0);
    const col=mins.map((w,i)=>minimum>=usable?w/minimum*usable:w+(usable-minimum)*weights[i]/sum);
    const leading=em*1.42;
    const prepare=row=>col.map((w,i)=>layoutText(row[i]||'',Math.max(1,w-gap),em));
    const header=prepare(rows[0]);
    function drawRow(cells,repeat){
      const n=Math.max(...cells.map(c=>c.length));
      if(y+n*leading+8>sheetHeight-65 && y>firstBaseline && n*leading<850){newPage();if(repeat)drawRow(header,false);}
      for(let j=0;j<n;j++){
        if(y+leading>sheetHeight-65){newPage();if(repeat && Math.max(...header.map(c=>c.length))*leading<400)drawRow(header,false);}
        let x=margin;
        cells.forEach((c,i)=>{if(c[j])writeLine(c[j],x,y,em);x+=col[i];});
        y+=leading;
      }
      y+=8;
    }
    drawRow(header,false);rows.slice(1).forEach(r=>drawRow(prepare(r),true));y+=9;
  }
  if(options.specimen){
    plane=paperPlane(photoFrame('flat','tight',0));body=[];write(text,3,23,size);
    const w=Math.ceil(measure(text,size)+7);
    return ['<svg xmlns="http://www.w3.org/2000/svg" aria-hidden="true" viewBox="0 0 '+w+' 32">'+body.join('')+'</svg>'];
  }
  function correctionText(raw){
    let visible='',end=0;
    const crossed=[];
    for(const match of raw.matchAll(/\[\[([^\]\n]+?)=> *([^\]\n]+?)\]\]/g)){
      visible+=raw.slice(end,match.index);
      const wrong=match[1].trim(),start=visible.length;
      visible+=wrong;
      crossed.push([start,visible.length]);
      visible+=' '+match[2].trim();end=match.index+match[0].length;
    }
    visible+=raw.slice(end);
    const underlines=[],markers=[];
    for(const m of visible.matchAll(/<u>(.+?)<\/u>/g)){
      const start=m.index-markers.length;
      underlines.push([start,start+m[1].length]);
      for(let i=0;i<3;i++)markers.push(m.index+i);
      for(let i=1;i<=4;i++)markers.push(m.index+m[0].length-i);
    }
    const offset=i=>i-markers.filter(pos=>pos<i).length;
    return {visible:visible.replace(/<u>(.+?)<\/u>/g,'$1'),crossed:crossed.map(pair=>pair.map(offset)),underlines};
  }
  function layoutText(raw,max,em){
    const {visible,crossed,underlines}=correctionText(raw.trim().replace(/\s+/g,' '));
    let position=0;
    return wrap(visible,max,em).map(text=>{
      const start=visible.indexOf(text,position);position=start+text.length;
      const clip=ranges=>ranges.map(([a,b])=>[Math.max(a,start)-start,Math.min(b,position)-start])
        .filter(([a,b])=>a<b);
      return {text,strikes:clip(crossed),underlines:clip(underlines)};
    });
  }
  function writeLine(line,x,y,em){
    write(line.text,x,y,em,line.strikes,line.underlines);
  }
  function strike(x,baseline,w,em){
    const pts=[];
    for(let i=0;i<=6;i++){
      pts.push(plane.project(x-1+(w+3)*i/6,baseline-em*.24+rnd()*em*.12));
    }
    body.push('<path d="M'+pts.join('L')+'" fill="none" stroke="'+ink+'" stroke-linecap="round" stroke-linejoin="round" stroke-width="'+(em*.075)+'"/>');
  }
  newPage();
  const normalized=text.replace(/\r\n?/g,'\n');
  const lines=automaticCorrections(normalized,options.mistakes,options.mistakeSeed??seed).split('\n');
  for(let i=0;i<lines.length;i++){
    if(lines[i].trim()==='[page break]'){newPage();continue;}
    const diagramId=/^\[diagram:(\d+)\]$/.exec(lines[i].trim())?.[1];
    const diagram=diagramId && options.diagrams?.[diagramId];
    if(diagram){
      const scale=Math.min(usable/diagram.width,420/diagram.height,2);
      const w=diagram.width*scale,h=diagram.height*scale;
      ensure(h+step);
      const left=(sheetWidth-w)/2,top=y-size*.6;
      const phase=Number(diagramId)%17+seed%19;
      const wobble=(options.wobble??35)/100;
      const project=(a,b)=>{
        const x=left+a*scale+wobble*(2.5*Math.sin(b/23+phase)+.8*Math.sin(b/5));
        const v=top+b*scale+wobble*(2.7*Math.sin(a/26+phase)+.9*Math.sin(a/6));
        return plane.project(x,v).map(n=>n.toFixed(2)).join(',');
      };
      if(!wobble){
        const d=contourPath(diagram.loops,(a,b)=>project(a,b).split(','));
        body.push('<path d="'+d+'" fill="'+ink+'" fill-rule="evenodd"/>');
      }else{
        const pressure=generator(seed^Number(diagramId));
        body.push('<g class="graph-ink" fill="none" stroke="'+ink+'" stroke-linejoin="round" stroke-linecap="round">');
        for(const path of penStrokes(diagram)){
          const last=path.length-1;
          let d='M'+project(...path[0]);
          // Quadratic segments smooth the stair steps while keeping shared endpoints.
          for(let k=1;k<last;k+=2){
            const [x,y]=path[k],[u,v]=path[k+1];
            d+=' Q'+project(x,y)+' '+project((x+u)/2,(y+v)/2);
          }
          d+=last?' L'+project(...path[last]):'l.01 0';
          const weight=Math.min(1.85,Math.max(.85,scale*1.32))*(1+pressure()*.52*wobble);
          body.push('<path d="'+d+'" stroke-width="'+weight.toFixed(2)+'" opacity="'+(.92+pressure()*.14).toFixed(2)+'"/>');
        }
        body.push('</g>');
      }
      y+=h+step;continue;
    }
    if(lines[i].includes('|')){
      const rows=[];
      while(i<lines.length && lines[i].includes('|')){
        rows.push(lines[i++].trim().replace(/^\||\|$/g,'').split('|').map(s=>s.trim()));
      }
      i--;table(rows);continue;
    }
    const heading=/^#\s/.test(lines[i]), em=heading?size*1.28:size;
    const raw=heading?lines[i].slice(2):lines[i];
    for(const item of layoutText(raw,usable-6,em)){
      const line=item.text;
      ensure(step);const x=heading?(sheetWidth-measure(line,em))/2:margin;
      writeLine(heading?{...item,underlines:[]}:item,x,y,em);
      if(heading && line)body.push('<path d="M'+plane.project(x,y+7)+' Q'+plane.project(x+measure(line,em)*.51,y+10)+' '+plane.project(x+measure(line,em),y+6)+'" stroke="'+ink+'" fill="none" stroke-width="1.5"/>');
      y+=heading?step*1.35:step;
    }
  }
  return pages.map((parts,i)=>'<svg xmlns="http://www.w3.org/2000/svg" width="210mm" height="297mm" viewBox="0 0 794 1123" role="img" aria-label="Handwritten page '+(i+1)+'">'+(options.blur && !inkOnly?'<g style="filter:blur('+options.blur*.016+'px)">'+parts.join('')+'</g>':parts.join(''))+'</svg>');
}
