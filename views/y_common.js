function plot({d,curve}){
  return curve(d.inc,accent,accent,1.2,.83)+curve(d.scrap,red,red,1,.94)+
    curve(d.good,good,'none',0,.1)+curve(d.good,'none',good,2);
}
const stageValues=i=>DATA.stages.map(s=>i.states[s.key]);
const total=ls=>ls.reduce((a,l)=>a+l.wf,0);
const share=(v,n)=>Math.round(v*100/n)+'%';
function palette(colors){
  colors.forEach((v,j)=>W.COL[DATA.stages[j].key]=stages[j]=v);
  [red,accent]=stages;
}
function amounts(i,w,y=0,size=13){
  return group(0,y,stageValues(i).map((v,j)=>group(w*j/6,0,
    dot(4,-4,4,stages[j])+txt(13,0,v,size,ink,700))).join(''));
}
function stackBar(i,w,h){
  let x=0;
  return stageValues(i).map((v,j)=>{
    const a=w*v/i.target;
    x+=a;
    return a?box(x-a,0,Math.max(1,a-1),h,stages[j],Math.min(3,h/3)):'';
  }).join('');
}
function summary(x,y,w,h){
  const dx=w/4,s=k.target/(k.target+k.good);
  let body=stat(0,0,0,dx-33,h)+stat(1,dx,0,dx-33,h);
  body+=group(dx*2,0,txt(0,15,'사고와 양호 물량',14,ink,700)+
    txt(0,h*.47,'사고   '+num(k.target),14,ink,600)+end(dx-33,h*.47,'양호   '+num(k.good),14,ink,600)+
    box(0,h*.57,(dx-33)*s-2,14,accent,3)+box((dx-33)*s,h*.57,(dx-33)*(1-s),14,good,3)+
    txt(0,h-4,(s*100).toFixed(1)+'%',17,ink,700)+end(dx-33,h-4,(100-s*100).toFixed(1)+'%',17,ink,700));
  body+=stat(3,dx*3,0,dx-17,h);
  return group(x,y,body);
}
function shortInfo(i,w) {
  const c=W.counts(i);
  return txt(0,14,i.id+'   '+i.product,14,muted,600)+end(w,14,W.lead(i).d,17,W.lead(i).soon?red:ink,700)+
    txt(0,39,i.title,17,ink,700)+end(w,39,i.target+'장',14,ink,700)+
    txt(0,61,i.lead.lotid,13,muted,600)+end(w,61,'HOLD '+c.hold+'    P1 '+c.p1,13,muted,600);
}
function chip(x,y,label,fill,color,w=72){
  return group(x,y,box(0,0,w,26,fill,13)+mid(w/2,18,label,13,color,700));
}
function render(page,detail){
  board(page);
  if(!detail)return;
  const root=document.querySelector('main');
  function expand(e){
    const t=e.target.closest('[data-incident]'), modal=document.querySelector('dialog');
    if(!t||!modal.open||modal.querySelector('.extra'))return;
    modal.querySelector('svg').insertAdjacentHTML('beforebegin',
      '<svg class="extra" viewBox="0 0 940 210">'+detail(list[t.dataset.incident])+'</svg>');
  }
  root.addEventListener('click',expand);
  root.addEventListener('keydown',expand);
}
