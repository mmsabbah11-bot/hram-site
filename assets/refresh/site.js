(function () {
  var WA = 'https://wa.me/972543489357?text=' + encodeURIComponent('שלום, הגעתי מהאתר hram.co.il');

  // View toggle: שרטוט / מציאות
  var saved = null;
  try { saved = localStorage.getItem('hram-view'); } catch (e) {}
  function applyView(mode) {
    document.documentElement.setAttribute('data-view', mode);
    document.querySelectorAll('[data-view-btn]').forEach(function (b) {
      b.setAttribute('aria-pressed', b.getAttribute('data-view-btn') === mode ? 'true' : 'false');
    });
    document.querySelectorAll('img[data-photo]').forEach(function (img) {
      var next = mode === 'cad' ? img.getAttribute('data-cad') : img.getAttribute('data-photo');
      if (next && img.getAttribute('src') !== next) {
        img.setAttribute('src', next);
        img.removeAttribute('srcset');
      }
    });
    try { localStorage.setItem('hram-view', mode); } catch (e) {}
  }
  function mountToggle() {
    if (document.querySelector('.view-toggle')) return;
    var box = document.createElement('div');
    box.className = 'view-toggle';
    box.setAttribute('role', 'group');
    box.setAttribute('aria-label', 'מצב תצוגה');
    box.innerHTML = '<button type="button" data-view-btn="photo">מציאות</button><button type="button" data-view-btn="cad">שרטוט</button>';
    var nav = document.querySelector('header.rh .nav');
    if (nav) nav.appendChild(box); else document.body.appendChild(box);
    box.addEventListener('click', function (e) {
      var b = e.target.closest('[data-view-btn]');
      if (b) applyView(b.getAttribute('data-view-btn'));
    });
  }
  mountToggle();
  applyView(saved === 'cad' ? 'cad' : 'photo');

  // Mobile bottom bar
  if (!document.querySelector('.mbar')) {
    var bar = document.createElement('nav');
    bar.className = 'mbar';
    bar.setAttribute('aria-label', 'יצירת קשר מהירה');
    bar.innerHTML = '<a href="' + WA + '" target="_blank" rel="noopener noreferrer">ווטסאפ</a><a href="tel:0543489357">התקשר</a>';
    document.body.appendChild(bar);
  }

  // Crosshair + coordinate readout over plans
  var read = document.createElement('div');
  read.className = 'coord-read';
  read.hidden = true;
  document.body.appendChild(read);
  document.addEventListener('pointermove', function (e) {
    var t = e.target.closest('.plan-surface, .draft-sheet, .rb-stage, .cine-pin');
    if (!t || matchMedia('(pointer: coarse)').matches) {
      read.hidden = true;
      document.body.classList.remove('crosshair');
      return;
    }
    document.body.classList.add('crosshair');
    var r = t.getBoundingClientRect();
    var x = (e.clientX - r.left) / r.width;
    var y = (e.clientY - r.top) / r.height;
    read.hidden = false;
    read.style.transform = 'translate(' + (e.clientX + 16) + 'px,' + (e.clientY + 16) + 'px)';
    read.textContent = 'X ' + (209550 + x * 274).toFixed(2) + '  Y ' + (727805 + (1 - y) * 301).toFixed(2);
  });

  // Roundabout simulation
  var stage = document.getElementById('rb-sim');
  if (stage) initRoundabout(stage);

  function initRoundabout(canvas) {
    var ctx = canvas.getContext('2d');
    var peak = false;
    var btn = document.getElementById('rb-peak');
    if (btn) btn.addEventListener('click', function () {
      peak = !peak;
      btn.setAttribute('aria-pressed', peak ? 'true' : 'false');
      btn.textContent = peak ? 'שעת עומס: פעיל' : 'שעת עומס';
    });
    fetch('/assets/cad/roundabout-kikarot.json').then(function (r) { return r.json(); }).then(function (data) {
      var vehicles = [];
      var paths = [];
      function resample(pts, closed) {
        var out = [];
        for (var i = 0; i < pts.length - 1; i++) out.push(pts[i]);
        if (!closed) out.push(pts[pts.length - 1]);
        return out;
      }
      (data.paths || []).forEach(function (p) { if (p.length > 2) paths.push({ pts: p, closed: false }); });
      if (data.circle) paths.push({ pts: data.circle, closed: true });
      function spawn() {
        if (!paths.length) return;
        var path = paths[Math.floor(Math.random() * paths.length)];
        vehicles.push({ path: path, t: 0, speed: 0.045 + Math.random() * 0.03, w: 2.1, h: 4.4 });
      }
      for (var i = 0; i < 7; i++) { spawn(); vehicles[i].t = Math.random(); }

      function pointAt(path, t) {
        var pts = path.pts;
        var n = pts.length - 1;
        var f = ((t % 1) + 1) % 1 * n;
        var i = Math.min(n - 1, Math.floor(f));
        var u = f - i;
        var a = pts[i], b = pts[i + 1];
        return { x: a[0] + (b[0] - a[0]) * u, y: a[1] + (b[1] - a[1]) * u, ang: Math.atan2(b[1] - a[1], b[0] - a[0]) };
      }

      var last = performance.now();
      function frame(now) {
        var dt = Math.min(0.05, (now - last) / 1000);
        last = now;
        var dpr = Math.min(devicePixelRatio || 1, 1.75);
        var cssW = canvas.clientWidth, cssH = canvas.clientHeight;
        if (canvas.width !== Math.floor(cssW * dpr)) {
          canvas.width = Math.floor(cssW * dpr);
          canvas.height = Math.floor(cssH * dpr);
        }
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, cssW, cssH);
        var cad = document.documentElement.getAttribute('data-view') === 'cad';
        ctx.fillStyle = cad ? '#ffffff' : '#f7f8fa';
        ctx.fillRect(0, 0, cssW, cssH);
        var R = 42;
        var s = Math.min(cssW, cssH) / (R * 2.15);
        var ox = cssW / 2, oy = cssH / 2;
        function X(x) { return ox + x * s; }
        function Y(y) { return oy - y * s; }
        var palette = { curb: '#0D213F', marks: '#1f7a4d', signs: '#b23a3a', dims: '#8a6a12' };
        Object.keys(data.groups).forEach(function (g) {
          ctx.strokeStyle = palette[g] || '#0D213F';
          ctx.lineWidth = g === 'curb' ? 1.4 : 1;
          ctx.beginPath();
          data.groups[g].forEach(function (q) {
            ctx.moveTo(X(q[0]), Y(q[1]));
            ctx.lineTo(X(q[2]), Y(q[3]));
          });
          ctx.stroke();
        });
        var target = peak ? 22 : 8;
        if (vehicles.length < target && Math.random() < (peak ? 0.35 : 0.08)) spawn();
        vehicles.forEach(function (v) {
          v.t += v.speed * dt * (peak ? 0.72 : 1);
        });
        vehicles = vehicles.filter(function (v) { return v.path.closed || v.t < 1.02; });
        vehicles.forEach(function (v) {
          var p = pointAt(v.path, v.t);
          ctx.save();
          ctx.translate(X(p.x), Y(p.y));
          ctx.rotate(-p.ang);
          ctx.fillStyle = '#0D213F';
          var L=Math.max(14, v.h*s), W=Math.max(7, v.w*s); ctx.fillRect(-L/2, -W/2, L, W);
          ctx.fillStyle = '#00915A';
          ctx.fillRect(L/2 - 2.2, -W/2, 2.2, W);
          ctx.restore();
        });
        requestAnimationFrame(frame);
      }
      requestAnimationFrame(frame);
    }).catch(function () {});
  }

  // Drafting table
  var table = document.getElementById('draft-table');
  if (table) initDraft(table);
  function initDraft(table) {
    var sheets = [...table.querySelectorAll('.draft-sheet')];
    var state = sheets.map(function (el, i) {
      var spots=[[36,28],[470,70],[860,36],[180,340],[640,360]]; var sp=spots[i]||[40+i*30,40+i*24]; return { el: el, x: sp[0], y: sp[1], s: 1, rot: 0, z: i + 1 };
    });
    var top = state.length;
    function apply(st) {
      st.el.style.transform = 'translate(' + st.x + 'px,' + st.y + 'px) scale(' + st.s + ') rotateY(' + st.rot + 'deg)';
      st.el.style.zIndex = String(st.z);
    }
    state.forEach(apply);
    state.forEach(function (st) {
      var drag = null;
      st.el.addEventListener('pointerdown', function (e) {
        if (e.target.closest('button')) return;
        st.z = ++top;
        drag = { x: e.clientX, y: e.clientY, ox: st.x, oy: st.y };
        st.el.setPointerCapture(e.pointerId);
        apply(st);
      });
      st.el.addEventListener('pointermove', function (e) {
        if (!drag) return;
        st.x = drag.ox + (e.clientX - drag.x);
        st.y = drag.oy + (e.clientY - drag.y);
        apply(st);
      });
      st.el.addEventListener('pointerup', function () { drag = null; });
      st.el.addEventListener('wheel', function (e) {
        e.preventDefault();
        st.s = Math.max(0.6, Math.min(2.4, st.s * (e.deltaY < 0 ? 1.08 : 0.92)));
        apply(st);
      }, { passive: false });
      var flip = st.el.querySelector('[data-flip]');
      if (flip) flip.addEventListener('click', function () {
        st.rot = st.rot ? 0 : 180;
        st.el.classList.toggle('flipped', !!st.rot);
        apply(st);
      });
      var zin = st.el.querySelector('[data-zoom="in"]');
      var zout = st.el.querySelector('[data-zoom="out"]');
      if (zin) zin.addEventListener('click', function () { st.s = Math.min(2.4, st.s * 1.15); apply(st); });
      if (zout) zout.addEventListener('click', function () { st.s = Math.max(0.6, st.s / 1.15); apply(st); });
    });
  }
})();
