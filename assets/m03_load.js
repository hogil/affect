// 자료를 받은 뒤 화면 코드를 차례로 부른다.
// 서버(server/app.py)로 열면 DB, GitHub Pages 나 파일로 열면 서버가 없으므로 표본을 쓴다. 서버에서 실패하면 표본으로 바꾸지 않고 알린다.
(async()=>{
  const src=document.currentScript.src,assets=src.slice(0,src.lastIndexOf('/')+1),version=src.split('?')[1]??'';
  const load=name=>new Promise((done,fail)=>document.body.append(Object.assign(document.createElement('script'),{src:assets+name+'?'+version,onload:done,onerror:()=>fail(Error(name+' 을 불러오지 못했습니다'))})));
  const main=document.querySelector('main'),say=text=>{main.innerHTML='<p class="loading" role="status"></p>';main.firstChild.innerText=text};
  try{
    const model=load('m03_model.js');
    if(location.protocol==='file:'||location.hostname.endsWith('.github.io')){await load('data.js');await load('m03_data.js')}
    else{
      say('DB에서 불러오는 중입니다');
      const r=await fetch(new URL('../api/m03',assets),{cache:'no-store'}).catch(()=>{throw Error('서버에 연결하지 못했습니다')});
      if(!r.ok)throw Error((await r.json().catch(()=>null))?.detail??`서버 오류 (${r.status})`);
      window.RAW=await r.json();
    }
    await model;
    window.DATA=buildData(RAW);
    if(!DATA.incidents.length)throw Error('DB에 사고가 없습니다');
    for(const name of ['m_base.js','m_kit.js','m03.js'])await load(name);
  }catch(e){say('사고 현황을 표시하지 못했습니다\n'+e.message);console.error(e)}
})();
