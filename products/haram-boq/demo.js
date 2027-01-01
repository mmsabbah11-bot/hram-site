/* HARAM BOQ — browser demo that simulates the plugin workflow in AutoCAD. Vanilla JS + SVG. */
(function () {
  'use strict';
  var root = document.getElementById('boq-demo');
  if (!root) return;

  // ---- Plan geometry (Israel grid coordinates, around 200000 / 700000) ----
  var X0 = 200000, Y0 = 700000;
  var ITEMS = [
    { id: 'curb', no: '40.05.0010', desc: 'אבני שפה מבטון', unit: 'מ"א', kind: 'len', color: '#e0e0e0' },
    { id: 'pave', no: '40.06.0010', desc: 'ריצוף מדרכה', unit: 'מ"ר', kind: 'area', color: '#d9a441' },
    { id: 'asph', no: '51.02.0010', desc: 'מיסעת אספלט', unit: 'מ"ר', kind: 'area', color: '#8f8f8f' },
    { id: 'lamp', no: '08.10.0010', desc: 'עמודי תאורה', unit: "יח'", kind: 'count', color: '#f2d24b' },
    { id: 'sign', no: '51.30.0010', desc: 'תמרורים על עמוד', unit: "יח'", kind: 'count', color: '#e0554f' }
  ];
  var KIND_PREFIX = { len: 'L', area: 'A', count: 'N' };
  var KIND_NAME = { len: 'אורך', area: 'שטח', count: 'ספירה' };

  function rect(x1, y1, x2, y2) { return [[x1, y1], [x2, y1], [x2, y2], [x1, y2]]; }
  var ELS = [];
  function addEl(e) { ELS.push(e); return e; }
  // curbs: north side straight, south side with a corner radius at the side street is omitted; straight segment
  addEl({ id: 'curb-n', item: 'curb', type: 'line', pts: [[X0, Y0 + 10], [X0 + 40, Y0 + 10]] });
  addEl({ id: 'curb-s', item: 'curb', type: 'line', pts: [[X0, Y0], [X0 + 40, Y0]] });
  addEl({ id: 'asph', item: 'asph', type: 'poly', pts: rect(X0, Y0 + 0.15, X0 + 40, Y0 + 9.85) });
  addEl({ id: 'pave-n1', item: 'pave', type: 'poly', pts: rect(X0, Y0 + 10.15, X0 + 22, Y0 + 12.65) });
  addEl({ id: 'pave-n2', item: 'pave', type: 'poly', pts: rect(X0 + 22, Y0 + 10.15, X0 + 40, Y0 + 12.65) });
  addEl({ id: 'pave-s', item: 'pave', type: 'poly', pts: rect(X0, Y0 - 2.5, X0 + 40, Y0 - 0.15) });
  [6, 18, 30].forEach(function (dx, i) { addEl({ id: 'lamp-' + (i + 1), item: 'lamp', type: 'point', pts: [[X0 + dx, Y0 + 11.4]] }); });
  addEl({ id: 'sign-1', item: 'sign', type: 'point', pts: [[X0 + 3, Y0 - 1.3]] });
  addEl({ id: 'sign-2', item: 'sign', type: 'point', pts: [[X0 + 36.5, Y0 + 11.4]] });

  // ---- View transform ----
  var VB = { w: 900, h: 440 };
  var WX0 = X0 - 4, WX1 = X0 + 44, WY0 = Y0 - 5.2, WY1 = Y0 + 15.2;
  var S = VB.w / (WX1 - WX0);
  VB.h = Math.round((WY1 - WY0) * S);
  function sx(x) { return (x - WX0) * S; }
  function sy(y) { return (WY1 - y) * S; }
  function wx(px) { return WX0 + px / S; }
  function wy(py) { return WY1 - py / S; }

  var NS = 'http://www.w3.org/2000/svg';
  function el(name, attrs, parent) {
    var n = document.createElementNS(NS, name);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  }
  function fmt(n, d) { return n.toFixed(d); }
  function itemById(id) { for (var i = 0; i < ITEMS.length; i++) if (ITEMS[i].id === id) return ITEMS[i]; return null; }

  function plen(pts, closed) {
    var L = 0;
    for (var i = 1; i < pts.length; i++) L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    if (closed && pts.length > 2) L += Math.hypot(pts[0][0] - pts[pts.length - 1][0], pts[0][1] - pts[pts.length - 1][1]);
    return L;
  }
  function parea(pts) {
    var a = 0;
    for (var i = 0; i < pts.length; i++) { var j = (i + 1) % pts.length; a += pts[i][0] * pts[j][1] - pts[j][0] * pts[i][1]; }
    return Math.abs(a) / 2;
  }
  function bbox(pts) {
    var xs = pts.map(function (p) { return p[0]; }), ys = pts.map(function (p) { return p[1]; });
    return { x0: Math.min.apply(null, xs), x1: Math.max.apply(null, xs), y0: Math.min.apply(null, ys), y1: Math.max.apply(null, ys) };
  }
  function centroid(pts) {
    var a = 0, cx = 0, cy = 0;
    for (var i = 0; i < pts.length; i++) {
      var j = (i + 1) % pts.length, f = pts[i][0] * pts[j][1] - pts[j][0] * pts[i][1];
      a += f; cx += (pts[i][0] + pts[j][0]) * f; cy += (pts[i][1] + pts[j][1]) * f;
    }
    if (Math.abs(a) < 1e-9) { var b = bbox(pts); return [(b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2]; }
    return [cx / (3 * a), cy / (3 * a)];
  }
  function isAxisRect(pts) {
    if (pts.length !== 4) return false;
    for (var i = 0; i < 4; i++) { var j = (i + 1) % 4; if (Math.abs(pts[i][0] - pts[j][0]) > 1e-6 && Math.abs(pts[i][1] - pts[j][1]) > 1e-6) return false; }
    return true;
  }
  function inPoly(p, pts) {
    var c = false;
    for (var i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      var xi = pts[i][0], yi = pts[i][1], xj = pts[j][0], yj = pts[j][1];
      if ((yi > p[1]) !== (yj > p[1]) && p[0] < (xj - xi) * (p[1] - yi) / (yj - yi) + xi) c = !c;
    }
    return c;
  }
  function distSeg(p, a, b) {
    var dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy;
    var t = l2 ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2)) : 0;
    return Math.hypot(p[0] - (a[0] + t * dx), p[1] - (a[1] + t * dy));
  }

  // ---- DOM ----
  var svg = root.querySelector('.demo-stage svg');
  var statusEl = root.querySelector('.demo-status');
  var coordsEl = root.querySelector('.demo-coords');
  var tbody = root.querySelector('.demo-table tbody');
  var itemsBox = root.querySelector('.demo-items');
  var btnDraw = root.querySelector('[data-act="draw"]');
  var btnFinish = root.querySelector('[data-act="finish"]');
  var btnUndo = root.querySelector('[data-act="undo"]');
  var btnReset = root.querySelector('[data-act="reset"]');
  var btnExport = root.querySelector('[data-act="export"]');

  svg.setAttribute('viewBox', '0 0 ' + VB.w + ' ' + VB.h);
  var gGrid = el('g', { 'class': 'grid' }, svg);
  var gAxis = el('g', { 'class': 'axis' }, svg);
  for (var gx = Math.ceil(WX0 / 5) * 5; gx <= WX1; gx += 5) {
    el('line', { x1: sx(gx), y1: 0, x2: sx(gx), y2: VB.h }, gGrid);
    var tx = el('text', { x: sx(gx) + 3, y: VB.h - 5 }, gAxis); tx.textContent = String(gx);
  }
  for (var gy = Math.ceil(WY0 / 5) * 5; gy <= WY1; gy += 5) {
    el('line', { x1: 0, y1: sy(gy), x2: VB.w, y2: sy(gy) }, gGrid);
    var ty = el('text', { x: 4, y: sy(gy) - 3 }, gAxis); ty.textContent = String(gy);
  }
  var gPlan = el('g', {}, svg);
  var gHi = el('g', {}, svg);
  var gTags = el('g', {}, svg);
  var gDraft = el('g', {}, svg);

  // background drawing: road edges already curbs; add sidewalk outer edges, paving joints, lane center line
  function line(a, b, attrs, parent) {
    var o = { x1: sx(a[0]), y1: sy(a[1]), x2: sx(b[0]), y2: sy(b[1]) };
    for (var k in attrs) o[k] = attrs[k];
    return el('line', o, parent || gPlan);
  }
  function polyPoints(pts) { return pts.map(function (p) { return sx(p[0]).toFixed(1) + ',' + sy(p[1]).toFixed(1); }).join(' '); }

  var nodes = {};
  ELS.forEach(function (e) {
    var g = el('g', { 'class': 'demo-el', 'data-id': e.id }, gPlan);
    nodes[e.id] = g;
    if (e.type === 'poly') {
      var fill = e.item === 'asph' ? '#1a1d21' : '#2a2620';
      el('polygon', { points: polyPoints(e.pts), fill: fill, stroke: e.item === 'asph' ? '#5d646c' : '#9a8456', 'stroke-width': 1 }, g);
      if (e.item === 'pave') {
        // paving joints every 0.5 m, drawn as a light pattern of lines
        var b = bbox(e.pts);
        for (var x = b.x0 + 0.5; x < b.x1 - 0.01; x += 0.5) line([x, b.y0], [x, b.y1], { stroke: '#4a4334', 'stroke-width': 0.6 }, g);
        var ym = (b.y0 + b.y1) / 2;
        line([b.x0, ym], [b.x1, ym], { stroke: '#4a4334', 'stroke-width': 0.6 }, g);
      }
    } else if (e.type === 'line') {
      line(e.pts[0], e.pts[1], { stroke: '#d0d0d0', 'stroke-width': 2.2 }, g);
      // wide invisible hit area
      line(e.pts[0], e.pts[1], { stroke: 'transparent', 'stroke-width': 16 }, g);
    } else if (e.item === 'lamp') {
      var p = e.pts[0], cx = sx(p[0]), cy = sy(p[1]);
      el('circle', { cx: cx, cy: cy, r: 6.5, fill: 'none', stroke: '#f2d24b', 'stroke-width': 1.6 }, g);
      el('circle', { cx: cx, cy: cy, r: 2, fill: '#f2d24b' }, g);
      el('line', { x1: cx, y1: cy + 6.5, x2: cx, y2: cy + 13, stroke: '#f2d24b', 'stroke-width': 1.2 }, g);
      el('circle', { cx: cx, cy: cy, r: 15, fill: 'transparent' }, g);
    } else {
      var q = e.pts[0], qx = sx(q[0]), qy = sy(q[1]);
      var south = p0south(q);
      el('circle', { cx: qx, cy: qy, r: 7, fill: '#b3261e', stroke: '#fff', 'stroke-width': 1.6 }, g);
      el('rect', { x: qx - 3.6, y: qy - 1.2, width: 7.2, height: 2.4, fill: '#fff' }, g);
      el('line', { x1: qx, y1: qy + 7, x2: qx, y2: qy + 12, stroke: '#bbb', 'stroke-width': 1.2 }, g);
      el('circle', { cx: qx, cy: qy, r: 15, fill: 'transparent' }, g);
    }
  });
  function p0south(q) { return q[1] < Y0; }
  // road centre line (not measurable)
  line([X0, Y0 + 5], [X0 + 40, Y0 + 5], { stroke: '#c9c9c9', 'stroke-width': 1, 'stroke-dasharray': '14 9', 'pointer-events': 'none' });
  var north = el('text', { x: VB.w - 26, y: 30, fill: '#9aa3ab', 'font-size': 12, 'font-family': 'Plex, monospace', 'text-anchor': 'middle' }, gPlan);
  north.textContent = 'N';
  el('line', { x1: VB.w - 26, y1: 52, x2: VB.w - 26, y2: 36, stroke: '#9aa3ab', 'stroke-width': 1.2 }, gPlan);
  el('path', { d: 'M' + (VB.w - 30) + ' 41 L' + (VB.w - 26) + ' 34 L' + (VB.w - 22) + ' 41 Z', fill: '#9aa3ab' }, gPlan);

  // ---- State ----
  var state = { item: 'curb', draw: false, draft: [], measures: [], counters: { L: 0, A: 0, N: 0 } };

  function setStatus(t) { statusEl.textContent = t; }

  function renderItems() {
    itemsBox.querySelectorAll('.demo-item').forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.getAttribute('data-item') === state.item));
    });
    var it = itemById(state.item);
    btnDraw.textContent = it.kind === 'count' ? 'ספירה ידנית בלחיצות' : (it.kind === 'len' ? 'שרטוט פוליליין למדידה' : 'שרטוט פוליגון למדידה');
    btnDraw.setAttribute('aria-pressed', String(state.draw));
    btnFinish.disabled = !(state.draw && state.draft.length >= (it.kind === 'area' ? 3 : (it.kind === 'len' ? 2 : 1)));
    btnFinish.hidden = it.kind === 'count';
  }

  function measuredEl(id) { return state.measures.some(function (m) { return m.elId === id; }); }

  function addMeasure(m) {
    var pre = KIND_PREFIX[m.kind];
    state.counters[pre] += 1;
    m.tag = pre + state.counters[pre];
    state.measures.push(m);
  }

  function measureElement(e) {
    var it = itemById(state.item);
    var eit = itemById(e.item);
    if (eit.kind !== it.kind) {
      setStatus('האלמנט הזה נמדד בסעיף מסוג ' + KIND_NAME[eit.kind] + '. בחרו קודם את הסעיף "' + eit.desc + '".');
      return;
    }
    if (measuredEl(e.id)) { setStatus('האלמנט הזה כבר נמדד. כל אלמנט נמדד פעם אחת בלבד.'); return; }
    var m = { item: it.id, kind: it.kind, elId: e.id, pts: e.pts.map(function (p) { return p.slice(); }) };
    if (it.kind === 'len') { m.qty = plen(e.pts, false); m.formula = fmt(m.qty, 2); m.anchor = [(e.pts[0][0] + e.pts[1][0]) / 2, e.pts[0][1]]; }
    else if (it.kind === 'area') {
      m.qty = parea(e.pts);
      var b = bbox(e.pts);
      m.formula = isAxisRect(e.pts) ? fmt(b.x1 - b.x0, 2) + ' × ' + fmt(b.y1 - b.y0, 2) : fmt(m.qty, 2);
      m.anchor = centroid(e.pts);
    } else { m.qty = 1; m.formula = '1'; m.anchor = e.pts[0].slice(); }
    if (e.item !== it.id) m.item = e.item; // element belongs to its own item of the same kind
    addMeasure(m);
    setStatus('נמדד ' + m.tag + ': ' + itemById(m.item).desc + ', ' + fmt(m.qty, it.kind === 'count' ? 0 : 2) + ' ' + it.unit + '.');
    render();
  }

  function finishDraft() {
    var it = itemById(state.item);
    var pts = state.draft.slice();
    if (it.kind === 'len') {
      if (pts.length < 2) { setStatus('למדידת אורך צריך לפחות שתי נקודות.'); return; }
      var segs = [];
      for (var i = 1; i < pts.length; i++) segs.push(fmt(Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]), 2));
      var mid = Math.floor((pts.length - 1) / 2);
      var anchor = [(pts[mid][0] + pts[mid + 1][0]) / 2, (pts[mid][1] + pts[mid + 1][1]) / 2];
      var m = { item: it.id, kind: 'len', pts: pts, qty: plen(pts, false), formula: segs.join(' + '), anchor: anchor, drawn: true };
      addMeasure(m);
      setStatus('נמדד ' + m.tag + ' בפוליליין משורטט: ' + fmt(m.qty, 2) + ' מ"א.');
    } else if (it.kind === 'area') {
      if (pts.length < 3) { setStatus('למדידת שטח צריך לפחות שלוש נקודות.'); return; }
      var a = parea(pts);
      if (a < 0.01) { setStatus('הפוליגון קטן מדי או שהנקודות על קו אחד.'); return; }
      var b = bbox(pts);
      var f = isAxisRect(pts) ? fmt(b.x1 - b.x0, 2) + ' × ' + fmt(b.y1 - b.y0, 2) : fmt(a, 2) + ' (לפי קודקודי הפוליגון)';
      var m2 = { item: it.id, kind: 'area', pts: pts, qty: a, formula: f, anchor: centroid(pts), drawn: true };
      addMeasure(m2);
      setStatus('נמדד ' + m2.tag + ' בפוליגון משורטט: ' + fmt(a, 2) + ' מ"ר.');
    }
    state.draft = [];
    render();
  }

  function hitElement(p, tolWorld, lineTol) {
    // points first (small symbols)
    var best = null, bd = Infinity;
    ELS.forEach(function (e) {
      if (e.type !== 'point') return;
      var d = Math.hypot(p[0] - e.pts[0][0], p[1] - e.pts[0][1]);
      if (d < Math.max(tolWorld, 0.9) && d < bd) { bd = d; best = e; }
    });
    if (best) return best;
    var line = null, ld = Infinity;
    ELS.forEach(function (e) {
      if (e.type !== 'line') return;
      var d = distSeg(p, e.pts[0], e.pts[1]);
      if (d < tolWorld && d < ld) { ld = d; line = e; }
    });
    var poly = null;
    for (var i = 0; i < ELS.length; i++) { var e = ELS[i]; if (e.type === 'poly' && inPoly(p, e.pts)) { poly = e; break; } }
    // inside a paving/asphalt polygon: pick the polygon unless the tap is right on a curb line
    if (poly && (!line || ld > lineTol)) return poly;
    if (line) return line;
    return poly;
  }

  function svgPoint(ev) {
    var r = svg.getBoundingClientRect();
    return [(ev.clientX - r.left) * VB.w / r.width, (ev.clientY - r.top) * VB.h / r.height];
  }

  svg.addEventListener('pointermove', function (ev) {
    var s = svgPoint(ev);
    coordsEl.textContent = fmt(wx(s[0]), 3) + ', ' + fmt(wy(s[1]), 3) + '   |   רשת ישראל';
  });

  svg.addEventListener('pointerdown', function (ev) {
    if (ev.button !== undefined && ev.button !== 0) return;
    ev.preventDefault();
    var s = svgPoint(ev);
    var p = [wx(s[0]), wy(s[1])];
    var r = svg.getBoundingClientRect();
    var pxToWorld = (VB.w / r.width) / S;
    var tol = (ev.pointerType === 'touch' ? 18 : 10) * pxToWorld;
    var it = itemById(state.item);
    if (state.draw) {
      if (it.kind === 'count') {
        var mc = { item: it.id, kind: 'count', pts: [p], qty: 1, formula: '1', anchor: p.slice(), drawn: true };
        addMeasure(mc);
        setStatus('נספר ' + mc.tag + ': ' + it.desc + '.');
        render();
        return;
      }
      // snap to nearby plan vertices / endpoints
      var snapped = snap(p, 12 * pxToWorld);
      state.draft.push(snapped);
      render();
      return;
    }
    var e = hitElement(p, tol, 5 * pxToWorld);
    if (e) measureElement(e);
    else setStatus('לא נבחר אלמנט. לחצו על אלמנט בתוכנית, או הפעילו שרטוט כדי למדוד פוליליין או פוליגון.');
  });

  function snap(p, tol) {
    var best = null, bd = tol;
    ELS.forEach(function (e) {
      e.pts.forEach(function (v) {
        var d = Math.hypot(p[0] - v[0], p[1] - v[1]);
        if (d < bd) { bd = d; best = v; }
      });
    });
    state.draft.forEach(function (v) { var d = Math.hypot(p[0] - v[0], p[1] - v[1]); if (d < bd) { bd = d; best = v; } });
    return best ? best.slice() : [Math.round(p[0] * 100) / 100, Math.round(p[1] * 100) / 100];
  }

  svg.addEventListener('dblclick', function (ev) { ev.preventDefault(); });

  itemsBox.addEventListener('click', function (ev) {
    var b = ev.target.closest('.demo-item');
    if (!b) return;
    state.item = b.getAttribute('data-item');
    state.draft = [];
    var it = itemById(state.item);
    setStatus('נבחר סעיף ' + it.no + ' — ' + it.desc + ' (' + it.unit + '). ' + (state.draw ? 'לחצו נקודות בתוכנית.' : 'לחצו על אלמנט מתאים בתוכנית.'));
    render();
  });

  btnDraw.addEventListener('click', function () {
    state.draw = !state.draw;
    state.draft = [];
    var it = itemById(state.item);
    setStatus(state.draw ? (it.kind === 'count' ? 'מצב ספירה ידנית: כל לחיצה בתוכנית מוסיפה יחידה.' : 'מצב שרטוט: לחצו נקודות בתוכנית, ואז "סיום מדידה".') : 'מצב בחירה: לחצו על אלמנט מוכן בתוכנית.');
    render();
  });
  btnFinish.addEventListener('click', finishDraft);
  btnUndo.addEventListener('click', function () {
    if (state.draft.length) { state.draft.pop(); setStatus('הנקודה האחרונה בוטלה.'); }
    else if (state.measures.length) {
      var m = state.measures.pop();
      state.counters[KIND_PREFIX[m.kind]] -= 1;
      setStatus('המדידה ' + m.tag + ' בוטלה.');
    } else setStatus('אין מה לבטל.');
    render();
  });
  btnReset.addEventListener('click', function () {
    state.measures = []; state.draft = []; state.counters = { L: 0, A: 0, N: 0 };
    setStatus('ההדגמה אופסה. בחרו סעיף ולחצו על אלמנט בתוכנית.');
    render();
  });

  // ---- Tags ----
  var placed = [];
  function overlaps(a, b) { return !(a.x + a.w < b.x || b.x + b.w < a.x || a.y + a.h < b.y || b.y + b.h < a.y); }
  function drawTag(m) {
    var it = itemById(m.item);
    var txt = m.tag + ' = ' + fmt(m.qty, m.kind === 'count' ? 0 : 2);
    var w = txt.length * 6.6 + 10, h = 17;
    var ax = sx(m.anchor[0]), ay = sy(m.anchor[1]);
    var cands = [];
    if (m.kind === 'len') {
      var horiz = Math.abs(m.pts[0][1] - m.pts[m.pts.length - 1][1]) < Math.abs(m.pts[0][0] - m.pts[m.pts.length - 1][0]);
      if (horiz) { cands = [[0, -26], [0, 26], [0, -48], [0, 48], [60, -26], [-60, -26]]; }
      else { cands = [[34, 0], [-34 - w, 0], [34, -24], [-34 - w, 24]]; }
      // north curb: prefer above; south curb: prefer below
      if (horiz && m.anchor[1] < Y0 + 5) cands = [[0, 26], [0, -26], [0, 48], [0, -48]];
    } else if (m.kind === 'area') {
      cands = [[0, 0], [0, -24], [0, 24], [50, 0], [-50, 0], [0, -44], [0, 44]];
      if (!m.drawn && m.item === 'asph') cands = [[-150, -14], [150, -14], [-150, 14], [150, 14], [0, 0]];
    } else {
      cands = [[14, -24], [14, 22], [-14 - w, -24], [-14 - w, 22], [14, -46], [-14 - w, -46]];
      if (m.anchor[1] < Y0) cands = [[14, 22], [-14 - w, 22], [14, -24], [-14 - w, -24], [14, 44]];
    }
    var chosen = null;
    for (var i = 0; i < cands.length && !chosen; i++) {
      var cx = ax + cands[i][0], cy = ay + cands[i][1];
      var bx = (cands[i][0] === 0 && m.kind !== 'count') ? cx - w / 2 : cx;
      if (m.kind === 'count' && cands[i][0] < 0) bx = ax + cands[i][0];
      var r = { x: bx, y: cy - h / 2, w: w, h: h };
      if (r.x < 4 || r.x + r.w > VB.w - 4 || r.y < 4 || r.y + r.h > VB.h - 16) continue;
      if (placed.some(function (q) { return overlaps(r, q); })) continue;
      chosen = r;
    }
    if (!chosen) { chosen = { x: Math.min(Math.max(ax - w / 2, 4), VB.w - w - 4), y: Math.min(Math.max(ay - 60, 4), VB.h - h - 16), w: w, h: h }; }
    placed.push(chosen);
    var g = el('g', { 'class': 'boq-tag', 'data-tag': m.tag }, gTags);
    // leader: from the anchor on the measured element to the nearest point of the tag box
    var txp = Math.min(Math.max(ax, chosen.x), chosen.x + chosen.w);
    var typ = Math.min(Math.max(ay, chosen.y), chosen.y + chosen.h);
    var inside = ax >= chosen.x && ax <= chosen.x + chosen.w && ay >= chosen.y && ay <= chosen.y + chosen.h;
    if (!inside && Math.hypot(txp - ax, typ - ay) > 6) {
      el('line', { 'class': 'leader', x1: ax.toFixed(1), y1: ay.toFixed(1), x2: txp.toFixed(1), y2: typ.toFixed(1) }, g);
      el('circle', { cx: ax.toFixed(1), cy: ay.toFixed(1), r: 2, fill: '#fff' }, g);
    }
    el('rect', { 'class': 'lbl-box', x: chosen.x.toFixed(1), y: chosen.y.toFixed(1), width: w.toFixed(1), height: h }, g);
    var t = el('text', { 'class': 'lbl-tag', x: (chosen.x + w / 2).toFixed(1), y: (chosen.y + 12.3).toFixed(1), 'text-anchor': 'middle', 'data-anchor-x': m.anchor[0].toFixed(3), 'data-anchor-y': m.anchor[1].toFixed(3) }, g);
    t.textContent = txt;
    g.setAttribute('data-leader-from', m.anchor[0].toFixed(3) + ',' + m.anchor[1].toFixed(3));
  }

  function highlight() {
    while (gHi.firstChild) gHi.removeChild(gHi.firstChild);
    state.measures.forEach(function (m) {
      var c = itemById(m.item).color;
      if (m.kind === 'len') {
        el('polyline', { points: polyPoints(m.pts), fill: 'none', stroke: '#3fd0ff', 'stroke-width': 4, 'stroke-opacity': .85 }, gHi);
      } else if (m.kind === 'area') {
        el('polygon', { points: polyPoints(m.pts), fill: '#3fd0ff', 'fill-opacity': .18, stroke: '#3fd0ff', 'stroke-width': 1.8 }, gHi);
      } else {
        el('circle', { cx: sx(m.anchor[0]), cy: sy(m.anchor[1]), r: 11, fill: 'none', stroke: '#3fd0ff', 'stroke-width': 2 }, gHi);
      }
    });
  }

  // ---- Table ----
  function rows() {
    var out = [];
    ITEMS.forEach(function (it) {
      var ms = state.measures.filter(function (m) { return m.item === it.id; });
      if (!ms.length) return;
      var qty = ms.reduce(function (s, m) { return s + m.qty; }, 0);
      var parts = ms.map(function (m) { return m.formula; });
      var formula = ms.length === 1 && ms[0].kind !== 'count' ? ms[0].formula : parts.join(' + ');
      if (ms.length === 1 && ms[0].kind === 'count') formula = '1';
      out.push({ it: it, qty: qty, formula: formula, tags: ms.map(function (m) { return m.tag; }) });
    });
    return out;
  }
  function renderTable() {
    var rs = rows();
    tbody.innerHTML = '';
    if (!rs.length) {
      var tr0 = document.createElement('tr'); tr0.className = 'empty';
      var td0 = document.createElement('td'); td0.colSpan = 5; td0.textContent = 'עדיין לא נמדדו אלמנטים.';
      tr0.appendChild(td0); tbody.appendChild(tr0); return;
    }
    rs.forEach(function (r) {
      var tr = document.createElement('tr');
      var vals = [r.it.no, r.it.desc, r.it.unit, fmt(r.qty, r.it.kind === 'count' ? 0 : 2), r.formula];
      vals.forEach(function (v, i) {
        var td = document.createElement('td');
        td.textContent = v;
        if (i === 0) td.className = 'no';
        if (i === 3) td.className = 'qty';
        if (i === 4) td.className = 'formula';
        if (i === 1) { var s = document.createElement('span'); s.className = 'tags'; s.textContent = r.tags.join(', '); td.appendChild(s); }
        tr.appendChild(td);
      });
      tbody.appendChild(tr);
    });
  }

  function render() {
    renderItems();
    highlight();
    while (gTags.firstChild) gTags.removeChild(gTags.firstChild);
    placed = [];
    state.measures.forEach(drawTag);
    ELS.forEach(function (e) { nodes[e.id].classList.toggle('measured', measuredEl(e.id)); });
    // draft
    while (gDraft.firstChild) gDraft.removeChild(gDraft.firstChild);
    if (state.draft.length) {
      var it = itemById(state.item);
      if (it.kind === 'area' && state.draft.length > 2) el('polygon', { 'class': 'draft', points: polyPoints(state.draft) }, gDraft);
      else el('polyline', { 'class': 'draft', points: polyPoints(state.draft), fill: 'none' }, gDraft);
      state.draft.forEach(function (p) { el('circle', { 'class': 'draft-pt', cx: sx(p[0]), cy: sy(p[1]), r: 3.5 }, gDraft); });
    }
    btnUndo.disabled = !(state.draft.length || state.measures.length);
    btnReset.disabled = !(state.draft.length || state.measures.length);
    btnExport.disabled = !state.measures.length;
    renderTable();
  }

  // ---- Export: Hebrew CSV, UTF-8 with BOM, opens in Excel right-to-left ----
  function csvCell(v) { v = String(v); var Q = String.fromCharCode(34); var NL = String.fromCharCode(10); return (v.indexOf(Q) >= 0 || v.indexOf(",") >= 0 || v.indexOf(NL) >= 0) ? Q + v.split(Q).join(Q + Q) + Q : v; }
  btnExport.addEventListener('click', function () {
    var rs = rows();
    if (!rs.length) return;
    var lines = [['מספר סעיף', 'תיאור הסעיף', 'יחידה', 'כמות', 'נוסחת חישוב', 'תגיות'].map(csvCell).join(',')];
    rs.forEach(function (r) {
      lines.push([r.it.no, r.it.desc, r.it.unit, r.qty.toFixed(r.it.kind === 'count' ? 0 : 2), r.formula, r.tags.join(' ')].map(csvCell).join(','));
    });
    lines.push('');
    lines.push(['', 'הופק בהדגמה של HARAM BOQ באתר הרם הנדסה ותחבורה'].map(csvCell).join(','));
    var blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'HARAM_BOQ_demo.csv';
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
    setStatus('קובץ הכמויות ירד למחשב. פותחים אותו ב־Excel, והטבלה מוצגת בעברית ומימין לשמאל.');
  });

  // item buttons
  ITEMS.forEach(function (it) {
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'demo-item'; b.setAttribute('data-item', it.id); b.setAttribute('aria-pressed', 'false');
    var sw = document.createElement('span'); sw.className = 'sw'; sw.style.background = it.color;
    var no = document.createElement('span'); no.className = 'no'; no.textContent = it.no;
    var tx = document.createElement('span'); tx.textContent = it.desc + ' – ' + it.unit;
    b.appendChild(sw); b.appendChild(tx); b.appendChild(no);
    itemsBox.appendChild(b);
  });

  setStatus('בחרו סעיף ולחצו על אלמנט בתוכנית: אבן שפה, ריצוף, אספלט, עמוד תאורה או תמרור.');
  render();
})();
