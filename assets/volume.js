// Weight each lot by its wafer count. Both curves share a scale inside the incident.
function densityPlot(i){
  const width=310,base=138,step=i.fabOut/160;
  const active=fab(i),good=i.goodLots.filter(l=>l.prog<i.fabOut);
  const curve=lots=>Array.from({length:161},(_,n)=>
    sum(lots,l=>l.wf*Math.exp(-.5*((l.prog-n*step)/(step*8))**2)));
  const a=curve(active),b=curve(good),peak=Math.max(...a,...b);
  const x=p=>8+width*p/i.fabOut;
  const y=v=>base-120*v/peak;
  const paths=[a,b].map((values,j)=>{
    const line=values.map((v,n)=>(n?'L':'M')+x(n*step).toFixed(1)+' '+y(v).toFixed(1)).join('');
    const name=i.id+'-'+j;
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
    return `<path d="M${x(p)} 8V158" stroke="${n===4?'#adc6da':'#34526b'}" stroke-dasharray="${n===4?'0':'3 5'}"/>
      <text x="${x(p)}" y="179" text-anchor="middle" fill="#b2cada" font-size="14">${p}</text>`;
  }).join('');
  const dots=i.lots.filter(l=>l.prog<i.fabOut).map(l=>`<circle cx="${x(l.prog)}" cy="151" r="3.8" fill="${l.stage==='scrap'?'#ff7783':'#ffc463'}" stroke="#123047"/>`).join('');
  const lead=x(i.lead.prog);
  return chart(326,184,'FAB 내 사고와 양호 물량 분포, 선두 진행도 '+i.lead.prog,`
    ${grid}<path d="M8 138H318" stroke="#597187"/>${paths}
    <path d="M${lead} 10V151" stroke="#fff" stroke-width="1.25" stroke-dasharray="4 3"/>
    ${dots}<circle cx="${lead}" cy="151" r="7" stroke="white" stroke-width="2" fill="none"/>`);
}
function wavePanel(i){
  return incident(i,`<span class="between">${identity(i)}<b class="countdown ${i.leadEta<=3?'urgent':''}">${due(i)}</b></span>
    <span class="between qty">사고 <b>${i.target}</b> / 제품 총 ${total(i)}장<em>${pct(i.target,total(i))}</em></span>
    ${densityPlot(i)}
    <span class="between stages"><span>FAB In <b>${i.states.fabin}</b></span><span>Out 이후 <b>${post(i)}</b></span><span>폐기 <b>${i.scrap}</b></span></span>
    ${strip(i)}
    <span class="between lower"><span>선두 <b>${i.lead.lotid}</b></span><span>HOLD <b>${hold(i)}</b>　P1 <b>${priority(i)}</b></span></span>`);
}
main.innerHTML=`<header class="between"><div><h1>공정별 물량 분포</h1><small>품질 사고 ${cases.length}건　·　${date} 기준　·　샘플 데이터</small></div>
  ${metrics([['제품 총 물량',fmt(sum(cases,total))+'장'],['사고 물량',fmt(totals.target)+'장'],['FAB In',fmt(sum(cases,i=>i.states.fabin))+'장'],['HOLD',totals.holdLots+' lot'],['3일 내 선두 도착',soon+'건']])}</header>
  <div class="between key">${legend([['FAB 내 사고','#ffd072'],['양호','#59f4e2'],['폐기 lot','#ff7783'],['선두 lot ◎','#fff']])}<span>가로축은 공정 진행도, 물결 높이는 물량 밀도입니다.　DRAM 0–40　/　Flash 0–80</span></div>
  <div class="sea">${cases.map(wavePanel).join('')}</div>
  <footer class="between">${stageKey()}<span>막대는 사고 물량의 단계별 비중입니다.　D-day는 선두 lot의 FAB Out까지 남은 일수입니다.</span></footer>`;
