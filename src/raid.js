/* =====================================================================
   태초기 (PRIMORDIA) — src/raid.js
   v4.1 레이드 시스템 — 속성별 거대 기계 보스 5종 · 단계 Lv.1~50 ·
   일일 무료 도전 1회(이후 구운 고기 3개) · 누적 데미지/단계별 금속 파편 ·
   금속 파편 전용 상점 · 각성석(펫 각성)
   ===================================================================== */
(function (P) {
  'use strict';
  const D = P.D, M = P.M, U = P.U;

  function todayStr() {
    const d = new Date();
    const p = n => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
  }
  function defaultRaid() {
    return { day: '', freeUsed: 0, bosses: {}, discovered: [D.RAID_BOSSES[0].id] };
  }
  function normalizeRaid(raw) {
    /* v4.1: 제자리(in-place) 정규화 — 배열/객체 참조를 유지해 discovered 변경이 유실되지 않게 */
    const r = (raw && typeof raw === 'object') ? raw : defaultRaid();
    if (!r.bosses || typeof r.bosses !== 'object') r.bosses = {};
    if (typeof r.day !== 'string') r.day = '';
    r.freeUsed = U.clamp(Math.floor(r.freeUsed || 0), 0, 9999);
    if (!Array.isArray(r.discovered)) r.discovered = [D.RAID_BOSSES[0].id];
    else {
      const f = r.discovered.filter(id => D.RAID_BOSSES.some(b => b.id === id));
      r.discovered.length = 0; f.forEach(id => r.discovered.push(id));
    }
    if (r.discovered.indexOf(D.RAID_BOSSES[0].id) < 0) r.discovered.unshift(D.RAID_BOSSES[0].id);
    return r;
  }
  function ensure(g) {
    g = g || P.G;
    if (!g) return defaultRaid();
    if (!g.raid || typeof g.raid !== 'object') g.raid = defaultRaid();
    normalizeRaid(g.raid);
    if (g.metalShards == null || !Number.isFinite(g.metalShards)) g.metalShards = 0;
    g.metalShards = Math.max(0, Math.floor(g.metalShards));
    return g.raid;
  }
  function resetDaily(g) {
    const r = ensure(g); const t = todayStr();
    if (r.day !== t) { r.day = t; r.freeUsed = 0; }
    return r;
  }
  function bossState(g, bossId) {
    const r = ensure(g);
    if (!r.bosses[bossId] || typeof r.bosses[bossId] !== 'object') r.bosses[bossId] = { stage: 1, cleared: 0, totalDamage: 0 };
    const b = r.bosses[bossId];
    b.stage = U.clamp(Math.floor(b.stage || 1), 1, D.RAID_MAX_STAGE);
    b.cleared = Math.max(0, Math.floor(b.cleared || 0));
    b.totalDamage = Math.max(0, Math.floor(b.totalDamage || 0));
    return b;
  }
  /** 이전 보스를 1회 이상 클리어하면 다음 보스 발견 */
  function unlocked(g, bossId) {
    const i = D.RAID_BOSSES.findIndex(b => b.id === bossId);
    if (i < 0) return false;
    if (i === 0) return true;
    return bossState(g, D.RAID_BOSSES[i - 1].id).cleared >= 1;
  }
  function unlockedIds(g) { return D.RAID_BOSSES.filter(b => unlocked(g, b.id)).map(b => b.id); }
  /** 현재 발견 보스 = 가장 앞선 미클리어(또는 최고 단계) 보스 */
  function currentBoss(g) {
    const ids = unlockedIds(g);
    for (const id of ids) if (bossState(g, id).cleared === 0) return id;
    return ids[ids.length - 1] || D.RAID_BOSSES[0].id;
  }
  function canChallenge(g, bossId) {
    resetDaily(g); const r = ensure(g);
    if (!unlocked(g, bossId)) return { ok: false, reason: '이전 보스를 먼저 클리어해야 발견돼요' };
    if (r.freeUsed < D.RAID_DAILY_FREE) return { ok: true, free: true, cost: 0 };
    const meat = (g.inv && g.inv.meat) || 0;
    if (meat < D.RAID_EXTRA_COST) return { ok: false, free: false, cost: D.RAID_EXTRA_COST, reason: `오늘 무료 도전을 사용했어요 — 구운 고기 ${D.RAID_EXTRA_COST}개가 필요해요` };
    return { ok: true, free: false, cost: D.RAID_EXTRA_COST };
  }
  /** 도전 비용 처리 (일일 무료 1회 → 이후 구운 고기 3개) */
  function beginChallenge(g, bossId) {
    const c = canChallenge(g, bossId); if (!c.ok) return c;
    const r = ensure(g);
    if (r.freeUsed < D.RAID_DAILY_FREE) r.freeUsed = D.RAID_DAILY_FREE;
    else g.inv.meat = Math.max(0, (g.inv.meat || 0) - D.RAID_EXTRA_COST);
    const st = bossState(g, bossId);
    const b = D.RAID_BOSSES.find(x => x.id === bossId);
    P.Save.saveNow();
    return { ok: true, free: c.free, stage: st.stage, sp: b.sp, boss: b };
  }
  /** 전투 종료 — 누적 데미지·단계별 금속 파편 + 보스별 드롭 정산 */
  function finishBattle(g, res) {
    const bossId = res.bossId; const damage = Math.max(0, Math.floor(res.damage || 0));
    const cleared = !!res.cleared;
    const b = D.RAID_BOSSES.find(x => x.id === bossId);
    if (!b) return null;
    const r = ensure(g); const st = bossState(g, bossId);
    const stage = U.clamp(res.stage || st.stage, 1, D.RAID_MAX_STAGE);
    const shards = M.raidShardReward(stage, damage, cleared);
    g.metalShards = Math.max(0, Math.floor((g.metalShards || 0) + shards));
    st.totalDamage += damage;
    const drops = [];
    let nextStage = st.stage;
    let newBoss = null;
    if (cleared) {
      st.cleared += 1;
      nextStage = U.clamp(Math.max(st.stage, stage) + 1, 1, D.RAID_MAX_STAGE);
      st.stage = nextStage;
      /* 영혼 조각 */
      const soul = b.soul + Math.floor(stage / 5);
      g.inv.soulShard = (g.inv.soulShard || 0) + soul;
      drops.push({ type: 'soul', name: D.SOUL_SHARD.name, ic: D.SOUL_SHARD.ic, n: soul });
      /* 하급 각성석 */
      if (b.awaken) {
        g.inv[b.awaken] = (g.inv[b.awaken] || 0) + 1;
        drops.push({ type: 'awaken', key: b.awaken, name: b.awakenName, ic: (D.AWAKEN_STONES[b.awaken] || {}).ic || '💠', n: 1 });
      }
      /* 전설/고급 장비 — 첫 클리어 확정, 이후 55% 확률 */
      const firstClear = st.cleared === 1;
      if (firstClear || Math.random() < 0.55) {
        const gi = b.gear;
        const item = { iid: U.uid(), slot: gi.slot, kind: gi.kind, name: gi.name, tier: gi.tier || 3, grade: gi.grade || 'A', enh: firstClear ? 1 : 0, el: gi.slot === 'weapon' ? b.el : null, spell: null, bag: 1 };
        P.Save.addItem(item);
        drops.push({ type: 'gear', name: item.name, grade: item.grade, slot: gi.slot, iid: item.iid, ic: '⚔️', n: 1 });
      }
      /* 강철파편 소재 */
      const grade = U.clamp(Math.floor(stage / 5) + 1, 1, D.MAX_GRADE);
      P.Save.addMat('steel', grade, 2);
      drops.push({ type: 'mat', name: `강철파편 ${grade}등급`, mat: 'steel', grade, n: 2, ic: D.MATS.steel.icon });
      /* 다음 보스 발견 */
      const idx = D.RAID_BOSSES.findIndex(x => x.id === bossId);
      const nb = D.RAID_BOSSES[idx + 1];
      if (nb && r.discovered.indexOf(nb.id) < 0) { r.discovered.push(nb.id); newBoss = nb.id; }
    }
    P.Save.saveNow();
    return { bossId, bossName: b.name, sp: b.sp, el: b.el, stage, damage, shards, cleared, nextStage, maxed: cleared && st.stage >= D.RAID_MAX_STAGE && stage >= D.RAID_MAX_STAGE, clearedCount: st.cleared, drops, newBoss };
  }
  /** 레이드 상점 교환 */
  function buy(g, shopId) {
    const it = D.RAID_SHOP_MAP[shopId];
    if (!it) return { ok: false, error: '없는 상품이에요' };
    ensure(g);
    if (g.metalShards < it.cost) return { ok: false, error: `금속 파편이 부족해요 (필요 ${it.cost} · 보유 ${g.metalShards})` };
    if (it.kind === 'egg') {
      const sp = U.pick(it.pool);
      g.metalShards -= it.cost;
      const res = P.Save.givePet(sp, g.lv, it.minGrade || null, { caughtLv: 1 });
      P.Save.saveNow();
      return { ok: true, kind: 'egg', sp, pet: res.pet, where: res.where, name: D.SPECIES[sp].name };
    }
    if (it.kind === 'gear') {
      const item = Object.assign({ iid: U.uid(), enh: 0, el: null, spell: null, bag: 1 }, it.item);
      g.metalShards -= it.cost;
      P.Save.addItem(item); P.Save.saveNow();
      return { ok: true, kind: 'gear', item };
    }
    if (it.kind === 'cons') {
      g.inv[it.key] = (g.inv[it.key] || 0) + (it.n || 1);
      g.metalShards -= it.cost; P.Save.saveNow();
      return { ok: true, kind: 'cons', key: it.key, n: it.n || 1, name: it.name };
    }
    if (it.kind === 'awaken') {
      g.inv[it.key] = (g.inv[it.key] || 0) + 1;
      g.metalShards -= it.cost; P.Save.saveNow();
      return { ok: true, kind: 'awaken', key: it.key, name: it.name };
    }
    return { ok: false, error: '알 수 없는 상품이에요' };
  }
  /** 각성석으로 펫 각성 (각성 1단계당 스탯 +3%, 최대 5단계) */
  function awakenPet(g, pet) {
    if (!pet) return { ok: false, error: '펫이 없어요' };
    if ((pet.awaken || 0) >= D.MAX_AWAKEN) return { ok: false, error: `이미 최대 각성(${D.MAX_AWAKEN})이에요` };
    let key = null;
    for (const k of D.AWAKEN_ORDER) if ((g.inv[k] || 0) > 0) { key = k; break; }
    if (!key) return { ok: false, error: '각성석이 없어요 — 레이드 상점에서 교환하세요!' };
    g.inv[key] -= 1; pet.awaken = (pet.awaken || 0) + 1;
    const st = M.petStats(pet);
    pet.hp = Math.min(pet.hp == null ? st.maxHp : pet.hp, st.maxHp);
    P.Save.saveNow();
    return { ok: true, key, stoneName: D.AWAKEN_STONES[key].name, awaken: pet.awaken };
  }
  function stoneCount(g) {
    ensure(g); let n = 0;
    D.AWAKEN_ORDER.forEach(k => { n += (g.inv[k] || 0); });
    return n;
  }

  P.Raid = { todayStr, defaultRaid, normalizeRaid, ensure, resetDaily, bossState, unlocked, unlockedIds, currentBoss, canChallenge, beginChallenge, finishBattle, buy, awakenPet, stoneCount };
})(window.PRIM = window.PRIM || {});
