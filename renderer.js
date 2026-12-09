// All geometry is in a 794 × 1123 A4 coordinate system.
const sheetWidth = 794, sheetHeight = 1123, margin = 55;
const usable = sheetWidth - 2 * margin;
const escaped = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
function generator(seed) {
  let state = seed >>> 0;
  return () => ((state = (Math.imul(1664525, state) + 1013904223) >>> 0) / 4294967296 - 0.5);
}
function renderSheets(options) {
  const {text,hand,size,ink,variation,grain,paper,seed,marks,inkOnly} = options;
  const face = hands[hand] || hands.notebook, rnd = generator(seed), strength = variation / 100;
  const pages = [];
  let y, body;
  const step = Math.ceil(size * 1.6);
  const variants = ch => hand==='personal' ? options.samples?.[ch] : null;
  const width = (ch, em) => ((variants(ch)?.[0]?.[0] ?? face[ch]?.[0] ?? 1000) / 1000 + .055) * em;
  const measure = (str, em) => Array.from(str).reduce((n,c) => n + width(c,em),0);
  function write(line,x,baseline,em) {
    const letters=Array.from(line), phase=rnd()*6, origin=x;
    const drift=rnd()*strength*.032;
    let pace=1, slant=0, lift=0;
    const movements=letters.map((ch,i)=>{
      if(i===0 || letters[i-1]===' '){
        pace=1+rnd()*strength*.40;slant=rnd()*strength*20;lift=rnd()*em*strength*.19;
      }
      const advance=width(ch,em)*(ch===' '?1+rnd()*strength*.85:pace+rnd()*strength*.13);
      return {advance,slant,lift};
    });
    const total=movements.reduce((sum,m)=>sum+m.advance,0);
    const fit=total?measure(line,em)/total:1;
    letters.forEach((ch,i)=>{
      const m=movements[i],noise=()=>rnd()*strength;
      if(ch!==' '){
        const dx=noise()*em*.10;
        const dy=(x-origin)*drift + m.lift + em*(noise()*.16+strength*.095*Math.sin(phase+x/53));
        const transform='translate('+(x+dx).toFixed(2)+' '+(baseline+dy).toFixed(2)+') rotate('+(noise()*16).toFixed(2)+') skewX('+m.slant.toFixed(2)+')';
        const choices=variants(ch), glyph=choices?.length?choices[Math.floor((rnd()+.5)*choices.length)]:face[ch];
        let shape;
        if(glyph){
          const widthRatio=choices?.length?choices[0][0]/glyph[0]:1;
          const sx=em/1000*widthRatio*(1+noise()*.22),sy=-em/1000*(1+noise()*.32);
          shape='<path d="'+penTrace(glyph[1],strength,rnd)+'" transform="'+transform+' scale('+sx+' '+sy+')" fill="none" stroke="'+ink+'" stroke-linejoin="round" stroke-linecap="round" stroke-width="'+(46+noise()*32)+'" opacity="'+(.90+noise()*.19)+'"/>';
        }else shape='<text transform="'+transform+'" fill="'+ink+'" font-size="'+em+'" font-family="cursive">'+escaped(ch)+'</text>';
        body.push(shape);
      }
      x+=m.advance*fit;
    });
  }
  function wrap(str,max,em) {
    const lines=[]; let line='';
    for(const word of str.trim().split(/\s+/)) {
      if(line && measure(line+' '+word,em)>max) {lines.push(line);line='';}
      if(line) line+=' ';
      let used=measure(line,em);
      for(const ch of word) {
        if(line && used+width(ch,em)>max){lines.push(line);line='';used=0;}
        line+=ch;used+=width(ch,em);
      }
    }
    lines.push(line); return lines;
  }
  function newPage(){
    body=[];pages.push(body);y=100;
    if(marks){
      body.push('<path d="M29 56l1 -26 25 -1 M739 30l25 1 1 24 M29 1068l1 26 25 -1 M740 1093l25 -1 -1 -25" stroke="'+ink+'" opacity=".8" fill="none" stroke-width="1.5"/>');
      write('Page No. '+pages.length, sheetWidth-167,60,16);
    }
  }
  function ensure(h){if(y+h>sheetHeight-65)newPage();}
  function table(rows){
    const count=rows.reduce((n,r)=>Math.max(n,r.length),0), gap=12, em=Math.max(13,size*.78);
    // Reserve the longest word in each column before sharing spare space.
    const mins=Array(count).fill(20), desired=Array(count).fill(20);
    for(const row of rows)row.forEach((cell,i)=>{
      for(const word of cell.split(/\s+/))mins[i]=Math.max(mins[i],measure(word,em)+gap+2);
      desired[i]=Math.max(desired[i],Math.min(350,measure(cell,em)+gap+2));
    });
    const minimum=mins.reduce((a,b)=>a+b,0);
    const weights=desired.map((v,i)=>Math.max(1,v-mins[i]));
    const sum=weights.reduce((a,b)=>a+b,0);
    const col=mins.map((w,i)=>minimum>=usable?w/minimum*usable:w+(usable-minimum)*weights[i]/sum);
    const leading=em*1.42;
    const prepare=row=>col.map((w,i)=>wrap(row[i]||'',Math.max(1,w-gap),em));
    const header=prepare(rows[0]);
    function drawRow(cells,repeat){
      const n=Math.max(...cells.map(c=>c.length));
      if(y+n*leading+8>sheetHeight-65 && y>100 && n*leading<850){newPage();if(repeat)drawRow(header,false);}
      for(let j=0;j<n;j++){
        if(y+leading>sheetHeight-65){newPage();if(repeat && Math.max(...header.map(c=>c.length))*leading<400)drawRow(header,false);}
        let x=margin;
        cells.forEach((c,i)=>{if(c[j])write(c[j],x,y,em);x+=col[i];});
        y+=leading;
      }
      y+=8;
    }
    drawRow(header,false);rows.slice(1).forEach(r=>drawRow(prepare(r),true));y+=9;
  }
  newPage();
  const lines=text.replace(/\r\n?/g,'\n').split('\n');
  for(let i=0;i<lines.length;i++){
    if(lines[i].includes('|')){
      const rows=[];
      while(i<lines.length && lines[i].includes('|')){
        rows.push(lines[i++].trim().replace(/^\||\|$/g,'').split('|').map(s=>s.trim()));
      }
      i--;table(rows);continue;
    }
    const heading=/^#\s/.test(lines[i]), em=heading?size*1.28:size;
    for(const line of wrap(heading?lines[i].slice(2):lines[i],usable-6,em)){
      ensure(step); const x=heading?(sheetWidth-measure(line,em))/2:margin;
      write(line,x,y,em);
      if(heading && line)body.push('<path d="M'+x+' '+(y+7)+' q'+measure(line,em)*.5+' 2 '+measure(line,em)+' -1" stroke="'+ink+'" fill="none" stroke-width="1.5"/>');
      y+=heading?step*1.35:step;
    }
  }
  return pages.map((parts,i)=>'<svg xmlns="http://www.w3.org/2000/svg" width="210mm" height="297mm" viewBox="0 0 794 1123" role="img" aria-label="Handwritten page '+(i+1)+'">'+(inkOnly?'':paperLayer(paper,grain,seed+i,step)) +parts.join('')+'</svg>');
}
let grainTile;
function paperLayer(stock,grain,seed,step){
  if(!grainTile) {
    const tile=document.createElement('canvas'); tile.width=tile.height=150;
    const ctx=tile.getContext('2d'), data=ctx.createImageData(150,150), rnd=generator(742);
    for(let i=0;i<data.data.length;i+=4){const tone=rnd()>0?255:57;data.data.set([tone,tone,tone,Math.floor((rnd()+.5)*85)],i);}
    ctx.putImageData(data,0,0);grainTile=tile.toDataURL();
  }
  const color={cotton:'#f6efdf',plain:'#ffffff',ruled:'#fcfaf2',grid:'#f1f5ee'}[stock];
  const rules=stock==='ruled'?'<path d="M0 '+(step-.4)+'H794" stroke="#abbccf" stroke-width=".8"/>':stock==='grid'?'<path d="M0 0H20V20" stroke="#aebfb1" fill="none" stroke-width="1"/>':'';
  return '<defs><pattern id="fiber'+seed+'" patternUnits="userSpaceOnUse" width="150" height="150"><image href="'+grainTile+'" width="150" height="150"/></pattern><pattern id="rule'+seed+'" y="'+(stock==='ruled'?104:0)+'" patternUnits="userSpaceOnUse" width="'+(stock==='grid'?20:794)+'" height="'+(stock==='grid'?20:step)+'">'+rules+'</pattern></defs><rect width="794" height="1123" fill="'+color+'"/><rect width="794" height="1123" fill="url(#fiber'+seed+')" opacity="'+grain/100+'"/>'+(rules?'<rect width="794" height="1123" fill="url(#rule'+seed+')"/>':'');
}
