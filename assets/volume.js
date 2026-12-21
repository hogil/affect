// Weight each lot by its wafer count. Both curves share a scale inside the incident.
function densityPlot(i,prefix=''){
  const width=310,base=124,step=i.fabOut/160;
  const active=fab(i),good=i.goodLots.filter(l=>l.prog<i.fabOut);
  const curve=lots=>Array.from({length:161},(_,n)=>
    sum(lots,l=>l.wf*Math.exp(-.5*((l.prog-n*step)/(step*8))**2)));
  const a=curve(active),b=curve(good),peak=Math.max(...a,...b);
  const x=p=>8+width*p/i.fabOut;
  const y=v=>base-108*v/peak;
  const paths=[a,b].map((values,j)=>{
    const line=values.map((v,n)=>(n?'L':'M')+x(n*step).toFixed(1)+' '+y(v).toFixed(1)).join('');
    const name=prefix+i.id+'-'+j;
    const ink=j?'#59f4e2':'#ffd072';
    return `<defs><linearGradient id="${name}" x2="0" y2="1">
      <stop stop-color="${ink}" stop-opacity="${j ? .42 : 1}"/>
      <stop offset="1" stop-color="${j?'#0de8d2':'#ff8251'}" stop-opacity="${j ? .04 : .34}"/>
      </linearGradient></defs>
      <path d="${line}V${base}H8Z" fill="url(#${name})"/>
      <path d="${line}" fill="none" stroke="${ink}" stroke-width="2.4"/>`;
  }).join('');
  const grid=[0,1,2,3,4].map(n=>{
    const p=n*i.fabOut/4;
    return `<path d="M${x(p)} 8V154" stroke="${n===4?'#adc6da':'#34526b'}" stroke-dasharray="${n===4?'0':'3 5'}"/>
      <text x="${x(p)}" y="177" text-anchor="middle" fill="#b2cada" font-size="14">${p}</text>`;
  }).join('');
  const placed=[];
  const dots=i.lots.filter(l=>l.prog<i.fabOut).sort((a,b)=>a.prog-b.prog).map(l=>{
    const px=x(l.prog);
    const py=[142,132,152,121].find(y=>placed.every(([a,b])=>Math.hypot(px-a,y-b)>9));
    placed.push([px,py]);
    const mark=l.stage==='scrap'?'<path d="M-3 -3L3 3M-3 3L3 -3" stroke="#ff8791" stroke-width="2.4"/>':
      '<circle r="3.8" fill="#ffd072" stroke="#112b43"/>';
    return `<g transform="translate(${px},${py})"><title>${l.lotid} · ${l.wf}장 · 진행도 ${l.prog}</title>${mark}
      ${l===i.lead?'<circle r="7" stroke="white" stroke-width="1.8" fill="none"/>':''}</g>`;
  }).join('');
  const lead=x(i.lead.prog);
  return chart(326,184,'FAB 내 사고와 양호 물량 분포, 선두 진행도 '+i.lead.prog,`
    ${grid}<path d="M8 124H318" stroke="#597187"/>${paths}
    <path d="M${lead} 10V135" stroke="#fff" stroke-width="1.25" stroke-dasharray="4 3"/>
    ${dots}`);
}

const statuses=[['RUN','#57d9bd'],['WAIT','#ffca67'],['HOLD','#ff807a']];
const days=Array.from({length:16},(_,j)=>j+1);
const onDay=(i,d)=>fab(i).filter(l=>l.etaDays===d);
const dailyMax=Math.max(...cases.flatMap(i=>days.map(d=>sum(onDay(i,d),l=>l.wf))));
function daily(i){
  const bars=days.map(d=>{
    const lots=onDay(i,d),x=4+(d-1)*20;
    let top=153;
    const parts=statuses.map(([key,c])=>{
      const count=sum(lots.filter(l=>l.status===key),l=>l.wf);
      const h=count*122/dailyMax;
      top-=h;
      return h?`<rect x="${x}" y="${top}" width="15" height="${h}" fill="${c}"><title>${d}일 후 · ${key} ${count}장</title></rect>`:'';
    }).join('');
    return `<rect x="${x}" y="31" width="15" height="122" fill="#203f58" rx="2"/>${parts}
      ${lots.length?`<text x="${x+7.5}" y="${top-6}" fill="#fff" font-weight="bold">${sum(lots,l=>l.wf)}</text>`:''}
      <text x="${x+7.5}" y="175" fill="${d<=3?'#ffce76':'#b1c7da'}">${d}</text>`;
  }).join('');
  return chart(326,184,'도착 예정일별 가동 상태 및 물량',`<g text-anchor="middle" font-size="14">${bars}</g>`);
}

function composition(i){
  let angle=0;
  const parts=stages.map(({label,key},n)=>{
    const v=i.states[key],length=100*v/i.target,start=angle;
    angle+=length;
    const row=n*27+26;
    return `${v?`<circle cx="81" cy="92" r="61" fill="none" stroke="${colors[n]}" stroke-width="29" pathLength="100"
      stroke-dasharray="${length} 100" stroke-dashoffset="${-start}" transform="rotate(-90 81 92)"><title>${label} · ${v}장</title></circle>`:''}
      <circle cx="183" cy="${row-5}" r="5" fill="${colors[n]}"/>
      <text x="198" y="${row}" fill="#c9d9e9">${label}</text>
      <text x="320" y="${row}" fill="${v?'#fff':'#90a6b9'}" text-anchor="end" font-weight="600">${v}</text>`;
  }).join('');
  return chart(326,184,'공정 단계별 물량 비중',`<g font-size="17">${parts}</g>
    <g text-anchor="middle"><text x="81" y="86" font-size="14" fill="#c0cfdd">잔여 위험</text>
    <text x="81" y="114" font-size="27" font-weight="700" fill="#fff">${i.risk}</text></g>`);
}

const views=[
  {label:'공정 분포',plot:densityPlot,icon:'M1 16C6 16 6 4 10 4S14 16 21 9',key:legend([['FAB 내 사고','#ffd072'],['양호','#59f4e2'],['폐기 ×','#ff8791'],['선두 ◎','#fff']]),
    note:'진행도에 따른 물량 밀도　·　DRAM 0–40 / Flash 0–80'},
  {label:'도착 물량',plot:daily,icon:'M4 17V11M11 17V3M18 17V7',key:legend(statuses),
    note:'가로축은 FAB Out까지 남은 일수, 막대는 당일 예정 물량입니다.'},
  {label:'단계 구성',plot:composition,icon:'M12 2A8 8 0 1 0 20 10H12ZM15 2V7H20A7 7 0 0 0 15 2Z',key:stageKey(),
    note:'고리 한 바퀴는 사고 물량의 100%입니다.'}
];
const orders=[['사고 번호순',()=>0],['첫 도착 빠른 순',i=>-firstDay(i)],['잔여 위험 많은 순',i=>i.risk],['HOLD 많은 순',hold]];
function panel(i,view){
  const imminent=firstDay(i)<=3;
  const dueSoon=sum(fab(i).filter(l=>l.etaDays<=3),l=>l.wf);
  return incident(i,`<span class="between">${identity(i)}
      <span class="eta ${imminent?'near':''}">첫 도착<b>D-${firstDay(i)}</b></span></span>
    <span class="between qty">사고 <b>${i.target}</b> / 제품 총 ${total(i)}장<em>${pct(i.target,total(i))}</em></span>
    <span class="visual">${view.plot(i)}</span>${view.plot===densityPlot?'<span class="interval"></span>':''}
    <span class="between stages"><span>FAB In <b>${i.states.fabin}</b></span><span>Out 이후 <b>${post(i)}</b></span><span>폐기 <b>${i.scrap}</b></span></span>
    ${strip(i)}
    <span class="between lower"><span>3일 내 <b class="${imminent?'urgent':''}">${dueSoon}장</b></span>
    <span>HOLD <b class="${hold(i)?'held':''}">${hold(i)}</b>　P1 <b>${priority(i)}</b></span></span>`);
}
// Each segment covers a half-open interval before the FAB Out boundary.
function interval(i,n){
  const step=i.fabOut/10,low=n*step,high=low+step;
  const count=lots=>sum(lots.filter(l=>l.prog>=low&&l.prog<high),l=>l.wf);
  return {low,high,active:count(fab(i)),good:count(i.goodLots)};
}
function readInterval(target,i,n){
  const {low,high,active,good}=interval(i,n);
  target.style.setProperty('--slice',(8+31*n)/326*100+'%');
  const note=target.querySelector('.interval');
  note.innerHTML=`<span>진행도 ${low}–${high}</span> <b>사고 ${active}장</b> <b>양호 ${good}장</b>`;
}
function sliceAt(event,plot){
  const rect=plot.getBoundingClientRect();
  const offset=(event.clientX-rect.left)/rect.width;
  return Math.max(0,Math.min(9,Math.floor((offset*326-8)/31)));
}

function showPlot(target,i,bin){
  const view=views[main.dataset.mode];
  const wave=view.plot===densityPlot;
  target.hidden=false;
  target.innerHTML=`<div class="between"><strong>${view.label}</strong><small>${i.product}　·　${i.line}</small></div>
    <div class="visual">${view.plot(i,'detail-')}</div>
    ${wave?`<div class="interval" aria-live="polite"></div>
      <input type="range" min="0" max="9" step="1" aria-label="공정 진행도 구간">`:`<small>${view.note}</small>`}
    ${view.key}`;
  if(!wave)return;
  const slider=target.querySelector('input'),figure=target.querySelector('.visual');
  function select(n){
    slider.value=n;
    readInterval(target,i,n);
    slider.setAttribute('aria-valuetext',target.querySelector('.interval').textContent);
  }
  const counts=Array.from({length:10},(_,n)=>interval(i,n).active);
  select(bin??counts.indexOf(Math.max(...counts)));
  figure.addEventListener('pointermove',e=>select(sliceAt(e,figure)));
  figure.addEventListener('pointerdown',e=>select(sliceAt(e,figure)));
  slider.addEventListener('input',()=>select(Number(slider.value)));
}

main.innerHTML=`<header class="between"><div><h1>사고별 물량 분석</h1><small>품질 사고 ${cases.length}건　·　${date} 기준　·　샘플 데이터</small></div>
  ${metrics([['제품 총 물량',fmt(sum(cases,total))+'장'],['사고 물량',fmt(totals.target)+'장'],['FAB In',fmt(sum(cases,i=>i.states.fabin))+'장'],['HOLD',totals.holdLots+' lot'],['3일 내 첫 도착',cases.filter(i=>firstDay(i)<=3).length+'건']])}</header>
  <div class="between key">
    <div class="switch" role="group" aria-label="그래픽 선택">${views.map(({label,icon},n)=>`<button data-mode="${n}" aria-pressed="${n===0}"><svg aria-hidden="true" viewBox="0 0 22 20"><path d="${icon}" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" fill="none"/></svg>${label}</button>`).join('')}</div>
    <div class="explain flex"></div>
    <select aria-label="사고 정렬">${orders.map(([label])=>`<option>${label}</option>`).join('')}</select>
  </div>
  <div class="sea"></div>
  <footer class="between">${stageKey()}<span>막대는 사고 물량의 단계별 비중입니다.　사고를 선택하면 그래픽과 lot 내역을 확대해 볼 수 있습니다.</span></footer>`;

const orderBy=main.querySelector('select');
function renderPanels(){
  main.dataset.mode=main.querySelector('[aria-pressed=true]').dataset.mode;
  const view=views[main.dataset.mode];
  main.querySelector('.explain').innerHTML=view.key+'<small>'+view.note+'</small>';
  main.querySelector('.sea').innerHTML=sorted(orders[orderBy.selectedIndex][1]).map(i=>panel(i,view)).join('');
}
main.querySelector('.switch').addEventListener('click',e=>{
  const next=e.target.closest('button');
  if(!next)return;
  main.querySelector('[aria-pressed=true]').setAttribute('aria-pressed',false);
  next.setAttribute('aria-pressed',true);
  renderPanels();
});
orderBy.addEventListener('change',renderPanels);
main.addEventListener('pointermove',e=>{
  if(main.dataset.mode!=='0'||e.pointerType==='touch')return;
  const figure=e.target.closest('.visual');
  if(!figure)return;
  const card=figure.closest('[data-id]');
  const n=sliceAt(e,figure);
  if(Number(card.dataset.bin)===n)return;
  card.dataset.bin=n;
  readInterval(card,cases.find(i=>i.id===card.dataset.id),n);
});
renderPanels();
