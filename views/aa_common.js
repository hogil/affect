// Shared annotations for the AA dashboards. Coordinates are in 1920 × 1080 design units.
const ranked=fn=>list.slice().sort((a,b)=>fn(b)-fn(a));
const sumW=ls=>ls.reduce((v,l)=>v+l.wf,0);
const after=i=>i.target-i.scrap-i.states.fabin;
const percent=f=>(100*f).toFixed(1)+'%';
const values=i=>DATA.stages.map(s=>i.states[s.key]);
function counts(i,w,y=0){
  return group(0,y,values(i).map((v,j)=>group(w*j/6,0,
    box(0,-9,7,10,stages[j],2)+txt(11,1,v,13,ink,700))).join(''));
}
function stripBar(i,w,h){
  let x=0;
  return values(i).map((v,j)=>{
    const len=w*v/i.target;
    x+=len;
    return v?box(x-len,0,Math.max(1,len-1),h,stages[j],1.4):'';
  }).join('');
}
function density(i,w,h){
  const d=Wave.compute(i,{n:121});
  const curve=(arr,fill,stroke,sw=2,alpha=1)=>path((fill==='none'?Wave.linePath:Wave.areaPath)(d.xs,arr,0,w,0,h,d.max),fill,stroke,sw,alpha);
  return {d,curve};
}
function waveOverlay(d,curve){
  return curve(d.scrap,red,red,1,.91)+curve(d.good,good,'none',0,.08)+curve(d.good,'none',good,2.1);
}
// A marked incident in a shared plot opens the same report as its row.
function linked(i,shape){
  return group(0,0,shape,'data-ref="'+list.indexOf(i)+'" style="cursor:pointer"');
}
function linkedBoard(svg){
  board(svg);
  document.querySelectorAll('[data-ref]').forEach(el=>{
    const row=document.querySelector('[data-incident="'+el.dataset.ref+'"]');
    el.onclick=()=>row.dispatchEvent(new MouseEvent('click',{bubbles:true}));
    for(const node of [el,row]) {
      node.addEventListener('pointerenter',()=>{el.style.filter='drop-shadow(0 0 3px '+accent+')';row.style.filter=el.style.filter});
      node.addEventListener('pointerleave',()=>{el.style.filter='';row.style.filter=''});
    }
  });
}
function quickKpis(x,y,width){
  const d=width/7;
  return group(x,y,measures.map(([name,value],n)=>group(d*n,0,
    txt(0,13,name,13,muted,600)+txt(0,48,num(value),29,n===3?red:ink,700))).join(''));
}
function caption(x,y,title,info){
  return txt(x,y,title,32,ink,700)+txt(x,y+32,info,15,muted,600);
}
