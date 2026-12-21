const seq=(n,fn)=>Array.from({length:n},(_,j)=>fn(j));
const dayLabel=offset=>{
  const d=new Date(Date.parse(DATA.todayFull)+offset*86400000);
  return (d.getUTCMonth()+1)+'/'+d.getUTCDate();
};
const paths=points=>points.map(p=>p.join(',')).join(' ');
const label=(x,y,value,c='#b3c7db',size=14,align='middle')=>
  `<text x="${x}" y="${y}" text-anchor="${align}" font-size="${size}" fill="${c}">${value}</text>`;
const line=(x,y,X,Y,c='#3b4e66',w=1)=>
  `<path d="M${x} ${y}L${X} ${Y}" stroke="${c}" stroke-width="${w}"/>`;
const activeKey=[['RUN','#53e1bb'],['WAIT','#f8c95c'],['HOLD','#ff8272']];
const statusColor=l=>activeKey.find(([s])=>s===l.status)[1];
const studiesOrder=[['사고 번호순',()=>0],['첫 도착 빠른 순',i=>-firstDay(i)],['사고 물량순',i=>i.target],['잔여 위험순',i=>i.risk],['HOLD 많은 순',hold]];
const studyTitle=main.getAttribute('aria-label');
let spec;
function mount(options){
  spec=options;
  if(spec.wide)main.classList.add('wide');
  main.innerHTML=`${overview(studyTitle)}
    <div class="key between">${legend(spec.keys)}<small>${spec.note}</small>
      <select aria-label="사고 정렬">${studiesOrder.map(([name])=>`<option>${name}</option>`).join('')}</select>
    </div>
    <div class="tiles"></div>
    <footer class="between">${stageKey()}<span>아래 막대는 사고 물량의 단계별 구성입니다.　사고를 선택하면 상세 내역이 열립니다.</span></footer>`;
  const order=main.querySelector('select');
  function draw(){
    const rows=selectedCases(studiesOrder[order.selectedIndex][1]);
    main.querySelector('.tiles').innerHTML=rows.map(i=>incident(i,`
      <span class="between cap">${identity(i)}<span class="arrival ${firstDay(i)<=3?'urgent':''}">첫 도착<b>D-${firstDay(i)}</b></span></span>
      <span class="quantity">사고 <b>${i.target}</b> / 총 ${total(i)}장<em>${pct(i.target,total(i))}</em></span>
      <span class="visual">${spec.plot(i)}</span>
      <span class="reading-line">${spec.reading(i)}</span>
      ${strip(i)}
      <span class="between extra">${spec.wide?
        `<span>잔여 위험 <b>${i.risk}장</b></span><span>3일 내 <b>${sum(fab(i).filter(l=>l.etaDays<=3),l=>l.wf)}장</b></span>`:
        `<span>FAB In <b>${i.states.fabin}장</b></span><span>HOLD <b>${hold(i)}</b>　P1 <b>${priority(i)}</b></span>`}
      </span>`)).join('');
  }
  bindFamilies(draw);
  order.addEventListener('change',draw);
  draw();
  return draw;
}
function showPlot(target,i){
  target.hidden=false;
  target.innerHTML=`<strong>${studyTitle}</strong>
    <div class="visual">${spec.plot(i)}</div>
    <div class="reading-line">${spec.reading(i)}</div>
    ${legend(spec.keys)}<p class="plot-note">${spec.note}</p>`;
}
