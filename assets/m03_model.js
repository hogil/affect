// 받은 자료(RAW: 표본 또는 서버 /api/m03)를 화면이 쓰는 모양(DATA)으로 엮는다.
// lot 하나하나를 사고 · 제품으로 묶고, 물량 합계와 선두 lot 을 구한다.
window.buildData=raw=>{
  const stages=[['scrap','Scrap'],['fabin','FAB In'],['eds','EDS'],['pkg','PKG'],['ship','출하']].map(([key,label])=>({key,label}));
  const add=(list,get)=>list.reduce((a,v)=>a+get(v),0),front=list=>list.reduce((a,b)=>!a||b.prog>a.prog?b:a,null);
  const day=n=>{const d=new Date(raw.asOf+'T00:00');d.setDate(d.getDate()+n);return String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
  const product=new Map(raw.products.map(p=>[p.id,p])),incident=new Map(raw.incidents.map(i=>[i.id,i])),groups=new Map(raw.incidents.map(i=>[i.id,new Map()]));
  const seen=new Map(); // 사고 · 제품 묶음이 처음 나온 순서
  raw.lots.forEach(l=>{
    const g=groups.get(l.incident);
    if(!g.has(l.product)){g.set(l.product,[]);seen.set(l.incident+'@'+l.product,seen.size)}
    g.get(l.product).push({...l,fabOut:l.etaDays===null?null:day(l.etaDays)});
  });
  const measure=lots=>{
    const states=Object.fromEntries(stages.map(({key})=>[key,add(lots.filter(l=>l.stage===key),l=>l.wf)])),lead=front(lots.filter(l=>l.stage==='fabin'));
    return {lots,states,target:add(lots,l=>l.wf),risk:states.fabin+states.eds,lead,leadEta:lead?.etaDays??null};
  };
  const parts=[],incidents=[];
  groups.forEach((g,id)=>{
    if(!g.size)return; // lot 이 아직 연결되지 않은 사고는 그릴 것이 없다
    const list=[...g].map(([pid,lots])=>{const p=product.get(pid);return {...incident.get(id),key:id+'@'+pid,product:pid,line:p.line,family:p.family,fabOut:p.fabOut,goodWafers:0,...measure(lots)}});
    parts.push(...list);
    incidents.push({...list[0],key:id,product:list.length>1?'제품 '+list.length+'개':list[0].product,line:[...new Set(list.map(q=>q.line).filter(Boolean))].join(' · '),parts:list.slice().sort((a,b)=>b.states.fabin-a.states.fabin),...measure(list.flatMap(q=>q.lots))});
  });
  const order=new Map(raw.products.map((p,n)=>[p.id,n]));
  parts.sort((a,b)=>order.get(a.product)-order.get(b.product)||seen.get(a.key)-seen.get(b.key));
  return {todayFull:raw.asOf,sample:raw.sample,stages,parts,incidents,
    products:raw.products.map(p=>({...p,good:raw.wip[p.id]??Array(161).fill(0),out:raw.out[p.id]??[],goal:raw.goal[p.id]??[]}))};
};
