/* Wave: weighted-KDE density waveform. window.Wave, no deps.
   x axis is always 0..incident.fabOut (right end = FAB Out). Lots at/after FAB Out go to the "post" bucket. */
(function () {
  var POST = { fabout: 1, eds: 1, pkg: 1, ship: 1 };
  function isPost(l, fo) { return !!POST[l.stage] || l.prog >= fo; }
  // compute: pure. KDE on 0..fabOut, h = fabOut/16, one shared max for inc/scrap/good.
  function compute(inc, opt) {
    var n = (opt && opt.n) || 200, fo = inc.fabOut, h = fo / 16, i;
    var K = function (u) { return Math.exp(-0.5 * u * u); };
    function dens(lots, x) { var t = 0; for (var k = 0; k < lots.length; k++) t += lots[k].wf * K((x - lots[k].prog) / h); return t; }
    var inFab = inc.lots.filter(function (l) { return !isPost(l, fo); });
    var acc = inFab.filter(function (l) { return l.stage !== 'scrap'; });
    var scrap = inFab.filter(function (l) { return l.stage === 'scrap'; });
    var good = (inc.goodLots || []).filter(function (l) { return l.prog < fo; });
    var xs = [], a = [], s = [], g = [], max = 0;
    for (i = 0; i < n; i++) {
      var x = fo * i / (n - 1);
      xs.push(x); a.push(dens(acc, x)); s.push(dens(scrap, x)); g.push(dens(good, x));
      max = Math.max(max, a[i], s[i], g[i]);
    }
    var post = { fabout: 0, eds: 0, pkg: 0, ship: 0, goodPost: 0, leadOut: !inc.lead };
    inc.lots.forEach(function (l) { if (isPost(l, fo)) { var k = POST[l.stage] ? l.stage : 'fabout'; post[k] += l.wf; } });
    (inc.goodLots || []).forEach(function (l) { if (l.prog >= fo) post.goodPost += l.wf; });
    return { xs: xs, inc: a, scrap: s, good: g, max: max || 1, h: h, post: post };
  }
  function pts(xs, ys, x0, x1, y0, y1, max) {
    var lo = xs[0], span = xs[xs.length - 1] - lo || 1;
    return xs.map(function (x, i) { return [x0 + (x - lo) / span * (x1 - x0), y1 - ys[i] / max * (y1 - y0)]; });
  }
  var f = function (v) { return v.toFixed(1); };
  function linePath(xs, ys, x0, x1, y0, y1, max) {
    return pts(xs, ys, x0, x1, y0, y1, max).map(function (p, i) { return (i ? 'L' : 'M') + f(p[0]) + ' ' + f(p[1]); }).join('');
  }
  function areaPath(xs, ys, x0, x1, y0, y1, max, o) {
    var b = o && o.baseline != null ? o.baseline : y1, p = pts(xs, ys, x0, x1, y0, y1, max);
    return linePath(xs, ys, x0, x1, y0, y1, max) + 'L' + f(p[p.length - 1][0]) + ' ' + f(b) + 'L' + f(p[0][0]) + ' ' + f(b) + 'Z';
  }
  // geometry shared by wave + scatter: plot L..R (same px width for every cell), bucket bx..bx+bw (14% of plot)
  function geom(w, pad, x0) {
    pad = pad == null ? 8 : pad; x0 = x0 || 0;
    var pw = (w - 2 * pad) / 1.17, L = x0 + pad;
    return { L: L, R: L + pw, bx: L + pw * 1.03, bw: pw * 0.14, pw: pw };
  }
  var DEF = { fabin: '#f2a93b', fabout: '#3b82f6', eds: '#8b5cf6', pkg: '#ec4899', ship: '#22c55e', scrap: '#e5484d', good: '#14b8a6', axis: '#8a94a6', text: '#8a94a6' };
  function svg(inc, o) {
    o = o || {};
    var w = o.w || 400, h = o.h || 130, x0 = o.x0 || 0, y0 = o.y0 || 0, pad = o.pad != null ? o.pad : 8;
    var c = Object.assign({}, DEF, o.colors || {}), px = o.prefix || ('w' + inc.id + '_');
    var d = o.data || compute(inc, o), fo = inc.fabOut, G = geom(w, pad, x0), L = G.L, R = G.R;
    var top = y0 + (o.legend === false ? 2 : 16), base = y0 + h - 14;
    var s = '<defs><linearGradient id="' + px + 'gr" gradientUnits="userSpaceOnUse" x1="' + f(L) + '" x2="' + f(R) + '" y1="0" y2="0">' +
      '<stop offset="0" stop-color="' + c.fabin + '"/><stop offset=".7" stop-color="' + c.fabin + '"/><stop offset="1" stop-color="' + c.fabout + '"/></linearGradient></defs><g>';
    // amber inside FAB; tints toward FAB Out blue at the line. Post stages are drawn as the bucket (blue/purple/...) not as wave.
    s += '<path d="' + areaPath(d.xs, d.inc, L, R, top, base, d.max) + '" fill="url(#' + px + 'gr)" opacity=".75"/>';
    s += '<path d="' + areaPath(d.xs, d.scrap, L, R, top, base, d.max) + '" fill="' + c.scrap + '" opacity=".9"/>';
    s += '<path d="' + areaPath(d.xs, d.good, L, R, top, base, d.max) + '" fill="' + c.good + '" opacity=".18"/>';
    s += '<path d="' + linePath(d.xs, d.good, L, R, top, base, d.max) + '" fill="none" stroke="' + c.good + '" stroke-width="1.6" stroke-linejoin="round"/>';
    s += '<line x1="' + f(L) + '" x2="' + f(R) + '" y1="' + f(base) + '" y2="' + f(base) + '" stroke="' + c.axis + '" stroke-width=".8"/>';
    var step = fo <= 40 ? 10 : 20;
    for (var t = 0; t <= fo + 1e-6; t += step) {
      var tx = L + t / fo * (R - L);
      s += '<line x1="' + f(tx) + '" x2="' + f(tx) + '" y1="' + f(base) + '" y2="' + f(base + 3) + '" stroke="' + c.axis + '"/>' +
        '<text x="' + f(tx) + '" y="' + f(base + 12) + '" font-size="10" text-anchor="' + (t === 0 ? 'start' : t >= fo ? 'end' : 'middle') + '" fill="' + c.text + '">' + t + '</text>';
    }
    s += '<line x1="' + f(R) + '" x2="' + f(R) + '" y1="' + f(top - 2) + '" y2="' + f(base) + '" stroke="' + c.text + '" stroke-width="2.5"/>';
    s += '<text x="' + f(R - 4) + '" y="' + f(top + 6) + '" font-size="10" text-anchor="end" fill="' + c.text + '">FAB Out ' + fo.toFixed(1) + '</text>';
    if (o.lead !== false && inc.lead && inc.lead.prog < fo) {
      var lx = L + inc.lead.prog / fo * (R - L), i = Math.max(0, Math.min(d.xs.length - 1, Math.round(inc.lead.prog / fo * (d.xs.length - 1))));
      var ly = base - Math.max(d.inc[i], d.good[i]) / d.max * (base - top);
      s += '<line x1="' + f(lx) + '" x2="' + f(lx) + '" y1="' + f(ly - 9) + '" y2="' + f(ly) + '" stroke="' + c.text + '" stroke-width="1.5"/>' +
        '<circle cx="' + f(lx) + '" cy="' + f(ly - 12) + '" r="3.5" fill="none" stroke="' + c.fabin + '" stroke-width="1.6"/>';
    }
    // post bucket: stacked bar, height = wafers / incident.target over the full wave height
    var p = d.post, tot = p.fabout + p.eds + p.pkg + p.ship, bh = base - top, yy = base, bw = Math.min(G.bw * 0.55, 18), bx = G.bx;
    ['fabout', 'eds', 'pkg', 'ship'].forEach(function (k) {
      var hh = p[k] / (inc.target || tot || 1) * bh;
      if (hh <= 0) return;
      yy -= hh;
      s += '<rect x="' + f(bx) + '" y="' + f(yy) + '" width="' + f(bw) + '" height="' + f(hh) + '" fill="' + c[k] + '"/>';
    });
    s += '<text x="' + f(bx + bw + 3) + '" y="' + f(base - 2) + '" font-size="10" fill="' + c.text + '">' + tot + '</text>';
    s += '<text x="' + f(bx) + '" y="' + f(top + 6) + '" font-size="10" fill="' + c.text + '">이후</text>';
    s += '<line x1="' + f(bx) + '" x2="' + f(G.bx + G.bw) + '" y1="' + f(base) + '" y2="' + f(base) + '" stroke="' + c.axis + '" stroke-width=".8"/>';
    if (p.goodPost > 0) s += '<text x="' + f(bx) + '" y="' + f(base + 12) + '" font-size="10" fill="' + c.good + '">양호 ' + p.goodPost + '</text>';
    if (p.leadOut && tot > 0) s += '<text x="' + f(bx) + '" y="' + f(top + 18) + '" font-size="9" fill="' + c.text + '">선두 이탈</text>';
    if (o.legend !== false) {
      var ly0 = y0 + 8, items = [['사고 물량', c.fabin], ['Scrap', c.scrap], ['양호 물량(겹침)', c.good]], lx0 = L;
      items.forEach(function (it) {
        s += '<rect x="' + f(lx0) + '" y="' + f(ly0 - 6) + '" width="9" height="9" rx="2" fill="' + it[1] + '"/><text x="' + f(lx0 + 12) + '" y="' + f(ly0 + 2) + '" font-size="10" fill="' + c.text + '">' + it[0] + '</text>';
        lx0 += 12 + it[0].length * 10 * 0.95 + 10;
      });
    }
    return s + '</g>';
  }
  window.Wave = { compute: compute, areaPath: areaPath, linePath: linePath, svg: svg, geom: geom };
})();
