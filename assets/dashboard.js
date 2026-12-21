const main=document.querySelector('main');
const modal=document.querySelector('dialog');
const cases=DATA.incidents, totals=DATA.agg, stages=DATA.stages;
const colors=['#de4c52','#2564d8','#00a1ad','#7956c4','#ca5795','#439457'];
const date=DATA.todayFull.replaceAll('-','.');
const fmt=n=>n.toLocaleString('en-US');
const pct=(a,b)=> (100*a/b).toFixed(1)+'%';
const sum=(items,get)=>items.reduce((a,i)=>a+get(i),0);
const sorted=get=>cases.slice().sort((a,b)=>get(b)-get(a));
const fab=i=>i.lots.filter(l=>l.stage==='fabin');
const hold=i=>i.lots.filter(l=>l.status==='HOLD').length;
const priority=i=>i.lots.filter(l=>l.prio==='P1').length;
const post=i=>i.target-i.scrap-i.states.fabin;
const total=i=>i.target+i.goodWafers;
const firstDay=i=>Math.min(...fab(i).map(l=>l.etaDays));
const lastDay=i=>Math.max(...fab(i).map(l=>l.etaDays));
const chart=(w,h,title,content)=>`<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${title}">${content}</svg>`;
const stageKey=()=>legend(stages.map(({label},j)=>[label,colors[j]]));
const strip=i=>`<span class="strip">${stages.map(({label,key},j)=>i.states[key]?`<i title="${label} ${i.states[key]}장" style="flex:${i.states[key]};background:${colors[j]}"></i>`:'').join('')}</span>`;
const due=i=>i.leadEta==null?'이탈':'D-'+i.leadEta;
const soon=cases.filter(i=>i.leadEta!=null&&i.leadEta<=3).length;
const identity=i=>`<span class="identity"><small>${i.id}　${i.line}　${i.product}</small><strong>${i.title}</strong></span>`;
const incident=(i,body,style='')=>`<button type="button" data-id="${i.id}" style="${style}" aria-label="${i.id} ${i.title} 상세 보기">${body}</button>`;
const legend=items=>`<div class="legend">${items.map(([label,c])=>`<span><i style="background:${c}"></i>${label}</span>`).join('')}</div>`;
const metrics=items=>`<div class="metrics">${items.map(([label,v])=>`<span><small>${label}</small><b>${v}</b></span>`).join('')}</div>`;

function resize(){
  const frame=main.parentNode;
  main.style.setProperty('--zoom', Math.min(frame.clientWidth/1920,frame.clientHeight/1080));
}
window.addEventListener('resize',resize);
resize();

function details(button,focusStep,bin){
  const i=cases.find(c=>c.id===button.dataset.id);
  const buttons=[...main.querySelectorAll('[data-id]')];
  const index=buttons.indexOf(button);
  const data=i.lots.slice().sort((a,b)=>b.prog-a.prog);
  const labels=Object.fromEntries(stages.map(s=>[s.key,s.label]));
  const imminent=l=>l.stage==='fabin'&&l.etaDays<=3;
  const filters=[['전체',()=>true],['3일 내 도착',imminent],['HOLD',l=>l.status==='HOLD'],['P1',l=>l.prio==='P1']];
  modal.innerHTML=`<div class="barhead between">
    <div><small>${i.id}　${i.line}　${i.product}　${i.sev}</small><h2 id="case-title" aria-live="polite">${i.title}</h2></div>
    <div class="flex"><button data-step="-1" aria-label="이전 사고">←</button><span>${index+1} / ${buttons.length}</span>
      <button data-step="1" aria-label="다음 사고">→</button><button class="close" aria-label="닫기" autofocus>×</button></div>
    </div>
    <div class="content">
      <div class="summary-grid">
        <div class="chart-detail" hidden></div>
        <section class="reading">
          ${metrics([['제품 총 물량',total(i)+'장'],['사고',i.target+'장'],['양호',i.goodWafers+'장'],['잔여 위험',i.risk+'장'],['첫 도착','D-'+firstDay(i)],['마지막 도착','D-'+lastDay(i)]])}
          <div class="share"><b style="width:${pct(i.target,total(i))}">사고 ${pct(i.target,total(i))}</b><b>양호 ${pct(i.goodWafers,total(i))}</b></div>
          <h3>단계별 웨이퍼 수</h3>
          <div class="track">${stages.map(({key},j)=>i.states[key]?`<i style="flex:${i.states[key]};background:${colors[j]}"></i>`:'').join('')}</div>
          ${legend(stages.map(({key,label},j)=>[label+' '+i.states[key],colors[j]]))}
        </section>
      </div>
      <div class="report">
        <section><h3>사고 보고</h3><p>${i.report}</p></section>
        <section><h3>조치 내역</h3><ol>${i.actions.map(a=>'<li>'+a+'</li>').join('')}</ol></section>
      </div>
      <div class="between list-head"><h3>사고 lot</h3><div class="lot-filter" role="group" aria-label="lot 필터">
        ${filters.map(([label,match],k)=>{
          const count=data.filter(match).length;
          return `<button data-filter="${k}" aria-pressed="${k===0}" ${count?'':'disabled'}>${label} ${count}</button>`;
        }).join('')}
      </div></div>
      <p class="lot-note">선두 ${i.lead.lotid}　·　FAB Out 기준 ${i.fabOut.toFixed(1)}　·　<span aria-live="polite"></span></p>
      <div class="scroll"><table><thead><tr><th>Lot ID</th><th>웨이퍼</th><th>단계</th><th>공정</th><th>진행도</th><th>FAB Out</th><th>상태</th><th>우선순위</th></tr></thead>
      <tbody></tbody></table></div>
    </div>`;
  function displayLots(k){
    const rows=data.filter(filters[k][1]);
    modal.querySelector('.lot-note span').textContent=rows.length+'개 / '+sum(rows,l=>l.wf)+'장';
    modal.querySelector('tbody').innerHTML=rows.map(l=>`<tr>
      <td>${l.lotid}</td><td>${l.wf}</td><td>${labels[l.stage]}</td><td>${l.step??'—'}</td><td>${l.prog.toFixed(1)}</td>
      <td class="${imminent(l)?'soon':''}">${l.fabOut??'—'}</td>
      <td class="${l.status==='HOLD'?'held':''}">${l.status??'—'}</td><td>${l.prio??'—'}</td></tr>`).join('');
    modal.querySelectorAll('[data-filter]').forEach((b,n)=>b.setAttribute('aria-pressed',n===k));
    modal.querySelector('.scroll').scrollLeft=0;
  }
  const chartDetail=modal.querySelector('.chart-detail');
  if(main.dataset.mode)showPlot(chartDetail,i,bin);
  displayLots(0);
  modal.querySelectorAll('[data-filter]').forEach(b=>b.onclick=()=>displayLots(Number(b.dataset.filter)));
  modal.querySelectorAll('[data-step]').forEach(b=>b.onclick=()=>{
    const next=(index+Number(b.dataset.step)+buttons.length)%buttons.length;
    details(buttons[next],b.dataset.step);
  });
  modal.querySelector('.close').onclick=()=>modal.close();
  modal.setAttribute('aria-labelledby','case-title');
  if(!modal.open)modal.showModal();
  if(focusStep)modal.querySelector(`[data-step="${focusStep}"]`).focus();
  modal.scrollTop=0;
}
main.addEventListener('click',e=>{
  const button=e.target.closest('[data-id]');
  if(!button)return;
  const figure=e.target.closest('.visual');
  const bin=figure&&e.detail&&main.dataset.mode==='0'?sliceAt(e,figure):undefined;
  details(button,null,bin);
});
modal.onclick=e=>{
  if(e.target!==modal)return;
  const r=modal.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)modal.close();
};
