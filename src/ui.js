/* =====================================================================
   태초기 (PRIMORDIA) — src/ui.js
   HUD · 타이틀/슬롯 · 캐릭터 생성(10칸 속성) · 스탯 · 장비 · 합성 · 상점
   우리/펫 상세(성장률 S+~C · 탑승 · 환생) · 환생 제단 · 공헌도 의뢰 · 사냥봇 · 도감 · 지도/워프 · 설정
   ===================================================================== */
(function (P) {
  'use strict';
  const D = P.D, M = P.M, U = P.U, Save = P.Save;
  const { $, $$, esc, clamp, rand, randInt, pick } = U;

  /* ---------------- toast · sheet ---------------- */
  function toast(msg, ms = 2300) {
    const root = $('#toast-root'); if (!root) return;
    const el = document.createElement('div'); el.className = 'toast'; el.textContent = msg;
    root.appendChild(el);
    while (root.children.length > 3) root.firstElementChild.remove();
    setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 320); }, ms);
  }
  const modalStack = [];
  let dockTab = null, pendingDock = null;
  function refreshDock() {
    $$('.ct-btn').forEach(b => { const on = b.dataset.tab === dockTab; b.classList.toggle('on', on); b.setAttribute('aria-selected', on ? 'true' : 'false'); });
  }
  function activeDockTab() { return dockTab; }
  /** v3.2 하단 7칸 툴바에서 시트를 열 때 해당 탭에 초록 활성 테두리를 표시 */
  function openFromDock(tab, fn) { pendingDock = tab; try { fn(); } finally { pendingDock = null; } }
  function recomputeDockTab() {
    let t = null;
    for (let i = modalStack.length - 1; i >= 0; i--) { if (modalStack[i].tab) { t = modalStack[i].tab; break; } }
    dockTab = t; refreshDock();
  }
  function openSheet(build, opts = {}) {
    const back = document.createElement('div');
    back.className = 'sheet-back' + (opts.center ? ' center' : '');
    const sheet = document.createElement('div');
    sheet.className = 'sheet' + (opts.center ? ' center' : '');
    back.appendChild(sheet);
    $('#sheet-root').appendChild(back);
    const handle = {
      sheet, back, closed: false, tab: opts.tab != null ? opts.tab : pendingDock,
      close(val) {
        if (handle.closed) return; handle.closed = true;
        const i = modalStack.indexOf(handle); if (i >= 0) modalStack.splice(i, 1);
        back.remove();
        recomputeDockTab();
        if (opts.onClose) opts.onClose(val);
      }
    };
    modalStack.push(handle);
    back.addEventListener('pointerdown', e => { if (e.target === back && opts.dismissible !== false) handle.close(); });
    // 필드에서는 시트를 하단 도크(7칸 툴바) 위로 띄워 활성 탭 테두리가 보이게 한다.
    if (P.app && P.app.screen === 'field' && !$('#hud').classList.contains('hidden')) back.classList.add('dock-open');
    recomputeDockTab();
    if (P.sfx) P.sfx.open();
    build(sheet, handle);
    return handle;
  }
  function closeAllSheets() { while (modalStack.length) modalStack[modalStack.length - 1].close(); }
  function topSheet() { return modalStack[modalStack.length - 1] || null; }
  function confirmSheet({ title, body, ok = '확인', cancel = '취소', danger = false }) {
    return new Promise(resolve => {
      let done = false;
      openSheet((sheet, h) => {
        sheet.innerHTML = `<div class="sheet-head"><h3>${esc(title)}</h3></div>
          <div class="sheet-body plain">
            <div class="dlg-text">${body}</div>
            <div class="dlg-acts">
              <button class="btn ${danger ? 'btn-ghost' : 'btn-primary'} btn-xl" data-ok>${esc(ok)}</button>
              <button class="btn btn-ghost" data-cancel>${esc(cancel)}</button>
            </div>
          </div>`;
        sheet.querySelector('[data-ok]').onclick = () => { done = true; h.close(true); };
        sheet.querySelector('[data-cancel]').onclick = () => h.close(false);
      }, { center: true, dismissible: false, onClose: v => resolve(done ? true : !!v) });
    });
  }
  function wipe(inOut) {
    return new Promise(res => {
      const el = $('#wipe'); if (!el) { res(); return; }
      if (inOut) { el.classList.remove('out'); el.classList.add('in'); setTimeout(res, 300); }
      else { el.classList.remove('in'); el.classList.add('out'); setTimeout(() => { el.classList.remove('out'); res(); }, 420); }
    });
  }

  /* ---------------- small html helpers ---------------- */
  function gb(grade, size) { return `<span class="gb ${size || 'sm'} ${M.gradeClass(grade)}">${grade}</span>`; }
  function elChip(el) { return `<span class="el-chip sm ${el}">${D.ELS[el].name}</span>`; }
  function spImgHtml(spId, cls) {
    const sp = D.SPECIES[spId];
    return `<img class="${cls || ''} ${sp.tint ? 'tinted' : ''}" src="${sp.img}" alt="" ${sp.tint ? `style="--tint:${sp.tint}"` : ''}>`;
  }
  /* v4.3: 탑승 미리보기(상태창·인벤토리) — 필드/전투와 같은 좌석(RIDE_ART) 변수로 '앉아 타는' 연출 */
  function rideSeatVars(spId, k) {
    const rp = D.rideArt(spId), s = k || 1;
    return `--rmh:${Math.round(rp.mh * s)}px;--rrh:${Math.round(rp.rh * s)}px;--sx:${(rp.sx * 100).toFixed(1)}%;--sy:${(rp.sy * 100).toFixed(1)}%;--sink:${rp.sink}`;
  }
  function rideStageHtml(spId, heroSrc, k, legacyPet, legacyHero) {
    const sp = D.SPECIES[spId]; if (!sp) return '';
    return `<div class="ride-stage" style="${rideSeatVars(spId, k)}"><img class="ride-pet${legacyPet ? ' ' + legacyPet : ''} ${sp.tint ? 'tinted' : ''}" src="${sp.img}" style="--tint:${sp.tint || 'none'}" alt=""><i class="ride-sh"></i><i class="ride-saddle"></i><img class="ride-hero${legacyHero ? ' ' + legacyHero : ''}" src="${heroSrc}" alt=""><i class="ride-front"></i></div>`;
  }
  function matChip(mat, grade, n) {
    return `<span class="need-chip">${D.MATS[mat].icon} ${D.MATS[mat].name} ${grade}등급${n ? ' ×' + n : ''}</span>`;
  }

  /* ---------------- HUD ---------------- */
  let hudAcc = 0;
  function setHudBar(sel, ratio, cls) {
    const el = $(sel); if (!el) return;
    el.className = 'bar ' + (sel.indexOf('hp') >= 0 ? 'hp ' : 'mp ') + (cls || '');
    el.firstElementChild.style.width = clamp(ratio * 100, 0, 100) + '%';
  }
  function updateHud() {
    const g = P.G; if (!g) return;
    const st = M.heroStats(g);
    $('#hud-face').src = g.gender === 'f' ? 'assets/hero_f.png' : 'assets/hero_m.png';
    $('#hud-name').textContent = g.name;
    $('#hud-lv').textContent = 'Lv.' + g.lv + (g.rb ? ` · ${g.rb}환생` : '');
    const hm = $('#hud-mount');
    if (hm) { const mb = M.mountBonus(g); hm.classList.toggle('hidden', !mb.pet); if (mb.pet) { hm.textContent = '🐎'; hm.title = `탑승: ${D.SPECIES[mb.pet.sp].name} Lv.${mb.pet.ride}`; } }
    const hz = $('#hud-zone');
    if (hz) { const z = P.app && P.app.captureZone; const on = !!(z && z.map === g.map && D.SPECIES[z.sp]); hz.classList.toggle('hidden', !on); if (on) hz.textContent = `🎯 포획 구역: ${D.SPECIES[z.sp].name} · Lv.1 출현 ↑`; }
    setHudBar('#hud-hp', g.hp / st.maxHp, M.hpClass(g.hp, st.maxHp));
    setHudBar('#hud-mp', g.mp / st.maxMp, '');
    $('#hud-stones').textContent = g.stones;
    const hsc = $('#hud-shards'); if (hsc) hsc.textContent = g.metalShards || 0;
    $('#btn-sound').textContent = P.audio && P.audio.isOn() ? '🔊' : '🔇';
    const def = (P.World.cur && P.World.cur.id === g.map) ? P.World.cur.def : D.MAPS[g.map];
    const hr = $('#hud-region'); hr.textContent = def.name; hr.classList.toggle('wild', !def.safe);
    $('#hud-lure').textContent = (g.lureLeft || 0) > 0 ? g.lureLeft : (g.inv.lure || 0);
    const auto = !!g.cfg.auto;
    $('#hud-auto').textContent = auto ? 'ON' : 'OFF';
    $('#btn-auto').classList.toggle('on', auto);
    updateFieldWood(def);
    const md = $('#tb-mail-dot');
    if (md) { const n = (g.quest && Save.questComplete(g.quest) ? 1 : 0) + Save.pendingMilestones().length; md.classList.toggle('show', n > 0); }
  }
  /* v3: 필드 하단 상태 스트립 (동·남 좌표 | 구역명 | AI모드 | ×1 | 제자리) */
  function updateFieldWood(def) {
    const W = P.World; if (!W || !W.Player) return;
    const fp = $('#fw-pos'); if (fp) fp.textContent = `동: ${Math.floor(W.Player.x / W.TILE)}, 남: ${Math.floor(W.Player.y / W.TILE)}`;
    const fr = $('#fw-region');
    if (fr && def) { fr.textContent = def.name; fr.classList.toggle('wild', !def.safe); }
  }
  function hudTick(dt) {
    hudAcc += dt; if (hudAcc < 0.25) return; hudAcc = 0;
    const g = P.G; if (!g) return;
    const st = M.heroStats(g);
    setHudBar('#hud-hp', g.hp / st.maxHp, M.hpClass(g.hp, st.maxHp));
    setHudBar('#hud-mp', g.mp / st.maxMp, '');
    $('#hud-stones').textContent = g.stones;
    $('#hud-lure').textContent = (g.lureLeft || 0) > 0 ? g.lureLeft : (g.inv.lure || 0);
    const hsc2 = $('#hud-shards'); if (hsc2) hsc2.textContent = g.metalShards || 0;
    updateFieldWood(null);
  }

  /* ---------------- 타이틀 · 슬롯 ---------------- */
  function fmtTime(t) {
    if (!t) return '';
    const d = new Date(t);
    const p = n => String(n).padStart(2, '0');
    return `${d.getMonth() + 1}.${d.getDate()} ${p(d.getHours())}:${p(d.getMinutes())}`;
  }
  function renderSlots() {
    const host = $('#slot-list'); if (!host) return;
    const metas = Save.listSlots();
    host.innerHTML = metas.map(m => {
      if (!m.exists) {
        return `<div class="slot-card empty" data-slot="${m.slot}">
          <span class="sl-no">슬롯 ${m.slot + 1}</span>
          <div class="sl-main"><div class="sl-name">빈 슬롯</div><div class="sl-sub">새 모험을 시작할 수 있어요</div></div>
          <button class="sl-go" data-new="${m.slot}">새로 시작</button>
        </div>`;
      }
      const mapDef = D.MAPS[m.map] || D.MAPS.village;
      return `<div class="slot-card" data-slot="${m.slot}">
        <span class="sl-no">슬롯 ${m.slot + 1}</span>
        <div class="sl-main">
          <div class="sl-name">${esc(m.name)} <em>Lv.${m.lv}${m.rb ? ` · ${m.rb}환생` : ''}</em></div>
          <div class="sl-sub">${mapDef.icon} ${mapDef.name} · 🪨 ${m.stones} · ${fmtTime(m.savedAt)}</div>
        </div>
        <button class="sl-go" data-cont="${m.slot}">이어하기</button>
        <button class="sl-del" data-del="${m.slot}" aria-label="삭제">🗑</button>
      </div>`;
    }).join('');
    $$('[data-cont]', host).forEach(b => b.onclick = () => { if (P.sfx) P.sfx.click(); P.audio.unlock(); if (Save.loadSlot(+b.dataset.cont)) enterField(true); else { toast('저장된 모험을 불러올 수 없어요'); renderSlots(); } });
    $$('[data-new]', host).forEach(b => b.onclick = () => { if (P.sfx) P.sfx.click(); P.audio.unlock(); openCreate(+b.dataset.new); });
    $$('[data-del]', host).forEach(b => b.onclick = async () => {
      const i = +b.dataset.del; const m = Save.slotMeta(i);
      const ok = await confirmSheet({ title: '슬롯을 비울까요?', body: `<b>${esc(m.name)} Lv.${m.lv}</b> 저장을 지워요. 되돌릴 수 없어요.`, ok: '지우기', cancel: '취소', danger: true });
      if (ok) { Save.deleteSlot(i); renderSlots(); toast('슬롯을 비웠어요'); }
    });
  }
  function refreshTitle() {
    renderSlots();
    const any = Save.hasAnySave();
    const btnNew = $('#btn-new'); if (btnNew) btnNew.style.display = any ? 'none' : '';
  }

  /* ---------------- 캐릭터 생성 (10칸 속성 배분) ---------------- */
  const CS = { gender: 'm', starter: null, attr: [0, 0, 0, 0], slot: 0 };
  function attrShapeOk(v) {
    const nz = v.map((n, i) => n > 0 ? i : -1).filter(i => i >= 0);
    if (nz.length > 2) return false;
    if (nz.length === 2) { const d = Math.abs(nz[0] - nz[1]); return d === 1 || d === 3; }
    return true;
  }
  function attrRemaining(v) { return 10 - v.reduce((a, b) => a + b, 0); }
  function canAddAttr(i) {
    const v = CS.attr; if (v[i] >= 10 || attrRemaining(v) <= 0) return false;
    const t = v.slice(); t[i]++; return attrShapeOk(t);
  }
  function openCreate(slot) {
    CS.gender = 'm'; CS.starter = null; CS.attr = [0, 0, 0, 0]; CS.slot = slot == null ? Save.firstEmptySlot() : slot;
    const nm = $('#cr-name'); if (nm) nm.value = '';
    P.app.screen = 'create';
    $('#create').classList.remove('hidden'); $('#title').classList.add('hidden');
    renderStarterGrid(); updateCreateUI();
  }
  function closeCreate() { P.app.screen = 'title'; $('#create').classList.add('hidden'); $('#title').classList.remove('hidden'); renderSlots(); }
  function renderAttrUi() {
    const host = $('#cr-attr'); if (!host) return;
    host.innerHTML = D.EL_ORDER.map((el, i) => {
      const e = D.ELS[el]; const n = CS.attr[i];
      const addOk = canAddAttr(i), subOk = n > 0;
      const locked = !addOk && attrRemaining(CS.attr) > 0; // 더 못 넣는 속성
      let pips = '';
      for (let k = 0; k < 10; k++) pips += `<i class="${k < n ? 'on' : ''}"></i>`;
      return `<div class="at-row ${el} ${locked ? 'locked' : ''}" data-el="${i}">
        <span class="at-name">${e.icon} ${e.name} <small style="font-weight:700;color:#7d6446;font-size:11px">${e.full}</small></span>
        <button class="at-btn" data-m="-1" data-i="${i}" ${subOk ? '' : 'disabled'} aria-label="${e.name} 빼기">−</button>
        <div class="at-pips">${pips}</div>
        <button class="at-btn" data-m="1" data-i="${i}" ${addOk ? '' : 'disabled'} aria-label="${e.name} 더하기">+</button>
        <span class="at-num">${n}</span>
      </div>`;
    }).join('') + `<div class="preset-row" style="margin-top:2px">${D.ATTR_PRESETS.map(p => `<button class="btn btn-ghost sm" data-apreset="${p.id}">${p.name}</button>`).join('')}</div>`;
    $$('.at-btn', host).forEach(b => b.onclick = () => {
      const i = +b.dataset.i, m = +b.dataset.m;
      if (m > 0 && canAddAttr(i)) CS.attr[i]++;
      else if (m < 0 && CS.attr[i] > 0) CS.attr[i]--;
      if (P.sfx) P.sfx.click();
      renderAttrUi(); updateCreateUI();
    });
    $$('[data-apreset]', host).forEach(b => b.onclick = () => {
      const pre = D.ATTR_PRESETS.find(x => x.id === b.dataset.apreset); if (!pre) return;
      CS.attr = pre.attr.slice(); if (P.sfx) P.sfx.click();
      renderAttrUi(); updateCreateUI();
    });
    renderAttrPreview(CS.attr, $('#cr-attr-preview'));
  }
  function renderAttrPreview(v, host) {
    if (!host) return;
    const sum = v.reduce((a, b) => a + b, 0);
    const table = M.attrMulTable(v);
    let best = null, worst = null;
    table.forEach(t => { if (!best || t.mul > best.mul) best = t; if (!worst || t.mul < worst.mul) worst = t; });
    host.innerHTML = `<div class="ap-title"><span>실시간 상성 배율 (공격 기준)</span><span>${M.vecString(v)} <b style="color:${sum === 10 ? '#2f6a2a' : '#b23a22'}">${sum}/10</b></span></div>
      <div class="ap-grid">${table.map(t => `<div class="ap-cell"><small>vs ${D.ELS[t.el].name}</small><b class="${t.mul > 1.02 ? 'hi' : t.mul < 0.98 ? 'lo' : 'mid'}">×${t.mul.toFixed(2)}</b></div>`).join('')}</div>
      <div class="ap-sum">${sum === 10 ? `유리 <b>${D.ELS[best.el].full} ×${best.mul.toFixed(2)}</b> · 불리 <b>${D.ELS[worst.el].full} ×${worst.mul.toFixed(2)}</b> — 지 &gt; 수 &gt; 화 &gt; 풍 &gt; 지` : '10칸을 모두 배분해 주세요 (인접 2속성만 허용)'}</div>`;
  }
  function renderStarterGrid() {
    $('#cr-starters').innerHTML = D.STARTERS.map(id => {
      const sp = D.SPECIES[id];
      const gc = M.growthCalc(id, { hp: 1, atk: 1, def: 1, spd: 1 });
      return `<button class="cr-sp ${CS.starter === id ? 'on' : ''}" data-sp="${id}">
        <img src="${sp.img}" alt="">
        <b>${sp.name}</b>
        <small>${elChip(sp.el)} ${sp.role}</small>
        <small style="font-size:10px">초기치 HP ${sp.base.hp} · 공 ${sp.base.atk} · 방 ${sp.base.def} · 순 ${sp.base.spd}</small>
      </button>`;
    }).join('');
    $$('#cr-starters .cr-sp').forEach(b => b.onclick = () => { CS.starter = b.dataset.sp; if (P.sfx) P.sfx.click(); renderStarterGrid(); updateCreateUI(); });
  }
  function updateCreateUI() {
    $$('#cr-gender .cr-g').forEach(b => b.classList.toggle('on', b.dataset.g === CS.gender));
    const pv = $('#cr-preview');
    if (!CS.starter) pv.innerHTML = '함께할 첫 공룡을 골라 주세요. <b>지·수·화·풍</b> 네 속성 중 하나를 고를 수 있어요.';
    else {
      const sp = D.SPECIES[CS.starter];
      pv.innerHTML = `<b>${sp.name}</b> · ${elChip(sp.el)} ${sp.role}<br>${sp.desc}<br><span class="sk">✨ ${sp.skill.name}</span> <span style="color:#3a5f8a">MP ${sp.skill.mp}</span> — ${sp.skill.desc}`;
    }
    const ok = !!CS.starter && attrRemaining(CS.attr) === 0 && M.validAttr(CS.attr);
    $('#cr-start').disabled = !ok;
    renderAttrUi();
  }
  function startNewGame() {
    const name = ($('#cr-name').value || '').trim().slice(0, 8);
    if (!name) { toast('태초의 아이 이름을 적어주세요'); $('#cr-name').focus(); return; }
    if (!CS.starter) return;
    if (!M.validAttr(CS.attr)) { toast('속성 10칸을 인접 2속성 안에서 모두 배분해 주세요'); return; }
    Save.startNewGame(name, CS.gender, CS.attr.slice(), CS.starter, CS.slot);
    enterField(false);
  }
  function enterField(isContinue) {
    P.app.screen = 'field';
    $('#title').classList.add('hidden'); $('#create').classList.add('hidden'); $('#hud').classList.remove('hidden');
    const g = P.G;
    P.World.enterMap(g.map || 'village', { x: g.x, y: g.y }, { silent: false });
    updateHud(); P.World.drawMiniMap(); P.Battle.syncAutoUi(); P.Battle.syncSpeedUi(); P.Battle.syncHuntUi(); P.Battle.syncAutoAtkUi();
    if (!isContinue) toast(`${g.name}의 모험이 시작됐어요! 바닥을 터치하거나 WASD로 걸어 보세요`);
  }

  /* ---------------- 치유사 / 전체 회복 ---------------- */
  function fullHeal(silent) {
    const g = P.G; const st = M.heroStats(g);
    g.hp = st.maxHp; g.mp = st.maxMp;
    g.party.forEach(d => { const s = M.petStats(d); d.hp = s.maxHp; d.mp = s.maxMp; d.loyalty = Math.min(100, (d.loyalty || 0) + 10); });
    g.box.forEach(d => { const s = M.petStats(d); d.hp = s.maxHp; d.mp = s.maxMp; });
    if (P.sfx) P.sfx.heal();
    const W = P.World;
    W.healBurst(W.Player.x, W.Player.y);
    const bf = (W.objs || []).find(o => o.t === 'bonfire');
    if (bf && Math.hypot(bf.x - W.Player.x, bf.y - W.Player.y) < 300) W.healBurst(bf.x, bf.y);
    Save.autosave(); updateHud();
    toast(silent ? '🔥 모닥불 앞에서 상처가 나았다. 파티 HP·MP 완전 회복!' : '파티의 HP와 MP가 모두 회복됐어요!');
  }
  function openHealer() {
    openSheet((sheet, h) => {
      const g = P.G; const st = M.heroStats(g);
      const hurt = g.hp < st.maxHp || g.mp < st.maxMp || g.party.some(d => { const s = M.petStats(d); return d.hp < s.maxHp || d.mp < s.maxMp; });
      sheet.innerHTML = `<div class="sheet-head"><h3>🔥 치유사 할매</h3><button class="sheet-x" data-x>✕</button></div>
        <div class="sheet-body">
          <div class="dlg-text">"어서 오너라, 태초의 아이야. 모닥불의 불꽃이 상처를 씻어 주지.<br>언제든 여기 와서 <b>힘을 되찾으렴</b>. 공짜란다."</div>
          <div class="hint-card">${hurt ? '지금 파티가 다쳤어요. 불꽃으로 모두 회복할 수 있어요.' : '파티가 모두 건강해요.'}</div>
          <div class="dlg-acts">
            <button class="btn btn-primary btn-xl" data-heal>🔥 치유의 불꽃 받기</button>
            <button class="btn btn-ghost" data-x2>감사해요, 이만 갈게요</button>
          </div>
        </div>`;
      sheet.querySelector('[data-x]').onclick = () => h.close();
      sheet.querySelector('[data-x2]').onclick = () => h.close();
      sheet.querySelector('[data-heal]').onclick = () => { fullHeal(false); h.close(); };
    });
  }

  /* ---------------- 상점 ---------------- */
  function openShop() {
    openSheet((sheet, h) => {
      let tab = 'use';
      const draw = () => {
        const g = P.G;
        const list = tab === 'use' ? D.CONS_ORDER.map(id => D.CONS[id])
          : tab === 'gear' ? D.SHOP_GEAR : D.SHOP_MATS;
        sheet.innerHTML = `<div class="sheet-head"><h3>🧺 만물 상인</h3><span class="stone-chip" style="height:34px">🪨 <b>${g.stones}</b></span><button class="sheet-x" data-x>✕</button></div>
          <div class="sheet-body">
            <div class="tabs">
              <button class="tab ${tab === 'use' ? 'on' : ''}" data-t="use">포획·소모품</button>
              <button class="tab ${tab === 'gear' ? 'on' : ''}" data-t="gear">장비</button>
              <button class="tab ${tab === 'mat' ? 'on' : ''}" data-t="mat">소재</button>
            </div>
            ${list.map(it => {
              const own = tab === 'use' ? (g.inv[it.id] || 0) : tab === 'mat' ? Save.countMat(it.mat, it.grade) : null;
              return `<div class="item-row">
                <div class="item-ic">${it.ic}</div>
                <div class="item-main"><b>${it.name}${own != null ? ` <span class="own-chip">보유 ${own}</span>` : ''}</b><small>${it.desc}</small></div>
                <button class="buy-btn" data-buy="${it.id}" ${g.stones < it.price ? 'disabled' : ''}>🪨 ${it.price}</button>
              </div>`;
            }).join('')}
            <div class="dlg-text" style="font-size:13px;color:#5a452c">"석기는 야생 공룡과 싸워 이기면 얻을 수 있지. 좋은 걸로 골라 가게!"</div>
          </div>`;
        sheet.querySelector('[data-x]').onclick = () => h.close();
        $$('.tab', sheet).forEach(b => b.onclick = () => { tab = b.dataset.t; if (P.sfx) P.sfx.click(); draw(); });
        $$('[data-buy]', sheet).forEach(b => b.onclick = () => {
          const id = b.dataset.buy; const g2 = P.G;
          if (tab === 'use') {
            const it = D.CONS[id]; if (!it || g2.stones < it.price) { if (P.sfx) P.sfx.deny(); return; }
            g2.stones -= it.price; g2.inv[id] = (g2.inv[id] || 0) + 1;
            Save.addStones(0); Save.saveNow(); if (P.sfx) P.sfx.coin(); updateHud(); draw();
            toast(`${it.name}을(를) 샀어요! (보유 ${g2.inv[id]}개)`);
          } else if (tab === 'gear') {
            const it = D.SHOP_GEAR.find(x => x.id === id); if (!it || g2.stones < it.price) { if (P.sfx) P.sfx.deny(); return; }
            g2.stones -= it.price;
            const item = Object.assign({ iid: U.uid(), enh: 0 }, it.item, { name: it.name });
            Save.addItem(item); Save.saveNow(); if (P.sfx) P.sfx.coin(); updateHud(); draw();
            toast(`${it.name}을(를) 샀어요! 장비 탭에서 장착하세요`);
          } else {
            const it = D.SHOP_MATS.find(x => x.id === id); if (!it || g2.stones < it.price) { if (P.sfx) P.sfx.deny(); return; }
            g2.stones -= it.price; Save.addMat(it.mat, it.grade, 1); Save.saveNow();
            if (P.sfx) P.sfx.coin(); updateHud(); draw();
            toast(`${it.name}을(를) 샀어요!`);
          }
        });
      };
      draw();
    });
  }

  /* ---------------- 스탯 (자유 스탯 투자) ---------------- */
  const STAT_DEFS = [
    { k: 'hp', ic: '❤️', name: '체력', eff: 'HP +4' },
    { k: 'atk', ic: '💪', name: '완력', eff: '공격 +1' },
    { k: 'def', ic: '🛡', name: '건강', eff: '방어 +1 (크리티컬 시 무시)' },
    { k: 'spd', ic: '💨', name: '스피드', eff: '순발 +1' }
  ];
  function addStat(k, n) {
    const g = P.G; if (g.statPts < n) return false;
    g.alloc[k] += n; g.statPts -= n;
    if (k === 'hp') g.hp = Math.min(M.heroStats(g).maxHp, g.hp + 4 * n);
    return true;
  }
  function applyStatPreset(pre) {
    const g = P.G; const order = [];
    for (let i = 0; i < 10; i++) for (const k of ['hp', 'atk', 'def', 'spd']) if (pre.alloc[k] > 0) for (let j = 0; j < pre.alloc[k]; j++) order.push(k);
    let i = 0;
    while (g.statPts > 0) { addStat(order[i % order.length], 1); i++; if (i > 5000) break; }
    if (P.sfx) P.sfx.buff();
  }
  /* =====================================================================
     v4.0 캐릭터 상태 시트 (`상태`) — 우드 현판 + 파치먼트 프레임 · 좌측 아바타/탑승 받침대 ·
     우측 기본정보/속성정보/전투정보 탭 · 스탯 프리셋 [1]~[4] 저장/불러오기/적용 · 탑승 보너스 표시
     (v3 테스트 호환: 제목에 '능력치', [data-stat], [data-sp], [data-rb] 유지)
     ===================================================================== */
  function statWeightsFromAlloc(a) {
    const tot = (a.hp || 0) + (a.atk || 0) + (a.def || 0) + (a.spd || 0);
    if (tot <= 0) return { hp: 3, atk: 4, def: 2, spd: 1 };
    const w = {}; let used = 0;
    const keys = ['atk', 'hp', 'def', 'spd'];
    keys.forEach(k => { w[k] = Math.round(a[k] / tot * 10); used += w[k]; });
    w.atk = Math.max(0, w.atk + (10 - used));
    return w;
  }
  function applyPresetWeights(w) {
    const g = P.G; const order = [];
    ['hp', 'atk', 'def', 'spd'].forEach(k => { for (let i = 0; i < (w[k] || 0); i++) order.push(k); });
    if (!order.length) return 0;
    let i = 0, n = 0;
    while (g.statPts > 0 && n < 5000) { addStat(order[i % order.length], 1); i++; n++; }
    if (P.sfx) P.sfx.buff();
    return n;
  }
  function presetEmpty(w) {
    return !w || ((w.hp || 0) + (w.atk || 0) + (w.def || 0) + (w.spd || 0)) <= 0;
  }
  /** v4.1: 스탯 프리셋 전환 — 현재 총 가용 포인트(기존 투자합 + 남은 포인트)를 프리셋 비율로 즉시 재분배
      heroStats · refreshHeroInBattle · updateHud · save 까지 한 번에 갱신 */
  function reallocateToPreset(weights) {
    const g = P.G; if (!g) return { ok: false, reason: '세이브가 없어요' };
    if (presetEmpty(weights)) return { ok: false, reason: '먼저 현재 배분을 저장하거나 추천 빌드를 적용해 주세요' };
    const total = (g.alloc.hp || 0) + (g.alloc.atk || 0) + (g.alloc.def || 0) + (g.alloc.spd || 0) + (g.statPts || 0);
    if (total <= 0) return { ok: false, reason: '재분배할 스탯 포인트가 없어요' };
    const beforeMax = M.heroStats(g).maxHp;
    const order = [];
    ['hp', 'atk', 'def', 'spd'].forEach(k => { for (let i = 0; i < Math.max(0, Math.round(weights[k] || 0)); i++) order.push(k); });
    if (!order.length) return { ok: false, reason: '프리셋 비율이 비어 있어요' };
    const next = { hp: 0, atk: 0, def: 0, spd: 0 };
    for (let i = 0; i < total; i++) next[order[i % order.length]]++;
    g.alloc = next; g.statPts = 0;
    const afterMax = M.heroStats(g).maxHp;
    /* 최대 HP 증가분은 현재 HP에도 반영하고, 줄어들면 상한으로 맞춤 */
    if (afterMax > beforeMax) g.hp = Math.min(afterMax, Math.max(1, (g.hp || afterMax) + (afterMax - beforeMax)));
    else g.hp = Math.max(1, Math.min(g.hp || afterMax, afterMax));
    if (P.BT && P.BT.active && P.Battle && P.Battle.refreshHeroInBattle) P.Battle.refreshHeroInBattle();
    Save.saveNow();
    updateHud();
    return { ok: true, total, alloc: next, maxHp: afterMax };
  }
  /** v4.1: 스탯 초기화 — 투자 포인트(alloc)를 전부 0으로 비우고 g.statPts로 100% 환급 (환생 계승·장비 보너스는 유지) */
  function resetAllocatedStats() {
    const g = P.G; if (!g) return { ok: false };
    const back = (g.alloc.hp || 0) + (g.alloc.atk || 0) + (g.alloc.def || 0) + (g.alloc.spd || 0);
    if (back <= 0) return { ok: false, back: 0 };
    g.alloc = { hp: 0, atk: 0, def: 0, spd: 0 };
    g.statPts = (g.statPts || 0) + back;
    const st = M.heroStats(g);
    if (g.hp > st.maxHp) g.hp = st.maxHp;
    if (g.mp > st.maxMp) g.mp = st.maxMp;
    if (P.BT && P.BT.active && P.Battle && P.Battle.refreshHeroInBattle) P.Battle.refreshHeroInBattle();
    Save.saveNow(); updateHud();
    return { ok: true, back, statPts: g.statPts };
  }
  function openStatus() {
    openSheet((sheet, h) => {
      sheet.classList.add('sheet-v4');
      let rtab = 'info', stab = 'status', pslot = (typeof P.G.activePreset === 'number' ? P.G.activePreset : (Number.isFinite(+P.G.activePreset) ? +P.G.activePreset : 1));
      if (!(pslot >= 1 && pslot <= 4)) pslot = 1;
      const draw = () => {
        const g = P.G; const st = M.heroStats(g); const rbs = D.rbStyle(g.rb); const cap = D.maxHeroLv(g.rb);
        const mb = M.mountBonus(g); const mount = st.mount; const ridePet = mb.pet;
        const totalAlloc = g.alloc.hp + g.alloc.atk + g.alloc.def + g.alloc.spd;
        if (!g.statPresets) g.statPresets = { 1: { hp: 0, atk: 10, def: 0, spd: 0 }, 2: { hp: 0, atk: 7, def: 0, spd: 3 }, 3: { hp: 7, atk: 0, def: 3, spd: 0 }, 4: { hp: 3, atk: 4, def: 2, spd: 1 } };
        const presets = g.statPresets;
        const mv = M.vecString(g.attr);
        const attrBars = [0, 1, 2, 3].map(i => {
          const el = D.EL_ORDER[i]; const e = D.ELS[el];
          return `<div class="elg-row ${el}"><span class="elg-n">${e.name}속성</span><div class="elg-bar"><i style="width:${g.attr[i] * 10}%"></i></div><b>${g.attr[i]}</b></div>`;
        }).join('');
        const rideArt = ridePet
          ? `<div class="cs-ride">${rideStageHtml(ridePet.sp, g.gender === 'f' ? 'assets/hero_f.png' : 'assets/hero_m.png', 1.18, 'cs-ride-pet', 'cs-ride-hero')}<i class="cs-shadow"></i></div><div class="cs-ride-name">🐎 ${D.SPECIES[ridePet.sp].name} · 탑승 Lv.${ridePet.ride}</div>`
          : `<div class="cs-ride none"><img class="cs-ride-hero" src="${g.gender === 'f' ? 'assets/hero_f.png' : 'assets/hero_m.png'}" alt=""><i class="cs-shadow"></i></div><div class="cs-ride-name muted">탑승 펫 없음 — 페트정보 탑승 탭에서 1탭 탑승</div>`;
        let right = '';
        if (stab === 'status') {
          if (rtab === 'info') {
            right = `
              <div class="cs-stats">
                <div class="stat-box"><small>내구력 HP</small><b id="st-hp">${g.hp}/${st.maxHp}</b></div>
                <div class="stat-box"><small>기력 MP</small><b id="st-mp">${g.mp}/${st.maxMp}</b></div>
                <div class="stat-box"><small>공격력</small><b id="st-atk">${st.atk}</b></div>
                <div class="stat-box"><small>방어력</small><b id="st-def">${st.def}</b></div>
                <div class="stat-box"><small>순발력</small><b id="st-spd">${st.spd}</b></div>
                <div class="stat-box"><small>최대 HP</small><b id="st-maxhp">${st.maxHp}</b></div>
              </div>
              <div class="sa-pts"><span>남은 스탯 포인트${(P.BT && P.BT.active) ? ' <b style="color:#b23a22">⚔ 전투 중 — 투자 즉시 반영!</b>' : ''}</span><b id="st-pts">${g.statPts} P</b></div>
              <div class="sa-wrap">
                ${STAT_DEFS.map(s => `<div class="sa-row">
                  <div class="sa-ic">${s.ic}</div>
                  <div class="sa-main"><div class="sa-name">${s.name} <em>${s.eff}</em></div><div class="sa-val">투자 ${g.alloc[s.k] + g.rbStats[s.k]}${g.rbStats[s.k] ? ` <i>(환생 계승 +${g.rbStats[s.k]})</i>` : ''}</div></div>
                  <button class="sa-btn" data-stat="${s.k}" ${g.statPts > 0 ? '' : 'disabled'}>+</button>
                </div>`).join('')}
              </div>
              <div class="cs-preset">
                <span class="cs-preset-l">스탯 프리셋</span>
                ${[1, 2, 3, 4].map(n => `<button class="sp-slot ${pslot === n ? 'on' : ''}" data-pslot="${n}">${n}</button>`).join('')}
                <button class="btn btn-primary sm" data-papply>적용</button>
                <button class="btn btn-ghost sm" data-psave>💾 저장</button>
                <button class="btn btn-ghost sm" data-sreset title="투자한 스탯을 모두 0으로 초기화하고 남은 스탯 포인트로 100% 환급">초기화</button>
                <button class="btn sm auto-toggle ${g.autoStat ? 'btn-primary' : 'btn-ghost'}" data-autostat title="레벨업·환생 후 남은 스탯 포인트를 현재 프리셋 비율대로 자동 분배">${g.autoStat ? '⚡ 자동 분배 ON' : '자동 분배 OFF'}</button>
      </div>
              <div class="cs-preset-desc">[${pslot}] 가중치 — 체 ${presets[pslot].hp} · 완 ${presets[pslot].atk} · 건 ${presets[pslot].def} · 순 ${presets[pslot].spd}</div>
              <div class="preset-row">
                ${D.STAT_PRESETS.map(p => `<button class="btn btn-ghost sm" data-sp="${p.id}" ${g.statPts > 0 ? '' : 'disabled'}>${p.name}</button>`).join('')}
              </div>
              <div class="hint-card">추천 프리셋: ${D.STAT_PRESETS.map(p => `<b>${p.name}</b> — ${p.desc}`).join(' / ')}<br>💡 추천 빌드: ⚡ 올순캐(체1:순3) · ⚔️ 클래식 듀얼(체1:완1.5:순1.5) · 💥 극완 딜러(완2.5:체1:순0.5) · 🛡️ 체건 탱커(체2:건1.5:순0.5) — <b>기능 → 환포계산</b>에서 자세히!<br>⚡ 자동 분배 ON이면 레벨업·환생 후 남은 스탯 포인트가 현재 선택한 프리셋 비율로 자동 100% 분배됩니다.<br>레벨업마다 <b>+3P</b> · <b>건강(방어)</b>은 크리티컬 시 무시 · 경험치 <b>${g.exp}/${g.lv >= cap ? 'MAX' : M.heroExpNeed(g.lv)}</b> · 최대 레벨 <b>Lv.${cap}</b>${g.rb === 6 ? ' (6환생 180)' : ' (0~5환생 150 · 6환생 180)'}</div>`;
          } else if (rtab === 'attr') {
            right = `<div class="cs-attr-title">속성 10칸 — <b>${mv}</b></div>
              <div class="elg-list">${attrBars}</div>
              <div class="attr-preview" id="st-attr-prev"></div>
              <div class="hint-card">10칸 비율 가중 상성: <b>지 &gt; 수 &gt; 화 &gt; 풍 &gt; 지</b> · 유리 ×1.35 · 불리 ×0.75</div>`;
          } else {
            right = `<div class="cs-stats">
                <div class="stat-box"><small>공격력</small><b>${st.atk}</b></div>
                <div class="stat-box"><small>방어력</small><b>${st.def}</b></div>
                <div class="stat-box"><small>순발력</small><b>${st.spd}</b></div>
                <div class="stat-box"><small>전투력</small><b>${Math.round(st.atk * 2 + st.def * 1.5 + st.maxHp * 0.5 + st.spd * 1.2)}</b></div>
              </div>
              <div class="hint-card">⚔ 다굴: 같은 턴 · 같은 적 · 순발력 ±25% 이내 일반 공격 → 합동 공격 (최대 ×1.45)<br>🐎 탑승 중이면 주인공이 탑승 펫과 일체화되어 <b>앞열 중복 출격하지 않고</b>, 피격 시 25%를 탑승 펫이 분산해 줍니다.<br>🎯 자동 포획: <b>기능 → 전투설정 → 페트설정</b>에서 펫 포획 모드를 켜세요.</div>
              <div class="cs-mount-line">탑승 보너스: <b>+ATK ${mount ? mount.atk : 0}</b> · <b>+DEF ${mount ? mount.def : 0}</b> · <b>+SPD ${mount ? mount.spd : 0}</b> · <b>+HP ${mount ? mount.hp : 0}</b></div>`;
          }
        } else if (stab === 'costume') {
          const looks = [['기본', 'none'], ['붉은 깃', 'hue-rotate(-20deg) saturate(1.25)'], ['푸른 깃', 'hue-rotate(160deg) saturate(1.1)'], ['황금 깃', 'hue-rotate(30deg) saturate(1.2) brightness(1.08)']];
          right = `<div class="cs-attr-title">의상 · 모자 색조</div><div class="cs-looks">${looks.map(([n, f]) => `<button class="cs-look ${((g.cfg.look || 'none') === f) ? 'on' : ''}" data-look="${f}"><img src="${g.gender === 'f' ? 'assets/hero_f.png' : 'assets/hero_m.png'}" style="filter:${f}" alt=""><span>${n}</span></button>`).join('')}</div><div class="hint-card">의상 색조는 캐릭터 상태 아바타에 반영됩니다.</div>`;
        } else {
          const on = !!g.flags.wings;
          right = `<div class="cs-attr-title">날개 · 오라</div><div class="barn-actions"><button class="btn ${on ? 'btn-primary' : 'btn-ghost'}" data-wings>${on ? '✨ 날개 ON' : '날개 OFF'}</button></div><div class="hint-card">환생 오라 +${(g.rb || 0) * 3}% · 날개는 장식용입니다.</div>`;
        }
        sheet.innerHTML = `<div class="sheet-head"><h3>👤 캐릭터 상태 <span style="font-size:13px">능력치</span></h3><button class="sheet-x" data-x>✕</button></div>
          <div class="v4-main">
            <div class="v4-content cs-grid">
              <div class="cs-left">
                <div class="cs-idcard">
                  <div class="cs-avatar"><img src="${g.gender === 'f' ? 'assets/hero_f.png' : 'assets/hero_m.png'}" style="filter:${g.cfg.look || 'none'}" alt=""><i class="cs-shadow"></i></div>
                  <div class="cs-idinfo">
                    <div class="cs-nick" style="color:${rbs.color}">❤ ${esc(g.name)} <b class="cs-roman">${rbs.roman || ''}</b></div>
                    <div>출생지 : <b>초원 거점 마을</b></div>
                    <div>레벨 : <b id="st-lv">${g.lv}</b> / ${cap}</div>
                    <div>환생 : <b>${g.rb}</b>${g.rb ? ` · <span style="color:${rbs.color}">${rbs.colorName} ${rbs.roman}</span>` : ''}</div>
                  </div>
                </div>
                <div class="cs-pedestal">${rideArt}</div>
                <div class="cs-mountbox" id="st-mount-bonus" data-mount="${mount ? 1 : 0}">
                  <div class="cs-mb-h">🐎 탑승 보너스 ${mount ? `· Lv.${mount.tier} (기본 ${(mount.pct * 100).toFixed(0)}% + 펫 10%×${mount.tier})` : ''}</div>
                  <div class="cs-mb-grid">
                    <span>+ATK <b id="st-mb-atk">${mount ? mount.atk : 0}</b></span>
                    <span>+DEF <b id="st-mb-def">${mount ? mount.def : 0}</b></span>
                    <span>+SPD <b id="st-mb-spd">${mount ? mount.spd : 0}</b></span>
                    <span>+HP <b id="st-mb-hp">${mount ? mount.hp : 0}</b></span>
                  </div>
                </div>
              </div>
              <div class="cs-right">
                <div class="cs-rtabs">
                  <button class="rtab ${rtab === 'info' ? 'on' : ''}" data-rtab="info">기본정보</button>
                  <button class="rtab ${rtab === 'attr' ? 'on' : ''}" data-rtab="attr">속성정보</button>
                  <button class="rtab ${rtab === 'battle' ? 'on' : ''}" data-rtab="battle">전투정보</button>
                </div>
                <div class="cs-rbody">${right}</div>
                <div class="dlg-acts"><button class="btn btn-ghost" data-rb>🌀 환생 제단</button><button class="btn btn-primary btn-xl" data-x2>확인</button></div>
              </div>
            </div>
            <nav class="v4-side">
              <button class="vs-tab ${stab === 'status' ? 'on' : ''}" data-sidetab="status">상태</button>
              <button class="vs-tab ${stab === 'costume' ? 'on' : ''}" data-sidetab="costume">의상</button>
              <button class="vs-tab ${stab === 'wing' ? 'on' : ''}" data-sidetab="wing">날개</button>
            </nav>
          </div>`;
        if (stab === 'status' && rtab === 'attr') renderAttrPreview(g.attr, sheet.querySelector('#st-attr-prev'));
        const on = (sel, fn) => { const el = sheet.querySelector(sel); if (el) el.onclick = fn; };
        on('[data-x]', () => h.close()); on('[data-x2]', () => h.close());
        on('[data-rb]', () => { h.close(); openFromDock('status', openRebirth); });
        $$('[data-rtab]', sheet).forEach(b => b.onclick = () => { rtab = b.dataset.rtab; if (P.sfx) P.sfx.click(); draw(); });
        $$('[data-sidetab]', sheet).forEach(b => b.onclick = () => { stab = b.dataset.sidetab; if (P.sfx) P.sfx.click(); draw(); });
        const syncHero = () => { if (P.BT && P.BT.active && P.Battle && P.Battle.refreshHeroInBattle) P.Battle.refreshHeroInBattle(); };
        $$('[data-stat]', sheet).forEach(b => b.onclick = () => { if (addStat(b.dataset.stat, 1)) { if (P.sfx) P.sfx.click(); Save.autosave(); syncHero(); updateHud(); draw(); } });
        $$('[data-sp]', sheet).forEach(b => b.onclick = () => { const pre = D.STAT_PRESETS.find(p => p.id === b.dataset.sp); if (!pre) return; applyStatPreset(pre); Save.autosave(); syncHero(); updateHud(); draw(); toast(`${pre.name} 배분 완료!`); });
        $$('[data-pslot]', sheet).forEach(b => b.onclick = () => {
          pslot = +b.dataset.pslot; g.activePreset = pslot;
          /* v4.1: 프리셋 클릭 즉시 전환 — 총 가용 포인트(투자합+남은 포인트)를 해당 비율로 재분배
             단, 아직 한 포인트도 투자하지 않은 새 캐릭터(alloc 합 0)는 슬롯 선택만 하고 [적용]을 기다린다 */
          const w = (g.statPresets || {})[pslot];
          const allocSum = (g.alloc.hp || 0) + (g.alloc.atk || 0) + (g.alloc.def || 0) + (g.alloc.spd || 0);
          if (allocSum <= 0) {
            Save.autosave(); if (P.sfx) P.sfx.click(); draw();
            toast(presetEmpty(w) ? '먼저 현재 배분을 저장하거나 추천 빌드를 적용해 주세요' : `프리셋 [${pslot}] 선택 — [적용]을 누르면 남은 ${g.statPts || 0}P를 이 비율로 배분해요`, 2000);
            return;
          }
          if (presetEmpty(w)) { Save.autosave(); if (P.sfx) P.sfx.deny(); toast('먼저 현재 배분을 저장하거나 추천 빌드를 적용해 주세요'); draw(); return; }
          const res = reallocateToPreset(w);
          if (!res.ok) { if (P.sfx) P.sfx.deny(); toast(res.reason); draw(); return; }
          if (P.sfx) P.sfx.buff();
          toast(`🔄 프리셋 [${pslot}] 전환 — 총 ${res.total}P 재분배! (체${res.alloc.hp}·완${res.alloc.atk}·건${res.alloc.def}·순${res.alloc.spd})`, 2200);
          draw();
        });
        on('[data-autostat]', () => {
          g.autoStat = !g.autoStat; let spent = 0;
          if (g.autoStat) spent = Save.autoSpendStats(g);
          g.activePreset = pslot; Save.autosave(); if (P.sfx) P.sfx.buff(); syncHero(); updateHud(); draw();
          toast(g.autoStat ? `⚡ 레벨업 자동 분배 ON — 프리셋 [${pslot}] 비율로 자동 분배${spent ? ` (남은 ${spent}P 즉시 배분)` : ''}` : '⟲ 레벨업 자동 분배 OFF');
        });
        on('[data-psave]', () => { g.statPresets[pslot] = statWeightsFromAlloc(g.alloc); Save.saveNow(); if (P.sfx) P.sfx.coin(); draw(); toast(`💾 프리셋 [${pslot}]에 현재 배분 저장!`); });
        on('[data-sreset]', async () => {
          const back = (g.alloc.hp || 0) + (g.alloc.atk || 0) + (g.alloc.def || 0) + (g.alloc.spd || 0);
          if (back <= 0) { if (P.sfx) P.sfx.deny(); toast('초기화할 투자 스탯이 없어요'); return; }
          const ok = await confirmSheet({ title: '스탯 초기화', body: `투자한 스탯 <b>${back} P</b>를 모두 0으로 비우고 <b>남은 스탯 포인트</b>로 100% 환급해요.<br>· 체력/완력/건강/스피드 투자 → 0<br>· 환생 계승 스탯·장비 보너스는 그대로 유지` , ok: `초기화 (+${back}P 환급)`, cancel: '취소' });
          if (!ok) return;
          const res = resetAllocatedStats();
          if (!res.ok) return;
          if (P.sfx) P.sfx.buff();
          toast(`스탯 포인트 ${res.back}P가 초기화되었습니다! (남은 포인트 ${res.statPts}P)`, 2400);
          draw();
        });
        on('[data-papply]', () => {
          const w = g.statPresets[pslot]; if (!w) return;
          /* v4.1: [적용]은 남은 포인트가 0이어도 총 투자 포인트를 프리셋 비율로 즉시 재분배 */
          if (presetEmpty(w)) { if (P.sfx) P.sfx.deny(); toast('먼저 현재 배분을 저장하거나 추천 빌드를 적용해 주세요'); return; }
          g.activePreset = pslot;
          const res = reallocateToPreset(w);
          if (!res.ok) { if (P.sfx) P.sfx.deny(); toast(res.reason); return; }
          syncHero(); updateHud(); draw(); toast(`프리셋 [${pslot}] 적용 — 총 ${res.total}P 재분배! (체${res.alloc.hp}·완${res.alloc.atk}·건${res.alloc.def}·순${res.alloc.spd})`, 2200);
        });
        $$('[data-look]', sheet).forEach(b => b.onclick = () => { g.cfg.look = b.dataset.look; Save.autosave(); if (P.sfx) P.sfx.click(); draw(); });
        on('[data-wings]', () => { g.flags.wings = !g.flags.wings; Save.autosave(); if (P.sfx) P.sfx.click(); draw(); });
      };
      draw();
    });
  }

  /* ---------------- 장비 · 가방 ---------------- */
  function itemStatHtml(it) {
    const s = M.itemStats(it);
    const parts = [];
    if (s.atk) parts.push(`공격 +${s.atk}`);
    if (s.def) parts.push(`방어 +${s.def}`);
    if (s.hp) parts.push(`HP +${s.hp}`);
    if (s.spd) parts.push(`순발 +${s.spd}`);
    if (s.mp) parts.push(`MP +${s.mp}`);
    if (s.acc) parts.push(`명중 +${s.acc}%`);
    if (s.eva) parts.push(`회피 +${s.eva}%`);
    return parts.join(' · ');
  }
  function gearCardHtml(it, actionsHtml) {
    const k = D.KINDS[it.kind] || D.KINDS.axe;
    const spell = it.spell ? D.SPELLS[it.spell] : null;
    return `<div class="gear-card">
      <div class="gc-top"><span class="gc-ic">${k.icon}</span><span class="gc-name">${esc(M.itemName(it))} ${gb(it.grade)} <span class="tag">${it.tier}등급</span> ${it.el ? `<span class="el-chip sm ${it.el}">${D.ELS[it.el].name}</span>` : ''}</span></div>
      <div class="gc-stat">${itemStatHtml(it)}</div>
      ${spell ? `<div class="gc-spell">${spell.icon} ${spell.name} (MP ${spell.mp}) — ${spell.desc}</div>` : ''}
      <div class="gc-acts">${actionsHtml || ''}</div>
    </div>`;
  }
  /* =====================================================================
     v4.0 인벤토리 시트 (`아이템`) — 좌측 8장비 슬롯 + 탑승 미리보기 + 재화 카운터
     우측 토템 / 1·2·3번 가방 5×3 그리드 + 정리하기 / 스톤버리기 + 세로 탭(요리/합성)
     (v3 테스트 호환: 제목에 '장비', [data-tocraft] 유지)
     ===================================================================== */
  function openGear() {
    openSheet((sheet, h) => {
      sheet.classList.add('sheet-v4');
      let bag = 1, totem = false;
      const draw = () => {
        const g = P.G; const mb = M.mountBonus(g);
        const ridePet = mb.pet;
        const matCount = (m) => Save.countMat(m, 1);
        const items = g.items || [];
        const bagItems = items.filter(it => (it.bag || 1) === bag);
        const cells = [];
        for (let i = 0; i < D.BAG_SIZE; i++) {
          const it = bagItems[i];
          if (!it) { cells.push('<div class="inv-cell empty"></div>'); continue; }
          const k = D.KINDS[it.kind] || D.KINDS.axe;
          cells.push(`<button class="inv-cell has ${M.gradeClass(it.grade)}" data-equip="${it.iid}" title="${esc(M.itemName(it))} (장착)">
            <span class="ic">${k.icon}</span><span class="nm">${esc(it.name || k.name)}</span>
            ${it.enh ? `<em>+${it.enh}</em>` : ''}<i class="g">${it.grade}</i></button>`);
        }
        const slotHtml = D.SLOT_KEYS.map(slot => {
          const it = g.equip[slot];
          const k = it ? (D.KINDS[it.kind] || D.KINDS.axe) : null;
          return it
            ? `<button class="inv-slot has ${M.gradeClass(it.grade)}" data-unequip="${slot}" title="${esc(M.itemName(it))} (해제)"><span>${k.icon}</span><small>${D.SLOT_NAMES[slot]}</small><em>${it.enh ? '+' + it.enh + ' ' : ''}${it.grade}</em></button>`
            : `<div class="inv-slot empty"><span>${slot === 'weapon' ? '🪓' : slot === 'armor' ? '🦺' : slot === 'helmet' ? '⛑️' : slot === 'charm' ? '🔮' : slot === 'earring' ? '💫' : slot === 'necklace' ? '📿' : slot === 'ring' ? '💍' : '🎗'}</span><small>${D.SLOT_NAMES[slot]}</small></div>`;
        }).join('');
        const totemHtml = `<div class="inv-totem">
            <div class="slot-title">🔮 토템 · 소재</div>
            <div class="mat-grid">${Save.matList().length ? Save.matList().map(m => `<div class="mat-chip">${D.MATS[m.mat].icon} ${D.MATS[m.mat].name} <small>${m.grade}등급</small><b>×${m.count}</b></div>`).join('') : '<div class="dc-empty">소재가 없어요</div>'}</div>
            <div class="slot-title">🧪 소모품</div>
            <div class="mat-grid">${D.CONS_ORDER.filter(id => (g.inv[id] || 0) > 0).map(id => `<div class="mat-chip">${D.CONS[id].ic} ${D.CONS[id].name}<b>×${g.inv[id]}</b></div>`).join('') || '<div class="dc-empty">소모품이 없어요</div>'}</div>
          </div>`;
        sheet.innerHTML = `<div class="sheet-head"><h3>🎒 인벤토리 <span style="font-size:13px">장비</span></h3><button class="btn btn-ghost sm" data-tocraft>🔨 합성</button><span class="stone-chip" style="height:34px">🪨 <b>${g.stones}</b></span><button class="sheet-x" data-x>✕</button></div>
          <div class="v4-main">
            <div class="v4-content inv-grid">
              <div class="inv-left">
                <div class="inv-slots">${slotHtml}</div>
                <div class="inv-ride">
                  ${ridePet
                    ? `<div class="inv-ride-art">${rideStageHtml(ridePet.sp, g.gender === 'f' ? 'assets/hero_f.png' : 'assets/hero_m.png', 1.0, 'pet', 'hero')}<i class="inv-shadow"></i></div><div class="inv-ride-cap">🐎 ${D.SPECIES[ridePet.sp].name} 탑승 중 · Lv.${ridePet.ride}</div>`
                    : `<div class="inv-ride-art"><img class="hero" src="${g.gender === 'f' ? 'assets/hero_f.png' : 'assets/hero_m.png'}" alt=""><i class="inv-shadow"></i></div><div class="inv-ride-cap muted">🐎 탑승 펫 없음</div>`}
                </div>
                <div class="inv-cur">
                  <span>🪨 석기 <b>${g.stones}</b></span>
                  <span>💎 수정 <b>${matCount('aqua')}</b></span>
                  <span>🍖 고기 <b>${g.inv.meat || 0}</b></span>
                  <span>🪶 깃털 <b>${g.inv.warpFeather || 0}</b></span>
                  <span>🫧 진주 <b>${matCount('pearl')}</b></span>
                </div>
              </div>
              <div class="inv-right">
                <div class="inv-rtop">
                  <button class="inv-tab ${totem ? 'on' : ''}" data-totem>토템</button>
                  <div class="inv-bags">
                    ${Array.from({ length: D.BAG_COUNT }, (_, k) => k + 1).map(n => `<button class="inv-tab ${bag === n && !totem ? 'on' : ''}" data-bag="${n}">${n}번 가방 (${items.filter(it => (it.bag || 1) === n).length}/${D.BAG_SIZE})</button>`).join('')}
                  </div>
                  <span class="inv-cap">장비 ${items.length}/${D.BAG_SIZE * D.BAG_COUNT}</span>
                </div>
                ${totem ? totemHtml : `<div class="inv-grid5">${cells.join('')}</div>`}
                <div class="inv-btm">
                  <button class="btn btn-primary" data-organize>정리하기</button>
                  <button class="btn btn-ghost" data-dump>스톤버리기</button>
                </div>
              </div>
            </div>
            <nav class="v4-side">
              <button class="vs-tab on" data-sidetab="bag">가방</button>
              <button class="vs-tab" data-sidetab="cook">요리</button>
              <button class="vs-tab" data-sidetab="craft">합성</button>
            </nav>
          </div>`;
        sheet.querySelector('[data-x]').onclick = () => h.close();
        sheet.querySelector('[data-tocraft]').onclick = () => { h.close(); openFromDock('item', openCraft); };
        $$('[data-equip]', sheet).forEach(b => b.onclick = () => { Save.equipItem(b.dataset.equip); if (P.sfx) P.sfx.click(); updateHud(); draw(); toast('장비를 장착했어요'); });
        $$('[data-unequip]', sheet).forEach(b => b.onclick = () => { Save.unequip(b.dataset.unequip); if (P.sfx) P.sfx.click(); updateHud(); draw(); toast('장비를 해제했어요'); });
        $$('[data-bag]', sheet).forEach(b => b.onclick = () => { bag = +b.dataset.bag; totem = false; if (P.sfx) P.sfx.click(); draw(); });
        sheet.querySelector('[data-totem]').onclick = () => { totem = !totem; if (P.sfx) P.sfx.click(); draw(); };
        $$('[data-sidetab]', sheet).forEach(b => b.onclick = () => {
          const t = b.dataset.sidetab;
          if (t === 'craft') { h.close(); openFromDock('item', openCraft); return; }
          if (t === 'cook') { toast('🍳 요리 기능은 준비 중이에요 (구운 고기는 만물 상점에서!)'); return; }
          if (P.sfx) P.sfx.click();
        });
        sheet.querySelector('[data-organize]').onclick = () => {
          const g2 = P.G;
          g2.items.sort((a, b) => {
            const sa = D.SLOT_KEYS.indexOf(a.slot), sb = D.SLOT_KEYS.indexOf(b.slot);
            if (sa !== sb) return sa - sb;
            const ga = D.GRADE_ORDER.indexOf(a.grade), gb = D.GRADE_ORDER.indexOf(b.grade);
            if (ga !== gb) return ga - gb;
            return (b.tier || 1) - (a.tier || 1);
          });
          g2.items.forEach((it, i) => { it.bag = Math.min(D.BAG_COUNT, Math.floor(i / D.BAG_SIZE) + 1); });
          Save.saveNow(); if (P.sfx) P.sfx.craft(); draw();
          toast(`🧹 가방 정리 완료! 가방 ${D.BAG_COUNT}개(가방당 ${D.BAG_SIZE}칸)에 고르게 담았어요 (${g2.items.length}개)`);
        };
        sheet.querySelector('[data-dump]').onclick = () => {
          const g2 = P.G; let n = 0, stones = 0;
          g2.items = g2.items.filter(it => {
            if (it.grade === 'C' || it.grade === 'B') { n++; stones += it.grade === 'B' ? 60 : 30; return false; }
            return true;
          });
          if (!n) { toast('던질 C·B등급 장비가 없어요'); return; }
          Save.addStones(stones); Save.saveNow(); if (P.sfx) P.sfx.coin(); updateHud(); draw();
          toast(`🪨 스톤버리기 — C·B등급 장비 ${n}개 → 석기 +${stones}`);
        };
      };
      draw();
    });
  }

  /* ---------------- 합성 장인 ---------------- */
  function recipeAvailable(need) { return need.every(([m, n]) => Save.countMat(m, 1) >= n); }
  function doCraft(rec) {
    const g = P.G;
    if (!recipeAvailable(rec.need)) return null;
    const usedGrades = [];
    for (const [m, n] of rec.need) { const u = Save.takeMats(m, n, 1); usedGrades.push(...u); }
    const avg = usedGrades.reduce((a, b) => a + b, 0) / Math.max(1, usedGrades.length);
    const tier = clamp(Math.round(avg), 1, D.MAX_GRADE);
    const grade = M.craftGradeFromAvg(avg);
    const item = { iid: U.uid(), slot: rec.slot, kind: rec.kind, name: rec.name, tier, grade, enh: 0, el: null, spell: rec.spell || null };
    Save.addItem(item); Save.saveNow();
    if (P.sfx) P.sfx.craft();
    return item;
  }
  function openCraft() {
    openSheet((sheet, h) => {
      let tab = 'craft';
      const draw = () => {
        const g = P.G;
        let body = '';
        if (tab === 'craft') {
          body = `<div class="hint-card">소재를 조합해 <b>무기(도끼·창·곤봉·활) · 갑옷(합갑) · 투구(합투) · 부적(정령석)</b>을 만듭니다. 사용한 소재의 <b>평균 등급</b>이 장비 등급과 <b>C~S+ 품질</b>을 결정해요 (보유 최고 등급 소재부터 사용).</div>
            ${D.RECIPES.map(r => {
              const ok = recipeAvailable(r.need);
              return `<div class="recipe-row">
                <div class="item-ic">${r.icon}</div>
                <div class="item-main">
                  <b>${r.name} <span class="tag">${D.SLOT_NAMES[r.slot]}</span>${r.spell ? ` <span class="tag purple">${D.SPELLS[r.spell].icon} ${D.SPELLS[r.spell].name}</span>` : ''}</b>
                  <div class="need">${r.need.map(([m, n]) => `<span class="need-chip ${Save.countMat(m, 1) >= n ? '' : 'lack'}">${D.MATS[m].icon} ${D.MATS[m].name} ${Save.countMat(m, 1)}/${n}</span>`).join('')}</div>
                </div>
                <button class="buy-btn" data-craft="${r.id}" ${ok ? '' : 'disabled'}>합성</button>
              </div>`;
            }).join('')}`;
        } else if (tab === 'enh') {
          const all = [];
          D.SLOT_KEYS.forEach(s => { if (g.equip[s]) all.push({ it: g.equip[s], where: '장착중' }); });
          g.items.forEach(it => all.push({ it, where: '가방' }));
          body = `<div class="hint-card">⚙️ <b>강화</b>: 강철파편 1개 + 석기를 소모해 장비를 <b>+1</b> 강화합니다 (최대 +${D.MAX_ENH}, 강화 1당 능력치 +8%).</div>
            <div class="gear-grid">
              ${all.length ? all.map(({ it, where }) => {
                const cost = 30 * ((it.enh || 0) + 1);
                const steel = Save.countMat('steel', 1);
                const can = (it.enh || 0) < D.MAX_ENH && steel >= 1 && g.stones >= cost;
                return gearCardHtml(it, `<button class="btn btn-primary sm" data-enh="${it.iid}" ${can ? '' : 'disabled'}>⚙️ 강화 +${(it.enh || 0) + 1} (⚙️1 · 🪨${cost})</button>`);
              }).join('') : '<div class="dc-empty">강화할 장비가 없어요</div>'}
            </div>
            <div class="hint-card">보유 강철파편: ${Save.countMat('steel', 1)}개</div>`;
        } else {
          const cores = [['stone', 'earth', '대지(지)'], ['flame', 'fire', '불(화)'], ['aqua', 'water', '물(수)'], ['gale', 'wind', '바람(풍)']];
          const all = [];
          D.SLOT_KEYS.filter(s => s !== 'charm').forEach(s => { if (g.equip[s]) all.push(g.equip[s]); });
          g.items.filter(it => it.slot !== 'charm').forEach(it => all.push(it));
          body = `<div class="hint-card">🔥 <b>속성 부여</b>: 핵 1개(지=돌 / 화=불꽃핵 / 수=물결정 / 풍=바람깃) + 석기 100으로 무기·갑옷에 속성을 깃들입니다.<br>무기는 <b>주인공 공격 속성</b>이 되고, 갑옷은 그 속성 피해를 <b>20% 줄여</b> 줍니다.</div>
            ${all.length ? all.map(it => {
              return `<div class="gear-card">
                <div class="gc-top"><span class="gc-ic">${(D.KINDS[it.kind] || D.KINDS.axe).icon}</span><span class="gc-name">${esc(M.itemName(it))} ${gb(it.grade)} ${it.el ? `<span class="el-chip sm ${it.el}">${D.ELS[it.el].name}</span>` : ''}</span></div>
                <div class="gc-acts">${cores.map(([mat, el, label]) => `<button class="btn btn-ghost sm" data-imbue="${it.iid}" data-el="${el}" ${Save.countMat(mat, 1) >= 1 && g.stones >= 100 ? '' : 'disabled'}>${D.MATS[mat].icon} ${label} (${Save.countMat(mat, 1)})</button>`).join('')}</div>
              </div>`;
            }).join('') : '<div class="dc-empty">속성을 부여할 무기·갑옷이 없어요</div>'}`;
        }
        sheet.innerHTML = `<div class="sheet-head"><h3>🔨 합성 장인</h3><button class="btn btn-ghost sm" data-togear>🪓 가방</button><span class="stone-chip" style="height:34px">🪨 <b>${g.stones}</b></span><button class="sheet-x" data-x>✕</button></div>
          <div class="sheet-body">
            <div class="tabs">
              <button class="tab ${tab === 'craft' ? 'on' : ''}" data-t="craft">합성</button>
              <button class="tab ${tab === 'enh' ? 'on' : ''}" data-t="enh">강화</button>
              <button class="tab ${tab === 'imbue' ? 'on' : ''}" data-t="imbue">속성 부여</button>
            </div>
            ${body}
          </div>`;
        sheet.querySelector('[data-x]').onclick = () => h.close();
        sheet.querySelector('[data-togear]').onclick = () => { h.close(); openFromDock('item', openGear); };
        $$('.tab', sheet).forEach(b => b.onclick = () => { tab = b.dataset.t; if (P.sfx) P.sfx.click(); draw(); });
        $$('[data-craft]', sheet).forEach(b => b.onclick = () => {
          const r = D.RECIPES.find(x => x.id === b.dataset.craft); if (!r) return;
          const it = doCraft(r); if (!it) { if (P.sfx) P.sfx.deny(); return; }
          updateHud(); draw();
          openSheet((s2, h2) => {
            s2.innerHTML = `<div class="sheet-head"><h3>🔨 합성 성공!</h3></div>
              <div class="sheet-body plain">
                <div style="display:flex;justify-content:center;padding:6px 0"><div class="dd-art" style="font-size:52px">${D.KINDS[it.kind].icon}</div></div>
                <div class="gc-head"><b style="font-family:var(--f-title);font-size:22px;color:#5a3d22">${esc(M.itemName(it))}</b> ${gb(it.grade, 'md')} <span class="tag">${it.tier}등급</span></div>
                <div class="stat-grid">
                  <div class="stat-box"><small>공격</small><b>+${M.itemStats(it).atk}</b></div>
                  <div class="stat-box"><small>방어</small><b>+${M.itemStats(it).def}</b></div>
                  <div class="stat-box"><small>HP</small><b>+${M.itemStats(it).hp}</b></div>
                  <div class="stat-box"><small>순발</small><b>+${M.itemStats(it).spd}</b></div>
                </div>
                ${it.spell ? `<div class="dd-skill"><div class="sk-n">${D.SPELLS[it.spell].icon} ${D.SPELLS[it.spell].name}<span>MP ${D.SPELLS[it.spell].mp}</span></div><div class="sk-d">${D.SPELLS[it.spell].desc}</div></div>` : ''}
                <div class="hint-card">가방에 넣어 두었어요. 장비 탭에서 장착하세요!</div>
                <button class="btn btn-primary btn-xl" data-ok>확인</button>
              </div>`;
            s2.querySelector('[data-ok]').onclick = () => h2.close();
          }, { center: true });
        });
        $$('[data-enh]', sheet).forEach(b => b.onclick = () => {
          const g2 = P.G;
          let it = g2.items.find(x => x.iid === b.dataset.enh);
          if (!it) for (const s of D.SLOT_KEYS) if (g2.equip[s] && g2.equip[s].iid === b.dataset.enh) it = g2.equip[s];
          if (!it || (it.enh || 0) >= D.MAX_ENH) return;
          const cost = 30 * ((it.enh || 0) + 1);
          if (Save.countMat('steel', 1) < 1 || g2.stones < cost) { if (P.sfx) P.sfx.deny(); return; }
          Save.takeMats('steel', 1, 1); g2.stones -= cost; it.enh = (it.enh || 0) + 1;
          Save.saveNow(); if (P.sfx) P.sfx.craft(); updateHud(); draw();
          toast(`${M.itemName(it)} 강화 성공! (+${it.enh})`);
        });
        $$('[data-imbue]', sheet).forEach(b => b.onclick = () => {
          const g2 = P.G; const el = b.dataset.el; const mat = el === 'earth' ? 'stone' : el === 'fire' ? 'flame' : el === 'water' ? 'aqua' : 'gale';
          let it = g2.items.find(x => x.iid === b.dataset.imbue);
          if (!it) for (const s of D.SLOT_KEYS) if (g2.equip[s] && g2.equip[s].iid === b.dataset.imbue) it = g2.equip[s];
          if (!it) return;
          if (Save.countMat(mat, 1) < 1 || g2.stones < 100) { if (P.sfx) P.sfx.deny(); return; }
          Save.takeMats(mat, 1, 1); g2.stones -= 100; it.el = el;
          Save.saveNow(); if (P.sfx) P.sfx.spell(); updateHud(); draw();
          toast(`${M.itemName(it)}에 ${D.ELS[el].full} 속성을 부여했어요!`);
        });
      };
      draw();
    });
  }

  /* ---------------- 성장률 계산기 블록 ---------------- */
  function growthBlockHtml(pet) {
    const sp = D.SPECIES[pet.sp];
    const gc = M.growthCalc(pet.sp, pet.roll);
    const keys = [['hp', '체력'], ['atk', '공격'], ['def', '방어'], ['spd', '순발']];
    return `<div class="gc-head"><span style="font-size:12.5px;color:#6f5638;font-weight:800">성장률 등급</span>${gb(gc.grade, 'lg')}<span class="tag">${sp.tier === 3 ? '레이드종' : sp.tier === 2 ? '희귀종' : '일반종'}</span></div>
      <div class="gc-grid">
        ${keys.map(([k, nm]) => `<div class="gc-box"><small>${nm}</small><b>${gc.growth[k].toFixed(2)}</b><div class="gc-g">${gb(gc.letters[k])} ${M.evoName(M.evoStage(pet.lv))} 성장</div><small style="color:#7d6446">초기치 ${gc.init[k]}</small></div>`).join('')}
      </div>
      <div class="gc-total"><span>총성장률 (4항목 합)</span><b>${gc.total.toFixed(2)}</b></div>
      <div class="hint-card" style="font-size:11.5px;padding:7px 10px">성장률 <b>S+</b> ≥ 1.17 · <b>S</b> ≥ 1.09 · <b>A</b> ≥ 1.00 · <b>B</b> ≥ 0.91 · <b>C</b> — 숫자는 레벨당 실성장 계수예요. <b>환생</b>으로 S+에 재도전!</div>`;
  }
  function openCaptureResult(pet, where) {
    return new Promise(resolve => {
      const sp = D.SPECIES[pet.sp];
      let closedByOk = false;
      const handle = openSheet((sheet, h) => {
        sheet.innerHTML = `<div class="sheet-head"><h3>🎉 포획 성공!</h3></div>
          <div class="sheet-body plain">
            <div class="dc-head" style="display:flex;align-items:center;gap:10px;justify-content:center">
              <div class="dd-art ${M.evoStage(pet.lv) === 'ancient' ? 'anc' : M.evoStage(pet.lv) === 'adult' ? 'adu' : ''}" style="width:84px;height:84px">${spImgHtml(pet.sp)}</div>
              <div><div style="font-family:var(--f-title);font-size:21px;color:#5a3d22">${sp.name}</div>
              <div style="display:flex;gap:5px;align-items:center;margin-top:3px">${elChip(sp.el)} <span class="tag">Lv.${pet.lv}</span> <span class="tag">${sp.role}</span></div></div>
            </div>
            <div class="gc-sheet" style="display:flex;flex-direction:column;gap:7px">${growthBlockHtml(pet)}</div>
            <div class="dd-skill"><div class="sk-n">✨ ${sp.skill.name}<span>MP ${sp.skill.mp}</span></div><div class="sk-d">${sp.skill.desc}</div></div>
            <div class="hint-card" style="text-align:center">${where === 'party' ? '🏕 파티에 합류했어요!' : '📦 우리(보관소)에 들어갔어요.'} <b>충성도 ${pet.loyalty}</b></div>
            <button class="btn btn-primary btn-xl" id="cap-ok">확인</button>
          </div>`;
        sheet.querySelector('#cap-ok').onclick = () => { closedByOk = true; h.close('ok'); };
      }, { center: true, dismissible: false, onClose: () => resolve() });
    });
  }

  /* ---------------- 우리지기 · 펫 상세 ---------------- */
  function petCardHtml(pet, extra) {
    const sp = D.SPECIES[pet.sp]; const st = M.petStats(pet);
    const stg = M.evoStage(pet.lv);
    return `<div class="dc" data-id="${pet.id}">
      <div class="dc-art ${stg === 'ancient' ? 'anc' : stg === 'adult' ? 'adu' : ''}">${spImgHtml(pet.sp)}</div>
      <div class="dc-main">
        <div class="dc-name">${esc(sp.name)} <em>Lv.${pet.lv}</em></div>
        <div class="dc-tags">${elChip(sp.el)} ${gb(pet.grade)}${pet.lv >= D.maxPetLv(pet) ? '<span class="tag">MAX</span>' : ''}${pet.rb ? `<span class="tag purple">환생${pet.rb}</span>` : ''}${pet.ride ? `<span class="tag green">탑승${pet.ride}</span>` : ''}${pet.loyalty <= 15 ? '<span class="tag red">💔충성위험</span>' : pet.loyalty <= 65 ? '<span class="tag">충성↓</span>' : ''}</div>
        <div class="bar hp ${M.hpClass(pet.hp, st.maxHp)}" style="height:5px"><i style="width:${clamp(pet.hp / st.maxHp * 100, 0, 100)}%"></i></div>
      </div>
      ${extra || ''}
    </div>`;
  }
  function openKeeper(tab) {
    openSheet((sheet, h) => {
      let cur = tab || 'lineup';
      const draw = () => {
        const g = P.G;
        const inLine = id => g.lineup.some(l => l.t === 'pet' && l.id === id);
        const botInLine = id => g.lineup.some(l => l.t === 'bot' && l.id === id);
        let body = '';
        if (cur === 'lineup') {
          const slotHtml = [0, 1, 2, 3].map(i => {
            const l = g.lineup[i];
            if (!l) return `<div class="bot-row" style="opacity:.55"><div class="bot-art">➕</div><div class="bot-main"><div class="bot-name">빈 출전 슬롯 ${i + 1}</div><div class="bot-desc">아래에서 펫이나 사냥봇을 넣어 주세요</div></div></div>`;
            if (l.t === 'pet') {
              const pet = g.party.find(p => p.id === l.id); if (!pet) return '';
              const sp = D.SPECIES[pet.sp]; const st = M.petStats(pet);
              return `<div class="bot-row"><div class="bot-art">${spImgHtml(pet.sp)}</div>
                <div class="bot-main"><div class="bot-name">${sp.name} <span class="tag">Lv.${pet.lv}</span>${gb(pet.grade)}</div>
                <div class="bot-stat"><span>HP <i>${st.maxHp}</i></span><span>공격 <i>${st.atk}</i></span><span>방어 <i>${st.def}</i></span><span>순발 <i>${st.spd}</i></span></div>
                <div class="bot-desc">충성도 ${pet.loyalty}${g.riding === pet.id ? ' · 🐎 탑승 중' : ''}</div></div>
                <button class="btn btn-ghost sm" data-rmline="${i}">빼기</button></div>`;
            }
            const bd = D.BOT_MAP[l.id]; const st = M.botStats(bd.id, g.lv);
            return `<div class="bot-row on"><div class="bot-art">${bd.emoji}</div>
              <div class="bot-main"><div class="bot-name">${bd.name} <span class="tag">${bd.role}</span> <span class="tag">Lv.${g.lv}</span></div>
              <div class="bot-stat"><span>HP <i>${st.maxHp}</i></span><span>공격 <i>${st.atk}</i></span><span>방어 <i>${st.def}</i></span><span>순발 <i>${st.spd}</i></span></div></div>
              <button class="btn btn-ghost sm" data-rmline="${i}">빼기</button></div>`;
          }).join('');
          body = `<div class="hint-card">출전 슬롯 <b>최대 4</b> (주인공 + 4 = 5vs5). 펫과 AI 사냥봇을 자유롭게 섞어요. <b>순발력</b>이 비슷한 아군이 같은 적을 일반 공격하면 <b>🔥 다굴</b>!</div>
            ${slotHtml}
            <div class="slot-title">파티 펫 (${g.party.length}/${D.PARTY_MAX})</div>
            ${g.party.map(p => `<div class="bot-row"><div class="bot-art">${spImgHtml(p.sp)}</div><div class="bot-main"><div class="bot-name">${D.SPECIES[p.sp].name} <span class="tag">Lv.${p.lv}</span>${gb(p.grade)}</div><div class="bot-stat"><span>순발 <i>${M.petStats(p).spd}</i></span><span>충성 <i>${p.loyalty}</i></span></div></div><button class="btn ${inLine(p.id) ? 'btn-ghost' : 'btn-primary'} sm" data-addpet="${p.id}" ${inLine(p.id) || g.lineup.length >= D.LINEUP_MAX ? 'disabled' : ''}>${inLine(p.id) ? '출전 중' : '출전'}</button></div>`).join('') || '<div class="dc-empty">파티에 펫이 없어요</div>'}
            <div class="slot-title">AI 사냥봇 동료 (최대 4명)</div>
            ${D.BOTS.map(bd => {
              const st = M.botStats(bd.id, g.lv); const on = botInLine(bd.id);
              return `<div class="bot-row ${on ? 'on' : ''}"><div class="bot-art">${bd.emoji}</div><div class="bot-main"><div class="bot-name">${bd.name} <span class="tag">${bd.role}</span></div><div class="bot-desc">${bd.desc} · ✨${bd.skill.name}</div><div class="bot-stat"><span>HP <i>${st.maxHp}</i></span><span>공격 <i>${st.atk}</i></span><span>방어 <i>${st.def}</i></span><span>순발 <i>${st.spd}</i></span></div></div><button class="btn ${on ? 'btn-ghost' : 'btn-primary'} sm" data-addbot="${bd.id}" ${on || g.lineup.length >= D.LINEUP_MAX ? 'disabled' : ''}>${on ? '출전 중' : '합류'}</button></div>`;
            }).join('')}`;
        } else if (cur === 'party') {
          body = `<div class="dino-grid">${g.party.length ? g.party.map(p => petCardHtml(p)).join('') : '<div class="dc-empty">파티가 비어 있어요</div>'}</div>
            <div class="hint-card">펫을 누르면 <b>성장률 계산기 · 충성도 · 탑승 학습 · 환생 · 놓아주기</b>를 할 수 있어요. 우리(보관소) ${g.box.length}/${D.BOX_MAX}</div>`;
        } else {
          body = `<div class="dino-grid">${g.box.length ? g.box.map(p => petCardHtml(p)).join('') : '<div class="dc-empty">우리가 비어 있어요. 야생 공룡을 포획해 보세요!</div>'}</div>
            <div class="hint-card">보관소 ${g.box.length}/${D.BOX_MAX} · 야생 공룡을 올가미로 포획해 채워 보세요.</div>`;
        }
        sheet.innerHTML = `<div class="sheet-head"><h3>🪺 우리지기</h3><button class="sheet-x" data-x>✕</button></div>
          <div class="sheet-body">
            <div class="tabs">
              <button class="tab ${cur === 'lineup' ? 'on' : ''}" data-t="lineup">출전 편성</button>
              <button class="tab ${cur === 'party' ? 'on' : ''}" data-t="party">파티 ${g.party.length}/${D.PARTY_MAX}</button>
              <button class="tab ${cur === 'box' ? 'on' : ''}" data-t="box">우리 ${g.box.length}/${D.BOX_MAX}</button>
            </div>
            ${body}
          </div>`;
        sheet.querySelector('[data-x]').onclick = () => h.close();
        $$('.tab', sheet).forEach(b => b.onclick = () => { cur = b.dataset.t; if (P.sfx) P.sfx.click(); draw(); });
        $$('.dc', sheet).forEach(el => el.onclick = () => { if (P.sfx) P.sfx.click(); openPetDetail(el.dataset.id, () => draw()); });
        $$('[data-rmline]', sheet).forEach(b => b.onclick = () => {
          const i = +b.dataset.rmline; const l = g.lineup[i];
          if (l) { if (l.t === 'pet' && g.riding === l.id) g.riding = null; g.lineup.splice(i, 1); }
          Save.autosave(); if (P.sfx) P.sfx.click(); draw();
        });
        $$('[data-addpet]', sheet).forEach(b => b.onclick = () => {
          if (g.lineup.length >= D.LINEUP_MAX) { toast('출전 슬롯이 가득 찼어요'); return; }
          g.lineup.push({ t: 'pet', id: b.dataset.addpet }); Save.autosave(); if (P.sfx) P.sfx.click(); draw();
        });
        $$('[data-addbot]', sheet).forEach(b => b.onclick = () => {
          if (g.lineup.length >= D.LINEUP_MAX) { toast('출전 슬롯이 가득 찼어요'); return; }
          g.lineup.push({ t: 'bot', id: b.dataset.addbot }); Save.autosave(); if (P.sfx) P.sfx.bot(); draw();
          toast(`${D.BOT_MAP[b.dataset.addbot].name} 합류!`);
        });
      };
      draw();
    });
  }
  function findPet(id) { const g = P.G; return g.party.find(p => p.id === id) || g.box.find(p => p.id === id) || (g.accountBox || []).find(p => p.id === id) || null; }
  function allPets(g) { return (g.party || []).concat(g.box || []); }
  /** v4.1: 펫 위치 판별 — party(파티) / box(우리·창고) / account(계정창고) */
  function petLoc(g, id) {
    if ((g.party || []).some(p => p.id === id)) return 'party';
    if ((g.box || []).some(p => p.id === id)) return 'box';
    if ((g.accountBox || []).some(p => p.id === id)) return 'account';
    return 'none';
  }
  function petRoleBadge(g, pet) {
    if (g.riding === pet.id) return '<span class="pvb ride">탑승</span>';
    if ((g.lineup || []).some(l => l.t === 'pet' && l.id === pet.id)) return '<span class="pvb fight">전투</span>';
    if ((g.accountBox || []).some(p => p.id === pet.id)) return '<span class="pvb rest">계정</span>';
    return '<span class="pvb rest">휴식</span>';
  }
  /** v4.1: 펫 이동 (파티 ↔ 창고(box) ↔ 계정창고(accountBox)) — 예외 처리 포함 */
  function movePetLocation(petId, target) {
    const g = P.G; if (!g) return { ok: false, reason: '세이브가 없어요' };
    if (!Array.isArray(g.accountBox)) g.accountBox = [];
    const pet = findPet(petId); if (!pet) return { ok: false, reason: '펫을 찾을 수 없어요' };
    const from = petLoc(g, petId);
    if (from === target) return { ok: false, reason: '이미 그곳에 있어요' };
    if (target === 'party') {
      if (g.party.length >= D.PARTY_MAX) return { ok: false, reason: `파티는 ${D.PARTY_MAX}마리까지예요 — 파티가 가득 차 못 꺼냈어요` };
    }
    if (target === 'box') {
      if (from === 'party' && g.party.length <= 1) return { ok: false, reason: '파티에는 최소 1마리가 있어야 해요 — 마지막 출격 펫은 보관할 수 없어요' };
      if (g.box.length >= D.BOX_MAX) return { ok: false, reason: `창고가 가득 찼어요 (${g.box.length}/${D.BOX_MAX})` };
    }
    if (target === 'account') {
      if (from === 'party' && g.party.length <= 1) return { ok: false, reason: '파티에는 최소 1마리가 있어야 해요 — 마지막 출격 펫은 보관할 수 없어요' };
      if (g.accountBox.length >= D.ACCOUNT_BOX_MAX) return { ok: false, reason: `계정창고가 가득 찼어요 (${g.accountBox.length}/${D.ACCOUNT_BOX_MAX})` };
    }
    const notes = [];
    /* 탑승 중인 펫이면 자동 탑승 해제 */
    if (g.riding === petId) { g.riding = null; notes.push('🐎 탑승 중이던 펫이라 탑승을 자동 해제했어요'); }
    /* 파티/창고/계정으로 옮길 때 출전 슬롯 정리 */
    if (target !== 'party') {
      const wasLine = (g.lineup || []).some(l => l.t === 'pet' && l.id === petId);
      if (wasLine) {
        g.lineup = g.lineup.filter(l => !(l.t === 'pet' && l.id === petId));
        const restPets = (g.lineup || []).filter(l => l.t === 'pet').length;
        notes.push(restPets ? '출전 슬롯에서 빠졌어요' : '출전 슬롯에서 빠졌어요 — 다른 펫을 출전시켜 주세요');
      }
    }
    if (from === 'party') g.party = g.party.filter(p => p.id !== petId);
    else if (from === 'box') g.box = g.box.filter(p => p.id !== petId);
    else if (from === 'account') g.accountBox = g.accountBox.filter(p => p.id !== petId);
    if (target === 'party') g.party.push(pet);
    else if (target === 'box') g.box.push(pet);
    else if (target === 'account') g.accountBox.push(pet);
    Save.saveNow();
    return { ok: true, from, to: target, notes };
  }
  /** v4.0: 1탭 탑승/해제 — 탑승 학습(ride>0)을 마친 파티 펫을 주인공과 일체화 */
  function toggleRidePet(pet) {
    const g = P.G; const sp = D.SPECIES[pet.sp];
    if (sp.ride === false) { toast(`🚫 ${sp.name}은(는) 탑승할 수 없는 종이에요`); if (P.sfx) P.sfx.deny(); return false; }
    if (g.riding === pet.id) {
      g.riding = null; Save.saveNow(); if (P.sfx) P.sfx.click();
      toast('🐎 탑승을 해제했어요 — 탑승 보너스가 사라집니다'); updateHud(); return true;
    }
    if (!(pet.ride > 0)) { toast('먼저 탑승 학습(Lv.1)이 필요해요 — 탑승 탭에서 학습!'); if (P.sfx) P.sfx.deny(); return false; }
    if (!g.party.some(p => p.id === pet.id)) {
      if (g.party.length >= D.PARTY_MAX) { toast('파티가 가득 차 탑승할 수 없어요'); if (P.sfx) P.sfx.deny(); return false; }
      g.box = g.box.filter(p => p.id !== pet.id); g.party.push(pet);
    }
    if (!(g.lineup || []).some(l => l.t === 'pet' && l.id === pet.id)) {
      if (g.lineup.length >= D.LINEUP_MAX) { toast('출전 슬롯이 가득 차요'); if (P.sfx) P.sfx.deny(); return false; }
      g.lineup.push({ t: 'pet', id: pet.id });
    }
    g.riding = pet.id; Save.saveNow(); if (P.sfx) P.sfx.lvl();
    toast(`🐎 ${sp.name} 탑승! +ATK/DEF/SPD/HP · 이동속도 UP`); updateHud(); return true;
  }
  function openPetDetail(id, onChanged) {
    openSheet((sheet, h) => {
      sheet.classList.add('sheet-v4');
      let curId = id, rtab = 'skill', stab = 'pet', exSlot = 0;
      const draw = () => {
        const g = P.G; const pet = findPet(curId); if (!pet) { h.close(); return; }
        /* v4.1: 전투 중(⚔ bt-pet 버튼) 열면 정보 조회 전용 — 전투 배열을 깨뜨리는 변경만 가드 */
        const inBattle = !!(P.BT && P.BT.active);
        const sp = D.SPECIES[pet.sp]; const st = M.petStats(pet); const stg = M.evoStage(pet.lv);
        const inParty = g.party.some(p => p.id === curId);
        const isRiding = g.riding === curId;
        const nextRide = pet.ride < D.RIDE_STAGES.length ? D.RIDE_STAGES[pet.ride] : null;
        const rideCost = nextRide ? Math.round(nextRide.cost * (g.flags.doc_ride ? 0.7 : 1)) : 0;
        const loy = pet.loyalty;
        const canApple = (g.inv.apple || 0) > 0 && (pet.bonus || 0) < D.MAX_BONUS_FRUIT;
        const canRebirth = pet.lv >= D.maxPetLv(pet) && (pet.rb || 0) < D.MAX_PET_RB;
        const gc = M.growthCalc(pet.sp, pet.roll, pet.lv, pet.caughtLv);
        const corr = M.petCorrections(pet);
        const cplv = pet.caughtLv || 1;
        const caughtBadge = cplv <= 1 ? '<span class="pvb baby">★ 1렙 육성</span>' : `<span class="pvb wild">야생 포획 · Lv.${cplv}</span>`;
        const exList = M.normExtraSkills(pet.extraSkills);
        const nextExp = pet.lv >= D.maxPetLv(pet) ? 'MAX' : M.petExpNeed(pet.lv);
        const fam = D.FAMILIES[sp.family || 'classic'] || D.FAMILIES.classic;
        const loc = petLoc(g, curId);
        const stoneN = P.Raid ? P.Raid.stoneCount(g) : 0;
        const canAwaken = stoneN > 0 && (pet.awaken || 0) < D.MAX_AWAKEN;
        const pets = stab === 'storage' ? (g.box || []) : stab === 'account' ? (g.accountBox || []) : allPets(g);
        /* v4.2.3: 목록 상단에 정확한 보관 칸수 표시 (우리 100칸 · 계정창고 100칸) */
        const listHead = stab === 'storage' ? `<div class="pv-sub">📦 창고 ${(g.box || []).length}/${D.BOX_MAX}</div>`
          : stab === 'account' ? `<div class="pv-sub">🗄 계정창고 ${(g.accountBox || []).length}/${D.ACCOUNT_BOX_MAX}</div>`
          : `<div class="pv-sub">🐾 파티 ${g.party.length}/${D.PARTY_MAX} · 우리 ${g.box.length}/${D.BOX_MAX}</div>`;
        const listHtml = pets.map(p => {
          const psp = D.SPECIES[p.sp]; const pst = M.petStats(p);
          return `<button class="pv-card ${p.id === curId ? 'on' : ''}" data-pid="${p.id}">
            <div class="pv-card-top">${petRoleBadge(g, p)} <b>${esc(psp.name)}</b> <span class="pv-card-no ${p.loyalty <= 65 ? 'no' : ''}">NO</span></div>
            <div class="pv-card-mid"><span>Lv ${p.lv}</span><span class="hp">HP ${p.hp}/${pst.maxHp}</span>${gb(p.grade)}</div>
          </button>`;
        }).join('') || '<div class="dc-empty">표시할 펫이 없어요</div>';
        const attr = sp.attr || M.vecFromEl(sp.el);
        const attrSegs = [0, 1, 2, 3].map(i => { const n = attr[i] || 0; return n ? `<i class="${D.EL_ORDER[i]}" style="flex:${n}">${n >= 3 ? n : ''}</i>` : ''; }).join('');
        const skillHtml = `<div class="pv-skill"><div class="sk-n">✨ ${sp.skill.name}<span>MP ${sp.skill.mp}</span></div><div class="sk-d">${sp.skill.desc}</div></div>
          <div class="pv-skill-meta">${elChip(sp.el)} ${sp.role} · ${fam.icon} ${fam.name}</div>
          <div class="pv-extra">
            <div class="pv-extra-head">🏷 공용 습득 스킬 슬롯 <small>${exList.length}/${D.EXTRA_SKILL_SLOTS} · 슬롯을 클릭하고 스킬을 누르면 1탭 교체!</small></div>
            <div class="ex-slots">${[0, 1].map(k => `<button class="ex-slot ${exSlot === k ? 'sel' : ''} ${exList[k] ? '' : 'empty'}" data-exslot="${k}"><em>슬롯 ${k + 1}</em><b>${exList[k] ? esc(exList[k]) : '비어 있음'}</b></button>`).join('')}</div>
            <div class="ex-list">${D.COMMON_SKILL_ORDER.map(nm => {
              const cs = D.COMMON_SKILLS[nm]; const at = exList.indexOf(nm);
              return `<button class="ex-card ${at >= 0 ? 'on' : ''}" data-exsk="${esc(nm)}">
                <div class="ex-n">${cs.icon} ${esc(nm)} <em>MP ${cs.mp}</em>${at >= 0 ? `<span class="tag green">슬롯 ${at + 1}</span>` : ''}</div>
                <div class="ex-d">${esc(cs.desc)}</div></button>`;
            }).join('')}</div>
            <div class="hint-card">💡 장착한 공용 스킬은 전투의 <b>펫 명령 창</b>과 <b>기능 → 전투설정 → 펫의 행동</b> 드롭다운에 자동으로 연동돼요.</div>
          </div>
          <div class="pv-paw">🐾</div>`;
        const corrHtml = `<div class="pv-corr-grid">
            <span>명중 <b>+${corr.hit}%</b></span><span>회피 <b>+${corr.eva}%</b></span>
            <span>반격 <b>+${corr.counter}%</b></span><span>치명 <b>+${corr.crit}%</b></span>
          </div>
          <div class="hint-card">보정 수치는 순발력·방어력·공격력에서 환산됩니다.<br>${cplv <= 1 ? '<b>★ 1렙 육성</b>: 초기치 100% + 성장률 100% 온전 반영!' : `<b>야생 포획</b>: 성장률 ×${gc.wildMul.toFixed(2)} 패널티 — Lv.1부터 키운 펫이 더 강해요!`}</div>
          ${gc.evoAdd ? `<div class="hint-card">✦ 진화 성장 보너스 <b>+${gc.evoAdd.toFixed(2)}</b> (Lv.30/Lv.60) 반영 중!</div>` : ''}
          <div class="pv-paw">🐾</div>`;
        const rideHtml = `<div class="pv-ride-box">
            <div class="hint-card">탑승 시 필드 이동속도 UP + 주인공 <b>+ATK/+DEF/+SPD/+HP</b> (기본 4%×단계 + 탑승 펫 스탯 10%×단계).<br>탑승 중인 펫은 전투에서 <b>주인공과 일체화</b>되어 앞열에 중복 출전하지 않고, 주인공 피격의 25%를 대신 나눠 받습니다.</div>
            <div class="pv-ride-now">${isRiding ? `🐎 <b>${esc(sp.name)}</b> 탑승 중 (Lv.${pet.ride})` : '현재 탑승하지 않음'}</div>
            <button class="btn ${isRiding ? 'btn-ghost' : 'btn-primary'} btn-xl" data-ride-toggle ${inBattle ? 'disabled' : ''}>${isRiding ? '🚫 탑승 해제' : (pet.ride > 0 ? '🐎 1탭 탑승' : '탑승 학습 필요')}</button>
            <div class="hint-card">${nextRide ? `다음 학습: <b>${nextRide.name}</b> — Lv.${nextRide.lv} 이상 · 🪨 ${rideCost}${g.flags.doc_ride ? ' (희귀 탑승 문서 -30%)' : ''}` : '최고 단계 탑승 완료!'}${sp.ride === false ? '<br>🚫 <b>이 종은 탑승할 수 없어요</b> (탑승 가능 종: 만모·고르곤·맹수·장경룡·사방신수·오형제 진화/합성 등).' : ''}</div>
            <div class="barn-actions">
              <button class="btn btn-primary" data-act="ridelearn" ${(!inBattle && sp.ride !== false && nextRide && pet.lv >= nextRide.lv && g.stones >= rideCost) ? '' : 'disabled'}>${sp.ride === false ? '🚫 탑승 불가 종' : (nextRide ? `탑승 학습 Lv.${pet.ride + 1} (🪨 ${rideCost})` : '탑승 MAX')}</button>
              <button class="btn btn-ghost" data-act="move" ${inBattle ? 'disabled' : ''}>${inParty ? '📦 우리로 보내기' : '🏕 파티에 넣기'}</button>
            </div>
          </div>`;
        const effectHtml = `<div class="hint-card">${sp.tint ? '이 펫은 색조 변형 이펙트가 적용돼 있어요.' : '기본 색감 이펙트.'}<br>진화: ${M.evoName(stg)} (Lv.${pet.lv}) · ${pet.rb ? `반로환동 ${pet.rb}회` : '반로환동 0회'}</div>
          <div class="pv-evo-list"><span class="${stg === 'baby' ? 'on' : ''}">아기 Lv.1~29</span><span class="${stg === 'adult' ? 'on' : ''}">성체 Lv.30~59</span><span class="${stg === 'ancient' ? 'on' : ''}">고대종 Lv.60+</span></div>
          ${sp.evoGrowth ? `<div class="hint-card">✦ 이 계열은 진화 시 성장률이 <b>+${(sp.evoGrowth[0] + sp.evoGrowth[1]).toFixed(2)}</b> 오릅니다 (Lv.30 +${sp.evoGrowth[0]} / Lv.60 +${sp.evoGrowth[1]}).</div>` : ''}`;
        let rbody = rtab === 'skill' ? skillHtml : corrHtml; if (stab === 'effect') rbody = effectHtml; else if (stab === 'ride') rbody = rideHtml;
        sheet.innerHTML = `<div class="sheet-head"><h3>🐾 펫정보 <span style="font-size:13px">${esc(sp.name)} Lv.${pet.lv}</span> ${gb(pet.grade, 'md')}</h3><button class="sheet-x" data-x>✕</button></div>
          <div class="v4-main">
            <div class="v4-content pv-grid">
              <div class="pv-left${(pets.length + (stab === 'account' ? (g.box || []).length + 1 : 1)) > 4 ? ' scroll' : ''}">${listHead}${listHtml}${stab === 'account' ? `<div class="pv-sub">📦 우리 창고에서 옮기기 (${g.box.length}/${D.BOX_MAX})</div>${(g.box || []).map(p => { const psp = D.SPECIES[p.sp]; return `<button class="pv-card acc-src" data-accfrom="${p.id}"><div class="pv-card-top"><b>${esc(psp.name)}</b></div><div class="pv-card-mid"><span>Lv ${p.lv}</span>${gb(p.grade)}</div></button>`; }).join('') || '<div class="dc-empty">창고에 펫이 없어요</div>'}` : ''}</div>
              <div class="pv-center">
                <div class="pv-namebar"><img src="${sp.img}" class="mini ${sp.tint ? 'tinted' : ''}" style="--tint:${sp.tint || 'none'}" alt=""> <b>${esc(sp.name)}</b>${isRiding ? '<span class="pv-lock">🔒🐎</span>' : ''}</div>
                <div class="pv-portrait ${stg}"><img src="${sp.img}" class="${sp.tint ? 'tinted' : ''}" style="--tint:${sp.tint || 'none'}" alt=""><i class="pv-shadow"></i></div>
                <div class="pv-badges">${caughtBadge} ${elChip(sp.el)} <span class="tag">${sp.role}</span>${pet.rb ? `<span class="tag purple">반로환동 ${pet.rb}회</span>` : ''}${pet.awaken ? `<span class="tag gold">✦ 각성 ${pet.awaken}/${D.MAX_AWAKEN}</span>` : ''}${isRiding ? '<span class="tag green">🐎 탑승 중</span>' : ''}${loc === 'box' ? '<span class="tag">📦 창고</span>' : loc === 'account' ? '<span class="tag">🗄 계정창고</span>' : ''}</div>
                <div class="pv-stats">
                  <div class="pvs-row"><span>경험치</span><b>${pet.exp || 0}</b></div>
                  <div class="pvs-row"><span>NEXT</span><b>${nextExp}</b></div>
                  <div class="pvs-row"><span>내구력</span><b>${pet.hp}/${st.maxHp}</b></div>
                  <div class="pvs-row"><span>공격력</span><b>${st.atk}</b></div>
                  <div class="pvs-row"><span>방어력</span><b>${st.def}</b></div>
                  <div class="pvs-row"><span>순발력</span><b>${st.spd}</b></div>
                  <div class="pvs-row"><span>충성도</span><b class="${loy <= 65 ? 'low' : ''}">${loy}</b><button class="pvs-plus" data-act="feed" ${(g.inv.loyaltyFeed || 0) > 0 && loy < 100 ? '' : 'disabled'}>+</button></div>
                </div>
                <div class="pv-corr"><span>명중 +${corr.hit}%</span><span>회피 +${corr.eva}%</span><span>반격 +${corr.counter}%</span><span>치명 +${corr.crit}%</span></div>
                <div class="pv-attrbar">${attrSegs}</div>
                <div class="pv-table">
                  <div class="pvt-row head"><span>레벨</span><span>내구력</span><span>공격력</span><span>방어력</span><span>순발력</span></div>
                  <div class="pvt-row"><span>초기치</span><span>${gc.init.hp}</span><span>${gc.init.atk}</span><span>${gc.init.def}</span><span>${gc.init.spd}</span></div>
                  <div class="pvt-row"><span>성장률</span><span>${gc.effGrowth.hp.toFixed(2)}</span><span>${gc.effGrowth.atk.toFixed(2)}</span><span>${gc.effGrowth.def.toFixed(2)}</span><span>${gc.effGrowth.spd.toFixed(2)}</span></div>
                  <div class="pvt-row"><span>등급</span><span>${gb(gc.letters.hp)}</span><span>${gb(gc.letters.atk)}</span><span>${gb(gc.letters.def)}</span><span>${gb(gc.letters.spd)}</span></div>
                  <div class="pvt-row total"><span>총성장률</span><b>${gc.totalEff.toFixed(2)}</b>${gc.wildMul < 1 ? `<em>×${gc.wildMul.toFixed(2)}</em>` : (gc.evoAdd ? `<em>진화 +${gc.evoAdd.toFixed(2)}</em>` : '')}<span class="pvt-power">전투력 <b>${M.combatPower(pet)}</b></span></div>
                  <div class="pvt-row grade"><span>성장률 등급</span>${gb(gc.grade, 'md')}<em>${cplv <= 1 ? '★ 1렙 육성 100%' : '야생 포획 ×' + gc.wildMul.toFixed(2)}</em></div>
                </div>
                <div class="pv-actions">
                  ${loc === 'party' ? `<button class="btn btn-primary sm" data-act="toBox" ${inBattle ? 'disabled' : ''}>📦 창고로 보관</button>` : ''}
                  ${loc === 'box' ? `<button class="btn btn-primary sm" data-act="toParty" ${inBattle ? 'disabled' : ''}>🏕 파티로 꺼내기</button><button class="btn btn-ghost sm" data-act="toAccount" ${inBattle ? 'disabled' : ''}>🗄 계정창고로</button>` : ''}
                  ${loc === 'account' ? `<button class="btn btn-primary sm" data-act="toBoxFromAcc" ${inBattle ? 'disabled' : ''}>📦 우리 창고로 꺼내기</button>` : ''}
                  <button class="btn btn-ghost sm" data-act="awaken" ${canAwaken ? '' : 'disabled'}>✦ 각성 (각성석 ${stoneN})</button>
                  <button class="btn btn-ghost sm" data-act="reset" ${(pet.bonus || 0) > 0 ? '' : 'disabled'}>초기화</button>
                  <button class="btn btn-ghost sm" data-act="release" ${inBattle ? 'disabled' : ''}>버리기</button>
                  <button class="btn btn-ghost sm" data-act="apple" ${canApple ? '' : 'disabled'}>🍎 성장 열매 (${g.inv.apple || 0})</button>
                  <button class="btn btn-ghost sm" data-act="rebirth" ${(!inBattle && canRebirth && g.stones >= D.PET_REBIRTH_COST) ? '' : 'disabled'}>🌀 펫 환생 (🪨 ${D.PET_REBIRTH_COST})</button>
                </div>
                ${inBattle ? '<div class="hint-card" style="margin-top:4px">⚔ <b>전투 중 정보 조회 모드</b> — 출격 교체·창고 이동·버리기·탑승·환생은 <b>전투 종료 후</b> 가능해요. (공용 스킬 교체·각성·능력치 확인은 가능)</div>' : ''}
              </div>
              <div class="pv-right">
                <div class="pv-rtabs">
                  <button class="rtab ${rtab === 'skill' ? 'on' : ''}" data-prtab="skill">페트의 기술</button>
                  <button class="rtab ${rtab === 'corr' ? 'on' : ''}" data-prtab="corr">보정 수치</button>
                </div>
                <div class="pv-rbody">${rbody}</div>
              </div>
            </div>
            <nav class="v4-side">
              <button class="vs-tab ${stab === 'pet' ? 'on' : ''}" data-sidetab="pet">페트</button>
              <button class="vs-tab ${stab === 'effect' ? 'on' : ''}" data-sidetab="effect">이펙트</button>
              <button class="vs-tab ${stab === 'ride' ? 'on' : ''}" data-sidetab="ride">탑승</button>
              <button class="vs-tab ${stab === 'storage' ? 'on' : ''}" data-sidetab="storage">창고</button>
              <button class="vs-tab" data-sidetab="account">계정창고</button>
            </nav>
          </div>`;
        sheet.querySelector('[data-x]').onclick = () => h.close();
        $$('[data-pid]', sheet).forEach(b => b.onclick = () => { curId = b.dataset.pid; if (P.sfx) P.sfx.click(); draw(); });
        $$('[data-rtab], [data-prtab]', sheet).forEach(b => b.onclick = () => { rtab = b.dataset.rtab || b.dataset.prtab; if (P.sfx) P.sfx.click(); draw(); });
        $$('[data-sidetab]', sheet).forEach(b => b.onclick = () => {
          const t = b.dataset.sidetab;
          if (t === 'account' && !Array.isArray(P.G.accountBox)) P.G.accountBox = [];
          if (t !== stab) {
            stab = t;
            /* 탭의 목록에 현재 펫이 없으면 첫 번째 펫으로 자동 선택 */
            const arr = t === 'storage' ? (P.G.box || []) : t === 'account' ? (P.G.accountBox || []) : null;
            if (arr && arr.length && !arr.some(p => p.id === curId)) curId = arr[0].id;
          }
          if (P.sfx) P.sfx.click(); draw();
        });
        $$('[data-accfrom]', sheet).forEach(b => b.onclick = () => { curId = b.dataset.accfrom; if (P.sfx) P.sfx.click(); draw(); });
        /* v4.1: 공용 습득 스킬 슬롯 — 슬롯 선택 후 스킬 클릭 1탭 장착/교체 */
        $$('[data-exslot]', sheet).forEach(b => b.onclick = () => { exSlot = +b.dataset.exslot; if (P.sfx) P.sfx.click(); draw(); });
        $$('[data-exsk]', sheet).forEach(b => b.onclick = () => {
          const nm = b.dataset.exsk; if (!D.COMMON_SKILLS[nm]) return;
          const p2 = findPet(curId); if (!p2) return;
          const arr = [null, null];
          M.normExtraSkills(p2.extraSkills).forEach((n, i) => { if (i < D.EXTRA_SKILL_SLOTS) arr[i] = n; });
          if (arr[exSlot] === nm) arr[exSlot] = null; /* 같은 슬롯 재클릭 → 해제 */
          else { const other = arr.indexOf(nm); if (other >= 0) arr[other] = arr[exSlot]; arr[exSlot] = nm; }
          const outEx = []; arr.forEach(v => { if (v && outEx.indexOf(v) < 0 && D.COMMON_SKILLS[v]) outEx.push(v); });
          p2.extraSkills = outEx;
          Save.saveNow(); if (P.sfx) P.sfx.buff();
          toast(`🏷 ${D.SPECIES[p2.sp].name} 공용 슬롯: ${outEx.length ? outEx.join(' / ') : '비어 있음'}`, 2200);
          draw(); if (onChanged) onChanged();
        });
        const rt = sheet.querySelector('[data-ride-toggle]');
        if (rt) rt.onclick = () => { if (inBattle) { if (P.sfx) P.sfx.deny(); toast('⚔ 전투 중에는 전투 종료 후 가능해요'); return; } if (toggleRidePet(pet)) { draw(); if (onChanged) onChanged(); } };
        $$('[data-act]', sheet).forEach(b => b.onclick = async () => {
          const act = b.dataset.act; const g2 = P.G; const pet2 = findPet(curId); if (!pet2) return;
          /* v4.1: 전투 중 전투 배열을 바꾸는 동작 가드 */
          if ((P.BT && P.BT.active) && ['toBox', 'toParty', 'toAccount', 'toBoxFromAcc', 'move', 'release', 'rebirth', 'ridelearn'].indexOf(act) >= 0) {
            if (P.sfx) P.sfx.deny(); toast('⚔ 전투 중에는 전투 종료 후 가능해요'); return;
          }
          const sp2 = D.SPECIES[pet2.sp];
          const inP2 = g2.party.some(p => p.id === curId);
          if (act === 'feed') {
            if ((g2.inv.loyaltyFeed || 0) <= 0) return;
            g2.inv.loyaltyFeed--; pet2.loyalty = Math.min(100, pet2.loyalty + 20);
            Save.saveNow(); if (P.sfx) P.sfx.eat(); toast(`${sp2.name} 충성도 +20 (${pet2.loyalty})`); draw(); if (onChanged) onChanged();
          } else if (act === 'apple') {
            if ((g2.inv.apple || 0) <= 0 || (pet2.bonus || 0) >= D.MAX_BONUS_FRUIT) return;
            g2.inv.apple--; pet2.bonus = (pet2.bonus || 0) + 1;
            Save.saveNow(); if (P.sfx) P.sfx.eat(); toast(`${sp2.name} 성장 보정 +4%! (${pet2.bonus}/${D.MAX_BONUS_FRUIT})`); draw();
          } else if (act === 'reset') {
            if ((pet2.bonus || 0) <= 0) return;
            pet2.bonus = 0; Save.saveNow(); if (P.sfx) P.sfx.click(); toast(`${sp2.name} 성장 보정을 초기화했어요`); draw();
          } else if (act === 'ridelearn') {
            if (sp2.ride === false) { if (P.sfx) P.sfx.deny(); toast(`🚫 ${sp2.name}은(는) 탑승할 수 없는 종이에요`); return; }
            const nr = D.RIDE_STAGES[pet2.ride]; if (!nr) return;
            const cost = Math.round(nr.cost * (g2.flags.doc_ride ? 0.7 : 1));
            if (pet2.lv < nr.lv || g2.stones < cost) { if (P.sfx) P.sfx.deny(); return; }
            g2.stones -= cost; pet2.ride++; Save.saveNow(); if (P.sfx) P.sfx.lvl(); updateHud();
            toast(`${sp2.name} ${nr.name} 학습 완료! 이제 1탭 탑승할 수 있어요`); draw();
          } else if (act === 'rebirth') {
            if (pet2.lv < D.maxPetLv(pet2) || (pet2.rb || 0) >= D.MAX_PET_RB || g2.stones < D.PET_REBIRTH_COST) return;
            const ok = await confirmSheet({ title: '펫 환생 (반로환동)', body: `<b>${sp2.name} ${pet2.grade}</b>을(를) 환생시켜 Lv.1부터 다시 키워요.<br>· <b>부모 성장률 계승</b> — 각 성장 계수가 0~+0.15 상승 재추첨 (절대 하락 없음)<br>· <b>S+</b> 등급에 재도전 · 충성도 70 · 반로환동 칭호<br>· 🪨 ${D.PET_REBIRTH_COST} 소모 · 되돌릴 수 없어요.`, ok: '환생시키기', cancel: '취소', danger: true });
            if (!ok) return;
            g2.stones -= D.PET_REBIRTH_COST;
            const idxP = g2.party.findIndex(x => x.id === curId); const idxB = g2.box.findIndex(x => x.id === curId);
            const reborn = M.petRebirth(pet2);
            if (idxP >= 0) g2.party[idxP] = reborn; else g2.box[idxB] = reborn;
            Save.saveNow(); if (P.sfx) P.sfx.rebirth(); updateHud();
            openCaptureResult(reborn, idxP >= 0 ? 'party' : 'box');
            draw(); if (onChanged) onChanged();
          } else if (act === 'toBox' || act === 'toParty' || act === 'toAccount' || act === 'toBoxFromAcc') {
            const target = act === 'toBox' ? 'box' : act === 'toParty' ? 'party' : act === 'toAccount' ? 'account' : 'box';
            const res = movePetLocation(curId, target);
            if (!res.ok) { if (P.sfx) P.sfx.deny(); toast(res.reason || '이동할 수 없어요'); return; }
            if (P.sfx) P.sfx.click();
            const destTxt = target === 'box' ? `📦 창고 (${g2.box.length}/${D.BOX_MAX})` : target === 'party' ? `🏕 파티 (${g2.party.length}/${D.PARTY_MAX})` : `🗄 계정창고 (${(g2.accountBox || []).length}/${D.ACCOUNT_BOX_MAX})`;
            toast(`${sp2.name} → ${destTxt}${res.notes.length ? ' · ' + res.notes.join(' · ') : ''}`, 2600);
            updateHud(); draw(); if (onChanged) onChanged();
          } else if (act === 'awaken') {
            const res = P.Raid ? P.Raid.awakenPet(g2, pet2) : { ok: false, error: '레이드를 이용할 수 없어요' };
            if (!res.ok) { if (P.sfx) P.sfx.deny(); toast(res.error || '각성할 수 없어요'); return; }
            if (P.sfx) P.sfx.buff();
            const stAw = M.petStats(pet2);
            pet2.hp = Math.min(stAw.maxHp, Math.max(pet2.hp || 0, stAw.maxHp));
            toast(`✦ ${sp2.name} 각성 ${res.awaken}/${D.MAX_AWAKEN}! (${res.stoneName} 사용 · 스탯 +3%)`, 2400);
            draw(); if (onChanged) onChanged();
          } else if (act === 'move') {
            /* 탑승 탭의 버튼도 같은 이동 로직 사용 */
            const to = inP2 ? 'box' : 'party';
            const res = movePetLocation(curId, to);
            if (!res.ok) { if (P.sfx) P.sfx.deny(); toast(res.reason || '이동할 수 없어요'); return; }
            if (P.sfx) P.sfx.click();
            toast(`${sp2.name} → ${to === 'box' ? `📦 창고 (${g2.box.length}/${D.BOX_MAX})` : `🏕 파티 (${g2.party.length}/${D.PARTY_MAX})`}${res.notes.length ? ' · ' + res.notes.join(' · ') : ''}`, 2600);
            updateHud(); draw(); if (onChanged) onChanged(); 
          } else if (act === 'move_old_unused') {
            if (inP2) {
              if (g2.party.length <= 1) { toast('파티에는 최소 1마리가 있어야 해요'); return; }
              g2.party = g2.party.filter(x => x.id !== curId); g2.box.push(pet2);
              g2.lineup = g2.lineup.filter(l => !(l.t === 'pet' && l.id === curId));
              if (g2.riding === curId) g2.riding = null;
            } else {
              if (g2.party.length >= D.PARTY_MAX) { if (P.sfx) P.sfx.deny(); toast('파티는 4마리까지예요'); return; }
              g2.box = g2.box.filter(x => x.id !== curId); g2.party.push(pet2);
            }
            Save.saveNow(); if (P.sfx) P.sfx.click(); updateHud(); toast(inP2 ? '우리로 보냈어요' : '파티에 합류했어요'); draw(); if (onChanged) onChanged();
          } else if (act === 'release') {
            const val = M.releaseValue(pet2);
            const ok = await confirmSheet({ title: '정말 놓아줄까요?', body: `<b>${sp2.name} Lv.${pet2.lv} ${pet2.grade}</b>을(를) 놓아주면 석기 <b>🪨 ${val}</b>을(를) 받아요. 되돌릴 수 없어요.`, ok: `놓아주기 (+${val})`, cancel: '취소', danger: true });
            if (!ok) return;
            g2.party = g2.party.filter(x => x.id !== curId); g2.box = g2.box.filter(x => x.id !== curId);
            g2.lineup = g2.lineup.filter(l => !(l.t === 'pet' && l.id === curId));
            if (g2.riding === curId) g2.riding = null;
            Save.addStones(val); Save.saveNow(); if (P.sfx) P.sfx.coin(); updateHud();
            toast(`석기 ${val}개를 받았어요`); h.close(); if (onChanged) onChanged();
          }
        });
      };
      draw();
    });
  }

  /** v4.1: 전투 중 하단 바 [페트] 버튼 — 출전 중인 펫(없으면 파티 첫 펫)의 페트정보를 전투를 중단하지 않고 연다 */
  function openBattlePet() {
    const g = P.G; if (!g) return;
    const l = (g.lineup || []).find(x => x.t === 'pet' && findPet(x.id));
    const id = l ? l.id : (g.party[0] && g.party[0].id);
    if (!id) { toast('표시할 펫이 없어요'); return; }
    openPetDetail(id);
  }

  /* ---------------- 환생 제단 (정령왕) — v4.0 퀘스트라인 환생 비율 + 환포 보너스 ---------------- */
  function rebirthRequirement(g) {
    const next = (g.rb || 0) + 1;
    if (next > D.MAX_REBIRTH) return { ok: false, reason: '최대 환생 달성!' };
    if (next <= 5) {
      if (g.lv < D.REBIRTH_LV) return { ok: false, reason: `Lv.${D.REBIRTH_LV} 이상 필요` };
      if (!(P.Quest && P.Quest.tokensAll(g))) return { ok: false, reason: '4대 증표 필요 (퀘스트라인)' };
    } else {
      if (g.rb < 5) return { ok: false, reason: '5환생 이상 필요' };
      if (g.lv < 110) return { ok: false, reason: 'Lv.110 이상 필요' };
    }
    return { ok: true };
  }
  /** v4.0 환생 초기 스탯 = ⌊현재 누적 스탯 ÷ 환생 비율⌋ + 퀘스트 보너스 환포 (미분배 스탯은 소멸) */
  function rebirthPoints(g) {
    const stage = D.rbStage((g.rb || 0) + 1);
    const allocSum = (g.alloc.hp || 0) + (g.alloc.atk || 0) + (g.alloc.def || 0) + (g.alloc.spd || 0);
    const base = Math.floor(allocSum / stage.ratio);
    const quest = (g.qline && g.qline.bonus) || 0;
    const free = g.statPts || 0;
    return { stage, allocSum, base, quest, total: base + quest, freeLost: free, bonusList: P.Quest && P.Quest.bonusList ? P.Quest.bonusList(g) : [] };
  }
  function openRebirth() {
    openSheet((sheet, h) => {
      const draw = () => {
        const g = P.G;
        const req = rebirthRequirement(g);
        const rp = rebirthPoints(g);
        const stage = rp.stage;
        const gift = D.REBIRTH_GIFTS[(g.rb || 0) + 1];
        const tokens = (g.qline && g.qline.tokens) || {};
        const bonusTxt = rp.bonusList.length ? rp.bonusList.map(b => `${b.title} +${b.pts}P`).join(' · ') : '없음';
        sheet.innerHTML = `<div class="sheet-head"><h3>🌀 환생 제단 <span style="font-size:14px;color:#a85f1c">${g.rb}/${D.MAX_REBIRTH}환생</span></h3><button class="sheet-x" data-x>✕</button></div>
          <div class="sheet-body">
            <div class="dlg-text">"태초의 아이야, 별이 지고 다시 뜨는 법. 네가 쌓은 힘의 일부를 <b>환생 초기 스탯</b>으로 새기고 Lv.1부터 새 길을 걷게 하마."<br><span style="font-size:12.5px;color:#6f5638">— 정령왕</span></div>
            <div class="stat-grid">
              <div class="stat-box"><small>현재 레벨</small><b>${g.lv}</b></div>
              <div class="stat-box"><small>다음 단계</small><b style="color:${stage.color}">${stage.roman} ${stage.colorName}</b></div>
              <div class="stat-box"><small>환포 비율</small><b>1/${stage.ratio}</b></div>
              <div class="stat-box"><small>예상 초기 스탯</small><b>${rp.total} P</b></div>
            </div>
            <div class="hint-card">
              <b>환생 조건</b>: ${req.ok ? '<span style="color:#2f6a2a;font-weight:800">충족 ✓</span>' : `<span style="color:#b23a22;font-weight:800">${req.reason}</span>`} · 4대 증표 ${P.Quest.TOKEN_KEYS.map(k => `<span class="tag ${tokens[k] ? 'green' : ''}">${P.Quest.TOKEN_NAMES[k]}</span>`).join(' ')}<br>
              <b>환생 초기 스탯</b> = 기본 환포 <b>${rp.base} P</b> (투자 스탯 ${rp.allocSum} P ÷ ${stage.ratio}) + 퀘스트 보너스 환포 <b>${rp.quest} P</b> (${bonusTxt}) = <b style="color:#2f6a2a">${rp.total} P</b><br>
              ⚠️ 미분배 스탯 <b>${rp.freeLost} P</b>는 환생 시 <b>소멸</b> — 환생 전에 다 써 주세요!<br>
              🔄 환생 완료 시 <b>퀘스트 클리어 기록·환포 보너스 초기화</b> → 다음 환생에서 환포 보너스 퀘스트를 다시 클리어해 누적 가능<br>
              <b>새 출발</b>: Lv.1 · 초기 스탯 ${rp.total}P · MP 최대치 +10 · 환생 오라 +3% · 닉네임 색 ${stage.colorName} ${stage.roman} · 최대 레벨 Lv.${D.maxHeroLv((g.rb || 0) + 1)}<br>
              <b>환생 선물</b>: ${gift ? gift.label : '-'}${g.autoStat ? '<br>⚡ 자동 분배 ON — 환생 후 초기 스탯이 활성 프리셋 비율로 즉시 분배됩니다.' : ''}
            </div>
            <div class="dlg-acts">
              <button class="btn btn-primary btn-xl" data-rebirth ${req.ok ? '' : 'disabled'}>${req.ok ? `🌀 ${stage.roman} 환생하기 (초기 스탯 ${rp.total}P)` : (g.rb >= D.MAX_REBIRTH ? '최대 환생 달성!' : req.reason)}</button>
              <button class="btn btn-ghost" data-x2>나중에 할게요</button>
            </div>
          </div>`;
        sheet.querySelector('[data-x]').onclick = () => h.close();
        sheet.querySelector('[data-x2]').onclick = () => h.close();
        sheet.querySelector('[data-rebirth]').onclick = async () => {
          const ok = await confirmSheet({ title: '정말 환생할까요?', body: `Lv.${g.lv}이 Lv.1로 돌아가요. 초기 스탯 <b>${rp.total}P</b> (기본 ${rp.base} + 퀘스트 보너스 ${rp.quest})를 받고, <b>${gift ? gift.label : ''}</b>을(를) 받아요.<br>미분배 스탯 ${rp.freeLost}P는 소멸하고, 퀘스트 클리어 기록이 초기화됩니다.`, ok: '환생하기', cancel: '취소', danger: true });
          if (!ok) return;
          const done = await doRebirth(); if (done) h.close();
        };
      };
      draw();
    });
  }
  async function doRebirth(opts) {
    opts = opts || {};
    const g = P.G;
    const req = rebirthRequirement(g);
    if (!req.ok) { toast('🌀 환생 조건 미달 — ' + req.reason); return false; }
    const rp = rebirthPoints(g);
    const stage = rp.stage;
    /* v4.0: 환생 초기 스탯 = 기본 환포(스탯 ÷ 비율) + 퀘스트 보너스 환포 · 미분배 스탯은 소멸 */
    g.rb++; g.lv = 1; g.exp = 0; g.alloc = { hp: 0, atk: 0, def: 0, spd: 0 }; g.statPts = rp.total;
    /* 환생 완료: 퀘스트 클리어 기록·환포 보너스·증표 초기화 (다음 환생 때 다시 클리어해 누적 가능) */
    if (g.qline && P.Quest) {
      g.qline.done = {}; g.qline.bonus = 0; g.qline.bonusFrom = {}; g.qline.cur = null;
      P.Quest.TOKEN_KEYS.forEach(k => { g.qline.tokens[k] = false; });
    }
    /* ⚡ 자동 분배 ON이면 환생 직후 초기 스탯을 활성 프리셋 비율로 즉시 분배 */
    if (g.autoStat) Save.autoSpendStats(g);
    const hs = M.heroStats(g); g.hp = hs.maxHp; g.mp = hs.maxMp;
    const gift = D.REBIRTH_GIFTS[g.rb];
    let res = null;
    if (gift) res = Save.givePet(gift.sp, 10, gift.minGrade);
    Save.saveNow(); if (P.sfx) P.sfx.rebirth(); updateHud();
    toast(`🌀 ${g.rb}환생 완료! ${stage.roman} ${stage.colorName} · 초기 스탯 ${rp.total}P (기본 ${rp.base} + 보너스 ${rp.quest}) · 최대 Lv.${D.maxHeroLv(g.rb)}`, 3000);
    if (!opts.auto) {
      openSheet((s2, h2) => {
        s2.innerHTML = `<div class="sheet-head"><h3>🌀 ${g.rb}환생 완료!</h3></div>
          <div class="sheet-body plain">
            <div class="dlg-text" style="text-align:center"><b style="color:${stage.color}">${stage.roman} ${D.TITLES[g.rb]}</b> 칭호 획득!<br>초기 스탯 <b>${rp.total}P</b> = 기본 ${rp.base} + 퀘스트 보너스 ${rp.quest} · 환생 오라 +${g.rb * 3}% · 최대 레벨 Lv.${D.maxHeroLv(g.rb)}<br><span style="font-size:12px;color:#8a3a1a">${rp.freeLost > 0 ? `미분배 스탯 ${rp.freeLost}P는 소멸했어요 · ` : ''}퀘스트 클리어 기록 초기화 완료 → 다음 환생에 다시 누적 가능!</span></div>
            ${res ? `<div class="hint-card" style="text-align:center">🎁 환생 선물: <b>${D.SPECIES[res.pet.sp].name}</b> ${gb(res.pet.grade)} ${res.where === 'party' ? '(파티 합류)' : '(우리로 이동)'}</div>` : ''}
            <div class="sheet-body" style="padding:0">${res ? growthBlockHtml(res.pet) : ''}</div>
            <button class="btn btn-primary btn-xl" data-ok>새로운 시작!</button>
          </div>`;
        s2.querySelector('[data-ok]').onclick = () => h2.close();
      }, { center: true });
    }
    return true;
  }

  /* ---------------- 공헌도 의뢰 (족장) ---------------- */
  function openQuests() {
    openSheet((sheet, h) => {
      const draw = () => {
        const g = P.G; const q = g.quest;
        const prog = Save.questProgressValue(q); const done = Save.questComplete(q);
        const qHtml = q ? `<div class="quest-card">
            <div class="q-name">${q.type === 'hunt' ? '🏹' : q.type === 'capture' ? '🪢' : '📦'} ${esc(q.title)}</div>
            <div class="q-desc">${esc(q.desc)}</div>
            <div class="q-prog"><div class="bar ${done ? '' : 'hp mid'}"><i style="width:${prog / q.need * 100}%"></i></div><b>${prog}/${q.need}</b></div>
            <div class="q-reward">보상: <b>공헌도 +${q.contrib}</b> · <b>🪨 +${q.stones}</b> · <b>명성 +${q.fame}</b></div>
            <div class="dlg-acts">
              <button class="btn btn-primary btn-xl" data-claim ${done ? '' : 'disabled'}>${done ? '🎁 보상 받기' : '목표를 달성하세요'}</button>
              <button class="btn btn-ghost sm" data-drop>의뢰 바꾸기 (진행도 초기화)</button>
            </div>
          </div>`
          : `<div class="quest-card"><div class="q-name">📜 진행 중인 의뢰가 없어요</div><div class="q-desc">족장이 공헌도를 원하는 일거리를 준비해 두었다. 사냥·포획·소재 납품 의뢰를 받아 보자.</div><div class="dlg-acts"><button class="btn btn-primary btn-xl" data-accept>📜 새 의뢰 받기</button></div></div>`;
        sheet.innerHTML = `<div class="sheet-head"><h3>📜 족장의 공헌도 의뢰</h3><button class="sheet-x" data-x>✕</button></div>
          <div class="sheet-body">
            <div class="stat-grid">
              <div class="stat-box"><small>공헌도</small><b>${g.contribution}</b></div>
              <div class="stat-box"><small>명성</small><b>${g.fame}</b></div>
              <div class="stat-box"><small>석기</small><b>🪨 ${g.stones}</b></div>
              <div class="stat-box"><small>완료 의뢰</small><b>${g.questCount || 0}</b></div>
            </div>
            ${qHtml}
            <div class="slot-title">🏅 공헌도 누적 보상</div>
            ${D.CONTRIB_MILESTONES.map(m => {
              const claimed = !!g.claimed[m.id]; const reach = g.contribution >= m.at;
              return `<div class="mile-row ${claimed ? 'done' : ''}">
                <span style="font-size:20px">${m.icon}</span>
                <div class="mi-main"><b>${m.name}</b><small>${m.desc}</small></div>
                <span class="mi-at">${m.at}</span>
                ${claimed ? '<span class="tag green">완료</span>' : reach ? `<button class="btn btn-primary sm" data-mile="${m.id}">받기</button>` : `<span class="tag">잠김</span>`}
              </div>`;
            }).join('')}
          </div>`;
        sheet.querySelector('[data-x]').onclick = () => h.close();
        $$('[data-accept]', sheet).forEach(b => b.onclick = () => {
          Save.questGenerate(); if (P.sfx) P.sfx.click(); draw(); toast('📜 새 의뢰를 받았어요!');
        });
        $$('[data-drop]', sheet).forEach(b => b.onclick = () => {
          g.quest = null; Save.questGenerate(); if (P.sfx) P.sfx.click(); draw(); toast('의뢰를 바꿨어요');
        });
        $$('[data-claim]', sheet).forEach(b => b.onclick = () => {
          const res = Save.claimQuest(); if (!res) return;
          if (P.sfx) { P.sfx.coin(); P.sfx.lvl(); }
          updateHud(); draw();
          toast(`📜 의뢰 완료! 공헌도 +${res.contrib} · 🪨 +${res.stones} · 명성 +${res.fame}`);
        });
        $$('[data-mile]', sheet).forEach(b => b.onclick = () => {
          const res = Save.claimMilestone(b.dataset.mile); if (!res.ok) return;
          if (P.sfx) P.sfx.capOk();
          updateHud(); draw();
          if (res.pet) { openCaptureResult(res.pet.pet, res.pet.where); }
          else toast(`🏅 ${res.milestone.name} 획득!`);
        });
      };
      draw();
    });
  }

  /* ---------------- 우편함 · 의뢰/공헌도 알림 (v3.2 메일 탭) ---------------- */
  function openMail() {
    openSheet((sheet, h) => {
      const draw = () => {
        const g = P.G; const q = g.quest;
        const mails = [];
        const qc = P.Quest ? P.Quest.questMeta(g).cur : null;
        if (q) {
          const prog = Save.questProgressValue(q); const done = Save.questComplete(q);
          if (done) mails.push({ icon: '🎁', from: '족장', subject: `[의뢰 보상] ${q.title}`, body: `목표 ${q.need}개를 모두 채웠어요! <b>공헌도 +${q.contrib}</b> · <b>🪨 +${q.stones}</b> · <b>명성 +${q.fame}</b>을 받을 수 있어요.`, isNew: true, btn: '🎁 의뢰 보상 받기', act: 'quest' });
          else mails.push({ icon: '📜', from: '족장', subject: `[진행 중] ${q.title}`, body: `${esc(q.desc)}<br><span style="color:#8a6a45;font-weight:800">진행도 ${prog}/${q.need} · 보상 공헌도 +${q.contrib} · 🪨 +${q.stones} · 명성 +${q.fame}</span>`, btn: '📜 의뢰함 열기', act: 'questView' });
        } else {
          mails.push({ icon: '📮', from: '족장', subject: '[안내] 새 의뢰가 기다리고 있어요', body: '사냥·포획·소재 납품 의뢰를 받아 <b>공헌도</b>와 <b>명성</b>을 쌓아 보세요. 공헌도 누적 보상으로 희귀 공룡의 알도 받을 수 있어요!', isNew: true, btn: '📜 새 의뢰 받기', act: 'questAccept' });
        }
        D.CONTRIB_MILESTONES.forEach(m => {
          if (g.contribution >= m.at && !g.claimed[m.id]) mails.push({ icon: '🏅', from: '공헌도 우체국', subject: `[누적 보상] ${m.name}`, body: `공헌도 <b>${m.at}</b> 달성! ${esc(m.desc)}`, isNew: true, btn: '🎁 보상 받기', act: 'mile', mile: m.id });
        });
        mails.push({ icon: '🦕', from: '정령왕', subject: '[태초의 아이에게] 모험 안내', body: '바닥을 터치하거나 WASD로 걸어 보세요. 마을 NPC(치유사·상인·합성 장인·우리지기·족장·정령왕)와 대화하면 길이 열려요.<br>전투는 <b>🔮 유인 구슬</b>로 어디서든 20연전, <b>제자리 사냥</b>은 사냥터에서 자동으로 이어져요.', act: 'info' });
        const fresh = mails.filter(m => m.isNew).length;
        sheet.innerHTML = `<div class="sheet-head"><h3>📬 우편함 <span style="font-size:14px;color:#a85f1c">새 편지 ${fresh}통</span></h3><button class="sheet-x" data-x>✕</button></div>
          <div class="sheet-body">
            <div class="stat-grid">
              <div class="stat-box"><small>공헌도</small><b>${g.contribution}</b></div>
              <div class="stat-box"><small>명성</small><b>${g.fame}</b></div>
              <div class="stat-box"><small>석기</small><b>🪨 ${g.stones}</b></div>
              <div class="stat-box"><small>완료 의뢰</small><b>${g.questCount || 0}</b></div>
            </div>
            <div class="mail-list">
              ${mails.map((m, i) => `<div class="mail-card ${m.isNew ? 'new' : ''}">
                <div class="mail-ic">${m.icon}</div>
                <div class="mail-main">
                  <div class="mail-from">${m.from}${m.isNew ? ' <span class="tag green">새 편지</span>' : ''}</div>
                  <div class="mail-subject">${esc(m.subject)}</div>
                  <div class="mail-body">${m.body}</div>
                  ${m.btn ? `<div class="mail-acts"><button class="btn btn-primary sm" data-mail="${i}">${m.btn}</button></div>` : ''}
                </div>
              </div>`).join('')}
            </div>
            <div class="mail-card qline-card">
              <div class="mail-ic">🎯</div>
              <div class="mail-main">
                <div class="mail-from">뿌야의 여정 · 퀘스트라인</div>
                <div class="mail-subject">${qc ? `[${qc.q.chapter}] ${esc(qc.q.title)}` : '🎉 모든 퀘스트라인 완료!'}</div>
                <div class="mail-body">${qc ? `다음 단계: <b>${esc(qc.step.label)}</b><br>${esc(qc.q.desc)}` : '여정의 끝에 섰어요.'}</div>
                <div class="mail-acts">
                  <button class="btn btn-primary sm" data-openquestline>🎯 퀘스트라인 열기</button>
                  <button class="btn btn-primary sm" data-mailauto>▶ 자동 진행 시작</button>
                </div>
              </div>
            </div>
            <button class="btn btn-ghost" data-openquests>📜 족장의 공헌도 의뢰함 전체 보기</button>
          </div>`;
        sheet.querySelector('[data-x]').onclick = () => h.close();
        sheet.querySelector('[data-openquests]').onclick = () => { h.close(); openFromDock('mail', openQuests); };
        const qlOpen = sheet.querySelector('[data-openquestline]');
        if (qlOpen) qlOpen.onclick = () => { h.close(); openQuestLine(); };
        const qlAuto = sheet.querySelector('[data-mailauto]');
        if (qlAuto) qlAuto.onclick = () => { h.close(); if (P.Quest) P.Quest.startAuto(); };
        $$('[data-mail]', sheet).forEach(b => b.onclick = () => {
          const m = mails[+b.dataset.mail]; if (!m) return;
          if (m.act === 'quest') {
            const res = Save.claimQuest(); if (!res) return;
            if (P.sfx) { P.sfx.coin(); P.sfx.lvl(); }
            updateHud(); draw();
            toast(`📜 의뢰 완료! 공헌도 +${res.contrib} · 🪨 +${res.stones} · 명성 +${res.fame}`);
          } else if (m.act === 'questAccept') {
            Save.questGenerate(); if (P.sfx) P.sfx.click();
            updateHud(); draw(); toast('📜 새 의뢰를 받았어요! 우편함에서 확인하세요');
          } else if (m.act === 'mile') {
            const res = Save.claimMilestone(m.mile); if (!res.ok) return;
            if (P.sfx) P.sfx.capOk();
            updateHud(); draw();
            if (res.pet) openCaptureResult(res.pet.pet, res.pet.where); else toast(`🏅 ${res.milestone.name} 획득!`);
          } else if (m.act === 'questView') {
            h.close(); openFromDock('mail', openQuests);
          }
        });
      };
      draw();
    });
  }

  /* ---------------- 사냥봇 대기 광장 ---------------- */
  /* ---------------- 사냥봇 대기 광장 (v4.0: 기본 동행 봇 1명 · 나머지는 자유 ON/OFF) ---------------- */
  function openBots() {
    openSheet((sheet, h) => {
      sheet.classList.add('sheet-v4');
      const draw = () => {
        const g = P.G;
        const inLine = id => g.lineup.some(l => l.t === 'bot' && l.id === id);
        const nBots = g.lineup.filter(l => l.t === 'bot').length;
        sheet.innerHTML = `<div class="sheet-head"><h3>🤖 동행(봇) · 사냥봇 대기 광장</h3><button class="sheet-x" data-x>✕</button></div>
          <div class="sheet-body">
            <div class="hint-card">기본 동행 봇은 <b>1명</b> — 나머지는 여기서 언제든 추가 ON/OFF 할 수 있어요 (출전 슬롯 최대 4).<br>현재 동행 봇: <b>${nBots}명</b> / 슬롯 ${g.lineup.length}/${D.LINEUP_MAX}</div>
            ${D.BOTS.map(bd => {
              const st = M.botStats(bd.id, g.lv); const on = inLine(bd.id);
              return `<div class="bot-row ${on ? 'on' : ''}">
                <div class="bot-art">${bd.emoji}</div>
                <div class="bot-main">
                  <div class="bot-name">${bd.name} <span class="tag">${bd.role}</span> <span class="tag">Lv.${g.lv}</span>${on ? '<span class="tag green">동행 중</span>' : ''}</div>
                  <div class="bot-desc">${bd.desc} · ✨${bd.skill.name} — ${bd.skill.desc}</div>
                  <div class="bot-stat"><span>HP <i>${st.maxHp}</i></span><span>공격 <i>${st.atk}</i></span><span>방어 <i>${st.def}</i></span><span>순발 <i>${st.spd}</i></span></div>
                </div>
                <button class="btn ${on ? 'btn-ghost' : 'btn-primary'} sm" data-bot="${bd.id}">${on ? '동행 중' : '합류'}</button>
                ${on ? `<button class="btn btn-ghost sm" data-bot-off="${bd.id}">빼기</button>` : ''}
              </div>`;
            }).join('')}
            <button class="btn btn-ghost" data-lineup>🪺 출전 편성 열기</button>
          </div>`;
        sheet.querySelector('[data-x]').onclick = () => h.close();
        sheet.querySelector('[data-lineup]').onclick = () => { h.close(); openKeeper('lineup'); };
        $$('[data-bot]', sheet).forEach(b => b.onclick = () => {
          const id = b.dataset.bot; const g2 = P.G;
          g2.flags.botManual = true;
          if (g2.lineup.some(l => l.t === 'bot' && l.id === id)) { toast(`${D.BOT_MAP[id].name}은(는) 이미 동행 중이에요`); return; }
          if (g2.lineup.length >= D.LINEUP_MAX) { toast('출전 슬롯이 가득 찼어요'); return; }
          g2.lineup.push({ t: 'bot', id }); if (P.sfx) P.sfx.bot(); toast(`${D.BOT_MAP[id].name} 합류!`);
          Save.autosave(); draw();
        });
        $$('[data-bot-off]', sheet).forEach(b => b.onclick = () => {
          const id = b.dataset.botOff; const g2 = P.G;
          g2.flags.botManual = true;
          g2.lineup = g2.lineup.filter(l => !(l.t === 'bot' && l.id === id));
          if (P.sfx) P.sfx.click(); toast(`${D.BOT_MAP[id].name} 동행 해제`);
          Save.autosave(); draw();
        });
      };
      draw();
    });
  }

  /* ---------------- 도감 (v4.2: 계열·속성 필터 + 검색 + 수집률 진행바 + 상세 모달) ---------------- */
  function dexFamilyList() {
    return Object.keys(D.FAMILIES).sort((a, b) => (D.FAMILIES[a].order || 0) - (D.FAMILIES[b].order || 0));
  }
  function attrBarHtml(attr, cls) {
    const segs = [0, 1, 2, 3].map(i => { const n = attr[i] || 0; return n ? `<i class="${D.EL_ORDER[i]}" style="flex:${n}">${n >= 3 ? n : ''}</i>` : ''; }).join('');
    return `<div class="${cls || 'pv-attrbar'}">${segs}</div>`;
  }
  function round2(n) { return Math.round(n * 100) / 100; }
  function skillKindLabel(sk) {
    if (!sk) return '';
    if (sk.kind === 'heal') return '아군 전체 치유';
    if (sk.kind === 'self_heal') return '자기 치유';
    if (sk.kind === 'guard') return '방어 태세';
    if (sk.kind === 'ally_guard') return '아군 수호';
    if (sk.kind === 'multi') return `${sk.hits || 3}연타`;
    return sk.aoe ? '전체 공격' : '단일 공격';
  }
  function spawnMapsOf(id) {
    return D.MAP_ORDER.filter(m => m !== 'village' && (D.MAPS[m].pool || []).indexOf(id) >= 0);
  }
  function openDex() {
    openSheet((sheet, h) => {
      let fam = 'all', el = 'all', q = '';
      const famIds = dexFamilyList();
      const total = D.SPECIES_LIST.length;
      sheet.innerHTML = `<div class="sheet-head"><h3>📖 태초 도감 <span>수집 <b id="dex-got">0</b> / ${total}</span></h3><button class="sheet-x" data-x>✕</button></div>
        <div class="sheet-body dex-body">
          <div class="dex-progress">
            <div class="dex-prog-meta"><span>수집 <b id="dex-got2">0</b> / ${total}</span><small id="dex-prog-sub"></small></div>
            <div class="dex-prog-bar"><i id="dex-prog-fill" style="width:0%"></i></div>
          </div>
          <div class="dex-search-row">
            <input class="dex-search" id="dex-search" type="search" placeholder="🔍 이름 · 계열 · 역할 · 기술 검색" autocomplete="off" enterkeyhint="search">
            <button class="dex-clear" data-dexclear>초기화</button>
          </div>
          <div class="dex-chip-row" data-dexfams>${['all'].concat(famIds).map(f => `<button class="dex-chip ${f === 'all' ? 'on' : ''}" data-dexfam="${f}">${f === 'all' ? '📖 전체' : `${D.FAMILIES[f].icon} ${D.FAMILIES[f].name}`}</button>`).join('')}</div>
          <div class="dex-chip-row" data-dexels><button class="dex-chip el on" data-dexel="all">전체</button>${D.EL_ORDER.map(e => `<button class="dex-chip el" data-dexel="${e}"><span class="el-chip sm ${e}">${D.ELS[e].name}</span></button>`).join('')}</div>
          <div class="dex-count" id="dex-count"></div>
          <div class="dex-grid" id="dex-grid"></div>
          <div class="elcyc"><span class="el-chip earth">지</span><i>▶</i><span class="el-chip water">수</span><i>▶</i><span class="el-chip fire">화</span><i>▶</i><span class="el-chip wind">풍</span><i>▶</i><span class="el-chip earth">지</span></div>
          <div class="hint-card">속성 상성(10칸 비율): <b>유리 ×1.35</b> · <b>불리 ×0.75</b> — 지 &gt; 수 &gt; 화 &gt; 풍 &gt; 지</div>
          <div class="hint-card">${D.MAP_ORDER.filter(r => r !== 'village').map(r => `<b>${D.MAPS[r].icon} ${D.MAPS[r].name}</b> (Lv.${D.MAPS[r].lv[0]}~${D.MAPS[r].lv[1]}) — ${D.MAPS[r].hint}`).join('<br>')}</div>
        </div>`;
      const gridEl = sheet.querySelector('#dex-grid');
      const drawList = () => {
        const g = P.G;
        let got = 0, caught = 0;
        D.SPECIES_LIST.forEach(id => { const dxx = g.dex[id]; if (dxx && dxx.seen > 0) got++; if (dxx && dxx.caught > 0) caught++; });
        sheet.querySelector('#dex-got').textContent = got;
        sheet.querySelector('#dex-got2').textContent = got;
        sheet.querySelector('#dex-prog-sub').textContent = `목격 ${got}종 · 포획 ${caught}종 · 수집률 ${Math.round(got / total * 100)}%`;
        sheet.querySelector('#dex-prog-fill').style.width = (got / total * 100).toFixed(1) + '%';
        const ql = q.trim().toLowerCase();
        const ids = D.SPECIES_LIST.filter(id => {
          const sp = D.SPECIES[id];
          if (fam !== 'all' && sp.family !== fam) return false;
          if (el !== 'all') { const a = sp.attr || M.vecFromEl(sp.el); if (!a[D.EL_INDEX[el]]) return false; }
          if (ql) {
            const f = D.FAMILIES[sp.family] || D.FAMILIES.classic;
            const hay = [sp.name, sp.role, sp.roleTag, f.name, sp.skill && sp.skill.name, M.vecString(sp.attr || M.vecFromEl(sp.el)), sp.el, D.ELS[sp.el].name].join(' ').toLowerCase();
            if (hay.indexOf(ql) < 0) return false;
          }
          return true;
        });
        sheet.querySelector('#dex-count').textContent = `표시 ${ids.length}종 / 전체 ${total}종`;
        gridEl.innerHTML = ids.map(id => {
          const sp = D.SPECIES[id], dx = g.dex[id] || { seen: 0, caught: 0, best: null };
          const known = dx.seen > 0;
          const f = D.FAMILIES[sp.family] || D.FAMILIES.classic;
          return `<button class="dex-card ${known ? '' : 'unknown'}" data-dex="${id}">
            ${dx.best ? `<span class="gb sm ${M.gradeClass(dx.best)} dx-caught">${dx.best}</span>` : ''}
            ${spImgHtml(id)}
            <b>${known ? esc(sp.name) : '???'}</b>
            <div class="dx-sub">${elChip(sp.el)}<span class="dx-fam">${f.icon} ${esc(f.name)}</span></div>
            <div class="dx-sub">${known ? esc(sp.roleTag || '') : '미발견'}</div>
            <div class="dx-sub" style="font-size:11px">목격 ${dx.seen} · 포획 ${dx.caught}</div>
          </button>`;
        }).join('') || '<div class="dc-empty dex-empty">조건에 맞는 펫이 없어요</div>';
      };
      const setChips = () => {
        $$('[data-dexfam]', sheet).forEach(b => b.classList.toggle('on', b.dataset.dexfam === fam));
        $$('[data-dexel]', sheet).forEach(b => b.classList.toggle('on', b.dataset.dexel === el));
      };
      sheet.querySelector('[data-x]').onclick = () => h.close();
      $$('[data-dexfam]', sheet).forEach(b => b.onclick = () => { fam = b.dataset.dexfam; if (P.sfx) P.sfx.click(); setChips(); drawList(); });
      $$('[data-dexel]', sheet).forEach(b => b.onclick = () => { el = b.dataset.dexel; if (P.sfx) P.sfx.click(); setChips(); drawList(); });
      const inp = sheet.querySelector('#dex-search');
      inp.addEventListener('input', () => { q = inp.value || ''; drawList(); });
      sheet.querySelector('[data-dexclear]').onclick = () => { fam = 'all'; el = 'all'; q = ''; inp.value = ''; setChips(); drawList(); };
      gridEl.addEventListener('click', e => { const b = e.target.closest('[data-dex]'); if (b) { if (P.sfx) P.sfx.click(); openDexDetail(b.dataset.dex); } });
      drawList();
    });
  }
  /* v4.2 도감 상세 모달 — 10칸 속성 · S급 초기치 · S급 성장률 · 고유 스킬 · 출현 지역/획득법 */
  function openDexDetail(id) {
    const sp = D.SPECIES[id]; if (!sp) return;
    openSheet((sheet, h) => {
      const g = P.G; const dx = (g && g.dex && g.dex[id]) || { seen: 0, caught: 0, best: null };
      const fam = D.FAMILIES[sp.family] || D.FAMILIES.classic;
      const attr = sp.attr || M.vecFromEl(sp.el);
      const attrStr = M.vecString(attr);
      const sRoll = { hp: 1.15, atk: 1.15, def: 1.15, spd: 1.15 };
      const spRoll = { hp: 1.18, atk: 1.18, def: 1.18, spd: 1.18 };
      const gS = M.growthCalc(id, sRoll, 1, 1), gSp = M.growthCalc(id, spRoll, 1, 1);
      const sumGr = sp.gr.hp + sp.gr.atk + sp.gr.def + sp.gr.spd;
      const evoAdd = sp.evoGrowth ? round2(sp.evoGrowth[0] + sp.evoGrowth[1]) : 0;
      const spMax = round2(sumGr * 1.18 + evoAdd);
      const sk = sp.skill || {};
      const maps = spawnMapsOf(id);
      const zone = sp.zone;
      const acquireNote = sp.acquire || D.ACQUIRE_NOTES[id] || '';
      const zoneHtml = zone
        ? `<div class="ddx-zone-main"><b>📍 ${esc(zone.name)}</b> <span class="tag green">★ Lv.1 출현</span></div>
           <div class="ddx-zone-sub">${D.MAPS[zone.map].icon} ${esc(D.MAPS[zone.map].name)} · 좌표 (${zone.x}, ${zone.y}) · 권장 Lv.${zone.lv} · <b>야생 포획</b> (펫 포획 모드 연동)</div>`
        : `<div class="ddx-zone-main"><b>🎁 ${esc(acquireNote || '특수 획득')}</b></div>
           <div class="ddx-zone-sub">야생 출현 구역 없음 — 진화·합성·보상 등 특수 획득</div>`;
      const mapsHtml = maps.length ? `<div class="ddx-zone-sub">출현 사냥터: ${maps.map(m => `${D.MAPS[m].icon} ${esc(D.MAPS[m].name)} (Lv.${D.MAPS[m].lv[0]}~${D.MAPS[m].lv[1]})`).join(' · ')}</div>` : '';
      const evoParts = [];
      if (sp.evoFrom && D.SPECIES[sp.evoFrom]) evoParts.push(`진화 전: <b>${esc(D.SPECIES[sp.evoFrom].name)}</b>`);
      if (sp.evoGrowth) evoParts.push(`진화 성장 보너스: Lv.30 +${sp.evoGrowth[0]} / Lv.60 +${sp.evoGrowth[1]} (합계 +${evoAdd})`);
      if (sp.synthStage) evoParts.push(`합성 단계: <b>${sp.synthStage}단계</b>${sp.synthStage < 3 ? ` → 다음 ${sp.synthStage + 1}단계 합성` : ' (최종 단계)'}`);
      const evoNote = sp.evoGrowth ? `Lv.60 S+ 총성장 <b>${spMax.toFixed(2)}</b>` : '';
      sheet.innerHTML = `<div class="sheet-head"><h3>📖 도감 상세 <span>${esc(sp.name)}</span></h3><button class="sheet-x" data-x>✕</button></div>
        <div class="sheet-body dex-detail">
          <div class="ddx-hero">
            <div class="ddx-art">${spImgHtml(id)}</div>
            <div class="ddx-info">
              <div class="ddx-name"><b>${esc(sp.name)}</b>${sp.rare ? '<span class="tag red">희귀</span>' : ''}</div>
              <div class="ddx-badges">
                <span class="tag">${fam.icon} ${esc(fam.name)}</span>
                ${elChip(sp.el)} <span class="tag">${esc(sp.roleTag || '딜러')}</span>
                ${sp.ride ? '<span class="tag green">🐎 탑승 가능</span>' : '<span class="tag">🚫 탑승 불가</span>'}
                ${sp.boss ? '<span class="tag red">👑 보스</span>' : ''}
              </div>
              <div class="ddx-desc">${esc(sp.desc || '')}</div>
              <div class="ddx-status">${dx.seen > 0 ? `목격 <b>${dx.seen}</b> · 포획 <b>${dx.caught}</b>${dx.best ? ` · 최고등급 ${gb(dx.best)}` : ''}` : '<span class="ddx-unseen">아직 만나지 못한 펫 — 첫 목격을 노려 보세요!</span>'}</div>
            </div>
          </div>
          <div class="ddx-sec">
            <div class="ddx-sec-h">🎨 10칸 속성 배분 <em>${attrStr}</em></div>
            ${attrBarHtml(attr, 'pv-attrbar ddx-attrbar')}
            <div class="ddx-elrow">${[0, 1, 2, 3].map(i => attr[i] ? `<span class="el-chip sm ${D.EL_ORDER[i]}">${D.ELS[D.EL_ORDER[i]].name} ${attr[i]}</span>` : '').join('')}</div>
          </div>
          <div class="ddx-sec">
            <div class="ddx-sec-h">📊 S급 초기치 · S급 성장률</div>
            <div class="ddx-table">
              <div class="ddx-row head"><span>구분</span><span>내구력</span><span>공격력</span><span>방어력</span><span>순발력</span></div>
              <div class="ddx-row"><span>S급 초기치</span><span>${sp.base.hp}</span><span>${sp.base.atk}</span><span>${sp.base.def}</span><span>${sp.base.spd}</span></div>
              <div class="ddx-row"><span>S급 성장률</span><span>${gS.growth.hp.toFixed(2)}</span><span>${gS.growth.atk.toFixed(2)}</span><span>${gS.growth.def.toFixed(2)}</span><span>${gS.growth.spd.toFixed(2)}</span></div>
              <div class="ddx-row"><span>S+ 성장률</span><span>${gSp.growth.hp.toFixed(2)}</span><span>${gSp.growth.atk.toFixed(2)}</span><span>${gSp.growth.def.toFixed(2)}</span><span>${gSp.growth.spd.toFixed(2)}</span></div>
            </div>
            <div class="ddx-sum">S급 총성장 <b>${gS.total.toFixed(2)}</b> · S+ 총성장 <b>${gSp.total.toFixed(2)}</b>${evoNote ? ` · ${evoNote}` : ''}</div>
            <div class="ddx-note">초기치는 등급과 무관하게 고정! 성장률은 4계수 등급(S+ 1.18 · S 1.15 · A 1.00 · B 0.92 · C 0.84)에 따라 달라져요.</div>
          </div>
          <div class="ddx-sec">
            <div class="ddx-sec-h">✨ 고유 스킬 <em>${esc(skillKindLabel(sk))}</em></div>
            <div class="pv-skill">
              <div class="sk-n">✨ ${esc(sk.name || '')}<span>MP ${sk.mp || 0}</span>${sk.el ? `<span class="el-chip sm ${sk.el}">${D.ELS[sk.el].name}</span>` : ''}</div>
              <div class="sk-d">${esc(sk.desc || '')}</div>
            </div>
          </div>
          <div class="ddx-sec">
            <div class="ddx-sec-h">🗺 출현 지역 · 획득법</div>
            <div class="ddx-zone">${zoneHtml}${mapsHtml}</div>
          </div>
          ${evoParts.length ? `<div class="ddx-sec"><div class="ddx-sec-h">🧬 진화 · 합성 정보</div><div class="ddx-zone">${evoParts.map(x => `<div class="ddx-zone-sub">${x}</div>`).join('')}</div></div>` : ''}
          <div class="ddx-foot">등록 구분: ${sp.rare ? '희귀종' : '일반종'} · 도감 번호 #${String(D.SPECIES_LIST.indexOf(id) + 1).padStart(3, '0')} / ${D.SPECIES_LIST.length}</div>
        </div>`;
      sheet.querySelector('[data-x]').onclick = () => h.close();
    });
  }

  /* ---------------- 월드 지도 · 워프 ---------------- */
  function openBigMap() {
    openSheet((sheet, h) => {
      const curMap = P.World.cur;
      sheet.innerHTML = `<div class="sheet-head"><h3>🧭 ${curMap.def.name} 지도</h3><button class="sheet-x" data-x>✕</button></div>
        <div class="sheet-body">
          <div class="map-wrap">
            <canvas id="bigmap" width="${curMap.MW * 10}" height="${curMap.MH * 10}"></canvas>
            <div class="map-legend">
              <span><i class="map-dot" style="background:#fff"></i>나</span>
              <span><i class="map-dot" style="background:#8fe8ff"></i>포탈</span>
              <span><i class="map-dot" style="background:#8fe06a"></i>NPC</span>
              <span><i class="map-dot" style="background:#ff5a4a"></i>보스</span>
            </div>
            <div class="hint-card" style="font-size:12.5px">${curMap.def.hint}</div>
            <button class="btn btn-primary btn-xl" data-warp style="width:100%">🌀 월드 워프 (1탭 이동)</button>
          </div>
        </div>`;
      sheet.querySelector('[data-x]').onclick = () => h.close();
      sheet.querySelector('[data-warp]').onclick = () => { h.close(); openWarp(); };
      drawBigMap(sheet.querySelector('#bigmap'));
    });
  }
  function drawBigMap(cv) {
    if (!cv || !P.World.cur) return;
    const s = P.World.cur; const c = cv.getContext('2d'); const W = cv.width, H = cv.height;
    const sx = W / s.MW, sy = H / s.MH;
    c.imageSmoothingEnabled = false; c.drawImage(s.mini, 0, 0, W, H); c.imageSmoothingEnabled = true;
    c.font = `700 ${Math.round(W / 34)}px Jua, Pretendard, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
    // 포탈
    s.portals.forEach(p => {
      const px = p.x * sx, py = p.y * sy;
      c.fillStyle = 'rgba(20,40,60,.8)'; c.beginPath(); c.arc(px, py, Math.max(6, W / 42), 0, 7); c.fill();
      c.fillStyle = '#8fe8ff'; c.beginPath(); c.arc(px, py, Math.max(4, W / 70), 0, 7); c.fill();
      c.lineWidth = 3; c.strokeStyle = 'rgba(10,20,30,.85)'; c.strokeText(p.name, px, py - Math.max(12, W / 26)); c.fillStyle = '#d8f6ff'; c.fillText(p.name, px, py - Math.max(12, W / 26));
    });
    // NPC
    s.npcs.forEach(n => { c.fillStyle = '#8fe06a'; c.beginPath(); c.arc(n.x / P.World.TILE * sx, n.y / P.World.TILE * sy, Math.max(3, W / 90), 0, 7); c.fill(); });
    // 보스
    s.wilds.forEach(w => {
      if (!w.boss || s.bossGone[w.id] > 0) return;
      const px = w.x / P.World.TILE * sx, py = w.y / P.World.TILE * sy;
      c.fillStyle = 'rgba(60,10,4,.8)'; c.beginPath(); c.arc(px, py, Math.max(8, W / 34), 0, 7); c.fill();
      c.fillStyle = '#ff6b5e'; c.beginPath(); c.arc(px, py, Math.max(5, W / 54), 0, 7); c.fill();
      c.fillStyle = '#fff'; c.font = `${Math.max(12, W / 30)}px sans-serif`; c.fillText('👑', px, py + 1);
    });
    // 플레이어
    const pl = P.World.Player;
    const px = pl.x / P.World.TILE * sx, py = pl.y / P.World.TILE * sy;
    c.fillStyle = '#fff'; c.beginPath(); c.arc(px, py, Math.max(6, W / 48), 0, 7); c.fill();
    c.fillStyle = '#f2841f'; c.beginPath(); c.arc(px, py, Math.max(4, W / 80), 0, 7); c.fill();
    c.strokeStyle = 'rgba(110,77,47,.85)'; c.lineWidth = 2; c.strokeRect(1, 1, W - 2, H - 2);
    c.textAlign = 'start'; c.textBaseline = 'alphabetic';
  }
  /* =====================================================================
     v4.0 위치이동 시트 (`워프`/`맵` 연동) — 좌측 4탭: 사냥터 이동 / 마을 이동 / 포획 이동 / 환생 이동
     (v3 테스트 호환: 제목에 '워프', [data-warp="meadow"] 버튼 유지)
     ===================================================================== */
  function warpCostFree(mapId) {
    const curId = (P.World.cur && P.World.cur.id) || (P.G && P.G.map);
    return curId === 'village' || curId === mapId;
  }
  function doSheetWarp(h, mapId, pos, opts) {
    opts = opts || {};
    const g = P.G;
    if (!warpCostFree(mapId)) {
      if ((g.inv.warpFeather || 0) <= 0) { toast('🕊️ 워프 깃털이 없어요 — 마을 워프 석비는 무료!'); if (P.sfx) P.sfx.deny(); return false; }
      g.inv.warpFeather--; Save.saveNow(); updateHud();
    }
    if (!opts.keepZone) P.app.captureZone = null;
    h.close();
    if (P.sfx) P.sfx.warp();
    P.World.warpTo(mapId, pos);
    return true;
  }
  function openWarp() {
    openSheet((sheet, h) => {
      sheet.classList.add('sheet-v4');
      let tab = 'hunt', capFam = D.CAPTURE_FAMILIES[0], capQ = '';
      const applyCapSearch = () => {
        const ql = (capQ || '').trim().toLowerCase(); let n = 0;
        $$('.cap-card', sheet).forEach(c => { const hit = !ql || (c.dataset.q || '').indexOf(ql) >= 0; c.classList.toggle('hidden', !hit); if (hit) n++; });
        const ce = sheet.querySelector('#cap-count'); if (ce) ce.textContent = n + '종';
      };
      const draw = () => {
        const g = P.G;
        let content = '';
        if (tab === 'hunt') {
          content = `<div class="warp-grid">${D.HUNT_ZONES.map(z => {
            const ok = g.lv >= z.lv;
            const attr = z.warpKey ? `data-warp="${z.warpKey}"` : `data-hunt="${z.id}"`;
            return `<button class="warp-card ${ok ? '' : 'locked'}" ${attr} data-lv="${z.lv}">
              <b>[${z.band}] ${esc(z.name)}</b><small>조건 ${z.lv}레벨${ok ? '' : ' · 🔒'}</small></button>`;
          }).join('')}</div>`;
        } else if (tab === 'village') {
          content = `<div class="warp-grid">${D.VILLAGE_AREAS.map(v => `<button class="warp-card" data-varea="${v.id}"><b>&lt; ${esc(v.name)} &gt;</b><small>조건 ${v.lv}레벨</small></button>`).join('')}</div>`;
        } else if (tab === 'capture') {
          const sps = D.SPECIES_LIST.filter(id => D.SPECIES[id].family === capFam && D.SPECIES[id].zone);
          content = `<div class="capfam-row">${D.CAPTURE_FAMILIES.map(f => `<button class="capfam ${capFam === f ? 'on' : ''}" data-fam="${f}">${D.FAMILIES[f].icon} ${D.FAMILIES[f].name.replace('류', '')}</button>`).join('')}</div>
            <div class="cap-tools">
              <input class="cap-search" id="cap-search" type="search" placeholder="🔍 ${esc(D.FAMILIES[capFam].name)} 이름 · 역할 · 속성 검색" autocomplete="off" enterkeyhint="search" value="${esc(capQ)}">
              <span class="cap-count" id="cap-count">${sps.length}종</span>
            </div>
            <div class="warp-grid cap-grid">${sps.map(id => {
              const sp = D.SPECIES[id]; const z = sp.zone; const ok = g.lv >= z.lv;
              const at = sp.attr || M.vecFromEl(sp.el); const atStr = M.vecString(at);
              const f = D.FAMILIES[sp.family] || D.FAMILIES.classic;
              const hay = [sp.name, sp.role, sp.roleTag, f.name, atStr, z.name].join(' ').toLowerCase();
              return `<button class="warp-card cap-card ${ok ? '' : 'locked'}" data-cap="${id}" data-lv="${z.lv}" data-q="${esc(hay)}">
                <div class="capc-head"><b>${esc(sp.name)}</b><span class="cap-baby">★ Lv.1 출현</span></div>
                ${attrBarHtml(at, 'pv-attrbar cap-attrbar')}
                <div class="capc-tags">${elChip(sp.el)}<span class="tag">${esc(sp.roleTag || '딜러')}</span><em>${atStr}</em></div>
                <small>📍 ${esc(z.name)} (${z.x}, ${z.y})</small>
                <small class="capc-foot">조건 ${z.lv}레벨 · 권장 Lv.${z.lv} · ${ok ? '이동 가능' : '🔒 Lv.' + z.lv + ' 필요'}</small>
              </button>`;
            }).join('')}</div>`;
        } else {
          /* v4.1: 환생 이동 탭 아래에 레이드 허브 입구 연동 */
          P.Raid && P.Raid.resetDaily(g);
          const curRaid = D.RAID_BOSSES.find(b => b.id === (P.Raid ? P.Raid.currentBoss(g) : 'tyrant'));
          content = `<div class="warp-grid">${D.REBIRTH_CAVES.map(c => {
            const ok = g.lv >= c.lv && (!c.rbMin || g.rb >= c.rbMin);
            return `<button class="warp-card ${ok ? '' : 'locked'}" data-rbcave="${c.id}"><b>&lt; ${c.icon} ${esc(c.name)} &gt;</b><small>조건 ${c.lv}레벨${c.rbMin ? ` · ${c.rbMin}환생 이상` : ''}${ok ? '' : ' · 🔒'}</small></button>`;
          }).join('')}</div>
            <div class="raid-warp-entry">
              <div class="hint-card">⚔ <b>레이드</b> — 거대 기계 보스 5종 (Lv.1~${D.RAID_MAX_STAGE})<br>현재 발견 보스: <b>${esc(curRaid ? curRaid.name : D.RAID_BOSSES[0].name)}</b> · 🔩 금속 파편 <b>${g.metalShards || 0}</b></div>
              <button class="warp-card raid-warp-btn" data-raidhub><b>⚔ 레이드 허브 · 금속 파편 상점</b><small>일일 무료 도전 1회 · 원터치 도전 · 보상 교환</small></button>
            </div>`;
        }
        sheet.innerHTML = `<div class="sheet-head"><h3>🧭 위치이동 <span style="font-size:13px">워프</span></h3><button class="sheet-x" data-x>✕</button></div>
          <div class="v4-main">
            <nav class="v4-side v4-side-left">
              <button class="vs-tab ${tab === 'hunt' ? 'on' : ''}" data-wtab="hunt">사냥터 이동</button>
              <button class="vs-tab ${tab === 'village' ? 'on' : ''}" data-wtab="village">마을 이동</button>
              <button class="vs-tab ${tab === 'capture' ? 'on' : ''}" data-wtab="capture">+ 포획 이동</button>
              <button class="vs-tab ${tab === 'rebirth' ? 'on' : ''}" data-wtab="rebirth">환생 이동</button>
            </nav>
            <div class="v4-content warp-content">${content}</div>
          </div>`;
        sheet.querySelector('[data-x]').onclick = () => h.close();
        $$('[data-wtab]', sheet).forEach(b => b.onclick = () => { tab = b.dataset.wtab; if (P.sfx) P.sfx.click(); draw(); });
        $$('[data-fam]', sheet).forEach(b => b.onclick = () => { capFam = b.dataset.fam; if (P.sfx) P.sfx.click(); draw(); });
        $$('[data-warp]', sheet).forEach(b => b.onclick = () => { doSheetWarp(h, b.dataset.warp, null); });
        $$('[data-hunt]', sheet).forEach(b => b.onclick = () => {
          const z = D.HUNT_ZONES.find(x => x.id === b.dataset.hunt); if (!z) return;
          if (g.lv < z.lv) { toast(`Lv.${z.lv} 이상이 필요해요`); if (P.sfx) P.sfx.deny(); return; }
          doSheetWarp(h, z.map, { x: z.at[0] * P.World.TILE, y: z.at[1] * P.World.TILE });
        });
        $$('[data-varea]', sheet).forEach(b => b.onclick = () => {
          const v = D.VILLAGE_AREAS.find(x => x.id === b.dataset.varea); if (!v) return;
          doSheetWarp(h, 'village', { x: v.at[0] * P.World.TILE, y: v.at[1] * P.World.TILE });
        });
        $$('[data-cap]', sheet).forEach(b => b.onclick = () => {
          const id = b.dataset.cap; const sp = D.SPECIES[id]; const z = sp.zone; if (!z) return;
          if (g.lv < z.lv) { toast(`Lv.${z.lv} 이상이 필요해요 (권장 ${z.lv}레벨)`); if (P.sfx) P.sfx.deny(); return; }
          P.app.captureZone = { map: z.map, sp: id };
          if (doSheetWarp(h, z.map, { x: z.x * P.World.TILE, y: z.y * P.World.TILE }, { keepZone: true })) {
            toast(`🎯 포획 구역: ${sp.name} — ★Lv.1 베이비 출현 확률 UP!`, 2600);
            updateHud();
          }
        });
        $$('[data-rbcave]', sheet).forEach(b => b.onclick = () => {
          const c = D.REBIRTH_CAVES.find(x => x.id === b.dataset.rbcave); if (!c) return;
          if (g.lv < c.lv || (c.rbMin && g.rb < c.rbMin)) { toast(`조건 미달 — Lv.${c.lv}${c.rbMin ? ` · ${c.rbMin}환생 이상` : ''}`); if (P.sfx) P.sfx.deny(); return; }
          doSheetWarp(h, c.map, { x: c.at[0] * P.World.TILE, y: c.at[1] * P.World.TILE });
        });
        $$('[data-raidhub]', sheet).forEach(b => b.onclick = () => { h.close(); if (P.sfx) P.sfx.click(); openRaidHub(); });
        const capInp = sheet.querySelector('#cap-search');
        if (capInp) capInp.addEventListener('input', () => { capQ = capInp.value || ''; applyCapSearch(); });
        if (tab === 'capture') applyCapSearch();
      };
      draw();
    });
  }

  /* =====================================================================
     v4.1 레이드 허브 · 금속 파편 상점
     ===================================================================== */
  function openRaidHub() {
    openSheet((sheet, h) => {
      sheet.classList.add('sheet-v4');
      const draw = () => {
        const g = P.G; if (!P.Raid) return;
        const raid = P.Raid.resetDaily(g);
        const curBossId = P.Raid.currentBoss(g);
        const freeLeft = Math.max(0, D.RAID_DAILY_FREE - raid.freeUsed);
        const cards = D.RAID_BOSSES.map((b, i) => {
          const sp = D.SPECIES[b.sp]; const st = P.Raid.bossState(g, b.id); const un = P.Raid.unlocked(g, b.id);
          const cc = P.Raid.canChallenge(g, b.id);
          const prev = i > 0 ? D.RAID_BOSSES[i - 1] : null;
          return `<div class="raid-card ${un ? '' : 'locked'} ${b.id === curBossId ? 'cur' : ''}" data-raidboss="${b.id}">
            <div class="raid-art"><img src="${sp.img}" alt="" class="${sp.tint ? 'tinted' : ''}" style="--tint:${sp.tint || 'none'}"></div>
            <div class="raid-main">
              <div class="raid-name"><b>${esc(b.name)}</b> <span class="el-chip sm ${b.el}">${D.ELS[b.el].name}</span> <span class="tag">${esc(b.role)}</span>${b.id === curBossId ? '<span class="tag gold">현재 발견 보스</span>' : ''}</div>
              <div class="raid-sub">${esc(b.tag)} · <b>Lv.${st.stage} / ${D.RAID_MAX_STAGE}</b> · 누적 데미지 <b>${st.totalDamage.toLocaleString()}</b> · 클리어 ${st.cleared}회</div>
              <div class="raid-focus">${un ? '드롭: ' + esc(b.focus) : `🔒 ${prev ? esc(prev.name) + ' 클리어 시 발견' : ''}`}</div>
            </div>
            <div class="raid-act"><button class="btn btn-primary sm" data-raidgo="${b.id}" ${un && cc.ok ? '' : 'disabled'}>${un ? (cc.free ? '⚔ 무료 도전' : `⚔ 도전 (🍖 ${cc.cost})`) : '🔒 잠김'}</button></div>
          </div>`;
        }).join('');
        sheet.innerHTML = `<div class="sheet-head"><h3>⚔ 레이드 <span style="font-size:13px">거대 기계 보스</span></h3>
          <span class="stone-chip shard-chip">🔩 <b id="raid-shards">${g.metalShards || 0}</b></span>
          <button class="btn btn-primary sm" data-raidshop>🔩 레이드 상점</button>
          <button class="sheet-x" data-x>✕</button></div>
          <div class="v4-content raid-content">
            <div class="raid-summary">
              <div class="raid-sum"><small>금속 파편</small><b>🔩 ${g.metalShards || 0}</b></div>
              <div class="raid-sum"><small>오늘 무료 도전</small><b>${freeLeft > 0 ? '🎫 1회 남음' : `사용 완료 · 🍖 ${D.RAID_EXTRA_COST}개/회`}</b></div>
              <div class="raid-sum"><small>보유 고기</small><b>🍖 ${g.inv.meat || 0}</b></div>
              <div class="raid-sum"><small>영혼 조각 · 각성석</small><b>✨ ${g.inv.soulShard || 0} · 💠 ${P.Raid.stoneCount(g)}</b></div>
            </div>
            <div class="hint-card">보스마다 <b>Lv.1~${D.RAID_MAX_STAGE}</b> 단계가 있고 클리어할수록 다음 단계로 올라가요. 누적 데미지와 클리어 단계에 따라 <b>🔩 금속 파편</b>을 지급하고 레이드 상점에서 <b>전설/수호 펫 알 · 각성석 · 고등급 장비 · 포획/성장 열매</b>로 교환할 수 있어요.<br>일일 무료 도전 <b>${D.RAID_DAILY_FREE}회</b> 후에는 <b>구운 고기 ${D.RAID_EXTRA_COST}개</b>를 소모해요.</div>
            <div class="raid-list">${cards}</div>
          </div>`;
        sheet.querySelector('[data-x]').onclick = () => h.close();
        sheet.querySelector('[data-raidshop]').onclick = () => { if (P.sfx) P.sfx.click(); openRaidShop(() => { if (!h.closed) draw(); }); };
        $$('[data-raidgo]', sheet).forEach(b => b.onclick = () => {
          if (P.sfx) P.sfx.click();
          if (P.app.autoHunt) P.Battle.setAutoHunt(false);
          P.Battle.startRaidBattle(b.dataset.raidgo);
        });
      };
      draw();
    });
  }
  function openRaidShop(after) {
    openSheet((sheet, h) => {
      sheet.classList.add('sheet-v4');
      const draw = () => {
        const g = P.G; if (!P.Raid) return; P.Raid.ensure(g);
        const items = D.RAID_SHOP.map(it => `<div class="shop-row raid-item" data-shopid="${it.id}">
          <div class="ri-ic">${it.ic}</div>
          <div class="ri-main"><b>${esc(it.name)}</b><small>${esc(it.desc)}</small></div>
          <button class="btn ${g.metalShards >= it.cost ? 'btn-primary' : 'btn-ghost'} sm" data-buy="${it.id}" ${g.metalShards >= it.cost ? '' : 'disabled'}>🔩 ${it.cost}</button>
        </div>`).join('');
        sheet.innerHTML = `<div class="sheet-head"><h3>🔩 레이드 상점 <span style="font-size:13px">금속 파편</span></h3><span class="stone-chip shard-chip">🔩 <b id="shop-shards">${g.metalShards || 0}</b></span><button class="sheet-x" data-x>✕</button></div>
          <div class="v4-content raid-content">
            <div class="hint-card">레이드에서 모은 <b>🔩 금속 파편</b>으로 전설/수호 펫 알 · <b>각성석</b>(펫 각성 +3% 스탯) · 고등급 장비 · 포획/성장 열매를 교환해요. 각성석은 <b>펫정보 → ✦ 각성</b> 버튼으로 사용!</div>
            <div class="raid-shop-list">${items}</div>
          </div>`;
        sheet.querySelector('[data-x]').onclick = () => h.close();
        $$('[data-buy]', sheet).forEach(b => b.onclick = () => {
          const res = P.Raid.buy(P.G, b.dataset.buy);
          if (!res.ok) { if (P.sfx) P.sfx.deny(); toast(res.error || '교환할 수 없어요'); return; }
          if (P.sfx) P.sfx.coin();
          let msg = '교환 완료!';
          if (res.kind === 'egg') msg = `🥚 ${res.name} 부화! ${res.pet.grade}등급 · ${res.where === 'party' ? '파티 합류' : '우리(창고)로'}`;
          else if (res.kind === 'gear') msg = `⚔ ${res.item.name} (${res.item.grade}) 획득 — 인벤토리로!`;
          else { const it = D.RAID_SHOP_MAP[b.dataset.buy]; msg = `${it.ic} ${it.name} 교환 완료!`; }
          toast(msg, 2400); updateHud(); draw(); if (after) after();
        });
      };
      draw();
    }, { onClose: () => { if (after) after(); } });
  }

  /* ---------------- 설정 (사운드 · JSON 백업 · 슬롯) ---------------- */
  function openSettings() {
    openSheet((sheet, h) => {
      const draw = () => {
        const g = P.G;
        sheet.innerHTML = `<div class="sheet-head"><h3>⚙️ 설정 · 저장 백업</h3><button class="sheet-x" data-x>✕</button></div>
          <div class="sheet-body">
            <div class="set-row"><div class="set-main"><b>효과음</b><small>WebAudio 합성 사운드 (외부 음원 없음)</small></div><button class="switch ${P.audio.isOn() ? 'on' : ''}" data-sound></button></div>
            <div class="set-row"><div class="set-main"><b>자동사냥 AI (AUTO)</b><small>전투에서 주인공·펫·사냥봇이 자동으로 싸워요</small></div><button class="switch ${g.cfg.auto ? 'on' : ''}" data-auto></button></div>
            <div class="set-row"><div class="set-main"><b>경험치 배율</b><small>정통 ×1 (기본) / 쾌속 ×2 · 환생 초보자 버프(0환 +100% · 1환 +60% · 2환 +30%)는 별도 적용</small></div><div class="expmode-row"><button class="btn sm ${(g.cfg.expMode || 1) === 1 ? 'btn-primary' : 'btn-ghost'}" data-expmode="1">정통 ×1</button><button class="btn sm ${g.cfg.expMode === 2 ? 'btn-primary' : 'btn-ghost'}" data-expmode="2">쾌속 ×2</button></div></div>
            <div class="set-row"><div class="set-main"><b>저장 슬롯 ${Save.getActiveSlot() + 1}</b><small>자동 저장 중 · 마지막 저장 ${fmtTime(g.savedAt)}</small></div><button class="btn btn-primary sm" data-save>저장</button></div>
            <div class="slot-title">📤 내보내기 (저장 코드)</div>
            <textarea class="code-area" id="exp-code" readonly></textarea>
            <div class="barn-actions">
              <button class="btn btn-ghost" data-copy>📋 코드 복사</button>
              <button class="btn btn-ghost" data-download>💾 JSON 파일로 저장</button>
            </div>
            <div class="slot-title">📥 불러오기 (저장 코드 붙여넣기)</div>
            <textarea class="code-area" id="imp-code" placeholder="여기에 저장 코드(JSON)를 붙여넣고 '불러오기'를 눌러 주세요"></textarea>
            <div class="barn-actions">
              <button class="btn btn-primary" data-import>불러오기</button>
              <button class="btn btn-ghost" data-title>🏠 타이틀로 (저장 후)</button>
            </div>
            <div class="hint-card">이 게임은 독립 웹게임이에요. 저장은 이 브라우저의 <b>localStorage</b>에 슬롯별로 자동 저장되며, <b>저장 코드</b>를 복사해 다른 기기·브라우저에서 붙여넣으면 그대로 이어서 할 수 있어요.</div>
          </div>`;
        sheet.querySelector('[data-x]').onclick = () => h.close();
        sheet.querySelector('#exp-code').value = Save.exportCode();
        sheet.querySelector('[data-sound]').onclick = () => {
          const on = P.audio.toggle(); g.cfg.sound = on; Save.saveNow(); updateHud(); draw();
        };
        sheet.querySelector('[data-auto]').onclick = () => { P.Battle.toggleAuto(); Save.saveNow(); draw(); };
        $$('[data-expmode]', sheet).forEach(b => b.onclick = () => { g.cfg.expMode = +b.dataset.expmode; Save.saveNow(); if (P.sfx) P.sfx.click(); draw(); toast(`경험치 배율: ${g.cfg.expMode === 2 ? '쾌속 ×2' : '정통 ×1'}`); });
        sheet.querySelector('[data-save]').onclick = () => { Save.saveNow(); if (P.sfx) P.sfx.coin(); toast('저장했어요!'); draw(); };
        sheet.querySelector('[data-copy]').onclick = async () => {
          const ta = sheet.querySelector('#exp-code'); ta.focus(); ta.select();
          let ok = false;
          try { await navigator.clipboard.writeText(ta.value); ok = true; } catch (e) { try { ok = document.execCommand('copy'); } catch (e2) {} }
          toast(ok ? '저장 코드를 복사했어요!' : '복사가 막혔어요 — 코드를 길게 눌러 직접 복사해 주세요');
        };
        sheet.querySelector('[data-download]').onclick = () => {
          try {
            const blob = new Blob([Save.exportCode()], { type: 'application/json' });
            const a = document.createElement('a'); a.href = URL.createObjectURL(blob);
            a.download = `primordia-${g.name}-Lv${g.lv}.json`; document.body.appendChild(a); a.click();
            setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
            toast('JSON 파일로 저장했어요');
          } catch (e) { toast('다운로드를 시작할 수 없어요'); }
        };
        sheet.querySelector('[data-import]').onclick = async () => {
          const v = sheet.querySelector('#imp-code').value.trim(); if (!v) { toast('저장 코드를 붙여넣어 주세요'); return; }
          const ok = await confirmSheet({ title: '저장 코드를 불러올까요?', body: '지금 슬롯의 저장 내용이 <b>덮어씌워져요</b>.', ok: '불러오기', cancel: '취소', danger: true });
          if (!ok) return;
          const res = Save.importCode(v);
          if (!res.ok) { toast(res.error); return; }
          if (P.sfx) P.sfx.capOk();
          closeAllSheets(); toast(`불러오기 완료! ${res.save.name} Lv.${res.save.lv}`);
          P.World.enterMap(res.save.map || 'village', { x: res.save.x, y: res.save.y }, { silent: false });
          updateHud(); P.World.drawMiniMap(); P.Battle.syncAutoUi(); P.Battle.syncSpeedUi(); P.Battle.syncHuntUi();
        };
        sheet.querySelector('[data-title]').onclick = () => {
          Save.saveNow(); closeAllSheets();
          P.G = P.G; P.app.screen = 'title';
          document.getElementById('hud').classList.add('hidden');
          document.getElementById('title').classList.remove('hidden');
          if (P.sfx) P.sfx.click();
          refreshTitle();
          P.World.enterMap('village', null, { silent: true });
        };
      };
      draw();
    });
  }

  /* =====================================================================
     v4.0 전투설정 시트 — 3탭(기본설정 / 기타설정 / 페트설정)
     · 펫 포획 모드 ON + 레벨 조건 → AI모드·제자리 전투에서 주인공이 올가미 자동 투척
     · 기본값은 P.G.cfg.bs (D.BATTLE_SETTINGS_DEFAULT) 에 저장·유지
     ===================================================================== */
  function openBattleSettings() {
    openSheet((sheet, h) => {
      sheet.classList.add('sheet-v4');
      let tab = 'base';
      const bs = () => { const g = P.G; if (!g.cfg) g.cfg = {}; if (!g.cfg.bs) g.cfg.bs = Object.assign({}, D.BATTLE_SETTINGS_DEFAULT); return g.cfg.bs; };
      const chk = (key, label) => `<div class="bs-row"><button class="bs-chk ${bs()[key] ? 'on' : ''}" data-bs-chk="${key}">${bs()[key] ? '✔' : ''}</button><span class="bs-label">${label}</span></div>`;
      const pct = (key, min, max, step) => `<div class="bs-num"><button data-bs-dec="${key}" data-min="${min == null ? 0 : min}" data-step="${step || 5}">−</button><b data-bs-val="${key}">${bs()[key]}%</b><button data-bs-inc="${key}" data-max="${max == null ? 100 : max}" data-step="${step || 5}">+</button></div>`;
      const lvnum = (key) => `<div class="bs-num"><button data-bs-dec="${key}" data-min="1" data-step="1" data-isint="1">−</button><b data-bs-val="${key}">${bs()[key]}</b><button data-bs-inc="${key}" data-max="150" data-step="1" data-isint="1">+</button></div>`;
      const sel = (key, opts) => `<select class="bs-sel" data-bs-sel="${key}">${opts.map(([v, t]) => `<option value="${v}" ${bs()[key] === v ? 'selected' : ''}>${t}</option>`).join('')}</select>`;
      const draw = () => {
        let body = '';
        if (tab === 'base') {
          /* v4.1: 장착된 공용 습득 스킬을 펫의 행동 드롭다운에 자동 연동 */
          const eqEx = [];
          allPets(P.G).concat(P.G.accountBox || []).forEach(p => (p.extraSkills || []).forEach(n => { if (D.COMMON_SKILLS[n] && eqEx.indexOf(n) < 0) eqEx.push(n); }));
          const petOpts = [['skill', '고유 스킬'], ['attack', '일반 공격']].concat(eqEx.map(n => ['ex:' + n, `${n} (공용)`]));
          /* 저장된 값이 아직 옵션에 없으면(미장착 스킬) 표시용으로 추가 */
          [bs().petFirst, bs().petNormal].forEach(v => { if (typeof v === 'string' && v.indexOf('ex:') === 0 && !petOpts.some(o => o[0] === v) && D.COMMON_SKILLS[v.slice(3)]) petOpts.push([v, `${v.slice(3)} (공용 · 미장착)`]); });
          body = `<div class="bs-sec">나의행동</div>
            <div class="bs-line"><span class="bs-k">첫턴행동</span>${sel('heroFirst', [['spell', '주술 사용'], ['attack', '일반 공격'], ['guard', '방어']])}<span class="bs-k">일반행동</span>${sel('heroNormal', [['spell', '주술 사용'], ['attack', '일반 공격']])}</div>
            <div class="bs-sec">펫의행동</div>
            <div class="bs-line"><span class="bs-k">첫턴행동</span>${sel('petFirst', petOpts)}<span class="bs-k">일반행동</span>${sel('petNormal', petOpts)}</div>
            <div class="hint-card">💡 펫의 행동에 <b>공용 습득 스킬</b>(배수의 진 · 3단 공격 · 일격필살 · 충성 수호 · 치유 호흡 · 방어 돌파)을 고르면 그 스킬을 우선 사용해요. 펫정보 → <b>페트의 기술</b> 탭에서 2칸 슬롯을 1탭으로 교체할 수 있어요.</div>
            <div class="bs-sec">체력설정</div>
            <div class="bs-line">${chk('hpSpell', '주술 사용')}${pct('hpSpellPct')}${chk('hpPet', '페트')}${pct('hpPetPct')}</div>
            <div class="bs-line">${chk('hpItem', '아이템')}${pct('hpItemPct')}</div>
            <div class="bs-sec">부활설정</div>
            <div class="bs-line">${chk('reviveSpell', '주술 사용')}${chk('reviveItem', '아이템')}</div>
            <div class="bs-sec">기력설정</div>
            <div class="bs-line">${chk('mpItem', '아이템')}${pct('mpItemPct')}${chk('mpRecover', '기력량')}${pct('mpRecoverPct')}</div>
            <div class="hint-card">💡 <b>기력(MP) 설정</b> — <b>아이템 %</b> 이하이면 보유한 <b>기력열매</b>(MP +25)를 사용해요.<br>· <b>기력량 %</b> 이하이면 전투 중 <b>자동 기력 회복</b> — 기력열매가 있으면 열매로, 없으면 <b>방어 태세</b>(피해 -50% · MP +30%)로 회복해요 (AI모드·제자리 자동사냥 포함 · 로그 ‘💧 기력 자동 회복’).</div>`;
        } else if (tab === 'other') {
          body = `<div class="bs-sec">기타설정</div>
            <div class="bs-line">${chk('otherSpell', '주술 사용')}${pct('otherSpellPct')}</div>
            <div class="bs-line">${chk('otherItem', '아이템 사용')}${pct('otherItemPct')}</div>
            <div class="bs-line">${chk('otherMpRecover', '기력회복')}${pct('otherMpRecoverPct')}</div>
            <div class="bs-line">${chk('dropAllMeat', '고기 모두 버리기')}</div>
            <div class="bs-line">${chk('autoMeat', '고기 자동 사용')}</div>
            <div class="bs-line">${chk('autoStack', '템 자동 겹치기')}</div>
            <div class="hint-card">💡 기타설정은 <b>전투가 끝날 때마다(승리·도주)</b> 자동 적용돼요.<br>
              · <b>주술 사용 %</b>: 체력이 이 % 이하 → 생명의 치유 주술(MP 소모)<br>
              · <b>아이템 사용 %</b>: 체력이 이 % 이하 → 구운 고기(HP +60)<br>
              · <b>기력회복 %</b>: 기력(MP)이 이 %보다 적으면 이 %까지 회복<br>
              · <b>고기 자동 사용</b>: 체력이 가득 찰 때까지 고기 · <b>고기 모두 버리기</b>: 전투 후 고기 전부 버림 · <b>템 자동 겹치기</b>: 장비 가방 정리</div>`;
        } else {
          body = `<div class="bs-sec">페트설정</div>
            <div class="bs-line">${chk('petLvOn', '레벨 조건')}${lvnum('petLvMax')}<span class="bs-hint">이하의 적만 포획 대상</span></div>
            <div class="bs-line">${chk('petCapture', '펫 포획 모드')}</div>
            <div class="bs-sec">펫잡러 자동화</div>
            <div class="bs-line"><button class="bs-chk ${bs().petCapFlee ? 'on' : ''}" data-bs-petflee>${bs().petCapFlee ? '✔' : ''}</button><span class="bs-label">1레벨 없으면 자동 도망</span><span class="bs-hint">펫 포획 모드 ON일 때 · 보스/레이드/퀘스트 전투는 제외</span></div>
            <div class="bs-line"><span class="bs-k">목표 등급 미만 자동 방생</span>${sel('petKeepGrade', D.PET_KEEP_GRADES)}<span class="bs-hint">포획 직후 즉시 방생</span></div>
            <div class="hint-card">ON이면 <b>AI모드 / 제자리 자동사냥</b>에서도 레벨 조건 이하의 적을 때려죽이지 않고 <b>주인공이 올가미를 자동 투척</b>합니다.<br>· 포획 성공 시 <b>★ 1렙 육성</b> 배지(성장 100%) / 레벨 조건 미달은 <b>야생 포획</b>(0.86~0.92)<br>· <b>1레벨 없으면 자동 도망</b>: 적 중 Lv.1이 0마리면 전투 없이 즉시 이탈 — 제자리 자동사냥과 결합하면 1렙 탐색이 빠르게 반복됩니다!<br>· <b>목표 등급 미만 자동 방생</b>: 설정 등급보다 낮은 펫은 파티/창고에 넣지 않고 즉시 방생(해당 석기 환급 + 로그·토스트)!<br>· 올가미가 없거나 가방이 가득 차면 자동으로 일반 공격으로 전환됩니다.</div>
            <div class="bs-line"><span class="bs-k">현재 올가미</span><b>🪢 ${(P.G.inv.lasso || 0) + (P.G.inv.lasso2 || 0) + (P.G.inv.lasso3 || 0)}개</b><span class="bs-k">파티/우리</span><b>${P.G.party.length}/${D.PARTY_MAX} · ${P.G.box.length}/${D.BOX_MAX}</b></div>`;
        }
        sheet.innerHTML = `<div class="sheet-head"><h3>⚔️ 전투설정</h3><button class="sheet-x" data-x>✕</button></div>
          <div class="v4-main"><div class="v4-content bs-content">
            <div class="bs-tabs">
              <button class="bs-tab ${tab === 'base' ? 'on' : ''}" data-bstab="base">기본설정</button>
              <button class="bs-tab ${tab === 'other' ? 'on' : ''}" data-bstab="other">기타설정</button>
              <button class="bs-tab ${tab === 'pet' ? 'on' : ''}" data-bstab="pet">페트설정</button>
            </div>
            <div class="bs-body">${body}</div>
          </div></div>`;
        sheet.querySelector('[data-x]').onclick = () => h.close();
        $$('[data-bstab]', sheet).forEach(b => b.onclick = () => { tab = b.dataset.bstab; if (P.sfx) P.sfx.click(); draw(); });
        $$('[data-bs-chk]', sheet).forEach(b => b.onclick = () => { const k = b.dataset.bsChk; bs()[k] = !bs()[k]; Save.autosave(); if (P.sfx) P.sfx.click(); draw(); });
        $$('[data-bs-petflee]', sheet).forEach(b => b.onclick = () => { bs().petCapFlee = !bs().petCapFlee; Save.autosave(); if (P.sfx) P.sfx.click(); draw(); });
        $$('[data-bs-sel]', sheet).forEach(s => s.onchange = () => { bs()[s.dataset.bsSel] = s.value; Save.autosave(); if (P.sfx) P.sfx.click(); });
        $$('[data-bs-inc]', sheet).forEach(b => b.onclick = () => {
          const k = b.dataset.bsInc, step = +b.dataset.step || 5, max = b.dataset.max != null ? +b.dataset.max : 100;
          const v = Math.min(max, (bs()[k] | 0) + step); bs()[k] = v; Save.autosave(); if (P.sfx) P.sfx.click(); draw();
        });
        $$('[data-bs-dec]', sheet).forEach(b => b.onclick = () => {
          const k = b.dataset.bsDec, step = +b.dataset.step || 5, min = b.dataset.min != null ? +b.dataset.min : 0;
          const v = Math.max(min, (bs()[k] | 0) - step); bs()[k] = v; Save.autosave(); if (P.sfx) P.sfx.click(); draw();
        });
      };
      draw();
    });
  }

  /* ---------------- 기능 퀵 팝업 (2×5 클래식 반투명 갈색 버튼) ---------------- */
  function openQuickMenu(force) {
    const qm = document.getElementById('quick-menu'); if (!qm) return;
    const show = force != null ? !!force : qm.classList.contains('hidden');
    qm.classList.toggle('hidden', !show);
    if (show && P.sfx) P.sfx.click();
  }
  function closeQuickMenu() { const qm = document.getElementById('quick-menu'); if (qm) qm.classList.add('hidden'); }
  function quickAction(id) {
    closeQuickMenu();
    const g = P.G; const cur = P.World.cur;
    if (P.sfx) P.sfx.click();
    if (id === 'warp') { openWarp(); return; }
    if (id === 'bsettings') { openBattleSettings(); return; }
    if (id === 'bstart') {
      if (P.BT && P.BT.active) { toast('이미 전투 중이에요'); return; }
      if (!cur || cur.def.safe) { toast('사냥터에서만 전투를 시작할 수 있어요'); return; }
      closeAllSheets(); P.Battle.startEncounter(cur.id, null, {}); return;
    }
    if (id === 'bend') {
      if (P.BT && P.BT.active) { P.Battle.abortBattle(); toast('⚔ 전투를 종료했어요'); }
      else toast('지금은 전투 중이 아니에요');
      return;
    }
    if (id === 'village') { closeAllSheets(); P.World.warpTo('village'); return; }
    if (id === 'rbcalc') { openRebirthCalc(); return; }
    if (id === 'autohunt') { if (P.BT && P.BT.active) toast('전투 바의 제자리 버튼을 눌러 주세요'); else P.Battle.toggleAutoHunt(); return; }
    if (id === 'autoquest') { if (P.Quest) P.Quest.toggleAuto(); return; }
    if (id === 'bots') { openBots(); return; }
    if (id === 'raid') { openRaidHub(); return; }
    if (id === 'save') { Save.saveNow(); toast('💾 저장 완료!'); if (P.sfx) P.sfx.coin(); return; }
  }

  /* ---------------- 환포 계산기 모달 — (A) 게임 환생 (B) 클래식 만포 시뮬레이터 (엑셀 수정본) (C) 추천 스탯 빌드 4종 ---------------- */
  const CLASSIC_ROUND_LABEL = ['0→1환', '1→2환', '2→3환', '3→4환', '4→5환'];
  function distributeByWeight(total, w) {
    const keys = ['hp', 'def', 'atk', 'spd'];
    const sum = (w.hp || 0) + (w.atk || 0) + (w.def || 0) + (w.spd || 0) || 1;
    const raw = {}; let used = 0;
    keys.forEach(k => { raw[k] = total * (w[k] || 0) / sum; used += Math.floor(raw[k]); });
    const out = {}; keys.forEach(k => { out[k] = Math.floor(raw[k]); });
    let left = total - used;
    const order = keys.slice().sort((a, b) => (raw[b] - Math.floor(raw[b])) - (raw[a] - Math.floor(raw[a])));
    for (let i = 0; left > 0 && i < 2000; i++) { out[order[i % 4]]++; left--; }
    return out;
  }
  /**
   * 클래식 만포 시뮬레이터 — 만포 (version 1).xlsx 의 G16·반올림 오류 수정본
   *  K = Math.round(합계/12 + 누적환포퀘/4 + (누적 MIN(lv,140) − 85×회차)/4)   ← 전 회차 일관 ROUND (K28 ROUNDDOWN 버그 수정)
   *  환생 후 실제 스탯 = (이전 실제 스탯 / 합계 실제) × K + 0.5
   *  표기 스탯 = Math.floor(실제 스탯) 일관 (G30 ROUND 버그·음수 잔여 방지)
   *  잔여 이월: 다음 환생 전 실제 = 현재 표기 + (이전 실제 − 이전 표기)
   *  받는 총 포인트 = SUM(표기) + 환생 보너스(10,20,30,40,50) · G16 = 완력 + 이전 실제 − 이전 표기 (하드코딩 203 수정)
   */
  function classicSim(cfg) {
    const C = D.CLASSIC_CONST;
    const levels = cfg.levels.slice(); const before = cfg.before || null;
    const weights = cfg.weights || { hp: 2, atk: 4, def: 0, spd: 4 };
    const firstQ = Math.max(0, cfg.firstQuestQ == null ? C.quest : cfg.firstQuestQ);
    let frac = [0, 0, 0, 0]; let prevPts = C.quest;
    let cumLv = 0, cumQ = 0; const rounds = [];
    for (let r = 0; r < 5; r++) {
      const lv = levels[r];
      let I, d;
      if (before) {
        I = (lv - 1) * 3 + prevPts;
        d = { hp: before[r][0], def: before[r][1], atk: before[r][2], spd: I - before[r][0] - before[r][1] - before[r][2] };
      } else if (r === 0) {
        d = { hp: cfg.start.hp, def: cfg.start.def, atk: cfg.start.atk, spd: cfg.start.spd }; I = d.hp + d.def + d.atk + d.spd;
      } else {
        I = (lv - 1) * 3 + prevPts; d = distributeByWeight(I, weights);
      }
      const q = r === 0 ? firstQ : C.quest;
      cumLv += Math.min(lv, C.capLv); cumQ += q;
      const K = Math.round(I / 12 + cumQ / 4 + (cumLv - C.floorLv * (r + 1)) / 4);
      const actual = { hp: d.hp + frac[0], def: d.def + frac[1], atk: d.atk + frac[2], spd: d.spd + frac[3] };
      const sumA = actual.hp + actual.def + actual.atk + actual.spd;
      const afterA = {}, afterD = {};
      ['hp', 'def', 'atk', 'spd'].forEach(k => { afterA[k] = sumA > 0 ? actual[k] / sumA * K + 0.5 : 0; afterD[k] = Math.floor(afterA[k]); });
      frac = ['hp', 'def', 'atk', 'spd'].map(k => afterA[k] - afterD[k]);
      const J = C.bonus[r];
      const sumD = afterD.hp + afterD.def + afterD.atk + afterD.spd;
      const pts = sumD + J;
      rounds.push({ r: r + 1, label: CLASSIC_ROUND_LABEL[r], lv, I, q, cumQ, cumLv, K, disp: d, afterA, afterD, sumD, J, pts,
        noNeg: d.hp >= 0 && d.def >= 0 && d.atk >= 0 && d.spd >= 0 && afterD.hp >= 0 && afterD.def >= 0 && afterD.atk >= 0 && afterD.spd >= 0 });
      prevPts = pts;
    }
    const last = rounds[4]; const a = last.afterA;
    const abil = {
      hp: Math.floor((a.hp * 4 + a.def + a.atk + a.spd) * 100) / 100,
      atk: Math.floor((a.atk + a.def * 0.1 + a.hp * 0.1 + a.spd * 0.05) * 100) / 100,
      def: Math.floor((a.def + a.hp * 0.1 + a.atk * 0.1 + a.spd * 0.05) * 100) / 100,
      spd: Math.floor(a.spd * 100) / 100
    };
    return { rounds, final: { disp: last.afterD, sumD: last.sumD, pts: last.pts, actual: a, abil, noNeg: rounds.every(x => x.noNeg) } };
  }
  function classicSimCharacter(g, buildId) {
    const build = buildId ? (D.BUILD_PRESETS || []).find(b => b.id === buildId) : null;
    const allocSum = (g.alloc.hp || 0) + (g.alloc.atk || 0) + (g.alloc.def || 0) + (g.alloc.spd || 0);
    const w = build ? build.weights : Save.statWeightsFor(g);
    const target = allocSum > 0 ? allocSum : (Math.max(1, Math.min(g.lv || 1, D.CLASSIC_CONST.capLv)) - 1) * 3 + 20;
    const sw = build ? w : (allocSum > 0 ? { hp: g.alloc.hp, atk: g.alloc.atk, def: g.alloc.def, spd: g.alloc.spd } : w);
    const start = distributeByWeight(target, sw);
    const levels = [Math.max(1, g.lv || 1), 140, 140, 140, 140];
    const sim = classicSim({ levels, before: null, start, weights: sw, firstQuestQ: (g.qline && g.qline.bonus) || 0 });
    return { sim, build, start };
  }
  function rbCalcRows(g) {
    const allocSum = (g.alloc.hp || 0) + (g.alloc.atk || 0) + (g.alloc.def || 0) + (g.alloc.spd || 0);
    const quest = (g.qline && g.qline.bonus) || 0;
    return D.RB_STAGES.map(s => {
      const base = Math.floor(allocSum / s.ratio);
      return { n: s.n, ratio: s.ratio, pct: Math.round(1000 / s.ratio) / 10, color: s.color, colorName: s.colorName, roman: s.roman,
        maxLv: D.maxHeroLv(s.n), base, bonus: quest, pts: base + quest, next: (g.rb || 0) + 1 === s.n, done: (g.rb || 0) >= s.n };
    });
  }
  function openRebirthCalc() {
    openSheet((sheet, h) => {
      sheet.classList.add('sheet-v4');
      let tab = 'char', buildId = null, slot = 1;
      const draw = () => {
        const g = P.G; const rp = rebirthPoints(g);
        const rows = rbCalcRows(g);
        const bonusTxt = rp.bonusList.length ? rp.bonusList.map(b => `${esc(b.title)} +${b.pts}P`).join(' · ') : '완료한 환포 보너스 퀘스트 없음';
        let sim, simTitle = '', simModeTxt = '';
        if (tab === 'dual' || tab === 'speed') {
          const pr = D.CLASSIC_PRESETS[tab];
          sim = classicSim({ levels: pr.levels, before: pr.before, firstQuestQ: D.CLASSIC_CONST.quest });
          simTitle = `${pr.name} 프리셋 · 노환~5환`;
          simModeTxt = `회차별 환포 퀘스트 ${D.CLASSIC_CONST.quest} 가정`;
        } else {
          const r = classicSimCharacter(g, buildId);
          sim = r.sim;
          const bd = buildId ? D.BUILD_PRESETS.find(b => b.id === buildId) : null;
          simTitle = bd ? `현재 캐릭터 · 추천 빌드 '${bd.name}' 기준` : '현재 캐릭터 스탯 기준';
          simModeTxt = `환포 퀘스트 1회차 = 게임 완료분 ${rp.quest}P${rp.quest ? '' : ' (완료 0)'} · 2회차~ ${D.CLASSIC_CONST.quest} 가정`;
        }
        const simRows = sim.rounds.map(x => `<div class="sim-row" data-r="${x.r}">
            <span class="sim-l">${x.label}</span>
            <span class="sim-lv">Lv.${x.lv}</span>
            <span class="sim-k"><b>${x.K}</b></span>
            <span class="sim-disp">체${x.afterD.hp} 건${x.afterD.def} 완${x.afterD.atk} 순${x.afterD.spd}</span>
            <span class="sim-pts"><b>${x.pts}</b><em>+${x.J}</em></span>
          </div>`).join('');
        const fx = sim.final;
        const builds = D.BUILD_PRESETS.map(b => `<div class="build-card ${buildId === b.id ? 'on' : ''}" data-build="${b.id}">
            <div class="bc-head"><b>${b.icon} ${b.name}</b><span class="tag">${b.use}</span></div>
            <div class="bc-ratio">${b.ratio}</div>
            <div class="bc-desc">${b.desc}</div>
            <div class="bc-w">10칸 가중치 — 체 ${b.weights.hp} · 완 ${b.weights.atk} · 건 ${b.weights.def} · 순 ${b.weights.spd}</div>
            <button class="btn btn-primary sm" data-bapply="${b.id}">프리셋에 적용</button>
          </div>`).join('');
        sheet.innerHTML = `<div class="sheet-head"><h3>🧮 환포 계산기</h3><button class="sheet-x" data-x>✕</button></div>
          <div class="sheet-body rbc-sheet">
            <div class="rbc-tabs">
              <button class="rbc-tab ${tab === 'char' ? 'on' : ''}" data-rbctab="char">현재 캐릭터</button>
              <button class="rbc-tab ${tab === 'dual' ? 'on' : ''}" data-rbctab="dual">클래식 듀얼</button>
              <button class="rbc-tab ${tab === 'speed' ? 'on' : ''}" data-rbctab="speed">클래식 순캐</button>
            </div>

            <div class="slot-title">🌀 게임 환생 — 다음 환생 초기 스탯 포인트</div>
            <div class="stat-grid">
              <div class="stat-box"><small>기본 환포 (누적 스탯 ÷ ${rp.stage.ratio})</small><b id="rbc-base">${rp.base} P</b></div>
              <div class="stat-box"><small>퀘스트 보너스 환포 (누적)</small><b id="rbc-bonus">${rp.quest} P</b></div>
              <div class="stat-box rbc-tot"><small>예상 총 초기 스탯 포인트</small><b id="rbc-total">${rp.total} P</b></div>
              <div class="stat-box"><small>미분배 스탯 (환생 시 소멸)</small><b id="rbc-free">${rp.freeLost} P</b></div>
            </div>
            <div class="hint-card">기본 환포 = ⌊투자 스탯 ${rp.allocSum} P ÷ ${rp.stage.ratio}⌋ = <b id="rbc-base2">${rp.base} P</b> · 퀘스트 보너스 = <b>${rp.quest} P</b> (${bonusTxt}) → <b>총 <span id="rbc-total2">${rp.total} P</span></b><br>
              ⚠️ 미분배 스탯 ${rp.freeLost} P는 환생 시 <b>사라집니다</b> — 환생 전에 다 써 주세요!<br>
              🔄 환생 완료 시 <b>퀘스트 클리어 기록·환포 보너스 초기화</b> → 다음 환생에서 환포 보너스 퀘스트(🌀 오형제의 시험 +30 · 채석장의 비밀 +15)를 다시 클리어해 누적 가능!</div>
            <div class="rbc-list">
              ${rows.map(r => `<div class="rbc-row ${r.next ? 'next' : ''} ${r.done ? 'done' : ''}" data-n="${r.n}">
                <span class="rbc-roman" style="color:${r.color}">${r.roman}</span>
                <span class="rbc-n">${r.n}환생</span>
                <span class="rbc-ratio">환포 1/${r.ratio} · 최대 Lv.${r.maxLv}</span>
                <span class="rbc-pts">기본 <b class="rbc-base">${r.base}</b> + 보너스 <b class="rbc-bonus">${r.bonus}</b> = <b class="rbc-total">${r.pts} P</b></span>
              </div>`).join('')}
            </div>

            <div class="slot-title">📐 클래식 만포 시뮬레이터 — <span id="sim-title">${simTitle}</span></div>
            <div class="hint-card">${simModeTxt}<br>K = round(합계/12 + 누적환포퀘/4 + (누적 MIN(lv,140) − 85×회차)/4) · 환생 후 실제 스탯 = 이전 실제/합계 × K + 0.5 · 표기 = ⌊실제⌋ (일관) · 잔여 이월 · 받는 포인트 = SUM(표기) + 환생 보너스(10·20·30·40·50)</div>
            <div class="sim-table" data-noneg="${fx.noNeg ? 1 : 0}">
              <div class="sim-row head"><span class="sim-l">회차</span><span class="sim-lv">레벨</span><span class="sim-k">계수 K</span><span class="sim-disp">환생 후 표기 (체/건/완/순)</span><span class="sim-pts">받는 포인트</span></div>
              ${simRows}
            </div>
            <div class="sim-final">
              <div><small>5환 최종 표기 스탯 합계</small><b id="sim-sum">${fx.sumD}</b></div>
              <div><small>5환 최종 받는 총 포인트</small><b id="sim-pts">${fx.pts}</b></div>
              <div><small>내구력</small><b>${fx.abil.hp} <em>(${Math.floor(fx.abil.hp)})</em></b></div>
              <div><small>공격력</small><b>${fx.abil.atk} <em>(${Math.floor(fx.abil.atk)})</em></b></div>
              <div><small>방어력</small><b>${fx.abil.def} <em>(${Math.floor(fx.abil.def)})</em></b></div>
              <div><small>순발력</small><b>${fx.abil.spd} <em>(${Math.floor(fx.abil.spd)})</em></b></div>
            </div>
            <div class="hint-card">실제 능력치 변환 — 내구력 = 체×4+건+완+순 · 공격력 = 완+건×0.1+체×0.1+순×0.05 · 방어력 = 건+체×0.1+완×0.1+순×0.05 · 순발력 = 순<br>${fx.noNeg ? '✅ 음수 스탯 없음 (G16 = 완력+이전 실제−이전 표기 수정 · 전 회차 일관 반올림 적용)' : '⚠️ 음수 스탯 발생!'}</div>

            <div class="slot-title">💡 추천 스탯 빌드 4종 — <span class="muted" style="font-weight:700;font-size:12px">카드를 누르면 '현재 캐릭터' 시뮬레이터에 반영 · [프리셋에 적용]은 스탯 프리셋 슬롯에 저장</span></div>
            <div class="bslot-row">저장 슬롯: ${[1, 2, 3, 4].map(n => `<button class="sp-slot ${slot === n ? 'on' : ''}" data-bslot="${n}">${n}</button>`).join('')} <span class="bc-w">현재 활성 프리셋: [${g.activePreset}]${g.autoStat ? ' · ⚡ 자동 분배 ON' : ''}</span></div>
            <div class="build-grid">${builds}</div>
            <div class="dlg-acts"><button class="btn btn-ghost" data-x2>닫기</button></div>
          </div>`;
        sheet.querySelector('[data-x]').onclick = () => h.close();
        sheet.querySelector('[data-x2]').onclick = () => h.close();
        $$('[data-rbctab]', sheet).forEach(b => b.onclick = () => { tab = b.dataset.rbctab; if (P.sfx) P.sfx.click(); draw(); });
        $$('[data-bslot]', sheet).forEach(b => b.onclick = () => { slot = +b.dataset.bslot; if (P.sfx) P.sfx.click(); draw(); });
        $$('[data-build]', sheet).forEach(c => c.onclick = (e) => {
          if (e.target && e.target.closest && e.target.closest('[data-bapply]')) return;
          buildId = (buildId === c.dataset.build) ? null : c.dataset.build;
          tab = 'char'; if (P.sfx) P.sfx.click(); draw();
        });
        $$('[data-bapply]', sheet).forEach(b => b.onclick = (e) => {
          e.stopPropagation();
          const bd = D.BUILD_PRESETS.find(x => x.id === b.dataset.bapply); if (!bd) return;
          g.statPresets[slot] = Object.assign({}, bd.weights);
          g.activePreset = slot;
          Save.saveNow(); if (P.sfx) P.sfx.buff();
          toast(`✅ '${bd.name}' → 스탯 프리셋 [${slot}]에 저장 & 활성화! (캐릭터 상태 → ⚡ 자동 분배 ON 가능)`, 2600);
          buildId = bd.id; tab = 'char'; draw();
        });
      };
      draw();
    });
  }

  /* ---------------- 퀘스트라인 (뿌야의 여정) + 자동 진행 ---------------- */
  function openQuestLine() {
    openSheet((sheet, h) => {
      sheet.classList.add('sheet-v4');
      const draw = () => {
        const g = P.G;
        const meta = P.Quest.questMeta(g);
        const cur = meta.cur;
        const stepsHtml = cur ? cur.q.steps.map((s, i) => `<div class="ql-step ${i < cur.idx ? 'done' : i === cur.idx ? 'cur' : ''}">
            <span class="ql-dot">${i < cur.idx ? '✔' : i === cur.idx ? '▶' : (i + 1)}</span><span>${esc(s.label)}</span></div>`).join('') : '';
        const chapters = P.Quest.QUESTS.filter(q => q.id.indexOf('q4') !== 0).map(q => {
          const done = q.token ? !!meta.tokens[q.token] : !!meta.done[q.id];
          return `<div class="ql-ch ${cur && cur.q.id === q.id ? 'on' : ''} ${done ? 'done' : ''}"><b>${q.chapter}</b> ${esc(q.title)} <small>Lv.${q.reqLv}+${q.rbMin ? ` · ${q.rbMin}환생+` : ''}</small>${q.rbBonus ? `<span class="tag gold ql-bonus">🌀 환포 보너스 +${q.rbBonus}P</span>` : ''}${q.token ? '<span class="tag">🏅 증표</span>' : ''}</div>`;
        }).join('');
        sheet.innerHTML = `<div class="sheet-head"><h3>🎯 퀘스트라인 · 뿌야의 여정</h3><button class="sheet-x" data-x>✕</button></div>
          <div class="sheet-body">
            <div class="ql-tokens">
              ${P.Quest.TOKEN_KEYS.map(k => `<span class="tag ${meta.tokens[k] ? 'green' : ''}">🏅 ${P.Quest.TOKEN_NAMES[k]}</span>`).join('')}
              <span class="tag ${meta.flags.quarry ? 'green' : ''}">⛏ 채석장</span>
              <span class="tag gold">🌀 환포 보너스 누적 <b>+${meta.bonus || 0}P</b></span>
              ${meta.bonusList.map(b => `<span class="tag green">✔ ${esc(b.title)} +${b.pts}P</span>`).join('')}
            </div>
            <div class="quest-card">
              <div class="q-name">${cur ? `${cur.q.id.startsWith('q4') ? '4대 증표' : cur.q.chapter} · ${esc(cur.q.title)}` : '🎉 지금은 진행할 퀘스트가 없어요'}${cur && cur.q.rbBonus ? ` <span class="tag gold ql-bonus">🌀 환포 보너스 +${cur.q.rbBonus}P</span>` : ''}</div>
              <div class="q-desc">${cur ? esc(cur.q.desc) : (g.rb >= 6 ? '태초의 여정을 모두 마쳤어요!' : (g.lv < 80 ? `Lv.80 이상이 되면 4대 증표 퀘스트가 열려요 (현재 Lv.${g.lv})` : '모든 조건을 확인해 주세요.'))}</div>
              <div class="ql-steps">${stepsHtml}</div>
              <div class="dlg-acts">
                <button class="btn btn-primary btn-xl" data-qauto ${P.Quest.running ? 'disabled' : ''}>▶ 자동 진행 시작</button>
                <button class="btn btn-primary" data-qone ${P.Quest.running || !cur ? 'disabled' : ''}>한 단계 진행</button>
                <button class="btn btn-ghost" data-qstop ${P.Quest.running ? '' : 'disabled'}>■ 중지</button>
              </div>
              <div class="hint-card">자동 진행: NPC 대화 → 해당 구역 자동 워프 → 자동 전투/포획(★Lv.1) → 완료 보고·보상 수령까지 한 번에!<br>화면 상단 알약에서 언제든 중지할 수 있어요.</div>
            </div>
            <div class="slot-title">📖 챕터</div>
            <div class="ql-chapters">${chapters}</div>
          </div>`;
        sheet.querySelector('[data-x]').onclick = () => h.close();
        const qa = sheet.querySelector('[data-qauto]'); if (qa) qa.onclick = () => { h.close(); if (P.Quest) P.Quest.startAuto(); };
        const qo = sheet.querySelector('[data-qone]'); if (qo) qo.onclick = async () => { if (P.Quest && !P.Quest.running) { await P.Quest.runOne(true); draw(); } };
        const qs = sheet.querySelector('[data-qstop]'); if (qs) qs.onclick = () => { if (P.Quest) P.Quest.stop(); draw(); };
      };
      draw();
    });
  }

  /* ---------------- 유인 구슬 사용 ---------------- */
  function useLure() {
    const g = P.G; const cur = P.World.cur;
    if (P.BT && P.BT.active) return;
    if (!cur || cur.def.safe) { toast('🔮 유인 구슬은 사냥터에서만 쓸 수 있어요'); return; }
    if ((g.lureLeft || 0) > 0) { toast(`🔮 이미 유인 구슬 연속 전투 중이에요 (남은 ${g.lureLeft}회)`); return; }
    if ((g.inv.lure || 0) <= 0) { toast('🔮 유인 구슬이 없어요 — 만물 상점에서 살 수 있어요 (🪨 200)'); return; }
    g.inv.lure--; g.lureLeft = 20; Save.saveNow(); updateHud();
    if (P.sfx) P.sfx.spell();
    toast('🔮 유인 구슬 사용! 제자리에서 연속 전투 20회 (파티장 모드)');
    P.Battle.startEncounter(cur.id, null, { chain: true });
  }

  P.UI = {
    CS,
    toast, openSheet, closeAllSheets, topSheet, confirmSheet, wipe, updateHud, hudTick,
    refreshTitle, renderSlots, openCreate, closeCreate, updateCreateUI, renderAttrUi, renderAttrPreview, startNewGame, enterField,
    fullHeal, openHealer, openShop, openStatus, openGear, openCraft, openKeeper, openPetDetail, openCaptureResult, growthBlockHtml,
    openRebirth, doRebirth, rebirthRequirement, openQuests, openMail, openBots, openDex, openDexDetail, openBigMap, drawBigMap, openWarp, openSettings, useLure,
    openBattleSettings, openQuickMenu, closeQuickMenu, quickAction, openRebirthCalc, rbCalcRows, openQuestLine, toggleRidePet,
    openRaidHub, openRaidShop, movePetLocation, petLoc, openBattlePet, reallocateToPreset, resetAllocatedStats,
    classicSim, classicSimCharacter, distributeByWeight, rebirthPoints,
    activeDockTab, openFromDock, refreshDock,
    findPet, itemStats: M.itemStats, itemStatHtml, gearCardHtml, recipeAvailable
  };
})(window.PRIM = window.PRIM || {});
