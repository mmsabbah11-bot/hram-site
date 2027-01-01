import * as THREE from '/vendor/three.module.js';

const wrap = document.getElementById('hero3d');
const canvas = document.getElementById('hero-gl');
if (wrap && canvas) {
  const isMobile = matchMedia('(max-width: 760px)').matches || /Mobi|Android/i.test(navigator.userAgent);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const lowPower = navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 2;

  function canWebGL() {
    try {
      const c = document.createElement('canvas');
      return !!(c.getContext('webgl2') || c.getContext('webgl'));
    } catch { return false; }
  }

  if (!isMobile && !reduced && !lowPower && canWebGL()) {
    initScene(wrap, canvas);
  }
}

function initScene(wrap, canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  const BG = new THREE.Color(0x0b1a30);
  scene.background = BG;
  scene.fog = new THREE.FogExp2(0x0b1a30, 0.0082);

  const camera = new THREE.PerspectiveCamera(36, 1, 0.5, 450);

  function resize() {
    const w = wrap.clientWidth || window.innerWidth;
    const h = wrap.clientHeight || 760;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  resize();
  window.addEventListener('resize', resize, { passive: true });

  // Lights: crisp architectural daylight-dusk contrast
  const hemi = new THREE.HemisphereLight(0xbcd3f5, 0x1a283d, 0.95);
  scene.add(hemi);

  const sun = new THREE.DirectionalLight(0xfff1dc, 2.25);
  sun.position.set(42, 64, 34);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.near = 10;
  sun.shadow.camera.far = 180;
  const d = 62;
  sun.shadow.camera.left = -d;
  sun.shadow.camera.right = d;
  sun.shadow.camera.top = d;
  sun.shadow.camera.bottom = -d;
  sun.shadow.bias = -0.0005;
  scene.add(sun);

  const rim = new THREE.DirectionalLight(0x38d49c, 0.45);
  rim.position.set(-48, 24, -40);
  scene.add(rim);

  // Materials
  const mGround = new THREE.MeshStandardMaterial({ color: 0x11243f, roughness: 0.95, metalness: 0.04 });
  const mAsphalt = new THREE.MeshStandardMaterial({ color: 0x222c3c, roughness: 0.88, metalness: 0.06 });
  const mCurb = new THREE.MeshStandardMaterial({ color: 0xd8e0ea, roughness: 0.72, metalness: 0.05 });
  const mSidewalk = new THREE.MeshStandardMaterial({ color: 0xc2ccd8, roughness: 0.82 });
  const mGrass = new THREE.MeshStandardMaterial({ color: 0x1b6b4d, roughness: 0.9 });
  const mMark = new THREE.MeshStandardMaterial({ color: 0xf4f7fb, roughness: 0.5 });
  const mGreenMark = new THREE.MeshStandardMaterial({ color: 0x00a86b, roughness: 0.45, emissive: 0x004028, emissiveIntensity: 0.25 });
  const mBlueMark = new THREE.MeshStandardMaterial({ color: 0x2478d6, roughness: 0.5 });
  const mBldg = new THREE.MeshStandardMaterial({ color: 0xe6ecf4, roughness: 0.65, metalness: 0.05 });
  const mBldgDark = new THREE.MeshStandardMaterial({ color: 0x1c3150, roughness: 0.4, metalness: 0.35 });
  const mGlass = new THREE.MeshStandardMaterial({ color: 0x6ea4d8, roughness: 0.15, metalness: 0.6, emissive: 0x183454, emissiveIntensity: 0.35 });
  const mPole = new THREE.MeshStandardMaterial({ color: 0x9aa9bd, roughness: 0.4, metalness: 0.7 });

  // World root shifted left-ish so in RTL the hero text on right doesn't cover the maquette
  const world = new THREE.Group();
  world.position.set(-10, 0, 2);
  scene.add(world);

  // Base terrain + subtle CAD blueprint grid
  const base = new THREE.Mesh(new THREE.PlaneGeometry(320, 320), mGround);
  base.rotation.x = -Math.PI / 2;
  base.position.y = -0.05;
  base.receiveShadow = true;
  world.add(base);

  const gridMajor = new THREE.GridHelper(220, 44, 0x254773, 0x173154);
  gridMajor.position.y = 0.01;
  world.add(gridMajor);

  // --- ROUNDABOUT ---
  const R_IN = 8.4;
  const R_OUT = 15.8;
  const ROAD_W = 9.2;

  // Outer asphalt ring
  const ringGeo = new THREE.RingGeometry(R_IN - 0.3, R_OUT + 0.3, 64);
  const ring = new THREE.Mesh(ringGeo, mAsphalt);
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.06;
  ring.receiveShadow = true;
  world.add(ring);

  // 4 orthogonal road approaches (N, S, E, W)
  const armLen = 78;
  const armGeoNS = new THREE.PlaneGeometry(ROAD_W, armLen);
  const armN = new THREE.Mesh(armGeoNS, mAsphalt);
  armN.rotation.x = -Math.PI / 2; armN.position.set(0, 0.055, -(R_OUT + armLen / 2 - 2)); armN.receiveShadow = true;
  const armS = armN.clone(); armS.position.z = R_OUT + armLen / 2 - 2;
  const armGeoEW = new THREE.PlaneGeometry(armLen, ROAD_W);
  const armE = new THREE.Mesh(armGeoEW, mAsphalt);
  armE.rotation.x = -Math.PI / 2; armE.position.set(R_OUT + armLen / 2 - 2, 0.055, 0); armE.receiveShadow = true;
  const armW = armE.clone(); armW.position.x = -(R_OUT + armLen / 2 - 2);
  world.add(armN, armS, armE, armW);

  // Central island (curb + grass + monument/sculpture + trees)
  const islandCurb = new THREE.Mesh(new THREE.CylinderGeometry(R_IN, R_IN + 0.35, 0.42, 48), mCurb);
  islandCurb.position.y = 0.21; islandCurb.receiveShadow = true; islandCurb.castShadow = true;
  world.add(islandCurb);

  const islandGrass = new THREE.Mesh(new THREE.CylinderGeometry(R_IN - 0.45, R_IN - 0.45, 0.46, 48), mGrass);
  islandGrass.position.y = 0.23; islandGrass.receiveShadow = true;
  world.add(islandGrass);

  // Outer roundabout curb segments (4 quadrant aprons)
  const sidewalkGeo = new THREE.RingGeometry(R_OUT + 0.25, R_OUT + 2.4, 16, 1, 0.28, Math.PI / 2 - 0.56);
  for (let i = 0; i < 4; i++) {
    const sw = new THREE.Mesh(sidewalkGeo, mSidewalk);
    sw.rotation.x = -Math.PI / 2;
    sw.rotation.z = i * Math.PI / 2;
    sw.position.y = 0.14;
    sw.receiveShadow = true;
    world.add(sw);
  }

  // Splitter islands on approaches + crosswalks + dashed lane markings
  function addCrosswalk(x, z, rotY) {
    const g = new THREE.Group();
    g.position.set(x, 0.09, z);
    g.rotation.y = rotY;
    for (let i = -3; i <= 3; i++) {
      const bar = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 2.5), mMark);
      bar.rotation.x = -Math.PI / 2;
      bar.position.x = i * 1.25;
      g.add(bar);
    }
    world.add(g);
  }
  addCrosswalk(0, -(R_OUT + 3.2), 0);
  addCrosswalk(0, R_OUT + 3.2, 0);
  addCrosswalk(R_OUT + 3.2, 0, Math.PI / 2);
  addCrosswalk(-(R_OUT + 3.2), 0, Math.PI / 2);

  // Dashed circular lane divider inside roundabout
  const dashCount = 24;
  const rMid = (R_IN + R_OUT) / 2;
  for (let i = 0; i < dashCount; i++) {
    const a = (i / dashCount) * Math.PI * 2;
    const dMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 1.5), mMark);
    dMesh.rotation.x = -Math.PI / 2;
    dMesh.rotation.z = -a;
    dMesh.position.set(Math.cos(a) * rMid, 0.085, Math.sin(a) * rMid);
    world.add(dMesh);
  }

  // Dashed center lines on the 4 approaches
  for (let k = 0; k < 14; k++) {
    const dist = R_OUT + 7 + k * 4.5;
    const m1 = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 2.2), mMark);
    m1.rotation.x = -Math.PI / 2;
    const m2 = m1.clone();
    m1.position.set(0, 0.085, -dist);
    m2.position.set(0, 0.085, dist);
    const m3 = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 0.22), mMark);
    m3.rotation.x = -Math.PI / 2;
    const m4 = m3.clone();
    m3.position.set(dist, 0.085, 0);
    m4.position.set(-dist, 0.085, 0);
    world.add(m1, m2, m3, m4);
  }

  // Israeli traffic signs (roundabout blue sign + yield triangles)
  function addSign(x, z, type, rotY) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 3.2, 8), mPole);
    pole.position.y = 1.6; pole.castShadow = true;
    g.add(pole);
    if (type === 'roundabout') {
      const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.68, 0.08, 24), new THREE.MeshStandardMaterial({ color: 0x1659b8, roughness: 0.35 }));
      disc.rotation.x = Math.PI / 2; disc.position.y = 3.1; disc.castShadow = true;
      const ringW = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.07, 8, 20), mMark);
      ringW.position.set(0, 3.1, 0.05);
      g.add(disc, ringW);
    } else {
      const tri = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.68, 0.08, 3), new THREE.MeshStandardMaterial({ color: 0xd93829, roughness: 0.4 }));
      tri.rotation.x = Math.PI / 2; tri.rotation.y = Math.PI; tri.position.y = 3.0; tri.castShadow = true;
      const inner = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.09, 3), mMark);
      inner.rotation.x = Math.PI / 2; inner.rotation.y = Math.PI; inner.position.set(0, 3.0, 0.01);
      g.add(tri, inner);
    }
    world.add(g);
  }
  addSign(5.5, R_OUT + 1.2, 'yield', 0);
  addSign(-5.5, -(R_OUT + 1.2), 'yield', Math.PI);
  addSign(R_OUT + 1.2, -5.5, 'yield', Math.PI / 2);
  addSign(-(R_OUT + 1.2), 5.5, 'yield', -Math.PI / 2);
  addSign(0, 5.2, 'roundabout', 0);
  addSign(0, -5.2, 'roundabout', Math.PI);

  // Trees (stylized architectural cypress / olive)
  const mTrunk = new THREE.MeshStandardMaterial({ color: 0x4e3b2e, roughness: 0.9 });
  const mLeaf1 = new THREE.MeshStandardMaterial({ color: 0x1e7a56, roughness: 0.85 });
  const mLeaf2 = new THREE.MeshStandardMaterial({ color: 0x2a8f67, roughness: 0.85 });
  function addTree(x, z, scale = 1, tall = false) {
    const g = new THREE.Group();
    g.position.set(x, 0.35, z);
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18 * scale, 0.24 * scale, 1.8 * scale, 7), mTrunk);
    trunk.position.y = 0.9 * scale; trunk.castShadow = true;
    const crown = tall
      ? new THREE.Mesh(new THREE.ConeGeometry(1.15 * scale, 4.6 * scale, 10), mLeaf1)
      : new THREE.Mesh(new THREE.DodecahedronGeometry(1.55 * scale, 1), mLeaf2);
    crown.position.y = (tall ? 3.5 : 2.5) * scale;
    crown.castShadow = true; crown.receiveShadow = true;
    g.add(trunk, crown);
    world.add(g);
  }
  addTree(0, 0, 1.25, true);
  addTree(-3.4, 2.2, 0.85, false);
  addTree(3.2, -2.6, 0.9, false);
  addTree(-2.5, -3.3, 0.78, true);
  addTree(3.6, 2.4, 0.75, false);

  // --- ARCHITECTURAL BUILDING + STRIPED PARKING LOT (NW Quadrant: x < -8, z < -8) ---
  const lotGroup = new THREE.Group();
  lotGroup.position.set(-28, 0, -24);
  world.add(lotGroup);

  // Parking lot asphalt pad
  const pad = new THREE.Mesh(new THREE.BoxGeometry(28, 0.16, 22), mAsphalt);
  pad.position.set(0, 0.08, 2);
  pad.receiveShadow = true;
  lotGroup.add(pad);

  // Lot perimeter sidewalk
  const padBorder = new THREE.Mesh(new THREE.BoxGeometry(30.4, 0.12, 24.4), mSidewalk);
  padBorder.position.set(0, 0.06, 2);
  padBorder.receiveShadow = true;
  lotGroup.add(padBorder);

  // Parking stall stripes (8 bays along north edge + 6 bays along south edge)
  for (let i = 0; i <= 8; i++) {
    const line = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 4.8), mMark);
    line.rotation.x = -Math.PI / 2;
    line.position.set(-10.8 + i * 2.7, 0.175, -5.2);
    lotGroup.add(line);
  }
  // 2 Accessible parking bays (BLUE)
  for (let i = 0; i < 2; i++) {
    const acc = new THREE.Mesh(new THREE.PlaneGeometry(2.35, 4.5), mBlueMark);
    acc.rotation.x = -Math.PI / 2;
    acc.position.set(-9.45 + i * 2.7, 0.17, -5.2);
    lotGroup.add(acc);
  }
  // 2 EV Charging bays (GREEN — visually distinct from accessible blue)
  for (let i = 0; i < 2; i++) {
    const ev = new THREE.Mesh(new THREE.PlaneGeometry(2.35, 4.5), mGreenMark);
    ev.rotation.x = -Math.PI / 2;
    ev.position.set(6.75 + i * 2.7, 0.17, -5.2);
    lotGroup.add(ev);
  }

  // Swept-path maneuver arc (subtle green dashed engineering overlay in the parking aisle!)
  const sweepCurve = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(10, 0.22, 4.5),
    new THREE.Vector3(1, 0.22, 4.5),
    new THREE.Vector3(-4.0, 0.22, -2.5)
  );
  const sweepPts = sweepCurve.getPoints(36);
  const sweepGeo = new THREE.BufferGeometry().setFromPoints(sweepPts);
  const sweepLine = new THREE.Line(sweepGeo, new THREE.LineDashedMaterial({ color: 0x2be09b, dashSize: 0.9, gapSize: 0.5 }));
  sweepLine.computeLineDistances();
  lotGroup.add(sweepLine);

  // Modern architectural 4-story building behind the parking lot
  const bldg = new THREE.Group();
  bldg.position.set(-2, 0, -16);
  lotGroup.add(bldg);

  const bMain = new THREE.Mesh(new THREE.BoxGeometry(22, 13, 10), mBldg);
  bMain.position.y = 6.5; bMain.castShadow = true; bMain.receiveShadow = true;
  bldg.add(bMain);

  const bCore = new THREE.Mesh(new THREE.BoxGeometry(7, 16.5, 8.5), mBldgDark);
  bCore.position.set(6.5, 8.25, -0.5); bCore.castShadow = true; bCore.receiveShadow = true;
  bldg.add(bCore);

  // Horizontal window ribbons
  for (let f = 0; f < 3; f++) {
    const win = new THREE.Mesh(new THREE.BoxGeometry(22.2, 1.85, 10.2), mGlass);
    win.position.y = 3.2 + f * 3.4;
    bldg.add(win);
  }

  // Secondary lower massing in SE quadrant for architectural balance
  const mass2 = new THREE.Mesh(new THREE.BoxGeometry(16, 7.5, 12), mBldgDark);
  mass2.position.set(42, 3.2, 36); mass2.castShadow = true; mass2.receiveShadow = true;
  world.add(mass2);
  const mass2Top = new THREE.Mesh(new THREE.BoxGeometry(11, 3.5, 9), mBldg);
  mass2Top.position.set(40.5, 8.2, 35); mass2Top.castShadow = true; mass2Top.receiveShadow = true;
  world.add(mass2Top);

  // Street lamps around roundabout
  for (let i = 0; i < 4; i++) {
    const a = Math.PI / 4 + i * Math.PI / 2;
    const lx = Math.cos(a) * (R_OUT + 1.8), lz = Math.sin(a) * (R_OUT + 1.8);
    const lp = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 7.5, 8), mPole);
    lp.position.set(lx, 3.75, lz); lp.castShadow = true;
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.18, 0.35), mMark);
    head.position.set(lx - Math.cos(a) * 0.45, 7.5, lz - Math.sin(a) * 0.45);
    head.rotation.y = -a;
    world.add(lp, head);
  }

  // Trees around lot
  addTree(-14, -17, 0.85, false);
  addTree(-42, -16, 1.0, true);
  addTree(20, 17, 0.9, false);
  addTree(-19, 20, 1.05, true);

  // --- VEHICLES (stylized low-poly architectural cars) ---
  const carColors = [0xf2f5f9, 0xd8e2ee, 0x00915a, 0x3b6ea5, 0xc9d4e3, 0xe8a838, 0x8ea4be];
  const mWheel = new THREE.MeshStandardMaterial({ color: 0x151a22, roughness: 0.9 });
  const mHeadlight = new THREE.MeshStandardMaterial({ color: 0xfff8dc, emissive: 0xffe8a3, emissiveIntensity: 0.9 });
  const mTaillight = new THREE.MeshStandardMaterial({ color: 0xd93829, emissive: 0xc92a1d, emissiveIntensity: 0.8 });

  function makeCar(colorHex) {
    const g = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.35, metalness: 0.35 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.68, 3.85), mat);
    body.position.y = 0.52; body.castShadow = true; body.receiveShadow = true;
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.58, 2.05), mGlass);
    cabin.position.set(0, 1.1, -0.15); cabin.castShadow = true;
    const roof = new THREE.Mesh(new THREE.BoxGeometry(1.44, 0.08, 1.9), mat);
    roof.position.set(0, 1.42, -0.15);
    const hl = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.14, 0.08), mHeadlight);
    hl.position.set(0, 0.54, 1.94);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.14, 0.08), mTaillight);
    tl.position.set(0, 0.54, -1.94);
    g.add(body, cabin, roof, hl, tl);
    for (const [wx, wz] of [[-0.82, 1.15], [0.82, 1.15], [-0.82, -1.15], [0.82, -1.15]]) {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.24, 12), mWheel);
      w.rotation.z = Math.PI / 2; w.position.set(wx, 0.32, wz);
      g.add(w);
    }
    return g;
  }

  // Parked cars in the parking lot
  [0, 3, 4, 6].forEach((slot, idx) => {
    const pc = makeCar(carColors[(idx + 2) % carColors.length]);
    pc.position.set(-9.45 + slot * 2.7, 0.16, -5.2);
    lotGroup.add(pc);
  });

  // Moving cars: 8 circulating smoothly counter-clockwise (Israeli right-hand traffic) + 4 along approaches
  const moving = [];
  for (let i = 0; i < 8; i++) {
    const lane = i % 2 === 0 ? R_IN + 1.85 : R_OUT - 1.85;
    const car = makeCar(carColors[i % carColors.length]);
    world.add(car);
    moving.push({
      mesh: car,
      mode: 'ring',
      radius: lane,
      angle: (i / 8) * Math.PI * 2,
      speed: (lane < 12 ? 0.42 : 0.34) + (i % 3) * 0.03
    });
  }
  const armPaths = [
    { axis: 'z', lane: 2.3, dir: -1, min: R_OUT + 2, max: 66 },
    { axis: 'z', lane: -2.3, dir: 1, min: -66, max: -(R_OUT + 2) },
    { axis: 'x', lane: 2.3, dir: 1, min: -66, max: -(R_OUT + 2) },
    { axis: 'x', lane: -2.3, dir: -1, min: R_OUT + 2, max: 66 }
  ];
  armPaths.forEach((p, idx) => {
    const car = makeCar(carColors[(idx + 1) % carColors.length]);
    world.add(car);
    moving.push({ mesh: car, mode: 'arm', ...p, t: idx * 0.27, speed: 0.16 + idx * 0.015 });
  });

  // Camera presets (interactive HUD)
  const PRESETS = {
    roundabout: { pos: new THREE.Vector3(34, 30, 44), target: new THREE.Vector3(-8, 1.5, -2) },
    parking: { pos: new THREE.Vector3(-4, 24, 16), target: new THREE.Vector3(-34, 2, -24) },
    aerial: { pos: new THREE.Vector3(4, 64, 28), target: new THREE.Vector3(-12, 0, -6) }
  };
  let activePreset = 'roundabout';
  const camPos = PRESETS.roundabout.pos.clone();
  const camTarget = PRESETS.roundabout.target.clone();
  let mouseX = 0, mouseY = 0, scrollP = 0;

  window.addEventListener('pointermove', (e) => {
    mouseX = (e.clientX / window.innerWidth - 0.5) * 2;
    mouseY = (e.clientY / window.innerHeight - 0.5) * 2;
  }, { passive: true });

  window.addEventListener('scroll', () => {
    scrollP = Math.min(1, Math.max(0, window.scrollY / 650));
  }, { passive: true });

  document.querySelectorAll('[data-cam-preset]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const k = btn.getAttribute('data-cam-preset');
      if (PRESETS[k]) {
        activePreset = k;
        document.querySelectorAll('[data-cam-preset]').forEach((b) => b.classList.toggle('active', b === btn));
      }
    });
  });

  // Mark WebGL active (hides static fallback image)
  wrap.classList.add('gl-ready');

  const clock = new THREE.Clock();
  let rafId = 0;

  function animate() {
    rafId = requestAnimationFrame(animate);
    const dt = Math.min(clock.getDelta(), 0.05);
    const elapsed = clock.elapsedTime;

    for (const m of moving) {
      if (m.mode === 'ring') {
        // Counter-clockwise in XZ plane (angle decreases)
        m.angle -= m.speed * dt;
        const x = Math.cos(m.angle) * m.radius;
        const z = Math.sin(m.angle) * m.radius;
        m.mesh.position.set(x, 0.08, z);
        // Tangent vector for decreasing angle is (sin(a), -cos(a))
        m.mesh.rotation.y = Math.atan2(Math.sin(m.angle), -Math.cos(m.angle));
      } else {
        m.t = (m.t + m.speed * dt) % 1;
        const span = m.max - m.min;
        const pos = m.dir > 0 ? m.min + m.t * span : m.max - m.t * span;
        if (m.axis === 'z') {
          m.mesh.position.set(m.lane, 0.08, pos);
          m.mesh.rotation.y = m.dir > 0 ? 0 : Math.PI;
        } else {
          m.mesh.position.set(pos, 0.08, m.lane);
          m.mesh.rotation.y = m.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
        }
      }
    }

    const p = PRESETS[activePreset];
    const driftX = Math.sin(elapsed * 0.22) * 2.2 + mouseX * 4.5;
    const driftY = Math.cos(elapsed * 0.18) * 1.0 - mouseY * 2.2 + scrollP * 10;
    const driftZ = scrollP * 6;

    const goalPos = new THREE.Vector3(p.pos.x + driftX, p.pos.y + driftY, p.pos.z + driftZ);
    camPos.lerp(goalPos, 0.055);
    camTarget.lerp(p.target, 0.06);
    camera.position.copy(camPos);
    camera.lookAt(camTarget);

    renderer.render(scene, camera);
  }

  // Pause rendering when hero is scrolled completely offscreen
  const io = new IntersectionObserver((entries) => {
    if (entries[0].isIntersecting) {
      if (!rafId) { clock.getDelta(); animate(); }
    } else if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
  }, { threshold: 0.02 });
  io.observe(wrap);
  animate();
}
