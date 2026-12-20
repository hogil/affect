/* w01/w02 공용 보조: 집계/선두 lot/모달 본문 HTML. data.js, wave.js 는 수정하지 않고 그대로 사용. */
(function () {
  var D = window.DATA;
  var STAGE_COL = { scrap: '#e5484d', fabin: '#f2a93b', fabout: '#3b82f6', eds: '#8b5cf6', pkg: '#ec4899', ship: '#22c55e', good: '#14b8a6' };
  var STAGE_LABEL = { scrap: 'Scrap', fabin: 'FAB In', fabout: 'FAB Out', eds: 'EDS', pkg: 'PKG', ship: '출하' };
  function counts(inc) {
    return {
      hold: inc.lots.filter(function (l) { return l.status === 'HOLD'; }).length,
      p1: inc.lots.filter(function (l) { return l.prio === 'P1'; }).length
    };
  }
  function lead(inc) {
    if (!inc.lead) return { lot: null, d: '선두 이탈', soon: false, prog: null };
    var d = inc.leadEta;
    return { lot: inc.lead.lotid, d: d <= 0 ? 'D-DAY' : 'D-' + d, soon: d <= 3, prog: inc.lead.prog };
  }
  function kpi() {
    var A = D.agg;
    return {
      count: A.count, target: A.target, scrap: A.scrap, risk: A.risk, good: A.good, hold: A.holdLots, p1: A.p1Lots,
      soon: D.incidents.filter(function (i) { return i.leadEta !== null && i.leadEta <= 3; }).length,
      causes: A.byCause, products: A.byProduct, due: A.due, stages: A.stageTotals
    };
  }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]; }); }
  function metrics(inc) {
    var c = counts(inc), L = lead(inc), s = inc.states;
    var rows = [['대상 wafer', inc.target], ['Scrap', s.scrap], ['FAB In', s.fabin], ['FAB Out 이후', s.fabout + s.eds + s.pkg + s.ship],
      ['양호 wafer', inc.goodWafers], ['잔여 위험', inc.risk], ['선두 lot', L.lot ? L.lot + ' · ' + L.d : L.d], ['HOLD / P1', c.hold + ' / ' + c.p1],
      ['라인 / 세대', inc.line + ' / ' + inc.gen], ['FAB Out 지점', inc.fabOut.toFixed(1)]];
    return '<div class="m-grid">' + rows.map(function (r) { return '<div class="m-cell"><span>' + r[0] + '</span><b>' + esc(r[1]) + '</b></div>'; }).join('') + '</div>';
  }
  function table(inc) {
    var ls = inc.lots.slice().sort(function (a, b) { return b.prog - a.prog; });
    var h = '<table class="m-table"><thead><tr><th>Lot</th><th>wafer</th><th>단계</th><th>step</th><th>진행도</th><th>FAB Out</th><th>D-day</th><th>상태</th><th>우선</th></tr></thead><tbody>';
    ls.forEach(function (l) {
      var eta = l.etaDays == null ? '–' : (l.etaDays >= 0 ? 'D-' + l.etaDays : 'D+' + (-l.etaDays));
      h += '<tr><td>' + l.lotid + '</td><td>' + l.wf + '</td><td><i style="background:' + STAGE_COL[l.stage] + '"></i>' + STAGE_LABEL[l.stage] + '</td><td>' + (l.step || l.kind || '–') +
        '</td><td>' + l.prog.toFixed(1) + '</td><td>' + (l.fabOut || '–') + '</td><td>' + eta + '</td><td>' + (l.status || '–') + '</td><td>' + (l.prio || '–') + '</td></tr>';
    });
    return h + '</tbody></table>';
  }
  function body(inc) {
    return '<div class="m-sec"><h4>보고서 요약</h4><p>' + esc(inc.report) + '</p></div>' +
      '<div class="m-sec"><h4>조치</h4><ol>' + inc.actions.map(function (a) { return '<li>' + esc(a) + '</li>'; }).join('') + '</ol></div>' +
      '<div class="m-sec"><h4>핵심 지표</h4>' + metrics(inc) + '</div>';
  }
  window.W = { COL: STAGE_COL, LABEL: STAGE_LABEL, counts: counts, lead: lead, kpi: kpi, esc: esc, body: body, table: table };
})();
