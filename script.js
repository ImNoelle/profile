const $ = (id) => document.getElementById(id);
const R = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const store = {
  get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} },
};
const session = {
  get(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } },
  set(k, v) { try { sessionStorage.setItem(k, v); } catch (e) {} },
  del(k) { try { sessionStorage.removeItem(k); } catch (e) {} },
};

// jalankan sesudah animasi pembuka selesai (supaya animasi masuk tidak "terbuang" di balik layar pemuat)
const readyQ = []; let isReady = false;
const onReady = (f) => (isReady ? f() : readyQ.push(f));
function setReady() {
  if (isReady) return;
  isReady = true;
  document.body.classList.add('ready');
  readyQ.forEach((f) => f());
}

/* ================= GELEMBUNG (gambar dasar dipakai bersama) ================= */
const sprite = (() => {
  const s = document.createElement('canvas'); s.width = s.height = 160;
  const g = s.getContext('2d'), c = 80;
  const gr = g.createRadialGradient(c, c, c * 0.5, c, c, c * 0.98);
  gr.addColorStop(0, 'rgba(170,230,255,0.03)');
  gr.addColorStop(0.8, 'rgba(170,230,255,0.16)');
  gr.addColorStop(1, 'rgba(230,250,255,0.72)');
  g.fillStyle = gr; g.beginPath(); g.arc(c, c, c - 2, 0, 6.2832); g.fill();
  g.strokeStyle = 'rgba(235,252,255,.6)'; g.lineWidth = 2; g.beginPath(); g.arc(c, c, c - 3, 0, 6.2832); g.stroke();
  g.fillStyle = 'rgba(255,255,255,.8)'; g.beginPath(); g.ellipse(c * 0.62, c * 0.48, c * 0.2, c * 0.11, -0.7, 0, 6.2832); g.fill();
  g.fillStyle = 'rgba(255,255,255,.4)'; g.beginPath(); g.arc(c * 1.32, c * 1.4, c * 0.07, 0, 6.2832); g.fill();
  return s;
})();

/* ================= LATAR LAUT ================= */
document.body.insertAdjacentHTML('afterbegin', `
<div class="ocean" id="ocean" aria-hidden="true">
  <img src="images/ocean.jpg" alt="" width="941" height="1672" decoding="async">
  <div class="shade"></div>
  <div class="bubbles" id="bubbles"></div>
</div>`);
document.body.insertAdjacentHTML('beforeend', `
<div class="depth" id="depth" aria-hidden="true"><span id="depthTxt">Permukaan</span><i><b id="depthDot"></b></i></div>`);

$('bubbles').innerHTML = Array.from({ length: 16 }, () => {
  const d = R(6, 20).toFixed(0);
  return `<i class="bubble" style="left:${R(3, 97).toFixed(1)}%;width:${d}px;height:${d}px;--dx:${R(-30, 30).toFixed(0)}px;animation-duration:${R(14, 28).toFixed(0)}s;animation-delay:-${R(0, 24).toFixed(0)}s"></i>`;
}).join('');

const nav = $('nav');
const scenes = [...document.querySelectorAll('.scene[id]')];
const links = [...document.querySelectorAll('#menu a')];
const oceanImg = $('ocean').querySelector('img');
const OW = 941, OH = 1672, SURF = 0.287;
const oc = { w: 0, h: 0 };
const deepStart = document.body.dataset.start === 'deep';

function layoutOcean() {
  const vw = innerWidth, vh = innerHeight, mobile = vw <= 820;
  const sc = Math.max(vw / OW, (vh * (mobile ? 1.9 : 1)) / OH);
  oc.w = OW * sc; oc.h = OH * sc;
  oceanImg.style.width = oc.w + 'px';
  oceanImg.style.height = oc.h + 'px';
  oceanImg.style.left = -(oc.w - vw) * (mobile ? 0.3 : 0.5) + 'px';
}
function moveOcean() {
  const vh = innerHeight, y = scrollY;
  const travel = Math.max(0, oc.h - vh);
  const maxScroll = Math.max(1, document.documentElement.scrollHeight - vh);
  let off;
  if (deepStart) {                        // halaman artikel: langsung mulai di bawah permukaan
    const base = Math.min(travel * 0.5, SURF * oc.h + 170);
    off = base + (travel - base) * clamp(y / maxScroll);
  } else {
    const d1 = Math.min(vh * 0.9, travel * 0.6);
    off = y <= d1 ? y : d1 + (travel - d1) * clamp((y - d1) / Math.max(1, maxScroll - d1));
  }
  oceanImg.style.transform = `translate3d(0,${(-off).toFixed(1)}px,0)`;
  document.body.classList.toggle('deep', deepStart || y > vh * 0.55);

  // penunjuk kedalaman
  const start = deepStart ? 0 : vh * 0.7;
  const m = Math.round(clamp((y - start) / Math.max(1, maxScroll - start)) * 35);
  $('depthTxt').textContent = !deepStart && y < start ? 'Permukaan' : m + ' m';
  $('depthDot').style.top = clamp(y / maxScroll) * 100 + '%';
}

let ticking = false;
function update() {
  if (nav) nav.classList.toggle('solid', scrollY > 40);
  moveOcean();
  ticking = false;
}
addEventListener('scroll', () => { if (!ticking) { requestAnimationFrame(update); ticking = true; } }, { passive: true });
addEventListener('resize', () => { layoutOcean(); update(); });
layoutOcean();
update();

/* ================= INTERAKSI HALAMAN ================= */

// judul NOVIA: dipecah per huruf agar bisa muncul bergantian
const heroH1 = document.querySelector('.hero h1');
if (heroH1) {
  const word = heroH1.textContent.trim();
  heroH1.setAttribute('aria-label', word);
  heroH1.innerHTML = [...word].map((ch, i) => `<span class="ch" aria-hidden="true" style="--i:${i}">${ch}</span>`).join('');
}

// teks muncul bertahap saat di-scroll
onReady(() => {
  const revealObs = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (!en.isIntersecting) return;
      const el = en.target;
      el.classList.add('in');
      revealObs.unobserve(el);
      setTimeout(() => { el.style.transitionDelay = ''; el.classList.add('done'); }, 1600);
    });
  }, { threshold: 0.12 });
  document.querySelectorAll('.rv').forEach((el) => {
    const idx = [...el.parentElement.children].indexOf(el);
    el.style.transitionDelay = `${Math.min(idx, 4) * 110}ms`;
    revealObs.observe(el);
  });
});

// menu aktif sesuai bagian yang sedang dilihat (hanya di halaman utama)
if (scenes.length > 1) {
  const spy = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (en.isIntersecting) links.forEach((a) => a.classList.toggle('on', a.getAttribute('href') === '#' + en.target.id));
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  scenes.forEach((s) => spy.observe(s));
}

/* ================= PEMUTAR LAGU ================= */
// Tambahkan lagu sendiri: simpan file .mp3 di folder "audio", lalu tulis di daftar ini.
const PLAYLIST = [
  { judul: 'Best Friend', artis: 'Rex Orange County', src: 'audio/bestfriend.mp3' },
  { judul: 'Stuck', artis: 'Lany', src: 'audio/stuck.mp3' },
  { judul: 'About You', artis: 'The 1975', src: 'audio/aboutyou.mp3' },
  { judul: 'The Man Who Can^t Be Moved', artis: 'The Script', src: 'audio/moved.mp3' },
  { judul: 'What If I Call', artis: 'Alex Crichton', src: 'audio/whatif.mp3' },
];

document.body.insertAdjacentHTML('beforeend', `
<section class="player" id="player" aria-label="Pemutar lagu">
  <div class="pl-main">
    <button class="pl-play pulse" id="plPlay" type="button" aria-label="Putar lagu">
      <svg class="i-play" viewBox="0 0 24 24" width="20" height="20"><path d="M8 5v14l11-7z" fill="currentColor"/></svg>
      <svg class="i-pause" viewBox="0 0 24 24" width="20" height="20"><path d="M6 5h4v14H6zM14 5h4v14h-4z" fill="currentColor"/></svg>
    </button>
    <div class="pl-info"><b id="plTitle">Memuat lagu…</b><small id="plArtist">&nbsp;</small></div>
    <div class="pl-ctrl">
      <button type="button" id="plPrev" aria-label="Lagu sebelumnya"><svg viewBox="0 0 24 24" width="18" height="18"><path d="M6 6h2v12H6zM20 6v12L9.5 12z" fill="currentColor"/></svg></button>
      <button type="button" id="plNext" aria-label="Lagu berikutnya"><svg viewBox="0 0 24 24" width="18" height="18"><path d="M16 6h2v12h-2zM4 6v12l10.5-6z" fill="currentColor"/></svg></button>
      <button type="button" id="plList" aria-label="Daftar lagu" aria-expanded="false" aria-controls="plListEl"><svg viewBox="0 0 24 24" width="18" height="18"><path d="M4 6h16v2H4zM4 11h16v2H4zM4 16h10v2H4z" fill="currentColor"/></svg></button>
      <button type="button" id="plMin" aria-label="Kecilkan pemutar" aria-expanded="true"><svg viewBox="0 0 24 24" width="18" height="18"><path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
    </div>
  </div>
  <div class="pl-more">
    <div class="pl-bar"><span id="plCur">0:00</span><input type="range" id="plSeek" min="0" max="100" value="0" step="0.1" aria-label="Posisi lagu"><span id="plDur">0:00</span></div>
    <label class="pl-vol"><svg viewBox="0 0 24 24" width="16" height="16"><path d="M3 10v4h4l5 4V6L7 10zM15.5 8.5a5 5 0 010 7" fill="currentColor" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg><input type="range" id="plVol" min="0" max="1" step="0.01" value="0.6" aria-label="Volume"></label>
    <ul class="pl-list" id="plListEl" hidden></ul>
  </div>
  <audio id="plAudio" preload="metadata"></audio>
</section>`);

// lagu tetap "nyambung" saat pindah halaman: posisi & status disimpan lalu dilanjutkan di halaman berikutnya
const Player = { save() {}, fadeOut() {} };
(function () {
  const player = $('player'), audio = $('plAudio');
  const playBtn = $('plPlay'), seek = $('plSeek'), vol = $('plVol');
  const titleEl = $('plTitle'), artistEl = $('plArtist'), listEl = $('plListEl'), listBtn = $('plList');
  const fmt = (t) => (isFinite(t) ? Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0') : '0:00');
  const fill = (el) => el.style.setProperty('--p', ((el.value - el.min) / (el.max - el.min) * 100).toFixed(1) + '%');
  let idx = 0, dragging = false, userVol = 0.6, fadeT, pendingT = null, lastSave = 0;

  player.classList.toggle('single', PLAYLIST.length < 2);
  audio.loop = PLAYLIST.length < 2;
  listEl.innerHTML = PLAYLIST.map((t, n) =>
    `<li><button type="button" data-i="${n}"><span>${n + 1}.</span><span>${t.judul}</span><small>${t.artis || ''}</small></button></li>`
  ).join('');

  function fadeTo(v, ms) {
    clearInterval(fadeT);
    const from = audio.volume, t0 = performance.now();
    fadeT = setInterval(() => {
      const k = clamp((performance.now() - t0) / ms);
      audio.volume = clamp(from + (v - from) * k);
      if (k >= 1) clearInterval(fadeT);
    }, 40);
  }
  function save() {
    store.set('plState', JSON.stringify({ i: idx, t: audio.currentTime || 0, p: !audio.paused, ts: Date.now() }));
  }
  function load(n, autoplay) {
    idx = (n + PLAYLIST.length) % PLAYLIST.length;
    const t = PLAYLIST[idx];
    audio.src = t.src;
    titleEl.textContent = t.judul;
    artistEl.textContent = t.artis || '';
    artistEl.classList.remove('err');
    seek.value = 0; fill(seek); $('plCur').textContent = '0:00'; $('plDur').textContent = '0:00';
    [...listEl.children].forEach((li, k) => li.classList.toggle('on', k === idx));
    if ('mediaSession' in navigator) {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: t.judul, artist: t.artis || 'Novia Elza Nanda',
        artwork: [{ src: 'images/ocean.jpg', sizes: '941x1672', type: 'image/jpeg' }],
      });
    }
    if (autoplay) play();
  }
  function play() { const p = audio.play(); if (p && p.catch) p.catch(() => {}); }
  function toggle() { audio.paused ? play() : audio.pause(); }

  playBtn.addEventListener('click', toggle);
  $('plPrev').addEventListener('click', () => load(idx - 1, true));
  $('plNext').addEventListener('click', () => load(idx + 1, true));
  listEl.addEventListener('click', (e) => { const b = e.target.closest('button[data-i]'); if (b) load(+b.dataset.i, true); });
  listBtn.addEventListener('click', () => {
    const open = listEl.hidden;
    listEl.hidden = !open;
    listBtn.setAttribute('aria-expanded', open);
  });
  const minBtn = $('plMin');
  function setMini(mini) {
    player.classList.toggle('mini', mini);
    minBtn.setAttribute('aria-expanded', !mini);
    minBtn.setAttribute('aria-label', mini ? 'Besarkan pemutar' : 'Kecilkan pemutar');
  }
  minBtn.addEventListener('click', () => { const m = !player.classList.contains('mini'); setMini(m); store.set('plMini', m ? '1' : '0'); });
  const savedMini = store.get('plMini');
  setMini(savedMini === null ? innerWidth <= 820 : savedMini === '1');   // di HP: default kecil

  audio.addEventListener('play', () => {
    document.body.classList.add('playing');
    playBtn.classList.remove('pulse');
    playBtn.setAttribute('aria-label', 'Jeda lagu');
    save();
  });
  audio.addEventListener('pause', () => {
    document.body.classList.remove('playing');
    playBtn.setAttribute('aria-label', 'Putar lagu');
    save();
  });
  audio.addEventListener('loadedmetadata', () => {
    seek.max = audio.duration || 100; $('plDur').textContent = fmt(audio.duration); fill(seek);
    if (pendingT !== null) {
      if (isFinite(audio.duration) && pendingT < audio.duration - 1) audio.currentTime = pendingT;
      pendingT = null;
    }
  });
  audio.addEventListener('timeupdate', () => {
    if (!dragging) { seek.value = audio.currentTime; fill(seek); $('plCur').textContent = fmt(audio.currentTime); }
    if (Date.now() - lastSave > 1000) { lastSave = Date.now(); save(); }
  });
  audio.addEventListener('ended', () => load(idx + 1, true));
  audio.addEventListener('error', () => {
    artistEl.textContent = 'File lagu tidak ditemukan';
    artistEl.classList.add('err');
    if (PLAYLIST.length > 1) setTimeout(() => load(idx + 1, !audio.paused), 1500);
  });

  seek.addEventListener('pointerdown', () => { dragging = true; });
  seek.addEventListener('input', () => { fill(seek); $('plCur').textContent = fmt(+seek.value); });
  seek.addEventListener('change', () => { audio.currentTime = +seek.value; dragging = false; });

  const v0 = parseFloat(store.get('plVol'));
  userVol = isFinite(v0) ? v0 : 0.6;
  vol.value = userVol; audio.volume = userVol; fill(vol);
  vol.addEventListener('input', () => {
    clearInterval(fadeT);
    userVol = +vol.value; audio.volume = userVol; fill(vol); store.set('plVol', vol.value);
  });

  if ('mediaSession' in navigator) {
    navigator.mediaSession.setActionHandler('play', play);
    navigator.mediaSession.setActionHandler('pause', () => audio.pause());
    navigator.mediaSession.setActionHandler('previoustrack', () => load(idx - 1, true));
    navigator.mediaSession.setActionHandler('nexttrack', () => load(idx + 1, true));
  }

  Player.save = save;
  Player.fadeOut = () => { if (!audio.paused) fadeTo(0, 450); };
  addEventListener('pagehide', save);

  // lanjutkan dari halaman sebelumnya
  let st = null;
  try { st = JSON.parse(store.get('plState') || 'null'); } catch (e) {}
  const validState = st && st.i >= 0 && st.i < PLAYLIST.length;
  load(validState ? st.i : 0, false);
  if (validState) {
    pendingT = st.t + (st.p ? Math.min(4, (Date.now() - st.ts) / 1000) : 0);
    if (st.p) {
      audio.volume = 0;
      const p = audio.play();
      const ok = () => fadeTo(userVol, 900);
      const armResume = () => {
        audio.volume = userVol;
        const go = (e) => {
          ['pointerdown', 'keydown', 'touchstart'].forEach((t) => removeEventListener(t, go, true));
          if (e.target.closest && e.target.closest('#player')) return;   // pengunjung menekan tombol pemutar sendiri
          audio.volume = 0; play(); ok();
        };
        ['pointerdown', 'keydown', 'touchstart'].forEach((t) => addEventListener(t, go, { capture: true, passive: true }));
      };
      if (p && p.then) p.then(ok).catch(armResume); else armResume();
    }
  }
})();

/* ================= GELEMBUNG MENGIKUTI KURSOR ================= */
if (!reduce) {
  const fx = document.createElement('canvas'); fx.id = 'fx'; document.body.appendChild(fx);
  const g = fx.getContext('2d');
  let W = 0, H = 0, dpr = 1, parts = [], raf = 0, lastX = -999, lastY = -999, acc = 0;
  const size = () => { dpr = Math.min(2, devicePixelRatio || 1); W = innerWidth; H = innerHeight; fx.width = W * dpr; fx.height = H * dpr; };
  size(); addEventListener('resize', size);

  function spawn(x, y, n, big) {
    for (let i = 0; i < n; i++) {
      parts.push({
        x: x + R(-6, 6), y: y + R(-6, 6), r: big ? R(5, 15) : R(3, 9),
        vx: big ? R(-1.6, 1.6) : R(-.25, .25), vy: big ? -R(.6, 2.2) : -R(.4, 1.1),
        ph: R(0, 6.28), life: 0, max: R(1.4, 2.4) * 60,
      });
    }
    if (!raf) raf = requestAnimationFrame(tick);
  }
  function tick() {
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, W, H);
    parts = parts.filter((p) => p.life < p.max);
    for (const p of parts) {
      p.life++;
      p.x += p.vx + Math.sin(p.life * 0.09 + p.ph) * 0.35;
      p.y += p.vy; p.vy *= 0.995; p.vx *= 0.97;
      const k = p.life / p.max;
      const a = k < 0.7 ? 1 : 1 - (k - 0.7) / 0.3;
      const r = p.r * (1 + k * 0.25);
      g.globalAlpha = a * 0.95;
      g.drawImage(sprite, p.x - r, p.y - r, r * 2, r * 2);
    }
    g.globalAlpha = 1;
    raf = parts.length ? requestAnimationFrame(tick) : 0;
    if (!raf) g.clearRect(0, 0, W, H);
  }
  addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch') return;
    acc += Math.hypot(e.clientX - lastX, e.clientY - lastY);
    lastX = e.clientX; lastY = e.clientY;
    if (acc > 26) { acc = 0; spawn(e.clientX, e.clientY, 1, false); }
  }, { passive: true });
  addEventListener('pointerdown', (e) => spawn(e.clientX, e.clientY, 10, true), { passive: true });
}

/* ================= PEMUAT & TRANSISI HALAMAN (gelembung penuh layar) ================= */
(function () {
  const loader = $('loader');
  if (!loader) { setReady(); return; }
  const lc = $('lc'), ctx = lc.getContext('2d');
  const lbg = loader.querySelector('.lbg'), brand = loader.querySelector('.lbrand');
  let LW = 0, LH = 0, dpr = 1, bubbles = [], raf = 0, leaving = false;

  const sizeLoader = () => { dpr = Math.min(2, devicePixelRatio || 1); LW = innerWidth; LH = innerHeight; lc.width = LW * dpr; lc.height = LH * dpr; };
  function makeBubbles() {
    const n = Math.round(clamp(LW * LH / 6500, 80, 230));
    return Array.from({ length: n }, () => ({
      x: R(0, LW), ty: R(0, LH), r: R(14, 66) * (Math.random() < 0.14 ? 1.9 : 1),
      ph: R(0, 6.28), sp: R(0.7, 1.5), rnd: Math.random(), pop: Math.random() < 0.4 ? R(0.4, 0.8) : 2,
    }));
  }
  const easeOut = (p) => 1 - Math.pow(1 - p, 3);
  const easeIn = (p) => p * p * p;

  // gelembung diam di tempat tapi bergoyang halus
  function pos(b, t) { return [b.x + Math.sin(t * 0.0015 * b.sp + b.ph) * 7, b.ty + Math.cos(t * 0.0012 * b.sp + b.ph) * 6]; }
  function draw(list) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, LW, LH);
    for (const [x, y, r, a] of list) {
      if (a <= 0.01) continue;
      ctx.globalAlpha = a;
      ctx.drawImage(sprite, x - r, y - r, r * 2, r * 2);
    }
    ctx.globalAlpha = 1;
  }

  let idleOn = false;
  function idle() {
    if (!idleOn) return;
    const t = performance.now();
    draw(bubbles.map((b) => { const [x, y] = pos(b, t); return [x, y, b.r, 1]; }));
    raf = requestAnimationFrame(idle);
  }
  function startIdle() { idleOn = true; cancelAnimationFrame(raf); idle(); }
  function stopIdle() { idleOn = false; cancelAnimationFrame(raf); }

  // mode "cover": gelembung naik dari bawah memenuhi layar; mode "reveal": gelembung naik & pecah membuka halaman
  function run(mode, done) {
    stopIdle();
    const t0 = performance.now();
    const total = mode === 'cover' ? 1150 : 1700;
    bubbles.forEach((b) => {
      b.delay = mode === 'cover' ? (1 - b.ty / LH) * 380 + b.rnd * 220 : (b.ty / LH) * 380 + b.rnd * 260;
      b.dur = mode === 'cover' ? R(650, 850) : R(950, 1300);
    });
    if (mode === 'cover') { lbg.style.transition = 'opacity .75s ease'; lbg.style.opacity = 1; }
    else { setTimeout(() => { lbg.style.transition = 'opacity .9s ease'; lbg.style.opacity = 0; }, 260); }
    (function frame(now) {
      const t = now - t0, list = [];
      for (const b of bubbles) {
        const p = clamp((t - b.delay) / b.dur);
        if (mode === 'cover') {
          const e = easeOut(p), [bx, by] = pos(b, now);
          list.push([bx, (LH + b.r + 40) + (by - (LH + b.r + 40)) * e, b.r * (0.65 + 0.35 * e), clamp(p * 3)]);
        } else {
          const [bx, by] = pos(b, now);
          const e = easeIn(p);
          let r = b.r, a = 1 - clamp((p - 0.75) / 0.25);
          if (p >= b.pop) { const q = clamp((p - b.pop) / 0.12); r = b.r * (1 + 0.35 * q); a = 1 - q; }
          list.push([bx + Math.sin(p * 9 + b.ph) * 10 * p, by - e * (by + b.r * 2 + 60), r, a]);
        }
      }
      draw(list);
      if (t < total + 100) requestAnimationFrame(frame); else done();
    })(t0);
  }

  function finishReveal() {
    loader.classList.add('gone');
    ctx.clearRect(0, 0, lc.width, lc.height);
  }

  /* --- pembukaan halaman --- */
  const cameByNav = session.get('nav') === '1';
  session.del('nav');
  if (reduce) { loader.classList.add('gone'); setReady(); }
  else {
    loader.style.animation = 'none';
    sizeLoader(); bubbles = makeBubbles();
    if (cameByNav) brand.style.opacity = 0;
    startIdle();
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    const loaded = new Promise((r) => (document.readyState === 'complete' ? r() : addEventListener('load', r, { once: true })));
    Promise.race([Promise.all([wait(cameByNav ? 250 : 1600), loaded]), wait(4500)]).then(() => {
      brand.style.opacity = 0;
      setTimeout(setReady, 550);
      run('reveal', finishReveal);
    });
  }

  /* --- keluar halaman: gelembung memenuhi layar, lalu pindah --- */
  function go(url) {
    if (leaving) return;
    leaving = true;
    Player.save(); Player.fadeOut();
    if (reduce) { location.href = url; return; }
    session.set('nav', '1');
    loader.classList.remove('gone');
    loader.style.animation = 'none';
    brand.style.opacity = 0;
    lbg.style.transition = 'none'; lbg.style.opacity = 0;
    sizeLoader(); bubbles = makeBubbles();
    requestAnimationFrame(() => run('cover', () => { location.href = url; }));
    setTimeout(() => { location.href = url; }, 2200);   // jaga-jaga
  }
  document.addEventListener('click', (e) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = e.target.closest && e.target.closest('a[href]');
    if (!a || a.target === '_blank' || a.hasAttribute('download')) return;
    let u;
    try { u = new URL(a.href, location.href); } catch (err) { return; }
    if (!/^(https?|file):$/.test(u.protocol)) return;
    if (u.origin !== location.origin && u.protocol !== 'file:') return;
    if (u.pathname === location.pathname && u.search === location.search) return;   // hanya pindah posisi di halaman yang sama
    e.preventDefault();
    go(u.href);
  });
  addEventListener('pageshow', (e) => {
    if (e.persisted) { leaving = false; stopIdle(); loader.classList.add('gone'); setReady(); }
  });
  addEventListener('resize', () => { if (!loader.classList.contains('gone') && idleOn) { sizeLoader(); bubbles = makeBubbles(); } });
})();
