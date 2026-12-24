// m01~m04 공용: affect1 골격 위에 R02(비중 링·lot 카운트다운)와 R06(단계 트래커) 그래픽을 얹는다.
const C=Object.fromEntries(stages.map(({key},j)=>[key,colors[j]]));
const FLOW=['fabin','fabout','eds','pkg','ship'];
const NAME=Object.fromEntries(stages.map(s=>[s.key,s.label]));
const ORDERS=[['임박순',i=>-firstDay(i)],['사고 물량순',i=>i.target],['HOLD 많은 순',hold],['사고 번호순',()=>0]];
const near=i=>firstDay(i)<=3;
const share=i=>Math.round(100*i.target/total(i))+'%';
const within=(i,d)=>sum(fab(i).filter(l=>l.etaDays<=d),l=>l.wf);
const lotsOn=(i,d)=>fab(i).filter(l=>l.etaDays===d).sort((a,b)=>b.wf-a.wf);
const lotTip=l=>`<title>${l.lotid} · ${l.wf}장 · D-${l.etaDays} (${l.fabOut}) · ${l.status} · ${l.prio}</title>`;
const txt=(x,y,v,{c='var(--muted)',s=13,a='middle',w=400}={})=>
  `<text x="${x}" y="${y}" text-anchor="${a}" font-size="${s}" font-weight="${w}" fill="${c}">${v}</text>`;
const MAXDAY=Math.max(...cases.map(lastDay));
const DAYMAX=Math.max(...cases.flatMap(i=>Array.from({length:MAXDAY},(_,d)=>sum(lotsOn(i,d+1),l=>l.wf))));

// R02: 사고 비중 링
function ring(i,size=92,width=11){
  const r=50-width/2;
  return `<svg class="ring" style="width:${size}px" viewBox="0 0 100 100" role="img" aria-label="사고 비중 ${share(i)}">
    <g fill="none" stroke-width="${width}" transform="rotate(-90 50 50)"><circle cx="50" cy="50" r="${r}" stroke="var(--track)"/>
    <circle cx="50" cy="50" r="${r}" stroke="var(--ring)" pathLength="100" stroke-dasharray="${100*i.target/total(i)} 100"/></g>
    ${txt(50,58,share(i),{c:'var(--fg)',s:24,w:700})}</svg>`;
}
// R02: 일자별 lot 점. 점 면적 = wafer(전 사고 같은 눈금), 속이 빈 점 = HOLD
function dots(i,{x,base,r,sums=true}){
  return Array.from({length:MAXDAY},(_,n)=>{
    const d=n+1,lots=lotsOn(i,d);
    if(!lots.length)return '';
    let y=base;
    const c=d<=3?'var(--near)':'var(--lot)';
    const marks=lots.map(l=>{
      const q=r*Math.sqrt(l.wf/25);y-=q*2+1.5;
      const held=l.status==='HOLD';
      return `<circle cx="${x(d)}" cy="${y+q}" r="${held?q-1:q}" fill="${held?'var(--panel)':c}" stroke="${c}" stroke-width="${held?2:0}">${lotTip(l)}</circle>`;
    }).join('');
    return marks+(sums?txt(x(d),y-4,sum(lots,l=>l.wf),{c:d<=3?'var(--near)':'var(--fg)',s:12.5,w:600}):'');
  }).join('');
}
function countdown(i,h=134){
  const x=d=>12+d*18.4,base=h-24;
  return chart(326,h,'FAB Out까지 남은 일수별 lot',`
    <rect x="4" y="2" width="${x(3.5)-4}" height="${base-2}" rx="4" fill="var(--zone)"/>
    ${txt(10,16,'3일 내',{a:'start',c:'var(--near)',s:12.5,w:600})}
    <path d="M4 ${base}H322" stroke="var(--axis)"/>
    ${[0,5,10,15].map(d=>`<path d="M${x(d)} ${base}v5" stroke="var(--axis)"/>${txt(x(d),h-4,d?'D-'+d:'오늘')}`).join('')}
    ${dots(i,{x,base:base-2,r:8})}`);
}
// 파형 아래 lot 점. 시안에서 바꿔 쓸 수 있다.
function lotMarks(i,x,base){
  const placed=[];
  return i.lots.filter(l=>l.prog<i.fabOut).sort((a,b)=>a.prog-b.prog).map(l=>{
    const px=x(l.prog),py=[base+18,base+9,base+27].find(y=>placed.every(([a,b])=>Math.hypot(px-a,y-b)>8.5))??base+18;
    placed.push([px,py]);
    return `<g transform="translate(${px} ${py})"><title>${l.lotid} · ${l.wf}장 · 진행도 ${l.prog}</title>${l.stage==='scrap'
      ?`<path d="M-3 -3L3 3M-3 3L3 -3" stroke="${C.scrap}" stroke-width="2.2"/>`:'<circle r="3.6" fill="var(--wave0)"/>'}
      ${l===i.lead?'<circle r="6.6" fill="none" stroke="var(--fg)" stroke-width="1.6"/>':''}</g>`;
  }).join('');
}
// affect1: 공정 진행도 밀도 파형
function density(i,prefix='',h=150){
  const base=h-60,step=i.fabOut/160;
  const curve=lots=>Array.from({length:161},(_,n)=>sum(lots,l=>l.wf*Math.exp(-.5*((l.prog-n*step)/(step*8))**2)));
  const sets=[curve(fab(i)),curve(i.goodLots.filter(l=>l.prog<i.fabOut))],peak=Math.max(...sets.flat());
  const x=p=>8+310*p/i.fabOut;
  const waves=sets.map((v,j)=>{
    const line=v.map((q,n)=>(n?'L':'M')+x(n*step).toFixed(1)+' '+(base-(base-12)*q/peak).toFixed(1)).join('');
    const id=prefix+i.id+'-'+j,ink=`var(--wave${j})`;
    return `<defs><linearGradient id="${id}" x2="0" y2="1"><stop style="stop-color:${ink};stop-opacity:${j?.36:.8}"/>
      <stop offset="1" style="stop-color:${ink};stop-opacity:${j?.03:.18}"/></linearGradient></defs>
      <path d="${line}V${base}H8Z" fill="url(#${id})"/><path d="${line}" fill="none" stroke="${ink}" stroke-width="2.2"/>`;
  }).join('');
  return chart(326,h,'진행도별 사고와 양호 물량 분포',`
    ${[0,1,2,3,4].map(n=>{const p=n*i.fabOut/4;return `<path d="M${x(p)} 6V${h-24}" stroke="var(--axis)" stroke-opacity="${n===4?1:.45}" stroke-dasharray="${n===4?0:'3 5'}"/>${txt(x(p),h-5,p)}`}).join('')}
    <path d="M8 ${base}H318" stroke="var(--axis)"/>${waves}
    <path d="M${x(i.lead.prog)} 8V${base+8}" stroke="var(--fg)" stroke-dasharray="4 3"/>${lotMarks(i,x,base)}`);
}
// R06: 단계 트래커. 원 면적 = wafer(전 사고 같은 눈금), 선 위 숫자 = 다음 단계로 넘어간 누적 물량
function tracker(i,{w=326,h=84,gap=54,x0=28,k=1.3,min=12,cy=30,names=true,flow=false,fs=13,thick=45,ns=12.5,show=v=>v,states=i.states}={}){
  const x=n=>x0+n*gap,sx=w-24;
  const R=v=>Math.max(min,k*Math.sqrt(v));
  const passed=n=>sum(FLOW.slice(n+1),s=>states[s]);
  const links=FLOW.slice(0,-1).map((s,n)=>{
    const v=passed(n);
    const a=x(n)+(states[s]?R(states[s]):min*.8),b=x(n+1)-(states[FLOW[n+1]]?R(states[FLOW[n+1]]):min*.8);
    return `<path d="M${a} ${cy}H${b}" stroke="${v?'var(--link)':'var(--axis)'}" stroke-width="${v?Math.max(2,v/thick):1.4}" stroke-dasharray="${v?0:'2 4'}"/>
      ${flow&&v?txt((a+b)/2,cy-8,v,{s:12.5}):''}`;
  }).join('');
  const nodes=FLOW.map((s,n)=>{
    const v=states[s];
    return `<g><title>${NAME[s]} ${v}장 (${pct(v,i.target)})</title>${v
      ?`<circle cx="${x(n)}" cy="${cy}" r="${R(v)}" fill="${C[s]}"/>${txt(x(n),cy+fs*.36,show(v),{c:s==='fabout'?'#1b1400':'#fff',s:fs,w:700})}`
      :`<circle cx="${x(n)}" cy="${cy}" r="${min*.8}" fill="none" stroke="${passed(n)?C[s]:'var(--axis)'}" stroke-width="1.5" stroke-dasharray="${passed(n)?0:'2 3'}"/>
        ${passed(n)?`<path d="M${x(n)-4} ${cy}l3 3.5l5 -7" fill="none" stroke="${C[s]}" stroke-width="2"/>`:''}`}
      ${names?txt(x(n),h-5,NAME[s],{s:ns}):''}</g>`;
  }).join('');
  const v=states.scrap,q=R(v);
  return chart(w,h,'단계별 현재 위치',`${links}${nodes}
    <path d="M${(x(4)+sx)/2+1} ${cy-20}V${cy+20}" stroke="var(--axis)" stroke-dasharray="2 4"/>
    <g><title>Scrap ${v}장</title>${v?`<rect x="${sx-q}" y="${cy-q}" width="${q*2}" height="${q*2}" rx="4" fill="${C.scrap}"/>`:''}
    ${txt(sx,cy+fs*.36,show(v),{c:v?'#fff':'var(--muted)',s:fs,w:700})}${names?txt(sx,h-5,'Scrap',{s:ns}):''}</g>`);
}
// affect1: 파형 위에서 진행도 구간별 물량 읽기
function readInterval(target,i,n){
  const step=i.fabOut/10,count=lots=>sum(lots.filter(l=>l.prog>=n*step&&l.prog<(n+1)*step),l=>l.wf);
  target.style.setProperty('--slice',(8+31*n)/326*100+'%');
  target.querySelector('.interval').innerHTML=`<span>진행도 ${n*step}–${(n+1)*step}</span><b>사고 ${count(fab(i))}장</b><b>양호 ${count(i.goodLots)}장</b>`;
}
function sliceAt(e,plot){
  const r=plot.getBoundingClientRect();
  return Math.max(0,Math.min(9,Math.floor(((e.clientX-r.left)/r.width*326-8)/31)));
}
main.addEventListener('pointermove',e=>{
  const figure=main.dataset.mode==='0'&&e.target.closest('.visual');
  if(!figure)return;
  const card=figure.closest('[data-id]');
  readInterval(card,cases.find(i=>i.id===card.dataset.id),sliceAt(e,figure));
  card.dataset.bin=1;
});

const WAVE={label:'공정 분포',wave:true,plot:density,note:'가로축 공정 진행도 · DRAM 0–40 / Flash 0–80'};
const LOTS={label:'FAB Out 카운트다운',plot:i=>countdown(i),note:'점 1개 = lot, 크기 = 장수, 위 숫자 = 그날 도착 물량'};
const lotKey=()=>legend([['lot','var(--lot)'],['3일 내','var(--near)']])+'<span class="holdkey"><i></i>HOLD</span>';
let lotNote='× 폐기　◎ 선두 lot';
const waveKey=()=>legend([['FAB 내 사고','var(--wave0)'],['양호','var(--wave1)']])+`<small>${lotNote}</small>`;

let spec,view;
function render(){
  const order=ORDERS[main.querySelector('.orders [aria-pressed=true]').dataset.order][1];
  main.dataset.mode=view?.wave?'0':'plot';
  const rows=selectedCases(order);
  const explain=main.querySelector('.explain');
  if(view)explain.innerHTML=(view.wave?waveKey():lotKey())+`<small>${view.note}</small>`;
  spec.before?.(rows);
  main.querySelector('.cases').innerHTML=rows.map(i=>incident(i,spec.card(i))).join('');
}
function press(group,b){
  group.querySelector('[aria-pressed=true]').setAttribute('aria-pressed',false);
  b.setAttribute('aria-pressed',true);
}
function mount(options){
  spec=options;view=spec.views?.[0];
  main.innerHTML=`${overview('품질 사고 현황')}
    <div class="between key">
      ${spec.views?`<div class="switch views" role="group" aria-label="그래픽 선택">${spec.views.map((v,n)=>`<button data-view="${n}" aria-pressed="${!n}">${v.label}</button>`).join('')}</div>`:''}
      <div class="explain flex">${spec.explain??''}</div>
      <div class="switch orders" role="group" aria-label="사고 정렬">${ORDERS.map(([l],n)=>`<button data-order="${n}" aria-pressed="${!n}">${l}</button>`).join('')}</div>
    </div>${spec.head??''}<div class="cases"></div>
    <footer class="between">${spec.foot??stageKey()}<span>${spec.tip}</span></footer>`;
  main.querySelectorAll('.switch').forEach(g=>g.addEventListener('click',e=>{
    const b=e.target.closest('button');
    if(!b)return;
    press(g,b);
    if(b.dataset.view)view=spec.views[b.dataset.view];
    render();
  }));
  bindFamilies(render);
  render();
}
// 상세 모달 왼쪽 그래픽
function showPlot(target,i,bin){
  target.hidden=false;
  const wave=view?.wave;
  target.innerHTML=`<strong>${wave?'공정 분포':'FAB Out 카운트다운'}</strong>
    <div class="visual">${wave?density(i,'detail-',176):countdown(i,150)}</div>
    ${wave?'<div class="interval"></div><input type="range" min="0" max="9" aria-label="공정 진행도 구간">':`<div class="flex">${lotKey()}</div>`}
    <strong>단계별 현재 위치</strong>${tracker(i,{flow:false})}`;
  if(!wave)return;
  const slider=target.querySelector('input'),figure=target.querySelector('.visual');
  const select=n=>{slider.value=n;readInterval(target,i,Number(n))};
  select(bin??Math.min(9,Math.floor(i.lead.prog/i.fabOut*10)));
  figure.onpointermove=e=>select(sliceAt(e,figure));
  slider.oninput=()=>select(slider.value);
}
