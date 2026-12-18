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

const renderer = new THREE.WebGLRenderer({ canvas, antialias: !mobile, alpha: false, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, mobile ? 1.25 : 1.6));
renderer.setClearColor(0xf4f6f8, 1);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 80);

scene.add(new THREE.HemisphereLight(0xf7f8fa, 0xd5dbe3, 1.15));
const sun = new THREE.DirectionalLight(0xffffff, 1.35);
sun.position.set(-12, 18, 10);
sun.castShadow = true;
const sm = mobile ? 1024 : 2048;
sun.shadow.mapSize.set(sm, sm);
sun.shadow.camera.near = 2;
sun.shadow.camera.far = 48;
sun.shadow.camera.left = -16;
sun.shadow.camera.right = 16;
sun.shadow.camera.top = 16;
sun.shadow.camera.bottom = -16;
sun.shadow.bias = -0.00035;
sun.shadow.normalBias = 0.02;
scene.add(sun);
const fill = new THREE.DirectionalLight(0xe7eef6, 0.45);
fill.position.set(10, 8, -12);
scene.add(fill);

const plaster = new THREE.MeshStandardMaterial({ color: 0xf4efe6, roughness: 0.9, metalness: 0 });
const stone = new THREE.MeshStandardMaterial({ color: 0xe4dccf, roughness: 0.86, metalness: 0.02 });
const concrete = new THREE.MeshStandardMaterial({ color: 0xcfc6b8, roughness: 0.78, metalness: 0.04 });
const road = new THREE.MeshStandardMaterial({ color: 0xb7b1a6, roughness: 0.72, metalness: 0.05 });
const bronze = new THREE.MeshStandardMaterial({ color: 0x8d6b45, roughness: 0.42, metalness: 0.55 });
const navy = new THREE.MeshStandardMaterial({ color: 0x243044, roughness: 0.55, metalness: 0.08 });
const glassMat = new THREE.MeshStandardMaterial({ color: 0x31465c, roughness: 0.18, metalness: 0.12 });
const leaf = new THREE.MeshStandardMaterial({ color: 0x6d7a56, roughness: 1, metalness: 0 });
const trunk = new THREE.MeshStandardMaterial({ color: 0x6a5340, roughness: 0.9, metalness: 0 });

function facadeTexture() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#f6f1e8';
  g.fillRect(0, 0, 128, 256);
  g.fillStyle = '#8d6b45';
  g.fillRect(0, 0, 128, 10);
  g.fillRect(0, 246, 128, 10);
  g.fillStyle = '#2c3a4e';
  for (let y = 24; y < 236; y += 28) {
    for (let x = 16; x < 112; x += 24) g.fillRect(x, y, 12, 16);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.82, metalness: 0.02 });
}
const facade = facadeTexture();

const model = new THREE.Group();
scene.add(model);

function add(mesh, { cast = true, receive = true } = {}) {
  mesh.castShadow = cast;
  mesh.receiveShadow = receive;
  model.add(mesh);
  return mesh;
}

add(new THREE.Mesh(new THREE.BoxGeometry(26, 0.7, 20), stone).translateY(-0.35), { cast: true });
add(new THREE.Mesh(new THREE.BoxGeometry(24.2, 0.18, 18.2), plaster).translateY(0.09), { cast: false });

const edge = new THREE.Mesh(new THREE.BoxGeometry(24.2, 0.025, 0.045), bronze);
edge.position.set(0, 0.19, 9.08);
add(edge, { cast: false });
const edge2 = edge.clone();
edge2.position.z = -9.08;
add(edge2, { cast: false });
const edge3 = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.025, 18.2), bronze);
edge3.position.set(12.08, 0.19, 0);
add(edge3, { cast: false });
const edge4 = edge3.clone();
edge4.position.x = -12.08;
add(edge4, { cast: false });

function roadStrip(x, z, len, wid, rot) {
  const m = add(new THREE.Mesh(new THREE.BoxGeometry(len, 0.07, wid), road));
  m.position.set(x, 0.22, z);
  m.rotation.y = rot || 0;
  const line = add(new THREE.Mesh(new THREE.BoxGeometry(len * 0.86, 0.02, 0.055), bronze), { cast: false });
  line.position.set(x, 0.27, z);
  line.rotation.y = rot || 0;
  return m;
}

roadStrip(0, -8.2, 2.5, 6.2, 0);
roadStrip(0, 8.2, 2.5, 6.2, 0);
roadStrip(-8.6, 0, 6.4, 2.5, Math.PI / 2);
roadStrip(8.6, 0, 6.4, 2.5, Math.PI / 2);

const ring = new THREE.Mesh(new THREE.RingGeometry(2.55, 4.35, 72), road);
ring.rotation.x = -Math.PI / 2;
ring.position.y = 0.23;
add(ring);
const curb = new THREE.Mesh(new THREE.TorusGeometry(2.55, 0.09, 8, 72), stone);
curb.rotation.x = Math.PI / 2;
curb.position.y = 0.32;
add(curb);
const island = new THREE.Mesh(new THREE.CylinderGeometry(2.35, 2.5, 0.22, 48), plaster);
island.position.y = 0.34;
add(island);
add(new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 0.7, 8), trunk)).position.y = 0.75;
const canopy = new THREE.Mesh(new THREE.IcosahedronGeometry(0.72, 1), leaf);
canopy.position.y = 1.25;
canopy.scale.y = 0.75;
add(canopy);

const deck = add(new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.16, 15.5), concrete));
deck.position.set(6.35, 1.15, 0);
const parapetL = add(new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.28, 15.5), stone), { cast: true });
parapetL.position.set(5.05, 1.32, 0);
const parapetR = parapetL.clone();
parapetR.position.x = 7.65;
add(parapetR);
[[-4.2, 0.55], [4.2, 0.55]].forEach(function (p) {
  const pier = add(new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.05, 0.55), stone));
  pier.position.set(6.35, p[1], p[0]);
});
const bronzeRail = add(new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.03, 14.6), bronze), { cast: false });
bronzeRail.position.set(6.35, 1.24, 0);

function block(x, z, w, d, h) {
  const b = add(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), facade));
  b.position.set(x, 0.18 + h / 2, z);
  const cap = add(new THREE.Mesh(new THREE.BoxGeometry(w + 0.12, 0.08, d + 0.12), stone));
  cap.position.set(x, 0.18 + h + 0.04, z);
}
block(-8.3, -5.6, 3.1, 2.6, 3.4);
block(-8.1, 5.4, 3.6, 2.8, 2.1);
block(3.2, -6.5, 2.4, 2.2, 4.6);
block(2.4, 6.4, 4.2, 2.2, 1.6);
block(9.4, 5.8, 2.2, 2.4, 2.8);

[[-1.6, -6.4, 0], [1.5, 6.5, 0.4], [-6.2, 0.7, 1.2], [4.2, -1.1, 0.8]].forEach(function (c, i) {
  const body = add(new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.28, 0.36), i % 2 ? navy : plaster));
  body.position.set(c[0], 0.4, c[1]);
  body.rotation.y = c[2];
});

const grid = new THREE.GridHelper(18, 18, 0x8d6b45, 0xc4b49a);
grid.position.y = 0.185;
(Array.isArray(grid.material) ? grid.material : [grid.material]).forEach(function (m) {
  m.transparent = true;
  m.opacity = 0.28;
});
model.add(grid);

camera.position.set(16.5, 11.2, 15.5);
const look = new THREE.Vector3(0.4, 0.7, 0);
camera.lookAt(look);

const mouse = { x: 0, y: 0, sx: 0, sy: 0 };
stage.addEventListener('pointermove', function (e) {
  const r = stage.getBoundingClientRect();
  mouse.x = (e.clientX - r.left) / r.width - 0.5;
  mouse.y = (e.clientY - r.top) / r.height - 0.5;
});

function resize() {
  const w = stage.clientWidth || 640;
  const h = stage.clientHeight || 520;
  renderer.setSize(w, h, false);
  camera.aspect = w / Math.max(h, 1);
  camera.updateProjectionMatrix();
}
resize();
const ro = new ResizeObserver(resize);
ro.observe(stage);

let running = true;
let raf = 0;
const clock = new THREE.Clock();

function frame() {
  raf = 0;
  if (!running) return;
  const t = clock.getElapsedTime();
  mouse.sx += (mouse.x - mouse.sx) * 0.06;
  mouse.sy += (mouse.y - mouse.sy) * 0.06;
  const scroll = Math.min(1, Math.max(0, window.scrollY / 700));
  model.rotation.y = t * 0.12 + mouse.sx * 0.45 + scroll * 0.35;
  model.rotation.x = mouse.sy * 0.08;
  camera.position.y = 11.2 + mouse.sy * -1.4 + scroll * 2.2;
  camera.lookAt(look);
  renderer.render(scene, camera);
  raf = requestAnimationFrame(frame);
}

function start() {
  if (!raf && running) raf = requestAnimationFrame(frame);
}

if (reduced) {
  model.rotation.y = 0.35;
  renderer.render(scene, camera);
} else {
  const vis = new IntersectionObserver(function (entries) {
    running = entries[0].isIntersecting && !document.hidden;
    if (running) start();
  });
  vis.observe(stage);
  document.addEventListener('visibilitychange', function () {
    running = !document.hidden && stage.getBoundingClientRect().bottom > 0;
    if (running) start();
  });
  start();
}

stage.classList.add('gl-on');
