/* =====================================================================
   태초기 (PRIMORDIA) — src/world.js
   다중 맵(마을·초원·소동굴 2층·수정 던전·용암 기계 제단) · 던전 계층 · 워프 포탈
   A* 길찾기 · Y정렬 2.5D 캔버스 렌더 · NPC · 충돌 · 야생/보스 로밍
   ===================================================================== */
(function (P) {
  'use strict';
  const D = P.D, M = P.M, U = P.U;
  const { $, clamp, rand, randInt, pick, mulberry, hash2, wait } = U;
  const TILE = 48;

  /* ---------------- 타일 ---------------- */
  const T = {
    GRASS: 0, PATH: 1, MEADOW: 2, SAND: 3, WATER: 4, WOOD: 5, STONE: 6, BASALT: 7, LAVA: 8, WALL: 9, FOREST: 10,
    CAVE: 11, CAVE_WALL: 12, CRYSTAL: 13, CRYSTAL_WALL: 14, CWATER: 15, MECH: 16, MECH_WALL: 17, VOID: 18
  };
  const SOLID_T = new Set([T.WATER, T.LAVA, T.WALL, T.FOREST, T.CAVE_WALL, T.CRYSTAL_WALL, T.CWATER, T.MECH_WALL, T.VOID]);
  const TERRAIN_BASE = ['#7fbd4b', '#cfaa6f', '#8ccf57', '#ead49d', '#2f8cc0', '#a5713b', '#9b968c', '#3b2c28', '#ff9a2a', '#5e5044', '#31502a',
    '#5b4a3c', '#241c19', '#5b6fa2', '#2a3055', '#3a7dc4', '#5a544d', '#2c2a2a', '#0c0a09'];
  const MINI_COLS = ['#69a83e', '#cfa76d', '#8bd052', '#ecd7a0', '#2f8cc0', '#a5713b', '#a8a398', '#5a443f', '#ff8a1e', '#6d5c4e', '#2c4a25',
    '#6a5747', '#2b2220', '#6f86c4', '#343c68', '#3f86d0', '#74706a', '#3a3632', '#0c0a09'];

  /* ---------------- 에셋 ---------------- */
  const ASSETS = {};
  const ASSET_LIST = {
    hero_m: 'assets/hero_m.png', hero_f: 'assets/hero_f.png',
    pet_earth: 'assets/pet_earth.png', pet_water: 'assets/pet_water.png', pet_fire: 'assets/pet_fire.png',
    pet_wind: 'assets/pet_wind.png', pet_rex: 'assets/pet_rex.png', pet_brachio: 'assets/pet_brachio.png',
    bg_village: 'assets/bg_village.png', bg_field: 'assets/bg_field.png', bg_oasis: 'assets/bg_oasis.png',
    bg_canyon: 'assets/bg_canyon.png', bg_battle: 'assets/bg_battle.png'
  };
  function loadAssets() {
    const jobs = Object.entries(ASSET_LIST).map(([k, src]) => new Promise(res => {
      const im = new Image();
      im.onload = () => { ASSETS[k] = im; res(); };
      im.onerror = () => { ASSETS[k] = im; res(); };
      im.src = src;
    }));
    return Promise.all(jobs);
  }
  const tintCache = {};
  function tintedImage(key, filter) {
    if (!filter) return ASSETS[key];
    const ck = key + '|' + filter;
    if (tintCache[ck]) return tintCache[ck];
    const src = ASSETS[key];
    if (!src || !src.naturalWidth) return src;
    try {
      const c = document.createElement('canvas');
      c.width = src.naturalWidth; c.height = src.naturalHeight;
      const x = c.getContext('2d');
      x.filter = filter; x.drawImage(src, 0, 0);
      tintCache[ck] = c; return c;
    } catch (e) { return src; }
  }
  function heroImg(gender) { return gender === 'f' ? ASSETS.hero_f : ASSETS.hero_m; }
  function petImgKey(spId) { return 'pet_' + D.SPECIES[spId].el; }
  function spImg(spId) {
    const sp = D.SPECIES[spId];
    if (!sp) return ASSETS.pet_earth;
    return tintedImage(petImgKey(spId), sp.tint || null);
  }
  function tintedHero(gender, filter) { return tintedImage(gender === 'f' ? 'hero_f' : 'hero_m', filter); }

  /* =====================================================================
     SPRITES (절차적 캔버스 스프라이트 캐시 — v2 드로잉 자산 계승 + 신규)
     ===================================================================== */
  const SPR = {};
  const SPR_RES = 1.5;
  function makeSprite(key, w, h, ax, ay, draw) {
    const cv = document.createElement('canvas');
    cv.width = Math.max(1, Math.ceil(w * SPR_RES)); cv.height = Math.max(1, Math.ceil(h * SPR_RES));
    const c = cv.getContext('2d'); c.scale(SPR_RES, SPR_RES);
    draw(c, w, h);
    SPR[key] = { c: cv, w, h, ax, ay };
  }
  function blit(ctx, key) { const s = SPR[key]; if (!s) return; ctx.drawImage(s.c, -s.ax, -s.ay, s.w, s.h); }
  function rr(c, x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
  function ell(c, x, y, rx, ry) { c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); }

  function drawTreeSprite(c, v) {
    const r = mulberry(100 + v * 17);
    c.fillStyle = 'rgba(0,0,0,.24)'; ell(c, 65, 148, 42, 12); c.fill();
    const tg = c.createLinearGradient(48, 0, 82, 0); tg.addColorStop(0, '#a9733d'); tg.addColorStop(.45, '#7e5026'); tg.addColorStop(1, '#452711');
    c.fillStyle = tg;
    c.beginPath(); c.moveTo(55, 150); c.quadraticCurveTo(60, 118, 56, 92); c.lineTo(76, 92); c.quadraticCurveTo(72, 120, 76, 150); c.closePath(); c.fill();
    c.fillStyle = '#6b421f'; ell(c, 56, 147, 13, 5); c.fill(); ell(c, 75, 147, 13, 5); c.fill();
    const blobs = [[66, 62, 40], [38, 80, 28], [94, 78, 29], [52, 42, 24], [84, 44, 23], [66, 88, 26]];
    blobs.forEach(([bx, by, br]) => {
      const g = c.createRadialGradient(bx - br * .35, by - br * .45, br * .15, bx, by, br);
      g.addColorStop(0, '#b4e67a'); g.addColorStop(.45, '#62b23a'); g.addColorStop(1, '#2e7a26');
      c.fillStyle = g; c.beginPath(); c.arc(bx, by, br, 0, 7); c.fill();
    });
    c.fillStyle = 'rgba(225,255,170,.34)';
    for (let i = 0; i < 24; i++) { const a = r() * 6.28, d = r() * 44; c.beginPath(); c.ellipse(66 + Math.cos(a) * d, 56 + Math.sin(a) * d * .7, 3.2, 2.1, r() * 3, 0, 7); c.fill(); }
  }
  function drawPalmSprite(c, v) {
    c.fillStyle = 'rgba(0,0,0,.24)'; ell(c, 65, 158, 36, 10); c.fill();
    const bx = 60, by = 154, topx = 70 + (v ? 7 : -4), topy = 62;
    c.lineCap = 'round';
    c.strokeStyle = '#7c5226'; c.lineWidth = 14; c.beginPath(); c.moveTo(bx, by); c.quadraticCurveTo(50, 108, topx, topy); c.stroke();
    c.strokeStyle = '#bb8848'; c.lineWidth = 8; c.beginPath(); c.moveTo(bx - 3, by - 2); c.quadraticCurveTo(49, 108, topx - 1, topy + 2); c.stroke();
    c.strokeStyle = 'rgba(60,34,12,.5)'; c.lineWidth = 2;
    for (let t = .08; t < 1; t += .1) { const px = (1 - t) * (1 - t) * bx + 2 * (1 - t) * t * 50 + t * t * topx, py = (1 - t) * (1 - t) * by + 2 * (1 - t) * t * 108 + t * t * topy; c.beginPath(); c.moveTo(px - 8, py); c.lineTo(px + 8, py + 1); c.stroke(); }
    const fr = [[-2.75, .85], [-2.3, 1.0], [-1.85, 1.08], [-1.4, 1.1], [-0.95, 1.06], [-0.5, 1.0], [3.05, .88], [0.1, .8]];
    fr.forEach(([ang, len], k) => {
      const L = 54 * len, ex = topx + Math.cos(ang) * L, ey = topy + Math.sin(ang) * L * .78 + 12;
      const mx = (topx + ex) / 2, my = (topy + ey) / 2 - 15;
      c.fillStyle = k % 2 ? '#4f9e34' : '#3f8a2e';
      c.beginPath(); c.moveTo(topx, topy); c.quadraticCurveTo(mx, my - 13, ex, ey); c.quadraticCurveTo(mx, my + 15, topx, topy + 3); c.closePath(); c.fill();
      c.strokeStyle = 'rgba(195,242,145,.5)'; c.lineWidth = 1.7;
      c.beginPath(); c.moveTo(topx, topy); c.quadraticCurveTo(mx, my, ex, ey); c.stroke();
    });
    c.fillStyle = '#6b4a22'; c.beginPath(); c.arc(topx - 6, topy + 7, 5, 0, 7); c.fill(); c.beginPath(); c.arc(topx + 5, topy + 9, 5, 0, 7); c.fill();
  }
  function drawPineSprite(c, v) {
    const r = mulberry(300 + v * 13);
    c.fillStyle = 'rgba(0,0,0,.22)'; ell(c, 50, 138, 28, 8); c.fill();
    c.fillStyle = '#4a2f18'; c.fillRect(45, 104, 10, 34);
    const lays = [[50, 4, 18, 70], [50, 36, 24, 106], [50, 68, 30, 132]];
    lays.forEach(([cx, ty, hw, by]) => {
      const g = c.createLinearGradient(cx - hw, 0, cx + hw, 0); g.addColorStop(0, '#3d8a3c'); g.addColorStop(.5, '#2a6830'); g.addColorStop(1, '#153a1c');
      c.fillStyle = g; c.beginPath(); c.moveTo(cx, ty); c.lineTo(cx - hw, by); c.lineTo(cx + hw, by); c.closePath(); c.fill();
    });
    c.fillStyle = 'rgba(180,235,150,.22)';
    for (let i = 0; i < 12; i++) { const x = 26 + r() * 48, y = 50 + r() * 80; c.beginPath(); c.arc(x, y, 2.4, 0, 7); c.fill(); }
  }
  function drawRockSprite(c, v, dark) {
    c.fillStyle = 'rgba(0,0,0,.25)'; ell(c, 37, 50, 29, 8); c.fill();
    const pts = v === 0 ? [[8, 48], [14, 26], [28, 12], [48, 14], [62, 28], [66, 48], [50, 54], [20, 54]]
      : v === 1 ? [[6, 46], [18, 20], [36, 10], [56, 20], [68, 46], [48, 52], [22, 52]]
        : [[12, 50], [10, 30], [26, 14], [44, 10], [60, 24], [64, 46], [46, 54], [24, 54]];
    const g = c.createLinearGradient(10, 10, 60, 56);
    if (dark) { g.addColorStop(0, '#6f5650'); g.addColorStop(.5, '#4a3733'); g.addColorStop(1, '#2a1e1c'); }
    else { g.addColorStop(0, '#c3c7cc'); g.addColorStop(.5, '#8d939a'); g.addColorStop(1, '#5a6068'); }
    c.fillStyle = g; c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); c.fill();
    c.strokeStyle = dark ? 'rgba(255,120,50,.25)' : 'rgba(255,255,255,.25)'; c.lineWidth = 1.5; c.stroke();
    if (!dark) { c.fillStyle = 'rgba(120,180,70,.5)'; ell(c, 32, 20, 16, 6); c.fill(); }
  }
  function drawBushSprite(c, v, dead) {
    c.fillStyle = 'rgba(0,0,0,.2)'; ell(c, 37, 46, 26, 7); c.fill();
    const cols = dead ? ['#6a503c', '#4b382a', '#2f221a'] : ['#84c650', '#4d9a35', '#2c7226'];
    [[20, 36, 16], [38, 30, 19], [54, 36, 15], [30, 42, 14], [46, 42, 14]].forEach(([x, y, r], k) => {
      const g = c.createRadialGradient(x - r * .3, y - r * .4, r * .1, x, y, r); g.addColorStop(0, cols[0]); g.addColorStop(.6, cols[1]); g.addColorStop(1, cols[2]);
      c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
    });
    if (!dead) { c.fillStyle = '#ff6f7a'; for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(18 + i * 12 + (v % 2) * 3, 32 + (i % 2) * 8, 2.4, 0, 7); c.fill(); } }
  }
  function drawMushSprite(c, v) {
    c.fillStyle = 'rgba(80,200,255,.2)'; ell(c, 22, 30, 20, 14); c.fill();
    c.fillStyle = '#f3e9cf'; rr(c, 17, 24, 10, 20, 4); c.fill();
    const g = c.createLinearGradient(0, 6, 0, 30); g.addColorStop(0, v ? '#7fd0ff' : '#5ab4f0'); g.addColorStop(1, v ? '#2b6fb8' : '#1f5c9e');
    c.fillStyle = g; c.beginPath(); c.ellipse(22, 22, 20, 15, 0, Math.PI, 0); c.closePath(); c.fill();
    c.fillStyle = 'rgba(210,245,255,.85)'; [[14, 16, 3], [25, 12, 2.6], [31, 19, 2.4], [20, 21, 2]].forEach(([x, y, r]) => { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); });
  }
  function drawReedSprite(c, v) {
    const xs = [[12, 0], [22, 1], [32, 2]];
    xs.forEach(([x, k]) => {
      c.strokeStyle = '#6f9a3e'; c.lineWidth = 2.4; c.lineCap = 'round';
      c.beginPath(); c.moveTo(x, 62); c.quadraticCurveTo(x + (k - 1) * 6, 34, x + (k - 1) * 9, 8 + k * 3); c.stroke();
      c.fillStyle = '#7a4a22'; ell(c, x + (k - 1) * 8, 13 + k * 3, 3.4, 8); c.fill();
    });
  }
  function drawDeadSprite(c, v) {
    c.fillStyle = 'rgba(0,0,0,.22)'; ell(c, 50, 118, 28, 8); c.fill();
    c.strokeStyle = '#3a2820'; c.lineCap = 'round'; c.lineWidth = 12;
    c.beginPath(); c.moveTo(50, 120); c.quadraticCurveTo(54, 80, 46, 40); c.stroke();
    c.lineWidth = 6;
    c.beginPath(); c.moveTo(47, 70); c.quadraticCurveTo(30, 58, 22, 38); c.stroke();
    c.beginPath(); c.moveTo(48, 56); c.quadraticCurveTo(68, 46, 78, 24); c.stroke();
    c.beginPath(); c.moveTo(45, 44); c.quadraticCurveTo(52, 30, 44, 14); c.stroke();
    c.beginPath(); c.moveTo(30, 50); c.quadraticCurveTo(20, 48, 12, 56); c.stroke();
    c.strokeStyle = 'rgba(255,130,50,.35)'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(50, 118); c.quadraticCurveTo(54, 80, 46, 40); c.stroke();
  }
  function drawCrackSprite(c, v) {
    const paths = [
      [[8, 34], [24, 26], [38, 32], [54, 18], [72, 24], [84, 14]],
      [[6, 20], [22, 30], [40, 22], [58, 34], [74, 26], [86, 38]],
      [[10, 40], [28, 34], [44, 42], [62, 28], [80, 34]]
    ];
    const p = paths[v % 3];
    c.save();
    c.shadowColor = '#ff8a1e'; c.shadowBlur = 12;
    c.strokeStyle = '#ffb43a'; c.lineWidth = 3.4; c.lineJoin = 'round'; c.lineCap = 'round';
    c.beginPath(); p.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke();
    c.shadowBlur = 4; c.strokeStyle = '#ffe680'; c.lineWidth = 1.4; c.stroke();
    c.restore();
  }
  const FLOWER_COLS = ['#ff8fb3', '#ffd84d', '#ff7a5c', '#c69cff', '#fff1f1'];
  function drawFlowerSprite(c, v) {
    c.strokeStyle = '#4f9a35'; c.lineWidth = 2; c.beginPath(); c.moveTo(14, 27); c.quadraticCurveTo(12, 18, 14, 12); c.stroke();
    const col = FLOWER_COLS[v % FLOWER_COLS.length];
    c.fillStyle = col;
    for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283; c.beginPath(); c.arc(14 + Math.cos(a) * 4.6, 11 + Math.sin(a) * 4.6, 3.4, 0, 7); c.fill(); }
    c.fillStyle = v % 2 ? '#fff3a8' : '#ffd24d'; c.beginPath(); c.arc(14, 11, 2.8, 0, 7); c.fill();
  }
  function drawFenceSprite(c, v) {
    const hs = [[58, 62], [62, 56], [56, 64], [60, 58]];
    [14, 42].forEach((x, k) => {
      const h = hs[v % 4][k];
      const g = c.createLinearGradient(x - 9, 0, x + 9, 0); g.addColorStop(0, '#c08b4d'); g.addColorStop(.5, '#8f6130'); g.addColorStop(1, '#54341a');
      c.fillStyle = g;
      c.beginPath(); c.moveTo(x - 8, 62); c.lineTo(x - 8, 62 - h + 10); c.lineTo(x, 62 - h); c.lineTo(x + 8, 62 - h + 10); c.lineTo(x + 8, 62); c.closePath(); c.fill();
      c.strokeStyle = 'rgba(50,28,10,.5)'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(x - 2, 62 - h + 8); c.lineTo(x - 2, 60); c.stroke();
      c.fillStyle = 'rgba(255,225,170,.22)'; c.beginPath(); c.moveTo(x - 8, 62 - h + 12); c.lineTo(x, 62 - h + 2); c.lineTo(x - 3, 62 - h + 12); c.closePath(); c.fill();
    });
    c.fillStyle = 'rgba(70,42,16,.6)'; c.fillRect(2, 36, 52, 5); c.fillRect(2, 50, 52, 4);
  }
  function drawSignSprite(c) {
    c.fillStyle = 'rgba(0,0,0,.24)'; ell(c, 37, 84, 20, 6); c.fill();
    c.fillStyle = '#7a4c22'; rr(c, 32, 34, 10, 50, 3); c.fill();
    const g = c.createLinearGradient(0, 12, 0, 46); g.addColorStop(0, '#d9a765'); g.addColorStop(1, '#a2703a');
    c.fillStyle = g; rr(c, 4, 14, 66, 30, 6); c.fill();
    c.strokeStyle = 'rgba(70,42,16,.6)'; c.lineWidth = 2; rr(c, 4, 14, 66, 30, 6); c.stroke();
    c.fillStyle = 'rgba(255,240,200,.35)'; c.fillRect(8, 18, 58, 3);
  }
  function drawWellSprite(c) {
    c.fillStyle = 'rgba(0,0,0,.25)'; ell(c, 55, 106, 44, 12); c.fill();
    const g = c.createLinearGradient(0, 62, 0, 108); g.addColorStop(0, '#b5b0a6'); g.addColorStop(1, '#6c675e');
    c.fillStyle = g; rr(c, 16, 64, 78, 42, 16); c.fill();
    c.strokeStyle = 'rgba(50,45,38,.55)'; c.lineWidth = 2;
    for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(18, 74 + i * 9); c.lineTo(92, 74 + i * 9); c.stroke(); }
    for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(30 + i * 17, 66); c.lineTo(30 + i * 17, 104); c.stroke(); }
    c.fillStyle = '#22160c'; ell(c, 55, 66, 34, 11); c.fill();
    c.fillStyle = '#3f8fc4'; ell(c, 55, 68, 26, 7); c.fill();
    c.fillStyle = '#7a4c22'; c.fillRect(20, 30, 8, 42); c.fillRect(82, 30, 8, 42);
    c.fillStyle = '#8f4d2a'; c.beginPath(); c.moveTo(10, 34); c.lineTo(55, 8); c.lineTo(100, 34); c.closePath(); c.fill();
    c.fillStyle = '#b4622f'; c.beginPath(); c.moveTo(22, 30); c.lineTo(55, 12); c.lineTo(88, 30); c.closePath(); c.fill();
    c.strokeStyle = '#d9c9a0'; c.lineWidth = 2; c.beginPath(); c.moveTo(55, 30); c.lineTo(55, 48); c.stroke();
    c.fillStyle = '#8a5a2b'; rr(c, 48, 46, 14, 12, 3); c.fill();
  }
  function drawTotemSprite(c) {
    c.fillStyle = 'rgba(0,0,0,.25)'; ell(c, 33, 120, 24, 7); c.fill();
    const g = c.createLinearGradient(10, 0, 56, 0); g.addColorStop(0, '#c98d4c'); g.addColorStop(.5, '#96602f'); g.addColorStop(1, '#5b3719');
    c.fillStyle = g; rr(c, 14, 16, 38, 104, 8); c.fill();
    c.fillStyle = '#e2a85c'; c.beginPath(); c.moveTo(14, 44); c.lineTo(2, 26); c.lineTo(8, 46); c.closePath(); c.fill();
    c.beginPath(); c.moveTo(52, 44); c.lineTo(64, 26); c.lineTo(58, 46); c.closePath(); c.fill();
    c.fillStyle = '#3b2210'; rr(c, 20, 26, 26, 12, 5); c.fill();
    c.fillStyle = '#ffd35e'; c.beginPath(); c.arc(27, 32, 3.4, 0, 7); c.fill(); c.beginPath(); c.arc(39, 32, 3.4, 0, 7); c.fill();
    c.fillStyle = '#ff8a5c'; c.beginPath(); c.moveTo(28, 42); c.lineTo(38, 42); c.lineTo(33, 50); c.closePath(); c.fill();
    c.fillStyle = '#2d1909'; rr(c, 22, 58, 22, 9, 4); c.fill();
    c.fillStyle = '#ffd35e'; c.beginPath(); c.arc(27, 62, 2.6, 0, 7); c.fill(); c.beginPath(); c.arc(39, 62, 2.6, 0, 7); c.fill();
    c.strokeStyle = '#f2c078'; c.lineWidth = 3; c.beginPath(); c.moveTo(22, 82); c.lineTo(44, 82); c.moveTo(22, 92); c.lineTo(44, 92); c.stroke();
    ['#ff6b5e', '#ffd24d', '#6cc4f2'].forEach((col, i) => { c.fillStyle = col; c.beginPath(); c.ellipse(24 + i * 9, 8, 4, 9, (i - 1) * .5, 0, 7); c.fill(); });
  }
  function drawHutSprite(c, kind) {
    c.fillStyle = 'rgba(0,0,0,.3)'; ell(c, 140, 226, 108, 22); c.fill();
    const wg = c.createLinearGradient(0, 150, 0, 226); wg.addColorStop(0, '#b47a41'); wg.addColorStop(.55, '#8a5a2d'); wg.addColorStop(1, '#5e3a1a');
    c.fillStyle = wg; rr(c, 56, 148, 168, 78, 12); c.fill();
    c.strokeStyle = 'rgba(60,34,12,.4)'; c.lineWidth = 1.6;
    for (let i = 1; i < 6; i++) { c.beginPath(); c.moveTo(58, 148 + i * 13); c.lineTo(222, 148 + i * 13); c.stroke(); }
    for (let i = 1; i < 7; i++) { c.beginPath(); c.moveTo(56 + i * 24, 152); c.lineTo(56 + i * 24, 224); c.stroke(); }
    c.fillStyle = '#2b170b'; c.beginPath(); c.moveTo(118, 226); c.lineTo(118, 182); c.quadraticCurveTo(140, 158, 162, 182); c.lineTo(162, 226); c.closePath(); c.fill();
    const dg = c.createRadialGradient(140, 218, 2, 140, 214, 30); dg.addColorStop(0, 'rgba(255,170,70,.55)'); dg.addColorStop(1, 'rgba(255,170,70,0)');
    c.fillStyle = dg; c.beginPath(); c.moveTo(118, 226); c.lineTo(118, 182); c.quadraticCurveTo(140, 158, 162, 182); c.lineTo(162, 226); c.closePath(); c.fill();
    c.strokeStyle = '#e0b27a'; c.lineWidth = 5; c.beginPath(); c.moveTo(118, 226); c.lineTo(118, 182); c.quadraticCurveTo(140, 156, 162, 182); c.lineTo(162, 226); c.stroke();
    [84, 196].forEach(wx => {
      c.fillStyle = '#2b170b'; c.beginPath(); c.arc(wx, 180, 13, 0, 7); c.fill();
      c.strokeStyle = '#e0b27a'; c.lineWidth = 4; c.beginPath(); c.arc(wx, 180, 13, 0, 7); c.stroke();
      c.strokeStyle = 'rgba(240,200,140,.7)'; c.lineWidth = 2; c.beginPath(); c.moveTo(wx - 11, 180); c.lineTo(wx + 11, 180); c.moveTo(wx, 169); c.lineTo(wx, 191); c.stroke();
    });
    c.strokeStyle = '#f4ead3'; c.lineWidth = 7; c.lineCap = 'round';
    c.beginPath(); c.moveTo(116, 152); c.quadraticCurveTo(128, 138, 140, 146); c.stroke();
    c.beginPath(); c.moveTo(164, 152); c.quadraticCurveTo(152, 138, 140, 146); c.stroke();
    c.beginPath();
    c.moveTo(140, 16);
    c.quadraticCurveTo(206, 74, 268, 168);
    c.quadraticCurveTo(140, 200, 12, 168);
    c.quadraticCurveTo(76, 76, 140, 16);
    c.closePath();
    const rg = c.createLinearGradient(0, 18, 0, 190); rg.addColorStop(0, '#f5d688'); rg.addColorStop(.45, '#d9ad5c'); rg.addColorStop(1, '#a8732f');
    c.fillStyle = rg; c.fill();
    c.save(); c.clip();
    for (let i = 0; i <= 32; i++) {
      const t = i / 32, ex = 12 + t * 256, ey = 168 + Math.sin(t * Math.PI) * 34;
      c.strokeStyle = i % 2 ? 'rgba(120,75,24,.34)' : 'rgba(255,232,160,.42)'; c.lineWidth = i % 2 ? 2.2 : 1.6;
      c.beginPath(); c.moveTo(140, 22); c.quadraticCurveTo(140 + (ex - 140) * .55, 100, ex, ey); c.stroke();
    }
    for (let b = 0; b < 4; b++) {
      const yy = 62 + b * 30, hw = 20 + b * 24;
      c.strokeStyle = 'rgba(100,62,20,.28)'; c.lineWidth = 3;
      c.beginPath(); c.moveTo(140 - hw, yy + 22); c.quadraticCurveTo(140, yy + 34, 140 + hw, yy + 22); c.stroke();
      c.strokeStyle = 'rgba(255,236,170,.3)'; c.lineWidth = 2;
      c.beginPath(); c.moveTo(140 - hw, yy + 26); c.quadraticCurveTo(140, yy + 38, 140 + hw, yy + 26); c.stroke();
    }
    c.restore();
    c.fillStyle = '#b88338';
    for (let i = 0; i <= 26; i++) {
      const t = i / 26, x = 12 + t * 256, y = 168 + Math.sin(t * Math.PI) * 32;
      c.beginPath(); c.moveTo(x - 6, y - 4); c.lineTo(x + 6, y - 4); c.lineTo(x + (i % 2 ? 2 : -1), y + 12 + (i % 3) * 3); c.closePath(); c.fill();
    }
    c.fillStyle = '#d9ad5c'; rr(c, 130, 8, 20, 22, 7); c.fill();
    c.strokeStyle = '#7a4a1c'; c.lineWidth = 3; c.beginPath(); c.moveTo(126, 20); c.lineTo(154, 20); c.stroke();
    const fc = kind === 'chief' ? ['#ff6b5e', '#ffd24d', '#c58bff'] : kind === 'shop' ? ['#ffb43a', '#8fe06a', '#6cc4f2'] : kind === 'craft' ? ['#ff9a52', '#ffd24d', '#9fd3ff'] : kind === 'keeper' ? ['#6cc4f2', '#8fe06a', '#ffd24d'] : ['#6cc4f2', '#ffd24d', '#ff8fb3'];
    fc.forEach((col, i) => { c.fillStyle = col; c.beginPath(); c.ellipse(134 + i * 6, 2, 3.2, 8, (i - 1) * .55, 0, 7); c.fill(); });
    const gc = ['#ff6b5e', '#ffd24d', '#6cc4f2', '#8fe06a', '#c58bff', '#ff9a52'];
    for (let i = 0; i < 9; i++) {
      const t = .12 + i * .095, x = 12 + t * 256, y = 168 + Math.sin(t * Math.PI) * 32 + 14;
      c.fillStyle = gc[i % gc.length]; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 5, y + 11); c.lineTo(x - 5, y + 10); c.closePath(); c.fill();
    }
    if (kind === 'shop') { c.fillStyle = '#8a5a2b'; rr(c, 222, 196, 28, 26, 6); c.fill(); c.fillStyle = '#c98d4c'; rr(c, 226, 200, 20, 8, 3); c.fill(); }
    if (kind === 'craft') { c.fillStyle = '#5a5f66'; rr(c, 222, 200, 30, 18, 5); c.fill(); c.fillStyle = '#9fd3ff'; rr(c, 250, 204, 10, 10, 3); c.fill(); }
    if (kind === 'chief') { c.fillStyle = '#ffe9b0'; [70, 210].forEach(x => { c.beginPath(); c.arc(x, 226, 5, 0, 7); c.fill(); }); }
  }
  function drawFireBaseSprite(c) {
    c.fillStyle = 'rgba(0,0,0,.3)'; ell(c, 60, 52, 48, 12); c.fill();
    for (let i = 0; i < 9; i++) {
      const a = i / 9 * 6.283, x = 60 + Math.cos(a) * 38, y = 48 + Math.sin(a) * 13;
      const g = c.createLinearGradient(x - 8, y - 8, x + 8, y + 8); g.addColorStop(0, '#b9b4aa'); g.addColorStop(1, '#5f5a52');
      c.fillStyle = g; c.beginPath(); c.ellipse(x, y, 10, 7.5, 0, 0, 7); c.fill();
    }
    c.strokeStyle = '#5b3a1c'; c.lineWidth = 7; c.lineCap = 'round';
    c.beginPath(); c.moveTo(36, 46); c.lineTo(84, 34); c.stroke();
    c.beginPath(); c.moveTo(38, 36); c.lineTo(86, 48); c.stroke();
    c.strokeStyle = '#8a5a2b'; c.lineWidth = 3;
    c.beginPath(); c.moveTo(40, 45); c.lineTo(82, 35); c.stroke();
    const eg = c.createRadialGradient(60, 46, 2, 60, 44, 26); eg.addColorStop(0, 'rgba(255,220,120,.9)'); eg.addColorStop(1, 'rgba(255,90,20,0)');
    c.fillStyle = eg; ell(c, 60, 44, 26, 12); c.fill();
  }
  /* ------- 신규 스프라이트 ------- */
  function drawSteleSprite(c) {
    c.fillStyle = 'rgba(0,0,0,.3)'; ell(c, 60, 148, 44, 12); c.fill();
    const g = c.createLinearGradient(30, 0, 90, 0); g.addColorStop(0, '#9aa3b5'); g.addColorStop(.5, '#6c7486'); g.addColorStop(1, '#3d4250');
    c.fillStyle = g; rr(c, 34, 30, 52, 116, 14); c.fill();
    c.fillStyle = '#4b5162'; rr(c, 22, 132, 76, 20, 8); c.fill();
    c.fillStyle = 'rgba(255,255,255,.18)'; rr(c, 40, 36, 10, 86, 5); c.fill();
    // 룬 발광
    c.save(); c.shadowColor = '#7fe6ff'; c.shadowBlur = 14;
    c.strokeStyle = '#9fe8ff'; c.lineWidth = 3.6; c.lineCap = 'round';
    c.beginPath(); c.arc(60, 68, 14, 0, 7); c.stroke();
    c.beginPath(); c.moveTo(60, 82); c.lineTo(60, 112); c.moveTo(46, 96); c.lineTo(74, 96); c.moveTo(48, 112); c.lineTo(72, 112); c.stroke();
    c.restore();
    c.fillStyle = 'rgba(140,230,255,.6)'; c.beginPath(); c.arc(60, 68, 5, 0, 7); c.fill();
  }
  function drawAltarSprite(c) {
    c.fillStyle = 'rgba(0,0,0,.3)'; ell(c, 80, 150, 62, 15); c.fill();
    // 원형 제단
    const g = c.createLinearGradient(0, 108, 0, 150); g.addColorStop(0, '#a8a3b8'); g.addColorStop(1, '#565166');
    c.fillStyle = g; ell(c, 80, 132, 62, 20); c.fill();
    c.fillStyle = '#6f6a82'; ell(c, 80, 124, 62, 20); c.fill();
    c.fillStyle = '#3e3a52'; ell(c, 80, 124, 46, 14); c.fill();
    c.save(); c.shadowColor = '#c58bff'; c.shadowBlur = 18;
    c.strokeStyle = 'rgba(220,180,255,.85)'; c.lineWidth = 3;
    c.beginPath(); c.ellipse(80, 124, 36, 10, 0, 0, 7); c.stroke();
    c.fillStyle = '#d9b8ff'; c.beginPath(); c.moveTo(80, 16); c.lineTo(100, 72); c.lineTo(80, 104); c.lineTo(60, 72); c.closePath(); c.fill();
    c.fillStyle = 'rgba(255,255,255,.75)'; c.beginPath(); c.moveTo(80, 26); c.lineTo(90, 68); c.lineTo(80, 88); c.closePath(); c.fill();
    c.restore();
    c.fillStyle = 'rgba(200,150,255,.35)'; c.beginPath(); c.arc(80, 66, 46, 0, 7); c.fill();
  }
  function drawCrystalSprite(c, v) {
    const cols = v === 0 ? ['#d6f3ff', '#6fd0ff', '#2f6fd6'] : v === 1 ? ['#f0d9ff', '#b07cff', '#6a2fd6'] : ['#d9fff0', '#5fe8c6', '#1f9a8a'];
    c.fillStyle = 'rgba(0,0,0,.25)'; ell(c, 44, 126, 34, 10); c.fill();
    [[44, 122, 18, 96, 0], [22, 122, 13, 62, -0.35], [66, 122, 13, 70, 0.35]].forEach(([x, by, hw, h, tilt], i) => {
      c.save(); c.translate(x, by); c.rotate(tilt);
      const g = c.createLinearGradient(-hw, 0, hw, 0); g.addColorStop(0, cols[0]); g.addColorStop(.5, cols[1]); g.addColorStop(1, cols[2]);
      c.fillStyle = g;
      c.beginPath(); c.moveTo(-hw, 0); c.lineTo(-hw * .72, -h * .7); c.lineTo(0, -h); c.lineTo(hw * .72, -h * .7); c.lineTo(hw, 0); c.closePath(); c.fill();
      c.fillStyle = 'rgba(255,255,255,.4)'; c.beginPath(); c.moveTo(-hw * .2, -h * .1); c.lineTo(-hw * .1, -h * .92); c.lineTo(hw * .12, -h * .8); c.lineTo(hw * .06, -h * .1); c.closePath(); c.fill();
      c.restore();
    });
    c.save(); c.shadowColor = cols[1]; c.shadowBlur = 16; c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.arc(44, 60, 26, 0, 7); c.fill(); c.restore();
  }
  function drawStalagSprite(c, v) {
    c.fillStyle = 'rgba(0,0,0,.28)'; ell(c, 30, 74, 24, 7); c.fill();
    const g = c.createLinearGradient(10, 0, 50, 0); g.addColorStop(0, '#8d7e72'); g.addColorStop(.5, '#5f5248'); g.addColorStop(1, '#332b25');
    c.fillStyle = g;
    c.beginPath(); c.moveTo(8, 72); c.lineTo(18 + v * 3, 22); c.lineTo(30, 4); c.lineTo(42 - v * 3, 26); c.lineTo(52, 72); c.closePath(); c.fill();
    c.fillStyle = 'rgba(255,255,255,.14)'; c.beginPath(); c.moveTo(22, 66); c.lineTo(28, 12); c.lineTo(32, 14); c.lineTo(28, 66); c.closePath(); c.fill();
  }
  function drawMechSprite(c, v) {
    c.fillStyle = 'rgba(0,0,0,.3)'; ell(c, 44, 128, 34, 10); c.fill();
    const g = c.createLinearGradient(14, 0, 74, 0); g.addColorStop(0, '#878d94'); g.addColorStop(.5, '#575d64'); g.addColorStop(1, '#2c3036');
    c.fillStyle = g; rr(c, 20, 34, 48, 94, 10); c.fill();
    c.fillStyle = '#3b4047'; rr(c, 12, 112, 64, 16, 6); c.fill();
    c.fillStyle = '#23262b'; c.fillRect(26, 52, 36, 6); c.fillRect(26, 92, 36, 6);
    c.save(); c.shadowColor = '#ff9a52'; c.shadowBlur = 14;
    c.fillStyle = v ? '#9fe8ff' : '#ffb347'; rr(c, 32, 64, 24, 22, 6); c.fill();
    c.restore();
    c.fillStyle = 'rgba(255,255,255,.5)'; rr(c, 36, 68, 7, 6, 2); c.fill();
    c.fillStyle = '#ffb43a'; c.beginPath(); c.arc(44, 24, 5, 0, 7); c.fill();
    c.strokeStyle = '#8a919a'; c.lineWidth = 3; c.beginPath(); c.moveTo(44, 24); c.lineTo(44, 34); c.stroke();
  }
  function drawCoralSprite(c, v) {
    c.fillStyle = 'rgba(0,0,0,.25)'; ell(c, 48, 116, 34, 9); c.fill();
    const cols = v ? ['#ffc8e0', '#f07fae', '#9a3d6a'] : ['#c8f0ff', '#6fc8f0', '#2a6a9a'];
    c.lineCap = 'round'; c.lineJoin = 'round';
    function branch(x, y, ang, len, w, depth) {
      if (depth <= 0) return;
      const ex = x + Math.cos(ang) * len, ey = y + Math.sin(ang) * len;
      const g = c.createLinearGradient(x, y, ex, ey); g.addColorStop(0, cols[2]); g.addColorStop(.5, cols[1]); g.addColorStop(1, cols[0]);
      c.strokeStyle = g; c.lineWidth = w;
      c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo((x + ex) / 2 + 5, (y + ey) / 2, ex, ey); c.stroke();
      c.fillStyle = cols[0]; c.beginPath(); c.arc(ex, ey, w * .55, 0, 7); c.fill();
      branch(ex, ey, ang - 0.5, len * .72, w * .68, depth - 1);
      branch(ex, ey, ang + 0.45, len * .72, w * .68, depth - 1);
    }
    branch(48, 114, -Math.PI / 2 + .05, 34, 11, 4);
  }
  function drawPortalRing(c) {
    c.save();
    c.strokeStyle = 'rgba(150,230,255,.85)'; c.lineWidth = 4; c.shadowColor = '#7fd0ff'; c.shadowBlur = 14;
    c.beginPath(); c.ellipse(0, 0, 44, 20, 0, 0, 7); c.stroke();
    c.strokeStyle = 'rgba(200,170,255,.75)'; c.lineWidth = 2.4;
    c.beginPath(); c.ellipse(0, 0, 31, 13, 0, 0, 7); c.stroke();
    for (let i = 0; i < 6; i++) {
      const a = i / 6 * 6.283; c.fillStyle = 'rgba(180,240,255,.95)';
      c.beginPath(); c.arc(Math.cos(a) * 44, Math.sin(a) * 20, 3.4, 0, 7); c.fill();
    }
    c.restore();
  }

  function initSprites() {
    for (let v = 0; v < 3; v++) {
      makeSprite('tree' + v, 130, 160, 65, 150, c => drawTreeSprite(c, v));
      makeSprite('pine' + v, 100, 150, 50, 140, c => drawPineSprite(c, v));
      makeSprite('rock' + v, 74, 62, 37, 52, c => drawRockSprite(c, v, false));
      makeSprite('rockd' + v, 74, 62, 37, 52, c => drawRockSprite(c, v, true));
      makeSprite('bush' + v, 74, 56, 37, 48, c => drawBushSprite(c, v, false));
      makeSprite('bushd' + v, 74, 56, 37, 48, c => drawBushSprite(c, v, true));
      makeSprite('reed' + v, 44, 70, 22, 62, c => drawReedSprite(c, v));
      makeSprite('crack' + v, 90, 60, 45, 30, c => drawCrackSprite(c, v));
      makeSprite('fence' + v, 56, 70, 28, 62, c => drawFenceSprite(c, v));
      makeSprite('crystal' + v, 88, 132, 44, 126, c => drawCrystalSprite(c, v));
    }
    for (let v = 0; v < 2; v++) {
      makeSprite('palm' + v, 130, 170, 65, 158, c => drawPalmSprite(c, v));
      makeSprite('mush' + v, 44, 50, 22, 44, c => drawMushSprite(c, v));
      makeSprite('dead' + v, 100, 130, 50, 120, c => drawDeadSprite(c, v));
      makeSprite('stalag' + v, 60, 82, 30, 74, c => drawStalagSprite(c, v));
      makeSprite('mech' + v, 88, 134, 44, 128, c => drawMechSprite(c, v));
      makeSprite('coral' + v, 96, 124, 48, 116, c => drawCoralSprite(c, v));
    }
    for (let v = 0; v < 5; v++) makeSprite('flower' + v, 28, 30, 14, 26, c => drawFlowerSprite(c, v));
    makeSprite('sign', 74, 92, 37, 84, drawSignSprite);
    makeSprite('well', 110, 120, 55, 108, drawWellSprite);
    makeSprite('totem', 66, 130, 33, 120, drawTotemSprite);
    makeSprite('hut_shop', 280, 240, 140, 226, c => drawHutSprite(c, 'shop'));
    makeSprite('hut_craft', 280, 240, 140, 226, c => drawHutSprite(c, 'craft'));
    makeSprite('hut_chief', 280, 240, 140, 226, c => drawHutSprite(c, 'chief'));
    makeSprite('hut_keeper', 280, 240, 140, 226, c => drawHutSprite(c, 'keeper'));
    makeSprite('hut_home', 280, 240, 140, 226, c => drawHutSprite(c, 'home'));
    makeSprite('firebase', 120, 70, 60, 52, drawFireBaseSprite);
    makeSprite('stele', 120, 160, 60, 148, drawSteleSprite);
    makeSprite('altar', 160, 160, 80, 150, drawAltarSprite);
    makeSprite('portal', 110, 60, 55, 30, drawPortalRing);
  }

  /* =====================================================================
     맵 상태 & 생성
     ===================================================================== */
  const MAP_CACHE = {};
  let cur = null;
  const idx = (s, x, y) => y * s.MW + x;
  function tileAt(s, x, y) { if (x < 0 || y < 0 || x >= s.MW || y >= s.MH) return T.VOID; return s.terrain[idx(s, x, y)]; }
  function fillT(s, t) { s.terrain.fill(t); }
  function rectT(s, x0, y0, x1, y1, t) { for (let y = Math.max(0, y0); y <= Math.min(s.MH - 1, y1); y++) for (let x = Math.max(0, x0); x <= Math.min(s.MW - 1, x1); x++) s.terrain[idx(s, x, y)] = t; }
  function ellipseT(s, cx, cy, rx, ry, t) {
    for (let y = Math.max(0, Math.floor(cy - ry)); y <= Math.min(s.MH - 1, Math.ceil(cy + ry)); y++)
      for (let x = Math.max(0, Math.floor(cx - rx)); x <= Math.min(s.MW - 1, Math.ceil(cx + rx)); x++) {
        const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry;
        if (dx * dx + dy * dy <= 1) s.terrain[idx(s, x, y)] = t;
      }
  }
  function recomputeSolid(s) {
    for (let i = 0; i < s.MW * s.MH; i++) s.solid[i] = SOLID_T.has(s.terrain[i]) ? 1 : 0;
  }
  function solidRect(s, tx, ty, w, h) { for (let y = ty; y < ty + h; y++) for (let x = tx; x < tx + w; x++) if (x >= 0 && y >= 0 && x < s.MW && y < s.MH) s.solid[idx(s, x, y)] = 1; }
  function addFence(s, tx, ty) { s.objs.push({ t: 'fence', x: (tx + 0.5) * TILE, y: (ty + 0.9) * TILE, v: Math.floor(hash2(tx, ty, 7) * 4) }); s.solid[idx(s, tx, ty)] = 1; }
  function addHut(s, kind, tx, ty, w, h) { s.objs.push({ t: 'hut', kind, x: (tx + w / 2) * TILE, y: (ty + h) * TILE, tw: w }); solidRect(s, tx, ty, w, h); }
  function addSign(s, tx, ty, label) { const o = { t: 'sign', x: (tx + 0.5) * TILE, y: (ty + 0.9) * TILE, label }; s.objs.push(o); s.solid[idx(s, tx, ty)] = 1; s.ixes.push({ kind: 'sign', x: o.x, y: o.y - 26, r: 34, label }); }
  function nearTerrain(s, tx, ty, d, list) {
    for (let y = ty - d; y <= ty + d; y++) for (let x = tx - d; x <= tx + d; x++) {
      if (x < 0 || y < 0 || x >= s.MW || y >= s.MH) continue;
      if (list.includes(s.terrain[idx(s, x, y)])) return true;
    }
    return false;
  }
  function nearPortal(s, tx, ty, d) {
    for (const p of (D.PORTALS[s.id] || [])) {
      if (Math.abs(p.x - (tx + 0.5)) <= d && Math.abs(p.y - (ty + 0.5)) <= d) return true;
    }
    const sp = s.def.spawn; if (Math.abs(sp[0] - (tx + 0.5)) <= d && Math.abs(sp[1] - (ty + 0.5)) <= d) return true;
    return false;
  }
  function scatter(s, n, terrains, maker, box, opts = {}) {
    const rnd = mulberry(opts.seed || 1); let placed = 0, tries = 0;
    while (placed < n && tries < n * 60) {
      tries++;
      const tx = box.x0 + Math.floor(rnd() * (box.x1 - box.x0 + 1)), ty = box.y0 + Math.floor(rnd() * (box.y1 - box.y0 + 1));
      if (tx < 1 || ty < 1 || tx >= s.MW - 1 || ty >= s.MH - 1) continue;
      const i = idx(s, tx, ty);
      if (!terrains.includes(s.terrain[i])) continue;
      if (s.solid[i] || (s.decor[i] & 1)) continue;
      if (opts.pathGap && nearTerrain(s, tx, ty, opts.pathGap, [T.PATH, T.STONE])) continue;
      if (opts.portalGap !== 0 && nearPortal(s, tx, ty, opts.portalGap || 3)) continue;
      if (opts.spacing) {
        let bad = false;
        for (let y = ty - opts.spacing; y <= ty + opts.spacing && !bad; y++) for (let x = tx - opts.spacing; x <= tx + opts.spacing; x++) {
          if (x < 0 || y < 0 || x >= s.MW || y >= s.MH) continue;
          if (s.decor[idx(s, x, y)] & 2) { bad = true; break; }
        }
        if (bad) continue;
      }
      const o = maker(tx, ty, rnd); if (!o) continue;
      s.decor[i] |= 1; if (opts.solid !== false) { s.decor[i] |= 2; s.solid[i] = 1; }
      s.objs.push(o);
      placed++;
    }
  }

  /* ---------------- 마을 NPC 정의 ---------------- */
  const VILLAGE_NPCS = [
    { id: 'healer', name: '치유사 할매', prop: 'staff', gender: 'f', tint: 'hue-rotate(28deg) saturate(.62) brightness(1.12)', color: '#8fe06a', tx: 22.4, ty: 19.6 },
    { id: 'merchant', name: '만물 상인', prop: 'pack', gender: 'm', tint: 'hue-rotate(-16deg) saturate(1.12) brightness(1.04)', color: '#ffb43a', tx: 12.0, ty: 12.4 },
    { id: 'crafter', name: '합성 장인', prop: 'hammer', gender: 'm', tint: 'hue-rotate(200deg) saturate(.55) brightness(1.04)', color: '#ff9a52', tx: 33.0, ty: 12.4 },
    { id: 'chief', name: '족장', prop: 'feather', gender: 'm', tint: 'hue-rotate(205deg) saturate(.58) brightness(.98)', color: '#c58bff', tx: 12.0, ty: 28.4 },
    { id: 'keeper', name: '우리지기', prop: 'hat', gender: 'm', tint: 'hue-rotate(140deg) saturate(.55) brightness(1.06)', color: '#6cc4f2', tx: 33.0, ty: 28.4 },
    { id: 'spiritking', name: '정령왕', prop: 'orb', gender: 'f', tint: 'hue-rotate(260deg) saturate(.8) brightness(1.1)', color: '#ffd35e', tx: 24.5, ty: 10.0 },
    { id: 'botkeeper', name: '사냥봇 관리인', prop: 'antenna', gender: 'm', tint: 'hue-rotate(170deg) saturate(1.15) brightness(1.06)', color: '#7fe6c6', tx: 36.4, ty: 12.4 }
  ];
  const VILLAGE_BOTS = [
    { botId: 'bot_complete', tx: 35.6, ty: 14.6 }, { botId: 'bot_speed', tx: 37.0, ty: 14.6 },
    { botId: 'bot_heal', tx: 35.6, ty: 16.2 }, { botId: 'bot_tank', tx: 37.0, ty: 16.2 }
  ];

  /* ---------------- 마을 ---------------- */
  function buildVillage(s) {
    const MW = s.MW, MH = s.MH;
    for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
      const edge = (x === 0 || x === MW - 1 || y === 0 || y === MH - 1);
      s.terrain[idx(s, x, y)] = edge ? T.FOREST : T.GRASS;
    }
    ellipseT(s, 24.5, 20.5, 4.6, 4.6, T.PATH);
    rectT(s, 23, 1, 25, 34, T.PATH);
    rectT(s, 8, 19, 40, 21, T.PATH);
    recomputeSolid(s);
    // 목책 울타리 x 8..40, y 4..31 (남문 x23..25 at y31)
    for (let x = 8; x <= 40; x++) for (let y = 4; y <= 31; y++) {
      const edge = (x === 8 || x === 40 || y === 4 || y === 31);
      if (!edge) continue;
      if (y === 31 && x >= 23 && x <= 25) continue;
      addFence(s, x, y);
    }
    addHut(s, 'shop', 10, 8, 4, 3);
    addHut(s, 'craft', 31, 8, 4, 3);
    addHut(s, 'chief', 10, 24, 4, 3);
    addHut(s, 'keeper', 31, 24, 4, 3);
    addHut(s, 'home', 37, 23, 3, 2);
    // 제단 · 모닥불 · 우물 · 토템 · 워프 석비
    s.objs.push({ t: 'altar', x: 24.5 * TILE, y: 8.9 * TILE }); solidRect(s, 24, 8, 1, 1);
    s.ixes.push({ kind: 'altar', x: 24.5 * TILE, y: 8.6 * TILE, r: 46, label: '환생 제단' });
    s.objs.push({ t: 'bonfire', x: 20.5 * TILE, y: 17.5 * TILE }); solidRect(s, 20, 17, 1, 1);
    s.ixes.push({ kind: 'bonfire', x: 20.5 * TILE, y: 17.2 * TILE, r: 40, label: '모닥불' });
    s.objs.push({ t: 'well', x: 28.5 * TILE, y: 17.5 * TILE }); solidRect(s, 28, 17, 1, 1);
    s.objs.push({ t: 'totem', x: 28.5 * TILE, y: 23.2 * TILE }); solidRect(s, 28, 23, 1, 1);
    s.objs.push({ t: 'stele', x: 31.5 * TILE, y: 20.5 * TILE }); solidRect(s, 31, 20, 1, 1);
    s.ixes.push({ kind: 'stele', x: 31.5 * TILE, y: 20.2 * TILE, r: 44, label: '워프 석비' });
    addSign(s, 26, 30, '↓ 앞마당 초원 Lv.1~20');
    // NPC
    VILLAGE_NPCS.forEach(n => {
      const npc = { id: n.id, name: n.name, x: n.tx * TILE, y: n.ty * TILE, gender: n.gender, tint: n.tint, prop: n.prop, color: n.color, r: 32 };
      s.npcs.push(npc);
      const tx = Math.floor(npc.x / TILE), ty = Math.floor(npc.y / TILE);
      if (tx >= 0 && ty >= 0 && tx < MW && ty < MH) s.solid[idx(s, tx, ty)] = 1;
      s.ixes.push({ kind: 'npc', id: n.id, x: npc.x, y: npc.y, r: 34, label: n.name, color: n.color, ref: npc });
    });
    // 사냥봇 대기 광장
    VILLAGE_BOTS.forEach(b => {
      const bd = D.BOT_MAP[b.botId];
      const bx = b.tx * TILE, by = b.ty * TILE;
      s.bots.push({ botId: b.botId, def: bd, x: bx, y: by });
      const tx = Math.floor(bx / TILE), ty = Math.floor(by / TILE);
      if (tx >= 0 && ty >= 0 && tx < MW && ty < MH) s.solid[idx(s, tx, ty)] = 1;
      s.ixes.push({ kind: 'bot', botId: b.botId, x: bx, y: by, r: 34, label: bd.name });
    });
    // 장식
    const rnd = mulberry(907);
    for (let x = 9; x <= 39; x++) for (let y = 5; y <= 30; y++) {
      const i = idx(s, x, y);
      if (s.terrain[i] !== T.GRASS || s.solid[i] || (s.decor[i] & 1)) continue;
      if (rnd() < 0.09) { s.decor[i] |= 1; s.objs.push({ t: 'flower', x: (x + 0.2 + rnd() * 0.6) * TILE, y: (y + 0.5 + rnd() * 0.4) * TILE, v: Math.floor(rnd() * 5) }); }
    }
    [[27, 26], [29, 27], [27, 28], [29, 29], [10, 19], [14, 18], [36, 18], [38, 21], [9, 23], [38, 28], [36, 6], [10, 5], [30, 22], [36, 21]].forEach(([tx, ty], k) => {
      const i = idx(s, tx, ty);
      if (s.terrain[i] !== T.GRASS || s.solid[i] || (s.decor[i] & 1)) return;
      s.decor[i] |= 1;
      if (k % 3 === 0) s.objs.push({ t: 'bush', x: (tx + 0.5) * TILE, y: (ty + 0.86) * TILE, v: k % 3 });
      else { s.objs.push({ t: 'palm', x: (tx + 0.5) * TILE, y: (ty + 0.86) * TILE, v: k % 2, small: true }); s.solid[i] = 1; }
    });
    // 마을 밖 숲/나무
    scatter(s, 70, [T.GRASS], (tx, ty, r) => ({ t: r() < 0.5 ? 'tree' : 'pine', x: (tx + 0.5) * TILE, y: (ty + 0.86) * TILE, v: Math.floor(r() * 3) }), { x0: 1, y0: 1, x1: 46, y1: 34 }, { seed: 5, spacing: 1, portalGap: 2 });
    scatter(s, 16, [T.GRASS], (tx, ty, r) => ({ t: 'rock', x: (tx + 0.5) * TILE, y: (ty + 0.82) * TILE, v: Math.floor(r() * 3) }), { x0: 1, y0: 1, x1: 46, y1: 34 }, { seed: 6, spacing: 1, portalGap: 2 });
  }

  /* ---------------- 앞마당 초원 ---------------- */
  function buildMeadow(s) {
    const MW = s.MW, MH = s.MH;
    for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
      const edge = (x === 0 || x === MW - 1 || y === 0 || y === MH - 1);
      s.terrain[idx(s, x, y)] = edge ? T.FOREST : T.MEADOW;
    }
    ellipseT(s, 14.5, 27, 4.4, 2.7, T.WATER);
    ellipseT(s, 43.5, 31.5, 3.8, 2.3, T.WATER);
    rectT(s, 27, 1, 29, 36, T.PATH);
    rectT(s, 4, 19, 54, 21, T.PATH);
    recomputeSolid(s);
    // 물가 모래
    for (let x = 1; x < MW - 1; x++) for (let y = 1; y < MH - 1; y++) {
      const i = idx(s, x, y);
      if (s.terrain[i] !== T.WATER) continue;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) {
        const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= MW || ny >= MH) continue;
        const j = idx(s, nx, ny);
        if (s.terrain[j] === T.MEADOW) s.terrain[j] = T.SAND;
      }
    }
    recomputeSolid(s);
    scatter(s, 40, [T.MEADOW], (tx, ty, r) => ({ t: r() < 0.5 ? 'palm' : 'tree', x: (tx + 0.5) * TILE, y: (ty + 0.86) * TILE, v: Math.floor(r() * 3) }), { x0: 1, y0: 1, x1: 54, y1: 38 }, { seed: 11, spacing: 1, pathGap: 1, portalGap: 3 });
    scatter(s, 18, [T.MEADOW, T.SAND], (tx, ty, r) => ({ t: 'rock', x: (tx + 0.5) * TILE, y: (ty + 0.82) * TILE, v: Math.floor(r() * 3) }), { x0: 1, y0: 1, x1: 54, y1: 38 }, { seed: 12, spacing: 1, pathGap: 1, portalGap: 3 });
    scatter(s, 30, [T.MEADOW], (tx, ty, r) => ({ t: 'bush', x: (tx + 0.5) * TILE, y: (ty + 0.86) * TILE, v: Math.floor(r() * 3) }), { x0: 1, y0: 1, x1: 54, y1: 38 }, { seed: 13, pathGap: 0, solid: false, portalGap: 2 });
    scatter(s, 110, [T.MEADOW], (tx, ty, r) => ({ t: 'flower', x: (tx + 0.2 + r() * 0.6) * TILE, y: (ty + 0.5 + r() * 0.4) * TILE, v: Math.floor(r() * 5) }), { x0: 1, y0: 1, x1: 54, y1: 38 }, { seed: 14, pathGap: 0, solid: false, portalGap: 0 });
    // 갈대
    const rnd = mulberry(77);
    for (let x = 1; x < MW - 1; x++) for (let y = 1; y < MH - 1; y++) {
      const i = idx(s, x, y);
      if (s.terrain[i] !== T.SAND || (s.decor[i] & 1)) continue;
      if (rnd() < 0.40) { s.decor[i] |= 1; s.objs.push({ t: 'reed', x: (x + 0.5) * TILE, y: (y + 0.86) * TILE, v: Math.floor(rnd() * 3) }); }
    }
  }

  /* ---------------- 동굴 ---------------- */
  const CAVE1_WALLS = [[4, 5, 9, 9], [4, 24, 9, 29], [12, 11, 16, 15], [12, 21, 16, 25], [30, 7, 35, 11], [30, 22, 35, 27], [38, 5, 44, 10], [38, 26, 44, 31], [18, 15, 21, 17], [27, 13, 29, 17], [19, 22, 21, 24]];
  const CAVE2_WALLS = [[3, 4, 8, 8], [3, 16, 7, 21], [3, 27, 9, 32], [12, 8, 17, 12], [12, 19, 17, 23], [29, 5, 33, 9], [27, 26, 32, 31], [36, 14, 42, 18], [36, 24, 43, 30], [36, 5, 41, 10], [18, 24, 21, 28], [13, 29, 17, 32]];
  function buildCave(s, walls, seed) {
    const MW = s.MW, MH = s.MH;
    fillT(s, T.CAVE);
    for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) if (x < 2 || x >= MW - 2 || y < 2 || y >= MH - 2) s.terrain[idx(s, x, y)] = T.CAVE_WALL;
    walls.forEach(([x0, y0, x1, y1]) => rectT(s, x0, y0, x1, y1, T.CAVE_WALL));
    // 중앙 통로(보장) x 22..26
    rectT(s, 22, 2, 26, MH - 3, T.CAVE);
    recomputeSolid(s);
    scatter(s, 26, [T.CAVE], (tx, ty, r) => ({ t: 'stalag', x: (tx + 0.5) * TILE, y: (ty + 0.86) * TILE, v: Math.floor(r() * 2) }), { x0: 2, y0: 2, x1: MW - 3, y1: MH - 3 }, { seed, spacing: 1, pathGap: 1, portalGap: 3 });
    scatter(s, 16, [T.CAVE], (tx, ty, r) => ({ t: 'rock', x: (tx + 0.5) * TILE, y: (ty + 0.84) * TILE, v: Math.floor(r() * 3), dark: true }), { x0: 2, y0: 2, x1: MW - 3, y1: MH - 3 }, { seed: seed + 1, spacing: 1, pathGap: 1, portalGap: 3 });
    scatter(s, 22, [T.CAVE], (tx, ty, r) => ({ t: 'mush', x: (tx + 0.5) * TILE, y: (ty + 0.88) * TILE, v: Math.floor(r() * 2) }), { x0: 2, y0: 2, x1: MW - 3, y1: MH - 3 }, { seed: seed + 2, pathGap: 0, solid: false, portalGap: 1 });
    scatter(s, 14, [T.CAVE], (tx, ty, r) => ({ t: 'crack', x: (tx + 0.5) * TILE, y: (ty + 0.5) * TILE, v: Math.floor(r() * 3) }), { x0: 2, y0: 2, x1: MW - 3, y1: MH - 3 }, { seed: seed + 3, pathGap: 0, solid: false, portalGap: 0 });
  }

  /* ---------------- 수정 산호 던전 ---------------- */
  function buildCrystal(s) {
    const MW = s.MW, MH = s.MH;
    fillT(s, T.CRYSTAL);
    for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) if (x < 2 || x >= MW - 2 || y < 2 || y >= MH - 2) s.terrain[idx(s, x, y)] = T.CRYSTAL_WALL;
    ellipseT(s, 13, 22, 4.5, 3.0, T.CWATER);
    ellipseT(s, 43, 14, 4.0, 2.6, T.CWATER);
    ellipseT(s, 41, 34, 3.6, 2.4, T.CWATER);
    [[5, 5, 8, 9], [17, 8, 20, 12], [34, 7, 38, 11], [46, 5, 50, 9], [5, 32, 9, 37], [18, 33, 22, 37], [45, 30, 50, 36], [44, 20, 48, 24], [9, 14, 12, 17]].forEach(([x0, y0, x1, y1]) => rectT(s, x0, y0, x1, y1, T.CRYSTAL_WALL));
    rectT(s, 27, 2, 29, MH - 3, T.STONE);
    recomputeSolid(s);
    scatter(s, 30, [T.CRYSTAL], (tx, ty, r) => ({ t: 'crystal', x: (tx + 0.5) * TILE, y: (ty + 0.88) * TILE, v: Math.floor(r() * 3) }), { x0: 2, y0: 2, x1: MW - 3, y1: MH - 3 }, { seed: 31, spacing: 1, pathGap: 1, portalGap: 3 });
    scatter(s, 20, [T.CRYSTAL], (tx, ty, r) => ({ t: 'coral', x: (tx + 0.5) * TILE, y: (ty + 0.88) * TILE, v: Math.floor(r() * 2) }), { x0: 2, y0: 2, x1: MW - 3, y1: MH - 3 }, { seed: 32, spacing: 1, pathGap: 1, portalGap: 3 });
    scatter(s, 26, [T.CRYSTAL], (tx, ty, r) => ({ t: 'flower', x: (tx + 0.2 + r() * 0.6) * TILE, y: (ty + 0.5 + r() * 0.4) * TILE, v: Math.floor(r() * 5) }), { x0: 2, y0: 2, x1: MW - 3, y1: MH - 3 }, { seed: 33, pathGap: 0, solid: false, portalGap: 0 });
    scatter(s, 12, [T.CRYSTAL], (tx, ty, r) => ({ t: 'rock', x: (tx + 0.5) * TILE, y: (ty + 0.84) * TILE, v: Math.floor(r() * 3) }), { x0: 2, y0: 2, x1: MW - 3, y1: MH - 3 }, { seed: 34, spacing: 1, pathGap: 1, portalGap: 3 });
  }

  /* ---------------- 용암·기계 제단 ---------------- */
  function buildRaid(s) {
    const MW = s.MW, MH = s.MH;
    fillT(s, T.MECH);
    for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) if (x < 2 || x >= MW - 2 || y < 2 || y >= MH - 2) s.terrain[idx(s, x, y)] = T.MECH_WALL;
    ellipseT(s, 10, 14, 4.0, 2.5, T.LAVA);
    ellipseT(s, 46, 12, 4.2, 2.6, T.LAVA);
    ellipseT(s, 13, 34, 4.0, 2.4, T.LAVA);
    ellipseT(s, 45, 34, 4.0, 2.5, T.LAVA);
    ellipseT(s, 28, 23, 3.4, 2.0, T.LAVA);
    [[20, 5, 23, 8], [32, 5, 35, 8], [5, 20, 9, 23], [46, 22, 50, 26], [22, 31, 25, 34], [31, 31, 34, 34], [24, 15, 26, 17], [31, 15, 33, 17]].forEach(([x0, y0, x1, y1]) => rectT(s, x0, y0, x1, y1, T.MECH_WALL));
    rectT(s, 27, 2, 29, MH - 3, T.STONE);
    // 중앙 용암 호수 남북 통로 확보 (x 27..29 는 STONE 유지)
    recomputeSolid(s);
    scatter(s, 22, [T.MECH], (tx, ty, r) => ({ t: 'mech', x: (tx + 0.5) * TILE, y: (ty + 0.9) * TILE, v: Math.floor(r() * 2) }), { x0: 2, y0: 2, x1: MW - 3, y1: MH - 3 }, { seed: 41, spacing: 1, pathGap: 1, portalGap: 3 });
    scatter(s, 18, [T.MECH], (tx, ty, r) => ({ t: 'rock', x: (tx + 0.5) * TILE, y: (ty + 0.84) * TILE, v: Math.floor(r() * 3), dark: true }), { x0: 2, y0: 2, x1: MW - 3, y1: MH - 3 }, { seed: 42, spacing: 1, pathGap: 1, portalGap: 3 });
    scatter(s, 14, [T.MECH], (tx, ty, r) => ({ t: 'dead', x: (tx + 0.5) * TILE, y: (ty + 0.9) * TILE, v: Math.floor(r() * 2) }), { x0: 2, y0: 2, x1: MW - 3, y1: MH - 3 }, { seed: 43, spacing: 1, pathGap: 1, portalGap: 3 });
    scatter(s, 22, [T.MECH], (tx, ty, r) => ({ t: 'crack', x: (tx + 0.5) * TILE, y: (ty + 0.5) * TILE, v: Math.floor(r() * 3) }), { x0: 2, y0: 2, x1: MW - 3, y1: MH - 3 }, { seed: 44, pathGap: 0, solid: false, portalGap: 0 });
  }

  function getState(id) {
    if (MAP_CACHE[id]) return MAP_CACHE[id];
    const def = D.MAPS[id];
    const s = {
      id, def, MW: def.w, MH: def.h, WW: def.w * TILE, WH: def.h * TILE,
      terrain: new Uint8Array(def.w * def.h), solid: new Uint8Array(def.w * def.h), decor: new Uint8Array(def.w * def.h),
      objs: [], ixes: [], portals: [], npcs: [], bots: [], wilds: [], bossGone: {},
      chunks: new Map(), mini: null, built: false
    };
    if (id === 'village') buildVillage(s);
    else if (id === 'meadow') buildMeadow(s);
    else if (id === 'cave1') buildCave(s, CAVE1_WALLS, 101);
    else if (id === 'cave2') buildCave(s, CAVE2_WALLS, 202);
    else if (id === 'crystal') buildCrystal(s);
    else if (id === 'raid') buildRaid(s);
    (D.PORTALS[id] || []).forEach(p => {
      s.portals.push(p);
      s.ixes.push({ kind: 'portal', portal: p, x: p.x * TILE, y: p.y * TILE, r: 36, label: p.name });
    });
    spawnWilds(s);
    s.mini = buildMiniMap(s);
    s.built = true;
    MAP_CACHE[id] = s;
    return s;
  }

  /* ---------------- 야생 · 보스 ---------------- */
  function rollAreaLevel(def) {
    const lo = def.lv[0], hi = def.lv[1];
    const mid = Math.min(hi, lo + Math.ceil((hi - lo) * 0.5));
    return Math.random() < 0.58 ? randInt(lo, mid) : randInt(lo, hi);
  }
  function randomWalkableTile(s) {
    for (let t = 0; t < 600; t++) {
      const tx = randInt(2, s.MW - 3), ty = randInt(2, s.MH - 3);
      if (s.solid[idx(s, tx, ty)]) continue;
      if (nearPortal(s, tx, ty, 4)) continue;
      const tt = s.terrain[idx(s, tx, ty)];
      if (SOLID_T.has(tt)) continue;
      return { x: (tx + 0.5) * TILE, y: (ty + 0.5) * TILE };
    }
    return null;
  }
  function makeWild(s, p) {
    const def = s.def;
    return {
      id: U.uid(), sp: U.weightedPick(def.pool, def.weights), lv: rollAreaLevel(def),
      x: p.x, y: p.y, hx: p.x, hy: p.y, tx: p.x, ty: p.y, speed: 34, think: 0, moving: false, face: 1, boss: false, r: 15, bob: Math.random() * 6
    };
  }
  function makeBoss(s, b) {
    return { id: 'boss_' + b.sp, sp: b.sp, lv: b.lv, x: b.x * TILE, y: b.y * TILE, hx: b.x * TILE, hy: b.y * TILE, tx: b.x * TILE, ty: b.y * TILE, speed: 22, think: 0, moving: false, face: 1, boss: true, r: 36, bob: 0 };
  }
  function spawnWilds(s) {
    const def = s.def;
    if (def.kind === 'village') return;
    const n = def.wildCount || 8;
    for (let k = 0; k < n; k++) { const p = randomWalkableTile(s); if (p) s.wilds.push(makeWild(s, p)); }
    if (def.boss) def.boss.forEach(b => s.wilds.push(makeBoss(s, b)));
  }
  function replenishWild(s) {
    const def = s.def; if (def.kind === 'village') return;
    const cnt = s.wilds.filter(w => !w.boss).length;
    if (cnt >= (def.wildCount || 8)) return;
    const p = randomWalkableTile(s); if (p) s.wilds.push(makeWild(s, p));
  }
  function removeWild(s, w) {
    s.wilds = s.wilds.filter(x => x !== w);
    if (w.boss) s.bossGone[w.id] = 90; // 90초 후 재등장
  }
  function respawnBoss(s, w) {
    s.wilds.push(makeBoss(s, D.MAPS[s.id].boss.find(b => 'boss_' + b.sp === w.id) || { sp: w.sp, lv: w.lv, x: w.hx / TILE, y: w.hy / TILE }));
    s.bossGone[w.id] = 0;
  }
  function updateWilds(s, dt, now) {
    const P0 = Player;
    for (const w of s.wilds) {
      if (w.boss && s.bossGone[w.id] > 0) {
        s.bossGone[w.id] -= dt;
        if (s.bossGone[w.id] <= 0) respawnBoss(s, w);
        continue;
      }
      const dxp = P0.x - w.x, dyp = P0.y - w.y, dist2 = dxp * dxp + dyp * dyp;
      if (dist2 > 1300 * 1300) continue;
      w.think -= dt;
      if (!w.moving && w.think <= 0) {
        w.think = rand(1.4, 3.6);
        if (Math.random() < 0.7) {
          const ang = Math.random() * 6.283, d = rand(50, w.boss ? 180 : 130);
          const nx = w.hx + Math.cos(ang) * d, ny = w.hy + Math.sin(ang) * d;
          const tx = Math.floor(nx / TILE), ty = Math.floor(ny / TILE);
          if (tx > 0 && ty > 0 && tx < s.MW - 1 && ty < s.MH - 1 && !s.solid[idx(s, tx, ty)] && canStand(s, nx, ny)) { w.tx = nx; w.ty = ny; w.moving = true; }
        }
      }
      if (w.moving) {
        const dx = w.tx - w.x, dy = w.ty - w.y, d = Math.hypot(dx, dy);
        if (d < 3) w.moving = false;
        else {
          const nx = w.x + dx / d * w.speed * dt, ny = w.y + dy / d * w.speed * dt;
          if (canStand(s, nx, ny)) { w.x = nx; w.y = ny; w.face = dx < 0 ? -1 : 1; } else w.moving = false;
        }
      }
    }
  }

  /* ---------------- 미니맵 ---------------- */
  function buildMiniMap(s) {
    const cv = document.createElement('canvas'); cv.width = s.MW; cv.height = s.MH;
    const c = cv.getContext('2d');
    for (let y = 0; y < s.MH; y++) for (let x = 0; x < s.MW; x++) { c.fillStyle = MINI_COLS[s.terrain[idx(s, x, y)]] || '#000'; c.fillRect(x, y, 1, 1); }
    // 건물/구조 표시
    for (const o of s.objs) {
      if (o.t === 'hut') { c.fillStyle = '#ffd35e'; c.fillRect(Math.floor(o.x / TILE) - 2, Math.floor(o.y / TILE) - 2, 4, 3); }
    }
    return cv;
  }
  function drawMiniMap() {
    const mc = document.getElementById('minimap'); if (!mc || !cur || !cur.mini) return;
    const c = mc.getContext('2d'); const W = mc.width, H = mc.height;
    c.imageSmoothingEnabled = false; c.clearRect(0, 0, W, H);
    c.drawImage(cur.mini, 0, 0, W, H); c.imageSmoothingEnabled = true;
    // 포탈
    for (const p of cur.portals) {
      c.fillStyle = '#8fe8ff'; c.beginPath(); c.arc(p.x * TILE / cur.WW * W, p.y * TILE / cur.WH * H, 4, 0, 7); c.fill();
      c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 1.2; c.stroke();
    }
    // NPC / 보스
    cur.npcs.forEach(n => { c.fillStyle = '#8fe06a'; c.beginPath(); c.arc(n.x / cur.WW * W, n.y / cur.WH * H, 2.6, 0, 7); c.fill(); });
    cur.wilds.forEach(w => {
      if (!w.boss || (cur.bossGone[w.id] || 0) > 0) return;
      c.fillStyle = '#ff5a4a'; c.beginPath(); c.arc(w.x / cur.WW * W, w.y / cur.WH * H, 4, 0, 7); c.fill();
      c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 1.2; c.stroke();
    });
    if (P.G && P.G.map === cur.id) {
      const px = Player.x / cur.WW * W, py = Player.y / cur.WH * H;
      c.fillStyle = 'rgba(255,255,255,.95)'; c.beginPath(); c.arc(px, py, 5.4, 0, 7); c.fill();
      c.fillStyle = '#f2841f'; c.beginPath(); c.arc(px, py, 3.4, 0, 7); c.fill();
    }
  }

  /* =====================================================================
     렌더링 (타일 청크 · 지형 애니메이션 · Y정렬 · 파티클)
     ===================================================================== */
  const CH = 6, CHRES = 96;
  function edgeBumps(c, px, py, S, dir, col, seed) {
    const k = S / 48; c.fillStyle = col;
    for (let i = 0; i < 3; i++) {
      const h = hash2(seed + i * 17, seed * 3 + 1, 31);
      const along = 0.16 + i * 0.34 + h * 0.12;
      const r = (6.5 + hash2(seed, i * 5, 32) * 5.5) * k;
      const cx = px + (dir === 'l' ? 0 : dir === 'r' ? S : along * S);
      const cy = py + (dir === 'u' ? 0 : dir === 'd' ? S : along * S);
      c.beginPath(); c.arc(cx, cy, r, 0, 7); c.fill();
    }
  }
  function groundBase(s, tx, ty) {
    const t = tileAt(s, tx, ty);
    if (t === T.PATH && s.id === 'raid') return '#8a6a4a';
    return TERRAIN_BASE[t];
  }
  function drawTile(c, px, py, S, tx, ty, s) {
    const t = tileAt(s, tx, ty); const k = S / 48;
    const h1 = hash2(tx, ty, 1), h2 = hash2(tx, ty, 2), h3 = hash2(tx, ty, 3);
    c.save(); c.beginPath(); c.rect(px, py, S, S); c.clip();
    c.fillStyle = TERRAIN_BASE[t]; c.fillRect(px, py, S, S);
    const dv = hash2(tx, ty, 4) - 0.5;
    c.fillStyle = dv > 0 ? 'rgba(255,255,255,' + (dv * 0.04).toFixed(3) + ')' : 'rgba(0,0,0,' + (-dv * 0.04).toFixed(3) + ')';
    c.fillRect(px, py, S, S);

    if (t === T.WATER || t === T.CWATER) {
      const g = c.createLinearGradient(px, py, px, py + S);
      if (t === T.CWATER) { g.addColorStop(0, '#4f9be0'); g.addColorStop(.5, '#3a7dc4'); g.addColorStop(1, '#2c66a8'); }
      else { g.addColorStop(0, '#3fa9d6'); g.addColorStop(.5, '#2f8cc0'); g.addColorStop(1, '#2980b4'); }
      c.fillStyle = g; c.fillRect(px, py, S, S);
      c.strokeStyle = 'rgba(190,238,255,.3)'; c.lineWidth = 1.6 * k;
      c.beginPath(); c.moveTo(px + 6 * k, py + (16 + h1 * 16) * k); c.quadraticCurveTo(px + 24 * k, py + (10 + h1 * 16) * k, px + 42 * k, py + (16 + h1 * 16) * k); c.stroke();
      c.beginPath(); c.moveTo(px + 12 * k, py + (34 + h2 * 8) * k); c.quadraticCurveTo(px + 26 * k, py + (28 + h2 * 8) * k, px + 40 * k, py + (34 + h2 * 8) * k); c.stroke();
      for (const [dx, dy, dir] of [[-1, 0, 'l'], [1, 0, 'r'], [0, -1, 'u'], [0, 1, 'd']]) {
        const nt = tileAt(s, tx + dx, ty + dy);
        if (nt === T.SAND || nt === T.CRYSTAL || nt === T.CRYSTAL_WALL) {
          c.strokeStyle = 'rgba(235,250,255,.75)'; c.lineWidth = 3 * k; c.beginPath();
          if (dir === 'l') { c.moveTo(px + 1.5 * k, py); c.lineTo(px + 1.5 * k, py + S); }
          else if (dir === 'r') { c.moveTo(px + S - 1.5 * k, py); c.lineTo(px + S - 1.5 * k, py + S); }
          else if (dir === 'u') { c.moveTo(px, py + 1.5 * k); c.lineTo(px + S, py + 1.5 * k); }
          else { c.moveTo(px, py + S - 1.5 * k); c.lineTo(px + S, py + S - 1.5 * k); }
          c.stroke();
        }
      }
      c.restore(); return;
    }
    if (t === T.LAVA) {
      c.fillStyle = '#f47c1d'; c.fillRect(px, py, S, S);
      for (let i = 0; i < 2; i++) {
        const bx = px + (10 + hash2(tx * 3 + i, ty, 51) * 28) * k, by = py + (10 + hash2(tx, ty * 3 + i, 52) * 28) * k;
        const g2 = c.createRadialGradient(bx, by, 1, bx, by, (7 + hash2(i, tx, 53) * 5) * k);
        g2.addColorStop(0, 'rgba(110,28,8,.5)'); g2.addColorStop(.6, 'rgba(150,44,12,.34)'); g2.addColorStop(1, 'rgba(170,56,14,0)');
        c.fillStyle = g2; c.beginPath(); c.ellipse(bx, by, (8 + hash2(i, ty, 54) * 5) * k, (4 + hash2(i, tx, 55) * 3) * k, h2 * 3, 0, 7); c.fill();
      }
      c.strokeStyle = 'rgba(255,244,170,.6)'; c.lineWidth = 2 * k; c.lineCap = 'round';
      c.beginPath(); c.moveTo(px + (4 + h1 * 10) * k, py + (10 + h2 * 18) * k); c.quadraticCurveTo(px + 24 * k, py + (20 + h3 * 12) * k, px + (44 - h2 * 8) * k, py + (14 + h1 * 24) * k); c.stroke();
      for (const [dx, dy, dir] of [[-1, 0, 'l'], [1, 0, 'r'], [0, -1, 'u'], [0, 1, 'd']]) {
        const nt = tileAt(s, tx + dx, ty + dy);
        if (nt === T.BASALT || nt === T.WALL || nt === T.MECH || nt === T.MECH_WALL) edgeBumps(c, px, py, S, dir, TERRAIN_BASE[nt], tx * 7 + ty * 3 + dx * 5 + dy * 11);
      }
      c.restore(); return;
    }
    if (t === T.GRASS || t === T.MEADOW || t === T.FOREST) {
      const dark = t === T.FOREST ? 'rgba(10,24,10,.5)' : 'rgba(52,110,32,.38)';
      const lite = t === T.FOREST ? 'rgba(90,140,70,.25)' : 'rgba(214,246,150,.4)';
      for (let i = 0; i < 14; i++) {
        const bx = px + hash2(tx * 11 + i, ty, 21) * S, by = py + hash2(tx, ty * 11 + i, 22) * S;
        c.fillStyle = i % 3 ? 'rgba(255,255,255,.055)' : 'rgba(0,0,0,.055)';
        c.beginPath(); c.arc(bx, by, (0.8 + hash2(i, tx + ty, 23) * 1.8) * k, 0, 7); c.fill();
      }
      c.lineCap = 'round';
      for (let i = 0; i < 10; i++) {
        const bx = px + (5 + hash2(tx * 7 + i, ty, 4) * 38) * k, by = py + (12 + hash2(tx, ty * 5 + i, 5) * 30) * k;
        c.strokeStyle = i % 2 ? dark : lite; c.lineWidth = (1.4 + hash2(i, tx, 33) * 0.8) * k;
        const sway = (hash2(i * 3, ty, 34) - 0.5) * 3;
        c.beginPath(); c.moveTo(bx - 2 * k, by); c.quadraticCurveTo(bx - 1 * k, by - 5 * k, bx - 3 * k + sway * k, by - (7 + h1 * 3) * k); c.stroke();
        c.beginPath(); c.moveTo(bx + 2 * k, by); c.quadraticCurveTo(bx + 2 * k, by - 5 * k, bx + 4 * k + sway * k, by - (6 + h2 * 3) * k); c.stroke();
      }
      if (t === T.MEADOW && h2 < 0.22) { c.fillStyle = ['#fff3a8', '#ff9ab8', '#ffffff'][Math.floor(h1 * 3)]; c.beginPath(); c.arc(px + (12 + h3 * 24) * k, py + (14 + h1 * 24) * k, 2 * k, 0, 7); c.fill(); }
      c.restore(); return;
    }
    if (t === T.PATH) {
      c.fillStyle = groundBase(s, tx, ty); c.fillRect(px, py, S, S);
      for (let i = 0; i < 4; i++) {
        const bx = px + hash2(tx * 5 + i, ty, 41) * S, by = py + hash2(tx, ty * 5 + i, 42) * S;
        c.fillStyle = i % 2 ? 'rgba(160,120,70,.16)' : 'rgba(255,235,190,.13)';
        c.beginPath(); c.ellipse(bx, by, (5 + hash2(i, tx, 43) * 7) * k, (3 + hash2(ty, i, 44) * 4) * k, h1 * 3, 0, 7); c.fill();
      }
      for (let i = 0; i < 12; i++) {
        const bx = px + hash2(tx * 3 + i, ty, 6) * S, by = py + hash2(tx, ty * 3 + i, 7) * S;
        c.fillStyle = i % 3 ? 'rgba(120,84,48,.4)' : 'rgba(255,240,205,.5)';
        c.beginPath(); c.ellipse(bx, by, (1.4 + hash2(i, tx + ty, 8) * 1.5) * k, 1.1 * k, 0, 0, 7); c.fill();
      }
      for (const [dx, dy, dir] of [[-1, 0, 'l'], [1, 0, 'r'], [0, -1, 'u'], [0, 1, 'd']]) {
        const nt = tileAt(s, tx + dx, ty + dy);
        if (nt === T.GRASS || nt === T.MEADOW || nt === T.FOREST) edgeBumps(c, px, py, S, dir, TERRAIN_BASE[nt], tx * 7 + ty * 3 + dx * 5 + dy * 11);
        else if (nt === T.SAND) edgeBumps(c, px, py, S, dir, TERRAIN_BASE[T.SAND], tx * 5 + ty * 9 + dx + dy * 3);
        else if (nt === T.CAVE) edgeBumps(c, px, py, S, dir, TERRAIN_BASE[T.CAVE], tx * 5 + ty * 9 + dx + dy * 3);
      }
      c.restore(); return;
    }
    if (t === T.SAND) {
      for (let i = 0; i < 16; i++) {
        const bx = px + hash2(tx * 3 + i, ty, 6) * S, by = py + hash2(tx, ty * 3 + i, 7) * S;
        c.fillStyle = i % 3 ? 'rgba(170,130,70,.3)' : 'rgba(255,252,230,.55)';
        c.beginPath(); c.arc(bx, by, (1.1 + hash2(i, tx, 45) * 1.3) * k, 0, 7); c.fill();
      }
      c.strokeStyle = 'rgba(255,250,220,.32)'; c.lineWidth = 1.5 * k;
      c.beginPath(); c.moveTo(px + 8 * k, py + (14 + h1 * 20) * k); c.quadraticCurveTo(px + 24 * k, py + (10 + h1 * 20) * k, px + 40 * k, py + (14 + h1 * 20) * k); c.stroke();
      c.restore(); return;
    }
    if (t === T.WOOD) {
      const g = c.createLinearGradient(px, py, px, py + S); g.addColorStop(0, '#b58044'); g.addColorStop(1, '#96642f');
      c.fillStyle = g; c.fillRect(px, py, S, S);
      c.strokeStyle = 'rgba(70,42,18,.55)'; c.lineWidth = 1.6 * k;
      for (let i = 1; i < 4; i++) { c.beginPath(); c.moveTo(px, py + i * S / 4); c.lineTo(px + S, py + i * S / 4); c.stroke(); }
      c.restore(); return;
    }
    if (t === T.STONE) {
      const g = c.createLinearGradient(px, py, px, py + S); g.addColorStop(0, '#a8a398'); g.addColorStop(1, '#857f74');
      if (s.id === 'raid') { g.addColorStop(0, '#8f9296'); g.addColorStop(1, '#6a6d72'); }
      c.fillStyle = g; c.fillRect(px, py, S, S);
      c.strokeStyle = 'rgba(50,44,38,.5)'; c.lineWidth = 1.6 * k;
      c.beginPath(); c.moveTo(px, py + S / 2); c.lineTo(px + S, py + S / 2); c.moveTo(px + S / 2, py); c.lineTo(px + S / 2, py + S / 2); c.moveTo(px + S / 4, py + S / 2); c.lineTo(px + S / 4, py + S); c.moveTo(px + 3 * S / 4, py + S / 2); c.lineTo(px + 3 * S / 4, py + S); c.stroke();
      for (const [dx, dy] of [[-1, 0], [1, 0]]) {
        if (tileAt(s, tx + dx, ty + dy) !== T.STONE) {
          c.fillStyle = '#6d675d'; c.fillRect(dx > 0 ? px + S - 6 * k : px, py, 6 * k, S);
          c.fillStyle = '#b8b2a6'; c.fillRect(dx > 0 ? px + S - 6 * k : px, py, 2 * k, S);
        }
      }
      c.restore(); return;
    }
    if (t === T.BASALT) {
      for (let i = 0; i < 10; i++) {
        const bx = px + hash2(tx * 11 + i, ty, 21) * S, by = py + hash2(tx, ty * 11 + i, 22) * S;
        c.fillStyle = i % 3 ? 'rgba(0,0,0,.12)' : 'rgba(140,110,100,.14)';
        c.beginPath(); c.arc(bx, by, (1 + hash2(i, tx + ty, 23) * 2.2) * k, 0, 7); c.fill();
      }
      c.strokeStyle = 'rgba(20,12,10,.5)'; c.lineWidth = 1.5 * k;
      c.beginPath(); c.moveTo(px + 4 * k, py + (10 + h1 * 20) * k); c.lineTo(px + 24 * k, py + (20 + h1 * 10) * k); c.lineTo(px + 44 * k, py + (12 + h2 * 20) * k); c.stroke();
      c.restore(); return;
    }
    if (t === T.WALL) {
      const g = c.createLinearGradient(px, py, px, py + S); g.addColorStop(0, '#6d5c4e'); g.addColorStop(1, '#3a2f27');
      c.fillStyle = g; c.fillRect(px, py, S, S);
      c.strokeStyle = 'rgba(24,16,12,.45)'; c.lineWidth = 1.6 * k;
      c.beginPath(); c.moveTo(px, py + (18 + h1 * 14) * k); c.lineTo(px + S, py + (14 + h2 * 14) * k); c.moveTo(px + (10 + h3 * 20) * k, py); c.lineTo(px + (16 + h3 * 20) * k, py + S); c.stroke();
      c.restore(); return;
    }
    if (t === T.CAVE) {
      for (let i = 0; i < 12; i++) {
        const bx = px + hash2(tx * 11 + i, ty, 21) * S, by = py + hash2(tx, ty * 11 + i, 22) * S;
        c.fillStyle = i % 3 ? 'rgba(0,0,0,.14)' : 'rgba(190,160,120,.10)';
        c.beginPath(); c.arc(bx, by, (1 + hash2(i, tx + ty, 23) * 2.4) * k, 0, 7); c.fill();
      }
      c.strokeStyle = 'rgba(24,16,12,.4)'; c.lineWidth = 1.4 * k;
      c.beginPath(); c.moveTo(px + 4 * k, py + (12 + h1 * 22) * k); c.lineTo(px + 24 * k, py + (22 + h1 * 12) * k); c.lineTo(px + 44 * k, py + (14 + h2 * 20) * k); c.stroke();
      for (const [dx, dy, dir] of [[-1, 0, 'l'], [1, 0, 'r'], [0, -1, 'u'], [0, 1, 'd']]) {
        if (tileAt(s, tx + dx, ty + dy) === T.CAVE_WALL) edgeBumps(c, px, py, S, dir, 'rgba(30,22,18,.55)', tx * 7 + ty * 3 + dx * 5 + dy * 11);
      }
      c.restore(); return;
    }
    if (t === T.CAVE_WALL) {
      const g = c.createLinearGradient(px, py, px, py + S); g.addColorStop(0, '#3a2e28'); g.addColorStop(.5, '#2a211d'); g.addColorStop(1, '#17110f');
      c.fillStyle = g; c.fillRect(px, py, S, S);
      c.strokeStyle = 'rgba(120,96,80,.22)'; c.lineWidth = 2 * k;
      c.beginPath(); c.moveTo(px + 6 * k, py + (14 + h1 * 14) * k); c.lineTo(px + 24 * k, py + (26 + h2 * 8) * k); c.lineTo(px + 42 * k, py + (10 + h3 * 16) * k); c.stroke();
      c.fillStyle = 'rgba(255,255,255,.05)'; c.fillRect(px + 4 * k, py + 4 * k, S - 8 * k, 5 * k);
      c.restore(); return;
    }
    if (t === T.CRYSTAL) {
      for (let i = 0; i < 12; i++) {
        const bx = px + hash2(tx * 11 + i, ty, 21) * S, by = py + hash2(tx, ty * 11 + i, 22) * S;
        c.fillStyle = i % 3 ? 'rgba(255,255,255,.08)' : 'rgba(20,30,80,.16)';
        c.beginPath(); c.arc(bx, by, (1 + hash2(i, tx + ty, 23) * 2.2) * k, 0, 7); c.fill();
      }
      if (h1 > 0.78) {
        c.fillStyle = 'rgba(190,235,255,.65)';
        c.beginPath(); c.moveTo(px + 24 * k, py + 12 * k); c.lineTo(px + 31 * k, py + 26 * k); c.lineTo(px + 24 * k, py + 38 * k); c.lineTo(px + 17 * k, py + 26 * k); c.closePath(); c.fill();
      }
      c.strokeStyle = 'rgba(20,26,70,.35)'; c.lineWidth = 1.4 * k;
      c.beginPath(); c.moveTo(px + 4 * k, py + (20 + h2 * 16) * k); c.lineTo(px + 24 * k, py + (14 + h1 * 20) * k); c.lineTo(px + 44 * k, py + (26 + h3 * 12) * k); c.stroke();
      for (const [dx, dy, dir] of [[-1, 0, 'l'], [1, 0, 'r'], [0, -1, 'u'], [0, 1, 'd']]) {
        if (tileAt(s, tx + dx, ty + dy) === T.CRYSTAL_WALL) edgeBumps(c, px, py, S, dir, 'rgba(50,62,130,.5)', tx * 7 + ty * 3 + dx * 5 + dy * 11);
      }
      c.restore(); return;
    }
    if (t === T.CRYSTAL_WALL) {
      const g = c.createLinearGradient(px, py, px, py + S); g.addColorStop(0, '#4a5a9e'); g.addColorStop(.5, '#333c6e'); g.addColorStop(1, '#1e2344');
      c.fillStyle = g; c.fillRect(px, py, S, S);
      c.fillStyle = 'rgba(170,220,255,.35)';
      c.beginPath(); c.moveTo(px + (14 + h1 * 14) * k, py + 8 * k); c.lineTo(px + 26 * k, py + (16 + h2 * 6) * k); c.lineTo(px + (20 + h1 * 10) * k, py + 40 * k); c.lineTo(px + (10 + h1 * 10) * k, py + 24 * k); c.closePath(); c.fill();
      c.strokeStyle = 'rgba(160,200,255,.28)'; c.lineWidth = 2 * k;
      c.beginPath(); c.moveTo(px + 4 * k, py + (30 + h1 * 10) * k); c.lineTo(px + 24 * k, py + (18 + h2 * 10) * k); c.lineTo(px + 44 * k, py + (30 + h3 * 10) * k); c.stroke();
      c.restore(); return;
    }
    if (t === T.MECH) {
      for (let i = 0; i < 8; i++) {
        const bx = px + hash2(tx * 11 + i, ty, 21) * S, by = py + hash2(tx, ty * 11 + i, 22) * S;
        c.fillStyle = i % 3 ? 'rgba(0,0,0,.16)' : 'rgba(200,190,170,.08)';
        c.beginPath(); c.arc(bx, by, (1 + hash2(i, tx + ty, 23) * 2.2) * k, 0, 7); c.fill();
      }
      c.strokeStyle = 'rgba(20,18,16,.5)'; c.lineWidth = 1.6 * k;
      c.strokeRect(px + 3 * k, py + 3 * k, S - 6 * k, S - 6 * k);
      c.fillStyle = 'rgba(40,36,32,.6)';
      [[7, 7], [S - 9 * k, 7], [7, S - 9 * k], [S - 9 * k, S - 9 * k]].forEach(([sx, sy]) => c.fillRect(px + sx, py + sy, 3 * k, 3 * k));
      if (h2 > 0.72) { c.strokeStyle = 'rgba(255,170,80,.4)'; c.lineWidth = 1.6 * k; c.beginPath(); c.moveTo(px + 12 * k, py + 24 * k); c.lineTo(px + S - 12 * k, py + 24 * k); c.stroke(); }
      c.restore(); return;
    }
    if (t === T.MECH_WALL) {
      const g = c.createLinearGradient(px, py, px, py + S); g.addColorStop(0, '#55524d'); g.addColorStop(.5, '#3a3733'); g.addColorStop(1, '#232120');
      c.fillStyle = g; c.fillRect(px, py, S, S);
      c.strokeStyle = 'rgba(18,16,15,.6)'; c.lineWidth = 1.6 * k;
      c.strokeRect(px + 4 * k, py + 4 * k, S - 8 * k, S - 8 * k);
      c.fillStyle = 'rgba(255,150,60,.35)'; c.fillRect(px + 10 * k, py + (20 + h1 * 12) * k, S - 20 * k, 3 * k);
      c.restore(); return;
    }
    if (t === T.VOID) { c.fillStyle = '#0c0a09'; c.fillRect(px, py, S, S); c.restore(); return; }
    c.restore();
  }
  function getChunk(s, cx, cy) {
    const key = cx + ',' + cy;
    let c = s.chunks.get(key);
    if (c) { s.chunks.delete(key); s.chunks.set(key, c); return c; }
    const cv = document.createElement('canvas'); cv.width = CH * CHRES; cv.height = CH * CHRES;
    const x = cv.getContext('2d');
    for (let j = 0; j < CH; j++) for (let i = 0; i < CH; i++) drawTile(x, i * CHRES, j * CHRES, CHRES, cx * CH + i, cy * CH + j, s);
    // 용암 발광 2차 패스
    for (let j = 0; j < CH; j++) for (let i = 0; i < CH; i++) {
      const tx = cx * CH + i, ty = cy * CH + j;
      if (tileAt(s, tx, ty) !== T.LAVA) continue;
      const h1 = hash2(tx, ty, 1), h2 = hash2(tx, ty, 2);
      const px = i * CHRES, py = j * CHRES, S = CHRES;
      const bx = px + S * (0.25 + h1 * 0.5), by = py + S * (0.25 + h2 * 0.5);
      const g = x.createRadialGradient(bx, by, 4, bx, by, S * 1.15);
      g.addColorStop(0, 'rgba(255,224,116,.82)'); g.addColorStop(.42, 'rgba(255,170,50,.46)'); g.addColorStop(1, 'rgba(255,120,26,0)');
      x.fillStyle = g; x.beginPath(); x.arc(bx, by, S * 1.15, 0, 7); x.fill();
    }
    s.chunks.set(key, cv);
    if (s.chunks.size > 36) { const k0 = s.chunks.keys().next().value; s.chunks.delete(k0); }
    return cv;
  }

  /* ---------------- 충돌 · A* ---------------- */
  function tileSolid(s, tx, ty) { if (tx < 0 || ty < 0 || tx >= s.MW || ty >= s.MH) return true; return s.solid[idx(s, tx, ty)] === 1; }
  function canStand(s, x, y) {
    const r = 11;
    return !(tileSolid(s, Math.floor((x - r) / TILE), Math.floor((y - r) / TILE)) ||
      tileSolid(s, Math.floor((x + r) / TILE), Math.floor((y - r) / TILE)) ||
      tileSolid(s, Math.floor((x - r) / TILE), Math.floor((y + r) / TILE)) ||
      tileSolid(s, Math.floor((x + r) / TILE), Math.floor((y + r) / TILE)));
  }
  function lineWalkable(s, x0, y0, x1, y1) {
    const d = Math.hypot(x1 - x0, y1 - y0); const n = Math.max(1, Math.ceil(d / 10));
    for (let i = 1; i <= n; i++) { const t = i / n; if (!canStand(s, x0 + (x1 - x0) * t, y0 + (y1 - y0) * t)) return false; }
    return true;
  }
  function nearestWalkableTile(s, tx, ty, maxR = 5) {
    tx = clamp(tx, 0, s.MW - 1); ty = clamp(ty, 0, s.MH - 1);
    if (!tileSolid(s, tx, ty)) return { x: tx, y: ty };
    for (let r = 1; r <= maxR; r++) {
      let best = null, bd = 1e9;
      for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
        const nx = tx + dx, ny = ty + dy;
        if (nx < 0 || ny < 0 || nx >= s.MW || ny >= s.MH) continue;
        if (tileSolid(s, nx, ny)) continue;
        const d = dx * dx + dy * dy; if (d < bd) { bd = d; best = { x: nx, y: ny }; }
      }
      if (best) return best;
    }
    return null;
  }
  function findPath(s, sx, sy, gx, gy) {
    const start = { x: Math.floor(sx / TILE), y: Math.floor(sy / TILE) };
    const goal = nearestWalkableTile(s, Math.floor(gx / TILE), Math.floor(gy / TILE), 6);
    if (!goal) return [];
    if (tileSolid(s, start.x, start.y)) return [];
    const MWs = s.MW, N = s.MW * s.MH;
    const gS = new Float32Array(N).fill(Infinity), came = new Int32Array(N).fill(-1), closed = new Uint8Array(N);
    const heap = [];
    const push = (i, f) => { heap.push([f, i]); let k = heap.length - 1; while (k > 0) { const p = (k - 1) >> 1; if (heap[p][0] <= heap[k][0]) break; [heap[p], heap[k]] = [heap[k], heap[p]]; k = p; } };
    const pop = () => { const top = heap[0]; const last = heap.pop(); if (heap.length) { heap[0] = last; let k = 0; for (;;) { let l = k * 2 + 1, r = l + 1, m = k; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === k) break; [heap[m], heap[k]] = [heap[k], heap[m]]; k = m; } } return top; };
    const sI = start.y * MWs + start.x, gI = goal.y * MWs + goal.x;
    gS[sI] = 0; push(sI, 0);
    const hfn = (x, y) => { const dx = Math.abs(x - goal.x), dy = Math.abs(y - goal.y); return Math.max(dx, dy) + 0.4142 * Math.min(dx, dy); };
    let found = false;
    while (heap.length) {
      const [, ci] = pop();
      if (closed[ci]) continue; closed[ci] = 1;
      if (ci === gI) { found = true; break; }
      const cx = ci % MWs, cy = (ci / MWs) | 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) continue;
        const nx = cx + dx, ny = cy + dy;
        if (tileSolid(s, nx, ny)) continue;
        if (dx && dy && (tileSolid(s, cx + dx, cy) || tileSolid(s, cx, cy + dy))) continue;
        const ni = ny * MWs + nx; if (closed[ni]) continue;
        const ng = gS[ci] + (dx && dy ? 1.4142 : 1);
        if (ng < gS[ni]) { gS[ni] = ng; came[ni] = ci; push(ni, ng + hfn(nx, ny)); }
      }
    }
    if (!found) return [];
    const tiles = []; let c2 = gI, guard = 0;
    while (c2 !== -1 && guard++ < 6000) { tiles.push({ x: c2 % MWs, y: (c2 / MWs) | 0 }); if (c2 === sI) break; c2 = came[c2]; }
    tiles.reverse();
    const pts = tiles.map(t => ({ x: (t.x + 0.5) * TILE, y: (t.y + 0.5) * TILE }));
    const out = []; let i = 0;
    while (i < pts.length - 1) {
      let j = pts.length - 1;
      while (j > i + 1 && !lineWalkable(s, pts[i].x, pts[i].y, pts[j].x, pts[j].y)) j--;
      out.push(pts[j]); i = j;
    }
    return out;
  }

  /* =====================================================================
     PLAYER · VIEW · CAMERA
     ===================================================================== */
  const Player = {
    x: 24.5 * TILE, y: 23.5 * TILE, face: 1, moving: false, path: [], pending: null, moveTarget: null,
    joy: { active: false, dx: 0, dy: 0 }, keys: new Set(), encGauge: 0, encThresh: 140,
    grace: 1.5, portalLock: 0, stepTimer: 0, region: 'village',
    fol: { x: 24.5 * TILE, y: 23.5 * TILE, face: 1, moving: false }
  };
  const View = { w: 390, h: 844, dpr: 1, zoom: 1 };
  const cam = { x: 24.5 * TILE, y: 23.5 * TILE };
  let CV = null, CX = null;

  function resizeWorld() {
    const w = window.innerWidth, h = window.innerHeight;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    View.w = w; View.h = h; View.dpr = dpr;
    View.zoom = w < 620 ? 1.0 : 1.14;
    if (CV) { CV.width = Math.round(w * dpr); CV.height = Math.round(h * dpr); CV.style.width = w + 'px'; CV.style.height = h + 'px'; }
  }

  /* ---------------- 파티클 ---------------- */
  const Parts = [];
  function spawnPart(x, y, vx, vy, life, color, size, grav = 0) { Parts.push({ x, y, vx, vy, life, max: life, color, size, grav }); }
  function healBurst(x, y) {
    for (let i = 0; i < 36; i++) {
      const a = Math.random() * 6.283, s = rand(20, 90);
      spawnPart(x + rand(-14, 14), y - rand(4, 46), Math.cos(a) * s, Math.sin(a) * s - 50, rand(0.7, 1.5), Math.random() < .5 ? '#ffd86a' : '#ff9a3a', rand(2, 4.4));
    }
  }
  function updateParts(dt, now) {
    for (let i = Parts.length - 1; i >= 0; i--) {
      const p = Parts[i]; p.life -= dt;
      if (p.life <= 0) { Parts.splice(i, 1); continue; }
      p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.grav * dt;
    }
    if (!cur) return;
    for (const o of cur.objs) {
      if (o.t !== 'bonfire') continue;
      if (Math.abs(o.x - cam.x) > 600 || Math.abs(o.y - cam.y) > 700) continue;
      if (Math.random() < dt * 16) spawnPart(o.x + rand(-16, 16), o.y - 24 + rand(-6, 8), rand(-10, 10), rand(-70, -38), rand(0.9, 1.9), Math.random() < .5 ? '#ffc24a' : '#ff8a2a', rand(2, 4.2));
    }
    if (cur.id === 'raid' && Math.random() < dt * 12) spawnPart(cam.x + rand(-420, 420), cam.y + rand(-320, 320), rand(-6, 10), rand(-26, -10), rand(1.2, 2.4), Math.random() < .5 ? '#ffb43a' : '#ff6a2a', rand(1.6, 3));
    if (cur.id === 'crystal' && Math.random() < dt * 8) spawnPart(cam.x + rand(-380, 380), cam.y + rand(-300, 300), 0, rand(-10, -2), rand(0.8, 1.6), Math.random() < .5 ? '#bdf3ff' : '#e0c8ff', rand(1.6, 3));
    if (cur.id === 'meadow' && Math.random() < dt * 4) spawnPart(cam.x + rand(-380, 380), cam.y + rand(-300, 300), rand(-14, 14), rand(-10, 2), rand(1.4, 2.4), '#fff6c8', rand(1.4, 2.4));
    if ((cur.id === 'cave1' || cur.id === 'cave2') && Math.random() < dt * 6) spawnPart(cam.x + rand(-360, 360), cam.y + rand(-280, 280), rand(-6, 6), rand(-8, 4), rand(1.0, 2.0), '#b8c8ff', rand(1.2, 2.2));
  }

  /* ---------------- 지형 애니메이션 ---------------- */
  function drawTerrainAnim(s, x0, y0, vw, vh, now) {
    const tx0 = Math.max(0, Math.floor(x0 / TILE)), tx1 = Math.min(s.MW - 1, Math.floor((x0 + vw) / TILE));
    const ty0 = Math.max(0, Math.floor(y0 / TILE)), ty1 = Math.min(s.MH - 1, Math.floor((y0 + vh) / TILE));
    const tsec = now / 1000;
    for (let ty = ty0; ty <= ty1; ty++) for (let tx = tx0; tx <= tx1; tx++) {
      const t = s.terrain[idx(s, tx, ty)];
      if (t === T.WATER || t === T.CWATER) {
        const px = tx * TILE, py = ty * TILE, h = hash2(tx, ty, 9);
        CX.strokeStyle = t === T.CWATER ? 'rgba(225,235,255,.42)' : 'rgba(215,246,255,.38)'; CX.lineWidth = 1.8;
        for (let k = 0; k < 2; k++) {
          const off = ((tsec * 0.35 + h + k * 0.5) % 1), a = Math.sin(off * Math.PI);
          const yy = py + 10 + k * 22 + Math.sin(tsec * 1.4 + tx + k) * 3;
          CX.globalAlpha = a * 0.8;
          CX.beginPath(); CX.moveTo(px + 6, yy); CX.quadraticCurveTo(px + 24, yy - 4, px + 42, yy); CX.stroke();
        }
        CX.globalAlpha = 1;
      } else if (t === T.LAVA) {
        const px = tx * TILE, py = ty * TILE, h = hash2(tx, ty, 9);
        const p = 0.5 + 0.5 * Math.sin(tsec * 1.4 + h * 6.28);
        const g = CX.createRadialGradient(px + 24, py + 24, 3, px + 24, py + 24, 34);
        g.addColorStop(0, 'rgba(255,205,95,' + (0.09 + p * 0.11).toFixed(3) + ')'); g.addColorStop(1, 'rgba(255,150,40,0)');
        CX.globalCompositeOperation = 'lighter'; CX.fillStyle = g; CX.beginPath(); CX.arc(px + 24, py + 24, 34, 0, 7); CX.fill();
        CX.globalCompositeOperation = 'source-over';
      } else if (t === T.BASALT || t === T.MECH) {
        const px = tx * TILE, py = ty * TILE, h = hash2(tx, ty, 10);
        const flick = 0.72 + 0.28 * Math.sin(tsec * 2.1 + h * 6.28);
        CX.globalCompositeOperation = 'lighter';
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const nx = tx + dx, ny = ty + dy;
          if (nx < 0 || ny < 0 || nx >= s.MW || ny >= s.MH) continue;
          if (s.terrain[idx(s, nx, ny)] !== T.LAVA) continue;
          const gx = px + 24 + dx * 24, gy = py + 24 + dy * 24;
          const g = CX.createRadialGradient(gx, gy, 2, gx, gy, 64);
          g.addColorStop(0, 'rgba(255,130,40,' + (0.4 * flick).toFixed(3) + ')'); g.addColorStop(1, 'rgba(255,80,10,0)');
          CX.fillStyle = g; CX.beginPath(); CX.arc(gx, gy, 64, 0, 7); CX.fill();
        }
        CX.globalCompositeOperation = 'source-over';
      } else if (t === T.CRYSTAL) {
        const px = tx * TILE, py = ty * TILE, h = hash2(tx, ty, 12);
        if (h > 0.8) {
          const a = 0.25 + 0.35 * Math.sin(tsec * 2 + h * 30);
          if (a > 0.05) { CX.fillStyle = 'rgba(210,240,255,' + a.toFixed(3) + ')'; CX.beginPath(); CX.arc(px + 24, py + 22, 3, 0, 7); CX.fill(); }
        }
      }
    }
  }

  /* ---------------- 필드 드로잉 헬퍼 ---------------- */
  function blitObj(o, now) {
    CX.save(); CX.translate(o.x, o.y);
    switch (o.t) {
      case 'tree': blit(CX, 'tree' + (o.v % 3)); break;
      case 'palm': if (o.small) CX.scale(.82, .82); blit(CX, 'palm' + (o.v % 2)); break;
      case 'pine': blit(CX, 'pine' + (o.v % 3)); break;
      case 'rock': blit(CX, o.dark ? 'rockd' + (o.v % 3) : 'rock' + (o.v % 3)); break;
      case 'bush': blit(CX, o.dead ? 'bushd' + (o.v % 3) : 'bush' + (o.v % 3)); break;
      case 'mush': blit(CX, 'mush' + (o.v % 2)); break;
      case 'reed': blit(CX, 'reed' + (o.v % 3)); break;
      case 'dead': blit(CX, 'dead' + (o.v % 2)); break;
      case 'crack': blit(CX, 'crack' + (o.v % 3)); break;
      case 'flower': blit(CX, 'flower' + (o.v % 5)); break;
      case 'fence': blit(CX, 'fence' + (o.v % 4)); break;
      case 'sign': blit(CX, 'sign'); break;
      case 'well': blit(CX, 'well'); break;
      case 'totem': blit(CX, 'totem'); break;
      case 'hut': blit(CX, 'hut_' + o.kind); break;
      case 'bonfire': drawBonfire(now); break;
      case 'stele': blit(CX, 'stele'); break;
      case 'altar': blit(CX, 'altar'); break;
      case 'crystal': blit(CX, 'crystal' + (o.v % 3)); break;
      case 'stalag': blit(CX, 'stalag' + (o.v % 2)); break;
      case 'mech': blit(CX, 'mech' + (o.v % 2)); break;
      case 'coral': blit(CX, 'coral' + (o.v % 2)); break;
    }
    CX.restore();
  }
  function flameShape(w, h, sway) {
    CX.beginPath(); CX.moveTo(-w * .5, 0);
    CX.bezierCurveTo(-w * .62, -h * .4, -w * .18 + sway, -h * .72, sway * 1.4, -h);
    CX.bezierCurveTo(w * .24 + sway, -h * .68, w * .62, -h * .38, w * .5, 0);
    CX.quadraticCurveTo(0, w * .42, -w * .5, 0); CX.closePath();
  }
  function drawBonfire(now) {
    const t = now / 1000;
    const fl = 0.9 + 0.1 * Math.sin(t * 9.1) + 0.04 * Math.sin(t * 21.7);
    const g = CX.createRadialGradient(0, -22, 4, 0, -22, 128 * fl);
    g.addColorStop(0, 'rgba(255,190,80,.5)'); g.addColorStop(.42, 'rgba(255,120,30,.17)'); g.addColorStop(1, 'rgba(255,90,20,0)');
    CX.fillStyle = g; CX.beginPath(); CX.arc(0, -22, 128 * fl, 0, 7); CX.fill();
    blit(CX, 'firebase');
    CX.save(); CX.globalCompositeOperation = 'lighter';
    CX.fillStyle = 'rgba(232,84,20,.92)'; CX.save(); CX.translate(0, -8); flameShape(42 * fl, 56 * fl, Math.sin(t * 6.3) * 5); CX.fill(); CX.restore();
    CX.fillStyle = 'rgba(255,145,40,.95)'; CX.save(); CX.translate(-7, -6); flameShape(27 * fl, 46 * fl, Math.sin(t * 7.7 + 1) * 4); CX.fill(); CX.restore();
    CX.fillStyle = 'rgba(255,178,60,.95)'; CX.save(); CX.translate(10, -8); flameShape(22 * fl, 38 * fl, Math.sin(t * 8.9 + 2) * 3.5); CX.fill(); CX.restore();
    CX.fillStyle = 'rgba(255,238,160,.95)'; CX.save(); CX.translate(-1, -8); flameShape(13 * fl, 26 * fl, Math.sin(t * 10.1) * 2); CX.fill(); CX.restore();
    CX.restore();
    for (let i = 0; i < 5; i++) {
      const ph = (t * 0.9 + i * 0.23) % 1;
      const px = Math.sin(t * 2 + i * 2.1) * 14 * (0.4 + ph), py = -24 - ph * 80;
      CX.globalAlpha = (1 - ph) * 0.9; CX.fillStyle = i % 2 ? '#ffd35e' : '#ff9a3a';
      CX.beginPath(); CX.arc(px, py, 2.2 * (1 - ph * .5), 0, 7); CX.fill();
    }
    CX.globalAlpha = 1;
  }
  function drawLabel(text, x, y, opts) {
    opts = opts || {};
    CX.font = (opts.size || 13) + 'px Jua, Pretendard, sans-serif';
    const tw = CX.measureText(text).width, w = tw + 16, h = opts.h || 21;
    CX.fillStyle = opts.bg || 'rgba(24,14,6,.74)';
    rr(CX, x - w / 2, y - h, w, h, 10); CX.fill();
    CX.strokeStyle = opts.border || 'rgba(255,208,130,.4)'; CX.lineWidth = 1; CX.stroke();
    CX.fillStyle = opts.color || '#ffefd2'; CX.textAlign = 'center'; CX.textBaseline = 'middle';
    CX.fillText(text, x, y - h / 2 + 1);
    CX.textAlign = 'start'; CX.textBaseline = 'alphabetic';
  }
  function drawNpcProp(n, now) {
    const bx = n.x, by = n.y;
    if (n.prop === 'staff') {
      CX.strokeStyle = '#8a5a2b'; CX.lineWidth = 4; CX.lineCap = 'round';
      CX.beginPath(); CX.moveTo(bx + 21, by - 2); CX.lineTo(bx + 24, by - 56); CX.stroke();
      const pulse = 0.75 + 0.25 * Math.sin(now * 0.004);
      const g = CX.createRadialGradient(bx + 24, by - 62, 1, bx + 24, by - 62, 16 * pulse);
      g.addColorStop(0, 'rgba(180,255,140,.95)'); g.addColorStop(1, 'rgba(120,230,90,0)');
      CX.fillStyle = g; CX.beginPath(); CX.arc(bx + 24, by - 62, 16 * pulse, 0, 7); CX.fill();
      CX.fillStyle = '#9ff07a'; CX.beginPath(); CX.arc(bx + 24, by - 62, 5, 0, 7); CX.fill();
    } else if (n.prop === 'pack') {
      CX.fillStyle = '#7a4c22'; rr(CX, bx - 30, by - 42, 20, 30, 7); CX.fill();
      CX.fillStyle = '#a2703a'; rr(CX, bx - 28, by - 40, 16, 12, 4); CX.fill();
      CX.fillStyle = '#ffb43a'; CX.beginPath(); CX.arc(bx - 20, by - 46, 6, 0, 7); CX.fill();
      CX.strokeStyle = '#5b3a1a'; CX.lineWidth = 2.4; CX.beginPath(); CX.arc(bx - 20, by - 44, 8, Math.PI, 0); CX.stroke();
    } else if (n.prop === 'hammer') {
      CX.strokeStyle = '#7a4c22'; CX.lineWidth = 4.5; CX.lineCap = 'round';
      CX.beginPath(); CX.moveTo(bx - 22, by - 6); CX.lineTo(bx - 28, by - 52); CX.stroke();
      CX.fillStyle = '#8e969e'; rr(CX, bx - 42, by - 66, 28, 16, 4); CX.fill();
      CX.fillStyle = '#c7d0d8'; rr(CX, bx - 42, by - 66, 28, 5, 2); CX.fill();
      const sp = Math.sin(now * 0.02) * 0.15;
      CX.save(); CX.translate(bx + 26, by - 40); CX.rotate(sp);
      CX.fillStyle = '#ffb43a'; CX.beginPath(); CX.arc(0, 0, 5, 0, 7); CX.fill();
      CX.restore();
    } else if (n.prop === 'hat') {
      CX.fillStyle = '#d9b45e'; CX.beginPath(); CX.ellipse(bx, by - 50, 21, 6, 0, 0, 7); CX.fill();
      CX.beginPath(); CX.moveTo(bx - 12, by - 51); CX.lineTo(bx, by - 68); CX.lineTo(bx + 12, by - 51); CX.closePath(); CX.fill();
      CX.strokeStyle = '#7a4a1c'; CX.lineWidth = 2.5; CX.beginPath(); CX.moveTo(bx - 12, by - 51); CX.lineTo(bx + 12, by - 51); CX.stroke();
      CX.strokeStyle = '#c9a25c'; CX.lineWidth = 3; CX.beginPath(); CX.arc(bx + 20, by - 24, 11, 0, 7); CX.stroke();
    } else if (n.prop === 'feather') {
      ['#ff6b5e', '#ffd24d', '#c58bff', '#6cc4f2'].forEach((col, i) => {
        CX.fillStyle = col; CX.beginPath(); CX.ellipse(bx - 12 + i * 8, by - 64, 4, 10, (i - 1.5) * 0.35, 0, 7); CX.fill();
      });
      CX.strokeStyle = '#6b4320'; CX.lineWidth = 4.5; CX.lineCap = 'round';
      CX.beginPath(); CX.moveTo(bx + 22, by - 2); CX.lineTo(bx + 24, by - 58); CX.stroke();
      CX.fillStyle = '#c58bff'; CX.beginPath(); CX.arc(bx + 24, by - 63, 6, 0, 7); CX.fill();
    } else if (n.prop === 'orb') {
      const pulse = 0.8 + 0.2 * Math.sin(now * 0.003);
      CX.strokeStyle = '#6b5a8a'; CX.lineWidth = 4; CX.lineCap = 'round';
      CX.beginPath(); CX.moveTo(bx + 22, by - 2); CX.lineTo(bx + 26, by - 50); CX.stroke();
      const g = CX.createRadialGradient(bx + 26, by - 60, 1, bx + 26, by - 60, 20 * pulse);
      g.addColorStop(0, 'rgba(230,200,255,.95)'); g.addColorStop(.6, 'rgba(170,110,255,.55)'); g.addColorStop(1, 'rgba(120,60,220,0)');
      CX.fillStyle = g; CX.beginPath(); CX.arc(bx + 26, by - 60, 20 * pulse, 0, 7); CX.fill();
      CX.fillStyle = '#eeddff'; CX.beginPath(); CX.arc(bx + 26, by - 60, 5.5, 0, 7); CX.fill();
    } else if (n.prop === 'antenna') {
      CX.strokeStyle = '#8a919a'; CX.lineWidth = 3; CX.lineCap = 'round';
      CX.beginPath(); CX.moveTo(bx, by - 62); CX.lineTo(bx, by - 78); CX.stroke();
      CX.fillStyle = '#7fe6c6'; CX.beginPath(); CX.arc(bx, by - 80, 4.5, 0, 7); CX.fill();
      CX.fillStyle = 'rgba(127,230,198,.4)'; CX.beginPath(); CX.arc(bx, by - 80, 8 + 2 * Math.sin(now * 0.006), 0, 7); CX.fill();
    }
  }
  function drawNpc(n, now) {
    const img = tintedHero(n.gender, n.tint);
    if (!img) return;
    const h = 60, w = h * ((img.naturalWidth || 283) / (img.naturalHeight || 512));
    const bob = Math.sin(now * 0.0024 + n.x * 0.05) * 1.6;
    CX.fillStyle = 'rgba(0,0,0,.28)'; ell(CX, n.x, n.y - 1, 19, 6.5); CX.fill();
    CX.strokeStyle = n.color; CX.globalAlpha = .45; CX.lineWidth = 2; ell(CX, n.x, n.y - 1, 24, 9); CX.stroke(); CX.globalAlpha = 1;
    CX.save(); CX.translate(n.x, n.y - bob);
    CX.drawImage(img, -w / 2, -h + 1, w, h);
    CX.restore();
    drawNpcProp(n, now);
    drawLabel(n.name, n.x, n.y - 78, { size: 13, color: '#ffe9c2' });
  }
  function drawBotEntity(b, now) {
    const bob = Math.sin(now * 0.004 + b.x * 0.01) * 2;
    CX.fillStyle = 'rgba(0,0,0,.3)'; ell(CX, b.x, b.y - 1, 20, 7); CX.fill();
    CX.strokeStyle = b.def.color; CX.globalAlpha = .5; CX.lineWidth = 2.4; ell(CX, b.x, b.y - 1, 26, 9); CX.stroke(); CX.globalAlpha = 1;
    CX.fillStyle = 'rgba(28,40,54,.92)'; rr(CX, b.x - 20, b.y - 50 - bob, 40, 44, 12); CX.fill();
    CX.strokeStyle = b.def.color; CX.lineWidth = 2; rr(CX, b.x - 20, b.y - 50 - bob, 40, 44, 12); CX.stroke();
    CX.font = '24px sans-serif'; CX.textAlign = 'center'; CX.textBaseline = 'middle';
    CX.fillText(b.def.emoji, b.x, b.y - 27 - bob);
    CX.textAlign = 'start'; CX.textBaseline = 'alphabetic';
    drawLabel(b.def.name, b.x, b.y - 64, { size: 12, color: '#c8f8e8' });
  }
  function drawWildEntity(w, now) {
    const img = spImg(w.sp); if (!img) return;
    const sp = D.SPECIES[w.sp];
    const isLong = w.sp === 'brachio' || w.sp === 'leviathan';
    const h = w.boss ? 108 : (isLong ? 56 : 46);
    const wd = h * ((img.naturalWidth || 400) / (img.naturalHeight || 480));
    const hop = w.moving ? Math.abs(Math.sin(now * 0.011)) * 3 : Math.sin(now * 0.003 + (w.bob || w.x)) * 1.5 + 1.5;
    CX.fillStyle = 'rgba(0,0,0,.28)'; ell(CX, w.x, w.y - 1, wd * .34, wd * .12); CX.fill();
    CX.save(); CX.translate(w.x, w.y - hop);
    if (w.face < 0) CX.scale(-1, 1);
    CX.drawImage(img, -wd / 2, -h + 2, wd, h);
    CX.restore();
    if (w.boss) {
      CX.font = '22px Jua, sans-serif'; CX.textAlign = 'center'; CX.textBaseline = 'middle';
      CX.fillText('👑', w.x, w.y - h - 16);
      drawLabel(sp.name + ' Lv.' + w.lv, w.x, w.y - h - 34, { size: 14, color: '#ffe08a', bg: 'rgba(60,26,6,.82)' });
      CX.textAlign = 'start'; CX.textBaseline = 'alphabetic';
    }
  }
  function drawHeroAt(x, y, face, now, opts) {
    const img = heroImg(P.G ? P.G.gender : 'm'); if (!img) return;
    opts = opts || {};
    const h = opts.h || 64, w = h * ((img.naturalWidth || 317) / (img.naturalHeight || 512));
    const hop = opts.hop || 0;
    CX.fillStyle = 'rgba(0,0,0,.3)'; ell(CX, x, y - 1, 20, 7); CX.fill();
    CX.save(); CX.translate(x, y - hop);
    if (P.G && P.G.rb > 0) {
      const t = now / 1000;
      CX.strokeStyle = 'rgba(214,160,255,' + (0.5 + 0.3 * Math.sin(t * 3)).toFixed(3) + ')'; CX.lineWidth = 3;
      ell(CX, 0, 0, 28 + Math.sin(t * 2) * 3, 10); CX.stroke();
      CX.strokeStyle = 'rgba(160,230,255,' + (0.35 + 0.25 * Math.sin(t * 3 + 1)).toFixed(3) + ')'; CX.lineWidth = 1.6;
      ell(CX, 0, -1, 36 + Math.sin(t * 2 + 1) * 3, 13); CX.stroke();
    }
    if (face < 0) CX.scale(-1, 1);
    CX.drawImage(img, -w / 2, -h + 2, w, h);
    CX.restore();
  }
  function drawPetAt(x, y, spId, face, h, hop, now) {
    const img = spImg(spId); if (!img) return;
    const wd = h * ((img.naturalWidth || 400) / (img.naturalHeight || 480));
    CX.fillStyle = 'rgba(0,0,0,.28)'; ell(CX, x, y - 1, wd * .34, wd * .12); CX.fill();
    CX.save(); CX.translate(x, y - hop);
    if (face < 0) CX.scale(-1, 1);
    CX.drawImage(img, -wd / 2, -h + 2, wd, h);
    CX.restore();
  }
  function leadPet() {
    const g = P.G; if (!g) return null;
    for (const l of (g.lineup || [])) {
      if (l.t === 'pet') { const p = g.party.find(x => x.id === l.id); if (p) return p; }
    }
    return g.party[0] || null;
  }
  function ridingInfo() { return P.G ? M.mountBonus(P.G) : { tier: 0, pct: 0, pet: null }; }
  function drawFollower(now) {
    const ri = ridingInfo();
    const lead = ri.pet || leadPet();
    if (!lead) return;
    const P0 = Player, F = P0.fol;
    const stg = M.evoStage(lead.lv);
    const baseH = stg === 'ancient' ? 64 : stg === 'adult' ? 56 : 50;
    const hop = P0.moving ? Math.abs(Math.sin(now * 0.011)) * 3.4 : Math.sin(now * 0.003) * 1.4;
    drawPetAt(F.x, F.y, lead.sp, F.face, baseH, hop, now);
    if (stg === 'ancient') { CX.globalAlpha = .5; CX.strokeStyle = '#c58bff'; CX.lineWidth = 2; ell(CX, F.x, F.y - 2, 26, 9); CX.stroke(); CX.globalAlpha = 1; }
  }
  function drawPlayerSprite(now) {
    const P0 = Player;
    const ri = ridingInfo();
    const hop = P0.moving ? Math.abs(Math.sin(now * 0.012)) * 3.2 : 0;
    if (ri.pet) drawHeroAt(P0.x, P0.y, P0.face, now, { h: 56, hop: hop + 22 });
    else drawHeroAt(P0.x, P0.y, P0.face, now, { h: 64, hop });
  }

  /* ---------------- 메인 렌더 ---------------- */
  function render(now) {
    const s = cur; if (!s || !CX) return;
    const w = View.w, h = View.h, dpr = View.dpr, z = View.zoom;
    CX.setTransform(dpr, 0, 0, dpr, 0, 0);
    CX.fillStyle = '#12200d'; CX.fillRect(0, 0, w, h);
    const vw = w / z, vh = h / z;
    const cx = clamp(cam.x, vw / 2, s.WW - vw / 2), cy = clamp(cam.y, vh / 2, s.WH - vh / 2);
    const x0 = cx - vw / 2, y0 = cy - vh / 2;
    CX.setTransform(dpr * z, 0, 0, dpr * z, -x0 * dpr * z, -y0 * dpr * z);

    const cs = CH * TILE;
    const c0 = Math.max(0, Math.floor(x0 / cs)), c1 = Math.min(Math.floor((s.MW - 1) / CH), Math.floor((x0 + vw) / cs));
    const r0 = Math.max(0, Math.floor(y0 / cs)), r1 = Math.min(Math.floor((s.MH - 1) / CH), Math.floor((y0 + vh) / cs));
    for (let ry = r0; ry <= r1; ry++) for (let rx = c0; rx <= c1; rx++) CX.drawImage(getChunk(s, rx, ry), rx * cs, ry * cs, cs, cs);
    drawTerrainAnim(s, x0, y0, vw, vh, now);

    // 포탈 패드
    for (const p of s.portals) {
      const px = p.x * TILE, py = p.y * TILE;
      if (px < x0 - 80 || px > x0 + vw + 80 || py < y0 - 80 || py > y0 + vh + 80) continue;
      CX.save(); CX.translate(px, py);
      CX.globalCompositeOperation = 'lighter';
      blit(CX, 'portal');
      CX.globalCompositeOperation = 'source-over';
      CX.restore();
      drawLabel((p.ic || '🌀') + ' ' + p.name, px, py - 26, { size: 12, color: '#c8f2ff', bg: 'rgba(10,26,44,.78)', border: 'rgba(140,220,255,.45)' });
    }

    // Y정렬
    const list = [];
    const MXL = 190, MXR = 190, MYT = 70, MYB = 250;
    for (const o of s.objs) if (o.x > x0 - MXL && o.x < x0 + vw + MXR && o.y > y0 - MYT && o.y < y0 + vh + MYB) list.push({ y: o.y, k: 0, o });
    for (const n of s.npcs) if (n.x > x0 - 60 && n.x < x0 + vw + 60 && n.y > y0 - 40 && n.y < y0 + vh + 120) list.push({ y: n.y, k: 1, o: n });
    for (const b of s.bots) if (b.x > x0 - 60 && b.x < x0 + vw + 60 && b.y > y0 - 40 && b.y < y0 + vh + 120) list.push({ y: b.y, k: 6, o: b });
    for (const wd of s.wilds) {
      if (wd.boss && s.bossGone[wd.id] > 0) continue;
      if (wd.x > x0 - 140 && wd.x < x0 + vw + 140 && wd.y > y0 - 40 && wd.y < y0 + vh + 160) list.push({ y: wd.y, k: 2, o: wd });
    }
    const fieldOn = P.app && P.app.screen === 'field' && P.G && P.G.map === s.id;
    if (fieldOn) { list.push({ y: Player.fol.y, k: 4 }); list.push({ y: Player.y, k: 3 }); }
    list.sort((a, b) => a.y - b.y);
    for (const d of list) {
      if (d.k === 0) blitObj(d.o, now);
      else if (d.k === 1) drawNpc(d.o, now);
      else if (d.k === 2) drawWildEntity(d.o, now);
      else if (d.k === 3) drawPlayerSprite(now);
      else if (d.k === 4) drawFollower(now);
      else if (d.k === 6) drawBotEntity(d.o, now);
    }

    // 목적지 링 · 프롬프트
    if (fieldOn) {
      if (Player.path.length) {
        const tgt = Player.path[Player.path.length - 1];
        const ph = (now % 900) / 900;
        CX.strokeStyle = 'rgba(255,226,150,' + (0.4 + 0.5 * (1 - ph)) + ')'; CX.lineWidth = 2.4;
        ell(CX, tgt.x, tgt.y, 10 + ph * 12, 5 + ph * 6); CX.stroke();
        CX.fillStyle = 'rgba(255,226,150,.55)'; ell(CX, tgt.x, tgt.y, 3, 2); CX.fill();
      }
      for (const o of s.objs) {
        if (o.t !== 'sign') continue;
        if (o.x < x0 - 120 || o.x > x0 + vw + 120 || o.y < y0 - 60 || o.y > y0 + vh + 140) continue;
        drawLabel(o.label, o.x, o.y - 88, { size: 11.5, h: 19, color: '#ffe6b8' });
      }
      for (const ix of s.ixes) {
        if (ix.kind === 'portal' || ix.kind === 'sign') continue;
        const d = Math.hypot(ix.x - Player.x, ix.y - Player.y);
        if (d < 110) {
          const by = ix.y - 96 - Math.abs(Math.sin(now * 0.005)) * 4;
          CX.font = '18px Jua, sans-serif'; CX.textAlign = 'center'; CX.fillStyle = '#ffe680';
          CX.fillText('▼', ix.x, by);
          CX.textAlign = 'start';
        }
      }
      for (const wd of s.wilds) {
        if (!wd.boss || s.bossGone[wd.id] > 0) continue;
        if (Math.hypot(wd.x - Player.x, wd.y - Player.y) < 170) {
          CX.strokeStyle = 'rgba(255,120,90,.75)'; CX.lineWidth = 3; CX.setLineDash([8, 7]);
          ell(CX, wd.x, wd.y - 2, 46, 16); CX.stroke(); CX.setLineDash([]);
        }
      }
    }

    // 파티클
    CX.globalCompositeOperation = 'lighter';
    for (const p of Parts) {
      const a = Math.max(0, p.life / p.max);
      CX.globalAlpha = a * 0.9; CX.fillStyle = p.color;
      CX.beginPath(); CX.arc(p.x, p.y, p.size * (0.6 + a * 0.5), 0, 7); CX.fill();
    }
    CX.globalAlpha = 1; CX.globalCompositeOperation = 'source-over';

    // 화면 공간 비네트
    CX.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (s.id === 'raid') { CX.fillStyle = 'rgba(255,80,20,.08)'; CX.fillRect(0, 0, w, h); }
    else if (s.id === 'crystal') { CX.fillStyle = 'rgba(70,120,220,.07)'; CX.fillRect(0, 0, w, h); }
    else if (s.id === 'cave1' || s.id === 'cave2') { CX.fillStyle = 'rgba(8,6,14,.18)'; CX.fillRect(0, 0, w, h); }
    const vg = CX.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.42, w / 2, h / 2, Math.max(w, h) * 0.78);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.38)');
    CX.fillStyle = vg; CX.fillRect(0, 0, w, h);
  }

  /* =====================================================================
     필드 업데이트 · 포탈 · 상호작용
     ===================================================================== */
  function showBanner(text) {
    const el = document.getElementById('banner'); if (!el) return;
    el.textContent = text;
    el.classList.remove('show'); void el.offsetWidth; el.classList.add('show');
  }
  function enterMap(id, pos, opts) {
    opts = opts || {};
    const s = getState(id);
    cur = s;
    const g = P.G;
    if (g) { g.map = id; g.visited = g.visited || {}; g.visited[id] = true; }
    let px = pos ? pos.x : s.def.spawn[0] * TILE, py = pos ? pos.y : s.def.spawn[1] * TILE;
    if (!canStand(s, px, py)) {
      const p2 = nearestWalkableTile(s, Math.floor(px / TILE), Math.floor(py / TILE), 6);
      if (p2) { px = (p2.x + 0.5) * TILE; py = (p2.y + 0.5) * TILE; }
    }
    Player.x = px; Player.y = py; Player.path = []; Player.pending = null; Player.moveTarget = null;
    Player.fol.x = px; Player.fol.y = py; Player.region = id; Player.encGauge = 0; Player.grace = 1.6;
    Player.portalLock = 1.8; Player.moving = false; Player.keys.clear();
    cam.x = px; cam.y = py - 16;
    if (g) { g.x = Math.round(px); g.y = Math.round(py); }
    if (!opts.silent) {
      showBanner(`${s.def.icon || ''} ${s.def.name}` + (s.def.safe ? ' · 안전지대' : ` · Lv.${s.def.lv[0]}~${s.def.lv[1]}`));
      if (P.UI) { P.UI.updateHud(); drawMiniMap(); }
    }
    if (P.Save && g) P.Save.autosave();
    return s;
  }
  async function usePortal(p) {
    if (!p || P.BT && P.BT.active) return;
    if (P.UI && P.UI.wipe) await P.UI.wipe(true);
    if (P.sfx) P.sfx.warp();
    enterMap(p.to, { x: p.at[0] * TILE, y: p.at[1] * TILE });
    if (P.UI && P.UI.wipe) await P.UI.wipe(false);
  }
  async function warpTo(mapId) {
    if (!D.MAPS[mapId]) return;
    if (P.UI && P.UI.wipe) await P.UI.wipe(true);
    if (P.sfx) P.sfx.warp();
    const sp = D.MAPS[mapId].spawn;
    enterMap(mapId, { x: sp[0] * TILE, y: sp[1] * TILE });
    if (P.UI && P.UI.wipe) await P.UI.wipe(false);
  }

  function moveWithSlide(s, nx, ny) {
    if (canStand(s, nx, ny)) { Player.x = nx; Player.y = ny; return true; }
    if (canStand(s, nx, Player.y)) { Player.x = nx; return true; }
    if (canStand(s, Player.x, ny)) { Player.y = ny; return true; }
    return false;
  }
  function updateField(dt, now) {
    const s = cur; const g = P.G; if (!s || !g) return;
    const P0 = Player;
    P0.grace = Math.max(0, P0.grace - dt);
    P0.portalLock = Math.max(0, P0.portalLock - dt);
    g.playtime = (g.playtime || 0) + dt;
    let vx = 0, vy = 0, manual = false;
    const j = P0.joy;
    if (j.active && (Math.abs(j.dx) > 0.12 || Math.abs(j.dy) > 0.12)) { vx = j.dx; vy = j.dy; manual = true; }
    else {
      const k = P0.keys;
      if (k.has('a') || k.has('arrowleft')) vx -= 1;
      if (k.has('d') || k.has('arrowright')) vx += 1;
      if (k.has('w') || k.has('arrowup')) vy -= 1;
      if (k.has('s') || k.has('arrowdown')) vy += 1;
      const len = Math.hypot(vx, vy); if (len > 0) { vx /= len; vy /= len; manual = true; }
    }
    const ri = ridingInfo();
    const speed = 150 * (ri.pet ? (1.22 + 0.06 * ri.tier) : 1);
    const ox = P0.x, oy = P0.y;
    if (manual) {
      P0.path.length = 0; P0.pending = null; P0.moveTarget = null;
      moveWithSlide(s, P0.x + vx * speed * dt, P0.y + vy * speed * dt);
      if (Math.abs(vx) > 0.2) P0.face = vx > 0 ? 1 : -1;
    } else if (P0.path.length) {
      let remain = speed * dt;
      while (remain > 0 && P0.path.length) {
        const tgt = P0.path[0];
        const dx = tgt.x - P0.x, dy = tgt.y - P0.y, d = Math.hypot(dx, dy);
        if (d <= remain) { moveWithSlide(s, tgt.x, tgt.y); remain -= d; P0.path.shift(); }
        else {
          const movingX = Math.abs(dx) > 2;
          moveWithSlide(s, P0.x + dx / d * remain, P0.y + dy / d * remain);
          if (movingX) P0.face = dx > 0 ? 1 : -1;
          remain = 0;
        }
      }
    }
    const movedDist = Math.hypot(P0.x - ox, P0.y - oy);
    P0.moving = movedDist > 0.05;

    // 따라오는 펫
    const F = P0.fol; const fox = F.x, foy = F.y;
    if (ri.pet) { F.x += (P0.x - F.x) * Math.min(1, dt * 14); F.y += (P0.y - F.y) * Math.min(1, dt * 14); F.face = P0.face; }
    else {
      const ddx = P0.x - F.x, ddy = P0.y - F.y, dd = Math.hypot(ddx, ddy);
      if (dd > 44) {
        const sp = Math.min(speed * 1.12, (dd - 34) * 6);
        const nx = F.x + ddx / dd * sp * dt, ny = F.y + ddy / dd * sp * dt;
        if (canStand(s, nx, ny)) { F.x = nx; F.y = ny; } else { F.x += (P0.x - F.x) * Math.min(1, dt * 10); F.y += (P0.y - F.y) * Math.min(1, dt * 10); }
        if (Math.abs(ddx) > 2) F.face = ddx > 0 ? -1 : 1;
      }
    }
    F.moving = Math.hypot(F.x - fox, F.y - foy) > 0.05;

    // 도착 후 상호작용
    if (!P0.path.length && P0.pending) {
      const ix = P0.pending; P0.pending = null;
      const d = Math.hypot(ix.x - P0.x, ix.y - P0.y);
      if (d < 140) interactWith(ix);
      else if (P.UI) P.UI.toast('거기까지는 걸어갈 수 없어요');
    }

    // 포탈 자동 진입 (밟고 지나갈 때)
    if (P0.portalLock <= 0 && movedDist > 0.5) {
      for (const p of s.portals) {
        if (Math.hypot(p.x * TILE - P0.x, p.y * TILE - P0.y) < 24) { usePortal(p); return; }
      }
    }

    // 인카운터 게이지 (야생 지형 이동)
    const tx = Math.floor(P0.x / TILE), ty = Math.floor(P0.y / TILE);
    const terr = tileAt(s, tx, ty);
    const wildGround = !s.def.safe && !SOLID_T.has(terr) && terr !== T.PATH && terr !== T.STONE;
    if (movedDist > 0 && wildGround) {
      P0.encGauge += movedDist;
      if (P0.encGauge >= P0.encThresh) {
        P0.encGauge = 0; P0.encThresh = rand(110, 190);
        if (P0.grace <= 0 && !(P.BT && P.BT.active)) { P.Battle.startEncounter(s.id, null); return; }
      }
    }
    if (movedDist > 0.4) { P0.stepTimer += movedDist; if (P0.stepTimer > 26) { P0.stepTimer = 0; if (P.sfx) P.sfx.step(); } }

    // 로밍 야생/보스 접촉
    if (P0.grace <= 0 && !(P.BT && P.BT.active)) {
      for (const w of s.wilds) {
        if (w.boss && s.bossGone[w.id] > 0) continue;
        const d = Math.hypot(w.x - P0.x, w.y - P0.y);
        if (w.boss) { if (d < 60) { P.Battle.startEncounter(s.id, w); return; } }
        else if (d < 27) { P.Battle.startEncounter(s.id, w); return; }
      }
    }
  }

  /* ---------------- 상호작용 ---------------- */
  function interactWith(ix) {
    if (!ix) return;
    if (ix.kind === 'portal') { usePortal(ix.portal); return; }
    if (P.sfx) P.sfx.click();
    if (ix.kind === 'sign') {
      P.UI.openSheet((sheet, h) => {
        sheet.innerHTML = `<div class="sheet-head"><h3>🪧 표지판</h3><button class="sheet-x" data-x>✕</button></div>
          <div class="sheet-body plain"><div class="dlg-text">${U.esc(ix.label)}<br><span style="font-size:13px;color:#d6bb96">${U.esc(D.MAPS.meadow.hint)}</span></div>
          <div class="dlg-acts"><button class="btn btn-primary btn-xl" data-x2>알겠어요</button></div></div>`;
        sheet.querySelector('[data-x]').onclick = () => h.close();
        sheet.querySelector('[data-x2]').onclick = () => h.close();
      });
      return;
    }
    if (ix.kind === 'bonfire') { P.UI.fullHeal(true); return; }
    if (ix.kind === 'stele') { P.UI.openWarp(); return; }
    if (ix.kind === 'altar') { P.UI.openRebirth(); return; }
    if (ix.kind === 'bot') { P.UI.openBots(); return; }
    if (ix.kind === 'npc') {
      const id = ix.id || (ix.ref && ix.ref.id);
      if (id === 'healer') P.UI.openHealer();
      else if (id === 'merchant') P.UI.openShop();
      else if (id === 'crafter') P.UI.openCraft();
      else if (id === 'keeper') P.UI.openKeeper();
      else if (id === 'chief') P.UI.openQuests();
      else if (id === 'spiritking') P.UI.openRebirth();
      else if (id === 'botkeeper') P.UI.openBots();
    }
  }
  function goToIx(ix) {
    const d0 = Math.hypot(ix.x - Player.x, ix.y - Player.y);
    if (ix.kind === 'portal') { usePortal(ix.portal); return; }
    if (d0 < 104) { interactWith(ix); return; }
    const g = nearestWalkableTile(cur, Math.floor(ix.x / TILE), Math.floor((ix.y + 10) / TILE), 5);
    if (!g) { P.UI.toast('거기까지는 갈 수 없어요'); return; }
    const path = findPath(cur, Player.x, Player.y, (g.x + 0.5) * TILE, (g.y + 0.5) * TILE);
    if (!path.length) { if (d0 < 160) { interactWith(ix); return; } P.UI.toast('거기까지는 갈 수 없어요'); return; }
    Player.path = path; Player.pending = ix; if (P.sfx) P.sfx.click();
  }
  function goToWild(w) {
    const d0 = Math.hypot(w.x - Player.x, w.y - Player.y);
    if (d0 < (w.boss ? 130 : 118)) { P.Battle.startEncounter(cur.id, w); return; }
    const g = nearestWalkableTile(cur, Math.floor(w.x / TILE), Math.floor(w.y / TILE), 4);
    const path = g ? findPath(cur, Player.x, Player.y, (g.x + 0.5) * TILE, (g.y + 0.5) * TILE) : [];
    if (path.length) { Player.path = path; Player.pending = { kind: 'wild', ref: w, x: w.x, y: w.y }; if (P.sfx) P.sfx.click(); }
    else if (d0 < 170) P.Battle.startEncounter(cur.id, w);
    else P.UI.toast('그곳으로는 갈 수 없어요');
  }
  function hitTest(p) {
    const s = cur;
    for (const ix of s.ixes) {
      if (ix.kind === 'portal') { if (Math.hypot(p.x - ix.x, p.y - ix.y) < 40) return { kind: 'ix', ix }; continue; }
      if (ix.kind === 'npc' || ix.kind === 'bot') {
        if (Math.abs(p.x - ix.x) < 32 && p.y > ix.y - 74 && p.y < ix.y + 16) return { kind: 'ix', ix };
      } else if (ix.kind === 'sign') {
        if (Math.abs(p.x - ix.x) < 32 && p.y > ix.y - 46 && p.y < ix.y + 30) return { kind: 'ix', ix };
      } else if (ix.kind === 'bonfire') {
        if (Math.abs(p.x - ix.x) < 48 && p.y > ix.y - 48 && p.y < ix.y + 28) return { kind: 'ix', ix };
      } else if (ix.kind === 'stele' || ix.kind === 'altar') {
        if (Math.abs(p.x - ix.x) < 44 && p.y > ix.y - 96 && p.y < ix.y + 24) return { kind: 'ix', ix };
      }
    }
    let best = null, bd = 1e9;
    for (const w of s.wilds) {
      if (w.boss && s.bossGone[w.id] > 0) continue;
      const d = Math.hypot(w.x - p.x, (w.y - 18) - p.y);
      const rr2 = w.boss ? 60 : 30;
      if (d < rr2 && d < bd) { bd = d; best = w; }
    }
    if (best) return { kind: 'wild', w: best };
    return null;
  }
  function screenToWorld(sx, sy) {
    const z = View.zoom, vw = View.w / z, vh = View.h / z;
    const cx = clamp(cam.x, vw / 2, cur.WW - vw / 2), cy = clamp(cam.y, vh / 2, cur.WH - vh / 2);
    return { x: cx - vw / 2 + sx / z, y: cy - vh / 2 + sy / z };
  }
  function handleTap(sx, sy) {
    if (!P.app || P.app.screen !== 'field' || (P.BT && P.BT.active) || P.UI.topSheet()) return;
    const p = screenToWorld(sx, sy);
    const hit = hitTest(p);
    if (hit && hit.kind === 'ix') { goToIx(hit.ix); return; }
    if (hit && hit.kind === 'wild') { goToWild(hit.w); return; }
    const path = findPath(cur, Player.x, Player.y, p.x, p.y);
    if (path.length) { Player.path = path; Player.pending = null; Player.moveTarget = p; if (P.sfx) P.sfx.click(); }
    else if (Math.hypot(p.x - Player.x, p.y - Player.y) > 60) {
      if (!tileSolid(cur, Math.floor(p.x / TILE), Math.floor(p.y / TILE))) P.UI.toast('거기까지는 갈 수 없어요');
    }
  }

  /* ---------------- 초기화 · 프레임 ---------------- */
  function init() {
    CV = document.getElementById('world'); CX = CV.getContext('2d');
    cur = getState('village');
    resizeWorld();
    cam.x = 24.5 * TILE; cam.y = 20.5 * TILE;
  }
  let lastMini = 0;
  function frameUpdate(dt, now) {
    if (!cur) return;
    if (P.app.screen === 'title' || P.app.screen === 'create') {
      const t = now / 1000;
      cam.x = 24.5 * TILE + Math.cos(t * 0.11) * 72; cam.y = 20.5 * TILE + Math.sin(t * 0.16) * 44;
      updateParts(dt, now); render(now); return;
    }
    if (P.app.screen !== 'field') return;
    updateField(dt, now);
    if (P.app.screen !== 'field') return;
    updateWilds(cur, dt, now);
    updateParts(dt, now);
    const z = View.zoom, vw = View.w / z, vh = View.h / z;
    const tx = clamp(Player.x, vw / 2, cur.WW - vw / 2), ty = clamp(Player.y - 16, vh / 2, cur.WH - vh / 2);
    cam.x += (tx - cam.x) * Math.min(1, dt * 6);
    cam.y += (ty - cam.y) * Math.min(1, dt * 6);
    render(now);
    if (P.UI && P.UI.hudTick) P.UI.hudTick(dt);
    if (now - lastMini > 220) { lastMini = now; drawMiniMap(); }
  }

  /* ---------------- API ---------------- */
  P.World = {
    TILE, T, Player, cam, view: View,
    init, resizeWorld, loadAssets, initSprites, enterMap, usePortal, warpTo,
    getState, tileAt, tileSolid, canStand, findPath, nearestWalkableTile, lineWalkable,
    interactWith, goToIx, goToWild, hitTest, screenToWorld, handleTap, updateField, updateWilds, render, frameUpdate,
    updateParts, healBurst, spawnPart, drawMiniMap, buildMiniMap, drawBigMap: null,
    spImg, heroImg, tintedHero, leadPet, ridingInfo,
    get cur() { return cur; },
    get map() { return cur; },
    get terrain() { return cur && cur.terrain; },
    get solid() { return cur && cur.solid; },
    get MW() { return cur && cur.MW; },
    get MH() { return cur && cur.MH; },
    get WW() { return cur && cur.WW; },
    get WH() { return cur && cur.WH; },
    get objs() { return cur && cur.objs; },
    get ixes() { return cur && cur.ixes; },
    get portals() { return cur && cur.portals; },
    get wilds() { return cur && cur.wilds; },
    get npcs() { return cur && cur.npcs; },
    get bots() { return cur && cur.bots; }
  };
})(window.PRIM = window.PRIM || {});
