import * as THREE from '/vendor/three.module.js';

const root = document.getElementById('cine');
if (root) boot(root);

function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
function smooth(t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }
function range(p, a, b) { return smooth((p - a) / (b - a)); }

function boot(root) {
  const mobile = matchMedia('(max-width: 760px)').matches;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const canvas = document.getElementById('cine-gl');
  const canvas2 = document.getElementById('cine-2d');
  const endPhoto = root.querySelector('.cine-end');
  const copy = root.querySelector('.cine-copy');
  const steps = [...root.querySelectorAll('[data-step]')];
  const label = document.getElementById('cine-layer');

  function progress() {
    const total = root.offsetHeight - window.innerHeight;
    if (total <= 0) return 0;
    return clamp(-root.getBoundingClientRect().top / total, 0, 1);
  }
  function setSteps(p) {
    const idx = p < 0.14 ? 0 : p < 0.38 ? 1 : p < 0.56 ? 2 : p < 0.74 ? 3 : p < 0.88 ? 4 : 5;
    steps.forEach((el, i) => el.classList.toggle('on', i === idx));
    if (label) label.textContent = ['צילום אווירי', 'קווי תכנון', 'סימון', 'תמרור ואביזרים', 'מידות', 'הכביש בביצוע'][idx];
  }
  function setEnd(p) {
    const t = range(p, 0.86, 0.98);
    if (endPhoto) endPhoto.style.opacity = String(t);
    if (copy) {
      const hide = range(p, 0.10, 0.28);
      copy.style.opacity = String(1 - hide * 0.92);
      copy.style.transform = 'translateY(' + (-hide * 28) + 'px)';
    }
  }

  function clean(data) {
    const signs = (data.groups.signs || []).filter(s => Math.hypot(s[0]-s[2], s[1]-s[3]) >= 0.28);
    data.groups.signs = signs;
    return data;
  }

  fetch('/assets/cad/temp-traffic-7802.json').then(r => r.json()).then(data => {
    data = clean(data);
    if (!mobile && !reduced && canvas && webgl()) start3d(data);
    else if (canvas2) start2d(data);
  }).catch(() => {});

  function webgl() {
    try {
      const c = document.createElement('canvas');
      return !!(c.getContext('webgl2') || c.getContext('webgl'));
    } catch { return false; }
  }

  function ribbon(segs, width) {
    const pos = new Float32Array(segs.length * 18);
    let k = 0;
    for (const s of segs) {
      let dx = s[2] - s[0], dy = s[3] - s[1];
      const len = Math.hypot(dx, dy) || 1;
      dx /= len; dy /= len;
      const nx = -dy * width / 2, ny = dx * width / 2;
      const ax = s[0] + nx, ay = s[1] + ny;
      const bx = s[0] - nx, by = s[1] - ny;
      const cx = s[2] + nx, cy = s[3] + ny;
      const dx2 = s[2] - nx, dy2 = s[3] - ny;
      const tri = [ax, ay, bx, by, cx, cy, bx, by, dx2, dy2, cx, cy];
      for (let i = 0; i < tri.length; i += 2) {
        pos[k++] = tri[i]; pos[k++] = tri[i+1]; pos[k++] = 0;
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    return geo;
  }

  function start3d(data) {
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75));
    renderer.setClearColor(0x000000, 0);
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, 1, 1, 5000);
    const group = new THREE.Group();
    scene.add(group);
    const colors = { design: 0xffffff, marks: 0xffc46b, signs: 0x8dffc0, dims: 0xb9e2ff };
    const widths = { design: 0.85, marks: 0.7, signs: 0.55, dims: 0.45 };
    const order = ['design', 'marks', 'signs', 'dims'];
    const layers = {};
    for (const name of order) {
      const segs = data.groups[name] || [];
      const halo = new THREE.Mesh(ribbon(segs, widths[name] * 2.3), new THREE.MeshBasicMaterial({ color: 0x071526, transparent: true, opacity: 0.55, depthTest: false }));
      const core = new THREE.Mesh(ribbon(segs, widths[name]), new THREE.MeshBasicMaterial({ color: colors[name], transparent: true, opacity: 0.98, depthTest: false }));
      halo.renderOrder = 1; core.renderOrder = 2;
      const holder = new THREE.Group();
      holder.add(halo); holder.add(core);
      holder.userData.count = segs.length;
      holder.userData.meshes = [halo, core];
      group.add(holder);
      layers[name] = holder;
    }
    const b = data.meta.bounds;
    const span = Math.max(b[2] - b[0], b[3] - b[1]);

    function resize() {
      const w = root.clientWidth;
      const h = window.innerHeight;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    }
    resize();
    window.addEventListener('resize', resize);

    function draw(p) {
      const windows = { design: [0.12, 0.38], marks: [0.36, 0.54], signs: [0.52, 0.72], dims: [0.70, 0.86] };
      for (const name of order) {
        const [a, c] = windows[name];
        const t = range(p, a, c);
        const n = layers[name].userData.count;
        const verts = Math.floor(n * t) * 6;
        layers[name].userData.meshes.forEach(m => m.geometry.setDrawRange(0, verts));
        layers[name].visible = t > 0.001;
      }
      const tilt = range(p, 0.28, 0.80) * 0.72;
      const push = 1 - range(p, 0.18, 0.78) * 0.22;
      group.rotation.x = -tilt;
      group.rotation.z = range(p, 0.32, 0.82) * -0.12;
      group.position.x = -36;
      const dist = span * 1.42 * push;
      camera.position.set(0, -Math.sin(tilt) * dist * 0.35, dist);
      camera.lookAt(0, 0, 0);
      canvas.style.opacity = String(1 - range(p, 0.86, 0.98));
      renderer.render(scene, camera);
    }
    let last = -1;
    function tick() {
      const p = progress();
      if (Math.abs(p - last) > 0.0004) {
        last = p;
        draw(p);
        setSteps(p);
        setEnd(p);
      }
      requestAnimationFrame(tick);
    }
    root.classList.add('cine-ready');
    tick();
  }

  function start2d(data) {
    const ctx = canvas2.getContext('2d');
    const order = ['design', 'marks', 'signs', 'dims'];
    const colors = { design: '#ffffff', marks: '#ffc46b', signs: '#8dffc0', dims: '#b9e2ff' };
    const b = data.meta.bounds;
    function resize() {
      const dpr = Math.min(devicePixelRatio || 1, 1.5);
      canvas2.width = Math.floor(root.clientWidth * dpr);
      canvas2.height = Math.floor(window.innerHeight * dpr);
      canvas2.style.width = root.clientWidth + 'px';
      canvas2.style.height = window.innerHeight + 'px';
    }
    resize();
    window.addEventListener('resize', resize);
    function draw(p) {
      const w = canvas2.width, h = canvas2.height;
      ctx.clearRect(0, 0, w, h);
      const s = Math.min(w / (b[2]-b[0]), h / (b[3]-b[1])) * 0.86 * (1 + range(p, 0.18, 0.78) * 0.16);
      const ox = w * 0.52, oy = h * 0.55;
      const windows = { design: [0.10, 0.38], marks: [0.36, 0.54], signs: [0.52, 0.72], dims: [0.70, 0.86] };
      for (const name of order) {
        const t = range(p, windows[name][0], windows[name][1]);
        const segs = data.groups[name] || [];
        const n = Math.floor(segs.length * t);
        ctx.lineCap = 'round';
        ctx.strokeStyle = 'rgba(7,21,38,.55)';
        ctx.lineWidth = Math.max(2.4, w / 420);
        ctx.beginPath();
        for (let i = 0; i < n; i++) {
          const g = segs[i];
          ctx.moveTo(ox + g[0]*s, oy - g[1]*s);
          ctx.lineTo(ox + g[2]*s, oy - g[3]*s);
        }
        ctx.stroke();
        ctx.strokeStyle = colors[name];
        ctx.lineWidth = Math.max(1.3, w / 780);
        ctx.beginPath();
        for (let i = 0; i < n; i++) {
          const g = segs[i];
          ctx.moveTo(ox + g[0]*s, oy - g[1]*s);
          ctx.lineTo(ox + g[2]*s, oy - g[3]*s);
        }
        ctx.stroke();
      }
      canvas2.style.opacity = String(1 - range(p, 0.86, 0.98));
    }
    let last = -1;
    function tick() {
      const p = progress();
      if (Math.abs(p - last) > 0.0008) {
        last = p;
        draw(p);
        setSteps(p);
        setEnd(p);
      }
      requestAnimationFrame(tick);
    }
    root.classList.add('cine-ready', 'cine-2d');
    tick();
  }
}
