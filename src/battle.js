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
    wards: { earth: 0, water: 0, fire: 0, wind: 0 }, invert: 0, itemPick: null,
    /* v4.0 */ motionLog: [], lastMotion: null, lastFx: null, questSp: null, quest: false,
    /* v4.1 레이드 · 명중/빗나감 · 스킬 발동 기록 */
    raid: null, missLog: [], bowLog: [], lastBow: null, skillLog: [], lastSkill: null,
    discarded: [], autoFleeLog: [], lastAutoFlee: null, heroSync: null,
    /* v4.2.2 */ autoHealLog: [], lastAutoHeal: null, lastCapPlan: null,
    /* v4.2.3 */ mpRecoverLog: [], lastMpRecover: null, mpRecoverStreak: 0
  };
  let WIPE_BUSY = false;
  let autoTimer = null;

  const bsleep = ms => U.wait(Math.max(10, ms / BT.speed));

  /* v3 클래식 2000년대 전투: 아군 뒷모습 스프라이트 · 전투 바닥 매핑 */
  const BACK_PET = { earth: 'assets/back_pet_earth.png', water: 'assets/back_pet_water.png', fire: 'assets/back_pet_fire.png', wind: 'assets/back_pet_wind.png' };
  /* v4.3: 아군 펫 스프라이트 — 클래식 스타터(4속성)는 기존 뒷모습 유지, 신규 계열은 전용 일러스트(좌향 3/4)를 그대로 사용 */
  function allyPetSprite(sp) {
    if (!sp) return { img: 'assets/pet_earth.png', tint: null };
    if (sp.family === 'classic' && BACK_PET[sp.el]) return { img: BACK_PET[sp.el], tint: sp.tint || null };
    return { img: sp.img, tint: sp.tint || null };
  }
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
  /** 일반(베이비 전투가 아닌) 적 레벨 — v4.2.2: Lv.1은 베이비 전투에서만 나오도록 최소 Lv.2로 보정 */
  function rollNormalLevel(def) {
    let lv = rollAreaLevel(def);
    if (lv <= 1) lv = Math.max(2, Math.min(def.lv[1], def.lv[0] + 1));
    return lv;
  }
  function rollEnemies(mapId, wildRef) {
    const def = D.MAPS[mapId];
    const enemies = [];
    const zone = (P.app && P.app.captureZone && P.app.captureZone.map === mapId && D.SPECIES[P.app.captureZone.sp]) ? P.app.captureZone : null;
    const babyRate = def.babyRate || 0.12;
    if (wildRef && wildRef.boss) {
      enemies.push({ sp: wildRef.sp, lv: wildRef.lv, boss: true });
      const esc = randInt(1, 2);
      for (let i = 0; i < esc; i++) enemies.push({ sp: U.weightedPick(def.pool, def.weights), lv: Math.max(def.lv[0], wildRef.lv - 15) });
    } else if (wildRef) {
      /* v4.2.2: Lv.1 베이비가 낀 전투는 전원 Lv.1 (고레벨 잡몹과 섞이지 않음) */
      const baby = (wildRef.lv | 0) <= 1;
      enemies.push({ sp: wildRef.sp, lv: baby ? 1 : wildRef.lv });
      const extra = randInt(def.party[0], def.party[1]) - 1;
      for (let i = 0; i < extra; i++) enemies.push({ sp: U.weightedPick(def.pool, def.weights), lv: baby ? 1 : rollNormalLevel(def) });
    } else {
      /* v4.2.2: Lv.1 베이비 전투는 전원 Lv.1(1~3마리) — 확률은 기존과 동일(포획 구역 60% · 기본 babyRate) */
      const babyRoll = Math.random() < (zone ? 0.6 : babyRate);
      if (babyRoll) {
        const n = Math.max(1, Math.min(3, randInt(def.party[0], def.party[1])));
        enemies.push({ sp: zone ? zone.sp : U.weightedPick(def.pool, def.weights), lv: 1 });
        for (let i = 1; i < n; i++) enemies.push({ sp: U.weightedPick(def.pool, def.weights), lv: 1 });
      } else {
        const n = randInt(def.party[0], def.party[1]);
        for (let i = 0; i < n; i++) enemies.push({ sp: U.weightedPick(def.pool, def.weights), lv: rollNormalLevel(def) });
      }
    }
    return enemies.slice(0, 5);
  }
  /** v4.0: 퀘스트 전투 (지정 종족 1마리 · 자동 AI · 포획 대상 지정) */
  function startQuestBattle(cfg) {
    if (BT.active) return;
    startBattle({ enemies: cfg.enemies, mapId: cfg.mapId, boss: !!(cfg.enemies[0] && cfg.enemies[0].boss), wild: null, chain: false, quest: true, questSp: cfg.questSp || null });
  }
  /** v4.0: 자동퀘스트 중지 시 전투 빠져나오기 */
  function abortBattle() {
    if (!BT.active) return;
    try { BT.active = false; BT.phase = 'end'; BT.busy = true; clearTimeout(autoTimer); leaveBattle(false); } catch (e) {}
  }

  /** v4.1: 보스 레이드 전투 시작 (일일 무료 1회 → 이후 구운 고기 3개) */
  function startRaidBattle(bossId) {
    if (BT.active) return false;
    const g = P.G; if (!g || !P.Raid) return false;
    const c = P.Raid.beginChallenge(g, bossId);
    if (!c.ok) { if (P.UI) P.UI.toast(c.reason || '지금은 도전할 수 없어요'); if (P.sfx) P.sfx.deny(); return false; }
    if (P.UI) P.UI.closeAllSheets();
    startBattle({ enemies: [{ sp: c.sp, lv: c.stage, boss: true, raid: true }], mapId: 'raid', boss: true, wild: null, chain: false, raid: { bossId, stage: c.stage } });
    return true;
  }
  async function startEncounter(mapId, wildRef, opts) {
    opts = opts || {};
    if (BT.active || WIPE_BUSY) return;
    WIPE_BUSY = true;
    try {
      P.World.Player.path.length = 0; P.World.Player.pending = null;
      const enemies = rollEnemies(mapId, wildRef);
      const cfg = { enemies, mapId, boss: !!(wildRef && wildRef.boss), wild: wildRef || null, chain: !!opts.chain };
      /* v4.2.1: Lv.1 없음 자동 도망은 화면 전환(wipe) 없이 조용히 다음 탐색으로 — 300ms 암전이 매번 겹쳐 '멈춘 화면'처럼 보이던 문제 */
      if (noLv1AutoFlee(cfg, P.G)) { autoFleeRecord(cfg); scheduleAfterAutoFlee(mapId); return; }
      if (P.sfx) P.sfx.enc();
      if (P.UI && P.UI.wipe) await P.UI.wipe(true);
      startBattle(cfg);
      await U.wait(40);
      if (P.UI && P.UI.wipe) P.UI.wipe(false);
    } finally { WIPE_BUSY = false; }
  }

  /* =====================================================================
     v4.1 펫잡러 자동화 — 1레벨 없으면 자동 도망 · 목표 등급 미만 자동 방생
     ===================================================================== */
  function noLv1AutoFlee(cfg, g) {
    try {
      const bs = (g.cfg && g.cfg.bs) || {};
      if (!bs.petCapture || !bs.petCapFlee) return false;      /* 펫 포획 모드 ON + 1레벨 없으면 자동 도망 ON */
      if (cfg.boss || cfg.raid || cfg.quest || cfg.wild) return false;  /* 보스전·레이드·퀘스트 전투·인카운트 대상 야생 제외 */
      if (!cfg.mapId || !D.MAPS[cfg.mapId] || D.MAPS[cfg.mapId].safe) return false;
      const enemies = cfg.enemies || [];
      if (!enemies.length) return false;
      return !enemies.some(e => !e.boss && (e.lv | 0) === 1);
    } catch (e) { return false; }
  }
  /* v4.2.1: 자동 도망 기록·토스트 (토스트는 0.7초 스로틀) */
  let lastAutoFleeToast = 0;
  function autoFleeRecord(cfg) {
    try {
      const rec = { t: Date.now(), mapId: cfg.mapId, enemies: (cfg.enemies || []).map(e => e.sp + ':' + e.lv), autoHunt: !!P.app.autoHunt };
      BT.autoFleeLog.push(rec); if (BT.autoFleeLog.length > 80) BT.autoFleeLog.shift();
      BT.lastAutoFlee = rec;
      setLog('🏃 Lv.1 펫이 없어 자동으로 도망쳤다!');
      const now = Date.now();
      if (P.UI && P.UI.toast && now - lastAutoFleeToast > 700) { lastAutoFleeToast = now; P.UI.toast('🏃 Lv.1 펫이 없어 자동 도망! (Lv.1 탐색 계속)', 1300); }
    } catch (e) {}
  }
  /** v4.2.1: 자동 도망 직후 다음 탐색 예약 — '승리 결과창 → 자동 다음 전투'(screen==='battle')에서도 절대 멈추지 않게 */
  function scheduleAfterAutoFlee(mapId) {
    const g = P.G; if (!g) return;
    if (!P.app.autoHunt) return;                 /* 제자리 자동사냥 중일 때만 연속 탐색 */
    if (P.app.screen === 'battle') {
      /* 승리 후 자동 재전투(startBattle 직접 호출)로 들어온 경우: 전투 화면을 정리하면 leaveBattle이 다음 인카운트를 예약한다 */
      leaveBattle(false);
      return;
    }
    if (P.app.screen !== 'field' || BT.active) return;
    const cur = P.World.cur; if (!cur || cur.def.safe) return;
    clearTimeout(autoTimer);
    autoTimer = setTimeout(() => {
      if (P.app.autoHunt && P.app.screen === 'field' && !BT.active) {
        const pr = startEncounter(mapId || cur.id, null, { chain: (P.G.lureLeft || 0) > 0 });
        if (pr && pr.catch) pr.catch(recoverBattleError);
      }
    }, Math.max(60, 280 / clamp(g.cfg.speed || 1, 1, 3)));
  }
  /** v4.2.1: 전투 처리 중 예외가 나도 BT.busy·전투 화면이 영구 잠기지 않게 안전 복구 */
  function recoverBattleError(e) {
    try { console.error('[battle] error — recovering to field', e); } catch (_) {}
    try {
      if (P.app.screen === 'battle' && !BT.active) { leaveBattle(false); return; }
      setLog('⚠️ 전투 처리 중 오류가 발생해 안전하게 필드로 돌아왔어요.');
      BT.active = false; BT.busy = false; BT.phase = 'end';
      if (P.app.autoHunt) setAutoHunt(false);
      leaveBattle(false);
      if (P.UI && P.UI.toast) P.UI.toast('⚠️ 전투 처리 오류 — 안전하게 필드로 돌아왔어요', 2400);
    } catch (_) { try { BT.active = false; BT.busy = false; BT.phase = 'end'; } catch (__) {} }
  }
  /** v4.1: 전투 중(또는 전투 직전) 주인공 유닛에 스탯/환생 오라 투자를 실시간 반영 (HP 증가분 유지) */
  function refreshHeroInBattle() {
    if (!BT.active) return null;
    const g = P.G; if (!g) return null;
    const hero = BT.allies.find(a => a.isHero); if (!hero) return null;
    const hs = M.heroStats(g);
    const maxBefore = hero.maxHp, hpBefore = hero.hp;
    const inc = Math.max(0, hs.maxHp - maxBefore);
    hero.maxHp = hs.maxHp; hero.atk = hs.atk; hero.def = hs.def; hero.spd = hs.spd; hero.maxMp = hs.maxMp;
    hero.hp = clamp(Math.min(hs.maxHp, hpBefore + inc), 1, hs.maxHp);
    if (hero.mp != null && hero.maxMp != null) hero.mp = clamp(hero.mp, 0, hero.maxMp);
    g.hp = hero.hp; g.mp = hero.mp;
    refreshUnit(hero);
    BT.heroSync = { t: Date.now(), atk: hero.atk, def: hero.def, spd: hero.spd, maxHp: hero.maxHp, hp: hero.hp, mp: hero.mp, maxMp: hero.maxMp, alloc: Object.assign({}, g.alloc), statPts: g.statPts };
    return BT.heroSync;
  }
  /* ---------------- 전투 시작 ---------------- */
  function startBattle(cfg) {
    const g = P.G;
    /* v4.1: 펫 포획 모드 + 1레벨 없으면 자동 도망 — 전투를 열지 않고 즉시 이탈 (제자리 사냥과 결합 시 1렙 탐색 루프) */
    if (noLv1AutoFlee(cfg, g)) {
      autoFleeRecord(cfg);
      scheduleAfterAutoFlee(cfg.mapId);
      return;
    }
    const hs = M.heroStats(g);
    const eq = g.equip || {};
    const mb = M.mountBonus(g);
    const accEva = M.equipAccEva(g);
    let mountInfo = null;
    if (mb.pet) {
      const spM = D.SPECIES[mb.pet.sp]; const pstM = M.petStats(mb.pet);
      mountInfo = { pet: mb.pet, spId: mb.pet.sp, name: spM.name, el: spM.el, hp: clamp(mb.pet.hp, 1, pstM.maxHp), maxHp: pstM.maxHp };
    }
    const heroUnit = {
      uid: 'hero', side: 'ally', kind: 'hero', isHero: true, name: g.name,
      img: g.gender === 'f' ? 'assets/back_hero_f.png' : 'assets/back_hero_m.png', emoji: null, tint: null,
      attr: g.attr.slice(), el: M.domEl(g.attr), lv: g.lv,
      maxHp: hs.maxHp, hp: clamp(g.hp, 0, hs.maxHp), maxMp: hs.maxMp, mp: clamp(g.mp, 0, hs.maxMp),
      /* v4.0: 탑승 보너스는 heroStats()에 이미 합산됨 (HP/ATK/DEF/SPD) */
      atk: hs.atk, def: hs.def, spd: hs.spd,
      buff: 0, guard: false, weaponEl: (eq.weapon && eq.weapon.el) || null, armorEl: (eq.armor && eq.armor.el) || null,
      /* v4.1: 무기 타입별 정체성(활 전체사격·도끼 고화력·창 관통·곤봉 고명중) + 장신구 명중/회피 보정 */
      weaponKind: (eq.weapon && eq.weapon.kind) || null, weaponAcc: (eq.weapon && eq.weapon.acc) || 0,
      accBonus: accEva.acc, evaBonus: accEva.eva,
      spell: (eq.charm && eq.charm.spell && D.SPELLS[eq.charm.spell]) || null,
      stage: g.rb > 0 ? 'rb' : null, ridePct: mb.pct, mount: mountInfo, mounted: !!mountInfo, el$: null
    };
    if (heroUnit.hp <= 0) heroUnit.hp = Math.max(1, Math.round(heroUnit.maxHp * 0.3));
    BT.allies = [heroUnit];

    // 파티 펫 / AI 사냥봇 (최대 4슬롯) — 탑승 중인 펫은 주인공과 일체화되어 앞열 중복 출격하지 않는다
    for (const l of (g.lineup || [])) {
      if (BT.allies.length >= 5) break;
      if (l.t === 'pet') {
        if (mb.pet && l.id === mb.pet.id) continue;
        const pet = g.party.find(p => p.id === l.id); if (!pet) continue;
        const sp = D.SPECIES[pet.sp]; const st = M.petStats(pet);
        let hp = clamp(pet.hp, 0, st.maxHp); if (hp <= 0) hp = Math.max(1, Math.round(st.maxHp * 0.3));
        BT.allies.push({
          uid: pet.id, side: 'ally', kind: 'pet', name: sp.name, img: allyPetSprite(sp).img, emoji: null, tint: allyPetSprite(sp).tint,
          attr: M.spAttr(pet.sp), el: sp.el, lv: pet.lv, maxHp: st.maxHp, hp, maxMp: st.maxMp, mp: clamp(pet.mp, 0, st.maxMp),
          atk: st.atk, def: st.def, spd: st.spd, buff: 0, guard: false, pet, spId: pet.sp, skill: sp.skill,
          extraSkills: M.normExtraSkills(pet.extraSkills),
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
      const st = e.raid ? M.raidBossStats(e.sp, e.lv) : M.enemyStats(e.sp, e.lv);
      const gr = M.rollGrowth(e.sp, e.boss ? 0.05 : 0, e.boss ? 'A' : null);
      return {
        uid: 'e' + i, idx: i, side: 'enemy', kind: 'enemy', name: sp.name, img: sp.img, emoji: null, tint: sp.tint || null,
        attr: M.spAttr(e.sp), el: sp.el, lv: e.lv, maxHp: st.maxHp, hp: st.maxHp, maxMp: st.maxMp, mp: st.maxMp,
        atk: st.atk, def: st.def, spd: st.spd, buff: 0, guard: false, skill: sp.skill, spId: e.sp,
        roll: gr.roll, grade: gr.grade, boss: !!e.boss, raid: !!e.raid, captured: false, questCapture: !!e.questCapture, el$: null
      };
    });
    BT.enemies.forEach(e => {
      const dx = g.dex[e.spId] || (g.dex[e.spId] = { seen: 0, caught: 0, best: null });
      dx.seen = (dx.seen || 0) + 1;
    });

    BT.mapId = cfg.mapId; BT.boss = !!cfg.boss; BT.wildRef = cfg.wild || null;
    BT.hunt = !!P.app.autoHunt;
    BT.quest = !!cfg.quest; BT.questSp = cfg.questSp || null;
    BT.chain = (!!cfg.chain || BT.hunt) && g.lureLeft > 0;
    if (BT.chain) { g.lureLeft = Math.max(0, g.lureLeft - 1); }
    BT.round = 1; BT.sel = 0; BT.cmds = {}; BT.cmdIdx = 0; BT.cmdQueue = []; BT.cur = null;
    BT.killed = []; BT.captured = []; BT.wards = { earth: 0, water: 0, fire: 0, wind: 0 }; BT.invert = 0;
    BT.itemPick = null; BT.result = null; BT.motionLog = []; BT.lastMotion = null; BT.lastFx = null;
    BT.missLog = []; BT.bowLog = []; BT.lastBow = null; BT.skillLog = []; BT.lastSkill = null;
    BT.discarded = []; BT.heroSync = null;
    BT.mpRecoverLog = []; BT.lastMpRecover = null; BT.mpRecoverStreak = 0;
    BT.raid = cfg.raid ? { bossId: cfg.raid.bossId, stage: cfg.raid.stage, damage: 0 } : null;
    BT.phase = 'intro'; BT.panel = 'main'; BT.busy = true; BT.active = true;
    BT.speed = cfg.quest ? 3 : clamp(g.cfg.speed || 1, 1, 3);
    BT.auto = cfg.quest ? true : !!g.cfg.auto;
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
    setLog(BT.raid ? `⚔ 레이드 — 거대 기계 보스 ${names} Lv.${BT.raid.stage}이(가) 모습을 드러냈다!` : `야생 ${names}이(가) 나타났다!`);
    updateQueue(); renderPanel();
    clearTimeout(autoTimer);
    setTimeout(() => { if (BT.active) { try { beginRound(); } catch (e) { recoverBattleError(e); } } }, 700 / BT.speed);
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
      el.className = `unit ally ${u.kind} row-${pp.row || 'back'}` + (u.mounted ? ' mounted' : '');
      el.dataset.uid = u.uid;
      el.style.left = pp.x + 'px'; el.style.top = pp.y + 'px';
      el.style.setProperty('--zy', String(Math.round(pp.y)));
      /* v4.3: 탑승 유닛 그림자는 주인공이 아닌 탈것 실루엣으로 연동 */
      const shImg = (u.isHero && u.mounted && u.mount) ? ((D.SPECIES[u.mount.spId] || {}).img || u.img) : u.img;
      const sh = u.emoji
        ? `<div class="u-sh"><i class="u-shblob"></i></div>`
        : `<div class="u-sh"><img src="${shImg}" alt=""></div>`;
      let art;
      if (u.emoji) art = `<div class="u-emoji">${u.emoji}</div>`;
      else if (u.isHero && u.mounted && u.mount) {
        /* v4.3: 탑승 계열 전용 일러스트 + 계열별 좌석(안장)·접촉 그림자·라이더 클립 */
        const mSp = D.SPECIES[u.mount.spId] || {};
        const rp = D.rideArt(u.mount.spId);
        const mImg = mSp.img || BACK_PET[u.mount.el] || 'assets/back_pet_earth.png';
        const mTint = mSp.tint || 'none';
        const wrapStyle = `--rmh:${rp.mh}px;--rrh:${rp.rh}px;--sx:${(rp.sx * 100).toFixed(1)}%;--sy:${(rp.sy * 100).toFixed(1)}%;--sink:${rp.sink}`;
        el.style.setProperty('--rideTop', Math.max(0, Math.ceil(rp.rh * (1 - rp.sink) - rp.mh * rp.sy) + 3) + 'px');
        art = `<div class="u-mount-wrap" style="${wrapStyle}"><img class="u-mount-img ${mSp.tint ? 'tinted' : ''}" src="${mImg}" style="--tint:${mTint}" alt=""><i class="u-seat-sh"></i><i class="u-saddle"></i><img class="u-img mount-rider ${u.tint ? 'tinted' : ''}" src="${u.img}" alt=""><i class="u-saddle-front"></i></div>`;
      } else {
        art = `<img class="u-img ${u.tint ? 'tinted' : ''}" src="${u.img}" alt="" ${u.tint ? `style="--tint:${u.tint}"` : ''}>`;
      }
      el.innerHTML = `<div class="u-body">
        ${sh}
        ${art}
        <div class="u-head">
          <div class="u-hp"><i style="width:100%"></i></div>
          <div class="u-name">${U.esc(u.name)} <em>Lv.${u.lv}</em>${u.isHero && u.mounted ? `<span class="u-ride">🐎 탑승</span>` : ''}</div>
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
          <div class="u-name"><span class="u-el el-chip sm ${e.el}">${D.ELS[e.el].name}</span>${U.esc(e.name)} <em>Lv.${e.lv}</em>${e.lv <= 1 ? '<span class="u-baby">★1렙</span>' : ''}</div>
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
    if (BT.cmdIdx >= BT.cmdQueue.length) { resolveRound().catch(recoverBattleError); return; }
    const u = BT.cmdQueue[BT.cmdIdx];
    BT.cur = u;
    BT.phase = 'input'; BT.busy = false; BT.panel = 'main'; BT.itemPick = null;
    BT.allies.concat(BT.enemies).forEach(x => { if (x.el$) x.el$.classList.toggle('turn', x === u); });
    updateQueue(); renderPanel();
    if (BT.auto) {
      clearTimeout(autoTimer);
      autoTimer = setTimeout(() => {
        try {
          if (!BT.active || BT.phase !== 'input' || BT.cur !== u || BT.auto !== true) return;
          commitCmd(autoCommand(u));
        } catch (e) { recoverBattleError(e); }
      }, 130 / BT.speed);
    } else if (BT.autoAtk) {
      clearTimeout(autoTimer);
      autoTimer = setTimeout(() => {
        try {
          if (!BT.active || BT.phase !== 'input' || BT.cur !== u || BT.autoAtk !== true) return;
          /* v4.2.3 자동공격 모드에서도 주인공 기력량 % 이하이면 자동 기력 회복 */
          if (u.isHero) { const mpRec = autoMpRecoverCmd(u, bsCfg(), P.G); if (mpRec) { commitCmd(mpRec); return; } }
          const t = focusEnemy();
          commitCmd(t ? { type: 'attack', target: t.uid } : { type: 'guard' });
        } catch (e) { recoverBattleError(e); }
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
    if (BT.auto || BT.autoAtk) { clearTimeout(autoTimer); autoTimer = setTimeout(() => { try { nextCommand(); } catch (e) { recoverBattleError(e); } }, 55 / BT.speed); }
    else { try { nextCommand(); } catch (e) { recoverBattleError(e); } }
  }

  /* ---------------- 자동 전투 AI (v4.0: 전투설정 3탭 + 펫 포획 모드 연동) ---------------- */
  function bsCfg() {
    const g = P.G;
    if (!g.cfg) g.cfg = {};
    if (!g.cfg.bs) g.cfg.bs = Object.assign({}, D.BATTLE_SETTINGS_DEFAULT);
    return g.cfg.bs;
  }
  /* =====================================================================
     v4.2.3 기본설정 → 기력설정 (`mpRecover` / `mpRecoverPct`) — 전투 중 자동 기력 회복
     · 자동 전투(AI모드·자동공격·제자리 자동사냥)에서 주인공의 기력(MP) 비율이
       `mpRecoverPct`% 이하가 되면 자동 회복 명령을 수행한다.
     · 회복 수단은 게임에 이미 있는 기력 회복 수단을 그대로 쓴다:
       ① 보유한 '기력열매'(MP +25) → ② 없으면 '방어 태세'(피해 -50% · MP +30%)
     · 연속 회복으로도 기준 %를 못 넘으면 스로틀 경고 후 일반 행동으로 폴백 (턴 낭비 방지)
     · OFF면 기존 동작 그대로
     ===================================================================== */
  const MP_RECOVER_MAX_STREAK = 2;
  let lastMpRecoverToast = 0;
  let lastMpRecoverWarn = 0;
  function mpRecoverPctOf(bs) {
    const v = (bs && bs.mpRecoverPct != null && !isNaN(+bs.mpRecoverPct)) ? +bs.mpRecoverPct : 25;
    return clamp(v, 0, 100) / 100;
  }
  function autoMpRecoverCmd(u, bs, g) {
    if (!u || !u.isHero || !bs || !bs.mpRecover) return null;
    if (!(u.maxMp > 0) || u.mp >= u.maxMp) return null;
    const pct = mpRecoverPctOf(bs);
    if (pct <= 0) return null;
    if (u.mp / u.maxMp > pct + 1e-9) { BT.mpRecoverStreak = 0; return null; }
    /* 연속 시도 상한: 이미 2턴 연속 회복해도 기준 %를 못 넘었으면 경고 후 일반 행동으로 폴백 */
    if ((BT.mpRecoverStreak || 0) >= MP_RECOVER_MAX_STREAK) {
      const now = Date.now();
      if (now - lastMpRecoverWarn > 2000) {
        lastMpRecoverWarn = now;
        if (P.UI && P.UI.toast) P.UI.toast(`💧 기력 자동 회복이 기준(${Math.round(pct * 100)}%)을 넘지 못해 일반 행동으로 전환했어요`, 2400);
      }
      BT.mpRecoverStreak = 0;
      return null;
    }
    if ((g.inv.mpfruit || 0) > 0) return { type: 'item', item: 'mpfruit', target: u.uid, autoMpRecover: true };
    return { type: 'guard', autoMpRecover: true };
  }
  /** 자동 기력 회복 1회 기록 — 로그 · 토스트(`💧 기력 자동 회복`) · 상태바(HUD·유닛) · g.mp 즉시 반영 */
  function recordMpRecover(u, method, before, after) {
    try {
      const gain = Math.max(0, after - before);
      const bs = bsCfg();
      const rec = { t: Date.now(), round: BT.round, method, mpBefore: before, mpAfter: after, gain, maxMp: u.maxMp,
        pct: Math.round(mpRecoverPctOf(bs) * 100), name: u.name };
      BT.mpRecoverLog = BT.mpRecoverLog || []; BT.mpRecoverLog.push(rec); if (BT.mpRecoverLog.length > 80) BT.mpRecoverLog.shift();
      BT.lastMpRecover = rec;
      BT.mpRecoverStreak = (BT.mpRecoverStreak || 0) + 1;
      if (u.isHero) P.G.mp = u.mp;
      refreshUnit(u);
      if (P.UI && P.UI.updateHud) P.UI.updateHud();
      if (BT.phase === 'input' && !BT.busy) renderPanel();
      const msg = method === 'mpfruit' ? `💧 기력 자동 회복: 기력열매 사용 (MP +${gain})` : `💧 기력 자동 회복: 방어 태세 (MP +${gain})`;
      setLog(msg);
      const now = Date.now();
      if (now - lastMpRecoverToast > 1500) { lastMpRecoverToast = now; if (P.UI && P.UI.toast) P.UI.toast(msg, 2200); }
      return rec;
    } catch (e) { return null; }
  }
  /* v4.2.2: 펫 포획 모드 대상 우선순위 — 퀘스트 대상 > Lv.1 베이비 > 낮은 레벨 > 체력 비율 낮은 순 */
  function captureEligible() {
    /* 퀘스트 포획 대상 최우선 */
    if (BT.quest && BT.questSp) {
      const qe = BT.enemies.find(e => e.hp > 0 && e.spId === BT.questSp && e.questCapture);
      if (qe) return qe;
    }
    const bs = bsCfg();
    if (!bs.petCapture) return null;
    const maxLv = bs.petLvOn ? Math.max(1, bs.petLvMax | 0) : 9999;
    const cands = BT.enemies.filter(e => e.hp > 0 && !e.boss && e.lv <= maxLv);
    if (!cands.length) return null;
    /* v4.2.2: index 0 고정 → Lv.1 최우선 · 레벨 낮은 순 · 체력 비율 낮은 순으로 최적 대상 선택 */
    cands.sort((a, b) => (a.lv - b.lv) || ((a.hp / a.maxHp) - (b.hp / b.maxHp)));
    return cands[0];
  }
  function bestLasso() {
    const inv = P.G.inv;
    for (const id of ['lasso3', 'lasso2', 'lasso']) if ((inv[id] || 0) > 0) return id;
    return null;
  }
  function captureSpace() { const g = P.G; return g.party.length < D.PARTY_MAX || g.box.length < D.BOX_MAX; }
  function focusEnemyExcept(skip) {
    if (!skip) return focusEnemy();
    const others = BT.enemies.filter(e => e.hp > 0 && e !== skip);
    if (!others.length) return null;
    return others.reduce((a, b) => (b.hp / b.maxHp < a.hp / a.maxHp ? b : a), others[0]);
  }
  /** v4.2.2: 아군(펫·봇) 재선택용 — 자동 포획 대상은 피하고, 다른 적이 없으면 null(방어) */
  function allyRetarget() {
    try {
      const heroU = BT.allies.find(a => a.isHero);
      const plan = autoCapturePlan(heroU);
      if (plan && plan.ct && plan.ct.hp > 0) return focusEnemyExcept(plan.ct);
      return focusEnemy();
    } catch (e) { return focusEnemy(); }
  }

  /* =====================================================================
     v4.2.2 펫 포획 모드 자동 포획 개선 — "올가미만 던지다 실패" 무한 루프 수정
     · 성공 확률이 CAP_GOOD 이상일 때만 올가미를 던진다
     · 확률이 낮으면 주인공이 대상을 한 방에 죽이지 않는 선에서 체력을 깎아 확률을 올린다
     · 한 방에 죽을 만큼 약한 적은 5% 올가미질 대신 정상 전투로 처치 (올가미 낭비·전투 정체 방지)
     · 주인공이 쓰러지면 포획을 멈추고 정상 전투 (펫이 영원히 '방어'만 하던 정체 방지)
     ===================================================================== */
  const CAP_GOOD = 0.35;
  /** 주인공 일반 공격의 최대 피해 추정 (크리티컬 방어 무시·상성·우대 주술·무기 보정 포함 최악값) */
  function maxHeroHit(heroU, target, power) {
    try {
      if (!heroU || !target) return 0;
      const elVec = attackElVec(heroU);
      let mul = M.elemMul(elVec, target.attr || M.vecFromEl(target.el || 'earth'), BT.invert > 0);
      activeWards().forEach(wEl => { const wi = D.EL_INDEX[wEl]; if (wi != null && elVec[wi] > 0) mul *= 1 + 0.25 * (elVec[wi] / 10); });
      const trait = weaponTraitOf(heroU);
      const pw = (power == null ? 1 : power) * ((trait && trait.atkMul) || 1);
      const raw = heroU.atk * pw * (1 + 0.15 * (heroU.buff || 0)) * mul * 1.08 * 1.15;
      return Math.max(1, Math.round(raw));
    } catch (e) { return 0; }
  }
  /** 체력을 깎아도 대상이 죽지 않는지 (활은 전체 사격이라 모든 적이 버텨야 함) */
  function safeToWeaken(heroU, ct) {
    try {
      if (!heroU || !ct) return false;
      if (heroU.weaponKind === 'bow') {
        const enemies = aliveEnemies(); if (!enemies.length) return false;
        const power = bowPowerFor(enemies.length);
        return enemies.every(e => e.hp > maxHeroHit(heroU, e, power) * 1.2 + 4);
      }
      return ct.hp > maxHeroHit(heroU, ct, 1) * 1.2 + 4;
    } catch (e) { return false; }
  }
  /** 이번 라운드 자동 포획 태세 — { ct, lasso, p, mode: 'throw' | 'weaken' } 또는 null(일반 전투) */
  function autoCapturePlan(heroU) {
    let ct = null;
    try {
      if (!heroU || heroU.hp <= 0) return null;          /* 주인공이 쓰러지면 포획 중단 → 정상 전투 */
      const lasso = bestLasso();
      if (!lasso || !captureSpace()) return null;
      ct = captureEligible(); if (!ct) return null;
      const p = M.captureChance(ct, D.LASSO_MUL[lasso]);
      let plan;
      if (p >= CAP_GOOD) plan = { ct, lasso, p, mode: 'throw' };
      else if (safeToWeaken(heroU, ct)) plan = { ct, lasso, p, mode: 'weaken' };
      else plan = null;                                   /* 한 방에 죽을 약한 적 — 정상 전투로 처치 */
      BT.lastCapPlan = { ct: ct.name, ctLv: ct.lv, p: Math.round(p * 100) / 100, mode: plan ? plan.mode : 'fight', lasso };
      return plan;
    } catch (e) {
      BT.lastCapPlan = { ct: ct ? ct.name : null, mode: 'error' };
      return null;
    }
  }
  function autoCommand(u) {
    const bs = bsCfg(), g = P.G;
    /* ---- v4.2.2 펫 포획 모드 / 퀘스트 포획 — autoCapturePlan 이 'throw'(올가미) / 'weaken'(체력 깎기) / null(일반 전투) 결정 ---- */
    const heroU = BT.allies.find(a => a.isHero);
    const plan = autoCapturePlan(heroU);
    const ct = plan ? plan.ct : null;
    if (plan && plan.mode === 'throw' && u.isHero) return { type: 'capture', lasso: plan.lasso, target: ct.uid };
    const tgt = ct ? focusEnemyExcept(ct) : null;
    if (ct && !tgt) {
      /* 포획 대상만 남은 경우: 다른 아군은 공격하지 않고 대기(방어) */
      if (!u.isHero) return { type: 'guard' };
    }
    if (u.isHero) {
      const sp = u.spell;
      const lowAlly = aliveAllies().reduce((a, b) => (b.hp / b.maxHp < a.hp / a.maxHp ? b : a), aliveAllies()[0]);
      const hpPct = u.hp / u.maxHp;
      /* 체력설정: 주술(회복) / 아이템 */
      if (bs.hpSpell && sp && sp.kind === 'heal' && lowAlly && lowAlly.hp / lowAlly.maxHp <= (bs.hpSpellPct || 55) / 100 && u.mp >= sp.mp) return { type: 'spell', spellId: sp.id };
      if (bs.hpItem && hpPct <= (bs.hpItemPct || 50) / 100 && (g.inv.meat || 0) > 0) return { type: 'item', item: 'meat', target: (lowAlly || u).uid };
      if (bs.mpItem && u.mp / u.maxMp <= (bs.mpItemPct || 30) / 100 && (g.inv.mpfruit || 0) > 0) return { type: 'item', item: 'mpfruit', target: u.uid };
      /* v4.2.3 기력설정: 기력이 기력량 % 이하 → 기력열매(MP +25) 또는 방어 태세(MP +30%)로 자동 회복 */
      const mpRec = autoMpRecoverCmd(u, bs, g);
      if (mpRec) return mpRec;
      /* v4.2.2 포획 확률을 올리기 위해 안전하게 대상 체력 깎기 */
      if (plan && plan.mode === 'weaken') return { type: 'attack', target: ct.uid };
      /* 나의행동: 첫턴 / 일반 설정 */
      const pref = BT.round === 1 ? bs.heroFirst : bs.heroNormal;
      if (pref === 'spell' && sp && u.mp >= sp.mp) {
        if (sp.kind === 'heal' && lowAlly && lowAlly.hp / lowAlly.maxHp < 0.8) return { type: 'spell', spellId: sp.id };
        if (sp.kind === 'ward' && BT.wards[sp.el] <= 0) return { type: 'spell', spellId: sp.id };
        if (sp.kind === 'invert' && BT.invert <= 0) return { type: 'spell', spellId: sp.id };
      }
      if (pref === 'guard' && (BT.round === 1 || hpPct < 0.25)) return { type: 'guard' };
      const t = ct ? tgt : focusEnemy();
      return t ? { type: 'attack', target: t.uid } : { type: 'guard' };
    }
    const sk = u.skill;
    const lowAlly = aliveAllies().reduce((a, b) => (b.hp / b.maxHp < a.hp / a.maxHp ? b : a), aliveAllies()[0]);
    /* 체력설정: 펫 아이템 사용 */
    if (bs.hpItem && u.hp / u.maxHp <= (bs.hpItemPct || 50) / 100 && (g.inv.meat || 0) > 0) return { type: 'item', item: 'meat', target: u.uid };
    /* v4.1: 공용 습득 스킬 6종 + 전투설정 펫의행동('ex:스킬명') 연동 */
    const allSk = [];
    if (sk) allSk.push({ s: sk, id: undefined });
    (u.extraSkills || []).forEach(n => { if (D.COMMON_SKILLS[n]) allSk.push({ s: D.COMMON_SKILLS[n], id: n }); });
    const healCand = allSk.find(x => x.s.kind === 'heal' || x.s.kind === 'self_heal');
    if (healCand) {
      const hs = healCand.s; const thr = bs.hpPet ? (bs.hpPetPct || 60) / 100 : 0.68;
      if (hs.kind === 'heal' && lowAlly && lowAlly.hp / lowAlly.maxHp < thr && u.mp >= hs.mp) return { type: 'skill', target: null, skillId: healCand.id };
      if (hs.kind === 'self_heal' && u.hp / u.maxHp < thr && u.mp >= hs.mp) return { type: 'skill', target: null, skillId: healCand.id };
    }
    const pref = BT.round === 1 ? bs.petFirst : bs.petNormal;
    let pick = null;
    if (pref && typeof pref === 'string' && pref.indexOf('ex:') === 0) {
      const nm = pref.slice(3);
      if ((u.extraSkills || []).indexOf(nm) >= 0 && D.COMMON_SKILLS[nm]) pick = { s: D.COMMON_SKILLS[nm], id: nm };
    }
    if (!pick && pref !== 'attack' && sk) pick = { s: sk, id: undefined };
    if (pick) {
      const ps = pick.s;
      if (ps.kind === 'guard') {
        if (u.hp / u.maxHp < 0.45 && u.mp >= ps.mp) return { type: 'skill', target: null, skillId: pick.id };
      } else if (ps.kind === 'ally_guard') {
        const hurt = aliveAllies().some(a => a.hp / a.maxHp < 0.78);
        if (!u.guardAlly && (hurt || BT.round === 1) && u.mp >= ps.mp) return { type: 'skill', target: null, skillId: pick.id };
      } else if (ps.kind === 'damage' || ps.kind === 'multi') {
        const t = ct ? tgt : focusEnemy();
        /* v4.2.2: 포획 대상이 있는 동안에는 광역 스킬 금지 — 대상까지 쓸어버려 포획 전에 죽이지 않도록 */
        if (ct && ps.aoe) return t && t !== ct ? { type: 'attack', target: t.uid } : { type: 'guard' };
        if (t && u.mp >= ps.mp) {
          /* 배수의 진: 체력이 35% 미만이면 방어 저하를 감수하지 않고 일반 공격 */
          if (ps.selfDefMul != null && u.hp / u.maxHp < 0.35) return { type: 'attack', target: t.uid };
          return { type: 'skill', target: t.uid, skillId: pick.id };
        }
      }
    }
    const t = ct ? tgt : focusEnemy();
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
    /* v4.1: 공용 습득 스킬 발동 */
    if (a.indexOf('ex:') === 0) {
      const nm = a.slice(3); const cs = D.COMMON_SKILLS[nm]; if (!cs) return;
      const t = (cs.kind === 'ally_guard' || cs.kind === 'self_heal') ? null : (currentEnemyTarget() || {}).uid;
      if ((cs.kind === 'damage' || cs.kind === 'multi') && !t) return;
      commitCmd({ type: 'skill', skillId: nm, target: t }); return;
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
      const extras = (u.extraSkills || []).map(n => D.COMMON_SKILLS[n]).filter(Boolean);
      const canSkill = u.mp >= sk.mp;
      const skSub = sk.kind === 'heal' ? '전체 회복' : sk.kind === 'guard' ? '방어 태세' : sk.aoe ? '전체 공격' : '강력 공격';
      const exSub = cs => cs.kind === 'self_heal' ? '자신 HP 30% 회복' : cs.kind === 'ally_guard' ? '단일 피해 40% 대신' : cs.kind === 'multi' ? `${cs.hits || 3}연타 ×0.48배` : cs.pierce ? '방어 무시 1.35배' : cs.critBonus ? '치명 +35% · 명중 -10%' : '1.85배 · 방어 -35%';
      const loy = u.kind === 'pet' ? `<span class="tag ${u.loyalty <= 15 ? 'red' : u.loyalty <= 65 ? '' : 'green'}" style="margin-left:4px">충성 ${u.loyalty}</span>` : '';
      head.innerHTML = `<span class="bp-who">${U.esc(u.name)}의 차례 <span class="el-chip sm ${u.el}">${D.ELS[u.el].name}</span>${loy}<em style="font-style:normal;font-size:11px;color:#7d6446">${pos}</em></span><span class="bp-hint">MP ${u.mp}/${u.maxMp}</span>`;
      box.innerHTML = `<div class="acts wrap">
        <button class="act main" data-a="attack">⚔<span>공격</span><small>1.0배 · MP +2</small></button>
        <button class="act skill" data-a="skill" ${canSkill ? '' : 'disabled'}>✨<span>${U.esc(sk.name)}</span><small>MP ${sk.mp} · ${skSub}</small></button>
        ${extras.map(cs => `<button class="act skill ex" data-a="ex:${U.esc(cs.name)}" ${u.mp >= cs.mp ? '' : 'disabled'}>${cs.icon}<span>${U.esc(cs.name)}</span><small>MP ${cs.mp} · ${exSub(cs)}</small></button>`).join('')}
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
  /* =====================================================================
     v4.0 전투 모션 엔진 — 준비(Wind-up) → 대상 코앞까지 대시(Dash) →
     타격(Impact: 속성 이펙트 + 순백 히트플래시 + 히트스톱 + 넉백 + 카메라 쉐이크) → 복귀(Return)
     ===================================================================== */
  const FX_SVG = {
    slash: '<svg viewBox="0 0 120 120"><path class="fx-s1" d="M12 106 Q50 14 112 16" fill="none" stroke="#fff8dc" stroke-width="12" stroke-linecap="round"/><path class="fx-s2" d="M24 112 Q66 42 114 44" fill="none" stroke="#ffcf72" stroke-width="6" stroke-linecap="round"/></svg>',
    fire: '<svg viewBox="0 0 120 120"><g class="fx-burst"><path d="M60 10 C72 34 92 40 88 66 C86 88 72 102 60 108 C48 102 34 88 32 66 C28 40 48 34 60 10Z" fill="#ff9a3c" stroke="#ffe9a8" stroke-width="4"/><path d="M60 40 C67 54 78 60 75 76 C73 88 66 95 60 99 C54 95 47 88 45 76 C42 60 53 54 60 40Z" fill="#ff5a1a"/><circle cx="24" cy="36" r="6" fill="#ffd27a"/><circle cx="98" cy="44" r="5" fill="#ffd27a"/></g></svg>',
    water: '<svg viewBox="0 0 120 120"><g class="fx-burst"><path d="M16 86 Q60 4 104 86 Q60 62 16 86Z" fill="#7fd3ff" stroke="#e8f8ff" stroke-width="4"/><circle cx="40" cy="42" r="7" fill="#bfeaff"/><circle cx="78" cy="34" r="6" fill="#bfeaff"/><circle cx="60" cy="18" r="5" fill="#f2fbff"/><circle cx="96" cy="62" r="4" fill="#bfeaff"/><circle cx="22" cy="58" r="4" fill="#bfeaff"/></g></svg>',
    wind: '<svg viewBox="0 0 120 120"><g class="fx-burst" fill="none" stroke="#c8ffee" stroke-width="8" stroke-linecap="round"><path d="M14 50 Q44 16 78 44 Q104 66 86 90"/><path d="M26 88 Q58 54 96 76"/><path d="M18 68 Q42 36 64 62"/></g></svg>',
    earth: '<svg viewBox="0 0 120 120"><g class="fx-burst"><path d="M60 8 L88 42 L74 44 L98 84 L64 70 L60 110 L56 70 L22 84 L46 44 L32 42Z" fill="#d8a858" stroke="#fff0c2" stroke-width="4"/></g></svg>',
    hit: '<svg viewBox="0 0 120 120"><g class="fx-burst"><circle cx="60" cy="60" r="34" fill="none" stroke="#fff3c4" stroke-width="7"/><circle cx="60" cy="60" r="14" fill="#fff8dc"/></g></svg>',
    guard: '<svg viewBox="0 0 120 120"><g class="fx-burst"><path d="M60 14 L98 30 V62 C98 84 80 98 60 106 C40 98 22 84 22 62 V30Z" fill="rgba(150,200,255,.35)" stroke="#d8ecff" stroke-width="5"/></g></svg>',
    spell: '<svg viewBox="0 0 120 120"><g class="fx-burst"><circle cx="60" cy="60" r="42" fill="none" stroke="#ffe08a" stroke-width="5" stroke-dasharray="10 8"/><circle cx="60" cy="60" r="26" fill="none" stroke="#b8f0ff" stroke-width="4"/><path d="M60 18 L66 54 L102 60 L66 66 L60 102 L54 66 L18 60 L54 54Z" fill="rgba(255,240,170,.85)"/></g></svg>',
    lasso: '<svg viewBox="0 0 120 120"><g class="fx-burst"><circle cx="60" cy="60" r="40" fill="none" stroke="#e8c07a" stroke-width="8" stroke-dasharray="16 6"/><circle cx="60" cy="60" r="22" fill="none" stroke="#fff0c8" stroke-width="5"/></g></svg>'
  };
  const msT = ms => Math.max(16, ms / BT.speed);
  function bodyOf(u) { return u && u.el$ ? u.el$.querySelector('.u-body') : null; }
  function centerOf(u) { if (!u || !u.el$) return null; const r = u.el$.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height * 0.55 }; }
  /** 공격자 → 대상 코앞까지의 실제 거리 벡터 */
  function dashVec(u, target) {
    const a = centerOf(u), b = centerOf(target);
    if (!a || !b) return { dx: 0, dy: 0, dist: 0 };
    const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1;
    const dist = Math.max(0, d - Math.min(88, d * 0.28));
    return { dx: dx / d * dist, dy: dy / d * dist, dist };
  }
  function recMotion(u, target, o) {
    BT.motionLog = BT.motionLog || [];
    const m = Object.assign({ t: Date.now(), side: u ? u.side : '', name: u ? u.name : '', target: target ? target.name : null }, o);
    BT.motionLog.push(m); if (BT.motionLog.length > 80) BT.motionLog.shift();
    BT.lastMotion = m;
  }
  function spawnFx(target, el, opts) {
    opts = opts || {};
    const stage = document.getElementById('bt-stage'), host = document.getElementById('bt-fx');
    if (!host || !stage || !target || !target.el$) return null;
    const sr = stage.getBoundingClientRect(), c = centerOf(target);
    const x = c.x - sr.left, y = c.y - sr.top;
    const kind = opts.kind || FX_SVG[el] ? (opts.kind || el) : 'hit';
    const d = document.createElement('div');
    d.className = 'bt-fx-item fx-' + (FX_SVG[kind] ? kind : 'hit') + (opts.crit ? ' crit' : '') + (opts.adv ? ' adv' : '') + (opts.side ? ' side-' + opts.side : '');
    d.style.left = x.toFixed(0) + 'px'; d.style.top = y.toFixed(0) + 'px';
    d.style.setProperty('--fxr', (opts.rot != null ? opts.rot : (Math.random() * 44 - 22)).toFixed(1) + 'deg');
    d.style.setProperty('--fxs', String(opts.scale || 1));
    d.innerHTML = FX_SVG[kind] || FX_SVG.hit;
    host.appendChild(d);
    BT.lastFx = d.className;
    setTimeout(() => d.remove(), Math.max(240, 520 / BT.speed));
    return d;
  }
  async function animBody(u, frames, ms, easing, fill) {
    const body = bodyOf(u); if (!body || !body.animate) { await bsleep(ms); return null; }
    try {
      const a = body.animate(frames, { duration: msT(ms), easing: easing || 'ease-out', fill: fill || 'none' });
      await a.finished.catch(() => {});
      return a;
    } catch (e) { return null; }
  }
  /** 공격 4단계: ①준비 ②돌진 ③타격(impact 콜백) ④복귀 — 종료 후 반드시 원래 좌표로 돌아온다 */
  async function attackMotion(u, target, impact) {
    if (!u || !u.el$) { if (impact) await impact({ dx: 0, dy: 0, dist: 0 }); return; }
    const mv = dashVec(u, target);
    u.el$.classList.add('acting');
    recMotion(u, target, { phase: 'windup', dx: Math.round(mv.dx), dy: Math.round(mv.dy), dist: Math.round(mv.dist) });
    /* ① 준비: 뒤로 살짝 당기며 웅크리기(스쿼시) */
    await animBody(u, [
      { transform: 'translate(0px,0px) scale(1,1)' },
      { transform: `translate(${(-mv.dx * 0.05).toFixed(1)}px, ${(Math.abs(mv.dy) * 0.02 + 5).toFixed(1)}px) scale(1.10,0.88)` }
    ], 95, 'ease-out');
    if (!BT.active) { u.el$.classList.remove('acting'); return; }
    /* ② 돌진: 실제 거리만큼 대상 코앞까지 (잔상 트레일 클래스) */
    const body = bodyOf(u);
    let dashAnim = null, ret = null;
    try {
      if (body && body.animate) {
        u.el$.classList.add('dashing');
        dashAnim = body.animate([
          { transform: 'translate(0px,0px) scale(1.02,0.98)' },
          { transform: `translate(${mv.dx.toFixed(1)}px, ${mv.dy.toFixed(1)}px) scale(1.08,1.03)` }
        ], { duration: msT(135), easing: 'cubic-bezier(.45,.05,.85,.6)', fill: 'forwards' });
        await dashAnim.finished.catch(() => {});
      } else await bsleep(190);
      recMotion(u, target, { phase: 'dash', dx: Math.round(mv.dx), dy: Math.round(mv.dy), dist: Math.round(mv.dist) });
      /* ③ 타격 */
      if (impact) await impact(mv);
      await U.wait(Math.round(60 / Math.min(3, BT.speed + 1))); /* 히트스톱 */
      recMotion(u, target, { phase: 'impact', dx: Math.round(mv.dx), dy: Math.round(mv.dy), dist: Math.round(mv.dist), fx: BT.lastFx });
      /* ④ 복귀: 자기 대진 자리로 매끄러운 백스텝 */
      if (body && body.animate) {
        ret = body.animate([
          { transform: `translate(${mv.dx.toFixed(1)}px, ${mv.dy.toFixed(1)}px)` },
          { transform: 'translate(0px,0px)' }
        ], { duration: msT(170), easing: 'cubic-bezier(.2,.8,.25,1)' });
        await ret.finished.catch(() => {});
        recMotion(u, target, { phase: 'return', dx: 0, dy: 0, dist: 0 });
      }
    } finally {
      if (dashAnim) { try { dashAnim.cancel(); } catch (e) {} }
      if (ret) { try { ret.cancel(); } catch (e) {} }
      const b2 = bodyOf(u); if (b2) b2.style.transform = '';
      u.el$.classList.remove('dashing', 'acting');
      /* v4.3: 탑승 유닛 — 공격 돌진 후 착지 바운스(들썩) 연출 */
      if (u.isHero && u.mounted && u.el$) {
        u.el$.classList.remove('mland'); void u.el$.offsetWidth; u.el$.classList.add('mland');
        setTimeout(() => { if (u.el$) u.el$.classList.remove('mland'); }, Math.max(120, 280 / BT.speed));
      }
    }
  }
  function floatNum(u, text, cls, tag, opts) {
    if (!u.el$) return;
    opts = opts || {};
    const f = document.createElement('div'); f.className = 'fnum ' + (cls || '') + (opts.big ? ' big' : '');
    f.style.setProperty('--fx', (opts.fx != null ? opts.fx : (Math.random() * 72 - 36)).toFixed(0) + 'px');
    f.innerHTML = `${text}${tag ? `<span class="ftag">${tag}</span>` : ''}`;
    u.el$.appendChild(f);
    setTimeout(() => f.remove(), 1250 / BT.speed);
  }
  function sparks(u, color, n) {
    if (!u.el$) return;
    for (let i = 0; i < (n || 7); i++) {
      const s = document.createElement('span'); s.className = 'spark';
      const a = Math.random() * Math.PI * 2, r = 26 + Math.random() * 46;
      s.style.background = color; s.style.boxShadow = `0 0 8px ${color}`;
      s.style.setProperty('--sx', (Math.cos(a) * r).toFixed(0) + 'px');
      s.style.setProperty('--sy', (Math.sin(a) * r - 14).toFixed(0) + 'px');
      s.style.left = (38 + Math.random() * 24) + '%'; s.style.top = (34 + Math.random() * 18) + '%';
      u.el$.appendChild(s); setTimeout(() => s.remove(), 680 / BT.speed);
    }
  }
  function shakeStage(strong) {
    const st = document.getElementById('bt-stage'); if (!st) return;
    st.classList.remove('shake', 'shake-hard'); void st.offsetWidth;
    st.classList.add(strong ? 'shake-hard' : 'shake');
    setTimeout(() => st.classList.remove('shake', 'shake-hard'), 420 / BT.speed);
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
  /* ---------------- v4.1 명중/빗나감(MISS) + 무기 타입 헬퍼 ---------------- */
  function weaponTraitOf(u) { return (u && u.isHero && u.weaponKind && D.WEAPON_TRAITS[u.weaponKind]) || null; }
  function weaponAccOf(u) { const t = weaponTraitOf(u); return t ? (t.acc || 0) : 0; }
  function hitRoll(u, target, opts) {
    opts = opts || {};
    const p = M.hitChance(u, target, { weaponAcc: weaponAccOf(u), accMod: opts.accMod || 0 });
    return { p, hit: Math.random() < p };
  }
  function fxKindFor(hitEl) { return ['fire', 'water', 'wind', 'earth'].includes(hitEl) && Math.random() < 0.85 ? hitEl : 'slash'; }
  function applyMiss(target, opts) {
    opts = opts || {};
    if (P.sfx) P.sfx.deny();
    floatNum(target, 'MISS', 'miss', opts.tag || '빗나감!', { fx: opts.fx });
    BT.missLog.push({ t: Date.now(), attacker: opts.attacker || '', target: target.name, chance: opts.p != null ? Math.round(opts.p * 100) : null, skill: opts.skill || null });
    BT.lastMiss = BT.missLog[BT.missLog.length - 1];
    setLog(`${opts.attacker ? opts.attacker + '의 공격' : '공격'}이 빗나갔다! — ${target.name} MISS`);
  }
  function applyHit(target, r, opts) {
    opts = opts || {};
    /* v4.0: 탑승 중 주인공 피격 시 25%를 탑승 펫이 분산 (탑승 펫 HP 소모 · 0이면 낙마) */
    if (target.isHero && target.mount && r.dmg > 4) {
      const m = target.mount;
      const share = Math.max(1, Math.round(r.dmg * 0.25));
      m.hp = Math.max(0, m.hp - share); r.dmg = Math.max(0, r.dmg - share); m.pet.hp = m.hp;
      floatNum(target, '-' + share, 'weak', `🛡 탑승 분산 ${m.name}`);
      if (m.hp <= 0) {
        P.G.riding = null; target.mount = null; target.mounted = false;
        if (target.el$) {
          target.el$.classList.remove('mounted', 'mland', 'dashing');
          /* v4.3: 낙마 시 탈것·안장 아트를 걷어내고 주인공 단독 스프라이트로 복귀 */
          const mw = target.el$.querySelector('.u-mount-wrap');
          if (mw) mw.outerHTML = `<img class="u-img" src="${target.img}" alt="">`;
        }
        if (P.UI) P.UI.toast(`💥 ${m.name}이(가) 쓰러져 낙마했어요!`);
        m.pet.loyalty = Math.max(0, (m.pet.loyalty || 0) - 10);
      }
    }
    /* v4.1: 충성 수호 — 아군 단일 피해의 40%를 대신 맞고 피해 25% 감소 */
    if (opts.single !== false && target.side === 'ally' && !target.guardAlly && r.dmg > 0) {
      const gd = BT.allies.find(a => a.hp > 0 && a.guardAlly && a !== target);
      if (gd) {
        const share = Math.round(r.dmg * 0.40);
        const taken = Math.max(1, Math.round(share * 0.75));
        r.dmg = Math.max(0, r.dmg - share);
        gd.hp = Math.max(0, gd.hp - taken);
        floatNum(gd, '-' + taken, 'weak', '🛡 충성 수호 · 대신 받음');
        sparks(gd, '#9fd3ff', 5); refreshUnit(gd);
        if (gd.hp <= 0) onUnitDown(gd);
      }
    }
    const hpBefore = target.hp;
    target.hp = Math.max(0, target.hp - r.dmg);
    /* v4.1: 레이드 보스 누적 데미지 기록 */
    if (BT.raid && target.side === 'enemy') BT.raid.damage += Math.max(0, hpBefore - target.hp);
    if (target.el$) {
      target.el$.classList.remove('hitfl'); void target.el$.offsetWidth; target.el$.classList.add('hitfl');
      setTimeout(() => { if (target.el$) target.el$.classList.remove('hitfl'); }, Math.max(70, 120 / BT.speed));
      target.el$.classList.remove('hit'); void target.el$.offsetWidth; target.el$.classList.add('hit');
      setTimeout(() => { if (target.el$) target.el$.classList.remove('hit'); }, 380 / BT.speed);
      /* 넉백 반동 */
      const kb = opts.knock; const body = bodyOf(target);
      if (kb && body && body.animate && (kb.dx || kb.dy)) {
        try { body.animate([{ transform: 'translate(0px,0px)' }, { transform: `translate(${kb.dx}px,${kb.dy}px)` }, { transform: 'translate(0px,0px)' }], { duration: msT(r.crit ? 230 : 180), easing: 'ease-out' }); } catch (e) {}
      }
    }
    shakeStage(r.crit || r.relation > 0);
    const light = opts.color || (r.relation > 0 ? '#ffe680' : r.relation < 0 ? '#b8c4d4' : '#fff2c4');
    let cls = '', tag = '';
    if (r.crit) { cls = 'crit'; tag = '💥 크리티컬! 방어 무시'; if (P.sfx) P.sfx.crit(); }
    else if (r.relation > 0) { cls = 'adv'; tag = `상성 유리 ×${r.mul}`; if (P.sfx) P.sfx.adv(); }
    else if (r.relation < 0) { cls = 'weak'; tag = `상성 불리 ×${r.mul}`; if (P.sfx) P.sfx.weak(); }
    else { if (P.sfx) P.sfx.hit(); }
    const tagAll = (opts.dagul ? `🔥 다굴 ×${opts.dagul} · ` : '') + (opts.pierce ? '🔱 관통 · ' : '') + tag;
    if (r.dmg > 0) floatNum(target, '-' + r.dmg, cls, tagAll, { fx: opts.fx, big: r.crit || r.relation > 0 });
    else floatNum(target, '보호', 'mp', '충성 수호 막아냄', { fx: opts.fx });
    sparks(target, light, r.crit ? 12 : 7);
    refreshUnit(target);
    if (target.hp <= 0) onUnitDown(target);
  }

  /* ---------------- 공격/스킬/주술/포획/아이템/방어/도주 ---------------- */
  function attackElVec(u) {
    if (u.isHero && u.weaponEl) return M.vecFromEl(u.weaponEl);
    return u.attr;
  }
  async function resolveAttack(u, target, power, isDagul, dagulN, motionOpt) {
    if (!target || target.hp <= 0) return;
    const elVec = attackElVec(u);
    const hitEl = D.EL_ORDER[elVec.indexOf(Math.max(elVec[0], elVec[1], elVec[2], elVec[3]))];
    /* v4.1: 무기 타입 보정 — 도끼 ×1.08 / 곤봉 ×0.98 / 창·활 ×1.0 */
    const trait = weaponTraitOf(u);
    const atkPower = power * (trait ? (trait.atkMul || 1) : 1);
    setLog(`${u.name}의 ${isDagul ? '합동 공격' : '공격'}! → ${target.name}`);
    const mvInfo = dashVec(u, target);
    const go = async (mv) => {
      if (target.hp <= 0) return;
      const hr = hitRoll(u, target, {});
      if (!hr.hit) { applyMiss(target, { attacker: u.name, p: hr.p, fx: (Math.random() * 72 - 36) }); return; }
      const r = M.calcDamage(u, target, atkPower, {
        elVec, invert: BT.invert > 0, wards: activeWards(), hitEl
      });
      if (target.armorEl && target.armorEl === hitEl) r.mul = Math.round(r.mul * 0.8 * 100) / 100;
      const d = Math.hypot(mv.dx, mv.dy) || 1;
      const knock = { dx: Math.round(mv.dx / d * (r.crit ? 18 : 11)), dy: Math.round(mv.dy / d * (r.crit ? 13 : 8)) };
      /* 속성별 이펙트: 화=화염 폭발 · 수=물보라 · 풍=회오리 · 지=암석 파편 · 기본=참절 */
      const fxKind = fxKindFor(hitEl);
      spawnFx(target, fxKind, { crit: r.crit, adv: r.relation > 0, scale: r.crit ? 1.45 : (r.relation > 0 ? 1.18 : 1.0) });
      applyHit(target, r, { dagul: isDagul ? dagulN : null, color: D.ELS[hitEl].light, knock, fx: (Math.random() * 72 - 36), single: true });
      if (!u.isHero) u.mp = Math.min(u.maxMp, u.mp + 2);
      /* v4.1 창 관통 — 적중 시 뒤의 적 1명에게 0.6배 추가 타격 */
      if (trait && trait.pierceMul && !isDagul && target.side === 'enemy') {
        const nxt = BT.enemies.find(e => e.hp > 0 && e !== target && e.idx > target.idx) || BT.enemies.find(e => e.hp > 0 && e !== target);
        if (nxt) {
          const p2 = hitRoll(u, nxt, {});
          if (p2.hit) {
            const r2 = M.calcDamage(u, nxt, power * trait.pierceMul, { elVec, invert: BT.invert > 0, wards: activeWards(), hitEl });
            spawnFx(nxt, fxKindFor(hitEl), { crit: r2.crit, adv: r2.relation > 0, scale: 0.9 });
            applyHit(nxt, r2, { color: D.ELS[hitEl].light, knock: { dx: 10, dy: -4 }, fx: (Math.random() * 40 + 14), single: false, pierce: true });
          } else applyMiss(nxt, { attacker: u.name + '의 관통', p: p2.p, tag: '관통 빗나감' });
        }
      }
    };
    if (motionOpt && motionOpt.noDash) { await go({ dx: 0, dy: 0, dist: 0 }); }
    else await attackMotion(u, target, go);
    void mvInfo;
    await bsleep(isDagul ? 260 : 400);
  }
  /** v4.1: 활 전체 사격 — 적 1기 0.90배 / 2~3기 0.68배 / 4~5기 0.58배 (반격 없음) */
  function bowPowerFor(n) { const ap = D.WEAPON_TRAITS.bow.aoePower; return ap[clamp(n, 1, 5)] || 0.58; }
  async function resolveBowVolley(u, primary) {
    const targets = aliveEnemies();
    if (!targets.length) return;
    const power = bowPowerFor(targets.length);
    const elVec = attackElVec(u);
    const hitEl = D.EL_ORDER[elVec.indexOf(Math.max(elVec[0], elVec[1], elVec[2], elVec[3]))];
    const info = { t: Date.now(), weapon: 'bow', aoe: targets.length, power, targetUids: targets.map(t => t.uid), hits: 0, misses: 0, noCounter: true };
    BT.lastBow = info; BT.bowLog.push(info);
    recMotion(u, primary || targets[0], { phase: 'bow', aoe: targets.length, power, weapon: 'bow', dist: 0 });
    setLog(`🏹 ${u.name}의 활 전체 사격! ${targets.length}기에게 각 ${power}배 — 반격 없음`);
    showBadge(`🏹 활 전체 사격 ×${targets.length} (각 ${power}배)`, 'blue');
    if (P.sfx) P.sfx.adv();
    if (u.el$) { u.el$.classList.add('acting'); }
    await bsleep(160);
    for (const t of targets) {
      if (!BT.active) break;
      if (t.hp <= 0) continue;
      const hr = hitRoll(u, t, {});
      spawnFx(t, fxKindFor(hitEl), { scale: 0.95 });
      if (!hr.hit) { info.misses++; applyMiss(t, { attacker: u.name + '의 활', p: hr.p, fx: (Math.random() * 56 - 28) }); await bsleep(110); continue; }
      const r = M.calcDamage(u, t, power, { elVec, invert: BT.invert > 0, wards: activeWards(), hitEl });
      if (t.armorEl && t.armorEl === hitEl) r.mul = Math.round(r.mul * 0.8 * 100) / 100;
      info.hits++;
      applyHit(t, r, { color: D.ELS[hitEl].light, knock: { dx: 13, dy: -4 }, fx: (Math.random() * 72 - 36), single: false, bow: true });
      await bsleep(120);
      if (checkEnd()) break;
    }
    if (u.el$) u.el$.classList.remove('acting');
    await bsleep(360);
  }
  /** v4.0 다굴(합동 공격): 참여 아군이 함께 대상 앞으로 달려들어 순차 연타 → 함께 복귀 */
  async function resolveDagul(group, target0, bonus) {
    setLog(`🔥 다굴! ${group.map(x => x.u.name).join(' + ')} 합동 공격! (위력 ×${bonus.toFixed(2)})`);
    if (P.sfx) P.sfx.adv();
    const members = group.filter(m => m.u.hp > 0 && m.u.el$);
    const mvs = members.map(m => dashVec(m.u, target0));
    /* ① 준비 동시 */
    members.forEach((m, i) => {
      m.u.el$.classList.add('acting', 'dashing');
      recMotion(m.u, target0, { phase: 'windup', dx: Math.round(mvs[i].dx), dy: Math.round(mvs[i].dy), dist: Math.round(mvs[i].dist), dagul: group.length });
      const body = bodyOf(m.u);
      if (body && body.animate) { try { body.animate([{ transform: 'translate(0px,0px) scale(1,1)' }, { transform: `translate(${(-mvs[i].dx * 0.05).toFixed(1)}px, ${(Math.abs(mvs[i].dy) * 0.02 + 5).toFixed(1)}px) scale(1.10,0.88)` }], { duration: msT(90), easing: 'ease-out' }); } catch (e) {} }
    });
    await bsleep(100);
    /* ② 모두 함께 대상 앞으로 동시 돌진 */
    members.forEach((m, i) => recMotion(m.u, target0, { phase: 'dash', dx: Math.round(mvs[i].dx), dy: Math.round(mvs[i].dy), dist: Math.round(mvs[i].dist), dagul: group.length }));
    const dashAnims = members.map((m, i) => {
      const body = bodyOf(m.u); if (!body || !body.animate) return null;
      try { return body.animate([{ transform: 'translate(0px,0px) scale(1.02,0.98)' }, { transform: `translate(${mvs[i].dx.toFixed(1)}px, ${mvs[i].dy.toFixed(1)}px) scale(1.08,1.03)` }], { duration: msT(125), easing: 'cubic-bezier(.45,.05,.85,.6)', fill: 'forwards' }); } catch (e) { return null; }
    });
    await Promise.all(dashAnims.map(a => a ? a.finished.catch(() => {}) : Promise.resolve()));
    showBadge(`🔥 다굴 ×${group.length}!`, '');
    try {
      /* ③ 순차 연타 (짧은 간격으로 몰아치기) */
      for (let i = 0; i < members.length; i++) {
        const m = members[i]; if (!BT.active) break;
        if (m.u.hp <= 0) { m.used = true; continue; }
        const tgt = target0.hp > 0 ? target0 : focusEnemy();
        if (!tgt) break;
        m.used = true;
        const elVecM = attackElVec(m.u);
        const hitEl = D.EL_ORDER[elVecM.indexOf(Math.max(elVecM[0], elVecM[1], elVecM[2], elVecM[3]))];
        /* v4.1: 명중 판정 + 무기 보정 */
        const hrM = hitRoll(m.u, tgt, {});
        if (!hrM.hit) { applyMiss(tgt, { attacker: m.u.name, p: hrM.p, skill: '다굴', fx: (i % 2 ? 26 : -26) }); await bsleep(95); continue; }
        const trM = weaponTraitOf(m.u);
        const r = M.calcDamage(m.u, tgt, bonus * (trM ? (trM.atkMul || 1) : 1), { elVec: elVecM, invert: BT.invert > 0, wards: activeWards(), hitEl });
        const d = Math.hypot(mvs[i].dx, mvs[i].dy) || 1;
        const knock = { dx: Math.round(mvs[i].dx / d * (r.crit ? 18 : 11)), dy: Math.round(mvs[i].dy / d * (r.crit ? 13 : 8)) };
        const fxKind = fxKindFor(hitEl);
        spawnFx(tgt, fxKind, { crit: r.crit, adv: r.relation > 0, scale: r.crit ? 1.4 : 1.05 });
        applyHit(tgt, r, { dagul: group.length, color: D.ELS[hitEl].light, knock, fx: (i % 2 ? 26 : -26), single: true });
        if (!m.u.isHero) m.u.mp = Math.min(m.u.maxMp, m.u.mp + 2);
        await bsleep(95);
        if (checkEnd()) break;
      }
    } finally {
      /* ④ 함께 자기 자리로 복귀 */
      const rets = members.map((m, i) => {
        const body = bodyOf(m.u); if (!body || !body.animate) return null;
        try { return body.animate([{ transform: `translate(${mvs[i].dx.toFixed(1)}px, ${mvs[i].dy.toFixed(1)}px)` }, { transform: 'translate(0px,0px)' }], { duration: msT(165), easing: 'cubic-bezier(.2,.8,.25,1)' }); } catch (e) { return null; }
      });
      await Promise.all(rets.map(a => a ? a.finished.catch(() => {}) : Promise.resolve()));
      members.forEach((m, i) => {
        if (dashAnims[i]) { try { dashAnims[i].cancel(); } catch (e) {} }
        const b2 = bodyOf(m.u); if (b2) b2.style.transform = '';
        if (m.u.el$) m.u.el$.classList.remove('acting', 'dashing');
        recMotion(m.u, target0, { phase: 'return', dx: 0, dy: 0, dist: 0, dagul: group.length });
      });
    }
  }
  async function resolveSkill(u, targetUid, skillId) {
    /* v4.1: 공용 습득 스킬(배수의 진·3단 공격·일격필살·충성 수호·치유 호흡·방어 돌파) 지원 */
    const common = (skillId && D.COMMON_SKILLS[skillId]) ? D.COMMON_SKILLS[skillId] : null;
    const sk = common || u.skill; if (!sk) return;
    const skName = sk.name;
    const skRec = { t: Date.now(), by: u.name, side: u.side, kind: u.kind, skillId: common ? skillId : null, name: skName };
    BT.skillLog.push(skRec); BT.lastSkill = skRec;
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
    /* v4.1: 치유 호흡 — 자신 HP 30% 즉시 회복 */
    if (sk.kind === 'self_heal') {
      setLog(`${u.name}의 ${skName}! 호흡을 가다듬어 회복한다!`);
      if (u.el$) { u.el$.classList.add('acting'); setTimeout(() => { if (u.el$) u.el$.classList.remove('acting'); }, 320 / BT.speed); }
      await bsleep(240);
      if (P.sfx) P.sfx.heal();
      const before = u.hp; u.hp = Math.min(u.maxHp, u.hp + Math.round(u.maxHp * (sk.healPct || 0.30)));
      if (u.hp > before) { floatNum(u, '+' + (u.hp - before), 'heal', skName); sparks(u, '#9fe8ff', 8); }
      refreshUnit(u);
      await bsleep(520); return;
    }
    /* v4.1: 충성 수호 — 이번 라운드 아군 단일 피해 40% 대신 맞아냄 */
    if (sk.kind === 'ally_guard') {
      u.guardAlly = true; u.guardAllyTurns = Math.max(1, sk.turns || 1);
      setLog(`${u.name}의 ${skName}! 아군 앞장서서 단일 피해 40%를 대신 받는다!`);
      if (P.sfx) P.sfx.buff();
      spawnFx(u, 'guard', { scale: 1.15 });
      floatNum(u, '수호', 'mp', skName + ' · 단일 피해 40% 대신'); sparks(u, '#9fd3ff'); refreshUnit(u);
      await bsleep(520); return;
    }
    if (sk.kind === 'guard') {
      u.guard = true; u.buff = Math.min(3, (u.buff || 0) + 1);
      setLog(`${u.name}의 ${sk.name}! 철벽 방어 태세 (피해 -50%, 공격↑)`);
      if (P.sfx) P.sfx.buff();
      spawnFx(u, 'guard', { scale: 1.15 });
      floatNum(u, '철벽', 'mp', sk.name); sparks(u, '#9fd3ff'); refreshUnit(u);
      await bsleep(560); return;
    }
    const elVec = common ? (u.attr || M.vecFromEl(u.el || 'earth')) : (sk.el ? M.vecFromEl(sk.el) : u.attr);
    const hitEl = common ? u.el : (sk.el || u.el);
    const dmgOpts = { elVec, invert: BT.invert > 0, wards: u.side === 'ally' ? activeWards() : null, hitEl,
      critBonus: sk.critBonus || 0, ignoreDef: !!sk.pierce, ignoreGuard: !!sk.pierce };
    /* v4.1: 배수의 진 — 방어 -35% (2턴 지속) */
    if (sk.selfDefMul != null) {
      u.defMul = sk.selfDefMul; u.defMulTurns = Math.max(1, sk.selfDefTurns || 2);
      floatNum(u, '방어 -35%', 'weak', skName); sparks(u, '#ff9a52', 6); refreshUnit(u);
    }
    if (sk.aoe) {
      setLog(`${u.name}의 ${sk.name}! 모든 적을 공격한다!`);
      if (u.el$) { u.el$.classList.add('acting'); }
      spawnFx(u, ['fire', 'water', 'wind', 'earth'].includes(hitEl) ? hitEl : 'slash', { scale: 1.05 });
      await bsleep(260);
      if (P.sfx) P.sfx.adv();
      const aoeTargets = u.side === 'ally' ? aliveEnemies() : aliveAllies();
      for (const t of aoeTargets) {
        if (t.hp <= 0) continue;
        const hr = hitRoll(u, t, { accMod: sk.accMod || 0 });
        if (!hr.hit) { applyMiss(t, { attacker: u.name, skill: skName, p: hr.p, fx: (Math.random() * 56 - 28) }); await bsleep(150); if (checkEnd()) { if (u.el$) u.el$.classList.remove('acting'); return; } continue; }
        const r = M.calcDamage(u, t, sk.power, dmgOpts);
        if (t.armorEl && t.armorEl === hitEl) r.mul = Math.round(r.mul * 0.8 * 100) / 100;
        spawnFx(t, ['fire', 'water', 'wind', 'earth'].includes(hitEl) ? hitEl : 'slash', { crit: r.crit, adv: r.relation > 0, scale: 1.1 });
        applyHit(t, r, { color: D.ELS[hitEl].light, knock: { dx: (t.side === 'enemy' ? 12 : -12), dy: -4 }, single: false });
        await bsleep(180);
        if (checkEnd()) { if (u.el$) u.el$.classList.remove('acting'); return; }
      }
      if (u.el$) u.el$.classList.remove('acting');
      await bsleep(400); return;
    }
    let t = enemyByUid(targetUid);
    if (u.side === 'ally') { if (!t || t.hp <= 0) t = u.isHero ? focusEnemy() : allyRetarget(); }
    else { t = allyByUid(targetUid) || aliveAllies()[0]; }
    if (!t || t.hp <= 0) { setLog(`${u.name}의 ${sk.name}! (대상 없음)`); return; }
    const accMod = sk.accMod || 0;
    /* v4.1: 3단 공격 — 타당 0.48배 × 3히트, 히트마다 크리·회피 따로 판정 */
    if (sk.kind === 'multi') {
      const nHits = Math.max(2, sk.hits || 3);
      setLog(`${u.name}의 ${skName}! ${nHits}연타! → ${t.name}`);
      if (u.el$) { u.el$.classList.add('acting'); }
      await bsleep(140);
      for (let h = 0; h < nHits; h++) {
        if (!BT.active) break;
        if (!t || t.hp <= 0) { t = allyRetarget(); if (!t) break; }
        const hr = hitRoll(u, t, { accMod });
        if (!hr.hit) { applyMiss(t, { attacker: u.name, skill: skName, p: hr.p, tag: `${h + 1}타 빗나감`, fx: (h - 1) * 18 }); await bsleep(140); continue; }
        const r = M.calcDamage(u, t, sk.power, dmgOpts);
        if (t.armorEl && t.armorEl === hitEl) r.mul = Math.round(r.mul * 0.8 * 100) / 100;
        spawnFx(t, fxKindFor(hitEl), { crit: r.crit, adv: r.relation > 0, scale: r.crit ? 1.3 : 1.0 });
        applyHit(t, r, { dagul: null, color: D.ELS[hitEl].light, knock: { dx: 10, dy: -4 }, fx: (h - 1) * 24, single: true });
        await bsleep(130);
        if (checkEnd()) { if (u.el$) u.el$.classList.remove('acting'); return; }
      }
      if (u.el$) u.el$.classList.remove('acting');
      await bsleep(340);
      return;
    }
    setLog(`${u.name}의 ${skName}! → ${t.name}`);
    const go = async (mv) => {
      const hr = hitRoll(u, t, { accMod });
      if (!hr.hit) { applyMiss(t, { attacker: u.name, skill: skName, p: hr.p, fx: (Math.random() * 72 - 36) }); return; }
      const r = M.calcDamage(u, t, sk.power, dmgOpts);
      if (t.armorEl && t.armorEl === hitEl) r.mul = Math.round(r.mul * 0.8 * 100) / 100;
      const d = Math.hypot(mv.dx, mv.dy) || 1;
      spawnFx(t, fxKindFor(hitEl), { crit: r.crit, adv: r.relation > 0, scale: r.crit ? 1.5 : 1.2 });
      applyHit(t, r, { tag: '', color: D.ELS[hitEl].light, knock: { dx: Math.round(mv.dx / d * 13), dy: Math.round(mv.dy / d * 9) }, single: true, pierce: sk.pierce });
    };
    await attackMotion(u, t, go);
    await bsleep(520);
  }
  async function resolveSpell(u, spellId) {
    const sp = D.SPELLS[spellId]; if (!sp) return;
    if (u.mp < sp.mp) { setLog('기력이 부족하다!'); return; }
    u.mp -= sp.mp; refreshUnit(u);
    setLog(`${u.name}의 정령 주술 — ${sp.name}!`);
    if (u.el$) { u.el$.classList.add('acting'); }
    /* 주술 속성 마법진 */
    spawnFx(u, 'spell', { scale: 1.1 });
    await bsleep(300);
    if (P.sfx) P.sfx.spell();
    if (sp.kind === 'heal') {
      for (const a of aliveAllies()) {
        const heal = Math.round(a.maxHp * sp.pct);
        const before = a.hp; a.hp = Math.min(a.maxHp, a.hp + heal);
        if (a.hp > before) { floatNum(a, '+' + (a.hp - before), 'heal', '생명의 치유'); sparks(a, '#9fe8ff', 9); }
        refreshUnit(a);
      }
      showBadge('💚 생명의 치유', 'blue');
    } else if (sp.kind === 'ward') {
      BT.wards[sp.el] = sp.turns;
      showBadge(`${sp.icon} ${sp.name}!`, 'purple');
      spawnFx(u, ['fire', 'water', 'wind', 'earth'].includes(sp.el) ? sp.el : 'spell', { scale: 1.25 });
      floatNum(u, '우대 ×1.25', 'mp', `${D.ELS[sp.el].full} 속성 3턴`);
    } else if (sp.kind === 'invert') {
      BT.invert = sp.turns;
      showBadge('🌈 오로라 속성 반전!', 'purple');
      floatNum(u, '속성 반전!', 'mp', '유리 ↔ 불리 3턴');
    }
    if (u.el$) setTimeout(() => { if (u.el$) u.el$.classList.remove('acting'); }, 320 / BT.speed);
    await bsleep(620);
  }
  async function resolveGuard(u, silent, cmd) {
    u.guard = true;
    const gain = Math.ceil(u.maxMp * 0.3);
    const before = u.mp; u.mp = Math.min(u.maxMp, u.mp + gain);
    if (!silent) setLog(`${u.name}이(가) 방어 태세! (피해 -50%, MP +${u.mp - before})`);
    if (P.sfx) P.sfx.buff();
    /* 방어 실드 파동 */
    spawnFx(u, 'guard', { scale: 1.15 });
    floatNum(u, '+' + (u.mp - before) + ' MP', 'mp', '방어 태세');
    sparks(u, '#9fd3ff', silent ? 3 : 7); refreshUnit(u);
    /* v4.2.3 기력설정 자동 회복으로 선택된 방어 태세 → 로그·토스트·상태바 반영 */
    if (cmd && cmd.autoMpRecover) recordMpRecover(u, 'guard', before, u.mp);
    await bsleep(silent ? 260 : 460);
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
      refreshUnit(t);
      /* v4.2.3 기력설정 자동 회복으로 선택된 기력열매 → 로그·토스트·상태바 반영 */
      if (cmd && cmd.autoMpRecover) recordMpRecover(t, 'mpfruit', before, t.mp);
      await bsleep(560);
      return;
    }
    refreshUnit(t);
    await bsleep(560);
  }
  /** v4.0: 올가미 포물선 투척 연출 */
  function flyLasso(u, target) {
    const stage = document.getElementById('bt-stage'), host = document.getElementById('bt-fx');
    if (!stage || !host || !u || !u.el$ || !target || !target.el$) return;
    const sr = stage.getBoundingClientRect(), a = centerOf(u), b = centerOf(target);
    const x0 = a.x - sr.left, y0 = a.y - sr.top, x1 = b.x - sr.left, y1 = b.y - sr.top;
    const d = document.createElement('div'); d.className = 'lasso-fly';
    d.style.left = x0.toFixed(0) + 'px'; d.style.top = y0.toFixed(0) + 'px';
    host.appendChild(d);
    try {
      const anim = d.animate([
        { transform: 'translate(-50%,-50%) translate(0px,0px) rotate(0deg) scale(.7)' },
        { transform: `translate(-50%,-50%) translate(${((x1 - x0) * 0.5).toFixed(0)}px, ${((y1 - y0) * 0.5 - 46).toFixed(0)}px) rotate(240deg) scale(1)` },
        { transform: `translate(-50%,-50%) translate(${(x1 - x0).toFixed(0)}px, ${(y1 - y0).toFixed(0)}px) rotate(480deg) scale(1.15)` }
      ], { duration: msT(320), easing: 'cubic-bezier(.3,.1,.7,1)', fill: 'forwards' });
      anim.finished.then(() => { try { anim.cancel(); } catch (e) {} d.classList.add('lasso-hit'); setTimeout(() => d.remove(), msT(360)); }).catch(() => d.remove());
    } catch (e) { d.remove(); }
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
    /* v4.0: 올가미 포물선 투척 */
    flyLasso(u, target);
    await bsleep(300);
    if (target.el$) target.el$.classList.add('capturing');
    spawnFx(target, 'lasso', { scale: 1.0 });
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
      /* v4.0: 포획 당시 레벨(caughtLv) 저장 — Lv.1이면 ★ 1렙 육성(성장 100%), 2+면 야생 포획(0.86~0.92) */
      const pet = M.makePet(target.spId, target.lv, { roll: target.roll, loyalty: 55, caughtLv: target.lv });
      const dx = g.dex[target.spId] || (g.dex[target.spId] = { seen: 0, caught: 0, best: null });
      dx.seen = Math.max(1, dx.seen || 0); dx.caught = (dx.caught || 0) + 1;
      if (!dx.best || M.gradeRank(pet.grade) < M.gradeRank(dx.best)) dx.best = pet.grade;
      /* v4.1: 목표 등급(petKeepGrade) 미만이면 파티/창고에 넣지 않고 즉시 자동 방생 */
      const keepGrade = (g.cfg && g.cfg.bs && g.cfg.bs.petKeepGrade) || 'off';
      const keepRank = { off: -1, 'A': 2, 'S': 1, 'S+': 0 }[keepGrade];
      const isQuestTarget = !!(BT.quest && BT.questSp === target.spId);
      if (keepRank != null && keepRank >= 0 && !isQuestTarget && M.gradeRank(pet.grade) > keepRank) {
        const val = M.releaseValue(pet);
        P.Save.addStones(val);
        BT.discarded.push({ sp: pet.sp, name: sp.name, grade: pet.grade, stones: val, keepGrade, caughtLv: pet.caughtLv });
        target.captured = true; target.hp = 0;
        if (target.el$) { target.el$.classList.add('captured'); target.el$.classList.remove('sel', 'turn'); }
        floatNum(target, '방생', 'weak', `${pet.grade}등급 · 목표 ${keepGrade} 미만`);
        setLog(`🗑 ${sp.name} ${pet.grade}등급 자동 방생! (목표 ${keepGrade}등급 미만 · 🪨 +${val})`);
        if (P.UI && P.UI.toast) P.UI.toast(`🗑 ${pet.grade}등급 자동 방생 (+🪨 ${val}) — 목표 ${keepGrade}등급 이상만 보관!`, 2300);
        if (P.Save) { P.Save.questCapture(target.spId); P.Save.saveNow(); }
        await bsleep(420);
        return;
      }
      let where;
      if (g.party.length < D.PARTY_MAX) { g.party.push(pet); where = 'party'; }
      else { g.box.push(pet); where = 'box'; }
      if (where === 'party' && g.lineup.length < D.LINEUP_MAX && !g.lineup.some(l => l.t === 'pet' && l.id === pet.id)) g.lineup.push({ t: 'pet', id: pet.id });
      target.captured = true; target.hp = 0;
      if (target.el$) { target.el$.classList.add('captured'); target.el$.classList.remove('sel', 'turn'); }
      BT.captured.push(pet);
      setLog(`🎉 ${sp.name} 포획 성공! (성장률 ${pet.grade} · ${pet.caughtLv === 1 ? '★ 1렙 육성' : '야생 포획'})`);
      if (P.Save) { P.Save.questCapture(target.spId); P.Save.saveNow(); }
      if (BT.auto || BT.autoAtk) {
        /* AI모드/제자리/포획 모드: 결과 모달로 자동 전투를 막지 않고 토스트만 */
        if (P.UI && P.UI.toast) P.UI.toast(`🎉 ${sp.name} 포획! ${pet.grade} · ${pet.caughtLv === 1 ? '★ 1렙 육성' : '야생 포획(caughtLv ' + pet.caughtLv + ')'}`, 2400);
      } else if (P.UI && P.UI.openCaptureResult) {
        // 성장률 계산기 결과 시트 (수동 포획)
        await P.UI.openCaptureResult(pet, where);
      }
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
        /* v4.2.2: 공격 대상이 먼저 쓰러졌을 때 — 주인공은 기존처럼 focusEnemy, 펫·봇은 자동 포획 대상을 피해 재선택 */
        const target0 = (enemyByUid(a.cmd.target) && enemyByUid(a.cmd.target).hp > 0) ? enemyByUid(a.cmd.target)
          : (u.isHero ? focusEnemy() : allyRetarget());
        if (!target0) {
          if (!aliveEnemies().length) { checkEnd(); return; }
          a.used = true;
          await resolveGuard(u, true);
          if (checkEnd()) return;
          await bsleep(160);
          continue;
        }
        /* v4.1: 활 장착 주인공 → 적 전체 광역 사격 (다굴 제외 · 반격 없음) */
        if (u.isHero && u.weaponKind === 'bow') {
          a.used = true;
          await resolveBowVolley(u, target0);
          if (!BT.active) return;
          if (checkEnd()) return;
          await bsleep(180);
          continue;
        }
        // 같은 턴 · 같은 적 · 순발력 ±25% 이내 일반 공격 아군 → 다굴 그룹
        const group = [a];
        for (let j = i + 1; j < actions.length; j++) {
          const b = actions[j];
          if (b.used || b.u.hp <= 0 || b.u.side !== 'ally') continue;
          if (b.cmd.type !== 'attack') continue;
          if (b.u.isHero && b.u.weaponKind === 'bow') continue;
          if (b.cmd.target !== target0.uid && !(enemyByUid(b.cmd.target) && enemyByUid(b.cmd.target) === target0)) continue;
          if (!M.withinDagulRange(u.spd, b.u.spd)) continue;
          group.push(b);
        }
        if (group.length >= 2) {
          const bonus = M.dagulBonus(group.length);
          /* v4.0: 참여 아군이 함께 대상 앞으로 달려들어 순차 연타 → 함께 복귀 */
          await resolveDagul(group, target0, bonus);
          if (!BT.active) return;
          if (checkEnd()) return;
          await bsleep(200);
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
        await resolveSkill(u, a.cmd.target, a.cmd.skillId);
      } else if (a.cmd.type === 'spell') {
        await resolveSpell(u, a.cmd.spellId);
      } else if (a.cmd.type === 'capture') {
        await resolveCapture(u, a.cmd);
      } else if (a.cmd.type === 'item') {
        await resolveItem(u, a.cmd);
      } else if (a.cmd.type === 'guard') {
        await resolveGuard(u, false, a.cmd);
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
    /* v4.1: 배수의 진 방어 저하·충성 수호 지속턴 감소 */
    BT.allies.concat(BT.enemies).forEach(x => {
      if (x.defMulTurns > 0) { x.defMulTurns--; if (x.defMulTurns <= 0) { x.defMul = null; x.defMulTurns = 0; } }
      if (x.guardAllyTurns > 0) { x.guardAllyTurns--; if (x.guardAllyTurns <= 0) { x.guardAlly = false; x.guardAllyTurns = 0; } }
    });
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
    /* v4.2.2: 전투 후 자동 회복(기타설정) 결과 */
    if (info.autoHeal && info.autoHeal.length) rows.push(`<div class="br-row br-heal"><span>🍖 자동 회복</span><b>${U.esc(info.autoHeal.join(' · '))}</b></div>`);
    if (info.autoHealWarn && info.autoHealWarn.length) rows.push(`<div class="br-up warn">⚠️ ${U.esc(info.autoHealWarn.join(' · '))}</div>`);
    /* v4.1: 레이드 결과 — 누적 데미지 · 금속 파편 · 보스 드롭 */
    const rd = info.raid;
    if (rd) {
      rows.push(`<div class="br-row br-raid"><span>⚔ 레이드 ${U.esc(rd.bossName)} Lv.${rd.stage}${rd.cleared ? ' 격파!' : ''}</span><b>누적 데미지 ${rd.damage.toLocaleString()}</b></div>`);
      rows.push(`<div class="br-row"><span>획득 금속 파편</span><b>🔩 +${rd.shards}</b></div>`);
      if (rd.drops && rd.drops.length) rows.push(`<div class="br-row"><span>레이드 드롭</span><div class="br-chips">${rd.drops.map(d => `<span class="need-chip">${d.ic || '🎁'} ${U.esc(d.name)}${d.grade ? ' ' + d.grade : ''}${d.n > 1 ? ' ×' + d.n : ''}</span>`).join('')}</div></div>`);
      if (rd.cleared) rows.push(`<div class="br-up evo">✦ ${U.esc(rd.bossName)} 격파! 다음 단계 Lv.${rd.nextStage}${rd.nextStage >= D.RAID_MAX_STAGE ? ' (최고 단계)' : ''}${rd.newBoss ? ' · 🔓 새 보스 발견!' : ''}</div>`);
      else rows.push(`<div class="br-up warn">누적 데미지만큼 금속 파편을 받았어요 — 레이드 허브에서 다시 도전!</div>`);
    }
    const hunt = !rd && !!P.app.autoHunt && P.World.cur && !P.World.cur.def.safe;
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
        try {
          if (BT.phase !== 'end') return;
          const el2 = document.getElementById('battle-result'); if (!el2 || !el2.classList.contains('show')) return;
          if (!(P.app.autoHunt && P.World.cur && !P.World.cur.def.safe)) return;
          hideResultOverlay();
          const enemies = rollEnemies(BT.mapId, null);
          startBattle({ enemies, mapId: BT.mapId, boss: false, wild: null, chain: true });
        } catch (e) { recoverBattleError(e); }
      }, 1100 / BT.speed);
    }
  }
  function showLoseOverlay(info) {
    const el = document.getElementById('battle-result');
    const rd = info && info.raid;
    if (rd) {
      el.innerHTML = `<div class="br-card">
        <div class="br-title lose">레이드 실패...</div>
        <div class="br-sub">⚔ <b>${U.esc(rd.bossName)} Lv.${rd.stage}</b> · 누적 데미지 <b>${rd.damage.toLocaleString()}</b><br>획득 금속 파편 <b>🔩 +${rd.shards}</b> — 파티는 모닥불에서 회복됐어요. 레이드 허브에서 다시 도전!</div>
        <div class="br-btns"><button class="btn btn-primary btn-xl" id="br-village2">🔥 모닥불로 돌아가기</button></div>
      </div>`;
      el.classList.add('show');
      document.getElementById('br-village2').onclick = () => { if (P.sfx) P.sfx.click(); hideResultOverlay(); leaveBattle(true); };
      return;
    }
    el.innerHTML = `<div class="br-card">
      <div class="br-title lose">파티가 쓰러졌다...</div>
      <div class="br-sub">정신을 차려 보니 초원 거점 마을의 모닥불 앞이었다.<br>다행히 <b style="color:#9a4e2a">석기는 하나도 잃지 않았고</b>, 파티의 HP와 MP가 모두 회복됐다.</div>
      <div class="br-btns"><button class="btn btn-primary btn-xl" id="br-village2">🔥 모닥불로 돌아가기</button></div>
    </div>`;
    el.classList.add('show');
    document.getElementById('br-village2').onclick = () => { if (P.sfx) P.sfx.click(); hideResultOverlay(); leaveBattle(true); };
  }
  /* =====================================================================
     v4.2.2 전투 후 자동 회복 — 전투설정 → 기타설정 (그동안 UI만 있고 미구현이던 6개 옵션)
     · otherSpell 주술 사용 X%   — 파티 체력이 X% 이하이면 장착 부적의 '생명의 치유' 주술(MP 소모)
     · otherItem  아이템 사용 X%  — 체력이 X% 이하이면 구운 고기(HP +60) 자동 사용
     · otherMpRecover 기력회복 X% — 기력(MP)이 X%보다 적으면 X%까지 회복
     · autoMeat 고기 자동 사용    — 체력이 가득 찰 때까지 구운 고기 자동 사용
     · dropAllMeat 고기 모두 버리기 — 전투 후 남은 구운 고기 전부 버림
     · autoStack 템 자동 겹치기    — 장비 가방(D.BAG_SIZE칸)을 넘치면 빈 가방으로 자동 정리
     ===================================================================== */
  let lastAutoHealToast = 0;
  function autoHealToast(msg) {
    const now = Date.now();
    if (now - lastAutoHealToast < 1800) return;   /* 연속 전투(제자리 자동사냥) 시 토스트 과다 스팸 방지 */
    lastAutoHealToast = now;
    if (P.UI && P.UI.toast) P.UI.toast(msg, 2400);
  }
  /** 회복 대상: 주인공 + 파티 펫(출전·탑승 포함) — 실제 저장되는 HP/MP 기준 */
  function recoveryTargets(g) {
    const hs = M.heroStats(g);
    const heroU = BT.allies.find(a => a.isHero) || null;
    const list = [{
      name: g.name, isHero: true, pet: null, unit: heroU,
      hp: () => g.hp, maxHp: () => hs.maxHp, mp: () => g.mp, maxMp: () => hs.maxMp,
      addHp: n => { g.hp = Math.min(hs.maxHp, g.hp + n); if (heroU) heroU.hp = g.hp; },
      addMp: n => { g.mp = Math.min(hs.maxMp, g.mp + n); if (heroU) heroU.mp = g.mp; }
    }];
    (g.party || []).forEach(pet => {
      const st = M.petStats(pet);
      const unit = BT.allies.find(a => a.pet === pet) || null;
      list.push({
        name: (D.SPECIES[pet.sp] || {}).name || '펫', isHero: false, pet, unit,
        hp: () => pet.hp, maxHp: () => st.maxHp, mp: () => pet.mp, maxMp: () => st.maxMp,
        addHp: n => { pet.hp = Math.min(st.maxHp, pet.hp + n); if (unit) unit.hp = pet.hp; },
        addMp: n => { pet.mp = Math.min(st.maxMp, pet.mp + n); if (unit) unit.mp = pet.mp; }
      });
    });
    return list;
  }
  function applyPostBattleRecovery(g, result, info) {
    const rec = { t: Date.now(), result, parts: [], warns: [], before: '', after: '' };
    try {
      const bs = (g.cfg && g.cfg.bs) || {};
      const list = recoveryTargets(g);
      const snap = () => list.map(t => `${t.name} HP ${Math.round(t.hp())}/${t.maxHp()} · MP ${Math.round(t.mp())}/${t.maxMp()}`).join(' | ');
      rec.before = snap();
      const pctOf = (v, def) => clamp((v == null || isNaN(+v)) ? def : +v, 0, 100) / 100;
      /* 1) 주술 사용 — 회복 주술(생명의 치유) */
      const sp = (g.equip && g.equip.charm && D.SPELLS[g.equip.charm.spell]) || null;
      if (bs.otherSpell && sp && sp.kind === 'heal') {
        const pct = pctOf(bs.otherSpellPct, 30);
        let casts = 0;
        for (let n = 0; n < 4; n++) {
          if (!list.some(t => t.hp() < t.maxHp() && t.hp() / t.maxHp() <= pct)) break;
          if (g.mp < sp.mp) { rec.warns.push(`기력 부족 — ${sp.name} 주술을 쓰지 못했어요`); break; }
          g.mp -= sp.mp;
          list.forEach(t => t.addHp(Math.round(t.maxHp() * sp.pct)));
          casts++;
        }
        if (casts) rec.parts.push(`${sp.icon || '💚'} ${sp.name} ×${casts}(MP −${sp.mp * casts})`);
      }
      /* 2) 아이템 사용 — 구운 고기 */
      let meatUsed = 0;
      const feedMeat = t => {
        g.inv.meat--; meatUsed++; t.addHp(60);
        if (t.pet) t.pet.loyalty = Math.min(100, (t.pet.loyalty || 0) + 10);
      };
      if (bs.otherItem) {
        const pct = pctOf(bs.otherItemPct, 60);
        for (const t of list) {
          let guardN = 0;
          while (t.hp() < t.maxHp() && t.hp() / t.maxHp() <= pct && (g.inv.meat || 0) > 0 && guardN++ < 300) feedMeat(t);
        }
        if (list.some(t => t.hp() < t.maxHp() && t.hp() / t.maxHp() <= pct)) rec.warns.push('구운 고기가 없어 체력을 다 못 채웠어요');
      }
      /* 3) 고기 자동 사용 — 체력이 가득 찰 때까지 */
      if (bs.autoMeat) {
        for (const t of list) {
          let guardN = 0;
          while (t.hp() < t.maxHp() && (g.inv.meat || 0) > 0 && guardN++ < 300) feedMeat(t);
        }
      }
      if (meatUsed) rec.parts.push(`🍖 구운 고기 ×${meatUsed}`);
      /* 4) 기력회복 — 기력(MP)이 X%보다 적으면 X%까지 회복 */
      if (bs.otherMpRecover) {
        const pct = pctOf(bs.otherMpRecoverPct, 100);
        let mpGain = 0;
        for (const t of list) {
          const targetMp = Math.round(t.maxMp() * pct);
          if (t.mp() < targetMp) { const d = targetMp - t.mp(); mpGain += d; t.addMp(d); }
        }
        if (mpGain > 0) rec.parts.push(`💧 기력 +${mpGain} (${Math.round(pct * 100)}%까지)`);
      }
      /* 5) 고기 모두 버리기 */
      if (bs.dropAllMeat && (g.inv.meat || 0) > 0) { rec.parts.push(`🗑 구운 고기 ×${g.inv.meat} 버림`); g.inv.meat = 0; }
      /* 6) 템 자동 겹치기 — 장비 가방이 15칸을 넘치면 빈 가방으로 자동 정리 */
      if (bs.autoStack) {
        const its = g.items || [];
        /* v4.2.3: 확장된 가방 상수(D.BAG_SIZE × D.BAG_COUNT = 3×30 = 90칸)를 그대로 참조 */
        const over = Array.from({ length: D.BAG_COUNT }, (_, k) => k + 1).some(b => its.filter(it => (it.bag || 1) === b).length > D.BAG_SIZE)
          || its.some(it => (it.bag || 1) < 1 || (it.bag || 1) > D.BAG_COUNT);
        if (over) {
          its.sort((a, b) => {
            const sa = D.SLOT_KEYS.indexOf(a.slot), sb = D.SLOT_KEYS.indexOf(b.slot);
            if (sa !== sb) return sa - sb;
            const ga = D.GRADE_ORDER.indexOf(a.grade), gb = D.GRADE_ORDER.indexOf(b.grade);
            if (ga !== gb) return ga - gb;
            return (b.tier || 1) - (a.tier || 1);
          });
          its.forEach((it, i) => { it.bag = Math.min(D.BAG_COUNT, Math.floor(i / D.BAG_SIZE) + 1); });
          rec.parts.push(`🎒 장비 가방 자동 정리(${its.length}개)`);
        }
      }
      rec.after = snap();
      /* 전투 화면 유닛 HP 바 + 상단 HUD 즉시 반영 */
      BT.allies.forEach(a => { if (a.el$) refreshUnit(a); });
      if (P.UI && P.UI.updateHud) P.UI.updateHud();
      if (rec.parts.length) {
        const msg = `🍖 자동 회복: ${rec.parts.join(' · ')}`;
        const el = document.getElementById('battle-log');
        const prev = el ? (el.textContent || '') : '';
        /* 포획 성공 직후에는 포획 로그를 덮어쓰지 않고 이어서 표시 */
        setLog(prev.indexOf('포획 성공') >= 0 ? `${prev} · ${msg}` : msg);
        autoHealToast(msg);
      }
      if (rec.warns.length) autoHealToast(`⚠️ ${rec.warns.join(' · ')}`);
    } catch (e) { try { console.warn('[autoheal]', e); } catch (_) {} }
    BT.autoHealLog.push(rec); if (BT.autoHealLog.length > 30) BT.autoHealLog.shift();
    BT.lastAutoHeal = rec;
    if (info) { info.autoHeal = rec.parts; info.autoHealWarn = rec.warns; }
    return rec;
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
      // 경험치 · 석기 · 소재 드롭 (v4.0: 레벨차 보정 × 환생 초보자 버프 × 경험치 배율)
      const expModeMul = (g.cfg && g.cfg.expMode === 2) ? 2 : 1;
      BT.killed.forEach(e => {
        let ex = M.enemyExp(e.spId, e.lv, e.boss);
        ex = Math.round(ex * M.expLevelMul(e.lv, g.lv) * M.rebirthExpMult(g.rb) * expModeMul);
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
      // 파티 펫 (출전 펫 전체 경험치) + v4.2.2 탑승 펫(주인공과 일체화되어 출전 유닛에 없음)도 경험치 지급
      const expPetIds = new Set();
      BT.allies.filter(a => a.kind === 'pet' && a.pet).forEach(a => {
        const pet = a.pet; expPetIds.add(pet.id);
        const ev = P.Save.gainPetExp(pet, info.exp);
        if (ev.length) {
          const st2 = M.petStats(pet); pet.hp = st2.maxHp; pet.mp = st2.maxMp;
          a.lv = pet.lv; a.maxHp = st2.maxHp; a.maxMp = st2.maxMp; a.atk = st2.atk; a.def = st2.def; a.spd = st2.spd;
          info.ups.push({ who: a.name, lv: pet.lv });
          ev.forEach(x => { if (x.evo) info.evos.push({ who: a.name, stage: x.evo }); });
        }
      });
      /* v4.2.2: 탑승 펫 경험치 누락 수정 — 출전 유닛 목록에 없어 EXP를 못 받던 문제 (같은 펫 중복 지급 방지) */
      {
        const heroM0 = BT.allies.find(a => a.isHero);
        const tPet = heroM0 && heroM0.mount && heroM0.mount.pet;
        if (tPet && !expPetIds.has(tPet.id)) {
          expPetIds.add(tPet.id);
          const tName = heroM0.mount.name;
          const ev = P.Save.gainPetExp(tPet, info.exp);
          if (ev.length) {
            const st2 = M.petStats(tPet);
            /* 레벨업: 다른 출전 펫처럼 HP·MP 최대치까지 회복 + 탑승 유닛 최대 HP 동기화 */
            heroM0.mount.maxHp = st2.maxHp; heroM0.mount.hp = st2.maxHp;
            tPet.hp = st2.maxHp; tPet.mp = st2.maxMp;
            info.ups.push({ who: tName, lv: tPet.lv });
            ev.forEach(x => { if (x.evo) info.evos.push({ who: tName, stage: x.evo }); });
          }
        }
      }
      // 충성도: 승리 시 출전 펫 +2
      BT.allies.filter(a => a.kind === 'pet' && a.pet).forEach(a => {
        if (a.hp > 0) { a.loyalty = Math.min(100, a.loyalty + 2); }
        a.pet.loyalty = a.loyalty;
        if (a.pet.loyalty <= 15) info.notes.push(`💔 ${a.name} 충성도가 위험해요 (${a.pet.loyalty}) — 충성 먹이로 케어하세요!`);
        else if (a.pet.loyalty <= 65) info.notes.push(`⚠️ ${a.name} 충성도 ${a.pet.loyalty} — 65 이하에선 가끔 "NO!" 불복종!`);
      });
      // v4.0: 탑승 펫은 주인공과 일체화되어 출전 유닛에 없으므로 별도로 HP 저장 · 충성 +2
      const heroM = BT.allies.find(a => a.isHero);
      if (heroM && heroM.mount && heroM.mount.hp > 0) {
        const mp = heroM.mount.pet; mp.hp = heroM.mount.hp;
        mp.loyalty = Math.min(100, (mp.loyalty || 0) + 2);
        if (mp.loyalty <= 15) info.notes.push(`💔 탑승 펫 ${heroM.mount.name} 충성도가 위험해요 (${mp.loyalty})`);
        else if (mp.loyalty <= 65) info.notes.push(`⚠️ 탑승 펫 ${heroM.mount.name} 충성도 ${mp.loyalty}`);
        if (heroM.mount.hp < heroM.mount.maxHp) info.notes.push(`🐎 ${heroM.mount.name}이(가) 피해를 분담했어요 (HP ${heroM.mount.hp}/${heroM.mount.maxHp})`);
      }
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
      /* 탑승 펫 HP 동기화 (도주 종료 시에도 전투 중 감소분을 저장값에 반영) */
      const heroF = BT.allies.find(a => a.isHero);
      if (heroF && heroF.mount && heroF.mount.pet) heroF.mount.pet.hp = Math.max(0, heroF.mount.hp);
      /* v4.2.2: 전투 후 자동 회복 (전투설정 → 기타설정) — 승리·도주 시 적용 */
      applyPostBattleRecovery(g, result, info);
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
    /* v4.1: 레이드 정산 — 누적 데미지·단계별 금속 파편 + 보스별 각성석/영혼 조각/전설 장비 드롭 */
    if (BT.raid && P.Raid) {
      info.raid = P.Raid.finishBattle(g, { bossId: BT.raid.bossId, stage: BT.raid.stage, damage: BT.raid.damage, cleared: result === 'win' });
    }
    if (result === 'win') showWinOverlay(info);
    else if (result === 'lose') { if (P.sfx) P.sfx.defeat(); showLoseOverlay(info); }
    else { hideResultOverlay(); leaveBattle(); if (P.UI) P.UI.toast(info.raid ? `🔩 금속 파편 +${info.raid.shards} (누적 데미지 ${info.raid.damage})` : '무사히 도망쳤어요!'); }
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
      if (!inBattle && P.app.screen === 'battle') leaveBattle(false);   /* v4.2.1: 전투 화면 잔류 상태 정리 후 재개 */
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
    /* v4.1: 전투 중 정보 조회 — 페트 / 상태 (전투를 중단하지 않고 시트 오버레이) */
    const bp = document.getElementById('bt-pet'); if (bp) bp.onclick = () => { if (P.sfx) P.sfx.click(); if (P.UI && P.UI.openBattlePet) P.UI.openBattlePet(); };
    const bst = document.getElementById('bt-status'); if (bst) bst.onclick = () => { if (P.sfx) P.sfx.click(); if (P.UI) P.UI.openStatus(); };
  }

  P.Battle = {
    BT, startEncounter, startBattle, startQuestBattle, startRaidBattle, abortBattle, rollEnemies, autoCommand, enemyCmd, computeOrder,
    cycleSpeed, syncSpeedUi, syncAutoUi, syncAutoAtkUi, syncHuntUi, syncPos, toggleAuto, toggleAutoAtk,
    toggleAutoHunt, setAutoHunt, bindTopButtons, refreshHeroInBattle, noLv1AutoFlee,
    leaveBattle, focusEnemy, currentEnemyTarget, setTarget, renderPanel, autoCommand, autoMpRecoverCmd,
    bowPowerFor, resolveBowVolley, resolveAttack, resolveSkill, resolveCapture, applyHit, hitRoll, weaponTraitOf,
    get active() { return BT.active; }
  };
  P.BT = BT;
})(window.PRIM = window.PRIM || {});
