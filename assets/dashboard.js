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

function details(i){
  const data=i.lots.slice().sort((a,b)=>b.prog-a.prog);
  const labels=Object.fromEntries(stages.map(s=>[s.key,s.label]));
  modal.innerHTML=`<div class="between"><small>${i.id}　${i.line}　${i.product}　${i.sev}</small><button class="close" aria-label="닫기">×</button></div>
    <h2>${i.title}</h2>
    ${metrics([['제품 총 물량',total(i)],['사고',i.target],['양호',i.goodWafers],['잔여 위험',i.risk],['HOLD / P1',hold(i)+' / '+priority(i)],['선두',due(i)]])}
    <div class="share"><b style="width:${pct(i.target,total(i))}">사고 ${pct(i.target,total(i))}</b><b>양호 ${pct(i.goodWafers,total(i))}</b></div>
    <div class="report">
      <section><h3>사고 보고</h3><p>${i.report}</p></section>
      <section><h3>조치 내역</h3><ol>${i.actions.map(a=>'<li>'+a+'</li>').join('')}</ol></section>
    </div>
    <h3>단계별 웨이퍼 수</h3>
    <div class="track">${stages.map(({key},j)=>i.states[key]?`<i style="flex:${i.states[key]};background:${colors[j]}"></i>`:'').join('')}</div>
    ${legend(stages.map(({key,label},j)=>[label+' '+i.states[key],colors[j]]))}
    <h3>사고 lot ${i.lots.length}개</h3>
    <p>선두 ${i.lead?.lotid||'이탈'}　·　FAB Out 기준 ${i.fabOut.toFixed(1)}　·　첫 도착 D-${firstDay(i)}　·　마지막 도착 D-${lastDay(i)}</p>
    <div class="scroll"><table><thead><tr><th>Lot ID</th><th>웨이퍼</th><th>단계</th><th>공정</th><th>진행도</th><th>FAB Out</th><th>상태</th><th>우선순위</th></tr></thead>
    <tbody>${data.map(l=>`<tr>${[l.lotid,l.wf,labels[l.stage],l.step,l.prog.toFixed(1),l.fabOut,l.status,l.prio].map(v=>'<td>'+(v??'—')+'</td>').join('')}</tr>`).join('')}</tbody></table></div>`;
  modal.querySelector('.close').onclick=()=>modal.close();
  modal.showModal();
  modal.scrollTop=0;
}
main.addEventListener('click',e=>{
  const button=e.target.closest('[data-id]');
  if(button)details(cases.find(i=>i.id===button.dataset.id));
});
modal.onclick=e=>{
  const r=modal.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)modal.close();
};
