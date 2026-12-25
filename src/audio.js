/* =====================================================================
   태초기 (PRIMORDIA) — src/audio.js
   WebAudio 합성 효과음 (외부 음원 없음 · 100% 오리지널 합성)
   ===================================================================== */
(function (P) {
  'use strict';
  let AC = null;
  let soundOn = true;
  function getAC() {
    if (AC) return AC;
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return null;
    try { AC = new C(); } catch (e) { AC = null; }
    return AC;
  }
  function unlock() {
    const c = getAC();
    if (c && c.state === 'suspended') { try { c.resume(); } catch (e) {} }
  }
  function tone(freq, t, dur, type = 'sine', vol = 0.12, toFreq) {
    if (!soundOn) return;
    const c = getAC(); if (!c) return;
    try {
      const o = c.createOscillator(), g = c.createGain();
      o.type = type;
      const now = c.currentTime + t;
      o.frequency.setValueAtTime(Math.max(30, freq), now);
      if (toFreq) o.frequency.exponentialRampToValueAtTime(Math.max(30, toFreq), now + dur);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.exponentialRampToValueAtTime(vol, now + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      o.connect(g); g.connect(c.destination);
      o.start(now); o.stop(now + dur + 0.05);
    } catch (e) {}
  }
  function noise(t, dur, vol = 0.1, freq = 800, q = 0.8, type = 'bandpass') {
    if (!soundOn) return;
    const c = getAC(); if (!c) return;
    try {
      const len = Math.max(1, Math.floor(c.sampleRate * dur));
      const buf = c.createBuffer(1, len, c.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = c.createBufferSource(); src.buffer = buf;
      const f = c.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
      const g = c.createGain(); const now = c.currentTime + t;
      g.gain.setValueAtTime(vol, now); g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      src.connect(f); f.connect(g); g.connect(c.destination);
      src.start(now);
    } catch (e) {}
  }
  const sfx = {
    click() { tone(700, 0, .05, 'triangle', .06); },
    open() { tone(520, 0, .06, 'triangle', .06); tone(700, .05, .08, 'triangle', .06); },
    step() { noise(0, .04, .025, 420, .8, 'lowpass'); },
    hit() { noise(0, .12, .16, 500, .8, 'lowpass'); tone(170, 0, .13, 'sawtooth', .1, 60); },
    adv() { tone(660, 0, .07, 'square', .06); tone(990, .06, .12, 'square', .07); noise(0, .12, .12, 900, 1, 'bandpass'); },
    weak() { tone(330, 0, .14, 'square', .055, 180); noise(0, .08, .07, 300, .7, 'lowpass'); },
    crit() { [880, 1320, 1760].forEach((f, i) => tone(f, i * .04, .16, 'square', .08)); noise(0, .18, .16, 1400, 1, 'bandpass'); },
    heal() { tone(523, 0, .12, 'sine', .1); tone(659, .08, .12, 'sine', .1); tone(784, .16, .2, 'sine', .11); },
    buff() { tone(392, 0, .1, 'triangle', .09); tone(523, .07, .1, 'triangle', .09); tone(659, .14, .16, 'triangle', .1); },
    spell() { [392, 523, 659, 784].forEach((f, i) => tone(f, i * .06, .2, 'sine', .085)); noise(.05, .3, .05, 2200, .7, 'highpass'); },
    throw() { noise(0, .24, .12, 1400, 1.4, 'bandpass'); },
    wiggle(i) { tone(440 + i * 60, 0, .07, 'triangle', .1); },
    capOk() { [523, 659, 784, 1047].forEach((f, i) => tone(f, i * .08, .22, 'triangle', .11)); noise(.34, .3, .07, 3000, .7, 'highpass'); },
    capFail() { [392, 330, 262].forEach((f, i) => tone(f, i * .1, .18, 'triangle', .09)); },
    lvl() { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, i * .07, .2, 'square', .055)); },
    evo() { [440, 554, 659, 880, 1109, 1319].forEach((f, i) => tone(f, i * .09, .26, 'triangle', .1)); noise(.2, .6, .05, 4000, .6, 'highpass'); },
    rebirth() { [262, 330, 392, 523, 659, 784, 1047].forEach((f, i) => tone(f, i * .1, .34, 'triangle', .09)); noise(.3, .8, .05, 3500, .6, 'highpass'); },
    coin() { tone(988, 0, .06, 'square', .05); tone(1319, .06, .12, 'square', .055); },
    deny() { tone(200, 0, .1, 'square', .07, 140); },
    enc() { [392, 523, 659].forEach((f, i) => tone(f, i * .07, .16, 'square', .07)); noise(0, .3, .1, 1200, 1, 'bandpass'); },
    eat() { tone(420, 0, .07, 'triangle', .08); tone(520, .06, .09, 'triangle', .08); },
    warp() { [523, 659, 784, 1047].forEach((f, i) => tone(f, i * .05, .18, 'sine', .08)); noise(0, .4, .06, 1800, .6, 'bandpass'); },
    craft() { noise(0, .1, .16, 1200, 1.4, 'bandpass'); tone(240, .02, .1, 'square', .08, 120); noise(.14, .1, .14, 1200, 1.4, 'bandpass'); tone(320, .16, .16, 'triangle', .09); },
    bot() { tone(660, 0, .05, 'square', .07); tone(880, .05, .05, 'square', .07); tone(660, .1, .08, 'square', .07); },
    no() { tone(240, 0, .12, 'sawtooth', .09, 150); tone(180, .1, .16, 'sawtooth', .08, 110); },
    victory() { [523, 659, 784, 1047].forEach((f, i) => tone(f, i * .11, .25, 'triangle', .11)); tone(1047, .46, .5, 'triangle', .1); tone(784, .46, .5, 'triangle', .07); },
    defeat() { [392, 349, 294, 220].forEach((f, i) => tone(f, i * .16, .35, 'triangle', .1)); }
  };
  P.sfx = sfx;
  P.audio = {
    unlock,
    isOn: () => soundOn,
    set(on) { soundOn = !!on; if (soundOn) unlock(); },
    toggle() { soundOn = !soundOn; if (soundOn) unlock(); return soundOn; }
  };
})(window.PRIM = window.PRIM || {});
