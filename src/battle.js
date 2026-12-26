/* =====================================================================
   태초기 (PRIMORDIA) — src/battle.js
   사선 대진 5vs5 턴제 전투 · 다굴(합동 공격) · 충성도 불복종 · 올가미 포획
   정령 주술 · AI 자동 전투 · 배속 ×1/×2/×3 · 유인 구슬 연속 전투
   ===================================================================== */
(function (P) {
  'use strict';
  const D = P.D, M = P.M, U = P.U;
  const { $, $$, clamp, rand, randInt, pick } = U;

  const BT = {
    active: false, allies: [], enemies: [], order: [], round: 1, busy: true, phase: '', panel: 'main',
    cur: null, cmdQueue: [], cmdIdx: 0, cmds: {}, sel: 0, mapId: null, boss: false, wildRef: null,
    killed: [], captured: [], speed: 1, auto: false, autoAtk: false, chain: false, hunt: false, result: null,
    wards: { earth: 0, water: 0, fire: 0, wind: 0 }, invert: 0, itemPick: null
  };
  let WIPE_BUSY = false;
  let autoTimer = null;

  const bsleep = ms => U.wait(Math.max(10, ms / BT.speed));

  /* v3 클래식 2000년대 전투: 아군 뒷모습 스프라이트 · 전투 바닥 매핑 */
  const BACK_PET = { earth: 'assets/back_pet_earth.png', water: 'assets/back_pet_water.png', fire: 'assets/back_pet_fire.png', wind: 'assets/back_pet_wind.png' };
  const BACK_BOT = { bot_complete: 'assets/back_hero_m.png', bot_speed: 'assets/back_hero_f.png', bot_heal: 'assets/back_hero_f.png', bot_tank: 'assets/back_hero_m.png' };
  const FLOOR_BG = { village: 'assets/bg_battle_field.png', meadow: 'assets/bg_battle_field.png', cave1: 'assets/bg_battle_cave.png', cave2: 'assets/bg_battle_cave.png', crystal: 'assets/bg_battle_cave.png', raid: 'assets/bg_battle_lava.png' };

  /* ---------------- 사선 대진 (좌상단 적 앞모습 vs 우하단 아군 2열 뒷모습) ----------------
     v3.1 클래식 교과서 2열 대각선 배열 — 좌표는 모두 "발끝 기준점(left, top)".
     · 열 진행 벡터 v = (vx, vy): 같은 열 유닛이 나란히 서는 대각선(우상단 방향 — 배경 모래/잔디 경계와 평행)
     · 열 간격: v에 수직인 단위벡터 p를 따라 앞열↔뒷열을 떨어뜨려 스프라이트·이름표가 절대 안 겹치게
     · 열 정렬: s = k - (count - 1) / 2 → 1명이든 5명이든 항상 그 열의 정중앙에 균형 배치
     · 아군: 앞열 = 펫(뒷모습, 적 쪽) / 뒷열 = 주인공·사냥봇(뒷모습, 우하단)
     · 적  : 앞열 = 아군 쪽(우하단) 최대 3기 / 뒷열 = 좌상단 최대 2기 */
  function formation(side, units, W, H) {
    const n = units.length;
    const compact = W < 900;      // 모바일·좁은 창: CSS(max-width:899px)의 컴팩트 스프라이트와 같은 간격
    const out = new Array(n);
    const place = (k, count, c, vx, vy, row) => {
      const s = k - (count - 1) / 2;
      return { x: c.x + s * vx, y: c.y + s * vy, row };
    };
    if (side === 'enemy') {
      const anyBoss = units.some(u => u && u.boss);   // 보스(최대 186px)는 더 넓은 간격·좌측 중심
      const vx = compact ? (anyBoss ? 110 : 86) : (anyBoss ? 200 : 156);
      const vy = compact ? (anyBoss ? -44 : -34) : (anyBoss ? -85 : -66);
      const front = Math.min(3, n), back = n - front;
      const F = compact ? { x: W * (anyBoss ? 0.46 : 0.42), y: H * 0.30 } : { x: W * (anyBoss ? 0.26 : 0.30), y: H * 0.545 };
      // 뒷열은 앞열의 좌상단(등 뒤) — 유닛 높이(스프라이트+이름표)보다 넉넉히 위/왼쪽
      const B = compact ? { x: F.x - 64, y: F.y - 98 } : { x: F.x - 73, y: F.y - 170 };
      for (let k = 0; k < n; k++) {
        if (k < front) out[k] = place(k, front, F, vx, vy, 'front');
        else out[k] = place(k - front, back, B, vx, vy, 'back');
      }
      return out;
    }
    const vx = compact ? 86 : 160, vy = compact ? -37 : -68;
    const vlen = Math.hypot(vx, vy);
    const px = -vy / vlen, py = vx / vlen;        // v에 수직(우하단 = 아군 배후)
    const sep = compact ? 104 : 185;               // 앞열↔뒷열 수직 간격(px)
    const F = compact ? { x: W * 0.485, y: H * 0.565 } : { x: W * 0.56, y: H * 0.56 };
    const B = { x: F.x + px * sep, y: F.y + py * sep };
    const front = [], back = [];
    units.forEach((u, i) => { (u.kind === 'pet' ? front : back).push(i); });
    while (front.length > 3) back.push(front.pop());
    while (back.length > 4) front.push(back.pop());
    front.forEach((i, s) => { out[i] = place(s, front.length, F, vx, vy, 'front'); });
    back.forEach((i, s) => { out[i] = place(s, back.length, B, vx, vy, 'back'); });
    return out;
  }

  /* ---------------- 적 편성 ---------------- */
  function rollAreaLevel(def) {
    const lo = def.lv[0], hi = def.lv[1];
    const mid = Math.min(hi, lo + Math.ceil((hi - lo) * 0.5));
    return Math.random() < 0.58 ? randInt(lo, mid) : randInt(lo, hi);
  }
  function rollEnemies(mapId, wildRef) {
    const def = D.MAPS[mapId];
    const enemies = [];
    const commonPool = def.pool.filter(id => !D.SPECIES[id].boss && !D.SPECIES[id].rare);
    const commonW = def.pool.map((id, i) => (!D.SPECIES[id].boss && !D.SPECIES[id].rare) ? def.weights[i] : 0).filter((_, i) => !D.SPECIES[def.pool[i]].boss && !D.SPECIES[def.pool[i]].rare);
    if (wildRef && wildRef.boss) {
      enemies.push({ sp: wildRef.sp, lv: wildRef.lv, boss: true });
      const esc = randInt(1, 2);
      for (let i = 0; i < esc; i++) enemies.push({ sp: U.weightedPick(commonPool, commonW), lv: Math.max(def.lv[0], wildRef.lv - 15) });
    } else if (wildRef) {
      enemies.push({ sp: wildRef.sp, lv: wildRef.lv });
      const extra = randInt(def.party[0], def.party[1]) - 1;
      for (let i = 0; i < extra; i++) enemies.push({ sp: U.weightedPick(def.pool, def.weights), lv: rollAreaLevel(def) });
    } else {
      const n = randInt(def.party[0], def.party[1]);
      for (let i = 0; i < n; i++) enemies.push({ sp: U.weightedPick(def.pool, def.weights), lv: rollAreaLevel(def) });
    }
    return enemies.slice(0, 5);
  }

  async function startEncounter(mapId, wildRef, opts) {
    opts = opts || {};
    if (BT.active || WIPE_BUSY) return;
    WIPE_BUSY = true;
    try {
      P.World.Player.path.length = 0; P.World.Player.pending = null;
      if (P.sfx) P.sfx.enc();
      if (P.UI && P.UI.wipe) await P.UI.wipe(true);
      const enemies = rollEnemies(mapId, wildRef);
      startBattle({ enemies, mapId, boss: !!(wildRef && wildRef.boss), wild: wildRef || null, chain: !!opts.chain });
      await U.wait(40);
      if (P.UI && P.UI.wipe) P.UI.wipe(false);
    } finally { WIPE_BUSY = false; }
  }

  /* ---------------- 전투 시작 ---------------- */
  function startBattle(cfg) {
    const g = P.G;
    const hs = M.heroStats(g);
    const ri = M.mountBonus(g);
    const eq = g.equip || {};
    const heroUnit = {
      uid: 'hero', side: 'ally', kind: 'hero', isHero: true, name: g.name,
      img: g.gender === 'f' ? 'assets/back_hero_f.png' : 'assets/back_hero_m.png', emoji: null, tint: null,
      attr: g.attr.slice(), el: M.domEl(g.attr), lv: g.lv,
      maxHp: hs.maxHp, hp: clamp(g.hp, 0, hs.maxHp), maxMp: hs.maxMp, mp: clamp(g.mp, 0, hs.maxMp),
      atk: Math.round(hs.atk * (1 + ri.pct)), def: Math.round(hs.def * (1 + ri.pct)), spd: Math.round(hs.spd * (1 + ri.pct)),
      buff: 0, guard: false, weaponEl: (eq.weapon && eq.weapon.el) || null, armorEl: (eq.armor && eq.armor.el) || null,
      spell: (eq.charm && eq.charm.spell && D.SPELLS[eq.charm.spell]) || null,
      stage: g.rb > 0 ? 'rb' : null, ridePct: ri.pct, el$: null
    };
    if (heroUnit.hp <= 0) heroUnit.hp = Math.max(1, Math.round(heroUnit.maxHp * 0.3));
    BT.allies = [heroUnit];

    // 파티 펫 / AI 사냥봇 (최대 4슬롯)
    for (const l of (g.lineup || [])) {
      if (BT.allies.length >= 5) break;
      if (l.t === 'pet') {
        const pet = g.party.find(p => p.id === l.id); if (!pet) continue;
        const sp = D.SPECIES[pet.sp]; const st = M.petStats(pet);
        let hp = clamp(pet.hp, 0, st.maxHp); if (hp <= 0) hp = Math.max(1, Math.round(st.maxHp * 0.3));
        BT.allies.push({
          uid: pet.id, side: 'ally', kind: 'pet', name: sp.name, img: BACK_PET[sp.el] || sp.img, emoji: null, tint: sp.tint || null,
          attr: M.vecFromEl(sp.el), el: sp.el, lv: pet.lv, maxHp: st.maxHp, hp, maxMp: st.maxMp, mp: clamp(pet.mp, 0, st.maxMp),
          atk: st.atk, def: st.def, spd: st.spd, buff: 0, guard: false, pet, spId: pet.sp, skill: sp.skill,
          loyalty: pet.loyalty, stage: M.evoStage(pet.lv), el$: null
        });
      } else if (l.t === 'bot') {
        const bd = D.BOT_MAP[l.id]; if (!bd) continue;
        const st = M.botStats(bd.id, g.lv);
        BT.allies.push({
          uid: 'bot:' + bd.id, side: 'ally', kind: 'bot', name: bd.name, img: BACK_BOT[bd.id] || 'assets/back_hero_m.png', emoji: null, tint: null, botEmoji: bd.emoji,
          attr: M.vecFromEl(bd.skill.el || 'wind'), el: bd.skill.el || 'wind', lv: g.lv, maxHp: st.maxHp, hp: st.maxHp, maxMp: st.maxMp, mp: st.maxMp,
          atk: st.atk, def: st.def, spd: st.spd, buff: 0, guard: false, skill: bd.skill, botId: bd.id, color: bd.color, el$: null
        });
      }
    }

    BT.enemies = cfg.enemies.slice(0, 5).map((e, i) => {
      const sp = D.SPECIES[e.sp];
      const st = M.enemyStats(e.sp, e.lv);
      const gr = M.rollGrowth(e.sp, e.boss ? 0.05 : 0, e.boss ? 'A' : null);
      return {
        uid: 'e' + i, idx: i, side: 'enemy', kind: 'enemy', name: sp.name, img: sp.img, emoji: null, tint: sp.tint || null,
        attr: M.vecFromEl(sp.el), el: sp.el, lv: e.lv, maxHp: st.maxHp, hp: st.maxHp, maxMp: st.maxMp, mp: st.maxMp,
        atk: st.atk, def: st.def, spd: st.spd, buff: 0, guard: false, skill: sp.skill, spId: e.sp,
        roll: gr.roll, grade: gr.grade, boss: !!e.boss, captured: false, el$: null
      };
    });
    BT.enemies.forEach(e => {
      const dx = g.dex[e.spId] || (g.dex[e.spId] = { seen: 0, caught: 0, best: null });
      dx.seen = (dx.seen || 0) + 1;
    });

    BT.mapId = cfg.mapId; BT.boss = !!cfg.boss; BT.wildRef = cfg.wild || null;
    BT.hunt = !!P.app.autoHunt;
    BT.chain = (!!cfg.chain || BT.hunt) && g.lureLeft > 0;
    if (BT.chain) { g.lureLeft = Math.max(0, g.lureLeft - 1); }
    BT.round = 1; BT.sel = 0; BT.cmds = {}; BT.cmdIdx = 0; BT.cmdQueue = []; BT.cur = null;
    BT.killed = []; BT.captured = []; BT.wards = { earth: 0, water: 0, fire: 0, wind: 0 }; BT.invert = 0;
    BT.itemPick = null; BT.result = null;
    BT.phase = 'intro'; BT.panel = 'main'; BT.busy = true; BT.active = true;
    BT.speed = clamp(g.cfg.speed || 1, 1, 3);
    BT.auto = !!g.cfg.auto;
    P.app.screen = 'battle';
    document.getElementById('hud').classList.add('hidden');
    const stage = document.getElementById('bt-stage');
    const bg = FLOOR_BG[cfg.mapId] || 'assets/bg_battle_field.png';
    stage.style.backgroundImage = `url(${bg})`;
    document.getElementById('battle').classList.remove('hidden');
    hideResultOverlay();
    buildBattleDom();
    syncSpeedUi(); syncAutoUi(); syncAutoAtkUi(); syncHuntUi(); syncPos();
    const names = [...new Set(BT.enemies.map(e => e.name))].join(', ');
    setLog(`야생 ${names}이(가) 나타났다!`);
    updateQueue(); renderPanel();
    clearTimeout(autoTimer);
    setTimeout(() => { if (BT.active) beginRound(); }, 700 / BT.speed);
  }

  function buildBattleDom() {
    const arow = document.getElementById('ally-row'), erow = document.getElementById('enemy-row');
    arow.innerHTML = ''; erow.innerHTML = '';
    const stageEl = document.getElementById('bt-stage');
    const SW = stageEl.clientWidth || P.World.view.w, SH = stageEl.clientHeight || Math.round(P.World.view.h * 0.72);
    stageEl.classList.toggle('crowded', SW < 760 && Math.max(BT.allies.length, BT.enemies.length) >= 4);
    const apos = formation('ally', BT.allies, SW, SH);
    const epos = formation('enemy', BT.enemies, SW, SH);
    BT.allies.forEach((u, i) => {
      const pp = apos[i] || { x: SW * 0.8, y: SH * 0.7 };
      const el = document.createElement('div');
      el.className = `unit ally ${u.kind} row-${pp.row || 'back'}`;
      el.dataset.uid = u.uid;
      el.style.left = pp.x + 'px'; el.style.top = pp.y + 'px';
      el.style.setProperty('--zy', String(Math.round(pp.y)));
      const sh = u.emoji
        ? `<div class="u-sh"><i class="u-shblob"></i></div>`
        : `<div class="u-sh"><img src="${u.img}" alt=""></div>`;
      const stageCls = u.stage === 'rb' ? 'rb' : u.stage === 'ancient' ? 'anc' : u.stage === 'adult' ? 'adu' : '';
      const art = u.emoji
        ? `<div class="u-emoji">${u.emoji}</div>`
        : `<img class="u-img ${stageCls} ${u.tint ? 'tinted' : ''}" src="${u.img}" alt="" ${u.tint ? `style="--tint:${u.tint}"` : ''}>`;
      el.innerHTML = `<div class="u-body">
        ${sh}
        ${art}
        <div class="u-head">
          <div class="u-hp"><i style="width:100%"></i></div>
          <div class="u-name">${U.esc(u.name)} <em>Lv.${u.lv}</em></div>
          ${u.kind === 'pet' && u.loyalty <= 15 ? `<div class="u-loy">💔 충성 ${u.loyalty}</div>` : ''}
        </div>
      </div>`;
      u.el$ = el; arow.appendChild(el);
    });
    BT.enemies.forEach((e, i) => {
      const pp = epos[i] || { x: SW * 0.2, y: SH * 0.4 };
      const el = document.createElement('div');
      el.className = 'unit enemy' + (e.boss ? ' boss' : '') + ' row-' + (pp.row || 'front');
      el.dataset.eidx = String(i);
      el.style.left = pp.x + 'px'; el.style.top = pp.y + 'px';
      el.style.setProperty('--zy', String(Math.round(pp.y)));
      el.innerHTML = `<div class="u-body">
        <div class="u-sh"><img src="${e.img}" alt=""></div>
        <span class="u-tag"></span>
        <img class="u-img ${e.tint ? 'tinted' : ''}" src="${e.img}" alt="" ${e.tint ? `style="--tint:${e.tint}"` : ''}>
        <div class="u-head">
          ${e.boss ? '<span class="u-crown">👑</span>' : ''}
          <div class="u-hp"><i style="width:100%"></i></div>
          <div class="u-name"><span class="u-el el-chip sm ${e.el}">${D.ELS[e.el].name}</span>${U.esc(e.name)} <em>Lv.${e.lv}</em></div>
          <div class="u-cap">포획 ${Math.round(M.captureChance(e, 1) * 100)}%</div>
        </div>
      </div>`;
      e.el$ = el;
      el.addEventListener('click', () => { if (BT.phase === 'input' && !BT.busy && e.hp > 0) { setTarget(i); if (P.sfx) P.sfx.click(); renderPanel(); } else if (BT.phase === 'input' && e.hp > 0) { setTarget(i); } });
      erow.appendChild(el);
    });
    setTarget(0);
  }
  function setTarget(i) {
    let e = BT.enemies[i];
    if (!e || e.hp <= 0) { const f = BT.enemies.find(x => x.hp > 0); if (!f) return; i = f.idx; e = f; }
    BT.sel = i;
    BT.enemies.forEach(en => { if (en.el$) en.el$.classList.toggle('sel', en.idx === i); });
  }
  function currentEnemyTarget() {
    let e = BT.enemies[BT.sel];
    if (e && e.hp > 0) return e;
    e = BT.enemies.find(x => x.hp > 0);
    if (e) setTarget(e.idx);
    return e;
  }
  function focusEnemy() {
    let best = null, bs = 1e9;
    for (const e of BT.enemies) { if (e.hp <= 0) continue; const s = e.hp / e.maxHp; if (s < bs) { bs = s; best = e; } }
    return best;
  }
  function enemyByUid(uid) { return BT.enemies.find(e => e.uid === uid) || null; }
  function allyByUid(uid) { return BT.allies.find(a => a.uid === uid) || null; }
  function aliveAllies() { return BT.allies.filter(a => a.hp > 0); }
  function aliveEnemies() { return BT.enemies.filter(e => e.hp > 0); }
  function refreshUnit(u) {
    if (!u.el$) return;
    const hpB = u.el$.querySelector('.u-hp');
    if (hpB) { hpB.className = 'u-hp ' + M.hpClass(u.hp, u.maxHp); hpB.firstElementChild.style.width = clamp(u.hp / u.maxHp * 100, 0, 100) + '%'; }
    u.el$.classList.toggle('dead', u.hp <= 0 && !u.captured);
    if (u.side === 'enemy') {
      const cap = u.el$.querySelector('.u-cap');
      if (cap) { const pc = Math.round(M.captureChance(u, 1) * 100); cap.textContent = `포획 ${pc}%`; cap.classList.toggle('hi', pc >= 45); }
    }
  }
  function computeOrder() {
    return BT.allies.concat(BT.enemies).filter(u => u.hp > 0)
      .sort((a, b) => (b.spd - a.spd) || (a.side === b.side ? 0 : a.side === 'ally' ? -1 : 1));
  }
  function updateQueue() {
    const rr = document.getElementById('bt-msg');
    if (rr) rr.textContent = `라운드 ${BT.round}` + (P.app.autoHunt ? ' · 제자리' : BT.auto ? ' · AI모드' : BT.autoAtk ? ' · 자동공격' : '');
  }

  /* ---------------- 라운드 / 명령 수집 ---------------- */
  function beginRound() {
    if (!BT.active) return;
    clearTimeout(autoTimer);
    BT.order = computeOrder();
    BT.cmdQueue = BT.order.filter(u => u.side === 'ally');
    BT.cmds = {}; BT.cmdIdx = 0;
    BT.allies.concat(BT.enemies).forEach(u => { if (u.el$) u.el$.classList.remove('turn'); });
    nextCommand();
  }
  function nextCommand() {
    if (!BT.active) return;
    while (BT.cmdIdx < BT.cmdQueue.length && BT.cmdQueue[BT.cmdIdx].hp <= 0) BT.cmdIdx++;
    if (BT.cmdIdx >= BT.cmdQueue.length) { resolveRound(); return; }
    const u = BT.cmdQueue[BT.cmdIdx];
    BT.cur = u;
    BT.phase = 'input'; BT.busy = false; BT.panel = 'main'; BT.itemPick = null;
    BT.allies.concat(BT.enemies).forEach(x => { if (x.el$) x.el$.classList.toggle('turn', x === u); });
    updateQueue(); renderPanel();
    if (BT.auto) {
      clearTimeout(autoTimer);
      autoTimer = setTimeout(() => {
        if (!BT.active || BT.phase !== 'input' || BT.cur !== u || BT.auto !== true) return;
        commitCmd(autoCommand(u));
      }, 130 / BT.speed);
    } else if (BT.autoAtk) {
      clearTimeout(autoTimer);
      autoTimer = setTimeout(() => {
        if (!BT.active || BT.phase !== 'input' || BT.cur !== u || BT.autoAtk !== true) return;
        const t = focusEnemy();
        commitCmd(t ? { type: 'attack', target: t.uid } : { type: 'guard' });
      }, 130 / BT.speed);
    }
  }
  function commitCmd(cmd) {
    if (!BT.active || BT.phase !== 'input') return;
    const u = BT.cur;
    if (!u || u.hp <= 0) { BT.cmdIdx++; nextCommand(); return; }
    BT.cmds[u.uid] = cmd;
    BT.cmdIdx++;
    BT.busy = true; BT.phase = 'wait'; BT.panel = 'main';
    renderPanel();
    if (BT.auto || BT.autoAtk) { clearTimeout(autoTimer); autoTimer = setTimeout(nextCommand, 55 / BT.speed); }
    else nextCommand();
  }

  /* ---------------- 자동 전투 AI ---------------- */
  function autoCommand(u) {
    if (u.isHero) {
      const sp = u.spell;
      const lowAlly = aliveAllies().reduce((a, b) => (b.hp / b.maxHp < a.hp / a.maxHp ? b : a), aliveAllies()[0]);
      if (sp && u.mp >= sp.mp) {
        if (sp.kind === 'heal' && lowAlly && lowAlly.hp / lowAlly.maxHp < 0.6) return { type: 'spell', spellId: sp.id };
        if (sp.kind === 'ward' && BT.wards[sp.el] <= 0 && (BT.round % 4 === 1)) return { type: 'spell', spellId: sp.id };
        if (sp.kind === 'invert' && BT.invert <= 0 && (BT.round % 4 === 1)) return { type: 'spell', spellId: sp.id };
      }
      if (u.hp / u.maxHp < 0.35 && (P.G.inv.meat || 0) > 0) return { type: 'item', item: 'meat', target: u.uid };
      const t = focusEnemy();
      return t ? { type: 'attack', target: t.uid } : { type: 'guard' };
    }
    const sk = u.skill;
    if (sk) {
      const lowAlly = aliveAllies().reduce((a, b) => (b.hp / b.maxHp < a.hp / a.maxHp ? b : a), aliveAllies()[0]);
      if (sk.kind === 'heal') {
        if (lowAlly && lowAlly.hp / lowAlly.maxHp < 0.68 && u.mp >= sk.mp) return { type: 'skill', target: null };
      } else if (sk.kind === 'guard') {
        if (u.hp / u.maxHp < 0.45 && u.mp >= sk.mp) return { type: 'skill', target: null };
      } else if (u.mp >= sk.mp) {
        const nEn = aliveEnemies().length;
        if (!sk.aoe || nEn >= 2 || true) { const t = focusEnemy(); if (t) return { type: 'skill', target: t.uid }; }
      }
    }
    const t = focusEnemy();
    return t ? { type: 'attack', target: t.uid } : { type: 'guard' };
  }
  function enemyCmd(e) {
    const sk = e.skill;
    const enemies = aliveAllies();
    if (!enemies.length) return { type: 'guard' };
    const lowAlly = enemies.reduce((a, b) => (b.hp / b.maxHp < a.hp / a.maxHp ? b : a), enemies[0]);
    if (sk) {
      if (sk.kind === 'heal') {
        const wounded = aliveEnemies().some(en => en.hp / en.maxHp < 0.62);
        if (wounded && e.mp >= sk.mp) return { type: 'skill', target: null };
      } else if (sk.kind === 'damage' && e.mp >= sk.mp && Math.random() < (sk.aoe ? 0.45 : 0.42)) {
        return { type: 'skill', target: (sk.aoe ? null : (Math.random() < 0.6 ? lowAlly.uid : pick(enemies).uid)) };
      }
    }
    if (e.hp / e.maxHp < 0.18 && Math.random() < 0.25) return { type: 'guard' };
    const tgt = Math.random() < 0.6 ? lowAlly : pick(enemies);
    return { type: 'attack', target: tgt.uid };
  }

  /* ---------------- 명령 패널 ---------------- */
  function bindActs(scope) {
    $$('button[data-a]', scope).forEach(b => b.onclick = () => onAction(b.dataset.a));
  }
  function lassoCount() { const inv = P.G.inv; return (inv.lasso || 0) + (inv.lasso2 || 0) + (inv.lasso3 || 0); }
  function onAction(a) {
    if (BT.phase !== 'input' || BT.busy || !BT.cur) return;
    if (P.sfx) P.sfx.click();
    const u = BT.cur;
    if (a === 'attack') { const t = currentEnemyTarget(); if (t) commitCmd({ type: 'attack', target: t.uid }); else commitCmd({ type: 'guard' }); return; }
    if (a === 'guard') { commitCmd({ type: 'guard' }); return; }
    if (a === 'flee') { commitCmd({ type: 'flee' }); return; }
    if (a === 'skill') {
      const sk = u.skill; if (!sk) return;
      const t = (sk.kind === 'heal' || sk.kind === 'guard') ? null : (currentEnemyTarget() || {}).uid;
      if (sk.kind === 'damage' && !t) return;
      commitCmd({ type: 'skill', target: t }); return;
    }
    if (a === 'spell') { BT.panel = 'spell'; renderPanel(); return; }
    if (a === 'capture') { BT.panel = 'capture'; renderPanel(); return; }
    if (a === 'item') { BT.panel = 'item'; renderPanel(); return; }
    if (a === 'back') { BT.panel = 'main'; BT.itemPick = null; renderPanel(); return; }
    if (a === 'spell:cast') { const sp = u.spell; if (sp && u.mp >= sp.mp) commitCmd({ type: 'spell', spellId: sp.id }); return; }
    if (a.startsWith('lasso:')) { const id = a.slice(6); const t = currentEnemyTarget(); if ((P.G.inv[id] || 0) > 0 && t) commitCmd({ type: 'capture', lasso: id, target: t.uid }); return; }
    if (a.startsWith('item:')) { BT.itemPick = a.slice(5); BT.panel = 'allypick'; renderPanel(); return; }
    if (a.startsWith('give:')) { const uid = a.slice(5); if (BT.itemPick) commitCmd({ type: 'item', item: BT.itemPick, target: uid }); return; }
  }
  function renderPanel() {
    const head = document.getElementById('bp-head'), box = document.getElementById('battle-panel');
    if (!head || !box) return;
    const u = BT.cur;
    const cmdEl = document.getElementById('bt-cmd');
    const showCmd = !!(BT.active && BT.phase === 'input' && !BT.busy && u && !BT.auto && !BT.autoAtk);
    if (cmdEl) cmdEl.classList.toggle('hidden', !showCmd);
    if (!showCmd) {
      const msg = document.getElementById('bt-msg');
      let who = '';
      if (BT.active && BT.phase === 'input' && u) who = `${u.name}의 차례 · ${BT.auto ? 'AI모드' : '자동공격'}`;
      else if (BT.phase === 'resolve' && u) who = `${u.name}의 행동!`;
      else if (BT.phase === 'wait' && u) who = `${u.name} 명령 완료`;
      else if (BT.phase === 'end') who = '전투 종료';
      if (msg) msg.textContent = `라운드 ${BT.round}` + (who ? ' · ' + who : '');
      return;
    }
    if (!u) return;
    const pos = `${BT.cmdIdx + 1}/${BT.cmdQueue.length}`;
    if (BT.panel === 'spell') {
      const sp = u.spell;
      head.innerHTML = `<span class="bp-who">✨ 정령 주술</span><span class="bp-hint">장비(부적)에 깃든 주술 · MP ${u.mp}/${u.maxMp}</span>`;
      box.innerHTML = `<div class="acts">
        ${sp ? `<button class="act spell" data-a="spell:cast" ${u.mp >= sp.mp ? '' : 'disabled'}>${sp.icon}<span>${U.esc(sp.name)}</span><small>MP ${sp.mp} · ${sp.kind === 'heal' ? '전체 회복' : sp.kind === 'invert' ? '속성 반전 3턴' : '우대 ×1.25 3턴'}</small></button>`
          : `<button class="act spell" disabled>🔮<span>정령 주술 없음</span><small>부적을 장착해 보세요</small></button>`}
        <button class="act back" data-a="back">↩<span>뒤로</span><small>명령으로</small></button>
      </div>`;
      bindActs(box); return;
    }
    if (BT.panel === 'capture') {
      const e = currentEnemyTarget(); const inv = P.G.inv;
      head.innerHTML = `<span class="bp-who">🪢 올가미 포획</span><span class="bp-hint">대상: ${e ? U.esc(e.name) + ' Lv.' + e.lv : '-'} · 체력이 낮을수록 확률 UP</span>`;
      box.innerHTML = `<div class="acts">
        ${['lasso', 'lasso2', 'lasso3'].map(id => {
          const c = D.CONS[id]; const n = inv[id] || 0; const pc = e ? Math.round(M.captureChance(e, D.LASSO_MUL[id]) * 100) : 0;
          return `<button class="act cap" data-a="lasso:${id}" ${n > 0 && e ? '' : 'disabled'}>${c.ic}<span>${c.name.replace('포획 ', '')}</span><small>보유 ${n} · 성공 ${pc}%</small></button>`;
        }).join('')}
        <button class="act back" data-a="back">↩<span>뒤로</span><small>명령으로</small></button>
      </div>`;
      bindActs(box); return;
    }
    if (BT.panel === 'item') {
      const inv = P.G.inv;
      head.innerHTML = `<span class="bp-who">🎒 아이템</span><span class="bp-hint">아군 1명에게 사용해요</span>`;
      box.innerHTML = `<div class="acts">
        <button class="act item" data-a="item:meat" ${(inv.meat || 0) > 0 ? '' : 'disabled'}>🍖<span>구운 고기 (${inv.meat || 0})</span><small>HP +60</small></button>
        <button class="act item" data-a="item:mpfruit" ${(inv.mpfruit || 0) > 0 ? '' : 'disabled'}>🍇<span>기력열매 (${inv.mpfruit || 0})</span><small>MP +25</small></button>
        <button class="act back" data-a="back">↩<span>뒤로</span><small>명령으로</small></button>
      </div>`;
      bindActs(box); return;
    }
    if (BT.panel === 'allypick') {
      const it = BT.itemPick === 'mpfruit' ? '🍇 기력열매' : '🍖 구운 고기';
      head.innerHTML = `<span class="bp-who">${it} — 누구에게?</span><span class="bp-hint">대상을 골라 주세요</span>`;
      box.innerHTML = `<div class="acts wrap">
        ${aliveAllies().map(a => {
          const ok = BT.itemPick === 'meat' ? a.hp < a.maxHp : a.mp < a.maxMp;
          return `<button class="act item" data-a="give:${a.uid}" ${ok ? '' : 'disabled'}><span>${U.esc(a.name)}</span><small>HP ${a.hp}/${a.maxHp} · MP ${a.mp}/${a.maxMp}</small></button>`;
        }).join('')}
        <button class="act back" data-a="back">↩<span>뒤로</span><small>명령으로</small></button>
      </div>`;
      bindActs(box); return;
    }
    // main panel
    if (u.isHero) {
      const sp = u.spell; const canSpell = !!sp && u.mp >= sp.mp;
      const lassos = lassoCount();
      const items = (P.G.inv.meat || 0) + (P.G.inv.mpfruit || 0);
      head.innerHTML = `<span class="bp-who">${U.esc(u.name)}의 차례 <em style="font-style:normal;font-size:11px;color:#7d6446">${pos}</em></span><span class="bp-hint">대상 탭 변경 · MP ${u.mp}/${u.maxMp}</span>`;
      box.innerHTML = `<div class="acts">
        <button class="act main" data-a="attack">⚔<span>공격</span><small>${D.ELS[u.el].name} · 1.0배</small></button>
        <button class="act spell" data-a="spell" ${canSpell ? '' : 'disabled'}>✨<span>주술</span><small>${sp ? 'MP ' + sp.mp : '부적 없음'}</small></button>
        <button class="act cap" data-a="capture" ${lassos > 0 ? '' : 'disabled'}>🪢<span>포획</span><small>올가미 ${lassos}</small></button>
        <button class="act guard" data-a="guard">🛡<span>방어</span><small>피해 -50%</small></button>
        <button class="act item" data-a="item" ${items > 0 ? '' : 'disabled'}>🎒<span>아이템</span><small>고기 ${P.G.inv.meat || 0} · 열매 ${P.G.inv.mpfruit || 0}</small></button>
        <button class="act run" data-a="flee">🏃<span>도주</span><small>${BT.boss ? '보스 30%' : '60%'}</small></button>
      </div>`;
    } else {
      const sk = u.skill;
      const canSkill = u.mp >= sk.mp;
      const skSub = sk.kind === 'heal' ? '전체 회복' : sk.kind === 'guard' ? '방어 태세' : sk.aoe ? '전체 공격' : '강력 공격';
      const loy = u.kind === 'pet' ? `<span class="tag ${u.loyalty <= 15 ? 'red' : u.loyalty <= 65 ? '' : 'green'}" style="margin-left:4px">충성 ${u.loyalty}</span>` : '';
      head.innerHTML = `<span class="bp-who">${U.esc(u.name)}의 차례 <span class="el-chip sm ${u.el}">${D.ELS[u.el].name}</span>${loy}<em style="font-style:normal;font-size:11px;color:#7d6446">${pos}</em></span><span class="bp-hint">MP ${u.mp}/${u.maxMp}</span>`;
      box.innerHTML = `<div class="acts wrap">
        <button class="act main" data-a="attack">⚔<span>공격</span><small>1.0배 · MP +2</small></button>
        <button class="act skill" data-a="skill" ${canSkill ? '' : 'disabled'}>✨<span>${U.esc(sk.name)}</span><small>MP ${sk.mp} · ${skSub}</small></button>
        <button class="act guard" data-a="guard">🛡<span>방어</span><small>피해 -50%</small></button>
      </div>`;
    }
    bindActs(box);
  }

  /* ---------------- 액션 헬퍼 ---------------- */
  function setLog(t) { const el = document.getElementById('battle-log'); if (el) el.textContent = t; }
  function hideResultOverlay() { const el = document.getElementById('battle-result'); if (el) { el.classList.remove('show'); el.innerHTML = ''; } }
  function lock() { BT.busy = true; BT.phase = 'resolve'; BT.panel = 'main'; renderPanel(); }
  function activeWards() { return D.EL_ORDER.filter(el => BT.wards[el] > 0); }
  async function dash(u, target) {
    if (!u || !u.el$) return;
    if (target && target.el$) {
      const a = u.el$.getBoundingClientRect(), b = target.el$.getBoundingClientRect();
      const dx = (b.left + b.width / 2) - (a.left + a.width / 2);
      const dy = (b.top + b.height * 0.45) - (a.top + a.height * 0.45);
      u.el$.style.setProperty('--lx', (dx * 0.62).toFixed(0) + 'px');
      u.el$.style.setProperty('--ly', (dy * 0.62).toFixed(0) + 'px');
    } else { u.el$.style.setProperty('--lx', '0px'); u.el$.style.setProperty('--ly', '0px'); }
    u.el$.classList.add('acting');
    await bsleep(320);
  }
  function undash(u) { if (u && u.el$) setTimeout(() => { if (u.el$) u.el$.classList.remove('acting'); }, 260 / BT.speed); }
  function floatNum(u, text, cls, tag) {
    if (!u.el$) return;
    const f = document.createElement('div'); f.className = 'fnum ' + (cls || '');
    f.innerHTML = `${text}${tag ? `<span class="ftag">${tag}</span>` : ''}`;
    u.el$.appendChild(f);
    setTimeout(() => f.remove(), 1200 / BT.speed);
  }
  function sparks(u, color) {
    if (!u.el$) return;
    for (let i = 0; i < 6; i++) {
      const s = document.createElement('span'); s.className = 'spark';
      const a = Math.random() * Math.PI * 2, r = 22 + Math.random() * 34;
      s.style.background = color; s.style.boxShadow = `0 0 8px ${color}`;
      s.style.setProperty('--sx', (Math.cos(a) * r).toFixed(0) + 'px');
      s.style.setProperty('--sy', (Math.sin(a) * r).toFixed(0) + 'px');
      s.style.left = (38 + Math.random() * 24) + '%'; s.style.top = (34 + Math.random() * 18) + '%';
      u.el$.appendChild(s); setTimeout(() => s.remove(), 680 / BT.speed);
    }
  }
  function shakeStage() {
    const st = document.getElementById('bt-stage'); if (!st) return;
    st.classList.remove('shake'); void st.offsetWidth; st.classList.add('shake');
    setTimeout(() => st.classList.remove('shake'), 360 / BT.speed);
  }
  function showBadge(text, cls) {
    const host = document.getElementById('bt-badges'); if (!host) return;
    const b = document.createElement('div'); b.className = 'bt-badge ' + (cls || ''); b.textContent = text;
    host.appendChild(b);
    setTimeout(() => b.remove(), 1600 / BT.speed);
  }
  function onUnitDown(u) {
    if (u.side === 'enemy') {
      BT.killed.push(u);
      setLog(`${u.name}이(가) 쓰러졌다!`);
    } else {
      setLog(`${u.name}이(가) 쓰러졌다...`);
      if (u.kind === 'pet' && u.pet) {
        u.loyalty = Math.max(0, u.loyalty - 10);
        u.pet.loyalty = u.loyalty;
        floatNum(u, '충성 -10', 'weak', `충성도 ${u.loyalty}`);
      }
    }
  }
  function applyHit(target, r, opts) {
    opts = opts || {};
    target.hp = Math.max(0, target.hp - r.dmg);
    if (target.el$) {
      target.el$.classList.remove('hit'); void target.el$.offsetWidth; target.el$.classList.add('hit');
      setTimeout(() => { if (target.el$) target.el$.classList.remove('hit'); }, 380 / BT.speed);
    }
    shakeStage();
    const light = opts.color || (r.relation > 0 ? '#ffe680' : r.relation < 0 ? '#b8c4d4' : '#fff2c4');
    let cls = '', tag = '';
    if (r.crit) { cls = 'crit'; tag = '💥 크리티컬! 방어 무시'; if (P.sfx) P.sfx.crit(); }
    else if (r.relation > 0) { cls = 'adv'; tag = `상성 유리 ×${r.mul}`; if (P.sfx) P.sfx.adv(); }
    else if (r.relation < 0) { cls = 'weak'; tag = `상성 불리 ×${r.mul}`; if (P.sfx) P.sfx.weak(); }
    else { if (P.sfx) P.sfx.hit(); }
    const tagAll = (opts.dagul ? `🔥 다굴 ×${opts.dagul} · ` : '') + tag;
    floatNum(target, '-' + r.dmg, cls, tagAll);
    sparks(target, light);
    refreshUnit(target);
    if (target.hp <= 0) onUnitDown(target);
  }

  /* ---------------- 공격/스킬/주술/포획/아이템/방어/도주 ---------------- */
  function attackElVec(u) {
    if (u.isHero && u.weaponEl) return M.vecFromEl(u.weaponEl);
    return u.attr;
  }
  async function resolveAttack(u, target, power, isDagul, dagulN) {
    if (!target || target.hp <= 0) return;
    const elVec = attackElVec(u);
    const hitEl = D.EL_ORDER[elVec.indexOf(Math.max(elVec[0], elVec[1], elVec[2], elVec[3]))];
    setLog(`${u.name}의 ${isDagul ? '합동 공격' : '공격'}! → ${target.name}`);
    await dash(u, target);
    if (target.hp <= 0) { undash(u); return; }
    const r = M.calcDamage(u, target, power, {
      elVec, invert: BT.invert > 0, wards: activeWards(), hitEl
    });
    if (target.armorEl && target.armorEl === hitEl) r.mul = Math.round(r.mul * 0.8 * 100) / 100;
    applyHit(target, r, { dagul: isDagul ? dagulN : null, color: D.ELS[hitEl].light });
    if (!u.isHero) u.mp = Math.min(u.maxMp, u.mp + 2);
    undash(u);
    await bsleep(isDagul ? 420 : 520);
  }
  async function resolveSkill(u, targetUid) {
    const sk = u.skill; if (!sk) return;
    if (u.mp < sk.mp) { setLog(`${u.name}은(는) 기력이 부족해 공격한다!`); const t = enemyByUid(targetUid) && enemyByUid(targetUid).hp > 0 ? enemyByUid(targetUid) : focusEnemy(); if (t) await resolveAttack(u, t, 1, false); return; }
    u.mp -= sk.mp; refreshUnit(u);
    if (sk.kind === 'heal') {
      setLog(`${u.name}의 ${sk.name}! 아군 전체가 회복된다!`);
      if (u.el$) { u.el$.classList.add('acting'); setTimeout(() => { if (u.el$) u.el$.classList.remove('acting'); }, 300 / BT.speed); }
      await bsleep(280);
      if (P.sfx) P.sfx.heal();
      let healed = 0;
      for (const a of aliveAllies()) {
        const heal = Math.round(a.maxHp * sk.healPct);
        const before = a.hp; a.hp = Math.min(a.maxHp, a.hp + heal);
        if (a.hp > before) { floatNum(a, '+' + (a.hp - before), 'heal', sk.name); sparks(a, '#9fe8ff'); healed++; }
        refreshUnit(a);
      }
      if (!healed) setLog(`${u.name}의 ${sk.name}! (모두 건강하다)`);
      await bsleep(620); return;
    }
    if (sk.kind === 'guard') {
      u.guard = true; u.buff = Math.min(3, (u.buff || 0) + 1);
      setLog(`${u.name}의 ${sk.name}! 철벽 방어 태세 (피해 -50%, 공격↑)`);
      if (P.sfx) P.sfx.buff();
      floatNum(u, '철벽', 'mp', sk.name); sparks(u, '#9fd3ff'); refreshUnit(u);
      await bsleep(560); return;
    }
    const elVec = sk.el ? M.vecFromEl(sk.el) : u.attr;
    const hitEl = sk.el || u.el;
    if (sk.aoe) {
      setLog(`${u.name}의 ${sk.name}! 모든 적을 공격한다!`);
      await dash(u, null);
      if (P.sfx) P.sfx.adv();
      const aoeTargets = u.side === 'ally' ? aliveEnemies() : aliveAllies();
      for (const t of aoeTargets) {
        if (t.hp <= 0) continue;
        const r = M.calcDamage(u, t, sk.power, { elVec, invert: BT.invert > 0, wards: u.side === 'ally' ? activeWards() : null, hitEl });
        if (t.armorEl && t.armorEl === hitEl) r.mul = Math.round(r.mul * 0.8 * 100) / 100;
        applyHit(t, r, { color: D.ELS[hitEl].light });
        await bsleep(200);
        if (checkEnd()) return;
      }
      undash(u); await bsleep(420); return;
    }
    let t = enemyByUid(targetUid);
    if (u.side === 'ally') { if (!t || t.hp <= 0) t = focusEnemy(); }
    else { t = allyByUid(targetUid) || aliveAllies()[0]; }
    if (!t || t.hp <= 0) { setLog(`${u.name}의 ${sk.name}! (대상 없음)`); return; }
    setLog(`${u.name}의 ${sk.name}! → ${t.name}`);
    await dash(u, t);
    const r = M.calcDamage(u, t, sk.power, { elVec, invert: BT.invert > 0, wards: u.side === 'ally' ? activeWards() : null, hitEl });
    if (t.armorEl && t.armorEl === hitEl) r.mul = Math.round(r.mul * 0.8 * 100) / 100;
    applyHit(t, r, { color: D.ELS[hitEl].light });
    undash(u); await bsleep(620);
  }
  async function resolveSpell(u, spellId) {
    const sp = D.SPELLS[spellId]; if (!sp) return;
    if (u.mp < sp.mp) { setLog('기력이 부족하다!'); return; }
    u.mp -= sp.mp; refreshUnit(u);
    setLog(`${u.name}의 정령 주술 — ${sp.name}!`);
    if (u.el$) { u.el$.classList.add('acting'); setTimeout(() => { if (u.el$) u.el$.classList.remove('acting'); }, 300 / BT.speed); }
    await bsleep(280);
    if (P.sfx) P.sfx.spell();
    if (sp.kind === 'heal') {
      for (const a of aliveAllies()) {
        const heal = Math.round(a.maxHp * sp.pct);
        const before = a.hp; a.hp = Math.min(a.maxHp, a.hp + heal);
        if (a.hp > before) { floatNum(a, '+' + (a.hp - before), 'heal', '생명의 치유'); sparks(a, '#9fe8ff'); }
        refreshUnit(a);
      }
      showBadge('💚 생명의 치유', 'blue');
    } else if (sp.kind === 'ward') {
      BT.wards[sp.el] = sp.turns;
      showBadge(`${sp.icon} ${sp.name}!`, 'purple');
      floatNum(u, '우대 ×1.25', 'mp', `${D.ELS[sp.el].full} 속성 3턴`);
    } else if (sp.kind === 'invert') {
      BT.invert = sp.turns;
      showBadge('🌈 오로라 속성 반전!', 'purple');
      floatNum(u, '속성 반전!', 'mp', '유리 ↔ 불리 3턴');
    }
    await bsleep(640);
  }
  async function resolveGuard(u, silent) {
    u.guard = true;
    const gain = Math.ceil(u.maxMp * 0.3);
    const before = u.mp; u.mp = Math.min(u.maxMp, u.mp + gain);
    if (!silent) setLog(`${u.name}이(가) 방어 태세! (피해 -50%, MP +${u.mp - before})`);
    if (P.sfx) P.sfx.buff();
    floatNum(u, '+' + (u.mp - before) + ' MP', 'mp', '방어 태세');
    sparks(u, '#9fd3ff'); refreshUnit(u);
    await bsleep(460);
  }
  async function resolveItem(u, cmd) {
    const g = P.G; const it = cmd.item; const t = allyByUid(cmd.target) || u;
    if ((g.inv[it] || 0) <= 0) return;
    if (it === 'meat' && t.hp >= t.maxHp) { setLog(`${t.name}은(는) 이미 건강하다!`); return; }
    if (it === 'mpfruit' && t.mp >= t.maxMp) { setLog(`${t.name}은(는) 기력이 가득하다!`); return; }
    g.inv[it]--; if (P.Save) P.Save.autosave();
    if (it === 'meat') {
      const before = t.hp; t.hp = Math.min(t.maxHp, t.hp + 60);
      setLog(`${u.name}이(가) ${t.name}에게 구운 고기를 먹였다! (HP +${t.hp - before})`);
      if (P.sfx) P.sfx.heal();
      floatNum(t, '+' + (t.hp - before), 'heal', '구운 고기'); sparks(t, '#9fe87a');
      if (t.kind === 'pet' && t.pet) { t.loyalty = Math.min(100, t.loyalty + 10); t.pet.loyalty = t.loyalty; }
    } else {
      const before = t.mp; t.mp = Math.min(t.maxMp, t.mp + 25);
      setLog(`${u.name}이(가) ${t.name}에게 기력열매를 먹였다! (MP +${t.mp - before})`);
      if (P.sfx) P.sfx.buff();
      floatNum(t, '+' + (t.mp - before) + ' MP', 'mp', '기력열매'); sparks(t, '#8fd3ff');
    }
    refreshUnit(t);
    await bsleep(560);
  }
  async function resolveCapture(u, cmd) {
    const g = P.G; const id = cmd.lasso;
    if ((g.inv[id] || 0) <= 0) { setLog('올가미가 없다!'); return; }
    const target = enemyByUid(cmd.target) || focusEnemy(); if (!target || target.hp <= 0) return;
    if (g.party.length >= D.PARTY_MAX && g.box.length >= D.BOX_MAX) { setLog('파티와 우리가 가득 차 포획할 수 없다!'); return; }
    g.inv[id]--; if (P.Save) P.Save.autosave();
    const p = M.captureChance(target, D.LASSO_MUL[id]);
    setLog(`${u.name}이(가) ${D.CONS[id].name}을(를) 던졌다! (성공 확률 ${Math.round(p * 100)}%)`);
    if (P.sfx) P.sfx.throw();
    if (u.el$) { u.el$.classList.add('acting'); setTimeout(() => { if (u.el$) u.el$.classList.remove('acting'); }, 280 / BT.speed); }
    await bsleep(300);
    if (target.el$) target.el$.classList.add('capturing');
    await bsleep(380);
    for (let i = 0; i < 3; i++) {
      if (target.el$) {
        target.el$.classList.remove('wig1', 'wig2', 'wig3'); void target.el$.offsetWidth;
        target.el$.classList.add('wig' + (i + 1));
      }
      if (P.sfx) P.sfx.wiggle(i);
      setLog(`${target.name}... 올가미가 ${i === 0 ? '흔들' : i === 1 ? '또 흔들' : '크게 흔들'}인다! (${i + 1}/3)`);
      await bsleep(460);
    }
    const success = Math.random() < p;
    if (target.el$) target.el$.classList.remove('capturing', 'wig1', 'wig2', 'wig3');
    await bsleep(180);
    if (success) {
      if (P.sfx) P.sfx.capOk();
      const sp = D.SPECIES[target.spId];
      const pet = M.makePet(target.spId, target.lv, { roll: target.roll, loyalty: 55 });
      const dx = g.dex[target.spId] || (g.dex[target.spId] = { seen: 0, caught: 0, best: null });
      dx.seen = Math.max(1, dx.seen || 0); dx.caught = (dx.caught || 0) + 1;
      if (!dx.best || M.gradeRank(pet.grade) < M.gradeRank(dx.best)) dx.best = pet.grade;
      let where;
      if (g.party.length < D.PARTY_MAX) { g.party.push(pet); where = 'party'; }
      else { g.box.push(pet); where = 'box'; }
      if (where === 'party' && g.lineup.length < D.LINEUP_MAX && !g.lineup.some(l => l.t === 'pet' && l.id === pet.id)) g.lineup.push({ t: 'pet', id: pet.id });
      target.captured = true; target.hp = 0;
      if (target.el$) { target.el$.classList.add('captured'); target.el$.classList.remove('sel', 'turn'); }
      BT.captured.push(pet);
      setLog(`🎉 ${sp.name} 포획 성공! (성장률 ${pet.grade})`);
      if (P.Save) { P.Save.questCapture(target.spId); P.Save.saveNow(); }
      // 성장률 계산기 결과 시트 (캡처 결과)
      if (P.UI && P.UI.openCaptureResult) await P.UI.openCaptureResult(pet, where);
    } else {
      if (P.sfx) P.sfx.capFail();
      floatNum(target, '실패', 'weak');
      setLog(`${target.name}이(가) 올가미를 풀고 도망쳤다!`);
      await bsleep(560);
    }
  }
  async function resolveFlee(u) {
    const chance = BT.boss ? 0.3 : 0.6;
    setLog(`${u.name}이(가) 도망칠 준비를 한다...`);
    await bsleep(480);
    if (Math.random() < chance) {
      setLog('무사히 도망쳤다!'); if (P.sfx) P.sfx.click();
      await bsleep(380);
      endBattle('flee');
    } else {
      if (P.sfx) P.sfx.deny();
      setLog('도망치지 못했다!'); if (P.UI) P.UI.toast('도망치지 못했어요!');
      await bsleep(520);
    }
  }

  /* ---------------- 라운드 해결 (다굴 그룹핑) ---------------- */
  function checkEnd() {
    if (!BT.active) return true;
    const enemiesLeft = BT.enemies.some(e => e.hp > 0);
    const alliesLeft = BT.allies.some(a => a.hp > 0);
    if (!enemiesLeft) { endBattle('win'); return true; }
    if (!alliesLeft) { endBattle('lose'); return true; }
    return false;
  }
  async function resolveRound() {
    if (!BT.active) return;
    BT.phase = 'resolve'; BT.busy = true; BT.panel = 'main'; renderPanel();
    BT.order = computeOrder();
    const actions = [];
    for (const u of BT.order) {
      if (u.hp <= 0) continue;
      if (u.side === 'ally') { const c = BT.cmds[u.uid]; if (c) actions.push({ u, cmd: c, used: false }); }
      else actions.push({ u, cmd: enemyCmd(u), used: false });
    }
    for (let i = 0; i < actions.length; i++) {
      if (!BT.active) return;
      const a = actions[i]; if (a.used) continue;
      const u = a.u; if (u.hp <= 0) continue;
      BT.cur = u;
      BT.allies.concat(BT.enemies).forEach(x => { if (x.el$) x.el$.classList.toggle('turn', x === u); });
      updateQueue();
      await bsleep(120);
      if (!BT.active) return;

      // 펫 충성도 불복종 ("NO!")
      if (u.kind === 'pet') {
        const ch = M.disobeyChance(u.loyalty);
        if (ch > 0 && Math.random() < ch) {
          a.used = true;
          showBadge('NO! 불복종', 'blue');
          floatNum(u, 'NO!', 'no', `충성도 ${u.loyalty} · 말을 듣지 않는다`);
          setLog(`${u.name}: "NO!" — 충성도가 낮아 불복종했다! (충성도 ${u.loyalty})`);
          if (P.sfx) P.sfx.no();
          await resolveGuard(u, true);
          if (checkEnd()) return;
          continue;
        }
      }

      if (a.cmd.type === 'attack' && u.side === 'ally') {
        const target0 = (enemyByUid(a.cmd.target) && enemyByUid(a.cmd.target).hp > 0) ? enemyByUid(a.cmd.target) : focusEnemy();
        if (!target0) { checkEnd(); return; }
        // 같은 턴 · 같은 적 · 순발력 ±25% 이내 일반 공격 아군 → 다굴 그룹
        const group = [a];
        for (let j = i + 1; j < actions.length; j++) {
          const b = actions[j];
          if (b.used || b.u.hp <= 0 || b.u.side !== 'ally') continue;
          if (b.cmd.type !== 'attack') continue;
          if (b.cmd.target !== target0.uid && !(enemyByUid(b.cmd.target) && enemyByUid(b.cmd.target) === target0)) continue;
          if (!M.withinDagulRange(u.spd, b.u.spd)) continue;
          group.push(b);
        }
        if (group.length >= 2) {
          const bonus = M.dagulBonus(group.length);
          showBadge(`🔥 다굴 ×${group.length}!`, '');
          setLog(`🔥 다굴! ${group.map(x => x.u.name).join(' + ')} 합동 공격! (위력 ×${bonus.toFixed(2)})`);
          if (P.sfx) P.sfx.adv();
          for (const m of group) {
            m.used = true;
            if (m.u.hp <= 0) continue;
            const tgt = target0.hp > 0 ? target0 : focusEnemy();
            if (!tgt) break;
            await resolveAttack(m.u, tgt, bonus, true, group.length);
            if (!BT.active) return;
            await bsleep(140);
          }
          if (checkEnd()) return;
          await bsleep(220);
          continue;
        }
        a.used = true;
        await resolveAttack(u, target0, 1, false);
        if (checkEnd()) return;
        await bsleep(180);
        continue;
      }

      a.used = true;
      if (a.cmd.type === 'attack') {
        if (u.side === 'ally') { const t = (enemyByUid(a.cmd.target) && enemyByUid(a.cmd.target).hp > 0) ? enemyByUid(a.cmd.target) : focusEnemy(); if (t) await resolveAttack(u, t, 1, false); }
        else { const t = allyByUid(a.cmd.target) && allyByUid(a.cmd.target).hp > 0 ? allyByUid(a.cmd.target) : aliveAllies()[0]; if (t) await resolveAttack(u, t, 1, false); }
      } else if (a.cmd.type === 'skill') {
        await resolveSkill(u, a.cmd.target);
      } else if (a.cmd.type === 'spell') {
        await resolveSpell(u, a.cmd.spellId);
      } else if (a.cmd.type === 'capture') {
        await resolveCapture(u, a.cmd);
      } else if (a.cmd.type === 'item') {
        await resolveItem(u, a.cmd);
      } else if (a.cmd.type === 'guard') {
        await resolveGuard(u);
      } else if (a.cmd.type === 'flee') {
        await resolveFlee(u);
        if (!BT.active) return;
      }
      if (checkEnd()) return;
      await bsleep(160);
    }
    if (!BT.active) return;
    // 라운드 종료: 주술 지속시간 감소
    D.EL_ORDER.forEach(el => { if (BT.wards[el] > 0) BT.wards[el]--; });
    if (BT.invert > 0) BT.invert--;
    BT.allies.concat(BT.enemies).forEach(x => { if (x.el$) { x.el$.classList.remove('turn'); } });
    if (checkEnd()) return;
    await bsleep(200);
    if (!BT.active) return;
    BT.round++;
    beginRound();
  }

  /* ---------------- 전투 종료 · 보상 ---------------- */
  function showWinOverlay(info) {
    const el = document.getElementById('battle-result');
    const sub = info.names.length ? `${info.names.join(', ')}을(를) 물리쳤다!` : '야생 공룡을 모두 사로잡았다!';
    const rows = [];
    if (info.exp > 0) rows.push(`<div class="br-row"><span>획득 EXP</span><b>+${info.exp}</b></div>`);
    if (info.stones > 0) rows.push(`<div class="br-row"><span>획득 석기</span><b>🪨 +${info.stones}</b></div>`);
    if (info.drops.length) {
      const agg = {};
      info.drops.forEach(d => { const key = d.mat + ':' + d.grade; agg[key] = (agg[key] || 0) + 1; });
      const chips = Object.entries(agg).map(([k, n]) => { const [mat, gr] = k.split(':'); return `<span class="need-chip">${D.MATS[mat].icon} ${D.MATS[mat].name} ${gr}등급 ×${n}</span>`; }).join('');
      rows.push(`<div class="br-row"><span>획득 소재</span><div class="br-chips">${chips}</div></div>`);
    }
    if (info.captured.length) rows.push(`<div class="br-row"><span>새 동료</span><div class="br-chips">${info.captured.map(c => `<span class="need-chip">${c.name} <span class="gb sm ${M.gradeClass(c.grade)}" style="height:18px;min-width:18px;font-size:10px">${c.grade}</span></span>`).join('')}</div></div>`);
    info.ups.forEach(u => rows.push(`<div class="br-up">⬆ ${U.esc(u.who)} Lv.${u.lv} 달성!${u.pts ? ` (자유 스탯 +${u.pts}P)` : ''}</div>`));
    info.evos.forEach(e => rows.push(`<div class="br-up evo">✦ ${U.esc(e.who)}이(가) ${M.evoName(e.stage)}(으)로 진화했다! ✦</div>`));
    info.notes.forEach(n => rows.push(`<div class="br-up warn">${n}</div>`));
    const hunt = !!P.app.autoHunt && P.World.cur && !P.World.cur.def.safe;
    const lureLeft = P.G.lureLeft || 0;
    const chain = (BT.chain && lureLeft > 0) || hunt;
    const subExtra = hunt
      ? `<br><b style="color:#9a4e2a">🔁 제자리 자동사냥</b>${lureLeft > 0 ? ` · 유인 구슬 ${lureLeft}회` : ''} — 다음 전투 준비 중...`
      : chain ? `<br><b style="color:#9a4e2a">유인 구슬 연속 전투</b> · 남은 ${lureLeft}회` : '';
    el.innerHTML = `<div class="br-card">
      <div class="br-title">${hunt ? '승리! 🔁' : chain ? '🔮 연속 전투!' : '승리! 🎉'}</div>
      <div class="br-sub">${U.esc(sub)}${subExtra}</div>
      <div class="br-rows">${rows.join('')}</div>
      <div class="br-btns">
        ${chain ? `<button class="btn btn-primary btn-xl" id="br-continue">🔮 다음 전투 (자동 진행 중...)</button>`
          : `<button class="btn btn-primary btn-xl" id="br-continue">탐험 계속하기</button>`}
        <button class="btn btn-ghost" id="br-village">🏕 마을로 돌아가기</button>
      </div>
    </div>`;
    el.classList.add('show');
    document.getElementById('br-continue').onclick = () => { if (P.sfx) P.sfx.click(); hideResultOverlay(); leaveBattle(); };
    document.getElementById('br-village').onclick = () => { if (P.sfx) P.sfx.click(); hideResultOverlay(); leaveBattle(true); };
    if (hunt) {
      // 제자리 자동사냥: 전투가 끝나면 짧은 대기(배속 반영) 후 제자리에서 바로 다음 전투
      clearTimeout(autoTimer);
      autoTimer = setTimeout(() => {
        if (BT.phase !== 'end') return;
        const el2 = document.getElementById('battle-result'); if (!el2 || !el2.classList.contains('show')) return;
        if (!(P.app.autoHunt && P.World.cur && !P.World.cur.def.safe)) return;
        hideResultOverlay();
        const enemies = rollEnemies(BT.mapId, null);
        startBattle({ enemies, mapId: BT.mapId, boss: false, wild: null, chain: true });
      }, 1100 / BT.speed);
    }
  }
  function showLoseOverlay() {
    const el = document.getElementById('battle-result');
    el.innerHTML = `<div class="br-card">
      <div class="br-title lose">파티가 쓰러졌다...</div>
      <div class="br-sub">정신을 차려 보니 초원 거점 마을의 모닥불 앞이었다.<br>다행히 <b style="color:#9a4e2a">석기는 하나도 잃지 않았고</b>, 파티의 HP와 MP가 모두 회복됐다.</div>
      <div class="br-btns"><button class="btn btn-primary btn-xl" id="br-village2">🔥 모닥불로 돌아가기</button></div>
    </div>`;
    el.classList.add('show');
    document.getElementById('br-village2').onclick = () => { if (P.sfx) P.sfx.click(); hideResultOverlay(); leaveBattle(true); };
  }
  function leaveBattle(toVillage) {
    clearTimeout(autoTimer);
    BT.active = false; BT.busy = true; BT.phase = 'end';
    if (P.UI) P.UI.closeAllSheets();
    document.getElementById('battle').classList.add('hidden');
    document.getElementById('hud').classList.remove('hidden');
    P.app.screen = 'field';
    const W = P.World, Pl = W.Player;
    if (toVillage) { W.enterMap('village', { x: 21.2 * W.TILE, y: 19.6 * W.TILE }, { silent: true }); }
    else {
      if (!W.canStand(W.cur, Pl.x, Pl.y)) W.enterMap(W.cur.id, null, { silent: true });
      Pl.grace = 1.6; Pl.encGauge = 0; Pl.path.length = 0; Pl.pending = null;
      W.cam.x = Pl.x; W.cam.y = Pl.y - 16;
      if (P.G) { P.G.x = Math.round(Pl.x); P.G.y = Math.round(Pl.y); }
    }
    Pl.portalLock = 1.5;
    if (toVillage && P.app.autoHunt) setAutoHunt(false);
    if (P.UI) { P.UI.updateHud(); W.drawMiniMap(); W.showBanner?.(W.cur ? `${W.cur.def.icon || ''} ${W.cur.def.name}` + (W.cur.def.safe ? ' · 안전지대' : ` · Lv.${W.cur.def.lv[0]}~${W.cur.def.lv[1]}`) : ''); }
    if (P.Save) P.Save.saveNow();
    // 제자리 자동사냥 중 도주/계속하기 → 잠시 후 제자리에서 다음 전투
    if (P.app.autoHunt && !toVillage && W.cur && !W.cur.def.safe && P.app.screen === 'field') {
      setTimeout(() => { if (P.app.autoHunt && P.app.screen === 'field' && !BT.active) startEncounter(W.cur.id, null, { chain: (P.G.lureLeft || 0) > 0 }); }, 550);
    }
  }
  function endBattle(result) {
    if (BT.phase === 'end') return;
    BT.active = false; BT.busy = true; BT.phase = 'end'; BT.panel = 'main'; BT.result = result;
    const g = P.G;
    const info = { result, exp: 0, stones: 0, ups: [], evos: [], captured: BT.captured.slice(), names: [], drops: [], notes: [] };
    BT.killed.forEach(e => { if (!info.names.includes(e.name)) info.names.push(e.name); });
    if (result === 'win') {
      // 경험치 · 석기 · 소재 드롭
      BT.killed.forEach(e => {
        const ex = M.enemyExp(e.spId, e.lv, e.boss);
        info.exp += ex;
        info.stones += M.enemyStones(e.spId, e.lv, e.boss);
        const sp = D.SPECIES[e.spId];
        const nDrop = e.boss ? 3 : (Math.random() < 0.72 ? 1 : 0) + (Math.random() < 0.22 ? 1 : 0);
        for (let k = 0; k < nDrop; k++) {
          const mat = pick(sp.drops);
          const grade = M.matGradeForLevel(e.lv);
          info.drops.push({ mat, grade });
          P.Save.addMat(mat, grade, 1);
        }
        P.Save.questKill(e.spId);
      });
      P.Save.addStones(info.stones);
      // 주인공
      const heroU = BT.allies.find(a => a.isHero);
      const hUps = P.Save.gainHeroExp(info.exp);
      if (hUps.length) {
        const hs = M.heroStats(g);
        if (heroU) { heroU.lv = g.lv; heroU.maxHp = hs.maxHp; heroU.maxMp = hs.maxMp; heroU.atk = hs.atk; heroU.def = hs.def; heroU.spd = hs.spd; heroU.hp = hs.maxHp; heroU.mp = hs.maxMp; }
        info.ups.push({ who: g.name, lv: g.lv, pts: hUps.length * 3 });
      }
      // 파티 펫 (출전 펫 전체 경험치)
      BT.allies.filter(a => a.kind === 'pet' && a.pet).forEach(a => {
        const pet = a.pet;
        const ev = P.Save.gainPetExp(pet, info.exp);
        if (ev.length) {
          const st2 = M.petStats(pet); pet.hp = st2.maxHp; pet.mp = st2.maxMp;
          a.lv = pet.lv; a.maxHp = st2.maxHp; a.maxMp = st2.maxMp; a.atk = st2.atk; a.def = st2.def; a.spd = st2.spd;
          info.ups.push({ who: a.name, lv: pet.lv });
          ev.forEach(x => { if (x.evo) info.evos.push({ who: a.name, stage: x.evo }); });
        }
      });
      // 충성도: 승리 시 출전 펫 +2
      BT.allies.filter(a => a.kind === 'pet' && a.pet).forEach(a => {
        if (a.hp > 0) { a.loyalty = Math.min(100, a.loyalty + 2); }
        a.pet.loyalty = a.loyalty;
        if (a.pet.loyalty <= 15) info.notes.push(`💔 ${a.name} 충성도가 위험해요 (${a.pet.loyalty}) — 충성 먹이로 케어하세요!`);
        else if (a.pet.loyalty <= 65) info.notes.push(`⚠️ ${a.name} 충성도 ${a.pet.loyalty} — 65 이하에선 가끔 "NO!" 불복종!`);
      });
      // 영구 성장: 승리한 출전 펫도 파티 외 펫은 경험치 없음
      if (P.sfx) P.sfx.victory();
      if (info.evos.length) setTimeout(() => { if (P.sfx) P.sfx.evo(); }, 600);
      else if (info.ups.length) setTimeout(() => { if (P.sfx) P.sfx.lvl(); }, 350);
    }
    if (result === 'win') {
      BT.allies.forEach(a => {
        if (a.hp <= 0) { a.hp = Math.max(1, Math.round(a.maxHp * 0.25)); a.mp = Math.max(a.mp, Math.round(a.maxMp * 0.5)); if (a.el$) a.el$.classList.remove('dead'); }
      });
    }
    if (result === 'lose') {
      const hs = M.heroStats(g); g.hp = hs.maxHp; g.mp = hs.maxMp;
      g.party.forEach(d => { const st = M.petStats(d); d.hp = st.maxHp; d.mp = st.maxMp; });
      g.lureLeft = 0; BT.chain = false;
      if (P.app.autoHunt) setAutoHunt(false);
    } else {
      BT.allies.forEach(a => {
        if (a.isHero) { g.hp = a.hp; g.mp = a.mp; }
        else if (a.pet) { a.pet.hp = a.hp; a.pet.mp = a.mp; a.pet.loyalty = a.loyalty; }
      });
    }
    // 야생 정리
    if (BT.wildRef && P.World.cur && P.World.cur.id === BT.mapId) {
      const cur = P.World.cur;
      if (cur.wilds.includes(BT.wildRef)) {
        if (BT.wildRef.boss) cur.bossGone[BT.wildRef.id] = 90;
        cur.wilds = cur.wilds.filter(x => x !== BT.wildRef);
      }
      if (result === 'win') {
        const def = D.MAPS[BT.mapId];
        const cnt = cur.wilds.filter(w => !w.boss).length;
        if (cnt < (def.wildCount || 8)) {
          for (let t = 0; t < 200; t++) {
            const tx = randInt(2, cur.MW - 3), ty = randInt(2, cur.MH - 3);
            if (cur.solid[ty * cur.MW + tx]) continue;
            if (Math.hypot((tx + 0.5) * 48 - P.World.Player.x, (ty + 0.5) * 48 - P.World.Player.y) < 220) continue;
            cur.wilds.push({ id: U.uid(), sp: U.weightedPick(def.pool, def.weights), lv: rollAreaLevel(def), x: (tx + 0.5) * 48, y: (ty + 0.5) * 48, hx: (tx + 0.5) * 48, hy: (ty + 0.5) * 48, tx: 0, ty: 0, speed: 34, think: 0, moving: false, face: 1, boss: false, r: 15, bob: Math.random() * 6 });
            break;
          }
        }
      }
    }
    if (P.Save) P.Save.saveNow();
    if (result === 'win') showWinOverlay(info);
    else if (result === 'lose') { if (P.sfx) P.sfx.defeat(); showLoseOverlay(); }
    else { hideResultOverlay(); leaveBattle(); if (P.UI) P.UI.toast('무사히 도망쳤어요!'); }
  }

  /* ---------------- 하단 나무 판자 상태바 · 배속 · AI모드 · 자동공격 · 제자리 자동사냥 ---------------- */
  function setWbToggle(id, on) {
    const b = document.getElementById(id); if (!b) return;
    b.classList.toggle('on', !!on);
    const t = b.querySelector('b'); if (t) t.textContent = on ? 'ON' : 'OFF';
  }
  function syncSpeedUi() {
    const b = document.getElementById('bt-speed'); if (b) b.textContent = '×' + BT.speed;
    const f = document.getElementById('fw-speed'); if (f) f.textContent = '×' + BT.speed;
    const bt = document.getElementById('battle'); if (bt) bt.style.setProperty('--bspd', String(BT.speed));
  }
  function syncAutoUi() {
    setWbToggle('bt-ai', !!BT.auto);
    setWbToggle('fw-ai', !!BT.auto);
    const h = document.getElementById('hud-auto'); if (h) h.textContent = BT.auto ? 'ON' : 'OFF';
    const pill = document.getElementById('btn-auto'); if (pill) pill.classList.toggle('on', !!BT.auto);
  }
  function syncAutoAtkUi() { setWbToggle('bt-auto', !!BT.autoAtk); }
  function syncHuntUi() { const on = !!P.app.autoHunt; setWbToggle('bt-autohunt', on); setWbToggle('fw-autohunt', on); }
  function syncPos() {
    const b = document.getElementById('bt-pos'); if (!b) return;
    const Pl = P.World.Player, TILE = P.World.TILE || 48;
    b.textContent = `동: ${Math.floor(Pl.x / TILE)}, 남: ${Math.floor(Pl.y / TILE)}`;
  }
  function cycleSpeed() {
    BT.speed = BT.speed >= 3 ? 1 : BT.speed + 1;
    P.G.cfg.speed = BT.speed; syncSpeedUi(); if (P.sfx) P.sfx.click();
    if (P.Save) P.Save.autosave();
  }
  function toggleAuto(force) {
    BT.auto = force == null ? !BT.auto : !!force;
    P.G.cfg.auto = BT.auto; syncAutoUi(); renderPanel();
    if (P.sfx) P.sfx.click();
    if (BT.active && BT.phase === 'input' && !BT.busy && BT.auto) {
      const u = BT.cur;
      commitCmd(autoCommand(u));
    }
    if (P.Save) P.Save.autosave();
  }
  function toggleAutoAtk(force) {
    BT.autoAtk = force == null ? !BT.autoAtk : !!force;
    syncAutoAtkUi(); renderPanel();
    if (P.sfx) P.sfx.click();
    if (BT.active && BT.phase === 'input' && !BT.busy && BT.autoAtk && !BT.auto) {
      const t = focusEnemy();
      commitCmd(t ? { type: 'attack', target: t.uid } : { type: 'guard' });
    }
  }
  function setAutoHunt(on) {
    P.app.autoHunt = !!on;
    if (P.app.autoHunt && !BT.auto) { BT.auto = true; if (P.G) P.G.cfg.auto = true; syncAutoUi(); }
    syncHuntUi(); updateQueue();
    if (P.Save) P.Save.autosave();
  }
  function toggleAutoHunt(force) {
    const on = force == null ? !P.app.autoHunt : !!force;
    const cur = P.World.cur;
    if (on) {
      const inBattle = BT.active;
      if (!cur || (!inBattle && cur.def.safe)) { if (P.UI) P.UI.toast('사냥터에서 켤 수 있어요'); return; }
      const Pl = P.World.Player; Pl.path.length = 0; Pl.pending = null;
      setAutoHunt(true);
      if (P.sfx) P.sfx.click();
      if (P.UI) P.UI.toast('🔁 제자리 자동사냥 ON — 이 자리에서 계속 사냥해요');
      if (!inBattle && P.app.screen === 'field') startEncounter(cur.id, null, { chain: (P.G.lureLeft || 0) > 0 });
    } else {
      setAutoHunt(false);
      if (P.sfx) P.sfx.click();
      if (P.UI) P.UI.toast('제자리 자동사냥 OFF');
    }
    renderPanel();
  }
  function bindTopButtons() {
    const sb = document.getElementById('bt-speed'); if (sb) sb.onclick = cycleSpeed;
    const fs = document.getElementById('fw-speed'); if (fs) fs.onclick = cycleSpeed;
    const ab = document.getElementById('bt-ai'); if (ab) ab.onclick = () => toggleAuto();
    const fb = document.getElementById('fw-ai'); if (fb) fb.onclick = () => toggleAuto();
    const ak = document.getElementById('bt-auto'); if (ak) ak.onclick = () => toggleAutoAtk();
    const hb = document.getElementById('bt-autohunt'); if (hb) hb.onclick = () => toggleAutoHunt();
    const hf = document.getElementById('fw-autohunt'); if (hf) hf.onclick = () => toggleAutoHunt();
  }

  P.Battle = {
    BT, startEncounter, startBattle, rollEnemies, autoCommand, enemyCmd, computeOrder,
    cycleSpeed, syncSpeedUi, syncAutoUi, syncAutoAtkUi, syncHuntUi, syncPos, toggleAuto, toggleAutoAtk,
    toggleAutoHunt, setAutoHunt, bindTopButtons,
    leaveBattle, focusEnemy, currentEnemyTarget, setTarget, renderPanel, autoCommand,
    get active() { return BT.active; }
  };
  P.BT = BT;
})(window.PRIM = window.PRIM || {});
