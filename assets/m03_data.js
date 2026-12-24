// M03 표본: data.js 의 사고 10건을 문안 틀로 삼아 DRAM 30 · Flash 20 제품과 크고 작은 사고를 만든다.
// GitHub Pages 화면과 DB 초기 자료(server/db.py init)에만 쓴다. 결과 모양은 서버의 /api/m03 과 같다(server/README.md).
(function(){
  const base=window.DATA,today=new Date(base.todayFull+'T00:00');
  let seed=20261219;
  const R=()=>{seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
  const between=(a,b)=>a+R()*(b-a);
  const day=n=>{const d=new Date(today);d.setDate(d.getDate()+n);return base.fmtDate(d)};
  // FAB 진행 물량 대비 사고 크기: 작은 사고가 많고 큰 사고는 드물다
  const size=p=>{const r=p.big?R()*.8:R();p.big=p.big||r>=.8;return r<.45?between(.004,.02):r<.8?between(.03,.09):between(.12,.3)};
  // 제품명은 라인 두 글자 + 제품 두 글자. 같은 AC 도 라인이 다르면 다른 제품이다: P1AC, P2AC. twin = 두 라인에서 만드는 제품
  const twin={AC:'P1AC',AD:'P2AC',BE:'P1BE',BF:'P3BE',CH:'P1CH',CJ:'P2CH',VE:'P1VE',VF:'P2VE',WC:'P2WC',WD:'P3WC'},nameOf=id=>id.slice(-2);
  const products=[],parts=[],stages=base.stages.filter(s=>s.key!=='fabout');
  const cut=(wafers,make)=>{const lots=[];for(let left=wafers;left>0;){const wf=Math.min(left,R()<.2?25-Math.floor(R()*12):25);left-=wf;lots.push(make(wf))}return lots};
  function incident(p,t){
    const fo=base.fabOut[p.family],n=parts.length,fabin=Math.max(25,Math.round(p.wip*size(p)));
    const lo=between(.05,.6)*fo,hi=Math.min(fo-.6,lo+between(.25,.6)*fo);
    // 일부 사고는 이미 FAB 을 지나 EDS·PKG·출하까지 흘러갔다
    const reach=R()<.45?0:1+Math.floor(R()*4),part=k=>k<=reach?Math.round(fabin*between(.05,.3)):0;
    const states={scrap:Math.round(fabin*between(.02,.25)),fabin,fabout:part(1),eds:part(2),pkg:part(3),ship:part(4)};
    const band={scrap:[lo,hi],fabin:[lo,hi],fabout:[fo,fo+2.4],eds:[fo+2.6,fo+(100-fo)*.45],pkg:[fo+(100-fo)*.48,fo+(100-fo)*.78],ship:[fo+(100-fo)*.82,99.6]};
    let seq=0;
    const past={fabout:[1,3],eds:[3,8],pkg:[8,14],ship:[14,20]}; // EDS 도착 뒤 지난 일수
    // FAB 을 나오면 곧 EDS 다. data.js 의 fabout 은 EDS 로 합친다. 결과가 나온 lot 에만 수율(yld)이 있다
    const loss=R()<.4?between(0,3):between(5,25);
    const yieldOf=key=>key==='fabout'?+(p.yld-loss).toFixed(1):key==='pkg'||key==='ship'||key==='eds'&&R()<.6?+Math.max(30,Math.min(99,p.yld-loss+between(-3,3))).toFixed(1):null;
    const lots=base.stages.flatMap(({key})=>cut(states[key],wf=>{
      const wip=key==='fabin',inFab=wip||key==='scrap',prog=+between(...band[key]).toFixed(1),rs=R(),rp=R();
      if(wip)R(); // 표본 숫자가 바뀌지 않게 난수 순서를 지킨다
      const etaDays=wip?Math.max(1,Math.ceil((1-prog/fo)*56)) // 앞선 lot 이 항상 먼저 도착한다
        :key==='scrap'?null:-Math.round(between(...past[key]));
      return {lotid:'ZK'+(10000+n*211+ ++seq)+'.'+(1+Math.floor(R()*3)),wf,stage:key==='fabout'?'eds':key,step:inFab?t.steps[Math.floor(R()*t.steps.length)]:null,prog,
        stepNo:p.id+String(Math.round(prog*10)*1000+(seq*7919+n*3571)%1000).padStart(6,'0'), // 제품명 + 6자리 step. AB337929 = 가로축 33.7
        fabOut:etaDays===null?null:day(etaDays),etaDays,status:wip?(rs<.12?'HOLD':rs<.35?'WAIT':'RUN'):null,prio:wip?(rp<.2?'P1':rp<.6?'P2':'P3'):null,yld:yieldOf(key)};
    }));
    states.eds+=states.fabout;delete states.fabout;
    const target=Object.values(states).reduce((a,b)=>a+b),lead=lots.filter(l=>l.stage==='fabin').reduce((a,b)=>b.prog>a.prog?b:a);
    parts.push({sev:t.sev,title:t.title,cause:t.cause,line:(R(),p.line),product:p.id,family:p.family,fabOut:fo,steps:t.steps,
      report:t.report.replace('재작업 불가 lot 75 wafer','재작업 불가 lot').replace('처리분 95 wafer를','처리분을'),actions:t.actions.map(a=>a.replace('FAB Out 후 ','')),
      target,states,lots,goodWafers:0,risk:states.fabin+states.eds,lead,leadEta:lead.etaDays});
  }
  [['DRAM','ABC',30,'Q-1203'],['Flash','VW',20,'Q-1209']].forEach(([family,name,count,skip])=>{
    for(let k=1;k<=count;k++){
      const two=name[Math.floor((k-1)/10)]+'ABCDEFGHJK'[(k-1)%10],id=twin[two]??14+k%3+two;
      const p={id,line:id.slice(0,2)+'L',family,wip:Math.round(between(40,160))*100,yld:+between(88,95).toFixed(1)};
      products.push(p); // big = 큰 사고는 제품당 하나까지
      const pool=base.incidents.filter(t=>t.id!==skip),r=R();
      for(let m=r<.12?1:r<.6?2:r<.88?3:4;m--;)incident(p,pool.splice(Math.floor(R()*pool.length),1)[0]);
    }
  });
  // 한 사고가 여러 제품에 걸친다: 같은 제품군에서 원인이 같은 물량 일부를 한 사고로 묶는다
  const groups=[];
  parts.forEach(q=>{
    const g=R()<.6&&groups.find(g=>g.length<g.max&&g[0].title===q.title&&g[0].family===q.family&&!g[0].states.eds===!q.states.eds&&g.every(o=>nameOf(o.product)!==nameOf(q.product)));
    if(g)g.push(q);else{const n=[q];n.max=2+Math.floor(R()*4);groups.push(n)}
  });
  const front=(a,b)=>b.prog>a.prog?b:a;
  const incidents=groups.map((g,n)=>{
    const id='Q-'+(1201+n),add=get=>g.reduce((a,q)=>a+get(q),0),lead=g.map(q=>q.lead).reduce(front);
    g.forEach(q=>{q.id=id;q.key=id+'@'+q.product});
    return {...g[0],key:id,product:g.length>1?'제품 '+g.length+'개':g[0].product,parts:g.slice().sort((a,b)=>b.states.fabin-a.states.fabin),
      lots:g.flatMap(q=>q.lots),states:Object.fromEntries(stages.map(({key})=>[key,add(q=>q.states[key])])),
      target:add(q=>q.target),risk:add(q=>q.risk),lead,leadEta:lead.etaDays};
  });
  // 발생일·등록일(표본, 오늘 = 0 인 날짜 차이). 발생은 가장 먼저 나온 lot 의 도착보다 앞서고, 등록은 발생 뒤 0~3일. 실제 연동 시 교체
  incidents.forEach((i,n)=>{
    const out=Math.max(0,...i.lots.map(l=>-(l.etaDays??0)));
    const occurred=-(out+1+Math.floor(R()*14)),registered=Math.min(0,occurred+Math.floor(R()*4));
    [i,...groups[n]].forEach(q=>Object.assign(q,{occurred,registered}));
  });
  // 제품 세대와 종류(표본): 두 글자 이름의 첫 글자 = 세대, 둘째 글자 = 종류
  const gens={A:'1a',B:'1b',C:'1c',V:'V8',W:'V9'},kinds={DRAM:['DDR5','LPDDR5','HBM3E','GDDR7'],Flash:['eSSD','cSSD','UFS']};
  products.forEach(p=>{const k=kinds[p.family];Object.assign(p,{gen:gens[nameOf(p.id)[0]],kind:k['ABCDEFGHJK'.indexOf(nameOf(p.id)[1])%k.length]})});
  // 저수율로 죽었거나 죽을 lot(표본, dead). EDS 결과가 있으면 양호보다 5%p 이상 낮은 lot, 없으면 예상. 실제 연동 시 품질 판정으로 교체
  parts.forEach(q=>{
    const good=products.find(p=>p.id===q.product).yld,out=q.lots.filter(l=>l.yld),low=l=>good-l.yld>=5;
    const risk=out.length?out.filter(low).length/out.length*.6:between(0,.4);
    q.lots.forEach(l=>{const r=R();l.dead=l.stage!=='scrap'&&(l.yld?low(l):r<risk)});
  });
  // 재공 중 사고가 아닌 물량: 공정 진행도 1/160 구간별 장수, 그리고 날짜별 Fab-Out 예정(지금 재공 / 앞으로 투입할 물량)
  const STEPS=160,DAYS=56,wip={},out={},goal={};
  products.forEach((p,k)=>{
    const add=(a,g)=>a.reduce((s,v)=>s+g(v),0),inFab=add(parts.filter(q=>q.product===p.id),q=>add(q.lots.filter(l=>l.stage==='fabin'),l=>l.wf));
    const w=Array.from({length:STEPS+1},(_,n)=>1+.2*Math.sin(8*n/STEPS+k*2)+.1*Math.sin(19*n/STEPS+k)),all=add(w,v=>v);
    wip[p.id]=w.map(v=>v*(p.wip-inFab)/all);
    const again=p.wip/add(wip[p.id],v=>v),days=Array(DAYS+1).fill(0);
    wip[p.id].forEach((v,n)=>days[Math.max(1,Math.ceil((1-n/STEPS)*DAYS))]+=v);
    out[p.id]=[...days.map((v,d)=>[d,v,0]),...days.map((v,d)=>[d+DAYS,0,v*again])].filter(r=>r[1]||r[2]);
    goal[p.id]=Array.from({length:16},(_,w)=>Math.round(p.wip/8*.9*(1+.06*((w%8+1+k)%3-1)))); // 내일부터 7일씩
  });
  window.RAW={asOf:base.todayFull,sample:true,
    products:products.map(({id,family,gen,kind,line,wip,yld})=>({id,family,gen,kind,line,wip,yld,fabOut:base.fabOut[family]})),wip,out,goal,
    incidents:incidents.map(i=>({id:i.id,title:i.title,sev:i.sev,cause:i.cause,report:i.report,actions:i.actions,occurred:i.occurred,registered:i.registered})),
    lots:parts.flatMap(q=>q.lots.map(({lotid,wf,stage,step,prog,stepNo,etaDays,status,prio,yld,dead})=>({incident:q.id,product:q.product,lotid,wf,stage,step,prog,stepNo,etaDays,status,prio,yld,dead})))};
})();
