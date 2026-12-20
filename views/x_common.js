// Shared data, scales and drawing primitives for the ten x-series studies.
const list = DATA.incidents, k = W.kpi(), num = n => n.toLocaleString('en-US');
const seq = (n, fn) => Array.from({length:n}, (_,i) => fn(i)).join('');
const group = (x,y,body,attr='') => '<g transform="translate('+x+' '+y+')" '+attr+'>'+body+'</g>';
const box = (x,y,w,h,c,r=0,a=1) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}" opacity="${a}"/>`;
const dot = (x,y,r,c,stroke='none',sw=1) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" stroke="${stroke}" stroke-width="${sw}"/>`;
const path = (d,c,s='none',sw=1,a=1,attr='') => `<path d="${d}" fill="${c}" stroke="${s}" stroke-width="${sw}" opacity="${a}" ${attr}/>`;
const line = (x,y,X,Y,c,sw=1,a=1,dash='') => path('M'+x+' '+y+'L'+X+' '+Y,'none',c,sw,a,dash?'stroke-dasharray="'+dash+'"':'');
const txt = (x,y,t,size=14,c=ink,wt=500,align='start',f=font) => `<text x="${x}" y="${y}" font-family="${f}, Malgun Gothic, sans-serif" font-size="${size}" font-weight="${wt}" fill="${c}" text-anchor="${align}">${W.esc(t)}</text>`;
const end = (x,y,t,s,c,w,f) => txt(x,y,t,s,c,w,'end',f);
const mid = (x,y,t,s,c,w,f) => txt(x,y,t,s,c,w,'middle',f);
const gradient = (id,colors,vertical=false) => `<defs><linearGradient id="${id}" x2="${vertical?0:1}" y2="${vertical?1:0}">${colors.map((c,i)=>'<stop offset="'+i/(colors.length-1)+'" stop-color="'+c+'"/>').join('')}</linearGradient></defs>`;
const lightStages = ['#d4383f','','#3073d5','#8363c2','#c54285','#208252'];
const darkStages = ['#ff676c','','#68a7ff','#b599ff','#ff88c5','#83d578'];
let bg,paper,ink,muted,accent,good,rule,font,stages,red;
function theme(palette,face,dark=false) {
  [bg,paper,ink,muted,accent,good,rule]=palette;
  font=face;
  stages=[...(dark?darkStages:lightStages)];
  stages[1]=accent;
  red=stages[0];
  DATA.stages.forEach(({key},j)=>W.COL[key]=stages[j]);
  document.body.style.cssText=`--paper:${paper};--ink:${ink};--rule:${rule};--mark:${accent};--face:${font};background:${bg}`;
  document.querySelector('dialog').style.colorScheme=dark?'dark':'light';
}
const measures = [['진행 사고',k.count],['대상',k.target],['잔여 위험',k.risk],['Scrap',k.scrap],['HOLD',k.hold],['P1',k.p1],['3일 내 선두',k.soon]];
function metrics(x,y,w,h,cols=7,size=29) {
  const dx=w/cols, dy=h/Math.ceil(measures.length/cols);
  return measures.map(([label,v],j)=>{
    const xx=x+(j%cols)*dx, yy=y+Math.floor(j/cols)*dy;
    return txt(xx,yy+14,label,13,muted,600)+txt(xx,yy+size+20,num(v),size,j===3?red:ink,700);
  }).join('');
}
function key(x,y,w) {
  const names=[...DATA.stages.map(s=>s.label),'양호','선두 lot'];
  return group(x,y,names.map((s,j)=>group(j*w/8,0,
    (j===7?dot(6,-5,5,paper,ink,2):j===6?line(0,-4,14,-4,good,3):box(0,-10,11,11,stages[j],2))+
    txt(19,0,s,13,ink,600))).join(''));
}
const stageLabels=['Scrap','FAB In','Out','EDS','PKG','출하'];
function breakdown(i,w,y=0) {
  return group(0,y,DATA.stages.map(({key},j)=>group(j*w/6,0,
    box(0,0,w/6-4,3,stages[j],1)+txt(0,17,stageLabels[j],11.5,muted,600)+txt(0,36,i.states[key],17,ink,700))).join(''));
}
function lead(i,w,y) {
  const c=W.counts(i);
  return txt(0,y,'선두  '+i.lead.lotid,13,ink,600)+end(w,y,'HOLD  '+c.hold+'     P1  '+c.p1,13,muted,600);
}
function nameplate(i,w,y=0,size=19){
  return group(0,y,txt(0,14,i.id+'   /   '+i.product+'   '+i.line,13,muted,600)+
    txt(0,42,i.title,size,ink,700)+end(w,18,W.lead(i).d,23,W.lead(i).soon?red:ink,700)+
    end(w,42,'대상 '+i.target,13,muted,600));
}
// Four compact summary graphics can be placed separately or as one strip.
function stat(j,x,y,w,h) {
  const title=['원인별 대상','제품별 대상  /  Scrap','사고 범위 내 물량','FAB Out 예정 물량'][j];
  let s=txt(0,15,title,14,ink,700);
  if(j<2) {
    const rows=j===0?k.causes:k.products;
    const dy=(h-23)/rows.length, left=85, width=w-left-(j?94:46);
    rows.forEach((r,n)=>{
      const yy=23+(n+.5)*dy, bar=width*r.target/rows[0].target;
      s+=txt(0,yy+4,r.name,12,muted,600)+box(left,yy-3,width,6,rule,3)+
        box(left,yy-3,bar,6,accent,3)+(j?box(left,yy-3,bar*r.scrap/r.target,6,red,3):'')+
        end(w,yy+4,num(r.target)+(j?' / '+r.scrap:''),13,ink,600);
    });
  } else if(j===2){
    const f=k.target/(k.target+k.good), r=Math.min((h-41)/2,w*.18), cy=(h+22)/2;
    s+=dot(r+6,cy,r,'none',good,10)+`<circle cx="${r+6}" cy="${cy}" r="${r}" fill="none" stroke="${accent}" stroke-width="10" stroke-dasharray="${f*2*Math.PI*r} 999" transform="rotate(-90 ${r+6} ${cy})"/>`+
      mid(r+6,cy+5,(100*f).toFixed(1)+'%',r>30?16:12,ink,700);
    for(let n=0;n<2;n++) s+=txt(2*r+26,cy-8+n*27,n?'양호':'사고',13,muted,600)+end(w,cy-8+n*27,num(n?k.good:k.target),18,ink,700);
  } else {
    const mx=Math.max(...k.due.map(d=>d.wafers)),dx=w/k.due.length;
    s+=k.due.map(({day,wafers})=>{
      const a=wafers/mx*(h-50);
      return box(day*dx,h-21-a,dx-3,a,day<=3?red:accent,1)+(day%5?'':txt(day*dx,h-4,day?'+'+day:'오늘',11,muted,600,day===20?'end':'start'));
    }).join('')+end(w,15,'최대 '+mx,12,muted);
  }
  return group(x,y,s);
}
function strip(x,y,w,h) {
  const dx=w/4;
  return seq(4,j=>stat(j,x+j*dx+20,y,dx-40,h)+(j?line(x+j*dx,y,x+j*dx,y+h,rule):''));
}
function rail(x,y,w,h) {
  return seq(4,j=>stat(j,x,y+j*h/4,w,h/4-16));
}
// Equal fractions of the product's FAB range, excluding post-FAB lots.
function progressBins(i,n=8) {
  const bins=Array.from({length:n},()=>({fabin:0,scrap:0,good:0}));
  for(const l of [...i.lots,...i.goodLots]){
    if(l.prog<i.fabOut) bins[Math.floor(n*l.prog/i.fabOut)][l.stage||'good']+=l.wf;
  }
  return bins;
}
const maxBin=Math.max(...list.flatMap(i=>progressBins(i).flatMap(b=>[b.fabin+b.scrap,b.good])));
function groupedBars({i,w,h}){
  const step=w/8, bar=step*.38, unit=h/maxBin;
  const scale=w>200?txt(0,-7,'점선 50장',11,muted,600)+line(0,h-50*unit,w,h-50*unit,muted,1,.5,'3 4'):'';
  return scale+progressBins(i).map((b,j)=>{
    const x=(j+.08)*step;
    return box(x,h-b.fabin*unit,bar,b.fabin*unit,accent)+
      box(x,h-(b.fabin+b.scrap)*unit,bar,b.scrap*unit,red)+
      box(x+step*.45,h-b.good*unit,bar,b.good*unit,good);
  }).join('');
}
function heatRows({i,w,h}){
  const step=w/8,dy=h/3;
  return progressBins(i).map((b,j)=>[b.good,b.fabin,b.scrap].map((v,r)=>
    box(j*step,r*dy,step-2,dy-1.5,[good,accent,red][r],1,v ? .22+.78*v/maxBin : .07)
  ).join('')).join('');
}
function lotRows({i,w,h,X,lots}){
  const size=Math.min(5,h/9);
  return [i.goodLots.filter(l=>l.prog<i.fabOut),lots.filter(l=>l.stage==='fabin'),lots.filter(l=>l.stage==='scrap')].map((ls,r)=>{
    const y=h*(r+.5)/3, c=[good,accent,red][r];
    return line(0,y,w,y,rule)+ls.map(l=>dot(X(l.prog),y,size*Math.sqrt(l.wf/25),c,paper,.8)).join('');
  }).join('');
}
function lotStems({i,X,h,lots}){
  const info=[...i.goodLots.filter(l=>l.prog<i.fabOut),...lots];
  return info.map(l=>{
    const x=X(l.prog),y=(l.stage?h*.48:0)+h*.39*(1-l.wf/25)+4;
    const color=l.stage?W.COL[l.stage]:good;
    return line(x,y,x,l.stage?h:h*.46,color,1.4)+dot(x,y,3.2,color,paper,.7);
  }).join('');
}
function diagram(i,w,h) {
  const width=w-16, height=h-43, fo=i.fabOut;
  const X=p=>width*p/fo;
  const lots=i.lots.filter(l=>l.prog<fo), live=lots.filter(l=>l.stage==='fabin');
  const id='p'+i.id+(document.querySelector('dialog').open?'detail':'');
  const drawing=plot({i,w:width,h:height,X,lots,live,id});
  let s=group(0,18,drawing);
  s+=line(width,16,width,height+21,ink,1.8)+end(width,11,'FAB Out '+fo.toFixed(1),11.5,muted,600);
  s+=line(0,height+18,width,height+18,ink,1,.38);
  s+=seq(5,j=>line(width*j/4,height+18,width*j/4,height+22,muted)+
    txt(width*j/4,h-4,j*fo/4,11.5,muted,600,j===0?'start':j===4?'end':'middle'));
  s+=lots.map(l=>{
    const x=X(l.prog),y=height+18;
    return l===i.lead?dot(x,y,5,paper,ink,2.4)+dot(x,y,2,accent):l.stage==='scrap'?
      path(`M${x-3} ${y-3}l6 6m0 -6l-6 6`,'none',red,2):line(x,y-4,x,y+2,accent,2.3);
  }).join('');
  return group(8,0,s,'class="graph"');
}
function tile(i,x,y,w,h,inside,r=0,fill=paper) {
  return group(x,y,box(0,0,w,h,fill,r)+inside+box(1,1,w-2,h-2,'transparent',r),
    `role="button" tabindex="0" data-incident="${list.indexOf(i)}" aria-label="${i.id} ${i.title} 상세"`);
}
function board(body,detail) {
  const root=document.querySelector('main');
  root.innerHTML='<svg viewBox="0 0 1920 1080" xmlns="http://www.w3.org/2000/svg">'+box(0,0,1920,1080,bg)+body+'</svg>';
  const modal=document.querySelector('dialog');
  function open(i){
    modal.showModal();
    modal.innerHTML=`<button aria-label="닫기">×</button><h2>${i.id}　${i.title}　${W.lead(i).d}</h2>
      <div class="report">${W.body(i)}</div>
      ${detail?'<svg class="extra" viewBox="0 0 940 210">'+detail(i)+'</svg>':''}
      <svg viewBox="0 0 940 260">${diagram(i,940,260)}</svg>
      <div class="stages">${DATA.stages.map(({key,label},j)=>'<b style="border-color:'+stages[j]+'">'+label+'　'+i.states[key]+'</b>').join('')}</div>
      <h3>사고 lot　${i.lots.length}건</h3>${W.table(i)}`;
    modal.querySelector('button').onclick=()=>modal.close();
    modal.scrollTop=0;
    modal.querySelector('button').focus();
  }
  root.addEventListener('click',e=>{
    const t=e.target.closest('[data-incident]');
    if(t) open(list[t.dataset.incident]);
  });
  root.addEventListener('keydown',e=>{
    if(e.target.hasAttribute('data-incident')&&['Enter',' '].includes(e.key)){
      e.preventDefault();
      open(list[e.target.dataset.incident]);
    }
  });
  modal.onclick=e=>{
    const r=modal.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom) modal.close();
  };
}
