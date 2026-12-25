/* =====================================================================
   태초기 (PRIMORDIA) — src/save.js
   localStorage 다중 슬롯(3) · 자동 저장 · JSON 내보내기/불러오기 · 성장/의뢰
   ===================================================================== */
(function (P) {
  'use strict';
  const D = P.D, M = P.M, U = P.U;
  const SLOT_N = 3;
  const keyOf = i => 'primordia_v1_slot' + i;
  const ACTIVE_KEY = 'primordia_v1_active';
  let activeSlot = 0;
  let saveTimer = null;
  let storage = null;
  try { storage = window.localStorage; } catch (e) { storage = null; }

  function lsGet(k, def) {
    if (!storage) return def;
    try { const v = storage.getItem(k); return v == null ? def : JSON.parse(v); } catch (e) { return def; }
  }
  function lsSet(k, v) { if (!storage) return; try { storage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function lsDel(k) { if (!storage) return; try { storage.removeItem(k); } catch (e) {} }

  /* ---------------- 기본 세이브 ---------------- */
  function emptyDex() {
    const d = {};
    D.SPECIES_LIST.forEach(id => { d[id] = { seen: 0, caught: 0, best: null }; });
    return d;
  }
  function defaultSave(name, gender, attr) {
    return {
      v: 1, name: name || '모험가', gender: gender === 'f' ? 'f' : 'm', attr: (attr || [0, 0, 10, 0]).slice(),
      lv: 1, exp: 0, statPts: 0,
      alloc: { hp: 0, atk: 0, def: 0, spd: 0 }, rbStats: { hp: 0, atk: 0, def: 0, spd: 0 }, rb: 0,
      hp: 0, mp: 0,
      stones: 150, fame: 0, contribution: 0, claimed: {},
      inv: { lasso: 4, lasso2: 0, lasso3: 0, meat: 2, mpfruit: 1, loyaltyFeed: 1, lure: 1, warpFeather: 0, apple: 0 },
      mats: {}, items: [], equip: { weapon: null, armor: null, helmet: null, charm: null },
      party: [], lineup: [], box: [], dex: emptyDex(),
      quest: null, questCount: 0,
      lureLeft: 0, riding: null,
      map: 'village', x: D.MAPS.village.spawn[0] * 48, y: D.MAPS.village.spawn[1] * 48,
      visited: { village: true },
      playtime: 0, createdAt: Date.now(), savedAt: Date.now(),
      cfg: { sound: true }, flags: {}
    };
  }
  function normalize(s) {
    if (!s || typeof s !== 'object' || !s.name) return null;
    const def = defaultSave(s.name, s.gender, s.attr);
    const out = Object.assign({}, def, s);
    out.alloc = Object.assign({ hp: 0, atk: 0, def: 0, spd: 0 }, s.alloc || {});
    out.rbStats = Object.assign({ hp: 0, atk: 0, def: 0, spd: 0 }, s.rbStats || {});
    out.inv = Object.assign({}, def.inv, s.inv || {});
    out.equip = Object.assign({ weapon: null, armor: null, helmet: null, charm: null }, s.equip || {});
    out.dex = Object.assign(emptyDex(), s.dex || {});
    D.SPECIES_LIST.forEach(id => { if (!out.dex[id]) out.dex[id] = { seen: 0, caught: 0, best: null }; });
    out.mats = s.mats && typeof s.mats === 'object' ? s.mats : {};
    out.items = Array.isArray(s.items) ? s.items : [];
    out.party = Array.isArray(s.party) ? s.party.filter(p => p && D.SPECIES[p.sp]) : [];
    out.box = Array.isArray(s.box) ? s.box.filter(p => p && D.SPECIES[p.sp]) : [];
    out.lineup = Array.isArray(s.lineup) ? s.lineup.filter(l => l && (l.t === 'bot' ? D.BOT_MAP[l.id] : out.party.some(p => p.id === l.id))) : [];
    out.lv = U.clamp(Math.floor(out.lv || 1), 1, D.MAX_LV);
    out.exp = Math.max(0, out.exp || 0);
    out.statPts = Math.max(0, out.statPts || 0);
    out.rb = U.clamp(out.rb || 0, 0, D.MAX_REBIRTH);
    out.stones = Math.max(0, Math.floor(out.stones || 0));
    out.contribution = Math.max(0, out.contribution || 0);
    out.fame = Math.max(0, out.fame || 0);
    if (!Array.isArray(out.attr) || !M.validAttr(out.attr)) out.attr = [0, 0, 10, 0];
    out.visited = Object.assign({ village: true }, s.visited || {});
    out.cfg = Object.assign({ sound: true }, s.cfg || {});
    if (!D.MAPS[out.map]) out.map = 'village';
    out.party.forEach(p => { // 펫 체력/내구 보정
      const st = M.petStats(p);
      p.loyalty = p.loyalty == null ? 65 : U.clamp(p.loyalty, 0, 100);
      p.hp = U.clamp(Number.isFinite(p.hp) ? p.hp : st.maxHp, 0, st.maxHp);
      p.mp = U.clamp(Number.isFinite(p.mp) ? p.mp : st.maxMp, 0, st.maxMp);
      p.ride = U.clamp(p.ride || 0, 0, 4);
      p.rb = U.clamp(p.rb || 0, 0, D.MAX_PET_RB);
      p.bonus = U.clamp(p.bonus || 0, 0, D.MAX_BONUS_FRUIT);
    });
    out.box.forEach(p => {
      const st = M.petStats(p);
      p.loyalty = p.loyalty == null ? 65 : U.clamp(p.loyalty, 0, 100);
      p.hp = U.clamp(Number.isFinite(p.hp) ? p.hp : st.maxHp, 0, st.maxHp);
      p.mp = U.clamp(Number.isFinite(p.mp) ? p.mp : st.maxMp, 0, st.maxMp);
      p.ride = U.clamp(p.ride || 0, 0, 4);
      p.rb = U.clamp(p.rb || 0, 0, D.MAX_PET_RB);
      p.bonus = U.clamp(p.bonus || 0, 0, D.MAX_BONUS_FRUIT);
    });
    const hs = M.heroStats(out);
    out.hp = U.clamp(Number.isFinite(out.hp) ? out.hp : hs.maxHp, 0, hs.maxHp);
    out.mp = U.clamp(Number.isFinite(out.mp) ? out.mp : hs.maxMp, 0, hs.maxMp);
    if (!Number.isFinite(out.x) || !Number.isFinite(out.y)) { out.x = D.MAPS[out.map].spawn[0] * 48; out.y = D.MAPS[out.map].spawn[1] * 48; }
    return out;
  }

  /* ---------------- 슬롯 ---------------- */
  function slotMeta(i) {
    const s = lsGet(keyOf(i), null);
    if (!s || !s.name) return { slot: i, exists: false };
    return { slot: i, exists: true, name: s.name, lv: s.lv || 1, rb: s.rb || 0, stones: s.stones || 0, map: s.map || 'village', savedAt: s.savedAt || 0, gender: s.gender || 'm' };
  }
  function listSlots() { const a = []; for (let i = 0; i < SLOT_N; i++) a.push(slotMeta(i)); return a; }
  function hasAnySave() { return listSlots().some(m => m.exists); }
  function getActiveSlot() { return activeSlot; }
  function setActiveSlot(i) { activeSlot = U.clamp(i | 0, 0, SLOT_N - 1); lsSet(ACTIVE_KEY, activeSlot); }
  function loadSlot(i) {
    const s = lsGet(keyOf(i), null); if (!s) return false;
    const n = normalize(s); if (!n) return false;
    P.G = n; activeSlot = i; lsSet(ACTIVE_KEY, activeSlot);
    if (P.audio) P.audio.set(n.cfg.sound !== false);
    return true;
  }
  function firstEmptySlot() { for (let i = 0; i < SLOT_N; i++) if (!slotMeta(i).exists) return i; return 0; }
  function saveNow() {
    if (!P.G) return;
    P.G.savedAt = Date.now();
    lsSet(keyOf(activeSlot), P.G); lsSet(ACTIVE_KEY, activeSlot);
  }
  function autosave() {
    if (!P.G) return;
    clearTimeout(saveTimer);
    saveTimer = setTimeout(saveNow, 350);
  }
  function deleteSlot(i) { lsDel(keyOf(i)); if (activeSlot === i && P.G) { P.G = null; } }

  /* ---------------- JSON 백업 ---------------- */
  function exportCode() { return JSON.stringify(P.G); }
  function importCode(str) {
    try {
      let s = String(str || '').trim();
      if (s.startsWith('PRIM1:')) s = atob(s.slice(6));
      const obj = JSON.parse(s);
      const n = normalize(obj);
      if (!n) return { ok: false, error: '세이브 데이터가 올바르지 않아요.' };
      P.G = n; saveNow();
      if (P.audio) P.audio.set(n.cfg.sound !== false);
      return { ok: true, save: n };
    } catch (e) { return { ok: false, error: 'JSON을 읽을 수 없어요: ' + e.message }; }
  }

  /* ---------------- 새 게임 시작 ---------------- */
  function startNewGame(name, gender, attr, starterId, slot) {
    const sv = defaultSave(name, gender, attr);
    const pet = M.makePet(starterId, 1, { minGrade: 'B' });
    sv.party = [pet];
    sv.lineup = [{ t: 'pet', id: pet.id }];
    sv.dex[starterId] = { seen: 1, caught: 1, best: pet.grade };
    sv.equip.weapon = { iid: U.uid(), slot: 'weapon', kind: 'axe', name: '돌도끼', tier: 1, grade: 'C', enh: 0, el: null, spell: null };
    const hs = M.heroStats(sv); sv.hp = hs.maxHp; sv.mp = hs.maxMp;
    sv.map = 'village'; sv.x = D.MAPS.village.spawn[0] * 48; sv.y = D.MAPS.village.spawn[1] * 48;
    P.G = sv;
    activeSlot = slot == null ? firstEmptySlot() : slot;
    lsSet(ACTIVE_KEY, activeSlot);
    saveNow();
    if (P.audio) P.audio.set(true);
    return sv;
  }

  /* ---------------- 성장 ---------------- */
  function gainHeroExp(amount) {
    const g = P.G; const events = [];
    if (g.lv >= D.MAX_LV) return events;
    g.exp += Math.max(0, Math.round(amount));
    while (g.lv < D.MAX_LV && g.exp >= M.heroExpNeed(g.lv)) {
      g.exp -= M.heroExpNeed(g.lv);
      g.lv++;
      g.statPts += 3;
      events.push({ lv: g.lv, pts: 3 });
    }
    if (g.lv >= D.MAX_LV) g.exp = 0;
    return events;
  }
  function gainPetExp(pet, amount) {
    const events = [];
    if (!pet || pet.lv >= D.MAX_PET_LV) return events;
    pet.exp = (pet.exp || 0) + Math.max(0, Math.round(amount));
    while (pet.lv < D.MAX_PET_LV && pet.exp >= M.petExpNeed(pet.lv)) {
      pet.exp -= M.petExpNeed(pet.lv);
      const prev = pet.lv; pet.lv++;
      const from = M.evoStage(prev), to = M.evoStage(pet.lv);
      events.push({ lv: pet.lv, evo: to !== from ? to : null });
    }
    if (pet.lv >= D.MAX_PET_LV) pet.exp = 0;
    return events;
  }
  function addStones(n) { P.G.stones = Math.max(0, Math.floor((P.G.stones || 0) + n)); }

  /* ---------------- 소재 ---------------- */
  function addMat(mat, grade, n = 1) {
    if (!D.MATS[mat]) return;
    grade = U.clamp(grade | 0, 1, D.MAX_GRADE);
    const g = P.G;
    if (!g.mats[mat]) g.mats[mat] = {};
    g.mats[mat][grade] = (g.mats[mat][grade] || 0) + n;
  }
  function countMat(mat, minGrade = 1) {
    const g = P.G; if (!g.mats[mat]) return 0;
    let c = 0;
    for (const k in g.mats[mat]) { if (+k >= minGrade) c += g.mats[mat][k]; }
    return c;
  }
  function highestMatGrade(mat) {
    const g = P.G; if (!g.mats[mat]) return 0;
    let hi = 0;
    for (const k in g.mats[mat]) { if (g.mats[mat][k] > 0 && +k > hi) hi = +k; }
    return hi;
  }
  /** 가장 높은 등급부터 n개 소비, 사용된 등급 배열 반환 */
  function takeMats(mat, n, minGrade = 1) {
    const g = P.G; const used = [];
    if (!g.mats[mat]) return used;
    const grades = Object.keys(g.mats[mat]).map(Number).filter(k => k >= minGrade && g.mats[mat][k] > 0).sort((a, b) => b - a);
    for (const gr of grades) {
      while (g.mats[mat][gr] > 0 && used.length < n) {
        g.mats[mat][gr]--; used.push(gr);
        if (g.mats[mat][gr] <= 0) delete g.mats[mat][gr];
      }
      if (used.length >= n) break;
    }
    return used;
  }
  function matList() {
    const out = [];
    for (const m of D.MAT_ORDER) {
      const byGrade = P.G.mats[m]; if (!byGrade) continue;
      Object.keys(byGrade).map(Number).filter(k => byGrade[k] > 0).sort((a, b) => b - a).forEach(gr => out.push({ mat: m, grade: gr, count: byGrade[gr] }));
    }
    return out;
  }

  /* ---------------- 장비 ---------------- */
  function addItem(item) { P.G.items.push(item); return item; }
  function equipItem(iid) {
    const g = P.G; const it = g.items.find(x => x.iid === iid); if (!it) return false;
    const cur = g.equip[it.slot];
    g.equip[it.slot] = it;
    g.items = g.items.filter(x => x.iid !== iid);
    if (cur) g.items.push(cur);
    const hs = M.heroStats(g);
    g.hp = Math.min(g.hp, hs.maxHp); g.mp = Math.min(g.mp, hs.maxMp);
    autosave();
    return true;
  }
  function unequip(slot) {
    const g = P.G; const cur = g.equip[slot]; if (!cur) return false;
    g.equip[slot] = null; g.items.push(cur);
    const hs = M.heroStats(g);
    g.hp = Math.min(g.hp, hs.maxHp); g.mp = Math.min(g.mp, hs.maxMp);
    autosave();
    return true;
  }

  /* ---------------- 공헌도 의뢰 ---------------- */
  function questTargets() {
    const g = P.G; const lv = g.lv;
    const sps = ['earth', 'water', 'fire', 'wind'];
    if (lv >= 15) sps.push('brachio');
    if (lv >= 30) sps.push('rex');
    const mats = ['bone', 'hide', 'stone', 'flame', 'aqua', 'gale'];
    if (lv >= 40) mats.push('steel');
    return { sps, mats };
  }
  function questGenerate() {
    const g = P.G; const { sps, mats } = questTargets();
    const type = U.pick(['hunt', 'hunt', 'hunt', 'capture', 'deliver']);
    g.questCount = (g.questCount || 0) + 1;
    if (type === 'hunt') {
      const sp = U.pick(sps); const rare = D.SPECIES[sp].rare;
      const need = rare ? U.randInt(2, 3) : U.randInt(3, 6);
      g.quest = {
        type, sp, need, prog: 0,
        title: `${D.SPECIES[sp].name} 사냥`,
        desc: `야생 ${D.SPECIES[sp].name} ${need}마리를 쓰러뜨려 오세요.`,
        contrib: Math.round((10 + need * 3) * (rare ? 1.7 : 1)),
        stones: Math.round((70 + need * 30) * (1 + g.lv * 0.08)),
        fame: 2 + Math.floor(need / 2)
      };
    } else if (type === 'capture') {
      const sp = U.pick(['earth', 'water', 'fire', 'wind']);
      const need = U.randInt(1, 2);
      g.quest = {
        type, sp, need, prog: 0,
        title: `${D.SPECIES[sp].name} 포획`,
        desc: `올가미로 ${D.SPECIES[sp].name} ${need}마리를 포획해 오세요.`,
        contrib: 18 * need, stones: Math.round(140 * need * (1 + g.lv * 0.06)), fame: 2 * need
      };
    } else {
      const mat = U.pick(mats);
      const minGrade = U.clamp(1 + Math.floor(g.lv / 20), 1, 6);
      const need = U.randInt(2, 4);
      g.quest = {
        type, mat, minGrade, need, prog: 0,
        title: `${D.MATS[mat].name} ${need}개 납품 (${minGrade}등급 이상)`,
        desc: `${minGrade}등급 이상 ${D.MATS[mat].name} ${need}개를 모아 오세요.`,
        contrib: 12 + need * 4 + minGrade * 2,
        stones: Math.round((90 + need * 35) * (1 + g.lv * 0.07)),
        fame: 2 + minGrade
      };
    }
    autosave();
    return g.quest;
  }
  function questProgressValue(q) {
    if (!q) return 0;
    if (q.type === 'deliver') return Math.min(q.need, countMat(q.mat, q.minGrade));
    return Math.min(q.need, q.prog || 0);
  }
  function questComplete(q) { return !!q && questProgressValue(q) >= q.need; }
  function questKill(spId) {
    const q = P.G && P.G.quest;
    if (q && q.type === 'hunt' && q.sp === spId && (q.prog || 0) < q.need) {
      q.prog = (q.prog || 0) + 1;
      if (q.prog >= q.need && P.UI) P.UI.toast('📜 의뢰 목표 달성! 족장에게 돌아가세요');
    }
  }
  function questCapture(spId) {
    const q = P.G && P.G.quest;
    if (q && q.type === 'capture' && q.sp === spId && (q.prog || 0) < q.need) {
      q.prog = (q.prog || 0) + 1;
      if (q.prog >= q.need && P.UI) P.UI.toast('📜 의뢰 목표 달성! 족장에게 돌아가세요');
    }
  }
  function claimQuest() {
    const g = P.G; const q = g.quest;
    if (!q || !questComplete(q)) return null;
    if (q.type === 'deliver') takeMats(q.mat, q.need, q.minGrade);
    g.contribution += q.contrib; addStones(q.stones); g.fame += q.fame;
    const res = { contrib: q.contrib, stones: q.stones, fame: q.fame, title: q.title };
    g.quest = null;
    saveNow();
    return res;
  }
  function pendingMilestones() {
    const g = P.G; return D.CONTRIB_MILESTONES.filter(m => g.contribution >= m.at && !g.claimed[m.id]);
  }
  /** 마일스톤 보상 수령 (펫 지급 시 {pet} 반환) */
  function claimMilestone(id) {
    const g = P.G; const m = D.CONTRIB_MILESTONES.find(x => x.id === id);
    if (!m || g.contribution < m.at || g.claimed[id]) return { ok: false };
    g.claimed[id] = true;
    let pet = null;
    if (m.id === 'doc_ride') g.flags.doc_ride = true;
    if (m.id === 'aurora_bless') g.flags.aurora_bless = true;
    if (m.id === 'pet_brachio') { pet = givePet('brachio', g.lv, 'A'); }
    if (m.id === 'pet_rex') { pet = givePet('rex', g.lv, 'A'); }
    if (m.id === 'pet_rex_s') { pet = givePet('rex', g.lv, 'S'); }
    saveNow();
    return { ok: true, milestone: m, pet };
  }
  /** 펫 지급 (파티 → 우리 순) */
  function givePet(spId, lv, minGrade, opts) {
    const g = P.G;
    const p = M.makePet(spId, U.clamp(lv || 1, 1, D.MAX_PET_LV), Object.assign({ minGrade: minGrade || null }, opts || {}));
    g.dex[spId].seen = Math.max(1, g.dex[spId].seen || 0);
    g.dex[spId].caught = (g.dex[spId].caught || 0) + 1;
    if (!g.dex[spId].best || M.gradeRank(p.grade) < M.gradeRank(g.dex[spId].best)) g.dex[spId].best = p.grade;
    let where = 'box';
    if (g.party.length < D.PARTY_MAX) { g.party.push(p); where = 'party'; }
    else if (g.box.length < D.BOX_MAX) { g.box.push(p); }
    if (where === 'party' && g.lineup.length < D.LINEUP_MAX && !g.lineup.some(l => l.t === 'pet' && l.id === p.id)) g.lineup.push({ t: 'pet', id: p.id });
    autosave();
    return { pet: p, where };
  }

  P.Save = {
    SLOT_N, defaultSave, normalize, slotMeta, listSlots, hasAnySave, getActiveSlot, setActiveSlot,
    loadSlot, firstEmptySlot, saveNow, autosave, deleteSlot, exportCode, importCode, startNewGame,
    gainHeroExp, gainPetExp, addStones, addMat, countMat, highestMatGrade, takeMats, matList, addItem, equipItem, unequip,
    questGenerate, questProgressValue, questComplete, questKill, questCapture, claimQuest, pendingMilestones, claimMilestone, givePet
  };
})(window.PRIM = window.PRIM || {});
