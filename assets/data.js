// 공통 샘플 데이터 (시안 10종 공유). 실제 연동 시 FastAPI 응답이 같은 모양(window.DATA)을 채운다.
// 규칙: 공정 진행도 prog 0.0~100.0, FAB Out 지점은 제품군별 고정 (DRAM 40.0 / Flash 80.0).
(function () {
  const TODAY = new Date(2026, 11, 19);
  const FAB_OUT = { DRAM: 40.0, Flash: 80.0 };
  const STAGES = [
    { key: 'scrap',  label: 'Scrap' },
    { key: 'fabin',  label: 'FAB In' },
    { key: 'fabout', label: 'FAB Out' },
    { key: 'eds',    label: 'EDS' },
    { key: 'pkg',    label: 'PKG' },
    { key: 'ship',   label: '출하' }
  ];
  const CAUSES = ['설비 이상', '공정 조건', '자재/소모품', '오염/Particle', '측정/검사'];

  function rng(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const fmtDate = d => String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const addDays = n => { const d = new Date(TODAY); d.setDate(d.getDate() + n); return d; };

  // [id, 심각도, 제목, 원인, 라인, 세대, 제품, 사고step들, 시작진행도, 상태별 wafer(scrap,fabin,fabout,eds,pkg,ship), 보고서 요약, 조치]
  const RAW = [
    ['Q-1201', '긴급', 'ETCH 챔버 파티클 급증', '오염/Particle', 'M14', '1b', 'DRAM-A', ['ETCH-C3', 'CLN-W2'], 8, [25, 204, 34, 58, 0, 0],
      'ETCH-C3 챔버 세정 주기 초과로 파티클이 급증, 후속 CLN-W2 세정 후에도 결함이 잔존. 12/08~12/12 처리 lot이 대상이며 EDS 수율 결과로 최종 scrap 범위를 결정한다.', ['챔버 PM 완료', '세정 조건 상향', '선두 lot EDS 수율 모니터링']],
    ['Q-1202', '주의', 'Photo overlay drift', '설비 이상', 'M15', '1a', 'DRAM-B', ['PHOTO-L7'], 10, [75, 188, 0, 0, 0, 0],
      'Scanner L7 stage 보정 오차로 overlay가 규격을 초과. 재작업 불가 lot 75 wafer scrap 확정, 잔여는 FAB 진행 중.', ['Stage 재보정', '재작업 가능 lot 분리', 'overlay 전수 측정']],
    ['Q-1203', '긴급', 'NAND 채널홀 CD 편차', '공정 조건', 'M16', '1c', 'NAND-C', ['ETCH-H1', 'DEP-N4', 'CMP-P2'], 48, [35, 302, 0, 0, 0, 0],
      '채널홀 식각 CD가 상한을 이탈, 이후 증착/CMP step까지 영향이 누적. 3개 step에 걸쳐 물량이 분산되어 있다.', ['식각 레시피 롤백', '3 step 전수 CD 측정', '선두 lot FAB Out 후 EDS 우선 투입']],
    ['Q-1204', '관찰', 'CVD 박막 두께 이상', '공정 조건', 'M14', '1a', 'DRAM-A', ['CVD-D5', 'MET-T2'], 12, [20, 167, 20, 13, 0, 0],
      'CVD-D5 가스 유량 편차로 박막 두께가 +2.1% 이탈. 영향 제한적으로 판단되며 EDS 결과로 종결 검토.', ['유량 MFC 교정', '두께 측정 샘플 확대']],
    ['Q-1205', '주의', 'CMP 스크래치 다발', '자재/소모품', 'M16', '1b', 'DRAM-B', ['CMP-P6'], 4, [95, 178, 0, 0, 0, 0],
      '신규 Slurry lot 투입 후 STI CMP scratch 증가. 해당 기간 처리분 95 wafer를 scrap 확정.', ['Slurry lot 격리', '패드 교체', '대체 Slurry 검증']],
    ['Q-1206', '주의', 'WET 약액 오염', '자재/소모품', 'M16', '1c', 'NAND-C', ['WET-S4', 'CLN-W9'], 30, [25, 154, 38, 25, 25, 0],
      'WET-S4 약액 보충 lot의 금속 불순물 초과. 일부 lot이 이미 EDS/PKG 단계에 도달.', ['약액 전량 교체', 'EDS 수율 선행 확인', '신뢰성 테스트 요청']],
    ['Q-1207', '관찰', 'Implant dose 편차', '설비 이상', 'M15', '1c', 'DRAM-B', ['IMP-I2', 'IMP-I5', 'ANL-A1'], 14, [35, 199, 0, 0, 0, 0],
      'IMP-I2 빔 전류 드리프트로 dose가 -1.8% 편차. 두 imp step과 후속 anneal이 영향 범위.', ['빔 전류 재보정', 'Sheet Rs 전수 확인']],
    ['Q-1208', '종결임박', 'Metal 배선 Void', '공정 조건', 'M15', '1c', 'NAND-C', ['MET-M3'], 60, [25, 107, 0, 24, 25, 30],
      'MET-M3 gap-fill 조건 보정으로 재발 없음. 선행 lot EDS 결과 정상, 잔여 물량 모니터링 후 종결 예정.', ['조건 보정 완료', '재발 없음 3주 확인']],
    ['Q-1209', '긴급', 'Gate oxide 두께 편차', '설비 이상', 'M14', '1b', 'DRAM-A', ['GOX-F4', 'POLY-D2'], 6, [40, 150, 60, 80, 40, 20],
      'Furnace #4 온도 프로파일 이상으로 GOX 두께 편차. 일부 lot은 이미 출하되어 신뢰성(TDDB) 결과 대기 중.', ['Furnace 온도 재보정', 'TDDB 신뢰성 시험', '출하 lot 추적']],
    ['Q-1210', '주의', 'Overlay 측정 오판', '측정/검사', 'M16', '1a', 'NAND-C', ['MET-O1'], 55, [0, 120, 40, 100, 60, 50],
      '측정 장비 offset 오류로 정상 lot이 불량으로 오판되어 hold 발생. 실제 영향 확인을 위해 EDS 병행 평가.', ['측정 offset 보정', 'Hold lot 재측정 후 해제']]
  ];

  // 단계별 진행도 구간 (FAB Out 기준 fo 에 따라)
  function band(stage, fo, lo) {
    if (stage === 'fabin' || stage === 'scrap') return [lo, fo - 0.6];
    if (stage === 'fabout') return [fo, fo + 2.4];
    if (stage === 'eds') return [fo + 2.6, fo + (100 - fo) * 0.45];
    if (stage === 'pkg') return [fo + (100 - fo) * 0.48, fo + (100 - fo) * 0.78];
    return [fo + (100 - fo) * 0.82, 99.6];
  }

  const incidents = RAW.map((r, idx) => {
    const R = rng(1000 + idx * 77);
    const [id, sev, title, cause, line, gen, product, steps, lo, w, report, actions] = r;
    const family = product.startsWith('DRAM') ? 'DRAM' : 'Flash';
    const fo = FAB_OUT[family];
    const states = { scrap: w[0], fabin: w[1], fabout: w[2], eds: w[3], pkg: w[4], ship: w[5] };
    const target = w.reduce((a, b) => a + b, 0);
    const lots = [];
    let seq = 0;
    STAGES.forEach(s => {
      let left = states[s.key];
      while (left > 0) {
        const wf = Math.min(left, 25 - (R() < 0.2 ? Math.floor(R() * 12) : 0));
        left -= wf; seq++;
        const [a, b] = band(s.key, fo, lo);
        const prog = +(a + R() * (b - a)).toFixed(1);
        const inFab = s.key === 'fabin' || s.key === 'scrap';
        const step = steps[Math.min(steps.length - 1, Math.floor(R() * steps.length))];
        const rs = R();
        const lotStatus = s.key === 'fabin' ? (rs < 0.17 ? 'HOLD' : rs < 0.38 ? 'WAIT' : 'RUN') : null;
        const etaDays = s.key === 'fabin' ? Math.max(1, Math.round((fo - prog) / fo * 18 + 1 + R() * 2)) : (s.key === 'scrap' ? null : -Math.round(1 + R() * 9));
        const prio = s.key === 'fabin' ? (R() < 0.3 ? 'P1' : R() < 0.6 ? 'P2' : 'P3') : null;
        lots.push({
          lotid: 'ZK' + (1000 + idx * 137 + seq * 31 + Math.floor(R() * 29)) + '.' + (1 + Math.floor(R() * 3)),
          wf, stage: s.key, step: inFab ? step : null, prog, kind: steps.indexOf(step) >= 0 ? step : steps[0],
          fabOut: etaDays === null ? null : fmtDate(addDays(etaDays)), etaDays, status: lotStatus, prio
        });
      }
    });
    // 양호 lot: 사고 범위 안의 비사고 lot
    const minP = Math.min(...lots.map(l => l.prog)), maxP = Math.max(...lots.map(l => l.prog));
    const goodLots = [];
    const gN = Math.round(target / 25 * (0.7 + R() * 0.6));
    for (let i = 0; i < gN; i++) goodLots.push({ lotid: 'GD' + (2000 + idx * 90 + i), wf: 25, prog: +(minP + R() * (maxP - minP)).toFixed(1) });
    const inFabLots = lots.filter(l => l.stage === 'fabin');
    const lead = inFabLots.length ? inFabLots.reduce((a, b) => b.prog > a.prog ? b : a) : null;
    const leadEta = lead ? lead.etaDays : null;
    const scrapDaily = Array.from({ length: 14 }, (_, i) => Math.round(states.scrap * Math.pow((i + 1) / 14, 1.6)));
    return {
      id, sev, title, cause, line, gen, product, family, fabOut: fo, steps, report, actions,
      target, states, lots, goodLots, goodWafers: goodLots.reduce((a, l) => a + l.wf, 0),
      scrap: states.scrap, risk: states.fabin + states.fabout + states.eds,
      range: [+Math.max(0, minP - 3).toFixed(1), +Math.min(100, maxP + 3).toFixed(1)],
      lead, leadEta, scrapDaily
    };
  });

  const sum = (arr, f) => arr.reduce((a, x) => a + f(x), 0);
  const byKey = (keyFn) => {
    const m = {};
    incidents.forEach(i => { const k = keyFn(i); (m[k] = m[k] || { name: k, count: 0, target: 0, scrap: 0, risk: 0, good: 0 });
      m[k].count++; m[k].target += i.target; m[k].scrap += i.scrap; m[k].risk += i.risk; m[k].good += i.goodWafers; });
    return Object.values(m).sort((a, b) => b.target - a.target);
  };
  // 일자별 FAB Out 도래 예정 wafer (오늘~D+20)
  const due = Array.from({ length: 21 }, (_, d) => ({ day: d, wafers: 0 }));
  incidents.forEach(i => i.lots.forEach(l => { if (l.stage === 'fabin' && l.etaDays >= 0 && l.etaDays <= 20) due[l.etaDays].wafers += l.wf; }));

  window.DATA = {
    today: fmtDate(TODAY), todayFull: '2026-12-19', fabOut: FAB_OUT, stages: STAGES, causes: CAUSES, incidents,
    agg: {
      count: incidents.length, target: sum(incidents, i => i.target), scrap: sum(incidents, i => i.scrap), risk: sum(incidents, i => i.risk),
      good: sum(incidents, i => i.goodWafers), stageTotals: STAGES.map(s => ({ key: s.key, label: s.label, wafers: sum(incidents, i => i.states[s.key]) })),
      bySeverity: byKey(i => i.sev), byCause: byKey(i => i.cause), byProduct: byKey(i => i.product), byLine: byKey(i => i.line), byFamily: byKey(i => i.family),
      holdLots: sum(incidents, i => i.lots.filter(l => l.status === 'HOLD').length),
      p1Lots: sum(incidents, i => i.lots.filter(l => l.prio === 'P1').length),
      leadSoon: incidents.filter(i => i.leadEta !== null && i.leadEta <= 5).length,
      due
    },
    fmtDate
  };
})();
