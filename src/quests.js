/* =====================================================================
   태초기 (PRIMORDIA) — src/quests.js  (v4.0)
   뿌야/온감 구조 기반 "풀 퀘스트라인" + 1-tap 자동 퀘스트
   대화 → 이동/사냥/포획 → 클리어 를 한 번에 진행 · 1~6환생 · 4대 증표
   100% 오리지널 각색 (이름·대사·스토리 전부 태초기 창작물)
   ===================================================================== */
(function (P) {
  'use strict';
  const D = P.D, M = P.M, U = P.U;
  const { clamp, wait } = U;

  const NPC_NAMES = { farmer: '농부 토토', chief: '족장', spiritking: '정령왕' };

  const QUESTS = [
    {
      id: 'q1', chapter: '입문', title: '농부의 돌갑옷 포획 의뢰', reqLv: 1, npc: 'farmer',
      desc: '초원 농부 토토의 밭을 뒤집어 놓는 돌갑옷을 올가미로 포획해 오세요.',
      steps: [
        { type: 'talk', npc: 'farmer', label: '농부 토토와 대화', lines: [
          '태초의 아이야! 밭을 돌갑옷들이 다 뒤집어 놨어. 부탁이 하나 있단다.',
          '서쪽 연못가에 Lv.1 돌갑옷이 자주 나와. 올가미로 한 마리만 잡아 주겠니?'
        ] },
        { type: 'capture', sp: 'crab_rock', lv: 1, map: 'meadow', at: [14, 16], questCapture: true, label: '돌갑옷 Lv.1 포획' },
        { type: 'complete', npc: 'farmer', label: '농부 토토에게 보고', reward: { stones: 120, exp: 80 } }
      ]
    },
    {
      id: 'q2', chapter: '입문', title: '성인식의 관문', reqLv: 30, npc: 'chief',
      desc: '족장의 시험 — 소동굴 2층 불호랑을 쓰러뜨리고 채석장 입장 자격을 얻으세요.',
      steps: [
        { type: 'talk', npc: 'chief', label: '족장과 대화', lines: [
          '성인식의 관문을 넘어야 채석장에 들어갈 수 있다.',
          '속삭임 소동굴 2층의 불호랑이 너를 시험할 것이다.'
        ] },
        { type: 'hunt', sp: 'tiger_flame', lv: 40, map: 'cave2', at: [28, 22], label: '불호랑 사냥' },
        { type: 'complete', npc: 'chief', label: '족장에게 보고', reward: { stones: 400, exp: 300, flag: 'quarry' } }
      ]
    },
    {
      id: 'q3', chapter: '보너스', title: '오형제의 시험', reqLv: 31, npc: 'chief', rbBonus: 30,
      desc: '오형제의 세 수수께끼와 보스전을 통과하면 오형제 펫 1종과 환포 보너스를 얻습니다.',
      steps: [
        { type: 'talk', npc: 'chief', label: '족장과 대화', lines: [
          '오형제가 네 실력을 시험한다.',
          '세 수수께끼를 풀고, 불꽃오형의 가면을 쓴 시험관과 겨루어라.'
        ] },
        { type: 'quiz', label: '오형제의 수수께끼 3문', qa: [
          ['물은 불을 이긴다? (O/X)', 'O'],
          ['소동굴 2층 서쪽 석벽에 사는 오형제의 이름은?', '바위오형'],
          ['진화는 Lv.30과 Lv.60에 일어난다? (O/X)', 'O']
        ] },
        { type: 'boss', sp: 'oh_fire', lv: 31, map: 'cave2', at: [24, 18], label: '오형제 시험관 격파' },
        { type: 'choose', pool: 'OHYEONGJE_IDS', label: '오형제 펫 1종 선택' },
        { type: 'complete', npc: 'chief', label: '족장에게 보고', reward: { stones: 800, exp: 600, flag: 'rbBonus', rbBonus: 30 } }
      ]
    },
    {
      id: 'q2b', chapter: '보너스', title: '채석장의 비밀', reqLv: 35, npc: 'chief', rbBonus: 15, needQuarry: true,
      desc: '성인식으로 문이 열린 채석장 깊은 곳, 용암돌게 군락을 정리하면 환포 보너스를 얻습니다.',
      steps: [
        { type: 'talk', npc: 'chief', label: '족장과 대화', lines: [
          '채석장 깊은 곳에 용암돌게들이 둥지를 틀었구나.',
          '둘을 쫓아내면 네 다음 생에 보탬이 될 가호를 주마.'
        ] },
        { type: 'hunt', sp: 'crab_lava', lv: 38, map: 'cave1', at: [18, 24], count: 2, label: '용암돌게 사냥' },
        { type: 'complete', npc: 'chief', label: '족장에게 보고', reward: { stones: 500, exp: 350, rbBonus: 15 } }
      ]
    },
    {
      id: 'q4a', chapter: '4대 증표', title: '바람의 하프 (천지동굴)', reqLv: 80, npc: 'spiritking', token: 'wind',
      desc: '천지동굴의 백호 수호수를 올가미로 포획해 바람의 하프 증표를 얻으세요.',
      steps: [
        { type: 'talk', npc: 'spiritking', label: '정령왕과 대화', lines: ['천지동굴의 바람이 속삭인다. 백호가 지닌 바람의 하프를 가져오라.'] },
        { type: 'capture', sp: 'guard_white', lv: 30, map: 'cave1', at: [24, 10], questCapture: true, label: '백호 수호수 포획' },
        { type: 'complete', npc: 'spiritking', label: '바람의 하프 증표 획득', reward: { token: 'wind', stones: 500, exp: 400 } }
      ]
    },
    {
      id: 'q4b', chapter: '4대 증표', title: '엄마의 흔적 (유리동굴)', reqLv: 80, npc: 'spiritking', token: 'trace',
      desc: '유리동굴의 청룡 수호수를 올가미로 포획해 엄마의 흔적 증표를 얻으세요.',
      steps: [
        { type: 'talk', npc: 'spiritking', label: '정령왕과 대화', lines: ['유리동굴 깊은 곳에 엄마의 흔적이 남아 있다. 청룡이 그것을 지킨다.'] },
        { type: 'capture', sp: 'guard_azure', lv: 30, map: 'cave2', at: [24, 10], questCapture: true, label: '청룡 수호수 포획' },
        { type: 'complete', npc: 'spiritking', label: '엄마의 흔적 증표 획득', reward: { token: 'trace', stones: 500, exp: 400 } }
      ]
    },
    {
      id: 'q4c', chapter: '4대 증표', title: '물의 여신 (벽청동굴)', reqLv: 80, npc: 'spiritking', token: 'water',
      desc: '벽청동굴의 주작 수호수를 올가미로 포획해 물의 여신 증표를 얻으세요.',
      steps: [
        { type: 'talk', npc: 'spiritking', label: '정령왕과 대화', lines: ['벽청동굴의 물이여. 주작이 지닌 물의 여신 증표를 가져오라.'] },
        { type: 'capture', sp: 'guard_red', lv: 30, map: 'crystal', at: [28, 10], questCapture: true, label: '주작 수호수 포획' },
        { type: 'complete', npc: 'spiritking', label: '물의 여신 증표 획득', reward: { token: 'water', stones: 500, exp: 400 } }
      ]
    },
    {
      id: 'q4d', chapter: '4대 증표', title: '정령의 의식 (진홍동굴)', reqLv: 80, npc: 'spiritking', token: 'rite',
      desc: '진홍동굴의 현무 수호수를 올가미로 포획해 정령의 의식 증표를 얻으세요.',
      steps: [
        { type: 'talk', npc: 'spiritking', label: '정령왕과 대화', lines: ['진홍동굴의 현무가 마지막 증표를 지키고 있다.'] },
        { type: 'capture', sp: 'guard_black', lv: 30, map: 'raid', at: [28, 10], questCapture: true, label: '현무 수호수 포획' },
        { type: 'complete', npc: 'spiritking', label: '정령의 의식 증표 획득', reward: { token: 'rite', stones: 500, exp: 400 } }
      ]
    },
    {
      id: 'q5', chapter: '1~5환생', title: '어둠의 동굴 · 정령왕의 환생', reqLv: 80, npc: 'spiritking', repeat: true,
      desc: '4대 증표를 모아 어둠의 동굴 수호자를 꺾고 정령왕의 환생 의식을 치르세요.',
      steps: [
        { type: 'talk', npc: 'spiritking', label: '정령왕과 대화', lines: ['네 안에 별이 하나 더 떠오를 때가 되었다. 어둠의 동굴로 가라.'] },
        { type: 'boss', sp: 'guard_black', lv: 80, map: 'raid', at: [28, 26], label: '어둠의 동굴 수호자 격파' },
        { type: 'rebirth', label: '정령왕 환생' }
      ]
    },
    {
      id: 'q6', chapter: '6환생', title: '공간의 동굴 · 다섯 시험', reqLv: 110, rbMin: 5, npc: 'spiritking',
      desc: '공간의 동굴에서 땅·물·불·바람·공간의 5시험을 통과해 6환생하세요.',
      steps: [
        { type: 'talk', npc: 'spiritking', label: '정령왕과 대화', lines: ['공간의 동굴에서 다섯 시험을 통과하라. 그 끝에 태초가 있다.'] },
        { type: 'quiz', label: '땅의 시험 · 수수께끼', qa: [
          ['지(대지) 속성이 이기는 속성은?', '수'],
          ['풍(바람) 속성이 이기는 속성은?', '지'],
          ['6환생의 최대 레벨은?', '180']
        ] },
        { type: 'hunt', sp: 'serp_tide', lv: 110, map: 'crystal', at: [40, 34], label: '물의 시험 · 빛나는 고기' },
        { type: 'hunt', sp: 'tiger_flame', lv: 110, map: 'crystal', at: [28, 22], label: '불의 시험 · 연전', count: 2 },
        { type: 'hunt', sp: 'ptero_storm', lv: 110, map: 'crystal', at: [46, 28], label: '바람의 시험 · 돌파' },
        { type: 'boss', sp: 'aegis_tide', lv: 110, map: 'crystal', at: [28, 22], label: '공간의 시험 · 보스전' },
        { type: 'rebirth', label: '6환생 의식' },
        { type: 'choose', pool: 'AEGIS_IDS', label: '6환생 수호공룡 1종 선택' }
      ]
    }
  ];
  const QMAP = {}; QUESTS.forEach(q => { QMAP[q.id] = q; });
  const TOKEN_KEYS = ['wind', 'trace', 'water', 'rite'];
  const TOKEN_NAMES = { wind: '바람의 하프', trace: '엄마의 흔적', water: '물의 여신', rite: '정령의 의식' };

  let running = false, cancelFlag = false;

  function normalize(save) {
    if (!save) return;
    const st = save.qline && typeof save.qline === 'object' ? save.qline : {};
    save.qline = {
      cur: st.cur && st.cur.id ? { id: st.cur.id, step: Math.max(0, st.cur.step | 0), count: Math.max(0, st.cur.count | 0) } : null,
      tokens: Object.assign({ wind: false, trace: false, water: false, rite: false }, st.tokens || {}),
      done: Object.assign({}, st.done || {}),
      flags: Object.assign({}, st.flags || {}),
      counts: Object.assign({}, st.counts || {}),
      /* v4.0: 환포 보너스 누적 — 환생 보너스 태그 퀘스트(오형제의 시험·채석장의 비밀) 클리어 시 적립 → 다음 환생 초기 스탯에 합산 (환생 시 초기화) */
      bonus: Math.max(0, st.bonus | 0),
      bonusFrom: Object.assign({}, st.bonusFrom || {})
    };
  }
  function st(g) { if (!g.qline) normalize(g); return g.qline; }
  function tokensAll(g) { const t = st(g).tokens; return TOKEN_KEYS.every(k => t[k]); }
  function bonusTotal(g) { return st(g).bonus || 0; }
  function bonusList(g) {
    const s = st(g); return QUESTS.filter(q => q.rbBonus && s.bonusFrom[q.id]).map(q => ({ id: q.id, title: q.title, pts: s.bonusFrom[q.id] }));
  }
  /** 현재 진행 가능한 다음 퀘스트 (퀘스트라인 순서) */
  function nextQuest(g) {
    const s = st(g); const rb = g.rb || 0;
    for (const id of ['q1', 'q2', 'q3', 'q2b']) {
      const q = QMAP[id];
      if (!q || s.done[id]) continue;
      if (q.needQuarry && !(s.flags.quarry && s.done.q2)) continue;
      if ((g.lv || 1) >= q.reqLv) return q;
    }
    if (rb >= 6) return null;
    if (rb === 5) {
      const q6 = QMAP.q6;
      if (!s.done.q6 && (g.lv || 1) >= q6.reqLv) return q6;
      return null;
    }
    /* 1~5환생: 4대 증표 → 어둠의 동굴 환생 */
    for (const id of ['q4a', 'q4b', 'q4c', 'q4d']) {
      const q = QMAP[id];
      if (!s.tokens[q.token] && (g.lv || 1) >= q.reqLv) return q;
    }
    if (tokensAll(g) && (g.lv || 1) >= QMAP.q5.reqLv) return QMAP.q5;
    return null;
  }
  function questValid(g, q) {
    const s = st(g);
    if (q.id === 'q5') return tokensAll(g) && (g.rb || 0) < 5 && (g.lv || 1) >= q.reqLv;
    if (q.id === 'q6') return (g.rb || 0) === 5 && (g.lv || 1) >= q.reqLv && !s.done.q6;
    if (q.token) return !s.tokens[q.token];
    return !s.done[q.id] && (g.lv || 1) >= q.reqLv;
  }
  /** 현재 진행 중(또는 시작할) 퀘스트 + 단계 */
  function curQuest(g) {
    const s = st(g);
    if (s.cur && s.cur.id) {
      const q = QMAP[s.cur.id];
      if (q && questValid(g, q)) {
        const idx = clamp(s.cur.step, 0, q.steps.length - 1);
        return { q, idx, step: q.steps[idx] };
      }
      s.cur = null;
    }
    const q = nextQuest(g);
    if (!q) return null;
    s.cur = { id: q.id, step: 0, count: 0 };
    return { q, idx: 0, step: q.steps[0] };
  }
  function questMeta(g) {
    const s = st(g);
    const cur = curQuest(g);
    return {
      cur, chapters: QUESTS.length,
      tokens: s.tokens, done: s.done, flags: s.flags,
      bonus: s.bonus || 0, bonusFrom: s.bonusFrom || {}, bonusList: bonusList(g),
      tokenNames: TOKEN_NAMES, tokenKeys: TOKEN_KEYS, running
    };
  }

  /* ---------------- 개별 단계 실행 ---------------- */
  function npcName(id) { return NPC_NAMES[id] || id || '안내자'; }
  function toast(msg, ms) { if (P.UI && P.UI.toast) P.UI.toast(msg, ms || 2600); }
  function setPill(text) {
    const el = document.getElementById('aq-text'); if (el) el.textContent = text;
    const pill = document.getElementById('autoquest-pill'); if (pill) pill.classList.remove('hidden');
  }
  function hidePillLater(ms) {
    const pill = document.getElementById('autoquest-pill'); if (!pill) return;
    setTimeout(() => { if (!running) pill.classList.add('hidden'); }, ms || 2200);
  }

  async function talkStep(step) {
    const lines = step.lines || ['...'];
    for (const ln of lines) {
      toast(`💬 ${npcName(step.npc)}: ${ln}`, 1500);
      setPill(`💬 ${npcName(step.npc)}: ${ln}`);
      await wait(420);
      if (cancelFlag) return false;
    }
    return true;
  }
  async function quizStep(step) {
    for (const [qz, ans] of (step.qa || [])) {
      toast(`❓ ${qz} → 정답: ${ans}`, 1300);
      setPill(`❓ ${qz} → ${ans}`);
      await wait(330);
      if (cancelFlag) return false;
    }
    return true;
  }
  function chooseStep(step) {
    const g = P.G; const pool = (D[step.pool] || D.OHYEONGJE_IDS || []).filter(id => D.SPECIES[id]);
    if (!pool.length) return false;
    /* 플레이어 주속성과 가장 잘 맞는 계열 선택 */
    let best = pool[0], bs = -1;
    const pa = g.attr || [0, 0, 10, 0];
    pool.forEach(id => {
      const v = M.spAttr(id); let s = 0;
      for (let i = 0; i < 4; i++) s += v[i] * pa[i];
      if (s > bs) { bs = s; best = id; }
    });
    const res = P.Save.givePet(best, 1, null, { caughtLv: 1 });
    if (P.sfx) P.sfx.capOk();
    toast(`🎁 ${D.SPECIES[best].name} 획득! (${res.where === 'party' ? '파티 합류' : '우리로 이동'})`, 2600);
    setPill(`🎁 ${D.SPECIES[best].name} 선택`);
    if (P.UI && P.UI.updateHud) P.UI.updateHud();
    return true;
  }
  async function rebirthStep() {
    const g = P.G;
    if (!(P.UI && P.UI.doRebirth)) return false;
    await P.UI.doRebirth({ auto: true });
    return true;
  }

  function totalLasso() { const inv = P.G.inv; return (inv.lasso || 0) + (inv.lasso2 || 0) + (inv.lasso3 || 0); }

  async function battleStep(step) {
    const g = P.G, BT = P.BT;
    /* 전투 단계: 현재 자동사냥/시트 정리 후 해당 구역으로 워프 */
    if (P.UI && P.UI.closeAllSheets) P.UI.closeAllSheets();
    if (P.Battle.setAutoHunt) P.Battle.setAutoHunt(false);
    if (step.type === 'capture' && totalLasso() === 0) { g.inv.lasso = (g.inv.lasso || 0) + 4; toast('🪢 퀘스트 지원 올가미 4개를 받았어요', 1800); }
    setPill(`🌀 이동: ${step.label}`);
    if (step.map) {
      P.app.captureZone = (step.type === 'capture') ? { map: step.map, sp: step.sp } : null;
      await P.World.warpTo(step.map, { x: step.at[0] * P.World.TILE, y: step.at[1] * P.World.TILE });
      await wait(420);
    }
    const need = step.count || 1;
    let done = 0, attempts = 0;
    while (done < need && attempts < 4 && !cancelFlag) {
      attempts++;
      if (step.type === 'capture' && totalLasso() === 0) { g.inv.lasso = (g.inv.lasso || 0) + 4; toast('🪢 퀘스트 지원 올가미 4개 지급', 1200); }
      const enemies = [{ sp: step.sp, lv: step.lv || 1, boss: step.type === 'boss', questCapture: step.type === 'capture' }];
      try { P.Battle.startQuestBattle({ mapId: step.map, enemies, questSp: step.type === 'capture' ? step.sp : null }); } catch (e) { console.error(e); return false; }
      await wait(120);
      const t0 = Date.now();
      while (BT.active && Date.now() - t0 < 90000) { await wait(140); if (cancelFlag) { P.Battle.abortBattle && P.Battle.abortBattle(); break; } }
      while (BT.active && cancelFlag) await wait(80);
      const res = BT.result; const captured = (BT.captured || []).length;
      /* 결과 오버레이 정리 후 필드 복귀 */
      if (P.Battle.leaveBattle) P.Battle.leaveBattle(false);
      await wait(380);
      if (step.type === 'capture') { if (captured > 0) done++; }
      else if (res === 'win') done++;
      if (done < need && !cancelFlag) { toast('🔁 다시 시도해요...', 1000); await wait(300); }
    }
    return done >= need;
  }

  function completeStep(q, step) {
    const g = P.G; const rw = step.reward || {};
    if (rw.stones) P.Save.addStones(rw.stones);
    if (rw.exp) P.Save.gainHeroExp(rw.exp);
    if (rw.flag) st(g).flags[rw.flag] = true;
    if (rw.token) st(g).tokens[rw.token] = true;
    if (rw.rbBonus) {
      /* v4.0: 환포 보너스 — 다음 환생 초기 스탯에 합산되는 누적 보너스 */
      st(g).bonus = (st(g).bonus || 0) + rw.rbBonus;
      st(g).bonusFrom[q.id] = rw.rbBonus;
      toast(`🌀 환포 보너스 +${rw.rbBonus}P 적립! (누적 ${st(g).bonus}P → 다음 환생 초기 스탯에 합산)`, 2800);
    }
    if (P.Save) P.Save.saveNow();
    if (P.UI && P.UI.updateHud) P.UI.updateHud();
    const bits = [];
    if (rw.stones) bits.push(`🪨 +${rw.stones}`);
    if (rw.exp) bits.push(`EXP +${rw.exp}`);
    if (rw.token) bits.push(`🏅 ${TOKEN_NAMES[rw.token]} 증표`);
    if (rw.rbBonus) bits.push(`🌀 환포 보너스 +${rw.rbBonus}P`);
    toast(`📜 ${q.chapter} 완료! ${bits.join(' · ')}`, 2600);
    return true;
  }

  function advanceCur(g, cur) {
    const s = st(g); const q = cur.q;
    s.cur.step++;
    if (s.cur.step >= q.steps.length) {
      if (q.id === 'q5' || q.id === 'q6') {
        /* 환생 완료: 증표 초기화(1~5환생은 다시 모아야 함) — q6는 완료 처리 */
        if (q.id === 'q6') s.done.q6 = true;
        else { TOKEN_KEYS.forEach(k => { s.tokens[k] = false; }); ['q4a', 'q4b', 'q4c', 'q4d'].forEach(id => { if (s.done[id]) delete s.done[id]; }); }
      } else if (q.token) { s.done[q.id] = true; }
      else s.done[q.id] = true;
      s.cur = null;
    } else { s.cur.count = 0; }
    if (P.Save) P.Save.saveNow();
  }

  /** 한 단계만 수동/자동 실행 (열린 시트의 [진행] 버튼용) */
  async function runOne(manual) {
    const g = P.G; if (!g) return false;
    const cur = curQuest(g); if (!cur) { toast('🎉 지금은 진행할 퀘스트가 모두 끝났어요!'); return false; }
    const step = cur.step;
    if (manual) setPill(`🎯 ${cur.q.title} — ${step.label}`);
    let ok = true;
    if (step.type === 'talk') ok = await talkStep(step);
    else if (step.type === 'quiz') ok = await quizStep(step);
    else if (step.type === 'choose') ok = chooseStep(step);
    else if (step.type === 'rebirth') ok = await rebirthStep();
    else if (step.type === 'complete') ok = completeStep(cur.q, step);
    else ok = await battleStep(step);
    if (ok) advanceCur(g, cur);
    return ok;
  }

  async function autoLoop() {
    running = true; cancelFlag = false; if (P.app) P.app.autoQuest = true;
    setPill('🎯 자동 퀘스트 준비 중...');
    if (P.sfx) P.sfx.click();
    let guard = 0; let okLast = true;
    try {
      while (!cancelFlag && guard++ < 24) {
        const g = P.G; if (!g) break;
        const cur = curQuest(g);
        if (!cur) { setPill('🎉 모든 퀘스트 완료!'); okLast = true; break; }
        setPill(`🎯 ${cur.q.chapter} · ${cur.q.title} — ${cur.step.label}`);
        const ok = await runOne(false);
        if (cancelFlag) { okLast = false; break; }
        if (!ok) { okLast = false; setPill(`⚠️ ${cur.step.label} 실패 — 다시 시도해 주세요`); break; }
        await wait(240);
      }
    } catch (e) { console.error(e); okLast = false; }
    running = false; if (P.app) P.app.autoQuest = false;
    hidePillLater(okLast && !cancelFlag ? 2600 : 4000);
    return okLast;
  }
  function startAuto() {
    if (running) return;
    if (P.BT && P.BT.active) { toast('전투 중에는 자동 퀘스트를 시작할 수 없어요'); return; }
    autoLoop();
  }
  function stop() {
    cancelFlag = true; toast('■ 자동 퀘스트를 중지했어요');
    setPill('■ 중지됨');
    hidePillLater(1600);
  }
  function toggleAuto() { if (running) stop(); else startAuto(); }

  P.Quest = {
    QUESTS, QMAP, TOKEN_KEYS, TOKEN_NAMES, NPC_NAMES,
    normalize, curQuest, nextQuest, questMeta, tokensAll, totalLasso, bonusTotal, bonusList,
    runOne, startAuto, stop, toggleAuto,
    get running() { return running; }
  };
})(window.PRIM = window.PRIM || {});
