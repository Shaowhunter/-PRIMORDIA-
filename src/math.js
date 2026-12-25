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
  /** 종족별 개별 성장률 수치 (예: 체력 1.62) */
  function growthValues(spId, roll) {
    const sp = D.SPECIES[spId];
    return {
      hp: round2(sp.gr.hp * roll.hp), atk: round2(sp.gr.atk * roll.atk),
      def: round2(sp.gr.def * roll.def), spd: round2(sp.gr.spd * roll.spd)
    };
  }
  function totalGrowth(spId, roll) {
    const g = growthValues(spId, roll);
    return round2(g.hp + g.atk + g.def + g.spd);
  }
  /** 초기치 + 성장률 계산기: {init:{hp,atk,def,spd}, growth:{...}, total, grade, letters} */
  function growthCalc(spId, roll) {
    const sp = D.SPECIES[spId];
    const growth = growthValues(spId, roll);
    return {
      init: { hp: sp.base.hp, atk: sp.base.atk, def: sp.base.def, spd: sp.base.spd },
      growth,
      letters: { hp: letterOfFactor(roll.hp), atk: letterOfFactor(roll.atk), def: letterOfFactor(roll.def), spd: letterOfFactor(roll.spd) },
      total: totalGrowth(spId, roll),
      grade: gradeOfAvg(avgRoll(roll))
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
    const pet = {
      id: uid(), sp: spId, lv: clamp(lv || 1, 1, D.MAX_PET_LV), exp: 0,
      roll: g.roll, grade: gradeOfAvg(avgRoll(g.roll)), bonus: opts.bonus || 0,
      loyalty: opts.loyalty != null ? opts.loyalty : 65, hp: 0, mp: 0,
      ride: opts.ride || 0, rb: opts.rb || 0
    };
    const st = petStats(pet); pet.hp = st.maxHp; pet.mp = st.maxMp;
    return pet;
  }
  function evoStage(lv) { return lv >= 60 ? 'ancient' : lv >= 30 ? 'adult' : 'baby'; }
  function evoName(stage) { return stage === 'ancient' ? '고대종' : stage === 'adult' ? '성체' : '아기'; }
  function evoMul(lv) { return lv >= 60 ? 1.22 : lv >= 30 ? 1.10 : 1; }
  function petStats(d) {
    const sp = D.SPECIES[d.sp]; const g = Math.max(0, d.lv - 1);
    const k = evoMul(d.lv) * (1 + 0.04 * (d.bonus || 0));
    const r = d.roll; const gr = sp.gr;
    return {
      maxHp: Math.round((sp.base.hp + g * gr.hp * r.hp * 6.5) * k),
      atk: Math.round((sp.base.atk + g * gr.atk * r.atk * 1.6) * k),
      def: Math.round((sp.base.def + g * gr.def * r.def * 3.0) * k),
      spd: Math.max(1, Math.round((sp.base.spd + g * gr.spd * r.spd * 1.3) * k)),
      maxMp: 16 + d.lv * 3
    };
  }
  function petExpNeed(lv) { return Math.round(20 + lv * 10 + lv * lv * 0.6); }
  function petRebirth(pet) {
    // 부모 성장률 계승 + S+ 재도전: 각 계수를 0~+0.15 상승 재추첨 (절대 하락 없음)
    const roll = {};
    ['hp', 'atk', 'def', 'spd'].forEach(k => { roll[k] = round2(clamp(pet.roll[k] + rand(0, 0.15), 0.5, 1.6)); });
    const out = Object.assign({}, pet, { lv: 1, exp: 0, roll, grade: gradeOfAvg(avgRoll(roll)), loyalty: 70, rb: (pet.rb || 0) + 1 });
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
    if (!it) return { atk: 0, def: 0, hp: 0, spd: 0, mp: 0 };
    const k = D.KINDS[it.kind] || D.KINDS.axe;
    const gm = D.GRADE_MUL[it.grade] || 1;
    const em = 1 + 0.08 * (it.enh || 0);
    const t = it.tier || 1;
    const out = { atk: 0, def: 0, hp: 0, spd: 0, mp: 0 };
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
    }
    return out;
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
  function heroExpNeed(lv) { return Math.round(24 + lv * 14 + lv * lv * 0.8); }
  function mountBonus(save) {
    save = save || P.G;
    if (!save || !save.riding) return { tier: 0, pct: 0, pet: null };
    const pet = (save.party || []).find(p => p.id === save.riding);
    if (!pet || !(pet.ride > 0)) return { tier: 0, pct: 0, pet: null };
    const inLine = (save.lineup || []).some(l => l.t === 'pet' && l.id === pet.id);
    if (!inLine) return { tier: 0, pct: 0, pet: null };
    return { tier: pet.ride, pct: 0.04 * pet.ride, pet };
  }
  function heroStats(save) {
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
    return clamp((0.05 + hurt * 0.85) * mult * rareMul, 0.02, 0.95);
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
    const critRate = 0.06 + (att.critBonus || 0);
    const crit = Math.random() < critRate;
    let raw = att.atk * power * buffMul;
    raw *= 450 / (450 + (crit ? 0 : def.def)); // 건강(DEF)은 크리티컬 시 무시
    let dmg = raw * mul * rand(0.92, 1.08);
    if (crit) dmg *= 1.15;
    if (def.guard) dmg *= 0.5;
    dmg = Math.max(1, Math.round(dmg));
    const relation = mul > 1.03 ? 1 : mul < 0.97 ? -1 : 0;
    let hitEl = null;
    for (let i = 0; i < 4; i++) if (vec[i] >= 5) hitEl = D.EL_ORDER[i];
    return { dmg, mul: round2(mul), relation, crit, hitEl };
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
    return Math.round((sp.exp + lv * 6) * (1 + lv * 0.10) * (boss ? 2.2 : 1));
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

  P.U = { $, $$, wait, clamp, rand, randInt, pick, round2, uid, esc, mulberry, hash2, weightedPick };
  P.M = {
    vecFromEl, vecSum, attrSum, validAttr, vecString, domEl, elemRelMul, elemMul, attrMulTable,
    letterOfFactor, gradeOfAvg, gradeRank, gradeClass, avgRoll, growthValues, totalGrowth, growthCalc, rollGrowth, makePet,
    evoStage, evoName, evoMul, petStats, petExpNeed, petRebirth, releaseValue, loyState,
    itemStats, itemName, itemElText, craftGradeFromAvg,
    heroExpNeed, heroStats, botStats, mountBonus,
    captureChance, calcDamage, dagulBonus, withinDagulRange, disobeyChance, hpClass,
    matGradeForLevel, enemyExp, enemyStones, enemyStats
  };
})(window.PRIM = window.PRIM || {});
