// סצנת ה-WebGL של אזור הפתיחה. נטענת רק אחרי שהדף עלה, ראו effects.js
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js';

export async function mount(hero, scene3, { calm }) {
  const canvas = scene3.querySelector('.gl');
  const small = matchMedia('(max-width: 800px)');
  const mobile = small.matches;
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, mobile ? 2.5 : 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = !mobile;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const screenMap = await new THREE.TextureLoader().loadAsync('assets/screen.png');
  screenMap.colorSpace = THREE.SRGBColorSpace;
  if (mobile) {
    // בלי mipmaps המסך הקטן נשאר חד יותר
    screenMap.generateMipmaps = false;
    screenMap.minFilter = THREE.LinearFilter;
  }
  screenMap.anisotropy = renderer.capabilities.getMaxAnisotropy();

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 100);

  // סביבת השתקפויות: כמה פאנלים מוארים בצבעי המותג
  const room = new THREE.Scene();
  room.background = new THREE.Color('#16213f');
  [['#ffffff', 5, [0, 8, 4]], ['#22d3ee', 4, [-9, 1, 2]], ['#4ade80', 3, [9, -2, 1]], ['#6d8dff', 2, [3, 3, -9]]]
    .forEach(([color, power, position]) => {
      const panel = new THREE.Mesh(new THREE.PlaneGeometry(7, 7),
        new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power), side: THREE.DoubleSide }));
      panel.position.set(...position);
      panel.lookAt(0, 0, 0);
      room.add(panel);
    });
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(room, 0.04).texture;
  pmrem.dispose();

  const key = new THREE.DirectionalLight('#ffffff', 1.6);
  key.position.set(3, 8, 6);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.radius = 6;
  Object.assign(key.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6 });
  const cyan = new THREE.PointLight('#22d3ee', 40, 20);
  cyan.position.set(-5, 1, 2);
  const green = new THREE.PointLight('#4ade80', 30, 20);
  green.position.set(5, -2, 2);
  scene.add(key, cyan, green, new THREE.AmbientLight('#9fb4ff', 0.35));

  const standard = (color, options = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.4, metalness: 0.1, ...options });
  const add = (parent, geometry, material, position = [0, 0, 0]) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(...position);
    mesh.castShadow = mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };
  // לוח בעל פינות מעוגלות: רוחב x, עומק y, עובי z
  const slab = (w, h, depth, radius) => {
    const s = new THREE.Shape();
    const x = -w / 2, y = -h / 2, bevel = Math.min(depth / 3, 0.04);
    s.moveTo(x + radius, y);
    s.lineTo(x + w - radius, y);
    s.quadraticCurveTo(x + w, y, x + w, y + radius);
    s.lineTo(x + w, y + h - radius);
    s.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
    s.lineTo(x + radius, y + h);
    s.quadraticCurveTo(x, y + h, x, y + h - radius);
    s.lineTo(x, y + radius);
    s.quadraticCurveTo(x, y, x + radius, y);
    const geometry = new THREE.ExtrudeGeometry(s, { depth: depth - bevel * 2, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3, curveSegments: 8 });
    geometry.center();
    return geometry;
  };
  const flat = (geometry) => geometry.rotateX(-Math.PI / 2);

  // ---------- לפטופ ----------
  const laptop = new THREE.Group();
  const metal = standard('#b9c4d8', { metalness: 0.85, roughness: 0.32 });
  add(laptop, flat(slab(6, 3.9, 0.2, 0.22)), metal);
  add(laptop, flat(slab(5.3, 1.95, 0.02, 0.08)), standard('#1b2337'), [0, 0.1, -0.6]);
  const keys = new THREE.InstancedMesh(flat(slab(0.3, 0.27, 0.05, 0.05)), standard('#2c3752', { roughness: 0.55 }), 70);
  const matrix = new THREE.Matrix4();
  for (let i = 0; i < 70; i++) {
    keys.setMatrixAt(i, matrix.makeTranslation((i % 14) * 0.37 - 2.405, 0.125, Math.floor(i / 14) * 0.36 - 1.32));
  }
  laptop.add(keys);
  add(laptop, flat(slab(1.9, 1.15, 0.02, 0.1)), standard('#9aa7bf', { metalness: 0.7, roughness: 0.25 }), [0, 0.105, 1.1]);

  const lid = new THREE.Group();
  lid.position.set(0, 0.1, -1.9);
  lid.rotation.x = -0.17;
  add(lid, slab(6, 3.86, 0.13, 0.22), metal, [0, 1.93, -0.02]);
  add(lid, slab(5.86, 3.72, 0.03, 0.17), standard('#070b16', { roughness: 0.15 }), [0, 1.93, 0.055]);
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 5.6 * 339 / 560), new THREE.MeshBasicMaterial({ map: screenMap, toneMapped: false }));
  screen.position.set(0, 1.95, 0.08);
  lid.add(screen);
  laptop.add(lid);
  const laptopBase = new THREE.Vector3(0, -1.5, 0);
  laptop.position.copy(laptopBase);
  scene.add(laptop);

  // הילה רכה מתחת ללפטופ
  const glowCanvas = document.createElement('canvas');
  glowCanvas.width = glowCanvas.height = 128;
  const g = glowCanvas.getContext('2d');
  const gradient = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gradient.addColorStop(0, 'rgba(45,212,191,.55)');
  gradient.addColorStop(1, 'rgba(45,212,191,0)');
  g.fillStyle = gradient;
  g.fillRect(0, 0, 128, 128);
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(9, 6),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(glowCanvas), transparent: true, depthWrite: false }));
  glow.rotation.x = -Math.PI / 2;
  glow.position.y = -2.15;
  scene.add(glow);

  // ---------- חפצי לימוד ----------
  const floaters = [];
  const floater = (object, position, rotation, delay, speed) => {
    object.position.set(...position);
    object.rotation.set(...rotation);
    scene.add(object);
    floaters.push({ object, y: position[1], ry: rotation[1], delay, speed });
    return object;
  };

  const books = new THREE.Group();
  const paper = standard('#f1f5fb', { roughness: 0.9 });
  [['#2a6fd6', 1.7, 0], ['#14b8a6', 1.9, 0.12], ['#34c77b', 2.05, -0.08]].forEach(([color, width, turn], i) => {
    const book = new THREE.Group();
    add(book, flat(slab(width - 0.1, 1.15, 0.24, 0.04)), paper, [0.08, 0, 0]);
    const cover = standard(color, { roughness: 0.3 });
    add(book, flat(slab(width, 1.25, 0.07, 0.07)), cover, [0, 0.16, 0]);
    add(book, flat(slab(width, 1.25, 0.07, 0.07)), cover, [0, -0.16, 0]);
    add(book, new THREE.BoxGeometry(0.09, 0.38, 1.25), cover, [-width / 2 + 0.04, 0, 0]);
    book.position.y = (1 - i) * 0.43;
    book.rotation.y = turn;
    books.add(book);
  });
  books.scale.setScalar(0.85);
  floater(books, [-3.35, -2.35, 1.6], [0.18, 0.5, 0], 0.9, 0.8);

  const cap = new THREE.Group();
  const navy = standard('#1d2b55', { roughness: 0.45 });
  const gold = standard('#4ade80', { emissive: '#12643c', roughness: 0.35 });
  add(cap, new THREE.CylinderGeometry(0.46, 0.52, 0.38, 32), navy);
  add(cap, flat(slab(1.5, 1.5, 0.09, 0.05)), navy, [0, 0.23, 0]);
  add(cap, new THREE.SphereGeometry(0.09, 16, 16), gold, [0, 0.3, 0]);
  add(cap, new THREE.BoxGeometry(0.75, 0.025, 0.025), gold, [0.37, 0.29, 0]);
  add(cap, new THREE.CylinderGeometry(0.025, 0.07, 0.5, 12), gold, [0.75, 0.05, 0]);
  floater(cap, [0.5, -3.0, 2.2], [0.35, 0.7, -0.12], 1.05, 1.1);

  const pencil = new THREE.Group();
  add(pencil, new THREE.CylinderGeometry(0.13, 0.13, 1.7, 6), standard('#22d3ee', { metalness: 0.3 }));
  add(pencil, new THREE.ConeGeometry(0.13, 0.32, 6), standard('#f3d9b1'), [0, 1.01, 0]);
  add(pencil, new THREE.CylinderGeometry(0.135, 0.135, 0.2, 16), standard('#e6edf7', { metalness: 0.9, roughness: 0.2 }), [0, -0.95, 0]);
  floater(pencil, [3.8, -0.75, -0.4], [0.2, 0, -0.55], 1.15, 0.9);

  const glass = new THREE.MeshPhysicalMaterial({ color: '#7ff0d9', roughness: 0.06, metalness: 0.25, clearcoat: 1, transparent: true, opacity: 0.88 });
  floater(add(scene, new THREE.SphereGeometry(0.36, 32, 32), glass), [-1.9, 2.75, -0.8], [0, 0, 0], 0.8, 1.3);
  floater(add(scene, new THREE.SphereGeometry(0.2, 24, 24), glass), [4.0, 2.0, -1.5], [0, 0, 0], 1, 1.6);
  const ring = add(scene, new THREE.TorusGeometry(0.85, 0.09, 20, 80), standard('#2dd4bf', { metalness: 0.7, roughness: 0.18 }));
  floater(ring, [2.5, 2.35, -2.6], [1.1, 0.3, 0], 0.95, 0.6);
  if (mobile) {
    pencil.visible = false;
    // סצנה גבוהה: חפצי הלימוד יורדים אל מתחת ללפטופ
    books.position.x = -2.8;
    floaters.find((f) => f.object === books).y = -3.5;
    cap.position.x = -0.35;
    floaters.find((f) => f.object === cap).y = -3.9;
  }

  // ---------- תנועה ----------
  function resize() {
    const { clientWidth: w, clientHeight: h } = canvas;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // המרחק נקבע כך שרוחב הסצנה תמיד נכנס למסגרת
    const half = small.matches ? 4.6 : 4.65;
    const distance = Math.max(half / camera.aspect, 3.6) / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    camera.position.set(0, distance * 0.2, distance);
    camera.lookAt(0, -0.25, 0);
    camera.updateProjectionMatrix();
  }

  const ease = (x) => 1 - Math.pow(1 - THREE.MathUtils.clamp(x, 0, 1), 3);
  let mx = 0, my = 0, start = null, frame = 0, last = 0, onScreen = true;

  function render(time) {
    start ??= time;
    const t = calm ? 100 : (time - start) / 1000;
    mx += ((parseFloat(hero.style.getPropertyValue('--mx')) || 0) - mx) * 0.06;
    my += ((parseFloat(hero.style.getPropertyValue('--my')) || 0) - my) * 0.06;
    const wave = calm ? 0 : t;

    const arrive = ease(t / 1.4);
    laptop.position.y = laptopBase.y - (1 - arrive) * 1.6 + Math.sin(wave * 0.8) * 0.07;
    laptop.rotation.set(my * 0.07, 0.3 + mx * 0.22 - (1 - arrive) * 0.5, 0);
    for (const f of floaters) {
      const k = ease((t - f.delay + 0.6) / 1.2);
      f.object.position.y = f.y - (1 - k) * 2 + Math.sin(wave * f.speed + f.delay * 5) * 0.12;
      f.object.rotation.y = f.ry + Math.sin(wave * f.speed * 0.5) * 0.18 + mx * 0.3;
      f.object.scale.setScalar((f.object === books ? 0.85 : 1) * Math.max(k, 0.001));
    }
    camera.position.x = mx * 0.9;
    camera.lookAt(0, -0.25, 0);
    renderer.render(scene, camera);
  }

  function loop(time) {
    frame = requestAnimationFrame(loop);
    if (small.matches && time - last < 32) return; // כ-30 פריימים בנייד
    last = time;
    render(time);
  }
  function run() {
    cancelAnimationFrame(frame);
    const paused = document.documentElement.classList.contains('motion-paused');
    if (calm || paused) render(performance.now());
    else if (onScreen && !document.hidden) frame = requestAnimationFrame(loop);
  }

  new ResizeObserver(() => { resize(); if (calm) run(); }).observe(canvas);
  new IntersectionObserver(([entry]) => { onScreen = entry.isIntersecting; run(); }).observe(hero);
  document.addEventListener('visibilitychange', run);
  document.addEventListener('motionchange', run);
  canvas.addEventListener('webglcontextlost', () => {
    cancelAnimationFrame(frame);
    scene3.classList.remove('gl-on');
  });

  resize();
  render(performance.now());
  start = null;
  scene3.classList.add('gl-on');
  run();
}
