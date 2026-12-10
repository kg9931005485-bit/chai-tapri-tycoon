// Chai Tapri Tycoon — idle game (vanilla JS, no build step)
(() => {
  const SAVE_KEY = 'chai-tapri-save-v1';
  const MAX_OFFLINE_SEC = 2 * 60 * 60; // 2 ghante
  const BOOST_SEC = 60;
  const PRESTIGE_BASE = 1e6;

  const CITIES = ['Siwan', 'Patna', 'Lucknow', 'Delhi', 'Mumbai', 'Dubai', 'London'];

  const STAGES = [
    { name: 'Chhoti Tapri', emoji: '☕', at: 0 },
    { name: 'Dhaba', emoji: '🫖', at: 5e3 },
    { name: 'Chai Cafe', emoji: '🧋', at: 1e5 },
    { name: 'Premium Lounge', emoji: '🏪', at: 2e6 },
    { name: 'Chai Chain', emoji: '🏢', at: 5e7 },
  ];

  // Tap upgrades: per-cup kamai badhate hain
  const UPGRADES = [
    { id: 'kettle', ico: '🫖', name: 'Bada Kettle', desc: '+1 🪙 har cup pe', base: 15, mult: 1.5, tap: 1 },
    { id: 'doodh', ico: '🥛', name: 'Taaza Doodh', desc: '+5 🪙 har cup pe', base: 250, mult: 1.6, tap: 5 },
    { id: 'masala', ico: '🌿', name: 'Elaichi Masala', desc: '+25 🪙 har cup pe', base: 4000, mult: 1.7, tap: 25 },
    { id: 'kulhad', ico: '🏺', name: 'Kulhad Cups', desc: 'Har cup ki kamai x2', base: 50000, mult: 8, tapMult: 2, max: 10 },
  ];

  // Staff: auto income per second
  const STAFF = [
    { id: 'chotu', ico: '👦', name: 'Chotu', desc: '1 🪙/sec', base: 50, mult: 1.15, rate: 1 },
    { id: 'chaiwala', ico: '🧔', name: 'Chai Wala Bhaiya', desc: '8 🪙/sec', base: 600, mult: 1.15, rate: 8 },
    { id: 'stove', ico: '🔥', name: 'Extra Chulha', desc: '50 🪙/sec', base: 7000, mult: 1.15, rate: 50 },
    { id: 'delivery', ico: '🛵', name: 'Delivery Boy', desc: '300 🪙/sec', base: 80000, mult: 1.15, rate: 300 },
    { id: 'manager', ico: '👔', name: 'Manager', desc: '2K 🪙/sec', base: 1e6, mult: 1.15, rate: 2000 },
    { id: 'app', ico: '📱', name: 'Online Order App', desc: '15K 🪙/sec', base: 1.5e7, mult: 1.15, rate: 15000 },
  ];

  const fresh = () => ({
    coins: 0, totalEarned: 0, lifetime: 0,
    levels: {}, prestige: 0, boostUntil: 0, lastSeen: Date.now(),
  });

  let S = load();

  // ---------- helpers ----------
  function load() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (raw) return Object.assign(fresh(), JSON.parse(raw));
    } catch (e) {}
    return fresh();
  }
  function save() {
    S.lastSeen = Date.now();
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) {}
  }
  const $ = (id) => document.getElementById(id);
  const lvl = (id) => S.levels[id] || 0;
  const cost = (item) => Math.ceil(item.base * Math.pow(item.mult, lvl(item.id)));

  function fmt(n) {
    if (n < 1000) return Math.floor(n).toString();
    const units = ['K', 'M', 'B', 'T', 'Qa', 'Qi'];
    let i = -1;
    while (n >= 1000 && i < units.length - 1) { n /= 1000; i++; }
    return n.toFixed(n < 10 ? 2 : n < 100 ? 1 : 0) + units[i];
  }

  const prestigeMult = () => 1 + S.prestige * 0.5;
  const boostActive = () => Date.now() < S.boostUntil;
  const globalMult = () => prestigeMult() * (boostActive() ? 2 : 1);

  function perTap() {
    let t = 1;
    let m = 1;
    for (const u of UPGRADES) {
      if (u.tap) t += u.tap * lvl(u.id);
      if (u.tapMult) m *= Math.pow(u.tapMult, lvl(u.id));
    }
    return t * m * globalMult();
  }
  function perSec(withBoost = true) {
    let r = 0;
    for (const s of STAFF) r += s.rate * lvl(s.id);
    return r * prestigeMult() * (withBoost && boostActive() ? 2 : 1);
  }
  function earn(n) {
    S.coins += n; S.totalEarned += n; S.lifetime += n;
  }
  function stageIndex() {
    let i = 0;
    STAGES.forEach((s, k) => { if (S.totalEarned >= s.at) i = k; });
    return i;
  }
  const prestigeNeed = () => PRESTIGE_BASE * Math.pow(10, S.prestige);

  let toastTimer;
  function toast(msg) {
    const t = $('toast');
    t.textContent = msg; t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => (t.hidden = true), 2200);
  }

  // ---------- rendering ----------
  function buildList(container, items, kind) {
    container.innerHTML = '';
    for (const it of items) {
      const row = document.createElement('div');
      row.className = 'card';
      row.innerHTML = `
        <div class="ico">${it.ico}</div>
        <div class="info">
          <div class="title">${it.name} <span class="lvl" data-lvl="${it.id}"></span></div>
          <div class="desc">${it.desc}</div>
        </div>
        <button class="buy" data-buy="${it.id}" data-kind="${kind}"></button>`;
      container.appendChild(row);
    }
  }

  function render() {
    $('coins').textContent = fmt(S.coins);
    $('perSec').textContent = fmt(perSec());
    $('perTap').textContent = fmt(perTap());
    $('cityName').textContent = '📍 ' + CITIES[Math.min(S.prestige, CITIES.length - 1)];

    const si = stageIndex();
    const stage = STAGES[si];
    $('stage').dataset.stage = si;
    $('stageName').textContent = stage.name;
    $('cupEmoji').textContent = stage.emoji;
    const next = STAGES[si + 1];
    if (next) {
      $('nextStageLabel').textContent = `Agla stage: ${next.name} (${fmt(next.at)} 🪙 total kamai)`;
      const pct = ((S.totalEarned - stage.at) / (next.at - stage.at)) * 100;
      $('stageFill').style.width = Math.min(100, pct) + '%';
    } else {
      $('nextStageLabel').textContent = 'Max stage! Ab franchise becho 🏙️';
      $('stageFill').style.width = '100%';
    }

    const all = [...UPGRADES, ...STAFF];
    document.querySelectorAll('[data-buy]').forEach((btn) => {
      const it = all.find((x) => x.id === btn.dataset.buy);
      const maxed = it.max && lvl(it.id) >= it.max;
      const c = cost(it);
      btn.textContent = maxed ? 'MAX' : '🪙 ' + fmt(c);
      btn.disabled = maxed || S.coins < c;
    });
    document.querySelectorAll('[data-lvl]').forEach((el) => {
      const l = lvl(el.dataset.lvl);
      el.textContent = l ? 'Lv ' + l : '';
    });

    const b = $('boostBar');
    if (boostActive()) {
      b.hidden = false;
      $('boostTime').textContent = Math.ceil((S.boostUntil - Date.now()) / 1000);
      $('adBtn').disabled = true;
    } else {
      b.hidden = true;
      $('adBtn').disabled = false;
    }

    $('prestigeBonus').textContent = 'x' + prestigeMult().toFixed(1);
    $('nextCity').textContent = CITIES[Math.min(S.prestige + 1, CITIES.length - 1)];
    $('prestigeNeed').textContent = fmt(prestigeNeed());
    $('prestigeBtn').disabled = S.totalEarned < prestigeNeed();
  }

  // ---------- actions ----------
  function tapCup(e) {
    const n = perTap();
    earn(n);
    const p = document.createElement('div');
    p.className = 'pop';
    p.textContent = '+' + fmt(n);
    const x = e.touches ? e.touches[0].clientX : e.clientX || window.innerWidth / 2;
    const y = e.touches ? e.touches[0].clientY : e.clientY || 250;
    p.style.left = x - 20 + 'px';
    p.style.top = y - 30 + 'px';
    document.body.appendChild(p);
    setTimeout(() => p.remove(), 800);
    if (navigator.vibrate) navigator.vibrate(8);
    render();
  }

  function buy(id) {
    const it = [...UPGRADES, ...STAFF].find((x) => x.id === id);
    if (!it) return;
    if (it.max && lvl(id) >= it.max) return;
    const c = cost(it);
    if (S.coins < c) return;
    S.coins -= c;
    S.levels[id] = lvl(id) + 1;
    save();
    render();
  }

  // Placeholder: yahan baad mein AdMob rewarded ad lagega
  function watchAd() {
    $('adBtn').disabled = true;
    $('adBtn').textContent = '📺 Ad chal raha hai...';
    setTimeout(() => {
      S.boostUntil = Date.now() + BOOST_SEC * 1000;
      $('adBtn').textContent = '📺 Ad dekho, 60 sec ke liye 2x kamai';
      toast('⚡ 2x kamai shuru! 60 second');
      save();
      render();
    }, 1500);
  }

  function prestige() {
    if (S.totalEarned < prestigeNeed()) return;
    const city = CITIES[Math.min(S.prestige + 1, CITIES.length - 1)];
    if (!confirmPrestige(city)) return;
    const keep = { prestige: S.prestige + 1, lifetime: S.lifetime };
    S = Object.assign(fresh(), keep);
    save();
    toast(`🏙️ Welcome to ${city}! Bonus ab x${prestigeMult().toFixed(1)}`);
    render();
  }
  // Browser dialog ki jagah do-tap confirm
  let prestigeArmed = 0;
  function confirmPrestige(city) {
    if (Date.now() - prestigeArmed < 3000) { prestigeArmed = 0; return true; }
    prestigeArmed = Date.now();
    toast(`Pakka? Sab reset hoga aur ${city} mein shuru hoga. Dobara dabao.`);
    return false;
  }

  // ---------- offline earnings ----------
  function offlineEarnings() {
    const away = Math.min((Date.now() - S.lastSeen) / 1000, MAX_OFFLINE_SEC);
    const amt = away > 30 ? perSec(false) * away : 0;
    if (amt >= 1) {
      $('offlineAmt').textContent = fmt(amt);
      $('offlineModal').hidden = false;
      $('offlineOk').onclick = () => {
        earn(amt);
        $('offlineModal').hidden = true;
        save();
        render();
      };
    }
  }

  // ---------- init ----------
  buildList($('panel-upgrades'), UPGRADES, 'up');
  buildList($('panel-staff'), STAFF, 'staff');

  $('cupBtn').addEventListener('pointerdown', tapCup);
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-buy]');
    if (b) buy(b.dataset.buy);
  });
  document.querySelectorAll('.tab').forEach((t) =>
    t.addEventListener('click', () => {
      document.querySelectorAll('.tab').forEach((x) => x.classList.toggle('active', x === t));
      document.querySelectorAll('.panel').forEach((p) => (p.hidden = p.id !== 'panel-' + t.dataset.tab));
    })
  );
  $('adBtn').addEventListener('click', watchAd);
  $('prestigeBtn').addEventListener('click', prestige);
  document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });

  offlineEarnings();

  // Game loop: har 100ms
  let last = performance.now();
  setInterval(() => {
    const now = performance.now();
    const dt = (now - last) / 1000;
    last = now;
    earn(perSec() * dt);
    render();
  }, 100);
  setInterval(save, 5000);

  render();
})();
