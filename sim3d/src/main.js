// Chai Tapri 3D — chai banao, grahak ko serve karo, dukaan badhao
import * as THREE from 'three';

// ---------------------------------------------------------------- data
const SAVE_KEY = 'chai-tapri-3d-v1';
const DAY_LEN = 150; // seconds per din (6:00 → 22:00)
const MAX_QUEUE = 3;
const MAX_CUPS = 6;

const ING = {
  paani: { label: 'Paani', e: '💧' },
  doodh: { label: 'Doodh', e: '🥛' },
  patti: { label: 'Patti', e: '🍂' },
  cheeni: { label: 'Cheeni', e: '🍬' },
  masala: { label: 'Masala', e: '🌿', needs: 'masala' },
};
const ING_ORDER = ['paani', 'doodh', 'patti', 'cheeni', 'masala'];

const RECIPES = {
  chai: { name: 'Chai', e: '☕', ing: ['paani', 'doodh', 'patti', 'cheeni'], price: 10 },
  feeki: { name: 'Bina Cheeni', e: '🍵', ing: ['paani', 'doodh', 'patti'], price: 10 },
  masala: { name: 'Masala Chai', e: '🌿', ing: ['paani', 'doodh', 'patti', 'cheeni', 'masala'], price: 20, needs: 'masala' },
};

const UPGRADES = [
  { id: 'patila', ico: '🍲', name: 'Bada Patila', desc: 'Ek baar mein +1 cup chai', cost: [150, 500, 1500] },
  { id: 'masala', ico: '🌿', name: 'Masala Dabba', desc: 'Masala Chai unlock (₹20 wali)', cost: [300] },
  { id: 'gas', ico: '🔥', name: 'Gas Chulha', desc: 'Chai jaldi ubalti hai', cost: [400, 1200] },
  { id: 'bench', ico: '🪑', name: 'Bench', desc: 'Grahak zyada der intezaar karenge', cost: [250, 800] },
  { id: 'kulhad', ico: '🏺', name: 'Kulhad Cups', desc: 'Har chai pe +₹5', cost: [600] },
  { id: 'radio', ico: '📻', name: 'Radio', desc: 'Grahak khush, tip double', cost: [1000] },
];

const SHIRTS = [0xe94b3c, 0x3b7dd8, 0x2e9b5a, 0xf2a93b, 0x8e5bd6, 0x1fb5a8, 0xd64f8a, 0x555555];
const SKINS = [0xc98b5e, 0xa86d43, 0xe0ac7e, 0x8d5a34];

// ---------------------------------------------------------------- save
function freshSave() {
  return { money: 0, day: 1, up: {}, ratings: [] };
}
let save = (() => {
  try {
    const s = JSON.parse(localStorage.getItem(SAVE_KEY));
    if (s) return Object.assign(freshSave(), s);
  } catch (e) {}
  return freshSave();
})();
function persist() {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) {}
}
const lv = (id) => save.up[id] || 0;
const stars = () => {
  const r = save.ratings;
  if (!r.length) return 5;
  return r.reduce((a, b) => a + b, 0) / r.length;
};
function rate(n) {
  save.ratings.push(n);
  if (save.ratings.length > 20) save.ratings.shift();
}

// ---------------------------------------------------------------- renderer + scene
const canvas = document.getElementById('scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0xffd9a0, 18, 45);

const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 100);

function resize() {
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  // chaiwala ki nazar: tapri ke andar se sadak ki taraf.
  // portrait phone pe horizontal view ~56° rakho taaki poori queue dikhe
  const aspect = w / h;
  camera.fov = aspect < 1
    ? THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(28)) / aspect))
    : 55;
  camera.fov = Math.min(camera.fov, 92);
  camera.position.set(0, 2.9, -1.45);
  camera.lookAt(0, 0.85, 2.9);
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);
resize();

const hemi = new THREE.HemisphereLight(0xfff1d6, 0x6b5640, 0.9);
scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffffff, 1.6);
sun.position.set(8, 14, 6);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14, near: 1, far: 40 });
scene.add(sun);

const mat = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.8, ...extra });
function box(w, h, d, color, x, y, z, parent = scene) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color));
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  parent.add(m);
  return m;
}
function cyl(rt, rb, h, color, x, y, z, parent = scene, seg = 20) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat(color));
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  parent.add(m);
  return m;
}

// ---- zameen, sadak, footpath
const ground = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), mat(0xb59a72));
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);
const road = new THREE.Mesh(new THREE.PlaneGeometry(80, 6), mat(0x4a4a4f));
road.rotation.x = -Math.PI / 2;
road.position.set(0, 0.01, 7.5);
road.receiveShadow = true;
scene.add(road);
for (let i = -10; i <= 10; i++) {
  const stripe = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.15), mat(0xf5f5f5));
  stripe.rotation.x = -Math.PI / 2;
  stripe.position.set(i * 3, 0.02, 7.5);
  scene.add(stripe);
}

// ---- tapri
const tapri = new THREE.Group();
scene.add(tapri);
box(6.2, 1.1, 1.2, 0x8b5a2b, 0, 0.55, 0, tapri); // counter
box(6.4, 0.08, 1.4, 0x6b3f1d, 0, 1.14, 0, tapri); // counter top
box(6.2, 0.3, 0.05, 0xd94f2b, 0, 0.75, 0.62, tapri); // red patti
for (const x of [-3.05, 3.05]) {
  box(0.14, 3.2, 0.14, 0x5a3416, x, 1.6, 0.55, tapri);
  box(0.14, 3.2, 0.14, 0x5a3416, x, 1.6, -1.6, tapri);
}
const roof = box(7.2, 0.12, 3.4, 0x3d8b8b, 0, 3.25, -0.5, tapri);
roof.rotation.x = -0.12;
box(6.2, 2.2, 0.1, 0xd9b77e, 0, 1.1, -1.65, tapri); // peeche ki deewar
box(3, 0.08, 0.4, 0x6b3f1d, 1.2, 2.2, -1.45, tapri); // shelf
// shelf pe dibbe
[[0.2, 0xe94b3c], [0.7, 0xf2a93b], [1.2, 0x2e9b5a], [1.7, 0x3b7dd8], [2.2, 0xe94b3c]].forEach(([x, c]) =>
  cyl(0.12, 0.12, 0.35, c, x, 2.42, -1.45, tapri, 12)
);

// sign board (canvas texture)
function signTexture() {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#ffd65a'; g.fillRect(0, 0, 512, 128);
  g.strokeStyle = '#d94f2b'; g.lineWidth = 10; g.strokeRect(5, 5, 502, 118);
  g.fillStyle = '#3b1d0e'; g.font = 'bold 64px sans-serif';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText('☕ CHAI TAPRI', 256, 68);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const sign = new THREE.Mesh(new THREE.PlaneGeometry(4, 1), new THREE.MeshStandardMaterial({ map: signTexture() }));
sign.position.set(0, 3.55, 1.0);
sign.rotation.y = Math.PI; // sadak ki taraf
scene.add(sign);

// bulb
const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 12), new THREE.MeshStandardMaterial({ color: 0xfff3c4, emissive: 0x000000 }));
bulb.position.set(0.9, 3.05, 0.5);
scene.add(bulb);
const bulbLight = new THREE.PointLight(0xffc56b, 0, 9);
bulbLight.position.copy(bulb.position);
scene.add(bulbLight);

// ---- chulha + patila (counter ke left)
const STOVE_X = -0.72;
const STOVE_Z = 0.5;
cyl(0.36, 0.4, 0.25, 0x333333, STOVE_X, 1.3, STOVE_Z);

const flame = new THREE.Mesh(
  new THREE.ConeGeometry(0.38, 0.2, 14),
  new THREE.MeshStandardMaterial({ color: 0xff7a1a, emissive: 0xff5a00, emissiveIntensity: 1.5, transparent: true, opacity: 0.9 })
);
flame.position.set(STOVE_X, 1.5, STOVE_Z);
flame.visible = false;
scene.add(flame);
const pot = new THREE.Mesh(
  new THREE.CylinderGeometry(0.34, 0.29, 0.45, 24, 1, true),
  mat(0xc0c4c8, { metalness: 0.7, roughness: 0.35, side: THREE.DoubleSide })
);
pot.position.set(STOVE_X, 1.66, STOVE_Z);
pot.castShadow = true;
scene.add(pot);
cyl(0.29, 0.29, 0.03, 0x9aa0a6, STOVE_X, 1.44, STOVE_Z); // tali
const handle = box(0.08, 0.05, 0.6, 0x3b2a1a, STOVE_X, 1.82, STOVE_Z - 0.5);
handle.castShadow = false;
const liquid = new THREE.Mesh(new THREE.CircleGeometry(0.32, 24), mat(0x6fb7ff, { roughness: 0.3 }));
liquid.rotation.x = -Math.PI / 2;
liquid.position.set(STOVE_X, 1.46, STOVE_Z);
liquid.visible = false;
scene.add(liquid);

// steam
const steamGroup = new THREE.Group();
scene.add(steamGroup);
const steamMat = new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.5 });
const steam = [];
for (let i = 0; i < 10; i++) {
  const s = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), steamMat.clone());
  s.visible = false;
  s.userData.t = Math.random();
  steamGroup.add(s);
  steam.push(s);
}


// ---- bench, ped, makaan, streetlight
function bench(x, z) {
  const g = new THREE.Group();
  box(2, 0.1, 0.5, 0x8b5a2b, 0, 0.5, 0, g);
  box(0.1, 0.5, 0.45, 0x5a3416, -0.85, 0.25, 0, g);
  box(0.1, 0.5, 0.45, 0x5a3416, 0.85, 0.25, 0, g);
  g.position.set(x, 0, z);
  scene.add(g);
  return g;
}
const benches = [bench(-4.6, 2.6), bench(4.6, 2.6)];

function tree(x, z, s = 1) {
  cyl(0.15 * s, 0.22 * s, 2 * s, 0x6b4423, x, s, z, scene, 8);
  const leaves = new THREE.Mesh(new THREE.IcosahedronGeometry(1.2 * s, 0), mat(0x3f8f3a, { flatShading: true }));
  leaves.position.set(x, 2.5 * s, z);
  leaves.castShadow = true;
  scene.add(leaves);
}
tree(-7, -1, 1.2); tree(7.5, -0.5, 1.1); tree(-11, 12, 1.4); tree(10, 13, 1.3); tree(0, 16, 1.5);

const houseColors = [0xf2c14e, 0xe07a5f, 0x81b29a, 0xf4f1de, 0x9a8c98, 0xe9c46a];
for (let i = 0; i < 7; i++) {
  const w = 3 + Math.random() * 2, h = 3 + Math.random() * 4;
  box(w, h, 3, houseColors[i % houseColors.length], -15 + i * 5, h / 2, 13.5);
  box(0.8, 1.4, 0.05, 0x5a3416, -15 + i * 5, 0.7, 11.98);
}
cyl(0.07, 0.09, 4.5, 0x555555, 3.8, 2.25, 4.3, scene, 8);
box(1, 0.08, 0.08, 0x555555, 3.4, 4.45, 4.3);

// ---------------------------------------------------------------- cups
const cupMeshes = [];
function cupMaterial() {
  return lv('kulhad') ? mat(0xb5562a) : mat(0xffffff, { roughness: 0.4 });
}
function rebuildCups() {
  cupMeshes.forEach((m) => scene.remove(m));
  cupMeshes.length = 0;
  state.cups.forEach((rid, i) => {
    const g = new THREE.Group();
    const c = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.08, 0.2, 14), cupMaterial());
    c.castShadow = true;
    g.add(c);
    const top = new THREE.Mesh(new THREE.CircleGeometry(0.09, 14), mat(rid === 'kharab' ? 0x4a3a2a : 0xb07a4a));
    top.rotation.x = -Math.PI / 2;
    top.position.y = 0.085;
    g.add(top);
    g.position.set(0.18 + (i % 3) * 0.27, 1.3, 0.12 + Math.floor(i / 3) * 0.28);
    scene.add(g);
    cupMeshes.push(g);
  });
}

// ---------------------------------------------------------------- customers
const bubblesEl = document.getElementById('bubbles');
const QUEUE_X = [0, -1.15, 1.15, -0.6];
const QUEUE_Z = [1.45, 2.05, 2.05, 3.0];

function makePerson() {
  const g = new THREE.Group();
  const shirt = SHIRTS[(Math.random() * SHIRTS.length) | 0];
  const skin = SKINS[(Math.random() * SKINS.length) | 0];
  const legs = new THREE.Group();
  for (const x of [-0.12, 0.12]) {
    const l = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.5, 4, 8), mat(0x2d3a4a));
    l.position.set(x, 0.38, 0);
    l.castShadow = true;
    legs.add(l);
  }
  g.add(legs);
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.27, 0.5, 6, 12), mat(shirt));
  body.position.y = 1.05;
  body.castShadow = true;
  g.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.21, 16, 16), mat(skin));
  head.position.y = 1.62;
  head.castShadow = true;
  g.add(head);
  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat(0x1a1a1a));
  hair.position.y = 1.64;
  hair.rotation.x = -0.35; // baal thoda peeche
  g.add(hair);
  for (const x of [-0.075, 0.075]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 8), mat(0x111111));
    eye.position.set(x, 1.66, 0.19);
    g.add(eye);
  }
  const smile = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.012, 6, 12, Math.PI), mat(0x5a1a1a));
  smile.position.set(0, 1.56, 0.195);
  smile.rotation.z = Math.PI;
  g.add(smile);
  g.userData = { legs };
  return g;
}

function spawnCustomer() {
  if (state.customers.filter((c) => c.mode !== 'out').length >= MAX_QUEUE) return;
  const options = ['chai', 'chai', 'feeki'];
  if (lv('masala')) options.push('masala', 'masala');
  const order = options[(Math.random() * options.length) | 0];
  const fromLeft = Math.random() < 0.5;
  const mesh = makePerson();
  mesh.position.set(fromLeft ? -16 : 16, 0, 7 + Math.random());
  scene.add(mesh);
  const patience = 26 + lv('bench') * 9 - Math.min(save.day, 10);
  const el = document.createElement('div');
  el.className = 'bubble';
  el.innerHTML = `<div class="em">${RECIPES[order].e}</div><div>${RECIPES[order].name}</div><div class="pat"><div></div></div>`;
  el.style.display = 'none';
  bubblesEl.appendChild(el);
  const c = { mesh, order, patience, maxPatience: patience, mode: 'in', el, walk: 0, exitX: fromLeft ? 16 : -16 };
  el.addEventListener('click', () => serve(c));
  state.customers.push(c);
}

function slotOf(c) {
  return state.customers.filter((x) => x.mode !== 'out').indexOf(c);
}

function customerLeave(c) {
  c.mode = 'out';
  c.el.remove();
}

const _v = new THREE.Vector3();
function updateCustomers(dt) {
  const active = state.customers.filter((c) => c.mode !== 'out');
  for (const c of state.customers) {
    let target;
    if (c.mode === 'out') {
      target = _v.set(c.exitX, 0, 7.4);
    } else {
      const s = active.indexOf(c);
      target = _v.set(QUEUE_X[s], 0, QUEUE_Z[s]);
    }
    const p = c.mesh.position;
    const dx = target.x - p.x, dz = target.z - p.z;
    const dist = Math.hypot(dx, dz);
    const speed = c.mode === 'out' ? 3.2 : 2.6;
    if (dist > 0.05) {
      const step = Math.min(dist, speed * dt);
      p.x += (dx / dist) * step;
      p.z += (dz / dist) * step;
      c.mesh.rotation.y = Math.atan2(dx, dz);
      c.walk += dt * 10;
      c.mesh.userData.legs.children[0].rotation.x = Math.sin(c.walk) * 0.5;
      c.mesh.userData.legs.children[1].rotation.x = -Math.sin(c.walk) * 0.5;
      p.y = Math.abs(Math.sin(c.walk)) * 0.05;
    } else {
      // counter (tapri) ki taraf dekho
      c.mesh.rotation.y = THREE.MathUtils.lerp(c.mesh.rotation.y, Math.PI, 0.1);
      c.mesh.userData.legs.children.forEach((l) => (l.rotation.x = 0));
      p.y = 0;
      if (c.mode === 'in') c.mode = 'wait';
    }

    if (c.mode === 'wait' || c.mode === 'in') {
      if (c.mode === 'wait') c.patience -= dt;
      const frac = Math.max(0, c.patience / c.maxPatience);
      const bar = c.el.querySelector('.pat div');
      bar.style.width = frac * 100 + '%';
      bar.style.background = frac > 0.5 ? '#2e9b5a' : frac > 0.25 ? '#f2a93b' : '#d63b2f';
      c.el.classList.toggle('mood', frac < 0.25);
      c.el.classList.toggle('front', active[0] === c);
      if (c.patience <= 0) {
        rate(1);
        state.missed++;
        toast('😠 Grahak naraz hoke chala gaya!');
        customerLeave(c);
      }
    }
  }
  // door nikal gaye walon ko hatao
  for (let i = state.customers.length - 1; i >= 0; i--) {
    const c = state.customers[i];
    if (c.mode === 'out' && Math.abs(c.mesh.position.x) > 15.5) {
      scene.remove(c.mesh);
      state.customers.splice(i, 1);
    }
  }
}

function placeBubbles() {
  const w = window.innerWidth, h = window.innerHeight;
  for (const c of state.customers) {
    if (c.mode === 'out') continue;
    _v.copy(c.mesh.position);
    _v.y += 2.05;
    _v.project(camera);
    if (_v.z > 1) { c.el.style.display = 'none'; continue; }
    c.el.style.display = 'block';
    c.el.style.left = ((_v.x + 1) / 2) * w + 'px';
    c.el.style.top = ((1 - _v.y) / 2) * h + 'px';
  }
}

// ---------------------------------------------------------------- pot logic
const boilTime = () => Math.max(2, 5.5 - lv('gas') * 1.4);
const BURN_AFTER = 8; // ready hone ke itne sec baad jal jaayegi

function addIng(id) {
  if (!state.running) return;
  const P = state.pot;
  if (ING[id].needs && !lv(ING[id].needs)) return toast('🔒 Masala Dabba upgrade se unlock hoga');
  if (P.state !== 'empty' && P.state !== 'filling') return toast('Pehle patila khaali karo');
  if (P.ings.has(id)) return;
  P.ings.add(id);
  P.state = 'filling';
  beep(520 + P.ings.size * 60, 0.05);
  updatePotLook();
}

function recipeOf(ings) {
  const key = [...ings].sort().join(',');
  for (const [rid, r] of Object.entries(RECIPES)) {
    if ([...r.ing].sort().join(',') === key) return rid;
  }
  return 'kharab';
}

function startBoil() {
  const P = state.pot;
  if (P.state !== 'filling') return toast('Pehle patila mein saamaan daalo');
  if (!P.ings.has('paani') && !P.ings.has('doodh')) return toast('Paani ya doodh to daalo!');
  P.state = 'boiling';
  P.t = 0;
  beep(300, 0.08);
}

function pour() {
  const P = state.pot;
  if (P.state === 'boiling') return toast('Abhi ubal rahi hai, thoda ruko ⏳');
  if (P.state !== 'ready') return toast('Pehle chai ubaalo 🔥');
  const room = MAX_CUPS - state.cups.length;
  if (room <= 0) return toast('Counter pe jagah nahi, pehle serve karo');
  const n = Math.min(room, 1 + lv('patila'));
  const rid = recipeOf(P.ings);
  for (let i = 0; i < n; i++) state.cups.push(rid);
  resetPot();
  rebuildCups();
  beep(700, 0.06);
  toast(rid === 'kharab' ? '🤢 Ye chai kuch ajeeb bani hai…' : `${n} cup ${RECIPES[rid].name} taiyaar!`);
}

function trash() {
  if (state.pot.state === 'empty' && state.cups.length) {
    state.cups.pop();
    rebuildCups();
    return toast('Ek cup phenk diya');
  }
  if (state.pot.state === 'empty') return;
  resetPot();
  toast('Patila khaali kar diya 🗑️');
}

function resetPot() {
  state.pot = { ings: new Set(), state: 'empty', t: 0 };
  updatePotLook();
}

function updatePotLook() {
  const P = state.pot;
  const has = (i) => P.ings.has(i);
  liquid.visible = P.ings.size > 0;
  let color = 0x6fb7ff;
  if (has('doodh') && !has('patti')) color = 0xf4efe6;
  if (has('patti')) color = has('doodh') ? 0xc08a55 : 0x7a4a1e;
  if (has('masala')) color = has('doodh') ? 0xb07040 : 0x6a3a14;
  if (P.state === 'burnt') color = 0x2a1a0e;
  liquid.material.color.setHex(color);
  liquid.position.y = 1.46 + Math.min(P.ings.size, 4) * 0.05;
}

function updatePot(dt) {
  const P = state.pot;
  flame.visible = P.state === 'boiling' || P.state === 'ready';
  if (flame.visible) {
    flame.scale.setScalar(0.85 + Math.random() * 0.3);
  }
  if (P.state === 'boiling') {
    P.t += dt;
    if (P.t >= boilTime()) { P.state = 'ready'; P.t = 0; beep(880, 0.12); toast('✅ Chai ubal gayi! Cup Bharo'); }
  } else if (P.state === 'ready') {
    P.t += dt;
    if (P.t >= BURN_AFTER) {
      P.state = 'burnt';
      updatePotLook();
      beep(160, 0.3);
      toast('🔥 Chai jal gayi! Patila khaali karo 🗑️');
    }
  }
  // steam
  const steaming = P.state === 'boiling' || P.state === 'ready' || P.state === 'burnt';
  steam.forEach((s) => {
    s.visible = steaming;
    if (!steaming) return;
    s.userData.t += dt * (P.state === 'boiling' ? 0.5 : 0.8);
    if (s.userData.t > 1) s.userData.t = 0;
    const t = s.userData.t;
    s.position.set(STOVE_X + Math.sin(t * 6 + s.id) * 0.15, 1.85 + t * 1.3, STOVE_Z + Math.cos(t * 5 + s.id) * 0.1);
    s.scale.setScalar(0.6 + t * 1.6);
    s.material.opacity = 0.5 * (1 - t);
    s.material.color.setHex(P.state === 'burnt' ? 0x444444 : 0xffffff);
  });
  // gentle bubbling
  if (P.state === 'boiling' || P.state === 'ready') liquid.position.y = 1.66 + Math.sin(performance.now() / 90) * 0.01;
}

// ---------------------------------------------------------------- serve
function serve(target) {
  if (!state.running) return;
  const waiting = state.customers.filter((c) => c.mode === 'wait');
  const c = target && target.mode === 'wait' ? target : waiting[0];
  if (!c) return toast('Abhi koi grahak counter pe nahi hai');
  if (!state.cups.length) return toast('Pehle chai banao aur cup bharo ☕');
  let idx = state.cups.indexOf(c.order);
  const correct = idx !== -1;
  if (!correct) idx = 0;
  const given = state.cups.splice(idx, 1)[0];
  rebuildCups();

  const frac = Math.max(0, c.patience / c.maxPatience);
  const price = (RECIPES[c.order].price) + lv('kulhad') * 5;
  let pay, msg;
  if (correct) {
    const tip = Math.round(price * 0.6 * frac * (lv('radio') ? 2 : 1));
    pay = price + tip;
    rate(frac > 0.6 ? 5 : frac > 0.3 ? 4 : 3);
    msg = tip > 0 ? `😋 Wah! ₹${price} + ₹${tip} tip` : `🙂 ₹${price}`;
    state.served++;
  } else {
    pay = given === 'kharab' ? 0 : Math.round(price / 2);
    rate(given === 'kharab' ? 1 : 2);
    msg = given === 'kharab' ? '🤮 Ye kya pila diya! ₹0' : `😐 Galat chai… sirf ₹${pay}`;
    state.wrong++;
  }
  save.money += pay;
  state.earned += pay;
  floatText(c, pay > 0 ? `+₹${pay}` : '₹0');
  toast(msg);
  coinSound(pay > 0);
  customerLeave(c);
}

function floatText(c, text) {
  _v.copy(c.mesh.position); _v.y += 2.2; _v.project(camera);
  const d = document.createElement('div');
  d.textContent = text;
  Object.assign(d.style, {
    position: 'fixed', left: ((_v.x + 1) / 2) * innerWidth + 'px', top: ((1 - _v.y) / 2) * innerHeight + 'px',
    transform: 'translate(-50%,-50%)', font: '800 22px system-ui', color: '#ffd65a',
    textShadow: '0 2px 4px #000', zIndex: 9, pointerEvents: 'none', transition: 'all 1s ease-out',
  });
  document.body.appendChild(d);
  requestAnimationFrame(() => { d.style.top = parseFloat(d.style.top) - 60 + 'px'; d.style.opacity = 0; });
  setTimeout(() => d.remove(), 1000);
}

// ---------------------------------------------------------------- sound (tiny beeps, no files)
let actx;
function beep(freq, dur, type = 'sine', vol = 0.08) {
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    const o = actx.createOscillator(), g = actx.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(vol, actx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, actx.currentTime + dur);
    o.connect(g).connect(actx.destination);
    o.start(); o.stop(actx.currentTime + dur);
  } catch (e) {}
}
function coinSound(good) {
  if (good) { beep(988, 0.08, 'square', 0.04); setTimeout(() => beep(1319, 0.15, 'square', 0.04), 80); }
  else beep(200, 0.25, 'sawtooth', 0.04);
}

// ---------------------------------------------------------------- day / sky
const SKY = [
  [0.0, 0xffb07a], [0.15, 0x9fd4ff], [0.6, 0x8cc8ff], [0.8, 0xff9a6b], [0.9, 0x5b4a8a], [1.0, 0x1b2140],
];
const _ca = new THREE.Color(), _cb = new THREE.Color();
function skyAt(t) {
  for (let i = 0; i < SKY.length - 1; i++) {
    const [t0, c0] = SKY[i], [t1, c1] = SKY[i + 1];
    if (t <= t1) return _ca.setHex(c0).lerp(_cb.setHex(c1), (t - t0) / (t1 - t0));
  }
  return _ca.setHex(SKY[SKY.length - 1][1]);
}
function updateSky() {
  const t = Math.min(1, state.time / DAY_LEN);
  const c = skyAt(t);
  scene.background = c.clone();
  scene.fog.color.copy(c);
  const light = t < 0.8 ? 1 : Math.max(0.15, 1 - (t - 0.8) * 4.2);
  sun.intensity = 1.6 * light;
  hemi.intensity = 0.35 + 0.55 * light;
  const night = t > 0.78;
  bulbLight.intensity = night ? 6 : 0;
  bulb.material.emissive.setHex(night ? 0xffd27a : 0x000000);
  sun.position.set(8 - t * 16, 14 - Math.abs(t - 0.5) * 10, 6);
}
function clockText() {
  const mins = 6 * 60 + Math.min(1, state.time / DAY_LEN) * 16 * 60;
  const h = Math.floor(mins / 60), m = Math.floor(mins % 60);
  return `${h > 12 ? h - 12 : h}:${String(m).padStart(2, '0')} ${h >= 12 ? 'PM' : 'AM'}`;
}

// ---------------------------------------------------------------- UI
const $ = (id) => document.getElementById(id);
let toastTimer;
function toast(msg) {
  const t = $('toast');
  t.textContent = msg; t.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (t.hidden = true), 1800);
}

const ingRow = $('ingRow');
ING_ORDER.forEach((id) => {
  const b = document.createElement('button');
  b.className = 'ing';
  b.dataset.ing = id;
  b.innerHTML = `<span class="e">${ING[id].e}</span>${ING[id].label}`;
  b.addEventListener('click', () => addIng(id));
  ingRow.appendChild(b);
});
$('btnBoil').addEventListener('click', startBoil);
$('btnPour').addEventListener('click', pour);
$('btnTrash').addEventListener('click', trash);
$('btnServe').addEventListener('click', () => serve());

function updateUI() {
  $('money').textContent = Math.floor(save.money).toLocaleString('en-IN');
  $('day').textContent = save.day;
  $('clock').textContent = clockText();
  $('stars').textContent = stars().toFixed(1);

  const P = state.pot;
  document.querySelectorAll('.ing').forEach((b) => {
    const id = b.dataset.ing;
    b.classList.toggle('added', P.ings.has(id));
    b.classList.toggle('locked', !!(ING[id].needs && !lv(ING[id].needs)));
  });
  const list = [...P.ings].map((i) => ING[i].e).join(' ');
  const fill = $('boilFill');
  fill.classList.remove('ready', 'danger');
  if (P.state === 'empty') { $('potLabel').textContent = 'Patila khaali hai: saamaan daalo'; fill.style.width = '0%'; }
  else if (P.state === 'filling') { $('potLabel').textContent = `Patila: ${list}  (ab 🔥 Ubaalo)`; fill.style.width = '0%'; }
  else if (P.state === 'boiling') { $('potLabel').textContent = `Ubal rahi hai… ${list}`; fill.style.width = (P.t / boilTime()) * 100 + '%'; }
  else if (P.state === 'ready') {
    $('potLabel').textContent = '✅ Taiyaar! Jaldi ☕ Cup Bharo, warna jal jaayegi';
    fill.classList.add(P.t > BURN_AFTER * 0.6 ? 'danger' : 'ready');
    fill.style.width = (1 - P.t / BURN_AFTER) * 100 + '%';
  } else { $('potLabel').textContent = '🔥 Jal gayi! 🗑️ se khaali karo'; fill.classList.add('danger'); fill.style.width = '100%'; }

  $('btnBoil').disabled = P.state !== 'filling';
  $('btnPour').disabled = P.state !== 'ready';
  $('btnServe').disabled = !state.cups.length;
}

// ---------------------------------------------------------------- day flow
let state;
function newDayState() {
  return {
    running: false, time: 0, spawnT: 2, customers: [], cups: [],
    pot: { ings: new Set(), state: 'empty', t: 0 },
    served: 0, wrong: 0, missed: 0, earned: 0, ended: false,
  };
}
state = newDayState();

function startDay() {
  state.customers.forEach((c) => { scene.remove(c.mesh); c.el.remove(); });
  state = newDayState();
  state.running = true;
  benches.forEach((b, i) => (b.visible = lv('bench') > i));
  resetPot();
  rebuildCups();
  toast(`☀️ Din ${save.day} shuru!`);
}

function spawnInterval() {
  const base = 9 - Math.min(save.day, 8) * 0.5; // din badhne pe bheed badhegi
  const s = stars();
  return Math.max(3, base - (s - 3) * 0.6) * (0.8 + Math.random() * 0.4);
}

function endDay() {
  state.running = false;
  state.ended = true;
  state.customers.forEach((c) => c.mode !== 'out' && customerLeave(c));
  const s = stars();
  $('dayTitle').textContent = `🌙 Din ${save.day} khatam!`;
  $('daySummary').innerHTML = `
    💰 Aaj ki kamai: <b>₹${state.earned}</b><br>
    😋 Sahi chai: <b>${state.served}</b><br>
    😐 Galat chai: <b>${state.wrong}</b><br>
    😠 Naraz gaye: <b>${state.missed}</b><br>
    ⭐ Rating: <b>${s.toFixed(1)}</b>`;
  save.day++;
  persist();
  renderShop();
  $('dayModal').hidden = false;
}

function renderShop() {
  const shop = $('shop');
  shop.innerHTML = '';
  for (const u of UPGRADES) {
    const l = lv(u.id);
    const maxed = l >= u.cost.length;
    const price = maxed ? 0 : u.cost[l];
    const row = document.createElement('div');
    row.className = 'shop-item';
    row.innerHTML = `<div class="ico">${u.ico}</div>
      <div class="info"><div class="t">${u.name}${l ? ` <small>Lv ${l}</small>` : ''}</div><div class="d">${u.desc}</div></div>`;
    const b = document.createElement('button');
    b.textContent = maxed ? 'MAX' : `₹${price}`;
    b.disabled = maxed || save.money < price;
    b.addEventListener('click', () => {
      if (save.money < price || maxed) return;
      save.money -= price;
      save.up[u.id] = l + 1;
      persist();
      beep(1046, 0.12, 'triangle');
      renderShop();
      updateUI();
    });
    row.appendChild(b);
    shop.appendChild(row);
  }
}

$('btnStart').addEventListener('click', () => {
  $('startModal').hidden = true;
  beep(660, 0.05);
  startDay();
});
$('btnNextDay').addEventListener('click', () => {
  $('dayModal').hidden = true;
  startDay();
});
if (save.day > 1) {
  $('btnStart').textContent = `Din ${save.day} shuru karo`;
}

// ---------------------------------------------------------------- loop
const clock = new THREE.Clock();
let paused = false;
document.addEventListener('visibilitychange', () => {
  paused = document.hidden;
  if (document.hidden) persist();
  clock.getDelta();
});

function tick() {
  requestAnimationFrame(tick);
  const dt = Math.min(clock.getDelta(), 0.1);
  if (!paused && state.running) {
    state.time += dt;
    state.spawnT -= dt;
    const closing = state.time > DAY_LEN * 0.92;
    if (state.spawnT <= 0 && !closing) {
      spawnCustomer();
      state.spawnT = spawnInterval();
    }
    updatePot(dt);
    if (state.time >= DAY_LEN && !state.customers.some((c) => c.mode !== 'out')) endDay();
    else if (state.time >= DAY_LEN * 1.25) endDay(); // bache hue grahak ko zabardasti band
  }
  if (!paused) updateCustomers(dt);
  updateSky();
  placeBubbles();
  updateUI();
  renderer.render(scene, camera);
}
updateSky();
tick();

// test/debug ke liye
window.__chai = { state: () => state, save: () => save, addIng, startBoil, pour, serve, spawnCustomer };
