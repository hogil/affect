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
    const ink=j?'var(--good,#59f4e2)':'var(--incident,#ffd072)';
    return `<defs><linearGradient id="${name}" x2="0" y2="1">
      <stop stop-color="${ink}" stop-opacity="${j ? .42 : 1}"/>
      <stop offset="1" stop-color="${j?'var(--good-base,#0de8d2)':'var(--incident-base,#ff8251)'}" stop-opacity="${j ? .04 : .34}"/>
      </linearGradient></defs>
      <path d="${line}V${base}H8Z" fill="url(#${name})"/>
      <path d="${line}" fill="none" stroke="${ink}" stroke-width="2.4"/>`;
  }).join('');
  const grid=[0,1,2,3,4].map(n=>{
    const p=n*i.fabOut/4;
    return `<path d="M${x(p)} 8V154" stroke="${n===4?'var(--edge,#adc6da)':'var(--grid,#34526b)'}" stroke-dasharray="${n===4?'0':'3 5'}"/>
      <text x="${x(p)}" y="177" text-anchor="middle" fill="var(--tick,#b2cada)" font-size="14">${p}</text>`;
  }).join('');
  const placed=[];
  const dots=i.lots.filter(l=>l.prog<i.fabOut).sort((a,b)=>a.prog-b.prog).map(l=>{
    const px=x(l.prog);
    const py=[142,132,152,121].find(y=>placed.every(([a,b])=>Math.hypot(px-a,y-b)>9));
    placed.push([px,py]);
    const mark=l.stage==='scrap'?'<path d="M-3 -3L3 3M-3 3L3 -3" stroke="var(--scrap,#ff8791)" stroke-width="2.4"/>':
      '<circle r="3.8" fill="var(--incident,#ffd072)" stroke="var(--panel,#112b43)"/>';
    return `<g transform="translate(${px},${py})"><title>${l.lotid} · ${l.wf}장 · 진행도 ${l.prog}</title>${mark}
      ${l===i.lead?'<circle r="7" stroke="var(--lead,white)" stroke-width="1.8" fill="none"/>':''}</g>`;
  }).join('');
  const lead=x(i.lead.prog);
  return chart(326,184,'FAB 내 사고와 양호 물량 분포, 선두 진행도 '+i.lead.prog,`
    ${grid}<path d="M8 124H318" stroke="var(--axis,#597187)"/>${paths}
    <path d="M${lead} 10V135" stroke="var(--lead,#fff)" stroke-width="1.25" stroke-dasharray="4 3"/>
    ${dots}`);
}

const statuses=[['RUN','var(--run,#57d9bd)'],['WAIT','var(--wait,#ffca67)'],['HOLD','var(--hold,#ff807a)']];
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
    return `<rect x="${x}" y="31" width="15" height="122" fill="var(--empty,#203f58)" rx="2"/>${parts}
      ${lots.length?`<text x="${x+7.5}" y="${top-6}" fill="var(--fg)" font-weight="bold">${sum(lots,l=>l.wf)}</text>`:''}
      <text x="${x+7.5}" y="175" fill="${d<=3?'var(--soon,#ffce76)':'var(--tick,#b1c7da)'}">${d}</text>`;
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
      <text x="198" y="${row}" fill="var(--tick,#c9d9e9)">${label}</text>
      <text x="320" y="${row}" fill="${v?'var(--fg)':'var(--subtle,#90a6b9)'}" text-anchor="end" font-weight="600">${v}</text>`;
  }).join('');
  return chart(326,184,'공정 단계별 물량 비중',`<g font-size="17">${parts}</g>
    <g text-anchor="middle"><text x="81" y="86" font-size="14" fill="var(--tick,#c0cfdd)">잔여 위험</text>
    <text x="81" y="114" font-size="27" font-weight="700" fill="var(--fg)">${i.risk}</text></g>`);
}

const views=[
  {label:'공정 분포',plot:densityPlot,icon:'M1 16C6 16 6 4 10 4S14 16 21 9',key:legend([['FAB 내 사고','var(--incident,#ffd072)'],['양호','var(--good,#59f4e2)'],['폐기 ×','var(--scrap,#ff8791)'],['선두 ◎','var(--lead,#fff)']]),
    note:'진행도에 따른 물량 밀도　·　DRAM 0–40 / Flash 0–80'},
  {label:'도착 물량',plot:daily,icon:'M4 17V11M11 17V3M18 17V7',key:legend(statuses),
    note:'가로축은 FAB Out까지 남은 일수, 막대는 당일 예정 물량입니다.'},
  {label:'단계 구성',plot:composition,icon:'M12 2A8 8 0 1 0 20 10H12ZM15 2V7H20A7 7 0 0 0 15 2Z',key:stageKey(),
    note:'고리 한 바퀴는 사고 물량의 100%입니다.'}
];
const orders=[['사고 번호순',()=>0],['첫 도착 빠른 순',i=>-firstDay(i)],['잔여 위험 많은 순',i=>i.risk],['HOLD 많은 순',hold]];
// R06 separates discarded wafers from the five production stages.
function stageTracker(i){
  const steps=stages.slice(1);
  const counts=steps.map(s=>i.states[s.key]);
  const peak=Math.max(...counts);
  const center=n=>25+n*54;
  let links='',nodes='';
  steps.forEach(({label},n)=>{
    const x=center(n),value=counts[n];
    const through=sum(counts.slice(n),v=>v);
    if(n){
      const stroke=through?`stroke="#a7d7b7" stroke-width="${2+through/i.target*10}"`:
        'stroke="#d1d5db" stroke-width="1.5" stroke-dasharray="3 3"';
      links+=`<path d="M${x-54} 23H${x}" ${stroke}/>`;
    }
    const r=value?Math.max(value>=100?16:12,20*Math.sqrt(value/300)):9;
    const hot=value>0&&value===peak;
    const fill=hot?'#15803d':value?'#dcfce7':'#fff';
    nodes+=`<g transform="translate(${x} 23)"><title>${label} ${value}장</title>
      ${hot?`<circle r="${r+2.5}" fill="#bbf7d0"/>`:''}
      <circle r="${r}" fill="${fill}" stroke="${through?'#16a34a':'#d1d5db'}" stroke-width="1.5"/>
      ${value?`<text y="5" fill="${hot?'#fff':'#166534'}" font-weight="700">${value}</text>`:
        through?'<path d="M-4 0l3 3 5-6" stroke="#15803d" fill="none" stroke-width="1.8"/>':''}
      <text y="37">${label}</text></g>`;
  });
  return `<span class="flow">${chart(326,64,'단계별 물량 (장)',`
    <g text-anchor="middle" font-size="13" fill="#4b5563">${links}${nodes}
      <path d="M268 3V61" stroke="#d1d5db" stroke-dasharray="3 3"/>
      <rect x="282" y="8" width="32" height="30" rx="5" fill="${i.scrap?'#4b5563':'#fff'}" stroke="#d1d5db"/>
      <text x="298" y="28" fill="${i.scrap?'white':'#4b5563'}" font-weight="700">${i.scrap}</text>
      <text x="298" y="60">폐기</text></g>`)}</span>`;
}

function panel(i,view){
  const imminent=firstDay(i)<=3;
  const dueSoon=sum(fab(i).filter(l=>l.etaDays<=3),l=>l.wf);
  return incident(i,`<span class="between">${identity(i)}
      <span class="eta ${imminent?'near':''}">첫 도착<b>D-${firstDay(i)}</b></span></span>
    <span class="between qty">사고 <b>${i.target}</b> / 제품 총 ${total(i)}장<em>${pct(i.target,total(i))}</em></span>
    <span class="visual">${view.plot(i)}</span>${view.plot===densityPlot?'<span class="interval"></span>':''}
    ${isR06?stageTracker(i):`<span class="between stages"><span>FAB In <b>${i.states.fabin}</b></span><span>Out 이후 <b>${post(i)}</b></span><span>폐기 <b>${i.scrap}</b></span></span>
    ${strip(i)}`}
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

main.innerHTML=`${overview("사고별 물량 분석")}
  <div class="between key">
    <div class="switch" role="group" aria-label="그래픽 선택">${views.map(({label,icon},n)=>`<button data-mode="${n}" aria-pressed="${n===0}"><svg aria-hidden="true" viewBox="0 0 22 20"><path d="${icon}" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" fill="none"/></svg>${label}</button>`).join('')}</div>
    <div class="explain flex"></div>
    <select aria-label="사고 정렬">${orders.map(([label])=>`<option>${label}</option>`).join('')}</select>
  </div>
  <div class="sea"></div>
  <footer class="between">${isR06?
    legend([['물량이 가장 많은 단계','#15803d'],['물량이 남은 단계','#dcfce7'],['폐기','#4b5563']])+'<span>숫자는 웨이퍼 수(장)입니다.　✓ 통과　○ 미도달　·　선이 굵을수록 이동한 물량이 많습니다.</span>':
    stageKey()+'<span>막대는 사고 물량의 단계별 비중입니다.　사고를 선택하면 그래픽과 lot 내역을 확대해 볼 수 있습니다.</span>'}</footer>`;

const orderBy=main.querySelector('select');
const comparisonLinks=document.querySelectorAll('nav .themes a[href*="volume"],nav .overview-link,nav .back,#volume,#volume-r06');
const params=new URLSearchParams(location.search);
function selectView(button){
  main.querySelector('.switch [aria-pressed=true]').setAttribute('aria-pressed',false);
  button.setAttribute('aria-pressed',true);
}
const initialView=Number(params.get('view')),initialSort=Number(params.get('sort'));
if(views[initialView])selectView(main.querySelectorAll('.switch button')[initialView]);
if(orders[initialSort])orderBy.selectedIndex=initialSort;

function renderPanels(){
  main.dataset.mode=main.querySelector('.switch [aria-pressed=true]').dataset.mode;
  const view=views[main.dataset.mode];
  comparisonLinks.forEach(a=>{
    const url=new URL(a.href);
    url.searchParams.set('view',main.dataset.mode);
    url.searchParams.set('sort',orderBy.selectedIndex);
    a.href=url;
  });
  main.querySelector('.explain').innerHTML=view.key+'<small>'+view.note+'</small>';
  main.querySelector('.sea').innerHTML=selectedCases(orders[orderBy.selectedIndex][1]).map(i=>panel(i,view)).join('');
}
main.querySelector('.switch').addEventListener('click',e=>{
  const next=e.target.closest('button');
  if(!next)return;
  selectView(next);
  renderPanels();
});
orderBy.addEventListener('change',renderPanels);
bindFamilies(renderPanels);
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
