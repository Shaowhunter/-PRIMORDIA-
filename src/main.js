/* =====================================================================
   태초기 (PRIMORDIA) — src/main.js
   부트 · 입력(탭 이동/A* · WASD · 모바일 조이스틱) · 프레임 루프 · 버튼 연결
   ===================================================================== */
(function (P) {
  'use strict';
  const U = P.U;
  P.app = { screen: 'title' };

  /* ---------------- 포인터: 탭 이동 + 가상 조이스틱 ---------------- */
  let ptr = null;
  function joyShow(x, y) {
    const j = document.getElementById('joy'); if (!j) return;
    j.classList.remove('hidden'); j.style.left = x + 'px'; j.style.top = y + 'px';
    const k = document.getElementById('joy-knob'); if (k) k.style.transform = 'translate(0px,0px)';
  }
  function joyHide() {
    const j = document.getElementById('joy'); if (j) j.classList.add('hidden');
    const pl = P.World.Player; pl.joy.active = false; pl.joy.dx = 0; pl.joy.dy = 0;
    const k = document.getElementById('joy-knob'); if (k) k.style.transform = 'translate(0px,0px)';
  }
  function bindPointer() {
    const CV = document.getElementById('world');
    CV.addEventListener('pointerdown', e => {
      if (P.app.screen !== 'field' || (P.BT && P.BT.active)) return;
      P.audio.unlock();
      if (ptr) return;
      ptr = { id: e.pointerId, x0: e.clientX, y0: e.clientY, mode: 'tap', joyZone: (e.clientX < P.World.view.w * 0.5 && e.clientY > P.World.view.h * 0.45) };
    });
    window.addEventListener('pointermove', e => {
      if (!ptr || e.pointerId !== ptr.id) return;
      const dx = e.clientX - ptr.x0, dy = e.clientY - ptr.y0;
      if (ptr.mode === 'tap' && ptr.joyZone && Math.hypot(dx, dy) > 16) { ptr.mode = 'joy'; joyShow(ptr.x0, ptr.y0); }
      if (ptr.mode === 'joy') {
        const max = 46, d = Math.hypot(dx, dy), k = d > max ? max / d : 1;
        const kx = dx * k, ky = dy * k;
        const pl = P.World.Player;
        pl.joy.active = true; pl.joy.dx = kx / max; pl.joy.dy = ky / max;
        const knob = document.getElementById('joy-knob'); if (knob) knob.style.transform = `translate(${kx}px, ${ky}px)`;
      }
    });
    window.addEventListener('pointerup', e => {
      if (!ptr || e.pointerId !== ptr.id) return;
      const wasJoy = ptr.mode === 'joy'; const x = e.clientX, y = e.clientY;
      ptr = null;
      if (wasJoy) joyHide(); else P.World.handleTap(x, y);
    });
    window.addEventListener('pointercancel', () => { if (ptr) { ptr = null; joyHide(); } });
  }
  function bindKeys() {
    window.addEventListener('keydown', e => {
      const tag = (e.target && e.target.tagName) || '';
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (e.key === 'Escape') { if (P.UI.topSheet()) P.UI.topSheet().close(); return; }
      if (P.app.screen !== 'field') return;
      const k = e.key.toLowerCase();
      if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) {
        P.World.Player.keys.add(k); e.preventDefault(); P.audio.unlock();
      }
    });
    window.addEventListener('keyup', e => { P.World.Player.keys.delete(e.key.toLowerCase()); });
    window.addEventListener('blur', () => P.World.Player.keys.clear());
  }

  /* ---------------- 버튼 연결 ---------------- */
  function bindGlobal() {
    const $ = U.$;
    $('#btn-new').onclick = () => { if (P.sfx) P.sfx.click(); P.audio.unlock(); P.UI.openCreate(); };
    $('#cr-back').onclick = () => { if (P.sfx) P.sfx.click(); P.UI.closeCreate(); };
    U.$$('#cr-gender .cr-g').forEach(b => b.onclick = () => { P.UI.CS.gender = b.dataset.g; if (P.sfx) P.sfx.click(); P.UI.updateCreateUI(); });
    $('#cr-start').onclick = () => { P.audio.unlock(); P.UI.startNewGame(); };
    $('#cr-name').addEventListener('keydown', e => { if (e.key === 'Enter') { $('#cr-name').blur(); if (!$('#cr-start').disabled) P.UI.startNewGame(); } });

    $('#btn-sound').onclick = () => { const on = P.audio.toggle(); if (P.G) { P.G.cfg.sound = on; P.Save.autosave(); } P.UI.updateHud(); if (on && P.sfx) P.sfx.click(); };
    $('#btn-settings').onclick = () => { if (P.sfx) P.sfx.click(); P.UI.openSettings(); };
    $('#minimap').addEventListener('click', () => { if (P.sfx) P.sfx.click(); P.UI.openFromDock('map', P.UI.openBigMap); });
    $('#btn-lure').onclick = () => { P.UI.useLure(); };
    $('#btn-warp').onclick = () => { if (P.sfx) P.sfx.click(); P.UI.openFromDock('map', P.UI.openWarp); };
    const bRaid = $('#btn-raid'); if (bRaid) bRaid.onclick = () => { if (P.sfx) P.sfx.click(); P.UI.openRaidHub(); };
    $('#btn-auto').onclick = () => { P.Battle.toggleAuto(); };
    bindDock();
    bindQuickMenu();
    P.Battle.bindTopButtons();
  }

  /* ---------------- v4.0 기능 퀵 메뉴(2×5) + 자동 퀘스트 알약 ---------------- */
  function bindQuickMenu() {
    const $ = U.$;
    const open = () => { if (P.UI.openQuickMenu) P.UI.openQuickMenu(); };
    const f1 = $('#fw-func'), f2 = $('#bt-func');
    if (f1) f1.onclick = open;
    if (f2) f2.onclick = open;
    U.$$('.qm-btn, .qm-extra').forEach(b => b.onclick = () => { if (P.UI.quickAction) P.UI.quickAction(b.dataset.qm); });
    const stop = $('#aq-stop');
    if (stop) stop.onclick = () => { if (P.Quest) P.Quest.stop(); };
    document.addEventListener('pointerdown', e => {
      const qm = $('#quick-menu'); if (!qm || qm.classList.contains('hidden')) return;
      if (qm.contains(e.target)) return;
      if (e.target === f1 || e.target === f2) return;
      if (P.UI.closeQuickMenu) P.UI.closeQuickMenu();
    }, true);
  }

  /* ---------------- v3.2: 원작 나뭇결 7칸 툴바 [맵][상태][페트][아이템][메일][앨범][시스템] ---------------- */
  function bindDock() {
    const $ = U.$;
    const OPEN = {
      map: () => P.UI.openBigMap(),
      status: () => P.UI.openStatus(),
      pet: () => P.UI.openKeeper('lineup'),
      item: () => P.UI.openGear(),
      mail: () => P.UI.openMail(),
      album: () => P.UI.openDex(),
      system: () => P.UI.openSettings()
    };
    U.$$('#field-wood .ct-btn').forEach(b => {
      b.onclick = () => {
        const tab = b.dataset.tab; const fn = OPEN[tab]; if (!fn) return;
        // 같은 탭을 다시 누르면 시트를 단는다.
        if (P.UI.activeDockTab() === tab) { if (P.sfx) P.sfx.click(); P.UI.closeAllSheets(); return; }
        if (P.sfx) P.sfx.click();
        P.UI.closeAllSheets();
        try { P.UI.openFromDock(tab, fn); } catch (e) { console.error(e); }
      };
    });
  }

  /* ---------------- 프레임 루프 ---------------- */
  let lastT = 0, posTimer = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, Math.max(0.001, (now - lastT) / 1000 || 0.016)); lastT = now;
    if (P.app.screen === 'title' || P.app.screen === 'create') { P.World.frameUpdate(dt, now); return; }
    if (P.app.screen === 'battle') return;
    if (P.app.screen === 'field') {
      P.World.frameUpdate(dt, now);
      posTimer += dt;
      if (posTimer > 2.5) {
        posTimer = 0;
        const g = P.G; if (g && P.World.cur) { g.x = Math.round(P.World.Player.x); g.y = Math.round(P.World.Player.y); P.Save.autosave(); }
      }
    }
  }

  /* ---------------- 부트 ---------------- */
  async function boot() {
    P.World.init();
    await P.World.loadAssets();
    P.World.initSprites();
    P.World.resizeWorld();
    window.addEventListener('resize', () => P.World.resizeWorld());
    window.addEventListener('orientationchange', () => setTimeout(() => P.World.resizeWorld(), 200));
    bindPointer(); bindKeys(); bindGlobal();
    document.addEventListener('pointerdown', P.audio.unlock, { passive: true });
    P.UI.refreshTitle();
    // 타이틀 배경: 마을 상태로 렌더
    requestAnimationFrame(frame);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();

  P.frame = frame;
})(window.PRIM = window.PRIM || {});
