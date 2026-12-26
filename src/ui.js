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
    setHudBar('#hud-hp', g.hp / st.maxHp, M.hpClass(g.hp, st.maxHp));
    setHudBar('#hud-mp', g.mp / st.maxMp, '');
    $('#hud-stones').textContent = g.stones;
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
  function openStatus() {
    openSheet((sheet, h) => {
      const draw = () => {
        const g = P.G; const st = M.heroStats(g);
        sheet.innerHTML = `<div class="sheet-head"><h3>💪 능력치 <span style="font-size:14px;color:#a85f1c">Lv.${g.lv}${g.rb ? ` · ${g.rb}환생 ${D.TITLES[g.rb]}` : ''}</span></h3><button class="sheet-x" data-x>✕</button></div>
          <div class="sheet-body">
            <div class="sa-pts"><span>자유 스탯 포인트</span><b>${g.statPts} P</b></div>
            <div class="sa-wrap">
              ${STAT_DEFS.map(s => `<div class="sa-row">
                <div class="sa-ic">${s.ic}</div>
                <div class="sa-main"><div class="sa-name">${s.name} <em>${s.eff}</em></div><div class="sa-val">투자 ${g.alloc[s.k] + g.rbStats[s.k]}${g.rbStats[s.k] ? ` <i>(환생 계승 +${g.rbStats[s.k]})</i>` : ''}</div></div>
                <button class="sa-btn" data-stat="${s.k}" ${g.statPts > 0 ? '' : 'disabled'}>+</button>
              </div>`).join('')}
            </div>
            <div class="preset-row">
              ${D.STAT_PRESETS.map(p => `<button class="btn btn-ghost sm" data-sp="${p.id}" ${g.statPts > 0 ? '' : 'disabled'}>${p.name}</button>`).join('')}
            </div>
            <div class="hint-card">추천 프리셋: ${D.STAT_PRESETS.map(p => `<b>${p.name}</b> — ${p.desc}`).join(' / ')}<br>레벨업마다 <b>+3P</b> 획득! <b>건강(방어)</b>은 크리티컬 공격 시 무시된다.</div>
            <div class="stat-grid">
              <div class="stat-box"><small>HP</small><b>${g.hp}/${st.maxHp}</b></div>
              <div class="stat-box"><small>공격</small><b>${st.atk}</b></div>
              <div class="stat-box"><small>방어</small><b>${st.def}</b></div>
              <div class="stat-box"><small>순발</small><b>${st.spd}</b></div>
            </div>
            <div class="hint-card">기력(MP) 최대 <b>${st.maxMp}</b> · 경험치 <b>${g.exp}/${g.lv >= D.MAX_LV ? 'MAX' : M.heroExpNeed(g.lv)}</b></div>
            <div class="sa-pts"><span>🧬 속성 10칸</span><b style="font-size:16px">${M.vecString(g.attr)}</b></div>
            <div class="attr-preview" id="st-attr-prev"></div>
            <div class="dlg-acts"><button class="btn btn-ghost" data-rb>🌀 환생 제단</button><button class="btn btn-primary btn-xl" data-x2>확인</button></div>
          </div>`;
        renderAttrPreview(g.attr, sheet.querySelector('#st-attr-prev'));
        sheet.querySelector('[data-x]').onclick = () => h.close();
        sheet.querySelector('[data-x2]').onclick = () => h.close();
        sheet.querySelector('[data-rb]').onclick = () => { h.close(); openFromDock('status', openRebirth); };
        $$('[data-stat]', sheet).forEach(b => b.onclick = () => {
          if (addStat(b.dataset.stat, 1)) { if (P.sfx) P.sfx.click(); Save.autosave(); updateHud(); draw(); }
        });
        $$('[data-sp]', sheet).forEach(b => b.onclick = () => {
          const pre = D.STAT_PRESETS.find(p => p.id === b.dataset.sp); if (!pre) return;
          applyStatPreset(pre); Save.autosave(); updateHud(); draw(); toast(`${pre.name} 배분 완료!`);
        });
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
  function openGear() {
    openSheet((sheet, h) => {
      const draw = () => {
        const g = P.G;
        sheet.innerHTML = `<div class="sheet-head"><h3>🪓 장비 · 가방</h3><button class="btn btn-ghost sm" data-tocraft>🔨 합성</button><span class="stone-chip" style="height:34px">🪨 <b>${g.stones}</b></span><button class="sheet-x" data-x>✕</button></div>
          <div class="sheet-body">
            <div class="slot-title">장착 중</div>
            <div class="gear-grid">
              ${D.SLOT_KEYS.map(slot => {
                const it = g.equip[slot];
                if (!it) return `<div class="gear-card"><div class="gc-top"><span class="gc-ic">${slot === 'weapon' ? '🪓' : slot === 'armor' ? '🦺' : slot === 'helmet' ? '⛑️' : '🔮'}</span><span class="gc-name">${D.SLOT_NAMES[slot]} <span class="tag">비어 있음</span></span></div><div class="gc-stat" style="color:#7d6446">장비를 장착해 주세요</div></div>`;
                return gearCardHtml(it, `<button class="btn btn-ghost sm" data-unequip="${slot}">해제</button>`);
              }).join('')}
            </div>
            <div class="slot-title">가방 장비 (${g.items.length})</div>
            <div class="gear-grid">
              ${g.items.length ? g.items.map(it => gearCardHtml(it, `<button class="btn btn-primary sm" data-equip="${it.iid}">장착</button>`)).join('') : '<div class="dc-empty">가방에 장비가 없어요. 합성 장인이나 상점을 이용하세요!</div>'}
            </div>
            <div class="slot-title">소재 (${Save.matList().reduce((a, b) => a + b.count, 0)})</div>
            <div class="mat-grid">
              ${Save.matList().length ? Save.matList().map(m => `<div class="mat-chip">${D.MATS[m.mat].icon} ${D.MATS[m.mat].name} <small>${m.grade}등급</small><b>×${m.count}</b></div>`).join('') : '<div class="dc-empty">소재가 없어요. 야생 공룡을 쓰러뜨리면 드롭돼요!</div>'}
            </div>
            <div class="slot-title">소모품</div>
            <div class="mat-grid">
              ${D.CONS_ORDER.filter(id => (g.inv[id] || 0) > 0).map(id => `<div class="mat-chip">${D.CONS[id].ic} ${D.CONS[id].name}<b>×${g.inv[id]}</b></div>`).join('') || '<div class="dc-empty">소모품이 없어요</div>'}
            </div>
          </div>`;
        sheet.querySelector('[data-x]').onclick = () => h.close();
        sheet.querySelector('[data-tocraft]').onclick = () => { h.close(); openFromDock('item', openCraft); };
        $$('[data-equip]', sheet).forEach(b => b.onclick = () => { Save.equipItem(b.dataset.equip); if (P.sfx) P.sfx.click(); updateHud(); draw(); toast('장비를 장착했어요'); });
        $$('[data-unequip]', sheet).forEach(b => b.onclick = () => { Save.unequip(b.dataset.unequip); if (P.sfx) P.sfx.click(); updateHud(); draw(); toast('장비를 해제했어요'); });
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
        <div class="dc-tags">${elChip(sp.el)} ${gb(pet.grade)}${pet.lv >= D.MAX_PET_LV ? '<span class="tag">MAX</span>' : ''}${pet.rb ? `<span class="tag purple">환생${pet.rb}</span>` : ''}${pet.ride ? `<span class="tag green">탑승${pet.ride}</span>` : ''}${pet.loyalty <= 15 ? '<span class="tag red">💔충성위험</span>' : pet.loyalty <= 65 ? '<span class="tag">충성↓</span>' : ''}</div>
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
  function findPet(id) { const g = P.G; return g.party.find(p => p.id === id) || g.box.find(p => p.id === id) || null; }
  function openPetDetail(id, onChanged) {
    openSheet((sheet, h) => {
      const draw = () => {
        const g = P.G; const pet = findPet(id); if (!pet) { h.close(); return; }
        const sp = D.SPECIES[pet.sp]; const st = M.petStats(pet); const stg = M.evoStage(pet.lv);
        const inParty = g.party.some(p => p.id === id);
        const inLine = g.lineup.some(l => l.t === 'pet' && l.id === id);
        const isRiding = g.riding === id;
        const nextRide = pet.ride < D.RIDE_STAGES.length ? D.RIDE_STAGES[pet.ride] : null;
        const rideCost = nextRide ? Math.round(nextRide.cost * (g.flags.doc_ride ? 0.7 : 1)) : 0;
        const loy = pet.loyalty;
        const canApple = (g.inv.apple || 0) > 0 && (pet.bonus || 0) < D.MAX_BONUS_FRUIT;
        const canRebirth = pet.lv >= D.MAX_PET_LV && (pet.rb || 0) < D.MAX_PET_RB;
        sheet.innerHTML = `<div class="sheet-head"><h3>${esc(sp.name)} <span style="font-size:15px;color:#a85f1c">Lv.${pet.lv}</span> ${gb(pet.grade, 'md')}</h3><button class="sheet-x" data-x>✕</button></div>
          <div class="sheet-body">
            <div class="dd-art ${stg === 'ancient' ? 'anc' : stg === 'adult' ? 'adu' : ''}">${spImgHtml(pet.sp)}</div>
            <div style="display:flex;align-items:center;justify-content:center;gap:6px;flex-wrap:wrap">
              ${elChip(sp.el)}<span class="tag">${sp.role}</span><span class="tag">${M.evoName(stg)}</span>
              ${pet.rb ? `<span class="tag purple">반로환동 ${pet.rb}회</span>` : ''}
              ${pet.ride ? `<span class="tag green">탑승 Lv.${pet.ride}</span>` : ''}
              ${isRiding ? '<span class="tag green">🐎 탑승 지정 중</span>' : ''}
            </div>
            <div class="gc-sheet" style="display:flex;flex-direction:column;gap:7px">${growthBlockHtml(pet)}</div>
            <div class="stat-grid">
              <div class="stat-box"><small>HP</small><b>${pet.hp}/${st.maxHp}</b></div>
              <div class="stat-box"><small>공격</small><b>${st.atk}</b></div>
              <div class="stat-box"><small>방어</small><b>${st.def}</b></div>
              <div class="stat-box"><small>순발</small><b>${st.spd}</b></div>
            </div>
            <div class="dd-skill"><div class="sk-n">✨ ${sp.skill.name}<span>MP ${sp.skill.mp}</span></div><div class="sk-d">${sp.skill.desc}</div></div>
            <div class="loy-row ${loy <= 15 ? 'warn' : ''}">
              <span style="font-size:12px;color:#6f5638;font-weight:800">충성도</span>
              <div class="bar ${loy > 65 ? '' : loy > 15 ? 'hp mid' : 'hp low'}"><i style="width:${loy}%"></i></div>
              <b>${loy}/100</b>
            </div>
            <div class="hint-card" style="font-size:12px">${loy > 65 ? '충성도 양호 — 말을 잘 들어요.' : loy > 15 ? '⚠️ 충성도 65 이하 — 전투 중 <b>"NO!" 불복종</b>이 생길 수 있어요. 충성 먹이(🍪)나 구운 고기로 케어하세요.' : '💔 충성도 위험! 지금은 자주 불복종해요. 충성 먹이로 바로 케어하세요.'}</div>
            <div class="barn-actions">
              <button class="btn btn-ghost" data-act="feed" ${(g.inv.loyaltyFeed || 0) > 0 && loy < 100 ? '' : 'disabled'}>🍪 충성 먹이 (${g.inv.loyaltyFeed || 0})</button>
              <button class="btn btn-ghost" data-act="meat" ${(g.inv.meat || 0) > 0 && (pet.hp < st.maxHp || loy < 100) ? '' : 'disabled'}>🍖 고기 먹이기 (${g.inv.meat || 0})</button>
              <button class="btn btn-ghost" data-act="apple" ${canApple ? '' : 'disabled'}>🍎 성장 열매 (${g.inv.apple || 0})</button>
            </div>
            <div class="slot-title">🐎 탑승</div>
            <div class="hint-card" style="font-size:12px">탑승 시 필드 이동속도 증가 + 전투 시 주인공 공격·방어·순발 <b>+${pet.ride * 4}%</b> (탑승 Lv.1~4).<br>
              ${nextRide ? `다음 학습: <b>${nextRide.name}</b> — Lv.${nextRide.lv} 이상 · 🪨 ${rideCost}${g.flags.doc_ride ? ' (희귀 탑승 문서 -30%)' : ''}` : '최고 단계 탑승 완료!'}</div>
            <div class="barn-actions">
              <button class="btn btn-primary" data-act="ridelearn" ${nextRide && pet.lv >= nextRide.lv && g.stones >= rideCost ? '' : 'disabled'}>${nextRide ? `탑승 학습 Lv.${pet.ride + 1} (🪨 ${rideCost})` : '탑승 MAX'}</button>
              ${pet.ride > 0 ? `<button class="btn ${isRiding ? 'btn-primary' : 'btn-ghost'}" data-act="rideset" ${inParty && inLine ? '' : 'disabled'}>${isRiding ? '🚫 탑승 해제' : '🐎 탑승 지정'}</button>` : ''}
            </div>
            ${!inParty || !inLine ? '<div class="hint-card" style="font-size:11.5px">탑승 지정은 파티 + 출전 편성에 포함된 펫만 가능해요.</div>' : ''}
            <div class="slot-title">환생 · 편성</div>
            <div class="barn-actions">
              <button class="btn btn-ghost" data-act="rebirth" ${canRebirth && g.stones >= D.PET_REBIRTH_COST ? '' : 'disabled'}>🌀 펫 환생 (🪨 ${D.PET_REBIRTH_COST})</button>
              <button class="btn btn-ghost" data-act="move">${inParty ? '📦 우리로 보내기' : '🏕 파티에 넣기'}</button>
              <button class="btn btn-ghost" data-act="release">🕊 놓아주기</button>
            </div>
            <div class="hint-card" style="font-size:11.5px">펫 환생: Lv.${D.MAX_PET_LV} 이상 · ${pet.rb || 0}/${D.MAX_PET_RB}회 — <b>부모 성장률을 계승</b>하고 Lv.1부터 다시 키워 <b>S+</b>에 재도전! (칭호: 반로환동)</div>
          </div>`;
        sheet.querySelector('[data-x]').onclick = () => h.close();
        $$('[data-act]', sheet).forEach(b => b.onclick = async () => {
          const act = b.dataset.act; const g2 = P.G; const pet2 = findPet(id); if (!pet2) return;
          if (act === 'feed') {
            if ((g2.inv.loyaltyFeed || 0) <= 0) return;
            g2.inv.loyaltyFeed--; pet2.loyalty = Math.min(100, pet2.loyalty + 20);
            Save.saveNow(); if (P.sfx) P.sfx.eat(); toast(`${sp.name} 충성도 +20 (${pet2.loyalty})`); draw(); if (onChanged) onChanged();
          } else if (act === 'meat') {
            if ((g2.inv.meat || 0) <= 0) return;
            g2.inv.meat--; const s2 = M.petStats(pet2); pet2.hp = Math.min(s2.maxHp, pet2.hp + 60); pet2.loyalty = Math.min(100, pet2.loyalty + 10);
            Save.saveNow(); if (P.sfx) P.sfx.eat(); toast(`${sp.name} HP·충성 회복! (충성 ${pet2.loyalty})`); draw(); if (onChanged) onChanged();
          } else if (act === 'apple') {
            if ((g2.inv.apple || 0) <= 0 || (pet2.bonus || 0) >= D.MAX_BONUS_FRUIT) return;
            g2.inv.apple--; pet2.bonus = (pet2.bonus || 0) + 1;
            const s2 = M.petStats(pet2); pet2.hp = Math.min(pet2.hp, s2.maxHp);
            Save.saveNow(); if (P.sfx) P.sfx.eat(); toast(`${sp.name} 성장 보정 +4%! (${pet2.bonus}/${D.MAX_BONUS_FRUIT})`); draw();
          } else if (act === 'ridelearn') {
            const nr = D.RIDE_STAGES[pet2.ride]; if (!nr) return;
            const cost = Math.round(nr.cost * (g2.flags.doc_ride ? 0.7 : 1));
            if (pet2.lv < nr.lv || g2.stones < cost) { if (P.sfx) P.sfx.deny(); return; }
            g2.stones -= cost; pet2.ride++; Save.saveNow(); if (P.sfx) P.sfx.lvl(); updateHud();
            toast(`${sp.name} ${nr.name} 학습 완료!`); draw();
          } else if (act === 'rideset') {
            g2.riding = isRiding ? null : pet2.id; Save.autosave(); if (P.sfx) P.sfx.click();
            toast(isRiding ? '탑승을 풀었어요' : `${sp.name} 탑승! 이동속도 증가 + 전투 보너스`); draw(); if (onChanged) onChanged();
          } else if (act === 'rebirth') {
            if (pet2.lv < D.MAX_PET_LV || (pet2.rb || 0) >= D.MAX_PET_RB || g2.stones < D.PET_REBIRTH_COST) return;
            const ok = await confirmSheet({ title: '펫 환생 (반로환동)', body: `<b>${sp.name} ${pet2.grade}</b>을(를) 환생시켜 Lv.1부터 다시 키워요.<br>· <b>부모 성장률 계승</b> — 각 성장 계수가 0~+0.15 상승 재추첨 (절대 하락 없음)<br>· <b>S+</b> 등급에 재도전 · 충성도 70 · 반로환동 칭호<br>· 🪨 ${D.PET_REBIRTH_COST} 소모 · 되돌릴 수 없어요.`, ok: '환생시키기', cancel: '취소', danger: true });
            if (!ok) return;
            g2.stones -= D.PET_REBIRTH_COST;
            const idxP = g2.party.findIndex(x => x.id === id); const idxB = g2.box.findIndex(x => x.id === id);
            const reborn = M.petRebirth(pet2);
            if (idxP >= 0) g2.party[idxP] = reborn; else g2.box[idxB] = reborn;
            Save.saveNow(); if (P.sfx) P.sfx.rebirth(); updateHud();
            openCaptureResult(reborn, idxP >= 0 ? 'party' : 'box');
            draw(); if (onChanged) onChanged();
          } else if (act === 'move') {
            if (inParty) {
              if (g2.party.length <= 0) return;
              g2.party = g2.party.filter(x => x.id !== id); g2.box.push(pet2);
              g2.lineup = g2.lineup.filter(l => !(l.t === 'pet' && l.id === id));
              if (g2.riding === id) g2.riding = null;
            } else {
              if (g2.party.length >= D.PARTY_MAX) { if (P.sfx) P.sfx.deny(); toast('파티는 4마리까지예요'); return; }
              g2.box = g2.box.filter(x => x.id !== id); g2.party.push(pet2);
            }
            Save.saveNow(); if (P.sfx) P.sfx.click(); toast(inParty ? '우리로 보냈어요' : '파티에 합류했어요'); draw(); if (onChanged) onChanged();
          } else if (act === 'release') {
            const val = M.releaseValue(pet2);
            const ok = await confirmSheet({ title: '정말 놓아줄까요?', body: `<b>${sp.name} Lv.${pet2.lv} ${pet2.grade}</b>을(를) 놓아주면 석기 <b>🪨 ${val}</b>을(를) 받아요. 되돌릴 수 없어요.`, ok: `놓아주기 (+${val})`, cancel: '취소', danger: true });
            if (!ok) return;
            g2.party = g2.party.filter(x => x.id !== id); g2.box = g2.box.filter(x => x.id !== id);
            g2.lineup = g2.lineup.filter(l => !(l.t === 'pet' && l.id === id));
            if (g2.riding === id) g2.riding = null;
            Save.addStones(val); Save.saveNow(); if (P.sfx) P.sfx.coin(); updateHud();
            toast(`석기 ${val}개를 받았어요`); h.close(); if (onChanged) onChanged();
          }
        });
      };
      draw();
    });
  }

  /* ---------------- 환생 제단 (정령왕) ---------------- */
  function openRebirth() {
    openSheet((sheet, h) => {
      const draw = () => {
        const g = P.G; const st = M.heroStats(g);
        const can = g.lv >= D.MAX_LV && g.rb < D.MAX_REBIRTH;
        const totalAlloc = g.alloc.hp + g.alloc.atk + g.alloc.def + g.alloc.spd;
        const inherit = { hp: Math.round(g.alloc.hp * 0.25), atk: Math.round(g.alloc.atk * 0.25), def: Math.round(g.alloc.def * 0.25), spd: Math.round(g.alloc.spd * 0.25) };
        const gift = D.REBIRTH_GIFTS[g.rb + 1];
        sheet.innerHTML = `<div class="sheet-head"><h3>🌀 환생 제단 <span style="font-size:14px;color:#a85f1c">${g.rb}/${D.MAX_REBIRTH}환생</span></h3><button class="sheet-x" data-x>✕</button></div>
          <div class="sheet-body">
            <div class="dlg-text">"태초의 아이야, 별이 지고 다시 뜨는 법. 네가 쌓은 힘의 일부를 <b>영구한 가호</b>로 새기고 Lv.1부터 새 길을 걷게 하마."<br><span style="font-size:12.5px;color:#6f5638">— 정령왕</span></div>
            <div class="stat-grid">
              <div class="stat-box"><small>현재 레벨</small><b>${g.lv}</b></div>
              <div class="stat-box"><small>환생 횟수</small><b>${g.rb}/${D.MAX_REBIRTH}</b></div>
              <div class="stat-box"><small>칭호</small><b style="font-size:13px">${D.TITLES[g.rb]}</b></div>
              <div class="stat-box"><small>환생 오라</small><b>+${g.rb * 3}%</b></div>
            </div>
            <div class="hint-card">
              <b>환생 조건</b>: Lv.${D.MAX_LV} 이상 · ${g.rb}/${D.MAX_REBIRTH}회<br>
              <b>계승</b>: 투자 스탯의 25%를 영구 보너스로 계승 (${totalAlloc} P → 체 ${inherit.hp} / 완 ${inherit.atk} / 건 ${inherit.def} / 순 ${inherit.spd})<br>
              <b>새 출발</b>: Lv.1 · 자유 스탯 ${(g.rb + 1) * 10}P · MP 최대치 +10 · 환생 오라 +3%<br>
              <b>환생 선물</b>: ${gift ? gift.label : '-'}<br>
              <b>칭호</b>: ${D.TITLES[g.rb + 1] || D.TITLES[D.MAX_REBIRTH]}
            </div>
            <div class="dlg-acts">
              <button class="btn btn-primary btn-xl" data-rebirth ${can ? '' : 'disabled'}>${g.rb >= D.MAX_REBIRTH ? '최대 환생 달성!' : g.lv < D.MAX_LV ? `Lv.${D.MAX_LV} 이상 필요` : '🌀 환생하기'}</button>
              <button class="btn btn-ghost" data-x2>나중에 할게요</button>
            </div>
          </div>`;
        sheet.querySelector('[data-x]').onclick = () => h.close();
        sheet.querySelector('[data-x2]').onclick = () => h.close();
        sheet.querySelector('[data-rebirth]').onclick = async () => {
          const ok = await confirmSheet({ title: '정말 환생할까요?', body: `Lv.${g.lv}과 현재 스탯의 75%가 사라지고 Lv.1로 돌아가요.<br>대신 <b>투자 스탯의 25%</b>가 영구 보너스로 남고, <b>${gift ? gift.label : ''}</b>을(를) 받아요.`, ok: '환생하기', cancel: '취소', danger: true });
          if (!ok) return;
          doRebirth(); h.close();
        };
      };
      draw();
    });
  }
  function doRebirth() {
    const g = P.G;
    g.rbStats = { hp: g.rbStats.hp + Math.round(g.alloc.hp * 0.25), atk: g.rbStats.atk + Math.round(g.alloc.atk * 0.25), def: g.rbStats.def + Math.round(g.alloc.def * 0.25), spd: g.rbStats.spd + Math.round(g.alloc.spd * 0.25) };
    g.rb++; g.lv = 1; g.exp = 0; g.alloc = { hp: 0, atk: 0, def: 0, spd: 0 }; g.statPts = g.rb * 10;
    const hs = M.heroStats(g); g.hp = hs.maxHp; g.mp = hs.maxMp;
    const gift = D.REBIRTH_GIFTS[g.rb];
    let res = null;
    if (gift) res = Save.givePet(gift.sp, 10, gift.minGrade);
    Save.saveNow(); if (P.sfx) P.sfx.rebirth(); updateHud();
    toast(`🌀 ${g.rb}환생 완료! 칭호: ${D.TITLES[g.rb]}`);
    openSheet((s2, h2) => {
      s2.innerHTML = `<div class="sheet-head"><h3>🌀 ${g.rb}환생 완료!</h3></div>
        <div class="sheet-body plain">
          <div class="dlg-text" style="text-align:center"><b>${D.TITLES[g.rb]}</b> 칭호 획득!<br>환생 오라 +${g.rb * 3}% · 자유 스탯 ${g.statPts}P · MP +10</div>
          ${res ? `<div class="hint-card" style="text-align:center">🎁 환생 선물: <b>${D.SPECIES[res.pet.sp].name}</b> ${gb(res.pet.grade)} ${res.where === 'party' ? '(파티 합류)' : '(우리로 이동)'}</div>` : ''}
          <div class="sheet-body" style="padding:0">${res ? growthBlockHtml(res.pet) : ''}</div>
          <button class="btn btn-primary btn-xl" data-ok>새로운 시작!</button>
        </div>`;
      s2.querySelector('[data-ok]').onclick = () => h2.close();
    }, { center: true });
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
            <button class="btn btn-ghost" data-openquests>📜 족장의 공헌도 의뢰함 전체 보기</button>
          </div>`;
        sheet.querySelector('[data-x]').onclick = () => h.close();
        sheet.querySelector('[data-openquests]').onclick = () => { h.close(); openFromDock('mail', openQuests); };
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
  function openBots() {
    openSheet((sheet, h) => {
      const draw = () => {
        const g = P.G;
        const inLine = id => g.lineup.some(l => l.t === 'bot' && l.id === id);
        sheet.innerHTML = `<div class="sheet-head"><h3>🤖 사냥봇 대기 광장</h3><button class="sheet-x" data-x>✕</button></div>
          <div class="sheet-body">
            <div class="hint-card">1탭으로 <b>AI 사냥봇 동료</b>를 출전 슬롯(최대 4명)에 합류시켜 함께 5인 파티 사냥! 사냥봇은 주인공 레벨에 맞춰 성장해요.<br>현재 출전: <b>${g.lineup.filter(l => l.t === 'bot').length}명</b> / 슬롯 ${g.lineup.length}/${D.LINEUP_MAX}</div>
            ${D.BOTS.map(bd => {
              const st = M.botStats(bd.id, g.lv); const on = inLine(bd.id);
              return `<div class="bot-row ${on ? 'on' : ''}">
                <div class="bot-art">${bd.emoji}</div>
                <div class="bot-main">
                  <div class="bot-name">${bd.name} <span class="tag">${bd.role}</span> <span class="tag">Lv.${g.lv}</span></div>
                  <div class="bot-desc">${bd.desc} · ✨${bd.skill.name} — ${bd.skill.desc}</div>
                  <div class="bot-stat"><span>HP <i>${st.maxHp}</i></span><span>공격 <i>${st.atk}</i></span><span>방어 <i>${st.def}</i></span><span>순발 <i>${st.spd}</i></span></div>
                </div>
                <button class="btn ${on ? 'btn-ghost' : 'btn-primary'} sm" data-bot="${bd.id}" ${!on && g.lineup.length >= D.LINEUP_MAX ? 'disabled' : ''}>${on ? '빼기' : '합류'}</button>
              </div>`;
            }).join('')}
            <button class="btn btn-ghost" data-lineup>🪺 출전 편성 열기</button>
          </div>`;
        sheet.querySelector('[data-x]').onclick = () => h.close();
        sheet.querySelector('[data-lineup]').onclick = () => { h.close(); openKeeper('lineup'); };
        $$('[data-bot]', sheet).forEach(b => b.onclick = () => {
          const id = b.dataset.bot; const idx = g.lineup.findIndex(l => l.t === 'bot' && l.id === id);
          if (idx >= 0) g.lineup.splice(idx, 1);
          else { if (g.lineup.length >= D.LINEUP_MAX) { toast('출전 슬롯이 가득 찼어요'); return; } g.lineup.push({ t: 'bot', id }); if (P.sfx) P.sfx.bot(); toast(`${D.BOT_MAP[id].name} 합류!`); }
          Save.autosave(); if (P.sfx) P.sfx.click(); draw();
        });
      };
      draw();
    });
  }

  /* ---------------- 도감 ---------------- */
  function openDex() {
    openSheet((sheet, h) => {
      sheet.innerHTML = `<div class="sheet-head"><h3>📖 태초 도감</h3><button class="sheet-x" data-x>✕</button></div>
        <div class="sheet-body">
          <div class="dex-grid">${D.SPECIES_LIST.map(id => {
            const sp = D.SPECIES[id], dx = P.G.dex[id] || { seen: 0, caught: 0, best: null };
            const known = dx.seen > 0;
            return `<div class="dex-card ${known ? '' : 'unknown'}">
              ${dx.best ? `<span class="gb sm ${M.gradeClass(dx.best)} dx-caught">${dx.best}</span>` : ''}
              ${spImgHtml(id)}
              <b>${known ? sp.name : '???'}</b>
              <div class="dx-sub">${elChip(sp.el)}${known ? sp.role : '미발견'}</div>
              <div class="dx-sub" style="font-size:11px">목격 ${dx.seen} · 포획 ${dx.caught}</div>
            </div>`;
          }).join('')}</div>
          <div class="elcyc"><span class="el-chip earth">지</span><i>▶</i><span class="el-chip water">수</span><i>▶</i><span class="el-chip fire">화</span><i>▶</i><span class="el-chip wind">풍</span><i>▶</i><span class="el-chip earth">지</span></div>
          <div class="hint-card">속성 상성(10칸 비율): <b>유리 ×1.35</b> · <b>불리 ×0.75</b> — 지 &gt; 수 &gt; 화 &gt; 풍 &gt; 지</div>
          <div class="hint-card">${D.MAP_ORDER.filter(r => r !== 'village').map(r => `<b>${D.MAPS[r].icon} ${D.MAPS[r].name}</b> (Lv.${D.MAPS[r].lv[0]}~${D.MAPS[r].lv[1]}) — ${D.MAPS[r].hint}`).join('<br>')}</div>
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
  function openWarp() {
    openSheet((sheet, h) => {
      const curId = P.World.cur ? P.World.cur.id : (P.G && P.G.map);
      const g = P.G; const free = curId === 'village'; const feathers = free ? null : (g.inv.warpFeather || 0);
      sheet.innerHTML = `<div class="sheet-head"><h3>🌀 월드 워프 포탈</h3><button class="sheet-x" data-x>✕</button></div>
        <div class="sheet-body">
          <div class="hint-card">${free ? '마을 <b>워프 석비</b>는 <b>무료</b>! 1탭으로 어느 구역이든 이동해요.' : `여기서는 워프 깃털 <b>🕊️ ${feathers}개</b>가 필요해요 (마을 석비는 무료). 포탈 패드를 밟거나 터치해도 이어진 구역으로 이동!`}</div>
          <div class="warp-list">
            ${D.MAP_ORDER.map(id => {
              const m = D.MAPS[id]; const here = id === curId;
              const canGo = here ? false : (free || feathers > 0);
              return `<div class="warp-row ${here ? 'here' : ''}">
                <div class="wp-ic">${m.icon}</div>
                <div class="wp-main"><b>${m.name}</b><small>${m.sub} · ${m.hint}</small></div>
                ${here ? '<span class="tag green">현재 위치</span>' : `<button class="btn btn-primary sm" data-warp="${id}" ${canGo ? '' : 'disabled'}>${free ? '이동' : '🕊️ 이동'}</button>`}
              </div>`;
            }).join('')}
          </div>
        </div>`;
      sheet.querySelector('[data-x]').onclick = () => h.close();
      $$('[data-warp]', sheet).forEach(b => b.onclick = () => {
        const id = b.dataset.warp;
        if (!free) {
          if ((P.G.inv.warpFeather || 0) <= 0) { toast('🕊️ 워프 깃털이 없어요 — 만물 상점에서 살 수 있어요'); return; }
          P.G.inv.warpFeather--; Save.saveNow(); updateHud();
        }
        h.close();
        if (P.sfx) P.sfx.warp();
        P.World.warpTo(id);
      });
    });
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
    openRebirth, openQuests, openMail, openBots, openDex, openBigMap, drawBigMap, openWarp, openSettings, useLure,
    activeDockTab, openFromDock, refreshDock,
    findPet, itemStats: M.itemStats, itemStatHtml, gearCardHtml, recipeAvailable
  };
})(window.PRIM = window.PRIM || {});
