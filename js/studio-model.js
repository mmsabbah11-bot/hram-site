import * as THREE from 'three';

const canvas = document.getElementById('studio');
if (!canvas) throw new Error('no studio canvas');
const stage = canvas.parentElement;
const mobile = matchMedia('(max-width:760px)').matches;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

function hasGL() {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch (e) {
    return false;
  }
}
if (!hasGL()) {
  stage.classList.add('no-gl');
  throw new Error('no webgl');
}

const renderer = new THREE.WebGLRenderer({ canvas, antialias: !mobile, alpha: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, mobile ? 1.15 : 1.5));
renderer.setClearColor(0x07111f, 1);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x07111f, 0.018);
const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 120);

scene.add(new THREE.AmbientLight(0x8ea0b8, 0.35));
const key = new THREE.DirectionalLight(0xfff1d6, 1.6);
key.position.set(-14, 18, 8);
scene.add(key);
const rim = new THREE.DirectionalLight(0x7fd7c4, 0.55);
rim.position.set(12, 6, -10);
scene.add(rim);

const concrete = new THREE.MeshStandardMaterial({ color: 0xc8c2b6, roughness: 0.72, metalness: 0.08 });
const darkMass = new THREE.MeshStandardMaterial({ color: 0x1a2638, roughness: 0.55, metalness: 0.2 });
const deck = new THREE.MeshStandardMaterial({ color: 0x9aa3ae, roughness: 0.45, metalness: 0.25 });
const amber = new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xf59e0b, emissiveIntensity: 1.6, roughness: 0.3, metalness: 0.1 });
const teal = new THREE.MeshStandardMaterial({ color: 0x00c47d, emissive: 0x00c47d, emissiveIntensity: 1.5, roughness: 0.3, metalness: 0.1 });
const lineAmber = new THREE.LineBasicMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.85 });
const lineTeal = new THREE.LineBasicMaterial({ color: 0x7dffe0, transparent: true, opacity: 0.45 });

const model = new THREE.Group();
scene.add(model);

function mesh(geo, mat, x, y, z) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  model.add(m);
  return m;
}

mesh(new THREE.CircleGeometry(22, 64), new THREE.MeshStandardMaterial({ color: 0x0c1828, roughness: 1 }), 0, -0.02, 0).rotation.x = -Math.PI / 2;

for (let i = 1; i <= 7; i++) {
  const r = 3.2 + i * 2.15;
  const pts = [];
  const n = 80;
  for (let k = 0; k <= n; k++) {
    const a = (k / n) * Math.PI * 2;
    const wobble = 1 + Math.sin(a * 3 + i) * 0.015;
    pts.push(new THREE.Vector3(Math.cos(a) * r * wobble, 0.02, Math.sin(a) * r * 0.82 * wobble));
  }
  const geo = new THREE.BufferGeometry().setFromPoints(pts);
  model.add(new THREE.Line(geo, i % 2 ? lineTeal : lineAmber));
}

const ring = mesh(new THREE.RingGeometry(2.35, 4.15, 72), deck, 0, 0.08, 0);
ring.rotation.x = -Math.PI / 2;
const island = mesh(new THREE.CylinderGeometry(2.2, 2.35, 0.28, 48), concrete, 0, 0.2, 0);
mesh(new THREE.TorusGeometry(2.25, 0.045, 8, 64), amber, 0, 0.36, 0).rotation.x = Math.PI / 2;

function road(x, z, len, wid, rot, y) {
  const m = mesh(new THREE.BoxGeometry(len, 0.08, wid), deck, x, y, z);
  m.rotation.y = rot;
  const stripe = mesh(new THREE.BoxGeometry(len * 0.82, 0.02, 0.05), amber, x, y + 0.06, z);
  stripe.rotation.y = rot;
}

road(0, -7.6, 2.6, 6.4, 0, 0.12);
road(0, 7.6, 2.6, 6.4, 0, 0.12);
road(-8.2, 0, 7.2, 2.5, Math.PI / 2, 0.12);
road(8.4, 0, 7.2, 2.5, Math.PI / 2, 0.12);

const bridge = mesh(new THREE.BoxGeometry(2.5, 0.16, 16.5), concrete, 5.6, 1.35, 0);
mesh(new THREE.BoxGeometry(0.08, 0.32, 16.5), darkMass, 4.4, 1.55, 0);
mesh(new THREE.BoxGeometry(0.08, 0.32, 16.5), darkMass, 6.8, 1.55, 0);
mesh(new THREE.BoxGeometry(2.2, 0.025, 15.2), teal, 5.6, 1.45, 0);
[-4.6, 4.6].forEach(function (z) {
  mesh(new THREE.BoxGeometry(0.42, 1.2, 0.42), concrete, 5.6, 0.6, z);
});

function block(x, z, w, d, h) {
  mesh(new THREE.BoxGeometry(w, h, d), darkMass, x, h / 2, z);
  mesh(new THREE.BoxGeometry(w + 0.08, 0.05, d + 0.08), concrete, x, h + 0.03, z);
}
block(-7.4, -5.2, 2.6, 2.2, 3.2);
block(-7.2, 5.1, 3.1, 2.4, 1.8);
block(2.2, -6.2, 2.1, 1.8, 4.4);
block(9.2, 5.4, 2.2, 2.2, 2.6);

const sparks = [];
function spark(mat, radius, y, speed) {
  const m = mesh(new THREE.SphereGeometry(mobile ? 0.09 : 0.07, 8, 8), mat, 0, y, 0);
  sparks.push({ m, radius, y, speed, t: Math.random() });
}
for (let i = 0; i < (mobile ? 6 : 10); i++) spark(i % 2 ? amber : teal, 3.25, 0.22, 0.18 + (i % 3) * 0.04);
for (let i = 0; i < (mobile ? 3 : 5); i++) spark(amber, 0.2, 1.5, 0.35);

const look = new THREE.Vector3(-0.4, 0.8, 0);
camera.position.set(13.5, 8.4, 14.2);
camera.lookAt(look);

let yaw = 0.15;
let drag = false;
let lx = 0;
const mouse = { x: 0, y: 0 };
stage.addEventListener('pointerdown', function (e) {
  drag = true;
  lx = e.clientX;
  stage.classList.add('dragging');
});
window.addEventListener('pointerup', function () {
  drag = false;
  stage.classList.remove('dragging');
});
window.addEventListener('pointermove', function (e) {
  const r = stage.getBoundingClientRect();
  mouse.x = (e.clientX - r.left) / r.width - 0.5;
  mouse.y = (e.clientY - r.top) / r.height - 0.5;
  if (drag) {
    yaw += (e.clientX - lx) * 0.008;
    lx = e.clientX;
  }
});

function resize() {
  const w = stage.clientWidth || innerWidth;
  const h = stage.clientHeight || innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / Math.max(h, 1);
  camera.updateProjectionMatrix();
}
resize();
new ResizeObserver(resize).observe(stage);

let running = true;
let raf = 0;
const clock = new THREE.Clock();
function frame() {
  raf = 0;
  if (!running) return;
  const t = clock.getElapsedTime();
  if (!drag && !reduced) yaw += 0.0022;
  const scroll = Math.min(1, Math.max(0, scrollY / innerHeight));
  model.rotation.y = yaw + mouse.x * 0.18 + scroll * 0.45;
  model.rotation.x = mouse.y * 0.05;
  camera.position.x = 13.5 + mouse.x * -1.6;
  camera.position.y = 8.4 + mouse.y * -1.1 + scroll * 2.4;
  camera.lookAt(look);
  sparks.forEach(function (s, i) {
    s.t += s.speed * 0.016;
    if (s.radius < 1) {
      s.m.position.set(5.6, s.y, -7.2 + ((s.t + i) % 1) * 14.4);
    } else {
      const a = s.t * Math.PI * 2;
      s.m.position.set(Math.cos(a) * s.radius, s.y, Math.sin(a) * s.radius);
    }
  });
  renderer.render(scene, camera);
  raf = requestAnimationFrame(frame);
}
function start() {
  if (!raf && running) raf = requestAnimationFrame(frame);
}
if (reduced) {
  model.rotation.y = 0.4;
  renderer.render(scene, camera);
  stage.addEventListener('pointerup', function () {
    model.rotation.y = yaw;
    renderer.render(scene, camera);
  });
} else {
  const vis = new IntersectionObserver(function (entries) {
    running = entries[0].isIntersecting && !document.hidden;
    if (running) start();
  });
  vis.observe(stage);
  document.addEventListener('visibilitychange', function () {
    running = !document.hidden;
    if (running) start();
  });
  start();
}
stage.classList.add('gl-on');
