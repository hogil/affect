// 전체 = 사고별 카드, DRAM/Flash = 제품별 카드.
// data.js 에는 제품이 3개뿐이고 제품 전체 진행 물량이 없어 표본값을 여기 둔다. 실제 연동 시 교체.
const INK=['#f0a92e','#d6409f','#22a7d8','#9a6b4b']; // 단계 색(파랑·청록·보라·초록·빨강)을 피한다
const STEPS=160,WEEKS=6,DAYS=WEEKS*7;
const binsFor=W=>W<460?10:16; // 네 자리 장수가 겹치지 않는 칸 수
const gutter=W=>W<460?31:64; // 왼쪽 세로축 자리. 사고 카드는 폭이 좁아 줄 이름을 뺀다
const K=n=>n<1000?String(n):(n/1000).toFixed(1).replace('.0','')+'K';
// 세로 눈금: 1·2·5 단위로 2~4칸
const yAxis=(peak,x0,x1,y,s)=>{
  const ten=10**Math.floor(Math.log10(peak)),step=Math.max(1,[.2,.5,1,2,5].map(v=>v*ten).find(v=>peak/v<5));
  return Array.from({length:Math.floor(peak/step)+1},(_,n)=>n*step).map(v=>`${v?`<path d="M${x0} ${y(v)}H${x1}" stroke="var(--axis)" stroke-opacity=".45" stroke-dasharray="3 5"/>`:''}${txt(x0-5,y(v)+4,K(v),{a:'end',s})}`).join('');
};
const wafers=lots=>sum(lots,l=>l.wf);
const products=DATA.products.map(({id,wip,yld},k)=>{
  const parts=DATA.parts.filter(i=>i.product===id),lots=parts.flatMap(i=>i.lots),p={
    id,parts,lots,family:parts[0].family,fabOut:parts[0].fabOut,wip,yld,target:sum(parts,i=>i.target),
    states:Object.fromEntries(stages.map(s=>[s.key,sum(parts,i=>i.states[s.key])]))};
  lots.forEach(l=>l.good=yld);
  p.lead=fab(p).reduce((a,b)=>b.prog>a.prog?b:a);
  p.inFab=wafers(fab(p));
  // 사고 외 진행 물량: 1/160 구간별 장수
  const w=Array.from({length:STEPS+1},(_,n)=>1+.2*Math.sin(8*n/STEPS+k*2)+.1*Math.sin(19*n/STEPS+k));
  p.good=w.map(v=>v*(p.wip-p.inFab)/sum(w,v=>v));
  // 주별 Fab-Out 목표(표본): 주마다 조금씩 다르다. 실제 연동 시 계획값으로 교체
  p.goal=Array.from({length:WEEKS},(_,w)=>Math.round(wip/WEEKS*.9*(1+.06*((w+1+k)%3-1))));
  return p;
});
const productOf=i=>products.find(p=>p.id===i.product);
caseOf=key=>cases.find(i=>i.key===key)??DATA.parts.find(i=>i.key===key);
// 사고의 비교 대상 재공: 제품 하나면 그 제품, 여러 제품이면 걸린 제품을 모두 더한 것
const pooled=new Map(cases.filter(i=>i.parts.length>1).map(i=>{
  const ps=i.parts.map(productOf);
  return [i,{id:i.product,fabOut:i.fabOut,wip:sum(ps,p=>p.wip),lots:ps.flatMap(p=>p.lots),good:ps[0].good.map((_,n)=>sum(ps,p=>p.good[n])),goal:ps[0].goal.map((_,w)=>sum(ps,p=>p.goal[w]))}];
}));
const scope=i=>pooled.get(i)??productOf(i);
const ink=i=>INK[productOf(i).parts.indexOf(i)%INK.length];
let want=false,split=false; // want = 버튼 상태. 전체에서는 이미 사고별이라 쓰지 않는다
// 색의 단위: 합쳐 보면 제품 전체 1묶음, 나눠 보면 사고마다 1묶음. 배치는 똑같다
const groupsOf=p=>split?p.parts.map(i=>({name:i.id,lots:i.lots,lead:i.lead,c:ink(i)})):[{name:'사고',lots:p.lots,lead:p.lead,c:'var(--wave0)'}];
const binned=(lots,fo,BINS)=>{
  const bins=Array.from({length:BINS},()=>[]);
  lots.filter(l=>l.prog<fo).forEach(l=>bins[Math.floor(l.prog/fo*BINS)].push(l));
  return bins;
};
// 원 면적 = 장수. 모든 카드가 같은 눈금
const RK=16/Math.sqrt(Math.max(...[...products,...cases].flatMap(p=>binned(p.lots,p.fabOut,10).map(wafers))));
const TK=24/Math.sqrt(Math.max(...[...products,...cases].flatMap(p=>Object.values(p.states))));
const leadLine=l=>`선두 lot ${l.lotid} · ${l.stepNo}`;
const lotLines=lots=>lots.slice().sort((a,b)=>b.prog-a.prog).slice(0,12).map(l=>`${l.lotid} · ${l.wf}장 · ${l.stepNo}${l.stage==='scrap'?' · 폐기':''}`).join('\n')+(lots.length>12?`\n외 ${lots.length-12} lot`:'');
// 선두 표시: 원 둘레의 굵은 테두리, 위로 뻗은 선, 가로축 위치를 적은 검은 이름표
const flag=(cx,cy,r,lead,min,max)=>{
  const w=62,left=Math.max(min+2,Math.min(max-w+4,cx-w/2));
  return `<g pointer-events="none"><path d="M${cx} 18V${cy-r-3}" stroke="#111" stroke-width="1.8"/>
    <circle cx="${cx}" cy="${cy}" r="${r+1.2}" fill="none" stroke="#fff" stroke-width="2.4"/><circle cx="${cx}" cy="${cy}" r="${r+3.2}" fill="none" stroke="#111" stroke-width="2.2"/>
    <rect x="${left}" y="1" width="${w}" height="18" rx="5" fill="#111"/>${txt(left+w/2,14.2,'선두 '+lead.prog.toFixed(1),{c:'#fff',s:12,w:700})}</g>`;
};
function lane(groups,fo,x,cy,BINS){
  const lead=groups.map(g=>g.lead).reduce((a,b)=>b.prog>a.prog?b:a),bins=groups.map(g=>binned(g.lots,fo,BINS));
  return (BINS>10?txt(x(0)-5,cy+5,'사고 물량',{a:'end',s:12.5}):txt(x(0)-5,cy+5,'사고',{a:'end',s:11})+txt(x(0)-5,cy+17,'물량',{a:'end',s:11}))+`<path d="M${x(0)} ${cy}H${x(fo)}" stroke="var(--line)"/>`+bins[0].map((_,n)=>{
    const lots=bins.flatMap(b=>b[n]);
    if(!lots.length)return '';
    const v=wafers(lots),cx=x((n+.5)*fo/BINS),r=Math.max(2.5,Math.min(16,RK*Math.sqrt(v))),scrap=l=>l.stage==='scrap';
    // 원 = 사고별 색 조각 + 폐기 조각
    const parts=[[C.scrap,wafers(lots.filter(scrap))],...groups.map((g,k)=>[g.c,wafers(bins[k][n].filter(l=>!scrap(l)))])].filter(p=>p[1]);
    let a=0;const at=t=>`${cx+r*Math.sin(t)} ${cy-r*Math.cos(t)}`;
    const pie=parts.length===1?`<circle cx="${cx}" cy="${cy}" r="${r}" fill="${parts[0][0]}"/>`:parts.map(([c,w])=>{
      const from=a;a+=2*Math.PI*w/v;
      return `<path d="M${cx} ${cy}L${at(from)}A${r} ${r} 0 ${a-from>Math.PI?1:0} 1 ${at(a)}Z" fill="${c}"/>`;
    }).join('');
    const each=groups.length>1?groups.map((g,k)=>[g.name,wafers(bins[k][n])]).filter(p=>p[1]).map(([id,w])=>`${id} ${w}장`).join(' · ')+'\n':'';
    return `<g><title>${leadLine(lead)}\n\n이 구간 ${v}장 · ${lots.length} lot\n${each}${lotLines(lots)}</title>
      <rect x="${x(n*fo/BINS)}" y="${cy-14}" width="${x(fo/BINS)-x(0)}" height="42" fill="transparent"/>
      ${pie}
      ${lots.includes(lead)?flag(cx,cy,r,lead,x(0),x(fo)):''}
      ${txt(cx,cy+26,K(v),{s:BINS>10?12.5:11.5,w:600,c:'var(--fg)'})}</g>`;
  }).join('');
}
// 회색 = 제품 전체 진행 물량, 바닥의 색 띠 = 그중 사고. 세로 눈금이 같아 띠 두께가 곧 비중이다
function wave(p,groups,W,H){
  const G=gutter(W),fo=p.fabOut,base=H-68;
  const x=v=>G+(W-G-12)*v/fo,sg=6,nk=1/(sg*Math.sqrt(2*Math.PI));
  let floor=Array(STEPS+1).fill(0);
  const curve=lots=>floor.map((_,n)=>sum(lots,l=>l.stage==='fabin'?l.wf*nk*Math.exp(-.5*((l.prog/fo*STEPS-n)/sg)**2):0));
  const bands=groups.map(g=>{
    const low=floor,add=curve(g.lots);
    floor=low.map((q,n)=>q+add[n]);
    return [low,floor,g.c];
  });
  const rest=curve(p.lots),all=p.good.map((v,n)=>v+rest[n]),peak=Math.max(...all),per=STEPS/binsFor(W); // 세로 값 = 원 한 칸 구간의 장수
  const pts=v=>v.map((q,n)=>x(n*fo/STEPS).toFixed(1)+' '+(base-(base-10)*q/peak).toFixed(1));
  return chart(W,H,p.id+' 진행도별 진행 물량과 사고 물량',`
    <path d="M${x(0)} ${base}L${pts(all).join('L')}V${base}Z" fill="var(--wave1)" fill-opacity=".2"/>
    <path d="M${pts(all).join('L')}" fill="none" stroke="var(--wave1)" stroke-width="2"/>
    ${[0,1,2,3,4].map(n=>{const v=n*fo/4;return `<path d="M${x(v)} 6V${H-22}" stroke="var(--axis)" stroke-opacity="${n===4?1:.45}" stroke-dasharray="${n===4?0:'3 5'}"/>${txt(x(v),H-4,v)}`}).join('')}
    ${yAxis(peak*per,x(0),x(fo),v=>base-(base-10)*v/per/peak,W<460?11:12.5)}
    ${bands.map(([lo,hi,c])=>`<path d="M${pts(lo).join('L')}L${pts(hi).reverse().join('L')}Z" fill="${c}"/>`).join('')}
    <path d="M${x(0)} ${base}H${x(fo)}" stroke="var(--axis)"/>
    ${lane(groups,fo,x,base+17,binsFor(W))}`);
}
// 주별 Fab-Out 예정 물량(내일부터 7일씩). 막대 전체 = 재공, 위 = 사고, 아래 = 사고를 뺀 재공(사고가 다 폐기될 때의 실제 Fab-Out량)
// 물결 점선 = 주별 목표. solo 면 사고만
const dayOf=v=>Math.max(1,Math.ceil((1-v)*DAYS)); // 표본 lot 의 도착일 계산과 같은 식(v = EDS 까지의 진행 비율)
let solo=false;
function weeks(p,groups,W,H){
  const G=W<460?31:44,cw=(W-G-6)/WEEKS,x=w=>G+(w+.5)*cw,base=H-26,bw=cw*.68,fs=W<460?11.5:13;
  const on=(lots,w)=>lots.filter(l=>l.stage==='fabin'&&Math.ceil(l.etaDays/7)===w+1),good=Array(WEEKS).fill(0);
  p.good.forEach((v,n)=>good[Math.ceil(dayOf(n/STEPS)/7)-1]+=v);
  const cols=good.map((v,w)=>{
    const lots=groups.flatMap(g=>on(g.lots,w)),bad=wafers(lots),all=Math.round(v)+wafers(on(p.lots,w));
    return {w,lots,bad,all,rest:all-bad,goal:p.goal[w],parts:groups.map(g=>({g,v:wafers(on(g.lots,w))}))};
  });
  const peak=Math.max(1,...cols.map(c=>solo?c.bad:Math.max(c.all,c.goal))),y=v=>base-(base-(solo?20:40))*v/peak;
  const rate=(a,b)=>Math.round(100*a/b),tone=r=>r<100?'#d13438':'#0f766e';
  const rest=sum(cols,c=>c.rest),goal=sum(cols,c=>c.goal),total=rate(rest,goal);
  // 목표 물결: 각 주 가운데를 부드럽게 잇는다
  const wavy=`M${G+4} ${y(cols[0].goal)}H${x(0)}`+cols.slice(1).map((c,k)=>`C${x(k+.5)} ${y(cols[k].goal)} ${x(k+.5)} ${y(c.goal)} ${x(c.w)} ${y(c.goal)}`).join('')+`H${W-6}`;
  // 오른쪽 위 범례: 오른쪽 끝부터 왼쪽으로 놓는다. 나눠 볼 때 사고 색은 아래 목록이 알려 준다
  let end=W-4;
  const key=[...(solo?[]:[['목표',,26],['재공 - 사고','var(--stock)',67]]),...(groups.length>1?[]:[['사고',groups[0].c,26]])].map(([name,c,w])=>{
    const at=end-w,mark=c?`<rect x="${at-15}" y="5" width="11" height="11" rx="2" fill="${c}"/>`:`<path d="M${at-22} 11H${at-4}" stroke="var(--goal)" stroke-width="2" stroke-dasharray="4.5 2.5"/>`;
    end=at-(c?24:31);
    return mark+txt(at,15.5,name,{a:'start',s:13});
  }).join('');
  return chart(W,H,'주별 Fab-Out 예정 물량과 목표',`
    ${solo?'':`<g><title>재공 - 사고 ${fmt(rest)}장 / 목표 ${fmt(goal)}장 (${WEEKS}주 합계)</title>${txt(0,15.5,`목표 대비 <tspan font-weight="700" fill="${tone(total)}">${total}%</tspan>`,{a:'start',s:14})}</g>`}${key}
    <path d="M${G} ${base}H${W-4}" stroke="var(--axis)"/>${yAxis(peak,G,W-4,y,W<460?11:12.5)}
    ${cols.map(c=>{
      const held=wafers(c.lots.filter(l=>l.status==='HOLD')),gap=c.rest-c.goal,span=`${md(c.w*7+1)}~${md(c.w*7+7)}`,r=rate(c.rest,c.goal),line=solo?-99:y(c.goal);
      let low=0;
      // 칸이 글자보다 높을 때만 장수를 적고, 목표선과 겹치면 위아래로 비킨다
      const bar=(v,fill,ink)=>{if(!v)return '';low+=v;const a=y(low),h=y(low-v)-a,mid=a+h/2;
        const at=[mid,line-10,line+10].find(t=>Math.abs(t-line)>=10&&t>=a+7&&t<=a+h-7);
        return `<rect x="${x(c.w)-bw/2}" y="${a}" width="${bw}" height="${h}" fill="${fill}"/>${ink&&at?txt(x(c.w),at+fs*.36,K(v),{c:ink,s:fs,w:650}):''}`};
      return `<g><title>${span}\n재공 ${fmt(c.all)}장\n사고 ${fmt(c.bad)}장${held?` (HOLD ${held}장)`:''}\n재공 - 사고 ${fmt(c.rest)}장\n목표 ${fmt(c.goal)}장 → ${gap<0?'부족':'초과'} ${fmt(Math.abs(gap))}장 (${r}%)${c.lots.length?'\n\n'+lotLines(c.lots):''}</title>
        <rect x="${x(c.w)-cw/2}" y="0" width="${cw}" height="${base}" fill="transparent"/>
        ${solo?'':bar(c.rest,'var(--stock)','var(--stock-ink)')}${c.parts.map(({g,v})=>bar(v,g.c,solo?'':split?'#111':'var(--wave0-ink)')).join('')}
        ${solo?c.bad?txt(x(c.w),y(c.bad)-5,K(c.bad),{c:'var(--fg)',s:fs,w:650}):'':txt(x(c.w),Math.min(y(c.all),line)-6,r+'%',{c:tone(r),s:fs,w:700})}
        <path d="M${x(c.w)} ${base}v5" stroke="var(--axis)"/>${txt(x(c.w),H-5,cw<75?md(c.w*7+1):span,{s:fs})}</g>`;
    }).join('')}
    ${solo?'':`<path d="${wavy}" fill="none" stroke="#fff" stroke-width="2" pointer-events="none"/><path d="${wavy}" fill="none" stroke="var(--goal)" stroke-width="2" stroke-dasharray="6 3.5" pointer-events="none"/>`}`);
}
// 진행도 10구간 읽기
function read(target,p,groups,n,W){
  const G=gutter(W),step=p.fabOut/10,at=lots=>wafers(lots.filter(l=>l.stage==='fabin'&&l.prog>=n*step&&l.prog<(n+1)*step));
  const bad=groups.map(g=>at(g.lots)),all=Math.round(sum(p.good.slice(n*16,n*16+16),v=>v))+at(p.lots);
  target.style.setProperty('--slice',(G+(W-G-12)*n/10)/W*100+'%');
  target.style.setProperty('--sw',(W-G-12)/10/W*100+'%');
  target.querySelector('.interval').innerHTML=`<span>진행도 ${n*step}–${(n+1)*step}</span><span>재공 <b style="color:var(--fg)">${fmt(all)}장</b></span>
    <span>${groups.length>1?groups.map((g,k)=>`<b style="color:${g.c}">●</b> ${bad[k]}`).join('　')+'장':`사고 <b style="color:var(--fg)">${bad[0]}장</b> (${pct(bad[0],all)})`}</span>`;
}
const slot=(e,el,W)=>{const G=gutter(W),r=el.getBoundingClientRect();return Math.max(0,Math.min(9,Math.floor(((e.clientX-r.left)/r.width*W-G)/(W-G-12)*10)))};
// 창 크기에 맞춰 캔버스 폭을 늘리고, 그래프는 카드 안쪽 폭 그대로 그린다
let W,H,CW,CH;
function fit(){
  const {clientWidth:w,clientHeight:h}=main.parentNode,zoom=Math.min(h/1080,w/1920),mw=w/zoom,mh=h/zoom,inner=mw-24,row=(mh-170)/2,iw=Math.floor(inner*.18); // iw = 카드 폭. 사고·제품 모두 한 줄 5개, 양옆은 비워 둔다
  main.style.cssText=`width:${mw}px;height:${mh}px;--zoom:${zoom};--row:${row}px;--iw:${iw}px;--side:${Math.floor((inner-iw*5-56)/2)}px`;
  CW=iw-30;CH=Math.floor(row)-240;
  W=iw-26;H=Math.floor(row)-172;
}
fit();
window.addEventListener('resize',()=>{fit();render()});
main.addEventListener('pointermove',e=>{
  const figure=view.wave&&e.target.closest('.visual');
  if(!figure)return;
  const card=figure.closest('.item'),i=card.dataset.id&&caseOf(card.dataset.id),p=i?scope(i):products.find(p=>p.id===card.dataset.product);
  const w=i?CW:W;
  read(card,p,i?only(i):groupsOf(p),slot(e,figure,w),w);
  card.dataset.bin=1;
});
// 남은 일수 → 날짜
const md=n=>{const d=new Date(DATA.todayFull+'T00:00');d.setDate(d.getDate()+n);return d.getMonth()+1+'/'+d.getDate()};
// 첫 도착일. EDS 로 넘어간 lot 이 있으면 이미 도착했으므로 음수 = D+
const firstLot=lots=>lots.filter(l=>l.etaDays!==null).reduce((a,b)=>b.etaDays<a.etaDays||b.etaDays===a.etaDays&&b.prog>a.prog?b:a);
const arrival=i=>firstLot(i.lots).etaDays;
const dday=n=>n>0?'D-'+n:n?'D+'+-n:'D-day';
const urgency=n=>n<=0?'past':'';
const badge=n=>`<b class="dd ${urgency(n)}">${dday(n)}</b>`;
const eta=(i,above='')=>{const n=arrival(i);return `<span class="eta ${urgency(n)}" title="${leadLine(firstLot(i.lots))}\n${n<=0?'EDS 도착 완료':'첫 EDS 도착 예정'}">${n<=0?above:''}<span>${md(n)} ${badge(n)}</span></span>`};
const next=i=>`<span class="next" title="${leadLine(firstLot(fab(i)))}\n${arrival(i)<=0?'다음':'첫'} EDS 도착 예정">${arrival(i)<=0?'다음':'도착'} ${md(firstDay(i))} ${badge(firstDay(i))}</span>`;
// 웨이퍼 한 장씩 세었을 때의 중앙값. 표본은 lot 단위 수율이라 장수만큼 반복해 센다
const median=(lots,get)=>{const v=lots.flatMap(l=>Array(l.wf).fill(get(l))).sort((a,b)=>a-b),m=v.length>>1;return v.length%2?v[m]:(v[m-1]+v[m])/2};
// EDS 결과가 나온 웨이퍼의 median 수율. 없으면 null
function edsYield(i){
  const lots=i.lots.filter(l=>l.yld),n=wafers(lots);
  if(!n)return null;
  const y=median(lots,l=>l.yld),good=median(lots,l=>l.good),gap=y-good;
  return {n,y:y.toFixed(1)+'%',good:good.toFixed(1)+'%',gap:(gap<0?'▼':'▲')+Math.abs(gap).toFixed(1),low:gap<=-5};
}
const drop=q=>`<em class="drop ${q.low?'low':''}" title="양호 수율과의 차이(%p)">${q.gap}</em>`;
// 수율 한 줄: 양호 · 사고 · 차이 · 계산에 쓴 장수
const yields=q=>q?`<span class="yields"><small>수율</small><span>양호 <b>${q.good}</b></span><span>사고 <b class="${q.low?'low':''}">${q.y}</b></span>${drop(q)}<small class="n" title="EDS 결과가 나온 웨이퍼 수">계산 ${fmt(q.n)}장</small></span>`:'';
// 숫자 한 줄: 왼쪽 끝에 사고 · 재공 · 비율, 오른쪽 끝에 사고 수율 · 양호 수율 · 수율 GAP
const stats=(bad,p,q)=>{
  const cell=(name,v,c='')=>`<span><small>${name}</small><b class="${c}">${v}</b></span>`,low=q?.low?'low':'';
  return `<div class="nums"><span class="qtys" title="재공 ${fmt(p.wip)}장 중 사고 ${fmt(bad)}장">${cell('사고',K(bad))}${cell('재공',K(p.wip))}${cell('비율',pct(bad,p.wip))}</span>${q
    ?`<span class="ylds" title="EDS 결과가 나온 ${fmt(q.n)}장의 median, 양호와의 차이 ${q.gap}%p">${cell('사고 수율',q.y,low)}${cell('양호 수율',q.good)}${cell('수율 GAP',q.gap,low)}</span>`:''}</div>`;
};
const only=i=>[{name:'사고',lots:i.lots,lead:i.lead,c:split?ink(i):'var(--wave0)'}];
const facts=i=>{const h=hold(i);
  return `<div class="line lower"><div class="interval"></div><div class="between swap">${arrival(i)<=0?next(i):'<span></span>'}<span>${h?`<span title="공정 진행을 멈추고 보류 중인 lot 수">HOLD <b>${h}</b> lot</span>`:''}</span></div></div>`};
// 여러 제품에 걸친 사고: 0 = 모두 합친 물량, 1부터 제품 하나씩
const shownAt={};
function incidentCard(e){
  const many=e.parts.length,k=shownAt[e.id]??0,i=k?e.parts[k-1]:e,p=scope(i),v=i.states.fabin,q=edsYield(i);
  return `<div class="slot" data-event="${e.id}"><button type="button" class="item" data-id="${i.key}" aria-label="${i.id} ${i.title} ${i.product} 상세 보기">
    <span class="between">${many>1?`<span class="identity"><small>${i.id}　${i.line}</small><strong>${i.title}</strong></span>`:identity(i)}${eta(i)}</span>
    ${stats(v,p,q)}
    <span class="visual">${view.plot(p,only(i),CW,CH)}</span>
    ${tracker(i,{w:CW,x0:24,gap:(CW-98)/3,ns:11.5,h:69,cy:27,k:TK,min:14,fs:12,thick:300,show:K})}${facts(i)}</button>${many>1?`<div class="step" role="group" aria-label="제품 바꿔 보기" title="휠로도 제품을 바꿀 수 있습니다">
      <button type="button" data-move="-1" aria-label="이전 제품" ${k?'':'disabled'}>−</button><span aria-live="polite">${k?`${i.product} <small>${k}/${many}</small>`:i.product}</span><button type="button" data-move="1" aria-label="다음 제품" ${k<many?'':'disabled'}>+</button></div>`:''}</div>`;
}
function move(slot,by){
  const e=cases.find(i=>i.id===slot.dataset.event),k=shownAt[e.id]??0,to=Math.max(0,Math.min(e.parts.length,k+by));
  if(to===k)return;
  shownAt[e.id]=to;
  slot.outerHTML=incidentCard(e);
  return main.querySelector(`[data-event="${e.id}"]`);
}
main.addEventListener('click',e=>{
  const b=e.target.closest('[data-move]');
  if(!b)return;
  const slot=move(b.closest('.slot'),Number(b.dataset.move));
  (slot.querySelector(`[data-move="${b.dataset.move}"]:enabled`)??slot.querySelector('[data-move]:enabled')).focus();
});
let turned=0;
main.addEventListener('wheel',e=>{
  const step=e.target.closest('.step');
  if(!step)return;
  e.preventDefault();
  if(!e.deltaY||e.timeStamp-turned<120)return; // 터치패드는 한 번에 여러 신호를 보낸다
  turned=e.timeStamp;
  move(step.closest('.slot'),Math.sign(e.deltaY));
},{passive:false});
function card(p){
  const rows=p.parts.slice().sort((a,b)=>b.states.fabin-a.states.fabin),n=rows.length,q=edsYield(p);
  return `<section class="item" data-product="${p.id}" aria-label="${p.id}">
    <div class="between"><h2>${p.id}</h2>${eta(p,next(p))}</div>
    ${stats(p.inFab,p,q)}
    <div class="visual">${view.plot(p,groupsOf(p),W,H-n*25)}</div>
    ${tracker(p,{w:W,x0:24,gap:(W-98)/3,ns:11.5,h:69,cy:27,k:TK,min:14,fs:12,thick:300,show:K})}
    <div class="foot"><div class="rows">${rows.map(i=>{const y=edsYield(i);return `<button type="button" class="row" data-id="${i.key}" title="${i.id} ${i.title}${y?`\n수율(median) 양호 ${y.good} → 사고 ${y.y} (${y.gap}%p, ${fmt(y.n)}장)`:''}" aria-label="${i.id} ${i.title} 상세 보기">
      <i style="background:${split?ink(i):'var(--wave0)'}"></i><span class="t">${i.title}</span>${y?`<span class="y"><b class="${y.low?'low':''}">${y.y}</b> ${drop(y)}</span>`:''}<span class="w">${K(i.states.fabin)}</span><span class="d" title="${leadLine(firstLot(i.lots))}"><small>${md(arrival(i))}</small> ${badge(arrival(i))}</span></button>`}).join('')}</div><div class="interval"></div></div>
  </section>`;
}
// 주별 Fab-Out량 색: 사고와 재공 - 사고를 20가지씩 따로 고른다. Step별 현황에는 쓰지 않는다
const TONES={
  wave0:{name:'사고',at:8,list:[['파랑','#3e63dd'],['분홍','#ff5fa2'],['연분홍','#ffb8d2'],['자홍','#c2255c'],['빨강','#e03131'],['산호','#ff8577'],['주황','#ff8a3d'],['살구','#ffc09a'],['노랑','#ffd43b'],['연노랑','#ffec99'],['연두','#b5e25f'],['초록','#37a24b'],['민트','#8ce0c4'],['청록','#19b8a6'],['하늘','#7ccbf7'],['남색','#1f2f56'],['보라','#8b5cf6'],['연보라','#cbb8fb'],['갈색','#94602f'],['회색','#9aa3b2']]},
  stock:{name:'재공 - 사고',at:16,list:[['검정','#16181d'],['진회색','#4a5060'],['회색','#8a92a1'],['연회색','#dfe3ea'],['남색','#22366b'],['청회색','#5b7391'],['연하늘','#bfe0f7'],['하늘','#8fc1ea'],['진초록','#1b5043'],['올리브','#6f7a3a'],['민트','#c9ecdf'],['연두','#d9ecae'],['연노랑','#fbe49a'],['노랑','#f5c451'],['살구','#ffd5bd'],['베이지','#eadfcb'],['보라','#8b5cf6'],['연분홍','#f9d0de'],['연보라','#d9d2f5'],['진보라','#43306f']]}
};
const inkOn=c=>{const [r,g,b]=[1,3,5].map(k=>parseInt(c.slice(k,k+2),16));return r*.299+g*.587+b*.114>140?'#111':'#fff'};
const paint=()=>Object.entries(TONES).forEach(([key,t])=>{
  const c=t.list[t.at][1],css=document.body.style;
  if(view.wave){css.removeProperty('--'+key);css.removeProperty(`--${key}-ink`)}
  else{css.setProperty('--'+key,c);css.setProperty(`--${key}-ink`,inkOn(c))}
});
main.addEventListener('click',e=>{
  const b=e.target.closest('[data-tone]');
  if(!b)return;
  TONES[b.dataset.tone].at=Number(b.dataset.n);
  main.querySelectorAll(`[data-tone="${b.dataset.tone}"]`).forEach(x=>x.setAttribute('aria-pressed',x===b));
  paint();
});
render=()=>{
  const order=Number(main.querySelector('.orders [aria-pressed=true]').dataset.order),get=ORDERS[order][1],family=main.dataset.family;
  const by=list=>order===3?list:list.slice().sort((a,b)=>get(b)-get(a)||b.target-a.target);
  split=want&&!!family;
  const rows=by(products.filter(p=>!family||p.family===family));
  main.dataset.mode='plot';
  // 맨 위 요약: 제품군별 사고 · 재공 · 비중. 고른 제품군만 진하게
  main.querySelector('.summary').innerHTML=`<div class="fams">${[['DRAM','DRAM'],['Flash','Flash'],['전체','']].map(([name,key])=>{
    const ps=products.filter(p=>!key||p.family===key),bad=sum(ps,p=>p.inFab),wip=sum(ps,p=>p.wip);
    return `<span class="${key===(family??'')?'on':''}" title="${name} ${ps.length}개 제품\n사고 ${fmt(bad)}장 / 재공 ${fmt(wip)}장"><strong>${name}</strong><small>사고</small><b>${K(bad)}</b><small>재공</small><b>${K(wip)}</b><small>비중</small><b>${pct(bad,wip)}</b></span>`;
  }).join('')}</div>`;
  main.querySelector('.explain').innerHTML=view.wave
    ?legend([['재공','var(--wave1)'],...(split?[]:[['사고','var(--wave0)']]),['폐기',C.scrap]])
    :`<div class="pick">${Object.entries(TONES).map(([key,t])=>`<span>${t.name}${t.list.map(([name,c],n)=>`<button type="button" data-tone="${key}" data-n="${n}" aria-pressed="${t.at===n}" aria-label="${t.name} ${n+1}번 ${name}" title="${name}" style="background:${c};color:${inkOn(c)}!important">${n+1}</button>`).join('')}</span>`).join('')}</div>`;
  const grid=main.querySelector('.cases');
  grid.classList.toggle('byproduct',!!family);
  paint();
  grid.innerHTML=family?rows.map(card).join(''):by(cases).map(incidentCard).join('');
  const key=[family,order].join();
  if(grid.dataset.key!==key){grid.scrollTop=0;grid.dataset.key=key}
  const toggle=main.querySelector('.toggle');
  if(toggle)toggle.hidden=!family;
  const only=main.querySelector('.solo');
  if(only)only.hidden=!!view.wave;
};
showPlot=(target,i)=>{
  const p=scope(i),q=edsYield(i),g=only(i),inFab=i.states.fabin;
  target.hidden=false;
  target.innerHTML=`<strong>${view.wave?p.id+' 재공 중 이 사고':'주별 Fab-Out량'}</strong><div class="visual">${view.plot(p,g,568,view.wave?270:220)}</div>
    ${view.wave?'<div class="interval"></div><input type="range" min="0" max="9" aria-label="공정 진행도 구간">':''}
    <strong>단계별 현재 위치</strong>${tracker(i,{k:TK,thick:300})}`;
  modal.querySelector('.reading .metrics').outerHTML=metrics([['제품 재공',fmt(p.wip)+'장'],['FAB 내 사고',fmt(inFab)+'장'],['사고 전체',fmt(i.target)+'장'],['잔여 위험',fmt(i.risk)+'장'],['첫 도착',`<small>${md(arrival(i))}</small> ${badge(arrival(i))}`],['마지막 도착',`<small>${md(lastDay(i))}</small> ${badge(lastDay(i))}`]]);
  modal.querySelector('.share').outerHTML=`<div class="bar"><i style="width:${pct(inFab,p.wip)}"></i></div><small>제품 재공 중 이 사고 ${pct(inFab,p.wip)}</small>${q?`<h3>EDS 수율 <small>median</small></h3>${yields(q)}`:''}`;
  if(!view.wave)return;
  const slider=target.querySelector('input'),figure=target.querySelector('.visual');
  const select=n=>{slider.value=n;read(target,p,g,Number(n),568)};
  select(Math.min(9,Math.floor(i.lead.prog/i.fabOut*10)));
  figure.onpointermove=e=>select(slot(e,figure,568));
  slider.oninput=()=>select(slider.value);
};
// 임박순: 다가오는 첫 도착이 먼저, 이미 도착한 것은 그 뒤
ORDERS[0][1]=i=>{const n=arrival(i);return n>0?-n:n-100};
ORDERS[1][1]=x=>x.inFab??x.states.fabin;
ORDERS[3]=['번호순',()=>0];
mount({views:[{label:'Step별 현황',wave:true,plot:wave},{label:'주별 Fab-Out량',plot:weeks}],
  tip:'표본 데이터입니다.　사고를 선택하면 상세 내역이 열립니다.'});
main.querySelector('.key').prepend(main.querySelector('.families'));
main.querySelector('.views').insertAdjacentHTML('afterend','<button type="button" class="toggle" aria-pressed="false" hidden>사고별로 나누기</button><button type="button" class="toggle solo" aria-pressed="false" hidden>사고만 보기</button>');
main.querySelector('.solo').onclick=e=>{solo=!solo;e.currentTarget.setAttribute('aria-pressed',solo);render()};
main.querySelector('.toggle').onclick=e=>{want=!want;e.currentTarget.setAttribute('aria-pressed',want);render()};
render();
