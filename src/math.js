/* =====================================================================
   태초기 (PRIMORDIA) — src/math.js
   유틸 · 10칸 속성 상성 공식 · 성장률 S+~C · 스탯 · 다굴 · 충성도 · 환생 · 합성
   ===================================================================== */
(function (P) {
  'use strict';
  const D = P.D;

  /* ---------------- utils ---------------- */
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const rand = (a, b) => a + Math.random() * (b - a);
  const randInt = (a, b) => Math.floor(rand(a, b + 1));
  const pick = arr => arr[Math.floor(Math.random() * arr.length)];
  const round2 = v => Math.round(v * 100) / 100;
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }
  function mulberry(a) {
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      let t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  const hash2 = (x, y, s = 0) => { let h = (x * 374761393 + y * 668265263 + s * 2147483647) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  function weightedPick(pool, w) {
    const total = w.reduce((a, b) => a + b, 0);
    let r = Math.random() * total;
    for (let i = 0; i < pool.length; i++) { r -= w[i]; if (r <= 0) return pool[i]; }
    return pool[pool.length - 1];
  }

  /* ---------------- 속성 10칸 ---------------- */
  function vecFromEl(el) { const v = [0, 0, 0, 0]; v[D.EL_INDEX[el]] = 10; return v; }
  /** 종족의 10칸 속성 벡터 (v4.0: 복합속성 펫은 sp.attr 사용) */
  function spAttr(spId) { const sp = D.SPECIES[spId]; return (sp && sp.attr) ? sp.attr.slice() : vecFromEl((sp && sp.el) || 'earth'); }
  function vecSum(v) { return v[0] + v[1] + v[2] + v[3]; }
  function attrSum(v) { return vecSum(v); }
  function validAttr(v) {
    if (!v || v.length !== 4 || vecSum(v) !== 10) return false;
    const nz = v.map((n, i) => n > 0 ? i : -1).filter(i => i >= 0);
    if (nz.length === 0 || nz.length > 2) return false;
    if (nz.length === 2) {
      const d = Math.abs(nz[0] - nz[1]);
      if (!(d === 1 || d === 3)) return false; // 지-수-화-풍-지 인접만 허용
    }
    return v.every(n => Number.isInteger(n) && n >= 0 && n <= 10);
  }
  function vecString(v) {
    const parts = [];
    for (let i = 0; i < 4; i++) if (v[i] > 0) parts.push(D.ELS[D.EL_ORDER[i]].name + v[i]);
    return parts.join('') || '무속성';
  }
  function domEl(v) { let bi = 0; for (let i = 1; i < 4; i++) if (v[i] > v[bi]) bi = i; return D.EL_ORDER[bi]; }
  function elemRelMul(ai, di) {
    const a = D.EL_ORDER[ai], d = D.EL_ORDER[di];
    if (D.ELS[a].beat === d) return 1.35;
    if (D.ELS[d].beat === a) return 0.75;
    return 1;
  }
  /** 10칸 비율 기반 상성 배율: Σ a_i · d_j · rel(i,j) / 100 */
  function elemMul(aVec, dVec, invert) {
    let s = 0;
    for (let i = 0; i < 4; i++) {
      if (!aVec[i]) continue;
      for (let j = 0; j < 4; j++) {
        if (!dVec[j]) continue;
        let m = elemRelMul(i, j);
        if (invert && m !== 1) m = m > 1 ? 0.75 : 1.35;
        s += aVec[i] * dVec[j] * m;
      }
    }
    return s / 100;
  }
  /** 대표 속성 4종에 대한 공격 배율 표 */
  function attrMulTable(v) {
    return D.EL_ORDER.map(el => ({ el, mul: elemMul(v, vecFromEl(el), false) }));
  }

  /* ---------------- 성장률 (S+ / S / A / B / C) ---------------- */
  function letterOfFactor(f) { return f >= 1.18 ? 'S+' : f >= 1.09 ? 'S' : f >= 1.00 ? 'A' : f >= 0.91 ? 'B' : 'C'; }
  function gradeOfAvg(a) { return a >= 1.17 ? 'S+' : a >= 1.09 ? 'S' : a >= 1.00 ? 'A' : a >= 0.91 ? 'B' : 'C'; }
  function gradeRank(g) { return D.GRADE_ORDER.indexOf(g); }
  function gradeClass(g) { return g === 'S+' ? 'Splus' : g; }
  function avgRoll(roll) { return (roll.hp + roll.atk + roll.def + roll.spd) / 4; }
  /** v4.0: 야생 포획 성장 패널티 — caughtLv===1은 1.0(온전), caughtLv>=2는 0.86~0.92 */
  function wildMul(caughtLv) {
    const lv = caughtLv == null ? 1 : caughtLv;
    if (lv <= 1) return 1;
    return Math.round(clamp(0.92 - 0.0012 * (lv - 2), 0.86, 0.92) * 1000) / 1000;
  }
  /** v4.0: 진화 성장 보너스 합계 (오형제 등 evoGrowth [Lv30, Lv60]) */
  function evoGrowthAdd(spId, lv) {
    const sp = D.SPECIES[spId]; if (!sp || !sp.evoGrowth) return 0;
    const a = sp.evoGrowth; const L = lv || 1;
    return round2((L >= 30 ? (a[0] || 0) : 0) + (L >= 60 ? (a[1] || 0) : 0));
  }
  /** 종족별 개별 성장률 수치 (예: 체력 1.62) — lv 주면 진화 성장 보너스 반영 */
  function growthValues(spId, roll, lv) {
    const sp = D.SPECIES[spId];
    const gr = sp.gr, grSum = gr.hp + gr.atk + gr.def + gr.spd;
    const add = evoGrowthAdd(spId, lv);
    /* v4.0: 진화 성장 보너스는 합계에 '덧셈' (+0.46 → 총성장 ~5.44) */
    return {
      hp: round2(gr.hp * roll.hp + add * gr.hp / grSum), atk: round2(gr.atk * roll.atk + add * gr.atk / grSum),
      def: round2(gr.def * roll.def + add * gr.def / grSum), spd: round2(gr.spd * roll.spd + add * gr.spd / grSum)
    };
  }
  function totalGrowth(spId, roll, lv) {
    const g = growthValues(spId, roll, lv);
    return round2(g.hp + g.atk + g.def + g.spd);
  }
  /** 초기치 + 성장률 계산기: {init, growth, letters, total, grade, wildMul, effGrowth, totalEff, evoAdd}
      lv·caughtLv를 주면 진화 성장 보너스 / 야생 포획 패널티까지 계산한다. */
  function growthCalc(spId, roll, lv, caughtLv) {
    const sp = D.SPECIES[spId];
    const growth = growthValues(spId, roll, lv);
    const wm = wildMul(caughtLv);
    const effGrowth = { hp: round2(growth.hp * wm), atk: round2(growth.atk * wm), def: round2(growth.def * wm), spd: round2(growth.spd * wm) };
    const total = totalGrowth(spId, roll, lv);
    return {
      init: { hp: sp.base.hp, atk: sp.base.atk, def: sp.base.def, spd: sp.base.spd },
      growth, effGrowth, wildMul: wm, evoAdd: evoGrowthAdd(spId, lv),
      letters: { hp: letterOfFactor(roll.hp), atk: letterOfFactor(roll.atk), def: letterOfFactor(roll.def), spd: letterOfFactor(roll.spd) },
      total, totalEff: round2(total * wm), grade: gradeOfAvg(avgRoll(roll))
    };
  }
  const RARE_BOOST = { 1: 0, 2: 0.05, 3: 0.09 };
  function rollGrowth(spId, boost = 0, minGrade = null) {
    const sp = D.SPECIES[spId];
    const b = boost + (RARE_BOOST[sp.tier] || 0);
    let best = null;
    for (let t = 0; t < 80; t++) {
      const roll = {
        hp: round2(clamp(0.68 + Math.random() * 0.64 + b, 0.5, 1.55)),
        atk: round2(clamp(0.68 + Math.random() * 0.64 + b, 0.5, 1.55)),
        def: round2(clamp(0.68 + Math.random() * 0.64 + b, 0.5, 1.55)),
        spd: round2(clamp(0.68 + Math.random() * 0.64 + b, 0.5, 1.55))
      };
      const grade = gradeOfAvg(avgRoll(roll));
      const out = { roll, grade, total: totalGrowth(spId, roll) };
      if (!minGrade) return out;
      if (gradeRank(grade) <= gradeRank(minGrade)) return out;
      if (!best || gradeRank(grade) < gradeRank(best.grade)) best = out;
    }
    return best;
  }
  function makePet(spId, lv, opts = {}) {
    const g = opts.roll ? { roll: opts.roll, grade: gradeOfAvg(avgRoll(opts.roll)) } : rollGrowth(spId, opts.boost || 0, opts.minGrade || null);
    const rb = opts.rb || 0;
    const maxLv = D.maxPetLv({ rb });
    const pet = {
      id: uid(), sp: spId, lv: clamp(lv || 1, 1, maxLv), exp: 0,
      roll: g.roll, grade: gradeOfAvg(avgRoll(g.roll)), bonus: opts.bonus || 0,
      loyalty: opts.loyalty != null ? opts.loyalty : 65, hp: 0, mp: 0,
      ride: opts.ride || 0, rb,
      /* v4.0: 포획 당시 레벨 저장 — 1이면 ★ 1렙 육성(성장 100%), 2+면 야생 포획(0.86~0.92) */
      caughtLv: clamp(opts.caughtLv != null ? opts.caughtLv : petLvBefore(lv, rb), 1, maxLv),
      /* v4.1: 공용 습득 스킬 슬롯 2칸 + 각성 단계 */
      extraSkills: normExtraSkills(opts.extraSkills), awaken: clamp(opts.awaken || 0, 0, D.MAX_AWAKEN)
    };
    const st = petStats(pet); pet.hp = st.maxHp; pet.mp = st.maxMp;
    return pet;
  }
  function petLvBefore(lv, rb) { return clamp(Math.floor(lv || 1), 1, D.maxPetLv({ rb: rb || 0 })); }
  /** v4.1: 공용 스킬 슬롯 정규화 — 유효한 스킬명 최대 2개, 갭 기본값 ['배수의 진','3단 공격'] */
  function normExtraSkills(arr) {
    const out = [];
    (Array.isArray(arr) ? arr : D.DEFAULT_EXTRA_SKILLS).forEach(n => {
      if (D.COMMON_SKILLS[n] && out.indexOf(n) < 0 && out.length < D.EXTRA_SKILL_SLOTS) out.push(n);
    });
    return out;
  }
  function evoStage(lv) { return lv >= 60 ? 'ancient' : lv >= 30 ? 'adult' : 'baby'; }
  function evoName(stage) { return stage === 'ancient' ? '고대종' : stage === 'adult' ? '성체' : '아기'; }
  function evoMul(lv) { return lv >= 60 ? 1.22 : lv >= 30 ? 1.10 : 1; }
  function petStats(d) {
    const sp = D.SPECIES[d.sp]; const g = Math.max(0, d.lv - 1);
    /* v4.1: 각성(각성석) 1단계당 스탯 +3% */
    const k = evoMul(d.lv) * (1 + 0.04 * (d.bonus || 0)) * (1 + 0.03 * (d.awaken || 0));
    const r = d.roll; const gr = sp.gr;
    /* v4.0: 초기치(base)는 100% 보존, 성장분에만 야생 포획 패널티(0.86~0.92) · 진화 성장 보너스 적용 */
    const wm = wildMul(d.caughtLv);
    const grSum = gr.hp + gr.atk + gr.def + gr.spd;
    const evoAdd = evoGrowthAdd(d.sp, d.lv);
    const w = wm;
    const ea = evoAdd;
    return {
      maxHp: Math.round((sp.base.hp + g * (gr.hp * r.hp * 6.5 * w + ea * 6.5 * gr.hp / grSum)) * k),
      atk: Math.round((sp.base.atk + g * (gr.atk * r.atk * 1.6 * w + ea * 1.6 * gr.atk / grSum)) * k),
      def: Math.round((sp.base.def + g * (gr.def * r.def * 3.0 * w + ea * 3.0 * gr.def / grSum)) * k),
      spd: Math.max(1, Math.round((sp.base.spd + g * (gr.spd * r.spd * 1.3 * w + ea * 1.3 * gr.spd / grSum)) * k)),
      maxMp: 16 + d.lv * 3
    };
  }
  /** v4.0: 전투력 · 명중/회피/반격/치명 보정 (페트정보 표시용) */
  function combatPower(pet) {
    const st = petStats(pet);
    return Math.round(st.maxHp * 0.5 + st.atk * 2.0 + st.def * 1.5 + st.spd * 1.2);
  }
  function petCorrections(pet) {
    const st = petStats(pet);
    return {
      hit: clamp(Math.round(80 + st.spd * 0.2), 80, 130),
      eva: clamp(Math.round(5 + st.spd * 0.15), 5, 40),
      counter: clamp(Math.round(5 + st.def * 0.2), 5, 35),
      crit: clamp(Math.round(5 + st.atk * 0.1), 5, 30)
    };
  }
  function petExpNeed(lv) { return Math.round(20 + lv * 10 + lv * lv * 0.6); }
  function petRebirth(pet) {
    // 부모 성장률 계승 + S+ 재도전: 각 계수를 0~+0.15 상승 재추첨 (절대 하락 없음)
    const roll = {};
    ['hp', 'atk', 'def', 'spd'].forEach(k => { roll[k] = round2(clamp(pet.roll[k] + rand(0, 0.15), 0.5, 1.6)); });
    const rb = (pet.rb || 0) + 1;
    const out = Object.assign({}, pet, { lv: 1, exp: 0, roll, grade: gradeOfAvg(avgRoll(roll)), loyalty: 70, rb, caughtLv: 1 });
    const st = petStats(out); out.hp = st.maxHp; out.mp = st.maxMp;
    return out;
  }
  function releaseValue(pet) {
    const sp = D.SPECIES[pet.sp];
    return 20 + pet.lv * 4 + ({ 'S+': 220, S: 140, A: 80, B: 40, C: 15 }[pet.grade] || 15) + (sp.rare ? 80 : 0) + (pet.rb || 0) * 120;
  }
  function loyState(loyalty) { return loyalty <= 15 ? 'danger' : loyalty <= 65 ? 'warn' : 'ok'; }

  /* ---------------- 스탯 ---------------- */
  function itemStats(it) {
    if (!it) return { atk: 0, def: 0, hp: 0, spd: 0, mp: 0, acc: 0, eva: 0 };
    const k = D.KINDS[it.kind] || D.KINDS.axe;
    const gm = D.GRADE_MUL[it.grade] || 1;
    const em = 1 + 0.08 * (it.enh || 0);
    const t = it.tier || 1;
    const out = { atk: 0, def: 0, hp: 0, spd: 0, mp: 0, acc: 0, eva: 0 };
    if (k.slot === 'weapon') {
      out.atk = Math.round((6 + t * 3.0) * k.atk * gm * em);
      if (k.spd) out.spd = Math.round((6 + t * 3.0) * k.spd * gm * em);
      if (k.def) out.def = Math.round((6 + t * 3.0) * k.def * gm * em);
    } else if (k.slot === 'armor') {
      out.def = Math.round((5 + t * 2.4) * gm * em);
      out.hp = Math.round((10 + t * 4) * gm * em);
    } else if (k.slot === 'helmet') {
      out.def = Math.round((3 + t * 1.6) * gm * em);
      out.hp = Math.round((4 + t * 1.5) * gm * em);
    } else if (k.slot === 'charm') {
      out.mp = Math.round((8 + t * 2.5) * gm * em);
    } else {
      /* v4.1: 장신구 4종(귀걸이·목걸이·반지·허리띠) 스탯 + 명중/회피 보정 */
      if (k.atk) out.atk = Math.round((4 + t * 2.2) * k.atk * gm * em);
      if (k.def) out.def = Math.round((4 + t * 2.2) * k.def * gm * em);
      if (k.hp) out.hp = Math.round((6 + t * 3.0) * k.hp * gm * em);
      if (k.spd) out.spd = Math.round((4 + t * 2.2) * k.spd * gm * em);
      if (k.acc) out.acc = Math.round((2 + t * 1.2) * k.acc * gm * em);
      if (k.eva) out.eva = Math.round((2 + t * 1.2) * k.eva * gm * em);
    }
    return out;
  }
  /** v4.1: 장착 장비의 명중/회피 보정 합계 (장신구) */
  function equipAccEva(save) {
    save = save || P.G; let acc = 0, eva = 0;
    const eq = (save && save.equip) || {};
    for (const slot of D.SLOT_KEYS) {
      const it = eq[slot]; if (!it) continue;
      const s = itemStats(it); acc += s.acc || 0; eva += s.eva || 0;
    }
    return { acc, eva };
  }
  function itemName(it) {
    const k = D.KINDS[it.kind] || D.KINDS.axe;
    let nm = it.name || k.name;
    if (it.enh) nm += ' +' + it.enh;
    return nm;
  }
  function itemElText(it) {
    if (!it || !it.el) return '';
    return D.ELS[it.el].full + ' 속성';
  }
  function craftGradeFromAvg(avg) {
    const q = (avg / 10) + rand(0, 0.35);
    if (q >= 0.93) return 'S+';
    if (q >= 0.76) return 'S';
    if (q >= 0.58) return 'A';
    if (q >= 0.4) return 'B';
    return 'C';
  }
  /* ---------------- v4.0 경험치 커브 (정통 클래식 감성 · 1~180 레벨) ----------------
     필요 EXP = 레벨 구간별 앙카 테이블 선형 보간.
     목표 전투 수: 1~15렙 1~2회 / 16~40렙 4~7회 / 41~80렙 8~15회 / 81~150렙 14~28회 / 151~180렙 30~45회
     (0환 +100% 초보자 버프 적용 시 위 전투 수의 절반 수준) */
  const HERO_EXP_ANCHORS = [
    [1, 30], [5, 95], [10, 146], [15, 230], [20, 920], [25, 1130], [30, 1380], [35, 1760], [40, 1925],
    [45, 4120], [50, 5070], [55, 6150], [60, 6900], [65, 7690], [70, 8500], [75, 9400], [80, 10270],
    [85, 19400], [90, 21100], [95, 22900], [100, 24700], [105, 27600], [110, 29600], [115, 31700], [120, 33900], [125, 36100], [130, 36100], [135, 40800], [140, 44800], [145, 47400], [150, 46900],
    [155, 56500], [160, 67500], [165, 79300], [170, 89900], [175, 101200], [180, 102400]
  ];
  function anchorLerp(anchors, lv) {
    if (lv <= anchors[0][0]) return anchors[0][1];
    for (let i = 1; i < anchors.length; i++) {
      if (lv <= anchors[i][0]) {
        const [l0, v0] = anchors[i - 1], [l1, v1] = anchors[i];
        return Math.round(v0 + (v1 - v0) * (lv - l0) / (l1 - l0));
      }
    }
    return anchors[anchors.length - 1][1];
  }
  function heroExpNeed(lv) { return anchorLerp(HERO_EXP_ANCHORS, lv); }
  function petExpNeed(lv) { return Math.round(heroExpNeed(lv) * 1.15); }
  /** 레벨차 보정: 나보다 3렙 이상 낮은 몹은 점점 감쇠, 적정/높은 몹은 제값 (최대 +15%) */
  function expLevelMul(enemyLv, heroLv) {
    const d = (enemyLv || 1) - (heroLv || 1);
    if (d >= 10) return 1.15;
    if (d >= -3) return 1.0;
    return Math.max(0.25, 1 - (-d - 3) * 0.06);
  }
  /** 환생별 초보자 경험치 버프 (클래식 고증): 0환 ×2.0(+100%) · 1환 ×1.6(+60%) · 2환 ×1.3(+30%) · 3환+ ×1.0 */
  function rebirthExpMult(rb) { const r = rb || 0; return r === 0 ? 2.0 : r === 1 ? 1.6 : r === 2 ? 1.3 : 1.0; }
  function rebirthExpBuffPct(rb) { return Math.round((rebirthExpMult(rb) - 1) * 100); }
  function expGainMul(enemyLv, heroLv, rb) { return expLevelMul(enemyLv, heroLv) * rebirthExpMult(rb); }
  /** v4.0: 탑승 정보 — 탑승 펫이 파티+출전 편성에 있고 탑승 학습(ride>0)을 마쳤을 때만 유효 */
  function mountBonus(save) {
    save = save || P.G;
    if (!save || !save.riding) return { tier: 0, pct: 0, pet: null };
    const pet = (save.party || []).find(p => p.id === save.riding);
    if (!pet || !(pet.ride > 0)) return { tier: 0, pct: 0, pet: null };
    const inLine = (save.lineup || []).some(l => l.t === 'pet' && l.id === pet.id);
    if (!inLine) return { tier: 0, pct: 0, pet: null };
    return { tier: pet.ride, pct: 0.04 * pet.ride, pet };
  }
  /** v4.0: 탑승 보너스 수치 — 기본 스탯의 4%×tier + 탑승 펫 스탯의 10%×tier (HP/ATK/DEF/SPD) */
  function mountBonusStats(base, pet, tier) {
    const ps = petStats(pet);
    const t = Math.max(0, tier || 0);
    if (!t) return { hp: 0, atk: 0, def: 0, spd: 0, pct: 0, pet, petStats: ps };
    return {
      pct: 0.04 * t,
      hp: Math.round(base.maxHp * 0.04 * t + ps.maxHp * 0.10 * t),
      atk: Math.round(base.atk * 0.04 * t + ps.atk * 0.10 * t),
      def: Math.round(base.def * 0.04 * t + ps.def * 0.10 * t),
      spd: Math.round(base.spd * 0.04 * t + ps.spd * 0.10 * t),
      pet, petStats: ps
    };
  }
  function heroBaseStats(save) {
    save = save || P.G;
    const lv = save.lv, a = save.alloc || { hp: 0, atk: 0, def: 0, spd: 0 }, rb = save.rbStats || { hp: 0, atk: 0, def: 0, spd: 0 };
    let maxHp = 90 + (lv - 1) * 12 + (a.hp + rb.hp) * 4;
    let atk = 12 + (lv - 1) * 1.5 + a.atk + rb.atk;
    let def = 8 + (lv - 1) * 1.1 + a.def + rb.def;
    let spd = 8 + (lv - 1) * 0.6 + a.spd + rb.spd;
    let maxMp = 30 + (lv - 1) * 2 + (save.rb || 0) * 10;
    const eq = save.equip || {};
    for (const slot of D.SLOT_KEYS) {
      const it = eq[slot]; if (!it) continue;
      const s = itemStats(it);
      maxHp += s.hp; atk += s.atk; def += s.def; spd += s.spd; maxMp += s.mp;
    }
    const aura = 1 + 0.03 * (save.rb || 0);
    const bless = save.flags && save.flags.aurora_bless ? 1.03 : 1;
    maxHp = Math.round(maxHp * aura);
    atk = Math.round(atk * aura * bless);
    def = Math.round(def * aura);
    spd = Math.round(spd * aura);
    maxMp = Math.round(maxMp);
    return { maxHp, atk, def, spd, maxMp };
  }
  /** v4.0: 최종 영웅 스탯 = 기본 + 장비 + 환생 오라 + 탑승 보너스(HP/ATK/DEF/SPD) */
  function heroStats(save) {
    save = save || P.G;
    const st = heroBaseStats(save);
    const mb = mountBonus(save);
    if (mb.pet) {
      const b = mountBonusStats(st, mb.pet, mb.tier);
      st.maxHp += b.hp; st.atk += b.atk; st.def += b.def; st.spd += b.spd;
      st.mount = { tier: mb.tier, pct: mb.pct, petId: mb.pet.id, petName: D.SPECIES[mb.pet.sp].name, hp: b.hp, atk: b.atk, def: b.def, spd: b.spd };
    } else st.mount = null;
    return st;
  }
  function botStats(botId, lv) {
    const b = D.BOT_MAP[botId]; if (!b) return null;
    const g = Math.max(0, lv - 1);
    return {
      maxHp: Math.round(b.base.hp + g * b.grow.hp),
      atk: Math.round(b.base.atk + g * b.grow.atk),
      def: Math.round(b.base.def + g * b.grow.def),
      spd: Math.round(b.base.spd + g * b.grow.spd),
      maxMp: 20 + lv * 3
    };
  }

  /* ---------------- 전투 수식 ---------------- */
  function captureChance(enemy, mult) {
    const hurt = 1 - clamp(enemy.hp / enemy.maxHp, 0, 1);
    const sp = D.SPECIES[enemy.spId];
    const rareMul = enemy.boss ? 0.35 : (sp && sp.rare ? 0.55 : 1);
    let base = (0.05 + hurt * 0.85) * mult * rareMul;
    /* v4.0: Lv.1 베이비 개체는 포획이 쉽고, 퀘스트 포획 대상은 더 쉽게 */
    if (!enemy.boss && enemy.lv <= 1) base = Math.max(base, (0.35 + hurt * 0.60) * mult);
    if (enemy.questCapture) base = Math.max(base, 0.60 + hurt * 0.35);
    return clamp(base, 0.02, 0.95);
  }
  /** att/def: {atk, def, attr:[..], buff, guard} / opts:{elVec, invert, wards:[el...]} */
  function calcDamage(att, def, power, opts) {
    opts = opts || {};
    const vec = opts.elVec || att.attr;
    let mul = elemMul(vec, def.attr, !!opts.invert);
    if (opts.wards && opts.wards.length) {
      for (const wEl of opts.wards) {
        const wi = D.EL_INDEX[wEl];
        if (wi != null && vec[wi] > 0) mul *= 1 + 0.25 * (vec[wi] / 10);
      }
    }
    // 방어 속성 (갑옷에 깃든 속성) 피해 -20%
    if (def.armorEl && opts.hitEl) {
      const hi = D.EL_INDEX[opts.hitEl];
      if (hi != null && vec[hi] >= 5) mul *= 0.8;
    }
    const buffMul = 1 + 0.15 * (att.buff || 0);
    const critRate = 0.06 + (att.critBonus || 0) + (opts.critBonus || 0);
    const crit = Math.random() < critRate;
    let raw = att.atk * power * buffMul;
    /* v4.1: 방어 돌파(ignoreDef)·배수의 진(def.defMul 0.65) 지원 */
    const dDef = (opts.ignoreDef ? 0 : (def.def || 0)) * (def.defMul == null ? 1 : def.defMul);
    raw *= 450 / (450 + (crit ? 0 : dDef)); // 건강(DEF)은 크리티컬 시 무시
    let dmg = raw * mul * rand(0.92, 1.08);
    if (crit) dmg *= 1.15;
    if (def.guard && !opts.ignoreGuard) dmg *= 0.5;
    dmg = Math.max(1, Math.round(dmg));
    const relation = mul > 1.03 ? 1 : mul < 0.97 ? -1 : 0;
    let hitEl = null;
    for (let i = 0; i < 4; i++) if (vec[i] >= 5) hitEl = D.EL_ORDER[i];
    return { dmg, mul: round2(mul), relation, crit, hitEl };
  }
  /* =====================================================================
     v4.1 명중(ACC) / 회피(EVA) 계산
     · 기본 명중 88% (동레벨 일반전 ~82~94%)
     · 순발력 차이: spdK = (공격 순발 − 방어 순발) / (공격 순발 + 방어 순발 + 1) × 0.28
     · 레벨차 보정 ±5% · 무기 보정(도끼 0 / 창 +1 / 곤봉 +6 / 활 +2%)
     · 펫·장비 보정: 순발에서 환산한 명중·회피 보정 차이
     · 스킬 보정(일격필살 −10%) · 극단값 클램프 [55%, 98%]
     ===================================================================== */
  function accStat(u) { return clamp(Math.round(80 + (u.spd || 1) * 0.2), 80, 130); }
  function evaStat(u) { return clamp(Math.round(5 + (u.spd || 1) * 0.15), 5, 40); }
  function hitChance(att, def, opts) {
    opts = opts || {};
    const H = D.HIT_BALANCE;
    const a = Math.max(1, att.spd || 1), d = Math.max(1, def.spd || 1);
    const spdK = (a - d) / (a + d + 1);
    let hit = H.base + spdK * H.spdK;
    hit += clamp(((att.lv || 1) - (def.lv || 1)) * H.lvK, -H.lvCap, H.lvCap);
    hit += (opts.weaponAcc || 0) / 100;
    hit += ((accStat(att) - 100) * 0.30 - (evaStat(def) - 20) * 0.30) / 100;
    hit += ((att.accBonus || 0) - (def.evaBonus || 0)) / 100;
    hit += (opts.accMod || 0) / 100;
    return clamp(hit, H.min, H.max);
  }
  /** 다굴(합동 공격) 보너스: N명이 같은 적을 같은 턴에 공격 */
  function dagulBonus(n) { return n >= 2 ? (D.DAGUL.bonus[Math.min(5, n)] || 1.45) : 1; }
  function withinDagulRange(a, b) {
    const mx = Math.max(a, b) || 1;
    return Math.abs(a - b) / mx <= D.DAGUL.range;
  }
  /** 충성도 불복종 확률 (65 이하에서 상승) */
  function disobeyChance(loyalty) {
    if (loyalty > 65) return 0;
    return clamp((65 - loyalty) / 65 * 0.7, 0, 0.7);
  }
  function hpClass(hp, max) { const r = hp / max; return r > 0.5 ? '' : r > 0.25 ? 'mid' : 'low'; }
  function matGradeForLevel(lv) { return clamp(Math.floor(lv / 14) + 1 + randInt(-1, 1), 1, D.MAX_GRADE); }
  function enemyExp(spId, lv, boss) {
    const sp = D.SPECIES[spId];
    const base = 10 + 1.7 * lv + 0.02 * lv * lv;
    const spMul = 1 + Math.max(0, (sp.exp || 22) - 22) / 90;
    return Math.round(base * spMul * (boss ? 1.6 : 1));
  }
  function enemyStones(spId, lv, boss) {
    const sp = D.SPECIES[spId];
    return Math.round((sp.stones + lv * 2) * (sp.rare ? 2.5 : 1) * (boss ? 2.5 : 1));
  }
  function enemyStats(spId, lv) {
    const sp = D.SPECIES[spId];
    const g = Math.max(0, lv - 1);
    return {
      maxHp: Math.round(sp.base.hp + g * sp.gr.hp * 6.5),
      atk: Math.round(sp.base.atk + g * sp.gr.atk * 1.6),
      def: Math.round(sp.base.def + g * sp.gr.def * 3.0),
      spd: Math.max(1, Math.round(sp.base.spd + g * sp.gr.spd * 1.3)),
      maxMp: 16 + lv * 3
    };
  }
  /* v4.1: 레이드 보스 스탯 — 단계 Lv.1~50 에서 완만하게 성장 (체력 ×2.6 · 방어 ×1.15) */
  const RAID_STAT_MUL = { hp: 2.6, atk: 1.05, def: 1.15, spd: 1.0 };
  function raidBossStats(spId, lv) {
    const s = enemyStats(spId, lv);
    return {
      maxHp: Math.round(s.maxHp * RAID_STAT_MUL.hp), atk: Math.round(s.atk * RAID_STAT_MUL.atk),
      def: Math.round(s.def * RAID_STAT_MUL.def), spd: Math.max(1, Math.round(s.spd * RAID_STAT_MUL.spd)), maxMp: s.maxMp
    };
  }
  /** v4.1: 금속 파편 보상 — 누적 데미지 비례 + 클리어 단계 보너스 */
  function raidShardReward(stage, damage, cleared) {
    const st = clamp(stage || 1, 1, D.RAID_MAX_STAGE);
    const dmgPart = Math.floor((damage || 0) / 150 * (1 + 0.08 * st));
    const clearPart = cleared ? Math.round(30 + st * 4) : 0;
    return Math.max(1, dmgPart + clearPart);
  }

  P.U = { $, $$, wait, clamp, rand, randInt, pick, round2, uid, esc, mulberry, hash2, weightedPick };
  P.M = {
    vecFromEl, spAttr, vecSum, attrSum, validAttr, vecString, domEl, elemRelMul, elemMul, attrMulTable,
    wildMul, evoGrowthAdd, letterOfFactor, gradeOfAvg, gradeRank, gradeClass, avgRoll, growthValues, totalGrowth, growthCalc, rollGrowth, makePet, normExtraSkills,
    evoStage, evoName, evoMul, petStats, combatPower, petCorrections, petExpNeed, petRebirth, releaseValue, loyState,
    itemStats, equipAccEva, itemName, itemElText, craftGradeFromAvg,
    heroExpNeed, heroBaseStats, heroStats, mountBonus, mountBonusStats, botStats, expLevelMul, rebirthExpMult, rebirthExpBuffPct, expGainMul,
    HERO_EXP_ANCHORS, anchorLerp, mountBonus,
    captureChance, calcDamage, accStat, evaStat, hitChance, dagulBonus, withinDagulRange, disobeyChance, hpClass,
    matGradeForLevel, enemyExp, enemyStones, enemyStats, raidBossStats, raidShardReward
  };
})(window.PRIM = window.PRIM || {});
