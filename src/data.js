/* =====================================================================
   태초기 (PRIMORDIA) — src/data.js
   종족·속성·스킬·장비·정령 주술·맵·퀘스트·상점 데이터 (100% 오리지널)
   ===================================================================== */
(function (P) {
  'use strict';

  /* ---------------- 속성 (10칸 배분 · 지>수>화>풍>지) ---------------- */
  const EL_ORDER = ['earth', 'water', 'fire', 'wind'];
  const ELS = {
    earth: { id: 'earth', name: '지', full: '대지', icon: '⛰', color: '#f0bd6b', light: '#ffe0a0', dark: '#b47a2a', beat: 'water' },
    water: { id: 'water', name: '수', full: '물', icon: '💧', color: '#6cc4f2', light: '#b9e9ff', dark: '#2a7fb8', beat: 'fire' },
    fire: { id: 'fire', name: '화', full: '불', icon: '🔥', color: '#ff9a52', light: '#ffd0a8', dark: '#c9431a', beat: 'wind' },
    wind: { id: 'wind', name: '풍', full: '바람', icon: '🍃', color: '#7fe6c6', light: '#c6fff0', dark: '#2a9a7a', beat: 'earth' }
  };
  const EL_INDEX = { earth: 0, water: 1, fire: 2, wind: 3 };

  /* ---------------- 종족 ---------------- */
  const SPECIES = {
    earth: {
      id: 'earth', name: '돌껍질', img: 'assets/pet_earth.png', el: 'earth', attr: [10, 0, 0, 0], role: '탱커', rare: false, tier: 1,
      desc: '돌껍질 같은 갑옷으로 파티를 지키는 든든한 탱커. 물(수) 속성에게 강하다.',
      base: { hp: 52, atk: 9, def: 12, spd: 6 }, gr: { hp: 1.35, atk: 0.70, def: 1.40, spd: 0.55 },
      skill: { name: '돌진', mp: 8, kind: 'damage', power: 1.6, el: 'earth', aoe: false, desc: '단단한 몸통으로 적 1명을 들이받아 큰 대지 피해를 입힌다.' },
      drops: ['bone', 'stone'], exp: 22, stones: 8
    },
    water: {
      id: 'water', name: '물방울룡', img: 'assets/pet_water.png', el: 'water', attr: [0, 10, 0, 0], role: '균형', rare: false, tier: 1,
      desc: '공격·방어·순발이 고루 갖춰져 어떤 상황에서도 활약하는 올라운더.',
      base: { hp: 40, atk: 10, def: 9, spd: 9 }, gr: { hp: 1.0, atk: 1.0, def: 1.0, spd: 1.0 },
      skill: { name: '물대포', mp: 9, kind: 'damage', power: 1.62, el: 'water', aoe: false, desc: '맑은 물줄기를 쏘아 적 1명에게 물 속성 피해를 입힌다.' },
      drops: ['aqua', 'hide'], exp: 22, stones: 8
    },
    fire: {
      id: 'fire', name: '불꽃랩터', img: 'assets/pet_fire.png', el: 'fire', attr: [0, 0, 10, 0], role: '공격수', rare: false, tier: 1,
      desc: '높은 공격력과 스킬 화력이 자랑. 불 속성 기술로 단숨에 적을 눕힌다.',
      base: { hp: 34, atk: 15, def: 6, spd: 12 }, gr: { hp: 0.8, atk: 1.4, def: 0.6, spd: 1.2 },
      skill: { name: '불꽃발톱', mp: 10, kind: 'damage', power: 1.88, el: 'fire', aoe: false, desc: '불꽃이 서린 발톱으로 적 1명에게 강렬한 불 피해를 입힌다.' },
      drops: ['flame', 'bone'], exp: 22, stones: 8
    },
    wind: {
      id: 'wind', name: '바람익룡', img: 'assets/pet_wind.png', el: 'wind', attr: [0, 0, 0, 10], role: '순발형', rare: false, tier: 1,
      desc: '가장 빠른 순발력으로 늘 먼저 행동한다. 돌풍날개로 적 전체를 공격한다.',
      base: { hp: 32, atk: 10, def: 6, spd: 16 }, gr: { hp: 0.8, atk: 1.0, def: 0.6, spd: 1.6 },
      skill: { name: '돌풍날개', mp: 12, kind: 'damage', power: 1.18, el: 'wind', aoe: true, desc: '거센 날갯짓으로 모든 적에게 바람 속성 피해를 입힌다.' },
      drops: ['gale', 'hide'], exp: 22, stones: 8
    },
    rex: {
      id: 'rex', name: '태양티라노', img: 'assets/pet_rex.png', el: 'fire', attr: [0, 0, 10, 0], role: '희귀 보스', rare: true, tier: 2,
      desc: '화석 대륙의 전설. 막강한 공격력의 태양포효를 지녔다.',
      base: { hp: 56, atk: 17, def: 10, spd: 10 }, gr: { hp: 1.3, atk: 1.5, def: 1.0, spd: 1.0 },
      skill: { name: '태양포효', mp: 12, kind: 'damage', power: 1.98, el: 'fire', aoe: false, desc: '작렬하는 태양의 포효로 적 1명에게 치명적인 불 피해를 입힌다.' },
      drops: ['flame', 'bone', 'steel'], exp: 60, stones: 24
    },
    brachio: {
      id: 'brachio', name: '안개브라키오', img: 'assets/pet_brachio.png', el: 'water', attr: [0, 10, 0, 0], role: '힐러·탱커', rare: true, tier: 2,
      desc: '깊은 안개 속에 사는 신비한 희귀종. 안개치유로 아군 전체를 회복시킨다.',
      base: { hp: 62, atk: 10, def: 12, spd: 6 }, gr: { hp: 1.5, atk: 0.9, def: 1.2, spd: 0.6 },
      skill: { name: '안개치유', mp: 10, kind: 'heal', healPct: 0.28, el: null, aoe: true, desc: '푸른 안개로 아군 전체의 HP를 최대치의 28%만큼 회복시킨다.' },
      drops: ['aqua', 'hide'], exp: 60, stones: 24
    },
    steelrex: {
      id: 'steelrex', name: '강철 티라노', img: 'assets/boss_mech_rex.png', tint: null, el: 'earth', attr: [10, 0, 0, 0], role: '👑 레이드 보스', rare: true, boss: true, tier: 3,
      desc: '고대 기계 제단을 지키는 강철 껍질의 폭군. 모든 적을 쓸어버리는 강철 폭풍을 쓴다.',
      base: { hp: 70, atk: 19, def: 14, spd: 10 }, gr: { hp: 1.5, atk: 1.7, def: 1.3, spd: 1.0 },
      skill: { name: '강철 폭풍', mp: 14, kind: 'damage', power: 1.35, el: 'earth', aoe: true, desc: '강철 파편의 폭풍으로 모든 적에게 대지 피해를 입힌다.' },
      drops: ['steel', 'flame', 'bone'], exp: 180, stones: 120
    },
    leviathan: {
      id: 'leviathan', name: '심해 리바이어던', img: 'assets/boss_leviathan.png', tint: null, el: 'water', attr: [0, 10, 0, 0], role: '👑 레이드 보스', rare: true, boss: true, tier: 3,
      desc: '용암 아래 심해에서 깨어난 거대 수룡. 심해 해일로 모든 적을 집어삼킨다.',
      base: { hp: 85, atk: 15, def: 13, spd: 8 }, gr: { hp: 1.8, atk: 1.1, def: 1.4, spd: 0.7 },
      skill: { name: '심해 해일', mp: 14, kind: 'damage', power: 1.3, el: 'water', aoe: true, desc: '거대한 해일로 모든 적에게 물 속성 피해를 입힌다.' },
      drops: ['aqua', 'hide', 'steel'], exp: 220, stones: 150
    }
  };
  /* ---------------- v4.0 오리지널 페트 도감 확장 (계열 Archetype 기반) ----------------
     100% 태초기 오리지널 이름·설명·스킬. "오형제/갑각/랩터" 같은 계열 구조와 성장 수치대만 클래식 감성으로 참고. */
  const FAMILIES = {
    classic:    { id: 'classic',    name: '초원형',   icon: '🌾', order: 0 },
    ohyeongje:  { id: 'ohyeongje',  name: '오형제류', icon: '🦖', order: 1, capture: true, sub: '오형제 계열' },
    crustacean: { id: 'crustacean', name: '갑각류',   icon: '🦀', order: 2, capture: true, sub: '돌북이 계열' },
    raptor:     { id: 'raptor',     name: '랩터류',   icon: '🦅', order: 3, capture: true, sub: '맹금 계열' },
    ptero:      { id: 'ptero',      name: '익룡류',   icon: '🦇', order: 4, capture: true, sub: '익룡 계열' },
    serpent:    { id: 'serpent',    name: '수룡류',   icon: '🐉', order: 5, capture: true, sub: '수룡 계열' },
    beast:      { id: 'beast',      name: '호랑이류', icon: '🐯', order: 6, capture: true, sub: '호랑이 계열' },
    guardian:   { id: 'guardian',   name: '수호짐승', icon: '🐲', order: 7, capture: true, sub: '4대 수호짐승' },
    aegis:      { id: 'aegis',      name: '수호공룡', icon: '🛡', order: 8, capture: true, sub: '6환생 수호공룡' },
    raid:       { id: 'raid',       name: '레이드',   icon: '👑', order: 9 },
    /* ---- v4.2 신규 8계열 (포획 이동 · 도감 계열 필터 전부 연동) ---- */
    mammoth:    { id: 'mammoth',    name: '만모류',   icon: '🐘', order: 10, capture: true, sub: '거대 맘모스 계열 · 초고체력 탱커 + 탑승' },
    gorgon:     { id: 'gorgon',     name: '거신류',   icon: '🗿', order: 11, capture: true, sub: '강철 고르곤 계열 · 초고완력 원펀 + 탑승' },
    saber:      { id: 'saber',      name: '맹수류',   icon: '🐅', order: 12, capture: true, sub: '원시 호랑이·맹수 계열 · 흑호/백호 희귀종 + 탑승' },
    amphibian:  { id: 'amphibian',  name: '양서류',   icon: '🐸', order: 13, capture: true, sub: '개구리·수륙양서 계열 · 기습·치유·회피' },
    insect:     { id: 'insect',     name: '갑충류',   icon: '🪲', order: 14, capture: true, sub: '곤충·갑충 계열 · 고순발·연타·독' },
    canine:     { id: 'canine',     name: '사족류',   icon: '🐺', order: 15, capture: true, sub: '늑대·여우 계열 · 초고순발·치명타' },
    longneck:   { id: 'longneck',   name: '장경룡류', icon: '🦕', order: 16, capture: true, sub: '장경룡·원시 거룡 계열 · 광역 브레스·고급 탑승' },
    sabang:     { id: 'sabang',     name: '사방신수', icon: '🐉', order: 17, capture: true, sub: '사방신수·고대 수호 희귀 계열 · 레이드/환생/도감 보상' }
  };
  const CAPTURE_FAMILIES = ['ohyeongje', 'crustacean', 'raptor', 'ptero', 'serpent', 'beast', 'guardian', 'aegis',
    'mammoth', 'gorgon', 'saber', 'amphibian', 'insect', 'canine', 'longneck', 'sabang'];
  const NEW_SPECIES = {
    /* ---- 오형제(전사공룡) 계열 5종: S급 총성장 ~4.8~5.0 · 진화 성장 +0.48 → ~5.42~5.46 ---- */
    oh_earth: {
      name: '바위오형', img: 'assets/pet_earth.png', el: 'earth', attr: [10, 0, 0, 0], role: '대지 전사', family: 'ohyeongje', rare: false, tier: 2,
      tint: 'hue-rotate(-16deg) saturate(1.2) brightness(1.02)', evoGrowth: [0.23, 0.23],
      desc: '오형제의 맏이. 묵직한 바위 주먹으로 적의 진형을 부순다.',
      base: { hp: 60, atk: 11, def: 13, spd: 8 }, gr: { hp: 1.42, atk: 0.92, def: 1.36, spd: 0.52 },
      skill: { name: '대지강타', mp: 10, kind: 'damage', power: 1.86, el: 'earth', aoe: false, desc: '대지를 울리는 주먹으로 적 1명에게 큰 대지 피해를 입힌다.' },
      drops: ['stone', 'bone'], exp: 34, stones: 14,
      zone: { map: 'cave2', x: 14, y: 16, name: '속삭임 소동굴 2층 · 서쪽 석벽', lv: 30 }
    },
    oh_fire: {
      name: '화염오형', img: 'assets/pet_fire.png', el: 'fire', attr: [0, 0, 10, 0], role: '화염 전사', family: 'ohyeongje', rare: false, tier: 2,
      tint: 'hue-rotate(-8deg) saturate(1.25) brightness(1.02)', evoGrowth: [0.23, 0.23],
      desc: '오형제의 불꽃 막내. 타오르는 발톱으로 적을 몰아붙인다.',
      base: { hp: 52, atk: 15, def: 9, spd: 10 }, gr: { hp: 1.18, atk: 1.40, def: 0.92, spd: 0.72 },
      skill: { name: '불꽃강타', mp: 11, kind: 'damage', power: 1.90, el: 'fire', aoe: false, desc: '불꽃을 두른 일격으로 적 1명에게 강렬한 불 피해를 입힌다.' },
      drops: ['flame', 'bone'], exp: 34, stones: 14,
      zone: { map: 'raid', x: 19, y: 21, name: '고대 용암·기계 제단 · 서쪽 용암둑', lv: 80 }
    },
    oh_water3fire7: {
      name: '물불오형', img: 'assets/pet_water.png', el: 'water', attr: [0, 3, 7, 0], role: '증기 전사', family: 'ohyeongje', rare: false, tier: 2,
      tint: 'hue-rotate(-30deg) saturate(1.3) brightness(1.04)', evoGrowth: [0.23, 0.23],
      desc: '물과 불을 함께 다루는 오형제. 뿌연 수증기로 시야를 가린다.',
      base: { hp: 54, atk: 14, def: 10, spd: 9 }, gr: { hp: 1.24, atk: 1.26, def: 1.02, spd: 0.70 },
      skill: { name: '증기폭발', mp: 11, kind: 'damage', power: 1.86, el: 'water', aoe: false, desc: '끓어오른 수증기를 터뜨려 적 1명에게 물 피해를 입힌다.' },
      drops: ['aqua', 'flame'], exp: 34, stones: 14,
      zone: { map: 'crystal', x: 14, y: 12, name: '깊은 수정 산호 던전 · 서쪽 수정굴', lv: 50 }
    },
    oh_fire5wind5: {
      name: '불바람오형', img: 'assets/pet_fire.png', el: 'wind', attr: [0, 0, 5, 5], role: '회오리 전사', family: 'ohyeongje', rare: false, tier: 2,
      tint: 'hue-rotate(70deg) saturate(1.1) brightness(1.04)', evoGrowth: [0.23, 0.23],
      desc: '불꽃과 바람을 섞어 회오리를 만드는 오형제. 순발력이 빠르다.',
      base: { hp: 48, atk: 14, def: 8, spd: 13 }, gr: { hp: 1.10, atk: 1.28, def: 0.84, spd: 1.00 },
      skill: { name: '회오리불꽃', mp: 11, kind: 'damage', power: 1.80, el: 'wind', aoe: false, desc: '불꽃 회오리를 일으켜 적 1명에게 바람 피해를 입힌다.' },
      drops: ['gale', 'flame'], exp: 34, stones: 14,
      zone: { map: 'crystal', x: 42, y: 22, name: '깊은 수정 산호 던전 · 동쪽 산호터', lv: 60 }
    },
    oh_fire2wind8: {
      name: '돌풍오형', img: 'assets/pet_wind.png', el: 'wind', attr: [0, 0, 2, 8], role: '돌풍 전사', family: 'ohyeongje', rare: false, tier: 2,
      tint: 'hue-rotate(-25deg) saturate(1.15) brightness(1.04)', evoGrowth: [0.23, 0.23],
      desc: '오형제 중 가장 빠르다. 돌풍처럼 적에게 파고들어 연격을 퍼붓는다.',
      base: { hp: 44, atk: 13, def: 8, spd: 15 }, gr: { hp: 1.00, atk: 1.20, def: 0.82, spd: 1.20 },
      skill: { name: '폭풍돌격', mp: 11, kind: 'damage', power: 1.76, el: 'wind', aoe: false, desc: '돌풍을 가르는 돌격으로 적 1명에게 바람 피해를 입힌다.' },
      drops: ['gale', 'hide'], exp: 34, stones: 14,
      zone: { map: 'raid', x: 40, y: 14, name: '고대 용암·기계 제단 · 동쪽 기계탑', lv: 90 }
    },
    /* ---- 갑각(돌북이) 계열 ---- */
    crab_rock: {
      name: '돌갑옷', img: 'assets/pet_earth.png', el: 'earth', attr: [10, 0, 0, 0], role: '갑각 탱커', family: 'crustacean', rare: false, tier: 1,
      tint: 'hue-rotate(160deg) saturate(.55) brightness(1.05)',
      desc: '돌처럼 단단한 등껍질을 두른 갑각류. 밭을 뒤집어 놓는 말썽꾼이기도 하다.',
      base: { hp: 64, atk: 9, def: 15, spd: 5 }, gr: { hp: 1.45, atk: 0.68, def: 1.42, spd: 0.50 },
      skill: { name: '껍질박치기', mp: 8, kind: 'damage', power: 1.55, el: 'earth', aoe: false, desc: '단단한 등껍질로 적 1명을 들이받아 대지 피해를 입힌다.' },
      drops: ['stone', 'hide'], exp: 24, stones: 9,
      zone: { map: 'meadow', x: 14, y: 16, name: '앞마당 초원 · 서쪽 연못가', lv: 1 }
    },
    crab_lava: {
      name: '용암북이', img: 'assets/pet_earth.png', el: 'fire', attr: [0, 4, 6, 0], role: '갑각 탱커', family: 'crustacean', rare: false, tier: 2,
      tint: 'hue-rotate(-70deg) saturate(1.5) brightness(1.02)',
      desc: '등껍질 틈새로 용암이 흐르는 갑각류. 뜨거운 몸으로 적을 밀어낸다.',
      base: { hp: 62, atk: 12, def: 13, spd: 6 }, gr: { hp: 1.35, atk: 0.95, def: 1.25, spd: 0.55 },
      skill: { name: '용암껍질', mp: 9, kind: 'damage', power: 1.62, el: 'fire', aoe: false, desc: '달궈진 등껍질로 들이받아 불 피해를 입힌다.' },
      drops: ['flame', 'stone'], exp: 30, stones: 12,
      zone: { map: 'cave1', x: 12, y: 12, name: '속삭임 소동굴 1층 · 서쪽 굴', lv: 18 }
    },
    /* ---- 랩터(맹금) 계열 ---- */
    raptor_gale: {
      name: '질풍랩터', img: 'assets/pet_wind.png', el: 'wind', attr: [0, 0, 0, 10], role: '순발 공격수', family: 'raptor', rare: false, tier: 1,
      tint: 'hue-rotate(30deg) saturate(1.2) brightness(1.05)',
      desc: '바람보다 빠른 발톱을 가진 랩터. 선공을 놓치지 않는다.',
      base: { hp: 36, atk: 13, def: 7, spd: 16 }, gr: { hp: 0.82, atk: 1.10, def: 0.68, spd: 1.50 },
      skill: { name: '질풍난타', mp: 9, kind: 'damage', power: 1.70, el: 'wind', aoe: false, desc: '바람 같은 연속 발톱으로 적 1명을 할퀸다.' },
      drops: ['gale', 'bone'], exp: 26, stones: 10,
      zone: { map: 'meadow', x: 42, y: 30, name: '앞마당 초원 · 동쪽 풀밭', lv: 5 }
    },
    raptor_ember: {
      name: '불꽃맹금', img: 'assets/pet_fire.png', el: 'fire', attr: [0, 0, 7, 3], role: '맹금 공격수', family: 'raptor', rare: false, tier: 2,
      tint: 'hue-rotate(12deg) saturate(1.3) brightness(1.03)',
      desc: '불꽃 깃털을 세운 맹금. 공중에서 내리꽂으며 적을 태운다.',
      base: { hp: 38, atk: 15, def: 7, spd: 14 }, gr: { hp: 0.86, atk: 1.30, def: 0.68, spd: 1.26 },
      skill: { name: '불꽃강습', mp: 10, kind: 'damage', power: 1.82, el: 'fire', aoe: false, desc: '불꽃을 휘날리며 내리꽂아 불 피해를 입힌다.' },
      drops: ['flame', 'gale'], exp: 30, stones: 12,
      zone: { map: 'cave2', x: 36, y: 12, name: '속삭임 소동굴 2층 · 동쪽 통로', lv: 32 }
    },
    /* ---- 익룡 계열 ---- */
    ptero_storm: {
      name: '폭풍익룡', img: 'assets/pet_wind.png', el: 'wind', attr: [0, 0, 2, 8], role: '전체 공격', family: 'ptero', rare: false, tier: 2,
      tint: 'hue-rotate(170deg) saturate(1.15) brightness(1.03)',
      desc: '거대한 날개로 폭풍을 부르는 익룡. 적 전체에 돌풍을 퍼붓는다.',
      base: { hp: 34, atk: 11, def: 6, spd: 18 }, gr: { hp: 0.78, atk: 0.95, def: 0.62, spd: 1.70 },
      skill: { name: '돌풍날개', mp: 12, kind: 'damage', power: 1.18, el: 'wind', aoe: true, desc: '거센 날갯짓으로 모든 적에게 바람 피해를 입힌다.' },
      drops: ['gale', 'hide'], exp: 28, stones: 11,
      zone: { map: 'cave1', x: 38, y: 15, name: '속삭임 소동굴 1층 · 동쪽 천장굴', lv: 20 }
    },
    ptero_night: {
      name: '밤하늘익룡', img: 'assets/pet_wind.png', el: 'wind', attr: [0, 4, 0, 6], role: '야간 공격', family: 'ptero', rare: false, tier: 2,
      tint: 'hue-rotate(250deg) saturate(.7) brightness(.86)',
      desc: '어둠 속을 미끄러지듯 나는 익룡. 높은 순발력으로 적의 빈틈을 노린다.',
      base: { hp: 36, atk: 11, def: 7, spd: 16 }, gr: { hp: 0.85, atk: 1.00, def: 0.70, spd: 1.50 },
      skill: { name: '야간비행', mp: 11, kind: 'damage', power: 1.60, el: 'water', aoe: false, desc: '어둠의 활공으로 적 1명에게 물 피해를 입힌다.' },
      drops: ['aqua', 'gale'], exp: 30, stones: 12,
      zone: { map: 'crystal', x: 20, y: 30, name: '깊은 수정 산호 던전 · 남서쪽 수정굴', lv: 45 }
    },
    /* ---- 수룡 계열 ---- */
    serp_tide: {
      name: '물결수룡', img: 'assets/pet_water.png', el: 'water', attr: [0, 10, 0, 0], role: '물결 탱커', family: 'serpent', rare: false, tier: 2,
      tint: 'hue-rotate(-10deg) saturate(1.15) brightness(1.03)',
      desc: '잔잔한 물결처럼 유연한 수룡. 물줄기를 쏘아 적을 밀쳐낸다.',
      base: { hp: 58, atk: 11, def: 11, spd: 8 }, gr: { hp: 1.45, atk: 0.90, def: 1.10, spd: 0.60 },
      skill: { name: '물대포', mp: 9, kind: 'damage', power: 1.62, el: 'water', aoe: false, desc: '맑은 물줄기를 쏘아 적 1명에게 물 피해를 입힌다.' },
      drops: ['aqua', 'hide'], exp: 30, stones: 12,
      zone: { map: 'crystal', x: 40, y: 34, name: '깊은 수정 산호 던전 · 남동쪽 산호호수', lv: 55 }
    },
    serp_frost: {
      name: '서리수룡', img: 'assets/pet_water.png', el: 'water', attr: [4, 6, 0, 0], role: '서리 탱커', family: 'serpent', rare: false, tier: 2,
      tint: 'hue-rotate(40deg) saturate(.8) brightness(1.12)',
      desc: '서리 안개를 뿜는 수룡. 차가운 숨결로 적의 발을 묶는다.',
      base: { hp: 60, atk: 11, def: 12, spd: 7 }, gr: { hp: 1.50, atk: 0.88, def: 1.15, spd: 0.52 },
      skill: { name: '서리숨결', mp: 10, kind: 'damage', power: 1.65, el: 'water', aoe: false, desc: '차가운 숨결로 적 1명에게 물 피해를 입힌다.' },
      drops: ['aqua', 'stone'], exp: 30, stones: 12,
      zone: { map: 'cave2', x: 12, y: 30, name: '속삭임 소동굴 2층 · 남서쪽 굴', lv: 35 }
    },
    /* ---- 호랑이(야수) 계열 ---- */
    tiger_flame: {
      name: '불호랑', img: 'assets/pet_rex.png', el: 'fire', attr: [0, 0, 10, 0], role: '화염 야수', family: 'beast', rare: false, tier: 2,
      tint: 'hue-rotate(-24deg) saturate(1.35) brightness(1.0)',
      desc: '불꽃 갈기를 세운 야수. 날카로운 발톱으로 적의 목덜미를 노린다.',
      base: { hp: 46, atk: 16, def: 9, spd: 12 }, gr: { hp: 1.05, atk: 1.42, def: 0.85, spd: 0.90 },
      skill: { name: '화염할퀴', mp: 10, kind: 'damage', power: 1.84, el: 'fire', aoe: false, desc: '불꽃 발톱으로 적 1명을 할퀴어 불 피해를 입힌다.' },
      drops: ['flame', 'hide'], exp: 32, stones: 13,
      zone: { map: 'cave2', x: 28, y: 22, name: '속삭임 소동굴 2층 · 중앙 통로', lv: 40 }
    },
    tiger_dusk: {
      name: '황혼호랑', img: 'assets/pet_rex.png', el: 'wind', attr: [0, 0, 4, 6], role: '황혼 야수', family: 'beast', rare: false, tier: 2,
      tint: 'hue-rotate(240deg) saturate(.85) brightness(.92)',
      desc: '해 질 녘에만 모습을 드러내는 야수. 그림자처럼 빠르게 덮친다.',
      base: { hp: 44, atk: 15, def: 8, spd: 14 }, gr: { hp: 1.00, atk: 1.35, def: 0.80, spd: 1.05 },
      skill: { name: '황혼의 발톱', mp: 11, kind: 'damage', power: 1.80, el: 'wind', aoe: false, desc: '황혼의 그림자처럼 파고들어 바람 피해를 입힌다.' },
      drops: ['gale', 'hide'], exp: 32, stones: 13,
      zone: { map: 'crystal', x: 46, y: 10, name: '깊은 수정 산호 던전 · 북동쪽 수정탑', lv: 65 }
    },
    /* ---- 4대 수호짐승 (환생 증표) ---- */
    guard_azure: {
      name: '청룡 수호수', img: 'assets/pet_brachio.png', el: 'water', attr: [5, 5, 0, 0], role: '4대 수호짐승', family: 'guardian', rare: true, tier: 3,
      tint: 'hue-rotate(40deg) saturate(1.1) brightness(1.02)',
      desc: '천지동굴을 지키는 푸른 수호짐승. 엄마의 흔적이 깃든 증표를 지녔다.',
      base: { hp: 70, atk: 12, def: 14, spd: 7 }, gr: { hp: 1.55, atk: 1.00, def: 1.35, spd: 0.55 },
      skill: { name: '청람의 포효', mp: 12, kind: 'damage', power: 1.75, el: 'water', aoe: true, desc: '푸른 물결의 포효로 모든 적에게 물 피해를 입힌다.' },
      drops: ['aqua', 'pearl'], exp: 80, stones: 60,
      zone: { map: 'cave2', x: 24, y: 10, name: '유리동굴 입구', lv: 80 }
    },
    guard_white: {
      name: '백호 수호수', img: 'assets/pet_rex.png', el: 'wind', attr: [0, 0, 5, 5], role: '4대 수호짐승', family: 'guardian', rare: true, tier: 3,
      tint: 'hue-rotate(180deg) saturate(.35) brightness(1.18)',
      desc: '천지동굴의 바람을 다스리는 백호. 바람의 하프 소리를 내는 증표를 지녔다.',
      base: { hp: 64, atk: 15, def: 11, spd: 11 }, gr: { hp: 1.30, atk: 1.32, def: 1.05, spd: 0.78 },
      skill: { name: '백호의 돌진', mp: 12, kind: 'damage', power: 1.88, el: 'wind', aoe: false, desc: '질풍 같은 돌진으로 적 1명에게 바람 피해를 입힌다.' },
      drops: ['gale', 'pearl'], exp: 80, stones: 60,
      zone: { map: 'cave1', x: 24, y: 10, name: '천지동굴 입구', lv: 80 }
    },
    guard_red: {
      name: '주작 수호수', img: 'assets/pet_wind.png', el: 'fire', attr: [0, 0, 7, 3], role: '4대 수호짐승', family: 'guardian', rare: true, tier: 3,
      tint: 'hue-rotate(-60deg) saturate(1.5) brightness(1.0)',
      desc: '벽청동굴의 불씨를 지키는 주작. 물의 여신이 내린 증표를 지녔다.',
      base: { hp: 62, atk: 16, def: 10, spd: 12 }, gr: { hp: 1.25, atk: 1.40, def: 0.95, spd: 0.85 },
      skill: { name: '주작의 화염', mp: 12, kind: 'damage', power: 1.90, el: 'fire', aoe: false, desc: '불사조의 불꽃으로 적 1명에게 불 피해를 입힌다.' },
      drops: ['flame', 'pearl'], exp: 80, stones: 60,
      zone: { map: 'crystal', x: 28, y: 10, name: '벽청동굴 입구', lv: 80 }
    },
    guard_black: {
      name: '현무 수호수', img: 'assets/pet_brachio.png', el: 'earth', attr: [3, 7, 0, 0], role: '4대 수호짐승', family: 'guardian', rare: true, tier: 3,
      tint: 'hue-rotate(140deg) saturate(.5) brightness(.72)',
      desc: '진홍동굴의 어둠을 지키는 현무. 정령의 의식으로 얻는 마지막 증표를 지녔다.',
      base: { hp: 72, atk: 11, def: 15, spd: 6 }, gr: { hp: 1.60, atk: 0.95, def: 1.35, spd: 0.55 },
      skill: { name: '현무의 방벽', mp: 10, kind: 'guard', el: 'earth', aoe: false, desc: '단단한 방벽을 세워 피해를 50% 줄이고 아군을 지킨다.' },
      drops: ['stone', 'pearl'], exp: 80, stones: 60,
      zone: { map: 'raid', x: 28, y: 10, name: '진홍동굴 입구', lv: 80 }
    },
    /* ---- 6환생 수호공룡 4종 (S+ 총성장 ~5.45) ---- */
    aegis_terra: {
      name: '태초의 수호룡', img: 'assets/pet_rex.png', el: 'earth', attr: [10, 0, 0, 0], role: '6환생 수호공룡', family: 'aegis', rare: true, tier: 3,
      tint: 'hue-rotate(35deg) saturate(1.15) brightness(1.06)',
      desc: '공간의 동굴을 지키는 태초의 대지룡. 세계의 기둥을 등에 지고 있다.',
      base: { hp: 78, atk: 16, def: 16, spd: 9 }, gr: { hp: 1.60, atk: 1.20, def: 1.40, spd: 0.42 },
      skill: { name: '태초의 대지', mp: 14, kind: 'damage', power: 1.85, el: 'earth', aoe: true, desc: '대지를 뒤흔들어 모든 적에게 큰 대지 피해를 입힌다.' },
      drops: ['stone', 'pearl', 'steel'], exp: 150, stones: 120,
      zone: { map: 'crystal', x: 28, y: 22, name: '공간의 동굴 · 중심 제단', lv: 110 }
    },
    aegis_pyro: {
      name: '원시의 화룡', img: 'assets/pet_rex.png', el: 'fire', attr: [0, 0, 10, 0], role: '6환생 수호공룡', family: 'aegis', rare: true, tier: 3,
      tint: 'hue-rotate(-20deg) saturate(1.5) brightness(1.0)',
      desc: '태초의 불씨에서 태어난 화룡. 숨결만으로 대지를 녹인다.',
      base: { hp: 70, atk: 19, def: 12, spd: 11 }, gr: { hp: 1.45, atk: 1.50, def: 1.15, spd: 0.52 },
      skill: { name: '원시의 불길', mp: 14, kind: 'damage', power: 1.95, el: 'fire', aoe: false, desc: '원시의 불꽃을 뿜어 적 1명에게 치명적인 불 피해를 입힌다.' },
      drops: ['flame', 'pearl', 'steel'], exp: 150, stones: 120,
      zone: { map: 'crystal', x: 40, y: 14, name: '공간의 동굴 · 동쪽 제단', lv: 110 }
    },
    aegis_tide: {
      name: '창해의 수룡', img: 'assets/pet_brachio.png', el: 'water', attr: [0, 10, 0, 0], role: '6환생 수호공룡', family: 'aegis', rare: true, tier: 3,
      tint: 'hue-rotate(-15deg) saturate(1.2) brightness(1.04)',
      desc: '끝없는 바다를 품은 수룡. 해일을 일으켜 모든 적을 쓸어버린다.',
      base: { hp: 80, atk: 15, def: 15, spd: 8 }, gr: { hp: 1.65, atk: 1.15, def: 1.40, spd: 0.42 },
      skill: { name: '창해의 해일', mp: 14, kind: 'damage', power: 1.80, el: 'water', aoe: true, desc: '거대한 해일로 모든 적에게 물 피해를 입힌다.' },
      drops: ['aqua', 'pearl', 'steel'], exp: 150, stones: 120,
      zone: { map: 'crystal', x: 10, y: 24, name: '공간의 동굴 · 서쪽 제단', lv: 110 }
    },
    aegis_gale: {
      name: '천공의 풍룡', img: 'assets/pet_wind.png', el: 'wind', attr: [0, 0, 0, 10], role: '6환생 수호공룡', family: 'aegis', rare: true, tier: 3,
      tint: 'hue-rotate(60deg) saturate(1.05) brightness(1.1)',
      desc: '하늘을 지배하는 풍룡. 폭풍을 타고 가장 먼저 적진에 닿는다.',
      base: { hp: 66, atk: 17, def: 11, spd: 15 }, gr: { hp: 1.35, atk: 1.35, def: 1.05, spd: 0.87 },
      skill: { name: '천공의 돌풍', mp: 14, kind: 'damage', power: 1.38, el: 'wind', aoe: true, desc: '하늘을 가르는 돌풍으로 모든 적에게 바람 피해를 입힌다.' },
      drops: ['gale', 'pearl', 'steel'], exp: 150, stones: 120,
      zone: { map: 'crystal', x: 46, y: 28, name: '공간의 동굴 · 남동쪽 제단', lv: 110 }
    },
    /* ---- v4.1 레이드 전용 거대 기계 보스 5종 (필드에 출현하지 않고 레이드 허브에서만 도전) ---- */
    raid_tyrant: {
      name: '강철 폭군', img: 'assets/boss_mech_rex.png', el: 'fire', attr: [0, 0, 7, 3], role: '👑 레이드 보스', family: 'raid', rare: true, boss: true, tier: 3, raid: true,
      tint: null,
      desc: '기계 제단 한가운데를 지키는 입문 레이드 보스. 무속성·화의 강철 폭풍으로 전장을 쓸어버린다.',
      base: { hp: 58, atk: 14, def: 9, spd: 10 }, gr: { hp: 1.35, atk: 1.25, def: 1.05, spd: 0.9 },
      skill: { name: '강철 폭풍', mp: 12, kind: 'damage', power: 1.22, el: 'fire', aoe: true, desc: '강철 파편의 폭풍으로 모든 적에게 불 피해를 입힌다.' },
      drops: ['steel', 'flame'], exp: 120, stones: 20
    },
    raid_colossus: {
      name: '철갑 거신', img: 'assets/boss_mech_rex.png', el: 'earth', attr: [10, 0, 0, 0], role: '👑 레이드 보스', family: 'raid', rare: true, boss: true, tier: 3, raid: true,
      tint: 'hue-rotate(42deg) saturate(.72) brightness(.96)',
      desc: '대지의 광맥을 삼킨 거대 기계 거신. 묵직한 대지의 철퇴로 탱커를 짓밟는다.',
      base: { hp: 68, atk: 13, def: 13, spd: 7 }, gr: { hp: 1.55, atk: 1.15, def: 1.25, spd: 0.6 },
      skill: { name: '대지의 철퇴', mp: 13, kind: 'damage', power: 1.25, el: 'earth', aoe: true, desc: '대지를 내리쳐 모든 적에게 대지 피해를 입힌다.' },
      drops: ['steel', 'stone'], exp: 130, stones: 22
    },
    raid_seadragon: {
      name: '강철 해룡', img: 'assets/boss_leviathan.png', el: 'water', attr: [0, 10, 0, 0], role: '👑 레이드 보스', family: 'raid', rare: true, boss: true, tier: 3, raid: true,
      tint: 'hue-rotate(10deg) saturate(.95) brightness(1.02)',
      desc: '심해의 강철 껍질을 두른 거대 수룡. 강철 해일로 모든 적을 집어삼킨다.',
      base: { hp: 66, atk: 14, def: 11, spd: 9 }, gr: { hp: 1.5, atk: 1.2, def: 1.15, spd: 0.75 },
      skill: { name: '강철 해일', mp: 13, kind: 'damage', power: 1.24, el: 'water', aoe: true, desc: '강철이 섞인 해일로 모든 적에게 물 피해를 입힌다.' },
      drops: ['steel', 'aqua'], exp: 130, stones: 22
    },
    raid_firedragon: {
      name: '화염 강철룡', img: 'assets/boss_leviathan.png', el: 'fire', attr: [0, 0, 10, 0], role: '👑 레이드 보스', family: 'raid', rare: true, boss: true, tier: 3, raid: true,
      tint: 'hue-rotate(-42deg) saturate(1.55) brightness(1.0)',
      desc: '용광로의 불을 품은 강철룡. 모든 것을 녹이는 용암 분출을 내뿜는다.',
      base: { hp: 62, atk: 17, def: 10, spd: 11 }, gr: { hp: 1.4, atk: 1.4, def: 1.0, spd: 0.85 },
      skill: { name: '용암 분출', mp: 14, kind: 'damage', power: 1.34, el: 'fire', aoe: false, desc: '끓는 용암을 뿜어 적 1명에게 치명적인 불 피해를 입힌다.' },
      drops: ['steel', 'flame'], exp: 140, stones: 24
    },
    raid_stormwing: {
      name: '폭풍 강철익룡', img: 'assets/boss_mech_rex.png', el: 'wind', attr: [0, 0, 0, 10], role: '👑 레이드 보스', family: 'raid', rare: true, boss: true, tier: 3, raid: true,
      tint: 'hue-rotate(165deg) saturate(1.05) brightness(1.06)',
      desc: '폭풍의 날개를 단 기계 익룡. 하늘에서 강철 폭격을 퍼붓는다.',
      base: { hp: 58, atk: 15, def: 9, spd: 15 }, gr: { hp: 1.3, atk: 1.3, def: 0.95, spd: 1.2 },
      skill: { name: '폭풍 폭격', mp: 14, kind: 'damage', power: 1.3, el: 'wind', aoe: true, desc: '폭풍을 가르며 모든 적에게 바람 피해를 입힌다.' },
      drops: ['steel', 'gale'], exp: 140, stones: 24
    }
  };
  Object.keys(NEW_SPECIES).forEach(id => { NEW_SPECIES[id].id = id; SPECIES[id] = NEW_SPECIES[id]; });

  /* =====================================================================
     v4.2 오리지널 페트 도감 대폭 확장 — 신규 8계열 39종 + 오형제 진화형 5종 + 합성 1·2·3단계 3종 (총 47종 추가 → 도감 83종)
     100% 태초기 오리지널 이름·설명·스킬. 기존 에셋 + CSS tint 조합으로 종별 색감 구분.
     ===================================================================== */
  const SPECIES_V42 = {
    /* ============ 🐘 만모류 — 거대 맘모스 계열 (초고체력 탱커 + 탑승 가능) ============ */
    mam_grass: {
      name: '풀결만모', img: 'assets/pet_brachio.png', tint: 'hue-rotate(18deg) saturate(1.25) brightness(1.02)', el: 'earth', attr: [10, 0, 0, 0],
      role: '초원 만모 탱커', roleTag: '탱커', family: 'mammoth', rare: false, tier: 1, ride: true,
      desc: '초원 남쪽 풀언덕을 지키는 아기 만모. 풀결 같은 털 속에 두꺼운 지방층을 품고 있다.',
      base: { hp: 66, atk: 8, def: 13, spd: 4 }, gr: { hp: 1.55, atk: 0.65, def: 1.40, spd: 0.42 },
      skill: { name: '풀등들이받기', mp: 8, kind: 'damage', power: 1.52, el: 'earth', aoe: false, desc: '풀결 털을 앞세워 적 1명을 묵직하게 들이받아 대지 피해를 입힌다.' },
      drops: ['hide', 'bone'], exp: 24, stones: 9,
      zone: { map: 'meadow', x: 24, y: 22, name: '앞마당 초원 · 남쪽 풀언덕', lv: 6 }
    },
    mam_tide: {
      name: '물결만모', img: 'assets/pet_brachio.png', tint: 'hue-rotate(-42deg) saturate(.95) brightness(1.08)', el: 'water', attr: [0, 10, 0, 0],
      role: '지하연못 만모 탱커', roleTag: '탱커', family: 'mammoth', rare: false, tier: 2, ride: true,
      desc: '소동굴 지하연못에서 물결을 일으키며 사는 만모. 젖은 몸은 더 무거워져 잘 밀리지 않는다.',
      base: { hp: 72, atk: 9, def: 14, spd: 5 }, gr: { hp: 1.62, atk: 0.70, def: 1.36, spd: 0.44 },
      skill: { name: '지하물줄기', mp: 9, kind: 'damage', power: 1.60, el: 'water', aoe: false, desc: '코끝으로 지하수를 뿜어 적 1명에게 물 피해를 입힌다.' },
      drops: ['aqua', 'hide'], exp: 32, stones: 13,
      zone: { map: 'cave1', x: 8, y: 22, name: '속삭임 소동굴 1층 · 서쪽 지하연못', lv: 20 }
    },
    mam_ember: {
      name: '불꽃만모', img: 'assets/pet_brachio.png', tint: 'hue-rotate(-52deg) saturate(1.45) brightness(1.0)', el: 'fire', attr: [0, 0, 10, 0],
      role: '용암틈 만모 탱커', roleTag: '탱커', family: 'mammoth', rare: false, tier: 2, ride: true,
      desc: '소동굴 2층 용암틈에서 잠자는 만모. 등에 난 털끝마다 붉은 불티가 깃들어 있다.',
      base: { hp: 70, atk: 12, def: 12, spd: 5 }, gr: { hp: 1.48, atk: 0.92, def: 1.20, spd: 0.48 },
      skill: { name: '불꽃뿔들이받기', mp: 10, kind: 'damage', power: 1.72, el: 'fire', aoe: false, desc: '불꽃이 어린 뿔로 적 1명을 들이받아 강렬한 불 피해를 입힌다.' },
      drops: ['flame', 'hide'], exp: 34, stones: 14,
      zone: { map: 'cave2', x: 40, y: 26, name: '속삭임 소동굴 2층 · 동쪽 용암틈', lv: 32 }
    },
    mam_gale: {
      name: '폭풍만모', img: 'assets/pet_brachio.png', tint: 'hue-rotate(95deg) saturate(1.1) brightness(1.05)', el: 'wind', attr: [0, 0, 0, 10],
      role: '폭풍언덕 만모 탱커', roleTag: '탱커', family: 'mammoth', rare: false, tier: 2, ride: true,
      desc: '수정벽 사이 바람길을 걷는 만모. 묵직한 몸집과 달리 발놀림이 유난히 가볍다.',
      base: { hp: 68, atk: 11, def: 12, spd: 9 }, gr: { hp: 1.42, atk: 0.88, def: 1.08, spd: 0.78 },
      skill: { name: '돌풍들이받기', mp: 10, kind: 'damage', power: 1.68, el: 'wind', aoe: false, desc: '거세게 몰아치는 바람을 두르고 적 1명을 들이받아 바람 피해를 입힌다.' },
      drops: ['gale', 'hide'], exp: 38, stones: 16,
      zone: { map: 'crystal', x: 8, y: 18, name: '깊은 수정 산호 던전 · 서쪽 수정벽', lv: 55 }
    },
    mam_prime: {
      name: '태고만모왕', img: 'assets/pet_brachio.png', tint: 'hue-rotate(-12deg) saturate(.75) brightness(.9) contrast(1.08)', el: 'earth', attr: [8, 0, 0, 2],
      role: '태고의 만모 왕', roleTag: '탱커', family: 'mammoth', rare: true, tier: 3, ride: true,
      desc: '폭풍절벽 위에 홀로 서 있는 태고의 만모 왕. 한 번의 발구르기로 절벽 전체를 울린다.',
      base: { hp: 90, atk: 14, def: 17, spd: 6 }, gr: { hp: 1.72, atk: 0.96, def: 1.44, spd: 0.52 },
      skill: { name: '태고의 발구르기', mp: 13, kind: 'damage', power: 1.34, el: 'earth', aoe: true, desc: '대지를 울리는 발구르기로 모든 적에게 큰 대지 피해를 입힌다.' },
      drops: ['stone', 'pearl', 'steel'], exp: 130, stones: 70,
      zone: { map: 'raid', x: 46, y: 34, name: '고대 용암·기계 제단 · 남동쪽 폭풍절벽', lv: 105 }
    },

    /* ============ 🗿 거신류 — 강철 고르곤 계열 (초고완력·저순발 원펀형 + 탑승 가능) ============ */
    gor_brass: {
      name: '쇠뿔고르곤', img: 'assets/boss_mech_rex.png', tint: 'hue-rotate(28deg) saturate(.85) brightness(1.05) sepia(.25)', el: 'earth', attr: [10, 0, 0, 0],
      role: '쇠광맥 거신', roleTag: '딜러', family: 'gorgon', rare: false, tier: 2, ride: true,
      desc: '쇠광맥에서 녹슨 쇠뿔을 갈고 자라는 거신. 느리지만 한 방이 무시무시하다.',
      base: { hp: 58, atk: 17, def: 12, spd: 4 }, gr: { hp: 1.15, atk: 1.55, def: 1.05, spd: 0.35 },
      skill: { name: '쇠뿔분쇄', mp: 10, kind: 'damage', power: 1.96, el: 'earth', aoe: false, desc: '쇠뿔을 있는 힘껏 내리꽂아 적 1명에게 큰 대지 피해를 입힌다.' },
      drops: ['stone', 'steel'], exp: 34, stones: 14,
      zone: { map: 'cave1', x: 36, y: 28, name: '속삭임 소동굴 1층 · 남동쪽 쇠광맥', lv: 24 }
    },
    gor_lava: {
      name: '용암고르곤', img: 'assets/boss_mech_rex.png', tint: 'hue-rotate(-38deg) saturate(1.55) brightness(1.0)', el: 'fire', attr: [0, 0, 10, 0],
      role: '용암굴 거신', roleTag: '딜러', family: 'gorgon', rare: false, tier: 2, ride: true,
      desc: '용암굴 바닥에서 식지 않은 암석 몸을 이끌고 일어나는 거신. 주먹 끝이 벌겋게 달아 있다.',
      base: { hp: 56, atk: 18, def: 11, spd: 4 }, gr: { hp: 1.12, atk: 1.64, def: 1.00, spd: 0.36 },
      skill: { name: '용암분쇄', mp: 11, kind: 'damage', power: 2.00, el: 'fire', aoe: false, desc: '달궈진 주먹을 내리쳐 적 1명에게 치명적인 불 피해를 입힌다.' },
      drops: ['flame', 'steel'], exp: 38, stones: 16,
      zone: { map: 'cave2', x: 8, y: 8, name: '속삭임 소동굴 2층 · 북서쪽 용암굴', lv: 40 }
    },
    gor_steel: {
      name: '강철고르곤', img: 'assets/boss_mech_rex.png', tint: 'hue-rotate(16deg) saturate(.78) brightness(1.06) contrast(1.1)', el: 'earth', attr: [10, 0, 0, 0],
      role: '강철폐허 거신', roleTag: '딜러', family: 'gorgon', rare: true, tier: 3, ride: true,
      desc: '강철폐허의 주인. 온몸이 고대 강철판으로 덮여 있어 어떤 공격도 튕겨 낸다.',
      base: { hp: 70, atk: 21, def: 14, spd: 5 }, gr: { hp: 1.35, atk: 1.68, def: 1.20, spd: 0.40 },
      skill: { name: '강철분쇄포', mp: 13, kind: 'damage', power: 2.12, el: 'earth', aoe: false, desc: '강철 주먹을 직선으로 뻗어 적 1명에게 치명적인 대지 피해를 입힌다.' },
      drops: ['steel', 'stone', 'pearl'], exp: 110, stones: 50,
      zone: { map: 'raid', x: 10, y: 30, name: '고대 용암·기계 제단 · 서쪽 강철폐허', lv: 90 }
    },
    gor_abyss: {
      name: '심해고르곤', img: 'assets/boss_leviathan.png', tint: 'hue-rotate(180deg) saturate(.8) brightness(1.05)', el: 'water', attr: [0, 10, 0, 0],
      role: '심해수정 거신', roleTag: '딜러', family: 'gorgon', rare: false, tier: 2, ride: true,
      desc: '심해수정 아래 가라앉아 있던 거신. 수압을 견디느라 껍질이 유난히 단단하다.',
      base: { hp: 60, atk: 17, def: 12, spd: 5 }, gr: { hp: 1.20, atk: 1.55, def: 1.15, spd: 0.40 },
      skill: { name: '심해분쇄', mp: 11, kind: 'damage', power: 1.98, el: 'water', aoe: false, desc: '물속에서 단단한 주먹을 뻗어 적 1명에게 큰 물 피해를 입힌다.' },
      drops: ['aqua', 'steel'], exp: 44, stones: 20,
      zone: { map: 'crystal', x: 48, y: 38, name: '깊은 수정 산호 던전 · 남동쪽 심해수정', lv: 70 }
    },

    /* ============ 🐅 맹수류 — 원시 호랑이·맹수 계열 (탑승 인기 · 흑호/백호 희귀종) ============ */
    saber_grass: {
      name: '풀숲호랑', img: 'assets/pet_rex.png', tint: 'hue-rotate(50deg) saturate(1.15) brightness(.98)', el: 'earth', attr: [10, 0, 0, 0],
      role: '풀숲 맹수', roleTag: '딜러', family: 'saber', rare: false, tier: 1, ride: true,
      desc: '키큰 풀숲에 몸을 숨기고 사냥감을 노리는 맹수. 등줄무늬가 풀색과 똑같이 변한다.',
      base: { hp: 44, atk: 14, def: 8, spd: 12 }, gr: { hp: 1.05, atk: 1.30, def: 0.82, spd: 0.95 },
      skill: { name: '풀숲덮치기', mp: 9, kind: 'damage', power: 1.78, el: 'earth', aoe: false, desc: '풀숲에서 뛰쳐나와 적 1명을 덮쳐 큰 대지 피해를 입힌다.' },
      drops: ['hide', 'bone'], exp: 26, stones: 10,
      zone: { map: 'meadow', x: 48, y: 12, name: '앞마당 초원 · 동쪽 키큰풀숲', lv: 8 }
    },
    saber_tide: {
      name: '물결호랑', img: 'assets/pet_rex.png', tint: 'hue-rotate(170deg) saturate(1.05) brightness(1.02)', el: 'water', attr: [0, 10, 0, 0],
      role: '지하폭포 맹수', roleTag: '딜러', family: 'saber', rare: false, tier: 2, ride: true,
      desc: '지하폭포 물보라 속을 헤엄쳐 다니는 맹수. 젖은 털이 푸르게 빛난다.',
      base: { hp: 46, atk: 15, def: 8, spd: 13 }, gr: { hp: 1.05, atk: 1.34, def: 0.82, spd: 1.00 },
      skill: { name: '물결할퀴', mp: 10, kind: 'damage', power: 1.82, el: 'water', aoe: false, desc: '물보라를 일으키며 발톱을 내질러 적 1명에게 물 피해를 입힌다.' },
      drops: ['aqua', 'hide'], exp: 32, stones: 13,
      zone: { map: 'cave1', x: 14, y: 26, name: '속삭임 소동굴 1층 · 남서쪽 지하폭포', lv: 22 }
    },
    saber_flame: {
      name: '불꽃호랑', img: 'assets/pet_rex.png', tint: 'hue-rotate(-14deg) saturate(1.4) brightness(1.02)', el: 'fire', attr: [0, 0, 10, 0],
      role: '화염통로 맹수', roleTag: '딜러', family: 'saber', rare: false, tier: 2, ride: true,
      desc: '화염통로를 누비는 맹수. 숨을 내쉴 때마다 갈기 끝에서 작은 불꽃이 튄다.',
      base: { hp: 45, atk: 16, def: 8, spd: 13 }, gr: { hp: 1.02, atk: 1.40, def: 0.80, spd: 1.00 },
      skill: { name: '불꽃연격', mp: 10, kind: 'damage', power: 1.86, el: 'fire', aoe: false, desc: '불꽃을 두른 발톱으로 연달아 할퀴어 적 1명에게 불 피해를 입힌다.' },
      drops: ['flame', 'hide'], exp: 36, stones: 15,
      zone: { map: 'cave2', x: 42, y: 8, name: '속삭임 소동굴 2층 · 북동쪽 화염통로', lv: 36 }
    },
    saber_gale: {
      name: '바람호랑', img: 'assets/pet_rex.png', tint: 'hue-rotate(115deg) saturate(1.05) brightness(1.06)', el: 'wind', attr: [0, 0, 0, 10],
      role: '산호광장 맹수', roleTag: '딜러', family: 'saber', rare: false, tier: 2, ride: true,
      desc: '산호광장을 바람처럼 가로지르는 맹수. 발소리조차 들리지 않는다.',
      base: { hp: 43, atk: 15, def: 8, spd: 16 }, gr: { hp: 0.98, atk: 1.32, def: 0.78, spd: 1.22 },
      skill: { name: '바람할퀴', mp: 10, kind: 'damage', power: 1.84, el: 'wind', aoe: false, desc: '바람을 가르는 발톱으로 적 1명에게 바람 피해를 입힌다.' },
      drops: ['gale', 'hide'], exp: 40, stones: 17,
      zone: { map: 'crystal', x: 30, y: 28, name: '깊은 수정 산호 던전 · 중앙 산호광장', lv: 50 }
    },
    saber_black: {
      name: '흑호왕', img: 'assets/pet_rex.png', tint: 'hue-rotate(230deg) saturate(.45) brightness(.62) contrast(1.15)', el: 'wind', attr: [3, 0, 0, 7],
      role: '검은바위 흑호', roleTag: '딜러', family: 'saber', rare: true, tier: 3, ride: true,
      desc: '검은바위 위에 군림하는 흑호의 왕. 어둠 속에서 눈동자만 번뜩인다.',
      base: { hp: 52, atk: 20, def: 10, spd: 16 }, gr: { hp: 1.10, atk: 1.58, def: 0.90, spd: 1.14 },
      skill: { name: '흑염할퀴', mp: 13, kind: 'damage', power: 2.08, el: 'wind', aoe: false, critBonus: 0.2, desc: '검은 바람을 두른 발톱으로 적 1명의 급소를 노려 치명적인 바람 피해를 입힌다.' },
      drops: ['gale', 'pearl', 'flame'], exp: 120, stones: 60,
      zone: { map: 'raid', x: 36, y: 30, name: '고대 용암·기계 제단 · 동남쪽 검은바위', lv: 100 }
    },
    saber_white: {
      name: '백호신', img: 'assets/pet_rex.png', tint: 'hue-rotate(185deg) saturate(.25) brightness(1.28) contrast(.95)', el: 'wind', attr: [0, 0, 5, 5],
      role: '백호제단 성수', roleTag: '딜러', family: 'saber', rare: true, tier: 3, ride: true,
      desc: '백호제단을 지키는 눈처럼 흰 맹수. 신성한 기운이 서린 갈기가 바람을 가른다.',
      base: { hp: 54, atk: 18, def: 11, spd: 15 }, gr: { hp: 1.14, atk: 1.50, def: 0.94, spd: 1.10 },
      skill: { name: '백호쇄도', mp: 13, kind: 'damage', power: 1.36, el: 'wind', aoe: true, desc: '하얀 바람을 일으키며 쇄도해 모든 적에게 바람 피해를 입힌다.' },
      drops: ['gale', 'pearl', 'stone'], exp: 100, stones: 50,
      zone: { map: 'crystal', x: 12, y: 38, name: '깊은 수정 산호 던전 · 남서쪽 백호제단', lv: 80 }
    },

    /* ============ 🐸 양서류 — 개구리·수륙양서 계열 (기습·치유·회피 특화) ============ */
    fang_pond: {
      name: '연못개굴', img: 'assets/pet_water.png', tint: 'hue-rotate(95deg) saturate(1.35) brightness(1.05)', el: 'water', attr: [0, 10, 0, 0],
      role: '연못둑 양서', roleTag: '순발', family: 'amphibian', rare: false, tier: 1, ride: false,
      desc: '서쪽 연못둑에서 한밤중에 울어대는 개구리. 혀가 튀어나오는 속도가 눈으로 못 쫓을 만큼 빠르다.',
      base: { hp: 36, atk: 10, def: 7, spd: 14 }, gr: { hp: 0.90, atk: 0.98, def: 0.70, spd: 1.44 },
      skill: { name: '기습물수리', mp: 8, kind: 'damage', power: 1.50, el: 'water', aoe: false, critBonus: 0.2, desc: '뒤에서 튀어나와 물을 튀기며 적 1명의 급소를 수리친다.' },
      drops: ['aqua', 'hide'], exp: 22, stones: 8,
      zone: { map: 'meadow', x: 10, y: 28, name: '앞마당 초원 · 서쪽 연못둑', lv: 4 }
    },
    fang_mist: {
      name: '독안개개굴', img: 'assets/pet_water.png', tint: 'hue-rotate(-55deg) saturate(1.1) brightness(.92) sepia(.25)', el: 'water', attr: [4, 6, 0, 0],
      role: '안개연못 양서', roleTag: '순발', family: 'amphibian', rare: false, tier: 2, ride: false,
      desc: '안개연못 수면을 뿌옇게 띄우는 양서. 안개 속에서 나타나 기습하는 것을 좋아한다.',
      base: { hp: 42, atk: 11, def: 8, spd: 14 }, gr: { hp: 0.96, atk: 1.02, def: 0.76, spd: 1.42 },
      skill: { name: '안개기습', mp: 9, kind: 'damage', power: 1.68, el: 'water', aoe: false, critBonus: 0.2, desc: '안개 속에서 나타나 적 1명의 빈틈을 노려 물 피해를 입힌다.' },
      drops: ['aqua', 'stone'], exp: 30, stones: 12,
      zone: { map: 'cave1', x: 30, y: 20, name: '속삭임 소동굴 1층 · 중앙 안개연못', lv: 18 }
    },
    fang_heal: {
      name: '치유개굴', img: 'assets/pet_water.png', tint: 'hue-rotate(15deg) saturate(.85) brightness(1.14)', el: 'water', attr: [0, 10, 0, 0],
      role: '약수터 치유 양서', roleTag: '지원', family: 'amphibian', rare: false, tier: 2, ride: false,
      desc: '약수터에 사는 온순한 양서. 울음소리만 들어도 상처가 아물어 아군을 돌본다.',
      base: { hp: 48, atk: 9, def: 9, spd: 12 }, gr: { hp: 1.12, atk: 0.82, def: 0.90, spd: 1.22 },
      skill: { name: '맑은 치유', mp: 10, kind: 'heal', healPct: 0.30, el: null, aoe: true, desc: '맑은 약수안개로 아군 전체의 HP를 최대치의 30%만큼 회복시킨다.' },
      drops: ['aqua', 'pearl'], exp: 32, stones: 13,
      zone: { map: 'cave2', x: 20, y: 18, name: '속삭임 소동굴 2층 · 중앙 약수터', lv: 34 }
    },
    fang_crystal: {
      name: '수정개굴', img: 'assets/pet_water.png', tint: 'hue-rotate(150deg) saturate(1.3) brightness(1.1)', el: 'water', attr: [0, 10, 0, 0],
      role: '수정웅덩이 양서', roleTag: '순발', family: 'amphibian', rare: false, tier: 2, ride: false,
      desc: '수정웅덩이의 반짝이는 물을 등에 얹고 사는 양서. 몸이 수정처럼 투명하게 빛난다.',
      base: { hp: 46, atk: 12, def: 9, spd: 15 }, gr: { hp: 1.02, atk: 1.08, def: 0.80, spd: 1.46 },
      skill: { name: '수정수리', mp: 10, kind: 'damage', power: 1.72, el: 'water', aoe: false, critBonus: 0.15, desc: '수정처럼 단단한 물혀를 튕겨 적 1명에게 물 피해를 입힌다.' },
      drops: ['aqua', 'gale'], exp: 40, stones: 17,
      zone: { map: 'crystal', x: 22, y: 38, name: '깊은 수정 산호 던전 · 남서쪽 수정웅덩이', lv: 48 }
    },
    fang_thunder: {
      name: '천둥개굴', img: 'assets/pet_water.png', tint: 'hue-rotate(235deg) saturate(1.25) brightness(1.08)', el: 'wind', attr: [0, 0, 0, 10],
      role: '천둥웅덩이 양서', roleTag: '순발', family: 'amphibian', rare: false, tier: 2, ride: false,
      desc: '천둥웅덩이에서 번개가 칠 때마다 함께 울어대는 양서. 도약 속도가 번개처럼 빠르다.',
      base: { hp: 44, atk: 13, def: 8, spd: 18 }, gr: { hp: 0.92, atk: 1.12, def: 0.74, spd: 1.58 },
      skill: { name: '천둥도약', mp: 11, kind: 'damage', power: 1.80, el: 'wind', aoe: false, critBonus: 0.2, desc: '천둥처럼 튀어올라 적 1명의 급소를 내리쳐 바람 피해를 입힌다.' },
      drops: ['gale', 'aqua'], exp: 44, stones: 20,
      zone: { map: 'crystal', x: 44, y: 22, name: '깊은 수정 산호 던전 · 동쪽 천둥웅덩이', lv: 62 }
    },

    /* ============ 🪲 갑충류 — 곤충·갑충 계열 (고순발·연타/독 특화) ============ */
    bug_scarab: {
      name: '딱정갑충', img: 'assets/pet_earth.png', tint: 'hue-rotate(210deg) saturate(1.2) brightness(.88)', el: 'earth', attr: [10, 0, 0, 0],
      role: '돌밭 갑충', roleTag: '순발', family: 'insect', rare: false, tier: 1, ride: false,
      desc: '돌밭을 굴러다니는 단단한 갑충. 등껍질로 돌을 밀어내고 연달아 들이받는다.',
      base: { hp: 34, atk: 11, def: 9, spd: 15 }, gr: { hp: 0.78, atk: 0.96, def: 0.78, spd: 1.50 },
      skill: { name: '갑각연격', mp: 8, kind: 'multi', power: 0.72, hits: 2, el: 'earth', aoe: false, desc: '단단한 등껍질로 적 1명을 2연타해 대지 피해를 입힌다.' },
      drops: ['bone', 'stone'], exp: 24, stones: 9,
      zone: { map: 'meadow', x: 36, y: 34, name: '앞마당 초원 · 남동쪽 돌밭', lv: 10 }
    },
    bug_stag: {
      name: '불꽃사슴벌', img: 'assets/pet_fire.png', tint: 'hue-rotate(28deg) saturate(1.3) brightness(.95)', el: 'fire', attr: [0, 0, 10, 0],
      role: '버섯굴 사슴벌', roleTag: '순발', family: 'insect', rare: false, tier: 2, ride: false,
      desc: '뜨거운 버섯굴에 사는 사슴벌. 집게 사이로 불똥이 튀며 빠르게 연타한다.',
      base: { hp: 36, atk: 13, def: 8, spd: 16 }, gr: { hp: 0.80, atk: 1.10, def: 0.70, spd: 1.56 },
      skill: { name: '불꽃집게연타', mp: 9, kind: 'multi', power: 0.62, hits: 3, el: 'fire', aoe: false, desc: '불꽃이 어린 집게로 적 1명을 3연타해 불 피해를 입힌다.' },
      drops: ['flame', 'bone'], exp: 30, stones: 12,
      zone: { map: 'cave1', x: 42, y: 30, name: '속삭임 소동굴 1층 · 남동쪽 버섯굴', lv: 26 }
    },
    bug_venom: {
      name: '독침갑충', img: 'assets/pet_wind.png', tint: 'hue-rotate(-35deg) saturate(1.35) brightness(.9)', el: 'wind', attr: [4, 0, 0, 6],
      role: '독버섯굴 갑충', roleTag: '순발', family: 'insect', rare: false, tier: 2, ride: false,
      desc: '독버섯굴에서 자란 갑충. 꼬리 끝 독침을 빠르게 세 번 찔러 넣는다.',
      base: { hp: 36, atk: 13, def: 8, spd: 18 }, gr: { hp: 0.78, atk: 1.08, def: 0.68, spd: 1.66 },
      skill: { name: '맹독침연타', mp: 10, kind: 'multi', power: 0.58, hits: 3, el: 'wind', aoe: false, desc: '독기를 실은 침으로 적 1명을 3연타해 바람 피해를 입힌다.' },
      drops: ['gale', 'bone'], exp: 34, stones: 14,
      zone: { map: 'cave2', x: 40, y: 16, name: '속삭임 소동굴 2층 · 동쪽 독버섯굴', lv: 38 }
    },
    bug_longhorn: {
      name: '수정하늘소', img: 'assets/pet_wind.png', tint: 'hue-rotate(155deg) saturate(1.35) brightness(1.12)', el: 'wind', attr: [0, 0, 0, 10],
      role: '수정숲 하늘소', roleTag: '순발', family: 'insect', rare: false, tier: 2, ride: false,
      desc: '수정숲 사이를 날아다니는 하늘소. 수정 같은 더듬이로 빠르게 네 번 찌른다.',
      base: { hp: 34, atk: 13, def: 7, spd: 20 }, gr: { hp: 0.74, atk: 1.05, def: 0.64, spd: 1.85 },
      skill: { name: '수정뿔난타', mp: 11, kind: 'multi', power: 0.55, hits: 4, el: 'wind', aoe: false, desc: '수정뿔로 적 1명을 4연타해 바람 피해를 입힌다.' },
      drops: ['gale', 'aqua'], exp: 40, stones: 17,
      zone: { map: 'crystal', x: 34, y: 38, name: '깊은 수정 산호 던전 · 남쪽 수정숲', lv: 52 }
    },
    bug_cicada: {
      name: '천둥매미', img: 'assets/pet_wind.png', tint: 'hue-rotate(265deg) saturate(1.45) brightness(1.14)', el: 'wind', attr: [0, 0, 0, 10],
      role: '천둥탑 매미', roleTag: '순발', family: 'insect', rare: true, tier: 3, ride: false,
      desc: '천둥탑 꼭대기에서 울음소리로 폭풍을 부르는 매미. 다섯 번 연속으로 울려 적을 몰아붙인다.',
      base: { hp: 36, atk: 15, def: 7, spd: 24 }, gr: { hp: 0.72, atk: 1.12, def: 0.62, spd: 2.02 },
      skill: { name: '천둥연음', mp: 13, kind: 'multi', power: 0.46, hits: 5, el: 'wind', aoe: false, desc: '천둥 같은 울음으로 적 1명을 5연타해 바람 피해를 입힌다.' },
      drops: ['gale', 'steel', 'pearl'], exp: 90, stones: 40,
      zone: { map: 'raid', x: 46, y: 8, name: '고대 용암·기계 제단 · 북동쪽 천둥탑', lv: 85 }
    },

    /* ============ 🐺 사족류 — 늑대·여우 계열 (초고순발·크리티컬 특화) ============ */
    fang_dawn: {
      name: '새벽늑대', img: 'assets/pet_wind.png', tint: 'hue-rotate(-95deg) saturate(1.25) brightness(1.02)', el: 'wind', attr: [0, 0, 0, 10],
      role: '여명언덕 늑대', roleTag: '순발', family: 'canine', rare: false, tier: 1, ride: false,
      desc: '여명언덕에서 해 뜨기 전에 먼저 달리는 늑대. 새벽바람을 가르는 이빨이 날카롭다.',
      base: { hp: 38, atk: 13, def: 7, spd: 17 }, gr: { hp: 0.86, atk: 1.12, def: 0.66, spd: 1.42 },
      skill: { name: '새벽물기', mp: 9, kind: 'damage', power: 1.66, el: 'wind', aoe: false, critBonus: 0.2, desc: '새벽바람처럼 달려들어 적 1명의 목덜미를 물어 바람 피해를 입힌다.' },
      drops: ['gale', 'hide'], exp: 26, stones: 10,
      zone: { map: 'meadow', x: 50, y: 36, name: '앞마당 초원 · 남동쪽 여명언덕', lv: 12 }
    },
    fang_frost: {
      name: '서리여우', img: 'assets/pet_water.png', tint: 'hue-rotate(30deg) saturate(.55) brightness(1.22)', el: 'water', attr: [0, 10, 0, 0],
      role: '서리굴 여우', roleTag: '순발', family: 'canine', rare: false, tier: 2, ride: false,
      desc: '서리굴 입구에 하얀 숨을 내쉬며 사는 여우. 발자국마다 서리가 내려앉는다.',
      base: { hp: 38, atk: 13, def: 7, spd: 18 }, gr: { hp: 0.86, atk: 1.10, def: 0.66, spd: 1.52 },
      skill: { name: '서리물기', mp: 10, kind: 'damage', power: 1.70, el: 'water', aoe: false, critBonus: 0.25, desc: '차가운 이빨로 적 1명의 급소를 물어 물 피해를 입힌다.' },
      drops: ['aqua', 'gale'], exp: 32, stones: 13,
      zone: { map: 'cave1', x: 8, y: 8, name: '속삭임 소동굴 1층 · 북서쪽 서리굴', lv: 28 }
    },
    fang_flame: {
      name: '불꽃여우', img: 'assets/pet_fire.png', tint: 'hue-rotate(22deg) saturate(1.45) brightness(1.08)', el: 'fire', attr: [0, 0, 10, 0],
      role: '불꽃굴 여우', roleTag: '순발', family: 'canine', rare: false, tier: 2, ride: false,
      desc: '꼬리 끝에 작은 불씨를 띄우고 다니는 여우. 불꽃굴 깊은 곳을 나는 듯 달린다.',
      base: { hp: 37, atk: 14, def: 7, spd: 19 }, gr: { hp: 0.84, atk: 1.15, def: 0.64, spd: 1.55 },
      skill: { name: '불꽃꼬리', mp: 10, kind: 'damage', power: 1.78, el: 'fire', aoe: false, critBonus: 0.25, desc: '불꽃 꼬리를 휘둘러 적 1명에게 강렬한 불 피해를 입힌다.' },
      drops: ['flame', 'gale'], exp: 36, stones: 15,
      zone: { map: 'cave2', x: 8, y: 22, name: '속삭임 소동굴 2층 · 서쪽 불꽃굴', lv: 42 }
    },
    fang_storm: {
      name: '폭풍늑대', img: 'assets/pet_wind.png', tint: 'hue-rotate(190deg) saturate(1.4) brightness(.95)', el: 'wind', attr: [0, 0, 0, 10],
      role: '폭풍협곡 늑대', roleTag: '순발', family: 'canine', rare: false, tier: 2, ride: true,
      desc: '폭풍협곡 바람을 등에 지고 달리는 늑대. 사나운 기세로 연달아 물어뜯는다.',
      base: { hp: 40, atk: 15, def: 7, spd: 21 }, gr: { hp: 0.88, atk: 1.20, def: 0.66, spd: 1.68 },
      skill: { name: '폭풍연물기', mp: 11, kind: 'multi', power: 0.60, hits: 3, el: 'wind', aoe: false, desc: '폭풍 같은 속도로 적 1명을 3연타해 바람 피해를 입힌다.' },
      drops: ['gale', 'hide'], exp: 44, stones: 20,
      zone: { map: 'crystal', x: 40, y: 38, name: '깊은 수정 산호 던전 · 남동쪽 폭풍협곡', lv: 58 }
    },
    fang_gold: {
      name: '황금여우', img: 'assets/pet_fire.png', tint: 'hue-rotate(42deg) saturate(1.6) brightness(1.16) contrast(1.05)', el: 'fire', attr: [0, 0, 5, 5],
      role: '황금제단 여우', roleTag: '순발', family: 'canine', rare: true, tier: 3, ride: true,
      desc: '황금제단 위를 지키는 빛나는 여우. 한 번의 도약으로 적의 급소를 단번에 꿰뚫는다.',
      base: { hp: 42, atk: 16, def: 8, spd: 23 }, gr: { hp: 0.86, atk: 1.28, def: 0.70, spd: 1.86 },
      skill: { name: '황금일섬', mp: 13, kind: 'damage', power: 2.05, el: 'fire', aoe: false, critBonus: 0.35, desc: '황금빛 섬광처럼 파고들어 적 1명의 급소에 치명적인 불 피해를 입힌다.' },
      drops: ['flame', 'gale', 'pearl'], exp: 100, stones: 50,
      zone: { map: 'raid', x: 40, y: 24, name: '고대 용암·기계 제단 · 동쪽 황금제단', lv: 95 }
    },

    /* ============ 🦕 장경룡류 — 장경룡·원시 거룡 계열 (광역 브레스·고급 탑승) ============ */
    long_mist: {
      name: '안개장경룡', img: 'assets/pet_brachio.png', tint: 'hue-rotate(-12deg) saturate(.85) brightness(1.08)', el: 'water', attr: [0, 10, 0, 0],
      role: '지하호수 장경룡', roleTag: '탱커', family: 'longneck', rare: false, tier: 2, ride: true,
      desc: '지하호수 수면에 안개를 내리는 장경룡. 긴 목으로 호수 전체를 굽어본다.',
      base: { hp: 62, atk: 11, def: 11, spd: 7 }, gr: { hp: 1.48, atk: 0.90, def: 1.08, spd: 0.56 },
      skill: { name: '안개숨결', mp: 11, kind: 'damage', power: 1.15, el: 'water', aoe: true, desc: '차가운 안개 숨결을 뿜어 모든 적에게 물 피해를 입힌다.' },
      drops: ['aqua', 'hide'], exp: 32, stones: 13,
      zone: { map: 'cave2', x: 44, y: 30, name: '속삭임 소동굴 2층 · 남동쪽 지하호수', lv: 30 }
    },
    long_terra: {
      name: '대지장경룡', img: 'assets/pet_brachio.png', tint: 'hue-rotate(55deg) saturate(1.05) brightness(.94)', el: 'earth', attr: [10, 0, 0, 0],
      role: '대지동굴 장경룡', roleTag: '탱커', family: 'longneck', rare: false, tier: 2, ride: true,
      desc: '대지동굴의 흙먼지를 뒤집으며 걷는 장경룡. 무거운 발소리에 돌가루가 흩날린다.',
      base: { hp: 68, atk: 11, def: 12, spd: 6 }, gr: { hp: 1.55, atk: 0.90, def: 1.18, spd: 0.52 },
      skill: { name: '대지숨결', mp: 11, kind: 'damage', power: 1.16, el: 'earth', aoe: true, desc: '흙먼지 숨결을 뿜어 모든 적에게 대지 피해를 입힌다.' },
      drops: ['stone', 'hide'], exp: 38, stones: 16,
      zone: { map: 'cave2', x: 24, y: 32, name: '속삭임 소동굴 2층 · 남쪽 대지동굴', lv: 44 }
    },
    long_flame: {
      name: '불꽃장경룡', img: 'assets/pet_brachio.png', tint: 'hue-rotate(-70deg) saturate(1.45) brightness(1.02)', el: 'fire', attr: [0, 0, 10, 0],
      role: '화염수정 장경룡', roleTag: '딜러', family: 'longneck', rare: false, tier: 2, ride: true,
      desc: '화염수정 곁에서 몸을 데우는 장경룡. 입에서 뿜는 숨결이 수정을 녹인다.',
      base: { hp: 64, atk: 14, def: 10, spd: 8 }, gr: { hp: 1.50, atk: 1.10, def: 1.04, spd: 0.66 },
      skill: { name: '화염브레스', mp: 12, kind: 'damage', power: 1.20, el: 'fire', aoe: true, desc: '타오르는 숨결을 뿜어 모든 적에게 불 피해를 입힌다.' },
      drops: ['flame', 'aqua'], exp: 44, stones: 20,
      zone: { map: 'crystal', x: 46, y: 16, name: '깊은 수정 산호 던전 · 동북쪽 화염수정', lv: 66 }
    },
    long_storm: {
      name: '폭풍장경룡', img: 'assets/pet_brachio.png', tint: 'hue-rotate(135deg) saturate(1.2) brightness(1.06)', el: 'wind', attr: [0, 0, 0, 10],
      role: '폭풍산호 장경룡', roleTag: '딜러', family: 'longneck', rare: false, tier: 2, ride: true,
      desc: '폭풍산호 사이 구름을 헤치고 내려오는 장경룡. 긴 목을 휘둘러 돌풍을 만든다.',
      base: { hp: 62, atk: 13, def: 10, spd: 11 }, gr: { hp: 1.44, atk: 1.06, def: 0.98, spd: 0.86 },
      skill: { name: '폭풍숨결', mp: 12, kind: 'damage', power: 1.18, el: 'wind', aoe: true, desc: '거센 돌풍 숨결을 뿜어 모든 적에게 바람 피해를 입힌다.' },
      drops: ['gale', 'aqua'], exp: 46, stones: 22,
      zone: { map: 'crystal', x: 8, y: 8, name: '깊은 수정 산호 던전 · 북서쪽 폭풍산호', lv: 74 }
    },
    long_ancient: {
      name: '태고거룡', img: 'assets/pet_brachio.png', tint: 'hue-rotate(-8deg) saturate(.7) brightness(.86) contrast(1.1)', el: 'earth', attr: [6, 4, 0, 0],
      role: '태고제단 거룡', roleTag: '탱커', family: 'longneck', rare: true, tier: 3, ride: true,
      desc: '태고제단에 몸을 둔 원시 거룡. 한 번의 포효로 제단 전체가 진동한다.',
      base: { hp: 86, atk: 15, def: 15, spd: 8 }, gr: { hp: 1.68, atk: 1.02, def: 1.32, spd: 0.58 },
      skill: { name: '태고의 포효', mp: 14, kind: 'damage', power: 1.32, el: 'earth', aoe: true, desc: '태고의 포효로 모든 적에게 큰 대지 피해를 입힌다.' },
      drops: ['pearl', 'steel', 'stone'], exp: 150, stones: 110,
      zone: { map: 'raid', x: 8, y: 16, name: '고대 용암·기계 제단 · 서북쪽 태고제단', lv: 110 }
    },

    /* ============ 🐉 사방신수 — 고대 수호 희귀 계열 (레이드/환생/도감 달성 보상 + 최심부 출현) ============ */
    sab_azure: {
      name: '청룡신수', img: 'assets/pet_brachio.png', tint: 'hue-rotate(-22deg) saturate(1.35) brightness(1.06) contrast(1.05)', el: 'water', attr: [0, 10, 0, 0],
      role: '사방신수 · 동방', roleTag: '딜러', family: 'sabang', rare: true, tier: 3, ride: true,
      desc: '동방 청룡제단에 깃든 사방신수. 푸른 해일을 불러 모든 적을 쓸어버린다.',
      base: { hp: 80, atk: 15, def: 14, spd: 10 }, gr: { hp: 1.60, atk: 1.06, def: 1.28, spd: 0.78 },
      skill: { name: '청룡의 해일', mp: 14, kind: 'damage', power: 1.30, el: 'water', aoe: true, desc: '푸른 해일을 일으켜 모든 적에게 큰 물 피해를 입힌다.' },
      drops: ['aqua', 'pearl', 'steel'], exp: 160, stones: 120,
      zone: { map: 'raid', x: 24, y: 12, name: '고대 용암·기계 제단 · 중앙 청룡제단', lv: 120 }
    },
    sab_vermilion: {
      name: '주작신수', img: 'assets/pet_wind.png', tint: 'hue-rotate(-50deg) saturate(1.6) brightness(1.05) contrast(1.05)', el: 'fire', attr: [0, 0, 10, 0],
      role: '사방신수 · 남방', roleTag: '딜러', family: 'sabang', rare: true, tier: 3, ride: true,
      desc: '남방 주작제단을 불꽃으로 밝히는 사방신수. 날갯짓 한 번에 화염폭풍이 휘몰아친다.',
      base: { hp: 70, atk: 19, def: 11, spd: 13 }, gr: { hp: 1.42, atk: 1.40, def: 1.02, spd: 0.92 },
      skill: { name: '주작의 화염폭풍', mp: 14, kind: 'damage', power: 1.32, el: 'fire', aoe: true, desc: '불꽃 폭풍을 일으켜 모든 적에게 큰 불 피해를 입힌다.' },
      drops: ['flame', 'pearl', 'steel'], exp: 170, stones: 125,
      zone: { map: 'raid', x: 24, y: 32, name: '고대 용암·기계 제단 · 남쪽 주작제단', lv: 125 }
    },
    sab_white: {
      name: '백호신수', img: 'assets/pet_rex.png', tint: 'hue-rotate(180deg) saturate(.2) brightness(1.32) contrast(.92)', el: 'wind', attr: [0, 0, 0, 10],
      role: '사방신수 · 서방', roleTag: '순발', family: 'sabang', rare: true, tier: 3, ride: true,
      desc: '서방 백호제단의 바람을 다스리는 사방신수. 폭풍보다 먼저 적진에 닿는다.',
      base: { hp: 68, atk: 18, def: 11, spd: 17 }, gr: { hp: 1.36, atk: 1.34, def: 1.00, spd: 1.10 },
      skill: { name: '백호의 폭풍', mp: 14, kind: 'damage', power: 1.28, el: 'wind', aoe: true, desc: '하얀 폭풍을 불러 모든 적에게 큰 바람 피해를 입힌다.' },
      drops: ['gale', 'pearl', 'steel'], exp: 170, stones: 130,
      zone: { map: 'raid', x: 8, y: 8, name: '고대 용암·기계 제단 · 북서쪽 백호제단', lv: 130 }
    },
    sab_black: {
      name: '현무신수', img: 'assets/pet_brachio.png', tint: 'hue-rotate(150deg) saturate(.35) brightness(.68) contrast(1.15)', el: 'earth', attr: [10, 0, 0, 0],
      role: '사방신수 · 북방', roleTag: '탱커', family: 'sabang', rare: true, tier: 3, ride: true,
      desc: '북방 현무제단의 대지를 떠받치는 사방신수. 등에 진 암반이 그대로 방벽이 된다.',
      base: { hp: 92, atk: 14, def: 17, spd: 7 }, gr: { hp: 1.75, atk: 1.00, def: 1.45, spd: 0.58 },
      skill: { name: '현무의 대지진', mp: 14, kind: 'damage', power: 1.28, el: 'earth', aoe: true, desc: '대지를 뒤흔들어 모든 적에게 큰 대지 피해를 입힌다.' },
      drops: ['stone', 'pearl', 'steel'], exp: 180, stones: 140,
      zone: { map: 'raid', x: 48, y: 36, name: '고대 용암·기계 제단 · 남동쪽 현무제단', lv: 135 }
    },

    /* ============ 🦖 오형제 진화형 5종 — S+ 총성장 5.42~5.46 (진화 전용 · 야생 미출현) ============ */
    oh_earth_evo: {
      name: '대지황제 오형', img: 'assets/pet_earth.png', tint: 'hue-rotate(-34deg) saturate(1.45) brightness(1.06) contrast(1.05)', el: 'earth', attr: [10, 0, 0, 0],
      role: '진화 전사공룡', roleTag: '탱커', family: 'ohyeongje', rare: true, tier: 3, ride: true, evoFrom: 'oh_earth',
      acquire: '오형제 진화 — 바위오형 고대종(Lv.60) 진화',
      desc: '바위오형이 진화한 최종 형태. 대지를 나눠 진 군주처럼 묵직한 주먹을 휘두른다.',
      base: { hp: 74, atk: 14, def: 16, spd: 9 }, gr: { hp: 1.58, atk: 1.00, def: 1.48, spd: 0.54 },
      skill: { name: '대지황제의 주먹', mp: 12, kind: 'damage', power: 2.05, el: 'earth', aoe: false, desc: '대지황제의 주먹을 내질러 적 1명에게 치명적인 대지 피해를 입힌다.' },
      drops: ['stone', 'pearl'], exp: 100, stones: 60
    },
    oh_fire_evo: {
      name: '화염제왕 오형', img: 'assets/pet_fire.png', tint: 'hue-rotate(-20deg) saturate(1.55) brightness(1.05) contrast(1.05)', el: 'fire', attr: [0, 0, 10, 0],
      role: '진화 전사공룡', roleTag: '딜러', family: 'ohyeongje', rare: true, tier: 3, ride: true, evoFrom: 'oh_fire',
      acquire: '오형제 진화 — 화염오형 고대종(Lv.60) 진화',
      desc: '화염오형이 진화한 최종 형태. 불꽃 발톱이 타는 듯한 궤적을 그리며 적을 갈라 버린다.',
      base: { hp: 64, atk: 19, def: 11, spd: 12 }, gr: { hp: 1.30, atk: 1.54, def: 1.02, spd: 0.74 },
      skill: { name: '화염제왕의 발톱', mp: 12, kind: 'damage', power: 2.06, el: 'fire', aoe: false, desc: '불꽃이 서린 발톱으로 적 1명에게 치명적인 불 피해를 입힌다.' },
      drops: ['flame', 'pearl'], exp: 100, stones: 60
    },
    oh_steam_evo: {
      name: '증기현왕 오형', img: 'assets/pet_water.png', tint: 'hue-rotate(-40deg) saturate(1.45) brightness(1.06) contrast(1.05)', el: 'water', attr: [0, 3, 7, 0],
      role: '진화 전사공룡', roleTag: '딜러', family: 'ohyeongje', rare: true, tier: 3, ride: true, evoFrom: 'oh_water3fire7',
      acquire: '오형제 진화 — 물불오형 고대종(Lv.60) 진화',
      desc: '물불오형이 진화한 최종 형태. 끓어오른 증기를 폭발시켜 전장을 뿌옇게 뒤덮는다.',
      base: { hp: 66, atk: 17, def: 12, spd: 11 }, gr: { hp: 1.36, atk: 1.40, def: 1.12, spd: 0.72 },
      skill: { name: '증기현왕의 폭발', mp: 12, kind: 'damage', power: 1.98, el: 'water', aoe: false, desc: '끓어오른 증기를 터뜨려 적 1명에게 치명적인 물 피해를 입힌다.' },
      drops: ['aqua', 'pearl'], exp: 100, stones: 60
    },
    oh_cyclone_evo: {
      name: '회오리패왕 오형', img: 'assets/pet_fire.png', tint: 'hue-rotate(90deg) saturate(1.3) brightness(1.06) contrast(1.05)', el: 'wind', attr: [0, 0, 5, 5],
      role: '진화 전사공룡', roleTag: '딜러', family: 'ohyeongje', rare: true, tier: 3, ride: true, evoFrom: 'oh_fire5wind5',
      acquire: '오형제 진화 — 불바람오형 고대종(Lv.60) 진화',
      desc: '불바람오형이 진화한 최종 형태. 불꽃과 바람을 섞어 거대한 회오리를 몰고 다닌다.',
      base: { hp: 60, atk: 17, def: 10, spd: 15 }, gr: { hp: 1.22, atk: 1.40, def: 0.94, spd: 1.04 },
      skill: { name: '회오리패왕의 돌격', mp: 12, kind: 'damage', power: 1.94, el: 'wind', aoe: false, desc: '불꽃 회오리를 두르고 돌격해 적 1명에게 큰 바람 피해를 입힌다.' },
      drops: ['gale', 'pearl'], exp: 100, stones: 60
    },
    oh_storm_evo: {
      name: '돌풍천왕 오형', img: 'assets/pet_wind.png', tint: 'hue-rotate(-35deg) saturate(1.35) brightness(1.08) contrast(1.05)', el: 'wind', attr: [0, 0, 2, 8],
      role: '진화 전사공룡', roleTag: '순발', family: 'ohyeongje', rare: true, tier: 3, ride: true, evoFrom: 'oh_fire2wind8',
      acquire: '오형제 진화 — 돌풍오형 고대종(Lv.60) 진화',
      desc: '돌풍오형이 진화한 최종 형태. 오형제 중 가장 빨라 적이 눈치채기 전에 폭풍이 몰아친다.',
      base: { hp: 56, atk: 16, def: 10, spd: 18 }, gr: { hp: 1.12, atk: 1.32, def: 0.90, spd: 1.26 },
      skill: { name: '돌풍천왕의 폭풍', mp: 12, kind: 'damage', power: 1.90, el: 'wind', aoe: false, desc: '돌풍을 가르는 돌격으로 적 1명에게 큰 바람 피해를 입힌다.' },
      drops: ['gale', 'pearl'], exp: 100, stones: 60
    },

    /* ============ 🦖 오형제 합성 1·2·3단계 — S+ 총성장 5.40 → 5.64 → 5.90 (합성 전용 · 야생 미출현) ============ */
    oh_synth1: {
      name: '오형 합성체', img: 'assets/pet_earth.png', tint: 'hue-rotate(-48deg) saturate(1.3) brightness(.98) contrast(1.12)', el: 'earth', attr: [6, 0, 0, 4],
      role: '합성 1단계 · 전사공룡', roleTag: '딜러', family: 'ohyeongje', rare: true, tier: 3, ride: true, synthStage: 1,
      acquire: '오형제 합성 1단계 — 진화형 오형제 2마리 합성',
      desc: '두 오형제의 힘을 하나로 합친 합성체. 오형제의 기술을 이어받아 전장을 가른다.',
      base: { hp: 80, atk: 16, def: 14, spd: 10 }, gr: { hp: 1.56, atk: 1.08, def: 1.36, spd: 0.58 },
      skill: { name: '오형 연계참', mp: 12, kind: 'damage', power: 1.46, el: 'earth', aoe: true, desc: '오형제의 연계 기술로 모든 적에게 큰 대지 피해를 입힌다.' },
      drops: ['steel', 'pearl'], exp: 140, stones: 80
    },
    oh_synth2: {
      name: '오형 합성신수', img: 'assets/pet_rex.png', tint: 'hue-rotate(140deg) saturate(1.25) brightness(1.04) contrast(1.1)', el: 'wind', attr: [0, 0, 4, 6],
      role: '합성 2단계 · 전사공룡', roleTag: '딜러', family: 'ohyeongje', rare: true, tier: 3, ride: true, synthStage: 2,
      acquire: '오형제 합성 2단계 — 오형 합성체 2마리 합성',
      desc: '합성체들이 다시 힘을 합쳐 태어난 신수. 폭풍 같은 연계 공격으로 적진을 쓸어버린다.',
      base: { hp: 88, atk: 19, def: 16, spd: 12 }, gr: { hp: 1.62, atk: 1.20, def: 1.40, spd: 0.56 },
      skill: { name: '오형 합성포', mp: 13, kind: 'damage', power: 1.60, el: 'wind', aoe: true, desc: '합성된 힘을 폭발시켜 모든 적에게 큰 바람 피해를 입힌다.' },
      drops: ['steel', 'pearl'], exp: 160, stones: 100
    },
    oh_synth3: {
      name: '태초 전사신', img: 'assets/pet_rex.png', tint: 'hue-rotate(-15deg) saturate(1.5) brightness(1.1) contrast(1.08) drop-shadow(0 0 6px #ffd27a)', el: 'earth', attr: [10, 0, 0, 0],
      role: '합성 3단계 · 최종 전사공룡', roleTag: '딜러', family: 'ohyeongje', rare: true, tier: 3, ride: true, synthStage: 3,
      acquire: '오형제 합성 3단계 — 오형 합성신수 2마리 합성 · 최종 전사공룡',
      desc: '오형제 진화·합성 트리의 끝. 태초의 전사신이라 불리며 한 번의 일격으로 대지를 가른다.',
      base: { hp: 98, atk: 23, def: 18, spd: 14 }, gr: { hp: 1.70, atk: 1.32, def: 1.46, spd: 0.52 },
      skill: { name: '태초전사신의 일격', mp: 15, kind: 'damage', power: 1.62, el: 'earth', aoe: true, desc: '태초의 힘을 담아 내리쳐 모든 적에게 치명적인 대지 피해를 입힌다.' },
      drops: ['steel', 'pearl'], exp: 200, stones: 150
    }
  };
  Object.keys(SPECIES_V42).forEach(id => { SPECIES_V42[id].id = id; SPECIES[id] = SPECIES_V42[id]; });

  /* =====================================================================
     v4.3 — 전 계열 귀여운 오리지널 페트 일러스트 (assets/pets/*.png · 17종) + 종별 차별화 tint
     · 기존 36종 ID·이름·스탯·스킬·성장률·출현 100% 보존, img·tint만 계열 전용 아트로 교체.
     · 계열마다 완전히 다른 실루엣: 만모(맘모스)·맹수(호랑이)·양서(개구리)·거신(바위골렘)·
       갑충(딱정벌레)·사족(늑대/여우)·장경룡(플레시오)·사방신수(청룡·백호·주작·현무)·
       갑각(안킬로)·익룡(프테라)·수룡·랩터·오형제 전용 일러스트.
     ===================================================================== */
  const PET_ART = {
    fam_mammoth: 'assets/pets/fam_mammoth.png', fam_tiger: 'assets/pets/fam_tiger.png', fam_frog: 'assets/pets/fam_frog.png',
    fam_golem: 'assets/pets/fam_golem.png', fam_beetle: 'assets/pets/fam_beetle.png', fam_wolf: 'assets/pets/fam_wolf.png', fam_fox: 'assets/pets/fam_fox.png',
    fam_plesio: 'assets/pets/fam_plesio.png', fam_azure_dragon: 'assets/pets/fam_azure_dragon.png', fam_white_tiger: 'assets/pets/fam_white_tiger.png',
    fam_vermilion_bird: 'assets/pets/fam_vermilion_bird.png', fam_black_tortoise: 'assets/pets/fam_black_tortoise.png', fam_ankylo: 'assets/pets/fam_ankylo.png',
    fam_ptero: 'assets/pets/fam_ptero.png', fam_serpent: 'assets/pets/fam_serpent.png', fam_raptor: 'assets/pets/fam_raptor.png', fam_oh_earth: 'assets/pets/fam_oh_earth.png'
  };
  /* [아트키, tint] — tint는 기존 CSS filter:var(--tint) / 캔버스 ctx.filter 공용 */
  const V43_ART = {
    /* ---- 오형제류 (13) — 아기 바위 전사 공통 아트 + 속성·진화·합성별 색감 ---- */
    oh_earth: ['fam_oh_earth', null],
    oh_fire: ['fam_oh_earth', 'hue-rotate(-18deg) saturate(1.55) brightness(1.02)'],
    oh_water3fire7: ['fam_oh_earth', 'hue-rotate(150deg) saturate(.95) brightness(1.06)'],
    oh_fire5wind5: ['fam_oh_earth', 'hue-rotate(35deg) saturate(1.4) brightness(1.06)'],
    oh_fire2wind8: ['fam_oh_earth', 'hue-rotate(80deg) saturate(1.25) brightness(1.03)'],
    oh_earth_evo: ['fam_oh_earth', 'saturate(1.25) brightness(.94) contrast(1.1) drop-shadow(0 0 4px rgba(255,205,120,.6))'],
    oh_fire_evo: ['fam_oh_earth', 'hue-rotate(-18deg) saturate(1.7) brightness(.98) contrast(1.06) drop-shadow(0 0 5px rgba(255,130,60,.7))'],
    oh_steam_evo: ['fam_oh_earth', 'hue-rotate(155deg) saturate(.95) brightness(1.1) drop-shadow(0 0 5px rgba(190,235,255,.7))'],
    oh_cyclone_evo: ['fam_oh_earth', 'hue-rotate(30deg) saturate(1.45) brightness(1.04) drop-shadow(0 0 5px rgba(255,225,130,.65))'],
    oh_storm_evo: ['fam_oh_earth', 'hue-rotate(90deg) saturate(1.3) brightness(1.03) drop-shadow(0 0 5px rgba(150,235,200,.65))'],
    oh_synth1: ['fam_oh_earth', 'hue-rotate(-10deg) saturate(.85) brightness(1.14) contrast(1.06) drop-shadow(0 0 5px rgba(255,215,140,.7))'],
    oh_synth2: ['fam_oh_earth', 'hue-rotate(-20deg) saturate(1.2) brightness(1.12) contrast(1.08) drop-shadow(0 0 6px rgba(255,190,90,.8))'],
    oh_synth3: ['fam_oh_earth', 'saturate(.55) brightness(1.3) contrast(1.04) drop-shadow(0 0 8px rgba(255,230,160,.95))'],

    /* ---- 갑각류 (2) — 귀여운 안킬로사우루스 ---- */
    crab_rock: ['fam_ankylo', null],
    crab_lava: ['fam_ankylo', 'hue-rotate(-30deg) saturate(1.55) brightness(.95)'],

    /* ---- 랩터류 (2) — 귀여운 깃털 랩터 ---- */
    raptor_gale: ['fam_raptor', 'hue-rotate(95deg) saturate(1.05) brightness(1.03)'],
    raptor_ember: ['fam_raptor', null],

    /* ---- 익룡류 (2) — 아기 프테라노돈 ---- */
    ptero_storm: ['fam_ptero', null],
    ptero_night: ['fam_ptero', 'hue-rotate(75deg) saturate(.85) brightness(.62) contrast(1.12)'],

    /* ---- 수룡류 (2) — 아기 물수룡 ---- */
    serp_tide: ['fam_serpent', null],
    serp_frost: ['fam_serpent', 'hue-rotate(35deg) saturate(.5) brightness(1.18)'],

    /* ---- 호랑이류 (2) — 불호랑·황혼호랑 ---- */
    tiger_flame: ['fam_tiger', 'hue-rotate(-22deg) saturate(1.4) brightness(.98)'],
    tiger_dusk: ['fam_tiger', 'hue-rotate(245deg) saturate(.55) brightness(.78) contrast(1.08)'],

    /* ---- 4대 수호짐승 (4) — 청룡·백호·주작·현무 ---- */
    guard_azure: ['fam_azure_dragon', null],
    guard_white: ['fam_white_tiger', null],
    guard_red: ['fam_vermilion_bird', null],
    guard_black: ['fam_black_tortoise', null],

    /* ---- 6환생 수호공룡 (4) — 하늘의 창룡 아트 + 속성별 색감 ---- */
    aegis_terra: ['fam_azure_dragon', 'hue-rotate(-145deg) saturate(.95) brightness(1.06)'],
    aegis_pyro: ['fam_azure_dragon', 'hue-rotate(170deg) saturate(1.75) brightness(.98) contrast(1.04) drop-shadow(0 0 5px rgba(255,120,60,.65))'],
    aegis_tide: ['fam_azure_dragon', 'saturate(1.1) brightness(1.05)'],
    aegis_gale: ['fam_azure_dragon', 'hue-rotate(-55deg) saturate(1.05) brightness(1.06)'],

    /* ---- 만모류 (5) — 승인 시안 맘모스 ---- */
    mam_grass: ['fam_mammoth', null],
    mam_tide: ['fam_mammoth', 'hue-rotate(140deg) saturate(1.05) brightness(1.04)'],
    mam_ember: ['fam_mammoth', 'hue-rotate(-40deg) saturate(1.45) brightness(1.0)'],
    mam_gale: ['fam_mammoth', 'hue-rotate(80deg) saturate(1.1) brightness(1.04)'],
    mam_prime: ['fam_mammoth', 'saturate(.6) brightness(.84) contrast(1.12)'],

    /* ---- 거신류 (4) — 귀여운 바위·이끼 골렘 ---- */
    gor_brass: ['fam_golem', 'sepia(.35) saturate(.9) brightness(1.02)'],
    gor_lava: ['fam_golem', 'hue-rotate(-30deg) saturate(1.7) brightness(.92) contrast(1.05)'],
    gor_steel: ['fam_golem', 'saturate(.35) brightness(1.06) contrast(1.12)'],
    gor_abyss: ['fam_golem', 'hue-rotate(185deg) saturate(.85) brightness(.95)'],

    /* ---- 맹수류 (6) — 승인 시안 아기 호랑이 ---- */
    saber_grass: ['fam_tiger', 'hue-rotate(65deg) saturate(1.05) brightness(.98)'],
    saber_tide: ['fam_tiger', 'hue-rotate(170deg) saturate(.95) brightness(1.02)'],
    saber_flame: ['fam_tiger', 'hue-rotate(-25deg) saturate(1.35) brightness(1.02)'],
    saber_gale: ['fam_tiger', 'hue-rotate(130deg) saturate(.95) brightness(1.04)'],
    saber_black: ['fam_tiger', 'hue-rotate(200deg) saturate(.5) brightness(.6) contrast(1.18)'],
    saber_white: ['fam_white_tiger', 'brightness(1.03) saturate(.95)'],

    /* ---- 양서류 (5) — 승인 시안 아기 개구리 ---- */
    fang_pond: ['fam_frog', null],
    fang_mist: ['fam_frog', 'hue-rotate(85deg) saturate(.9) brightness(.94)'],
    fang_heal: ['fam_frog', 'saturate(.7) brightness(1.16)'],
    fang_crystal: ['fam_frog', 'hue-rotate(45deg) saturate(1.15) brightness(1.1)'],
    fang_thunder: ['fam_frog', 'hue-rotate(30deg) saturate(1.5) brightness(1.08) drop-shadow(0 0 5px rgba(255,230,120,.8))'],

    /* ---- 갑충류 (5) — 반짝이는 귀여운 뿔장수풍뎅이 ---- */
    bug_scarab: ['fam_beetle', null],
    bug_stag: ['fam_beetle', 'sepia(.6) hue-rotate(-30deg) saturate(2.2) brightness(.98)'],
    bug_venom: ['fam_beetle', 'hue-rotate(20deg) saturate(1.3) brightness(.95)'],
    bug_longhorn: ['fam_beetle', 'hue-rotate(-25deg) saturate(1.1) brightness(1.12)'],
    bug_cicada: ['fam_beetle', 'hue-rotate(110deg) saturate(1.3) brightness(1.08) drop-shadow(0 0 5px rgba(200,170,255,.75))'],

    /* ---- 사족류 (5) — 늑대(fam_wolf) · 여우(fam_fox) ---- */
    fang_dawn: ['fam_wolf', null],
    fang_frost: ['fam_fox', 'hue-rotate(170deg) saturate(.5) brightness(1.2)'],
    fang_flame: ['fam_fox', null],
    fang_storm: ['fam_wolf', 'hue-rotate(-35deg) saturate(1.25) brightness(.88)'],
    fang_gold: ['fam_fox', 'hue-rotate(15deg) saturate(1.25) brightness(1.1) drop-shadow(0 0 5px rgba(255,210,90,.75))'],

    /* ---- 장경룡류 (5) — 둥근 지느러미 아기 플레시오사우루스 ---- */
    long_mist: ['fam_plesio', null],
    long_terra: ['fam_plesio', 'sepia(.6) saturate(1.2) brightness(.9)'],
    long_flame: ['fam_plesio', 'sepia(.7) hue-rotate(-20deg) saturate(2.2) brightness(1.0)'],
    long_storm: ['fam_plesio', 'hue-rotate(-60deg) saturate(1.1) brightness(1.04)'],
    long_ancient: ['fam_plesio', 'saturate(.55) brightness(.78) contrast(1.12)'],

    /* ---- 사방신수 (4) — 청룡·주작·백호·현무 각각 전용 ---- */
    sab_azure: ['fam_azure_dragon', 'saturate(1.18) brightness(1.05) drop-shadow(0 0 6px rgba(130,220,255,.8))'],
    sab_vermilion: ['fam_vermilion_bird', 'saturate(1.2) brightness(1.04) drop-shadow(0 0 6px rgba(255,150,80,.85))'],
    sab_white: ['fam_white_tiger', 'brightness(1.04) drop-shadow(0 0 6px rgba(170,225,255,.85))'],
    sab_black: ['fam_black_tortoise', 'brightness(1.05) drop-shadow(0 0 6px rgba(140,170,255,.75))']
  };
  Object.keys(V43_ART).forEach(id => {
    const sp = SPECIES[id], a = V43_ART[id]; if (!sp || !a) return;
    sp.img = PET_ART[a[0]] || sp.img; sp.tint = a[1] || null; sp.artKey = a[0];
  });

  /* =====================================================================
     v4.3 탑승(라이딩) 자세 — 계열 체형별 탈것 크기·좌석 위치·바운스/기울기/먼지
     · mh: 탈것 표시 높이(px, 기본 64px 주인공보다 크게) · rh: 주인공 기준 높이(px)
     · sx/sy: 탈것 그림 안 등(안장) 좌석 지점 (가로/세로 비율 0~1, 좌향 3/4 일러스트 기준)
     · sink: 주인공 다리 끝이 등 라인 안쪽으로 묻히는 비율
     · bounce: 이동 바운스(px) · lean: 이동 기울기(rad) · dust: 발밑 먼지 세기
     ===================================================================== */
  const RIDE_ART = {
    fam_mammoth: { mh: 88, rh: 46, sx: .62, sy: .33, sink: .26, bounce: 3.8, lean: .028, dust: 1.0 },
    fam_tiger: { mh: 80, rh: 44, sx: .60, sy: .35, sink: .26, bounce: 4.2, lean: .034, dust: .7 },
    fam_frog: { mh: 64, rh: 38, sx: .55, sy: .34, sink: .26, bounce: 3.6, lean: .030, dust: .4 },
    fam_golem: { mh: 92, rh: 46, sx: .62, sy: .28, sink: .26, bounce: 2.6, lean: .018, dust: 1.3 },
    fam_beetle: { mh: 70, rh: 40, sx: .55, sy: .34, sink: .26, bounce: 4.0, lean: .030, dust: .6 },
    fam_wolf: { mh: 76, rh: 42, sx: .60, sy: .36, sink: .26, bounce: 4.4, lean: .036, dust: .7 },
    fam_fox: { mh: 74, rh: 42, sx: .60, sy: .36, sink: .26, bounce: 4.4, lean: .036, dust: .6 },
    fam_plesio: { mh: 90, rh: 44, sx: .65, sy: .42, sink: .26, bounce: 3.0, lean: .022, dust: .9 },
    fam_azure_dragon: { mh: 90, rh: 44, sx: .58, sy: .34, sink: .26, bounce: 3.4, lean: .026, dust: .8 },
    fam_white_tiger: { mh: 78, rh: 42, sx: .60, sy: .36, sink: .26, bounce: 4.2, lean: .034, dust: .7 },
    fam_vermilion_bird: { mh: 82, rh: 42, sx: .52, sy: .42, sink: .26, bounce: 3.6, lean: .024, dust: .5 },
    fam_black_tortoise: { mh: 84, rh: 44, sx: .56, sy: .32, sink: .26, bounce: 2.8, lean: .020, dust: 1.1 },
    fam_ankylo: { mh: 84, rh: 44, sx: .58, sy: .30, sink: .26, bounce: 3.0, lean: .022, dust: 1.0 },
    fam_ptero: { mh: 74, rh: 40, sx: .47, sy: .34, sink: .26, bounce: 3.8, lean: .028, dust: .4 },
    fam_serpent: { mh: 84, rh: 44, sx: .58, sy: .42, sink: .26, bounce: 3.4, lean: .028, dust: .7 },
    fam_raptor: { mh: 78, rh: 42, sx: .58, sy: .36, sink: .26, bounce: 4.4, lean: .036, dust: .7 },
    fam_oh_earth: { mh: 82, rh: 44, sx: .60, sy: .31, sink: .26, bounce: 3.6, lean: .030, dust: .9 },
    pet_earth: { mh: 82, rh: 42, sx: .62, sy: .31, sink: .26, bounce: 3.2, lean: .024, dust: 1.0 },
    pet_water: { mh: 76, rh: 42, sx: .60, sy: .40, sink: .26, bounce: 3.2, lean: .026, dust: .8 },
    pet_fire: { mh: 82, rh: 42, sx: .62, sy: .36, sink: .26, bounce: 4.0, lean: .032, dust: .7 },
    pet_wind: { mh: 72, rh: 40, sx: .50, sy: .34, sink: .26, bounce: 3.8, lean: .028, dust: .4 },
    pet_rex: { mh: 86, rh: 44, sx: .62, sy: .36, sink: .26, bounce: 3.8, lean: .032, dust: .9 },
    pet_brachio: { mh: 90, rh: 44, sx: .60, sy: .42, sink: .26, bounce: 2.8, lean: .020, dust: .8 },
    boss_mech_rex: { mh: 92, rh: 46, sx: .60, sy: .30, sink: .26, bounce: 2.6, lean: .018, dust: 1.3 },
    boss_leviathan: { mh: 90, rh: 44, sx: .58, sy: .42, sink: .26, bounce: 3.0, lean: .022, dust: .7 }
  };
  const RIDE_DEFAULT = { mh: 80, rh: 42, sx: .60, sy: .36, sink: .26, bounce: 3.4, lean: .026, dust: .8 };
  function artKeyOf(spOrId) {
    const sp = typeof spOrId === 'string' ? SPECIES[spOrId] : spOrId;
    if (!sp) return '';
    if (sp.artKey) return sp.artKey;
    const m = /assets\/(?:pets\/)?([\w-]+)\.png$/.exec(sp.img || '');
    return m ? m[1] : ('pet_' + sp.el);
  }
  /* =====================================================================
     v4.4 탑승 일체형 스프라이트 — 남/여 3/4 뒷모습 (assets/ride/{계열}_{m|f}.png)
     · 전용 일체형 9계열: 만모·맹수·청룡·백호·장경룡·거신·익룡·주작·현무 (남/여 각 1장)
     · fh: 오픈필드 표시 높이(px) · bh: 전투 표시 높이(px) · bounce/lean/dust: 이동 연출
     · 나머지 탑승 계열은 체형이 가장 가까운 일체형 스프라이트로 안전 폴백(+ 약한 tint)
     ===================================================================== */
  const RIDE_SPR = {
    fam_mammoth: { fh: 104, bh: 172, bounce: 3.8, lean: .028, dust: 1.0 },
    fam_tiger: { fh: 96, bh: 158, bounce: 4.2, lean: .034, dust: .7 },
    fam_azure_dragon: { fh: 104, bh: 168, bounce: 3.4, lean: .026, dust: .8 },
    fam_white_tiger: { fh: 96, bh: 156, bounce: 4.2, lean: .034, dust: .7 },
    fam_plesio: { fh: 104, bh: 166, bounce: 3.0, lean: .022, dust: .9 },
    fam_golem: { fh: 108, bh: 174, bounce: 2.6, lean: .018, dust: 1.3 },
    fam_ptero: { fh: 92, bh: 146, bounce: 3.8, lean: .028, dust: .4 },
    fam_vermilion_bird: { fh: 100, bh: 162, bounce: 3.6, lean: .024, dust: .5 },
    fam_black_tortoise: { fh: 98, bh: 160, bounce: 2.8, lean: .020, dust: 1.1 }
  };
  const RIDE_FALLBACK = {
    fam_wolf: 'fam_white_tiger', fam_fox: 'fam_tiger', fam_ankylo: 'fam_mammoth', fam_oh_earth: 'fam_mammoth',
    fam_serpent: 'fam_plesio', fam_raptor: 'fam_vermilion_bird',
    fam_frog: 'fam_tiger', fam_beetle: 'fam_golem',
    pet_earth: 'fam_mammoth', pet_water: 'fam_plesio', pet_fire: 'fam_vermilion_bird', pet_wind: 'fam_ptero',
    pet_rex: 'fam_tiger', pet_brachio: 'fam_plesio', boss_mech_rex: 'fam_golem', boss_leviathan: 'fam_plesio'
  };
  function rideBase(artKey) { return RIDE_SPR[artKey] ? artKey : (RIDE_FALLBACK[artKey] || 'fam_tiger'); }
  function rideSprite(spOrId, gender) { return 'assets/ride/' + rideBase(artKeyOf(spOrId)) + (gender === 'f' ? '_f' : '_m') + '.png'; }
  /* 일체형 스프라이트용 약한 색조 — 주인공 피부·머리카락 색은 최대한 보존
     · hue-rotate ±22° 이내 · saturate/brightness/contrast 변화의 35~42%만 반영 · drop-shadow 발광은 생략 */
  function softTint(tint) {
    if (!tint) return null;
    const out = [];
    const re = /([a-z-]+)\(([^)]+)\)/g; let m;
    while ((m = re.exec(tint))) {
      const fn = m[1], arg = m[2].trim();
      if (fn === 'hue-rotate') {
        const v = parseFloat(arg); if (!isFinite(v)) continue;
        const a = Math.max(-22, Math.min(22, v * 0.18));
        if (Math.abs(a) >= 1) out.push('hue-rotate(' + a.toFixed(0) + 'deg)');
      } else if (fn === 'saturate' || fn === 'brightness' || fn === 'contrast') {
        const v = parseFloat(arg); if (!isFinite(v)) continue;
        const k = fn === 'saturate' ? 0.35 : 0.42;
        const n = 1 + (v - 1) * k;
        if (Math.abs(n - 1) >= 0.01) out.push(fn + '(' + n.toFixed(2) + ')');
      } else if (fn === 'sepia') {
        const v = parseFloat(arg); if (!isFinite(v)) continue;
        const n = Math.min(0.3, v * 0.3);
        if (n >= 0.03) out.push('sepia(' + n.toFixed(2) + ')');
      }
    }
    return out.length ? out.join(' ') : null;
  }
  function rideArt(spOrId) {
    const ak = artKeyOf(spOrId); const bk = rideBase(ak);
    return Object.assign({}, RIDE_ART[ak] || RIDE_DEFAULT, RIDE_SPR[bk], { base: bk, artKey: ak });
  }


  const SPECIES_LIST = ['earth', 'water', 'fire', 'wind', 'rex', 'brachio', 'steelrex', 'leviathan'].concat(Object.keys(NEW_SPECIES)).concat(Object.keys(SPECIES_V42));
  const STARTERS = ['earth', 'water', 'fire', 'wind'];
  const OHYEONGJE_IDS = ['oh_earth', 'oh_fire', 'oh_water3fire7', 'oh_fire5wind5', 'oh_fire2wind8'];
  const OH_EVO_IDS = ['oh_earth_evo', 'oh_fire_evo', 'oh_steam_evo', 'oh_cyclone_evo', 'oh_storm_evo'];
  const OH_SYNTH_IDS = ['oh_synth1', 'oh_synth2', 'oh_synth3'];
  const AEGIS_IDS = ['aegis_terra', 'aegis_pyro', 'aegis_tide', 'aegis_gale'];
  const V42_FAMILY_IDS = ['mammoth', 'gorgon', 'saber', 'amphibian', 'insect', 'canine', 'longneck', 'sabang'];
  const ROLE_TAGS = ['탱커', '딜러', '순발', '지원'];

  /* 계열별 분류 (기존 8종은 classic/raid) */
  Object.keys(SPECIES).forEach(id => {
    const sp = SPECIES[id];
    if (!sp.family) sp.family = (!NEW_SPECIES[id] && (id === 'steelrex' || id === 'leviathan')) ? 'raid' : 'classic';
    /* v4.2: 탑승 가능 여부 기본값(기존 종은 전부 가능 유지) + 역할 태그 정규화 */
    if (sp.ride == null) sp.ride = true;
    if (!sp.roleTag) {
      if (sp.skill && sp.skill.kind === 'heal') sp.roleTag = '지원';
      else if (sp.base.def >= sp.base.atk && sp.base.def >= sp.base.spd) sp.roleTag = '탱커';
      else if (sp.base.spd >= sp.base.atk + 3) sp.roleTag = '순발';
      else sp.roleTag = '딜러';
    }
  });
  /* v4.2: 야생 출현 구역(zone)이 없는 종의 획득법 안내 (도감 상세 · 획득 경로) */
  const ACQUIRE_NOTES = {
    earth: '스타터 선택 · 앞마당 초원 야생 출현', water: '스타터 선택 · 앞마당 초원 야생 출현',
    fire: '스타터 선택 · 앞마당 초원 야생 출현', wind: '스타터 선택 · 앞마당 초원 야생 출현',
    rex: '속삭임 소동굴 2층 · 깊은 수정 산호 던전 · 고대 제단에서 희귀 출현 · 환생 2·3회 선물',
    brachio: '속삭임 소동굴 1~2층 · 깊은 수정 산호 던전에서 희귀 출현 · 환생 1·4회 선물',
    steelrex: '고대 용암·기계 제단 보스(Lv.100) 격파 · 환생 5회 선물',
    leviathan: '고대 용암·기계 제단 보스(Lv.120) 격파 · 환생 6회 선물 · 전설의 펫 알',
    raid_tyrant: '레이드 허브 — 강철 폭군 도전 (입문)', raid_colossus: '레이드 허브 — 철갑 거신 도전 (강철 폭군 격파 후 발견)',
    raid_seadragon: '레이드 허브 — 강철 해룡 도전 (철갑 거신 격파 후 발견)', raid_firedragon: '레이드 허브 — 화염 강철룡 도전 (강철 해룡 격파 후 발견)',
    raid_stormwing: '레이드 허브 — 폭풍 강철익룡 도전 (화염 강철룡 격파 후 발견)',
    sab_azure: '고대 용암·기계 제단 동방 출현(Lv.120+) · 레이드 상점 수호의 펫 알 · 환생·도감 달성 보상',
    sab_vermilion: '고대 용암·기계 제단 남방 출현(Lv.125+) · 레이드 상점 수호의 펫 알 · 환생·도감 달성 보상',
    sab_white: '고대 용암·기계 제단 서방 출현(Lv.130+) · 레이드 상점 수호의 펫 알 · 환생·도감 달성 보상',
    sab_black: '고대 용암·기계 제단 북방 출현(Lv.135+) · 레이드 상점 수호의 펫 알 · 환생·도감 달성 보상'
  };


  /* ---------------- 맵 ---------------- */
  const MAPS = {
    village: {
      id: 'village', name: '초원 거점 마을', sub: '안전지대', kind: 'village', w: 48, h: 36, safe: true, lv: [1, 1],
      icon: '🏕', bgBattle: 'assets/bg_village.png', spawn: [24.5, 23.5], floor: '#b7cf8b',
      hint: '치유사 · 상점 · 합성 장인 · 우리지기 · 정령왕 · 족장 · 사냥봇 광장 · 워프 석비가 모두 있는 거점.'
    },
    meadow: {
      id: 'meadow', name: '앞마당 초원', sub: 'Lv.1~20', kind: 'field', w: 56, h: 40, safe: false, lv: [1, 20],
      icon: '🌾', bgBattle: 'assets/bg_field.png', spawn: [28.5, 5.5], floor: '#a5c278',
      pool: ['earth', 'water', 'fire', 'wind'], weights: [3, 3, 3, 3], party: [1, 2], wildCount: 9,
      hint: '마을 남문 밖 초원. 돌껍질·물방울룡·불꽃랩터·바람익룡이 산다.'
    },
    cave1: {
      id: 'cave1', name: '속삭임 소동굴 1층', sub: 'Lv.15~30', kind: 'cave', w: 48, h: 36, safe: false, lv: [15, 30],
      icon: '🕳', bgBattle: 'assets/bg_canyon.png', spawn: [24.5, 30.5], floor: '#b3a084',
      pool: ['earth', 'fire', 'wind', 'water', 'brachio'], weights: [30, 28, 20, 18, 4], party: [2, 3], wildCount: 9,
      hint: '동굴 1층. 어두운 벽 사이로 야생 공룡들이 배회하고 가끔 안개브라키오가 나타난다.'
    },
    cave2: {
      id: 'cave2', name: '속삭임 소동굴 2층', sub: 'Lv.30~45', kind: 'cave', w: 48, h: 36, safe: false, lv: [30, 45],
      icon: '🕳', bgBattle: 'assets/bg_canyon.png', spawn: [24.5, 30.5], floor: '#a8967c',
      pool: ['earth', 'fire', 'wind', 'water', 'brachio', 'rex'], weights: [26, 26, 18, 16, 7, 7], party: [2, 3], wildCount: 9,
      hint: '동굴 2층 깊은 곳. 안개브라키오와 태양티라노의 흔적이 늘어난다.'
    },
    crystal: {
      id: 'crystal', name: '깊은 수정 산호 던전', sub: 'Lv.40~85', kind: 'crystal', w: 56, h: 44, safe: false, lv: [40, 85],
      icon: '💠', bgBattle: 'assets/bg_oasis.png', spawn: [28.5, 39.5], floor: '#c9d1d6',
      pool: ['water', 'wind', 'earth', 'fire', 'brachio', 'rex'], weights: [26, 22, 18, 14, 10, 10], party: [3, 4], wildCount: 9,
      hint: '푸른 수정과 산호가 빛나는 깊은 던전. 고순발·고성장 희귀종이 살아간다.'
    },
    raid: {
      id: 'raid', name: '고대 용암·기계 제단', sub: 'Lv.80~140+', kind: 'raid', w: 56, h: 44, safe: false, lv: [80, 140],
      icon: '🌋', bgBattle: 'assets/bg_battle.png', spawn: [28.5, 39.5], floor: '#c2b8a6',
      pool: ['fire', 'earth', 'wind', 'water', 'rex'], weights: [30, 26, 20, 18, 6], party: [3, 4], wildCount: 8,
      boss: [
        { sp: 'steelrex', lv: 100, x: 17.5, y: 15.5 },
        { sp: 'leviathan', lv: 120, x: 39.5, y: 27.5 }
      ],
      hint: '용암과 고대 기계가 뒤섞인 최종 제단. 👑강철 티라노(Lv.100), 👑심해 리바이어던(Lv.120)이 지킨다.'
    }
  };
  const MAP_ORDER = ['village', 'meadow', 'cave1', 'cave2', 'crystal', 'raid'];
  const PORTALS = {
    village: [{ id: 'v_meadow', x: 24.5, y: 34.5, to: 'meadow', at: [28.5, 5.5], name: '앞마당 초원', ic: '🌾' }],
    meadow: [
      { id: 'me_village', x: 28.5, y: 2.5, to: 'village', at: [24.5, 32.5], name: '초원 거점 마을', ic: '🏕' },
      { id: 'me_cave1', x: 53.5, y: 20.5, to: 'cave1', at: [24.5, 30.5], name: '속삭임 소동굴', ic: '🕳' }
    ],
    cave1: [
      { id: 'c1_meadow', x: 24.5, y: 33.5, to: 'meadow', at: [50.5, 20.5], name: '앞마당 초원', ic: '🌾' },
      { id: 'c1_cave2', x: 24.5, y: 2.5, to: 'cave2', at: [24.5, 30.5], name: '소동굴 2층', ic: '🕳' }
    ],
    cave2: [
      { id: 'c2_cave1', x: 24.5, y: 33.5, to: 'cave1', at: [24.5, 5.5], name: '소동굴 1층', ic: '🕳' },
      { id: 'c2_crystal', x: 24.5, y: 2.5, to: 'crystal', at: [28.5, 39.5], name: '수정 산호 던전', ic: '💠' }
    ],
    crystal: [
      { id: 'cr_cave2', x: 28.5, y: 41.5, to: 'cave2', at: [24.5, 5.5], name: '소동굴 2층', ic: '🕳' },
      { id: 'cr_raid', x: 28.5, y: 2.5, to: 'raid', at: [28.5, 39.5], name: '용암·기계 제단', ic: '🌋' }
    ],
    raid: [{ id: 'rd_crystal', x: 28.5, y: 41.5, to: 'crystal', at: [28.5, 5.5], name: '수정 산호 던전', ic: '💠' }]
  };

  /* v4.0: new pets appear in hunting pools + Lv.1 baby rate */
  [['meadow', 'crab_rock', 3], ['meadow', 'raptor_gale', 2],
   ['cave1', 'crab_lava', 2], ['cave1', 'ptero_storm', 2], ['cave1', 'raptor_gale', 2],
   ['cave2', 'raptor_ember', 2], ['cave2', 'serp_frost', 2], ['cave2', 'tiger_flame', 2], ['cave2', 'oh_earth', 1],
   ['crystal', 'ptero_night', 2], ['crystal', 'serp_tide', 2], ['crystal', 'tiger_dusk', 2], ['crystal', 'oh_water3fire7', 1], ['crystal', 'oh_fire5wind5', 1],
   ['raid', 'oh_fire', 1], ['raid', 'oh_fire2wind8', 1]
  ].forEach(([m, sp, w]) => { MAPS[m].pool.push(sp); MAPS[m].weights.push(w); });
  /* v4.2: 신규 8계열 39종을 레벨대·속성 테마에 맞게 8개 사냥터 구간(5개 맵)에 자연스럽게 배치 (Lv.1 베이비 + 펫 포획 모드 연동) */
  [['meadow', 'mam_grass', 2], ['meadow', 'fang_pond', 2], ['meadow', 'bug_scarab', 2], ['meadow', 'saber_grass', 2], ['meadow', 'fang_dawn', 2],
   ['cave1', 'mam_tide', 2], ['cave1', 'gor_brass', 2], ['cave1', 'saber_tide', 2], ['cave1', 'fang_mist', 2], ['cave1', 'bug_stag', 2], ['cave1', 'fang_frost', 2],
   ['cave2', 'mam_ember', 2], ['cave2', 'gor_lava', 2], ['cave2', 'saber_flame', 2], ['cave2', 'fang_heal', 2], ['cave2', 'bug_venom', 2], ['cave2', 'fang_flame', 2], ['cave2', 'long_mist', 2], ['cave2', 'long_terra', 2],
   ['crystal', 'mam_gale', 2], ['crystal', 'gor_abyss', 2], ['crystal', 'saber_gale', 2], ['crystal', 'saber_white', 1], ['crystal', 'fang_crystal', 2], ['crystal', 'fang_thunder', 2], ['crystal', 'bug_longhorn', 2], ['crystal', 'fang_storm', 2], ['crystal', 'long_flame', 2], ['crystal', 'long_storm', 2],
   ['raid', 'mam_prime', 1], ['raid', 'gor_steel', 2], ['raid', 'saber_black', 1], ['raid', 'bug_cicada', 2], ['raid', 'fang_gold', 1], ['raid', 'long_ancient', 1],
   ['raid', 'sab_azure', 1], ['raid', 'sab_vermilion', 1], ['raid', 'sab_white', 1], ['raid', 'sab_black', 1]
  ].forEach(([m, sp, w]) => { MAPS[m].pool.push(sp); MAPS[m].weights.push(w); });
  MAPS.meadow.babyRate = 0.16; MAPS.cave1.babyRate = 0.14; MAPS.cave2.babyRate = 0.12; MAPS.crystal.babyRate = 0.12; MAPS.raid.babyRate = 0.10;

  /* ---------------- 소재 ---------------- */
  const MATS = {
    bone: { id: 'bone', name: '뼈', icon: '🦴' },
    hide: { id: 'hide', name: '가죽', icon: '🟫' },
    stone: { id: 'stone', name: '돌', icon: '🪨' },
    flame: { id: 'flame', name: '불꽃핵', icon: '🔴' },
    aqua: { id: 'aqua', name: '물결정', icon: '🔵' },
    gale: { id: 'gale', name: '바람깃', icon: '🪶' },
    steel: { id: 'steel', name: '강철파편', icon: '⚙️' },
    pearl: { id: 'pearl', name: '진주', icon: '🫧' }
  };
  const MAT_ORDER = ['bone', 'hide', 'stone', 'flame', 'aqua', 'gale', 'steel', 'pearl'];
  const MAX_GRADE = 10;

  /* ---------------- 장비 종류 / 아이템 ---------------- */
  const KINDS = {
    axe: { slot: 'weapon', name: '도끼', icon: '🪓', atk: 1.25, def: 0, spd: 0, hp: 0, desc: '단일 고화력 근접 무기 (일반 공격 ×1.08)' },
    spear: { slot: 'weapon', name: '창', icon: '🔱', atk: 1.05, def: 0, spd: 0.12, hp: 0, desc: '관통 창 — 적중 시 뒤의 적 1명에게 0.6배 추가 타격' },
    club: { slot: 'weapon', name: '곤봉', icon: '🏏', atk: 1.12, def: 0.25, spd: 0, hp: 0, desc: '균형·고명중 둔기 (명중 +6%)' },
    bow: { slot: 'weapon', name: '활', icon: '🏹', atk: 0.9, def: 0, spd: 0.28, hp: 0, desc: '전체 광역 사격 — 적 수에 따라 0.90/0.68/0.58배 (반격 없음)' },
    armor: { slot: 'armor', name: '합갑', icon: '🦺', atk: 0, def: 1.0, spd: 0, hp: 0.5, desc: '몸을 지키는 갑옷 (HP·방어)' },
    helmet: { slot: 'helmet', name: '합투', icon: '⛑️', atk: 0, def: 0.6, spd: 0, hp: 0.2, desc: '머리를 지키는 투구 (방어)' },
    charm: { slot: 'charm', name: '정령석', icon: '🔮', atk: 0, def: 0, spd: 0, hp: 0, desc: '정령 주술이 깃든 부적 (기력 증가)' },
    earring: { slot: 'earring', name: '귀걸이', icon: '💫', atk: 0.9, def: 0, spd: 0.25, hp: 0, acc: 0, eva: 0.7, desc: '공격·순발·회피 보조 장신구' },
    necklace: { slot: 'necklace', name: '목걸이', icon: '📿', atk: 0.4, def: 0.5, spd: 0, hp: 0.3, acc: 0.6, eva: 0.2, desc: '공격·방어·HP·명중 보조 장신구' },
    ring: { slot: 'ring', name: '반지', icon: '💍', atk: 0.6, def: 0.5, spd: 0, hp: 0, acc: 0.5, eva: 0.1, desc: '공격·방어·명중 보조 장신구' },
    belt: { slot: 'belt', name: '허리띠', icon: '🎗', atk: 0, def: 0.8, spd: 0, hp: 0.6, acc: 0, eva: 0.3, desc: '방어·HP·회피 보조 장신구' }
  };
  const SLOT_NAMES = { weapon: '무기', armor: '갑옷', helmet: '투구', charm: '부적', earring: '귀걸이', necklace: '목걸이', ring: '반지', belt: '허리띠' };
  const SLOT_KEYS = ['weapon', 'armor', 'helmet', 'charm', 'earring', 'necklace', 'ring', 'belt'];
  const GRADE_ORDER = ['S+', 'S', 'A', 'B', 'C'];
  const GRADE_MUL = { 'S+': 1.5, 'S': 1.3, 'A': 1.15, 'B': 1.0, 'C': 0.85 };

  const RECIPES = [
    { id: 'axe', slot: 'weapon', kind: 'axe', icon: '🪓', name: '도끼', need: [['bone', 2], ['stone', 1]], desc: '뼈 2 + 돌 1' },
    { id: 'spear', slot: 'weapon', kind: 'spear', icon: '🔱', name: '창', need: [['bone', 1], ['stone', 2]], desc: '뼈 1 + 돌 2' },
    { id: 'club', slot: 'weapon', kind: 'club', icon: '🏏', name: '곤봉', need: [['stone', 2], ['hide', 1]], desc: '돌 2 + 가죽 1' },
    { id: 'bow', slot: 'weapon', kind: 'bow', icon: '🏹', name: '활', need: [['gale', 1], ['hide', 2]], desc: '바람깃 1 + 가죽 2' },
    { id: 'armor', slot: 'armor', kind: 'armor', icon: '🦺', name: '합갑', need: [['hide', 3], ['stone', 1]], desc: '가죽 3 + 돌 1' },
    { id: 'helmet', slot: 'helmet', kind: 'helmet', icon: '⛑️', name: '합투', need: [['bone', 2], ['hide', 1]], desc: '뼈 2 + 가죽 1' },
    { id: 'charm_earth', slot: 'charm', kind: 'charm', icon: '🔮', name: '대지의 정령석', spell: 'ward_earth', need: [['stone', 2], ['bone', 1]], desc: '돌 2 + 뼈 1 → 대지 우대' },
    { id: 'charm_fire', slot: 'charm', kind: 'charm', icon: '🔴', name: '불꽃 정령석', spell: 'ward_fire', need: [['flame', 1], ['stone', 1], ['bone', 1]], desc: '불꽃핵 1 + 돌 1 + 뼈 1 → 불 우대' },
    { id: 'charm_water', slot: 'charm', kind: 'charm', icon: '🔵', name: '물결 정령석', spell: 'ward_water', need: [['aqua', 1], ['stone', 1], ['bone', 1]], desc: '물결정 1 + 돌 1 + 뼈 1 → 물 우대' },
    { id: 'charm_wind', slot: 'charm', kind: 'charm', icon: '🪶', name: '질풍 정령석', spell: 'ward_wind', need: [['gale', 1], ['stone', 1], ['bone', 1]], desc: '바람깃 1 + 돌 1 + 뼈 1 → 바람 우대' },
    { id: 'charm_heal', slot: 'charm', kind: 'charm', icon: '💚', name: '생명의 정령석', spell: 'heal', need: [['hide', 1], ['bone', 1], ['stone', 1]], desc: '가죽 1 + 뼈 1 + 돌 1 → 생명의 치유' },
    { id: 'charm_aurora', slot: 'charm', kind: 'charm', icon: '🌈', name: '오로라 정령석', spell: 'aurora', need: [['flame', 1], ['aqua', 1], ['gale', 1], ['stone', 1]], desc: '불꽃핵+물결정+바람깃+돌 → 속성 반전' },
    { id: 'earring', slot: 'earring', kind: 'earring', icon: '💫', name: '뼈 귀걸이', need: [['bone', 1], ['stone', 1]], desc: '뼈 1 + 돌 1 → 공격·순발 보조' },
    { id: 'necklace', slot: 'necklace', kind: 'necklace', icon: '📿', name: '가죽 목걸이', need: [['hide', 2], ['bone', 1]], desc: '가죽 2 + 뼈 1 → 공격·방어·HP 보조' },
    { id: 'ring', slot: 'ring', kind: 'ring', icon: '💍', name: '강철 반지', need: [['steel', 1], ['stone', 1]], desc: '강철파편 1 + 돌 1 → 공격·방어 보조' },
    { id: 'belt', slot: 'belt', kind: 'belt', icon: '🎗', name: '튼튼한 허리띠', need: [['hide', 2], ['gale', 1]], desc: '가죽 2 + 바람깃 1 → 방어·HP 보조' }
  ];

  /* =====================================================================
     v4.1 공용 페트 습득 스킬 6종 — 페트 고유 스킬 외에 추가 슬롯 2칸에 장착
     ===================================================================== */
  const COMMON_SKILLS = {
    '배수의 진': { name: '배수의 진', icon: '💢', mp: 14, kind: 'damage', power: 1.85, aoe: false, el: null, selfDefMul: 0.65, selfDefTurns: 2, desc: '방어력 -35%를 감수하고 공격력 1.85배의 초고화력 일격을 날린다. (2턴 지속)' },
    '3단 공격': { name: '3단 공격', icon: '⚡', mp: 12, kind: 'multi', power: 0.48, hits: 3, aoe: false, el: null, desc: '적 1명에게 0.48배 3연타. 타격마다 크리티컬·회피를 따로 판정한다.' },
    '일격필살': { name: '일격필살', icon: '🎯', mp: 13, kind: 'damage', power: 1.25, aoe: false, el: null, critBonus: 0.35, accMod: -10, desc: '치명타율 +35%, 명중 -10%의 단발 강타.' },
    '충성 수호': { name: '충성 수호', icon: '🛡', mp: 10, kind: 'ally_guard', aoe: false, el: null, redirect: 0.40, reduce: 0.25, turns: 1, desc: '이번 라운드 아군에게 오는 단일 피해의 40%를 대신 맞아낸다 (피해 25% 감소).' },
    '치유 호흡': { name: '치유 호흡', icon: '💚', mp: 9, kind: 'self_heal', healPct: 0.30, aoe: false, el: null, desc: '자신의 HP를 최대치의 30% 즉시 회복한다.' },
    '방어 돌파': { name: '방어 돌파', icon: '🔨', mp: 12, kind: 'damage', power: 1.35, aoe: false, el: null, pierce: true, desc: '적의 방어력과 방어 태세를 무시하고 1.35배 강타를 날린다.' }
  };
  const COMMON_SKILL_ORDER = ['배수의 진', '3단 공격', '일격필살', '충성 수호', '치유 호흡', '방어 돌파'];
  const EXTRA_SKILL_SLOTS = 2;
  const DEFAULT_EXTRA_SKILLS = ['배수의 진', '3단 공격'];

  /* =====================================================================
     v4.1 무기 타입별 정체성 + 명중/회피 클램프
     ===================================================================== */
  const WEAPON_TRAITS = {
    axe: { id: 'axe', name: '도끼', acc: 0, atkMul: 1.08, desc: '단일 고화력 — 일반 공격 ×1.08' },
    spear: { id: 'spear', name: '창', acc: 1, atkMul: 1.0, pierceMul: 0.6, desc: '관통 — 적중 시 뒤의 적 1명에게 0.6배 추가 타격' },
    club: { id: 'club', name: '곤봉', acc: 6, atkMul: 0.98, desc: '균형·고명중 — 명중 +6%' },
    bow: { id: 'bow', name: '활', acc: 2, atkMul: 1.0, aoe: true, aoePower: { 1: 0.90, 2: 0.68, 3: 0.68, 4: 0.58, 5: 0.58 }, desc: '전체 광역 사격 — 적 1기 0.90배 / 2~3기 0.68배 / 4~5기 0.58배 (반격 없음)' }
  };
  const HIT_BALANCE = { base: 0.88, spdK: 0.28, lvK: 0.003, lvCap: 0.05, min: 0.55, max: 0.98 };

  /* =====================================================================
     v4.1 레이드 — 속성별 거대 기계 보스 5종 (단계 Lv.1~50) + 금속 파편 상점
     ===================================================================== */
  const RAID_MAX_STAGE = 50;
  const RAID_DAILY_FREE = 1; // 일일 무료 도전 1회
  const RAID_EXTRA_COST = 3; // 이후 구운 고기 3개 소모
  const RAID_BOSSES = [
    { id: 'tyrant', sp: 'raid_tyrant', name: '강철 폭군', el: 'fire', tag: '중앙 · 무속성·화', role: '입문 레이드', unlock: null,
      focus: '입문 레이드 · 영혼 조각 · 강철파편', awaken: null, soul: 2,
      gear: { slot: 'weapon', kind: 'axe', name: '폭군의 강철도끼', grade: 'A', tier: 3 } },
    { id: 'colossus', sp: 'raid_colossus', name: '철갑 거신', el: 'earth', tag: '대지 속성', role: '탱커 레이드', unlock: 'tyrant',
      focus: '하급 대지의 각성석 · 탱커 펫 장비', awaken: 'awaken_earth', awakenName: '하급 대지의 각성석', soul: 3,
      gear: { slot: 'armor', kind: 'armor', name: '거신의 철갑', grade: 'A', tier: 3 } },
    { id: 'seadragon', sp: 'raid_seadragon', name: '강철 해룡', el: 'water', tag: '물 속성', role: '속도 레이드', unlock: 'colossus',
      focus: '하급 물의 각성석 · 속도/수룡 장비', awaken: 'awaken_water', awakenName: '하급 물의 각성석', soul: 3,
      gear: { slot: 'earring', kind: 'earring', name: '해룡의 비늘귀걸이', grade: 'A', tier: 3 } },
    { id: 'firedragon', sp: 'raid_firedragon', name: '화염 강철룡', el: 'fire', tag: '불 속성', role: '딜러 레이드', unlock: 'seadragon',
      focus: '하급 불의 각성석 · 딜러 무기', awaken: 'awaken_fire', awakenName: '하급 불의 각성석', soul: 3,
      gear: { slot: 'weapon', kind: 'spear', name: '화염강철룡의 창', grade: 'S', tier: 3 } },
    { id: 'stormwing', sp: 'raid_stormwing', name: '폭풍 강철익룡', el: 'wind', tag: '바람 속성', role: '회피·명중 레이드', unlock: 'firedragon',
      focus: '하급 바람의 각성석 · 회피/명중 장신구', awaken: 'awaken_wind', awakenName: '하급 바람의 각성석', soul: 3,
      gear: { slot: 'necklace', kind: 'necklace', name: '폭풍익룡의 목걸이', grade: 'S', tier: 3 } }
  ];
  /* 각성석 — 펫 각성(성장/보정 강화)에 사용 */
  const AWAKEN_STONES = {
    awaken_earth: { id: 'awaken_earth', name: '하급 대지의 각성석', ic: '🪨', el: 'earth' },
    awaken_water: { id: 'awaken_water', name: '하급 물의 각성석', ic: '💧', el: 'water' },
    awaken_fire: { id: 'awaken_fire', name: '하급 불의 각성석', ic: '🔥', el: 'fire' },
    awaken_wind: { id: 'awaken_wind', name: '하급 바람의 각성석', ic: '🍃', el: 'wind' }
  };
  const AWAKEN_ORDER = ['awaken_earth', 'awaken_water', 'awaken_fire', 'awaken_wind'];
  const MAX_AWAKEN = 5; // 각성 1단계당 스탯 +3%
  const SOUL_SHARD = { id: 'soulShard', name: '영혼 조각', ic: '✨' };
  /* 금속 파편 전용 레이드 상점 */
  const RAID_SHOP = [
    { id: 'egg_legend', name: '전설의 펫 알', ic: '🥚', cost: 300, kind: 'egg', pool: ['rex', 'brachio', 'leviathan'], minGrade: 'S', desc: '전설급 펫 1마리 (태양티라노·안개브라키오·심해 리바이어던, S등급 이상)' },
    { id: 'egg_guard', name: '수호의 펫 알', ic: '🥚', cost: 600, kind: 'egg', pool: ['guard_azure', 'guard_white', 'guard_red', 'guard_black', 'aegis_terra', 'aegis_pyro', 'aegis_tide', 'aegis_gale', 'sab_azure', 'sab_vermilion', 'sab_white', 'sab_black'], minGrade: 'S', desc: '수호급 펫 1마리 (4대 수호짐승·6환생 수호공룡·사방신수, S등급 이상)' },
    { id: 'awaken_earth', name: '하급 대지의 각성석', ic: '🪨', cost: 80, kind: 'awaken', key: 'awaken_earth', desc: '펫 각성 재료 — 펫정보에서 사용 시 각성 +1 (스탯 +3%, 최대 5)' },
    { id: 'awaken_water', name: '하급 물의 각성석', ic: '💧', cost: 80, kind: 'awaken', key: 'awaken_water', desc: '펫 각성 재료 — 펫정보에서 사용 시 각성 +1 (스탯 +3%, 최대 5)' },
    { id: 'awaken_fire', name: '하급 불의 각성석', ic: '🔥', cost: 80, kind: 'awaken', key: 'awaken_fire', desc: '펫 각성 재료 — 펫정보에서 사용 시 각성 +1 (스탯 +3%, 최대 5)' },
    { id: 'awaken_wind', name: '하급 바람의 각성석', ic: '🍃', cost: 80, kind: 'awaken', key: 'awaken_wind', desc: '펫 각성 재료 — 펫정보에서 사용 시 각성 +1 (스탯 +3%, 최대 5)' },
    { id: 'gear_bow', name: '폭풍의 활', ic: '🏹', cost: 220, kind: 'gear', item: { slot: 'weapon', kind: 'bow', name: '폭풍의 활', tier: 4, grade: 'S', el: 'wind' }, desc: 'S등급 활 (tier 4) — 전체 광역 사격' },
    { id: 'gear_armor', name: '철갑 합갑', ic: '🦺', cost: 200, kind: 'gear', item: { slot: 'armor', kind: 'armor', name: '철갑 합갑', tier: 4, grade: 'S', el: 'earth' }, desc: 'S등급 합갑 (tier 4) — 방어·HP' },
    { id: 'gear_ring', name: '정밀의 반지', ic: '💍', cost: 160, kind: 'gear', item: { slot: 'ring', kind: 'ring', name: '정밀의 반지', tier: 4, grade: 'S' }, desc: 'S등급 반지 (tier 4) — 공격·방어·명중' },
    { id: 'gear_neck', name: '명중의 목걸이', ic: '📿', cost: 180, kind: 'gear', item: { slot: 'necklace', kind: 'necklace', name: '명중의 목걸이', tier: 4, grade: 'S' }, desc: 'S등급 목걸이 (tier 4) — 공격·방어·HP·명중' },
    { id: 'gear_ear', name: '회피의 귀걸이', ic: '💫', cost: 180, kind: 'gear', item: { slot: 'earring', kind: 'earring', name: '회피의 귀걸이', tier: 4, grade: 'S' }, desc: 'S등급 귀걸이 (tier 4) — 공격·순발·회피' },
    { id: 'lasso3_pack', name: '마스터 올가미 ×3', ic: '🏅', cost: 45, kind: 'cons', key: 'lasso3', n: 3, desc: '포획 확률 ×1.75 올가미 3개' },
    { id: 'apple_pack', name: '성장의 열매 ×2', ic: '🍎', cost: 90, kind: 'cons', key: 'apple', n: 2, desc: '펫 성장 보정 +4% 열매 2개 (최대 5회)' },
    { id: 'meat_pack', name: '구운 고기 ×10', ic: '🍖', cost: 30, kind: 'cons', key: 'meat', n: 10, desc: 'HP +60 고기 10개 · 레이드 추가 도전에도 사용' },
    { id: 'loyalty_pack', name: '충성 먹이 ×3', ic: '🍪', cost: 60, kind: 'cons', key: 'loyaltyFeed', n: 3, desc: '충성도 +20 먹이 3개' }
  ];
  const RAID_SHOP_MAP = {}; RAID_SHOP.forEach(s => { RAID_SHOP_MAP[s.id] = s; });
  /* v4.2.3: 페트 우리 100칸 · 계정 공유 페트 창고 100칸 · 장비 가방 3×30=90칸으로 확장 */
  const ACCOUNT_BOX_MAX = 100;
  const BAG_SIZE = 30, BAG_COUNT = 3;

  const SPELLS = {
    ward_earth: { id: 'ward_earth', name: '대지 우대', icon: '⛰', el: 'earth', mp: 14, kind: 'ward', turns: 3, desc: '3턴 동안 아군의 대지(지) 속성 공격 위력 ×1.25' },
    ward_water: { id: 'ward_water', name: '물 우대', icon: '💧', el: 'water', mp: 14, kind: 'ward', turns: 3, desc: '3턴 동안 아군의 물(수) 속성 공격 위력 ×1.25' },
    ward_fire: { id: 'ward_fire', name: '불 우대', icon: '🔥', el: 'fire', mp: 14, kind: 'ward', turns: 3, desc: '3턴 동안 아군의 불(화) 속성 공격 위력 ×1.25' },
    ward_wind: { id: 'ward_wind', name: '바람 우대', icon: '🍃', el: 'wind', mp: 14, kind: 'ward', turns: 3, desc: '3턴 동안 아군의 바람(풍) 속성 공격 위력 ×1.25' },
    heal: { id: 'heal', name: '생명의 치유', icon: '💚', mp: 16, kind: 'heal', pct: 0.28, desc: '아군 전체의 HP를 최대치의 28%만큼 회복시킨다.' },
    aurora: { id: 'aurora', name: '오로라 속성 반전', icon: '🌈', mp: 20, kind: 'invert', turns: 3, desc: '3턴 동안 아군 공격의 속성 상성을 반전시킨다 (유리 ↔ 불리).' }
  };

  /* ---------------- 소모품 & 상점 ---------------- */
  const CONS = {
    lasso: { id: 'lasso', name: '포획 올가미', ic: '🪢', price: 30, cat: 'use', desc: '야생 공룡에게 던지는 기본 올가미. 포획 확률 ×1.0' },
    lasso2: { id: 'lasso2', name: '특제 올가미', ic: '✨', price: 120, cat: 'use', desc: '튼튼한 밧줄과 달콤한 열매 향. 포획 확률 ×1.35' },
    lasso3: { id: 'lasso3', name: '마스터 올가미', ic: '🏅', price: 400, cat: 'use', desc: '전설의 사냥꾼이 쓰던 올가미. 포획 확률 ×1.75' },
    meat: { id: 'meat', name: '구운 고기', ic: '🍖', price: 25, cat: 'use', desc: '전투 중 아군 1명의 HP를 60 회복. 펫에게 먹이면 충성도 +10' },
    mpfruit: { id: 'mpfruit', name: '기력열매', ic: '🍇', price: 60, cat: 'use', desc: '전투 중 아군 1명의 MP를 25 회복' },
    loyaltyFeed: { id: 'loyaltyFeed', name: '충성 먹이', ic: '🍪', price: 80, cat: 'use', desc: '펫에게 먹이면 충성도 +20 (불복종 해소)' },
    lure: { id: 'lure', name: '유인 구슬', ic: '🔮', price: 200, cat: 'use', desc: '사용 시 움직이지 않고 제자리에서 연속 전투 20회 (파티장 모드)' },
    warpFeather: { id: 'warpFeather', name: '워프 깃털', ic: '🕊️', price: 50, cat: 'use', desc: '어디서든 월드 워프 창을 열어 1탭으로 이동' },
    apple: { id: 'apple', name: '성장의 열매', ic: '🍎', price: 150, cat: 'use', desc: '펫에게 먹이면 성장 보정 +4% (최대 5회)' }
  };
  const CONS_ORDER = ['lasso', 'lasso2', 'lasso3', 'meat', 'mpfruit', 'loyaltyFeed', 'lure', 'warpFeather', 'apple'];
  const LASSO_MUL = { lasso: 1.0, lasso2: 1.35, lasso3: 1.75 };
  const SHOP_GEAR = [
    { id: 'shop_axe', name: '돌도끼', ic: '🪓', price: 150, cat: 'gear', desc: '초보 사냥꾼용 돌도끼 (공격 +)', item: { slot: 'weapon', kind: 'axe', tier: 1, grade: 'C', el: null, spell: null } },
    { id: 'shop_armor', name: '가죽 갑옷', ic: '🦺', price: 180, cat: 'gear', desc: '무두질한 가죽으로 만든 갑옷 (방어·HP +)', item: { slot: 'armor', kind: 'armor', tier: 1, grade: 'C', el: null, spell: null } },
    { id: 'shop_helmet', name: '가죽 투구', ic: '⛑️', price: 120, cat: 'gear', desc: '가벼운 가죽 투구 (방어 +)', item: { slot: 'helmet', kind: 'helmet', tier: 1, grade: 'C', el: null, spell: null } },
    { id: 'shop_charm', name: '기본 정령석', ic: '💚', price: 350, cat: 'gear', desc: '생명의 치유 주술이 깃든 기본 부적', item: { slot: 'charm', kind: 'charm', tier: 1, grade: 'C', el: null, spell: 'heal' } }
  ];
  const SHOP_MATS = MAT_ORDER.map((m, i) => ({
    id: 'mat_' + m, mat: m, grade: 1, name: MATS[m].name + ' 1등급', ic: MATS[m].icon,
    price: ['bone', 'hide', 'stone'].includes(m) ? 15 : m === 'steel' ? 70 : 40, cat: 'mat',
    desc: '합성 재료 · ' + MATS[m].name + ' (1등급)'
  }));

  /* ---------------- AI 사냥봇 동료 (최대 4명) ---------------- */
  const BOTS = [
    {
      id: 'bot_complete', name: '꼬미-완순', role: '완순', emoji: '🤖', color: '#ffb43a',
      desc: '완력과 순발력의 밸런스형 사냥봇', base: { hp: 70, atk: 16, def: 8, spd: 14 }, grow: { hp: 7, atk: 2.6, def: 1.4, spd: 2.0 },
      skill: { name: '질풍연격', mp: 8, kind: 'damage', power: 1.55, el: 'wind', aoe: false, desc: '바람을 가르는 연속 타격' }
    },
    {
      id: 'bot_speed', name: '꼬미-극순', role: '극순', emoji: '⚡', color: '#7fe6c6',
      desc: '압도적인 순발력으로 늘 선수를 친다', base: { hp: 56, atk: 12, def: 6, spd: 20 }, grow: { hp: 6, atk: 2.2, def: 1.0, spd: 3.0 },
      skill: { name: '번개연타', mp: 8, kind: 'damage', power: 1.5, el: 'wind', aoe: false, desc: '번개 같은 속도의 연타' }
    },
    {
      id: 'bot_heal', name: '꼬미-힐러', role: '힐러', emoji: '💠', color: '#6cc4f2',
      desc: '아군 전체를 회복하는 치유 특화 사냥봇', base: { hp: 60, atk: 9, def: 8, spd: 12 }, grow: { hp: 7, atk: 1.5, def: 1.5, spd: 1.6 },
      skill: { name: '회복 광선', mp: 10, kind: 'heal', healPct: 0.26, el: null, aoe: true, desc: '아군 전체의 HP를 26% 회복' }
    },
    {
      id: 'bot_tank', name: '꼬미-탱커', role: '탱커', emoji: '🛡', color: '#c58bff',
      desc: '높은 체력과 방어력으로 파티를 지킨다', base: { hp: 95, atk: 10, def: 16, spd: 7 }, grow: { hp: 11, atk: 2.0, def: 3.0, spd: 1.0 },
      skill: { name: '철벽 방패', mp: 8, kind: 'guard', el: 'earth', aoe: false, desc: '방어 태세로 피해를 50% 줄이고 아군을 지킨다' }
    }
  ];
  const BOT_MAP = {}; BOTS.forEach(b => { BOT_MAP[b.id] = b; });

  /* ---------------- 성장·환생·탑승 ---------------- */
  /* v4.0 레벨 확장: 0~5환생 캐릭터 최대 Lv.150 · 6환생 Lv.180 · 펫 최대 Lv.150 (환생 펫 180) */
  const MAX_LV = 150, MAX_LV_6 = 180, MAX_PET_LV = 150, MAX_PET_LV_RB = 180, REBIRTH_LV = 80, MAX_REBIRTH = 6, MAX_PET_RB = 3;
  function maxHeroLv(rb) { return (rb || 0) >= 6 ? MAX_LV_6 : MAX_LV; }
  function maxPetLv(pet) { return (pet && (pet.rb || 0) > 0) ? MAX_PET_LV_RB : MAX_PET_LV; }
  /* v4.0 퀘스트라인 환생 단계: 환포 비율 1/10 → 1/8.5 → 1/7.5 → 1/6.5 → 1/5.5 → 1/3.7 */
  const RB_STAGES = [
    { n: 1, ratio: 10,  color: '#e8c33a', colorName: '노랑', roman: 'Ⅰ' },
    { n: 2, ratio: 8.5, color: '#7ed957', colorName: '연두', roman: 'Ⅱ' },
    { n: 3, ratio: 7.5, color: '#5cc8ff', colorName: '하늘', roman: 'Ⅲ' },
    { n: 4, ratio: 6.5, color: '#e05545', colorName: '빨강', roman: 'Ⅳ' },
    { n: 5, ratio: 5.5, color: '#a66bff', colorName: '자주', roman: 'Ⅴ' },
    { n: 6, ratio: 3.7, color: '#3f7bff', colorName: '파랑', roman: 'Ⅵ', maxLv: MAX_LV_6 }
  ];
  function rbStage(rb) { return RB_STAGES[Math.max(0, Math.min(RB_STAGES.length - 1, (rb || 1) - 1))]; }
  function rbStyle(rb) { if (!rb) return { roman: '', color: '#5a3d22', ratio: 0, colorName: '없음' }; const s = rbStage(rb); return { roman: s.roman, color: s.color, ratio: s.ratio, colorName: s.colorName }; }
  const DEFAULT_BOT = 'bot_complete';

  /* v4.0 위치이동 — 사냥터 이동 (레벨 구간별 2열 카드, 기존 6개 맵 매핑) */
  const HUNT_ZONES = [
    { id: 'hz1', band: 'Lv.1~10',    name: '앞마당 초원',          map: 'meadow',  at: [28.5, 12.5], lv: 1,   warpKey: 'meadow' },
    { id: 'hz2', band: 'Lv.10~20',   name: '앞마당 초원 깊은 풀숲', map: 'meadow',  at: [14.5, 18.5], lv: 10 },
    { id: 'hz3', band: 'Lv.20~30',   name: '속삭임 소동굴 1층',     map: 'cave1',   at: [24.5, 26.5], lv: 20 },
    { id: 'hz4', band: 'Lv.30~60',   name: '속삭임 소동굴 2층',     map: 'cave2',   at: [24.5, 26.5], lv: 30 },
    { id: 'hz5', band: 'Lv.60~80',   name: '깊은 수정 산호 던전',   map: 'crystal', at: [28.5, 34.5], lv: 60 },
    { id: 'hz6', band: 'Lv.80~105',  name: '고대 용암·기계 제단',   map: 'raid',    at: [28.5, 34.5], lv: 80 },
    { id: 'hz7', band: 'Lv.105~125', name: '용암 제단 심부',        map: 'raid',    at: [28.5, 18.5], lv: 105 },
    { id: 'hz8', band: 'Lv.125+',    name: '기계 거신의 둥지',      map: 'raid',    at: [17.5, 26.5], lv: 125 }
  ];
  /* v4.0 위치이동 — 마을 이동 (초원 거점 마을 구역들) */
  const VILLAGE_AREAS = [
    { id: 'va1', name: '초원 거점 마을', at: [24.5, 23.5], lv: 1 },
    { id: 'va2', name: '만물 시장',       at: [12.0, 14.2], lv: 1 },
    { id: 'va3', name: '합성 공방',       at: [33.0, 14.2], lv: 1 },
    { id: 'va4', name: '우리지기 마당',   at: [33.0, 26.2], lv: 1 },
    { id: 'va5', name: '환생 제단',       at: [24.5, 11.2], lv: 1 },
    { id: 'va6', name: '족장의 집',       at: [12.0, 26.2], lv: 1 }
  ];
  /* v4.0 위치이동 — 환생 이동 (4대 정령 동굴 + 칠흑 보스 + 공간의 동굴) */
  const REBIRTH_CAVES = [
    { id: 'cave_cheonji', name: '천지동굴',   icon: '🌪', map: 'cave1',   at: [24.5, 9.5],  lv: 80 },
    { id: 'cave_yuri',    name: '유리동굴',   icon: '💎', map: 'cave2',   at: [24.5, 9.5],  lv: 80 },
    { id: 'cave_byeokcheong', name: '벽청동굴', icon: '🌊', map: 'crystal', at: [28.5, 8.5],  lv: 80 },
    { id: 'cave_jinhong', name: '진홍동굴',   icon: '🔥', map: 'raid',    at: [28.5, 8.5],  lv: 80 },
    { id: 'cave_chilheuk', name: '칠흑 보스', icon: '👹', map: 'raid',    at: [28.5, 26.5], lv: 80 },
    { id: 'cave_space',   name: '공간의 동굴', icon: '🌀', map: 'crystal', at: [5.5, 5.5],   lv: 110, rbMin: 5 }
  ];

  /* v4.0 전투설정 기본값 (3탭: 기본설정 / 기타설정 / 페트설정) */
  const BATTLE_SETTINGS_DEFAULT = {
    /* 기본설정 */
    heroFirst: 'spell', heroNormal: 'spell', petFirst: 'skill', petNormal: 'skill',
    hpSpell: false, hpSpellPct: 55, hpPet: false, hpPetPct: 0, hpItem: true, hpItemPct: 50,
    reviveSpell: true, reviveItem: false,
    mpItem: true, mpItemPct: 30, mpRecover: true, mpRecoverPct: 25,
    /* 기타설정 */
    otherSpell: false, otherSpellPct: 30, otherItem: true, otherItemPct: 60, otherMpRecover: true, otherMpRecoverPct: 100,
    dropAllMeat: false, autoMeat: false, autoStack: true,
    /* 페트설정 */
    petLvOn: false, petLvMax: 1, petCapture: false,
    /* v4.1 펫잡러 자동화: 1레벨 없으면 자동 도망 · 목표 등급 미만 자동 방생 */
    petCapFlee: false, petKeepGrade: 'off'
  };
  const PET_KEEP_GRADES = [['off', '자동 방생 안 함'], ['A', 'A등급 미만 방생'], ['S', 'S등급 미만 방생'], ['S+', 'S+등급 미만 방생']];
  /* v4.2.3: 우리(BOX_MAX) 30 → 100칸 확장 · 파티 4 / 출전 4는 5vs5 대진 유지를 위해 그대로 */
  const PARTY_MAX = 4, BOX_MAX = 100, LINEUP_MAX = 4, MAX_ENH = 10, MAX_BONUS_FRUIT = 5;
  const DAGUL = { range: 0.25, bonus: { 2: 1.15, 3: 1.28, 4: 1.38, 5: 1.45 } };
  const RIDE_STAGES = [
    { lv: 10, cost: 200, name: '탑승 Lv.1' },
    { lv: 30, cost: 800, name: '탑승 Lv.2' },
    { lv: 60, cost: 2500, name: '탑승 Lv.3' },
    { lv: 80, cost: 6000, name: '탑승 Lv.4' }
  ];
  const PET_REBIRTH_COST = 3000;
  const TITLES = ['떠돌이', '새벽의 환생자', '대지의 계승자', '폭풍의 지배자', '심연의 정복자', '별의 방랑자', '태초의 현자'];
  const REBIRTH_GIFTS = {
    1: { sp: 'brachio', minGrade: 'A', label: '안개브라키오 (A등급 이상)' },
    2: { sp: 'rex', minGrade: 'A', label: '태양티라노 (A등급 이상)' },
    3: { sp: 'rex', minGrade: 'S', label: '태양티라노 (S등급 이상)' },
    4: { sp: 'brachio', minGrade: 'S', label: '안개브라키오 (S등급 이상)' },
    5: { sp: 'steelrex', minGrade: 'A', label: '강철 티라노 (A등급 이상)' },
    6: { sp: 'leviathan', minGrade: 'S', label: '심해 리바이어던 (S등급 이상)' }
  };

  /* ---------------- 공헌도 의뢰 ---------------- */
  const QUEST_TYPES = { hunt: '사냥', capture: '포획', deliver: '납품' };
  const CONTRIB_MILESTONES = [
    { at: 30, id: 'doc_ride', name: '희귀 탑승 문서', desc: '탑승 학습 비용 30% 할인', icon: '📜' },
    { at: 80, id: 'pet_brachio', name: '안개브라키오의 알', desc: '안개브라키오 (A등급 이상) 지급', icon: '🥚' },
    { at: 150, id: 'pet_rex', name: '태양티라노의 알', desc: '태양티라노 (A등급 이상) 지급', icon: '🥚' },
    { at: 250, id: 'pet_rex_s', name: '태양티라노 왕알', desc: '태양티라노 (S등급 이상) 지급', icon: '🥚' },
    { at: 400, id: 'aurora_bless', name: '오로라의 가호', desc: '영구 공격력 +3%', icon: '🌈' }
  ];

  /* ---------------- 스타터 성장 가이드 등 ---------------- */
  const ATTR_PRESETS = [
    { id: 'earth10', name: '지10', attr: [10, 0, 0, 0] },
    { id: 'water10', name: '수10', attr: [0, 10, 0, 0] },
    { id: 'fire10', name: '화10', attr: [0, 0, 10, 0] },
    { id: 'wind10', name: '풍10', attr: [0, 0, 0, 10] },
    { id: 'earth4water6', name: '지4수6', attr: [4, 6, 0, 0] },
    { id: 'fire5wind5', name: '화5풍5', attr: [0, 0, 5, 5] }
  ];

  const STAT_PRESETS = [
    { id: 'geukwan', name: '극완', desc: '모든 포인트를 완력에 투자 (공격력 극대화)', alloc: { hp: 0, atk: 1, def: 0, spd: 0 } },
    { id: 'wansun', name: '완순', desc: '완력 2 : 스피드 1 비율로 투자 (공격·선공)', alloc: { hp: 0, atk: 2, def: 0, spd: 1 } },
    { id: 'tank', name: '체력탱', desc: '체력 2 : 건강 1 비율로 투자 (HP·방어)', alloc: { hp: 2, atk: 0, def: 1, spd: 0 } }
  ];

  /* =====================================================================
     v4.0 환포계산기 — 추천 스탯 빌드 4종 + 클래식 만포(엑셀) 프리셋
     · before: 회차별 [체력, 건강, 완력] (순발 = 합계 I − 세 합, I = (lv−1)*3 + 이전 받는 포인트)
     ===================================================================== */
  const BUILD_PRESETS = [
    { id: 'speed', icon: '⚡', name: '올순캐', use: '선공·다굴 주도', ratio: '체력 1 : 순발 3',
      desc: '건강/완력 최소화 — 다굴 선공·주술/포획 최우선 (엑셀 클래식 순캐 연동!)', weights: { hp: 3, atk: 0, def: 0, spd: 7 } },
    { id: 'dual', icon: '⚔️', name: '클래식 듀얼', use: '밸런스·솔플/파티', ratio: '체력 1 : 완력 1.5 : 순발 1.5',
      desc: '공격·생존 밸런스 — 어떤 파티에나 맞는 정석 (엑셀 클래식 듀얼 연동!)', weights: { hp: 2, atk: 4, def: 0, spd: 4 } },
    { id: 'atk', icon: '💥', name: '극완 딜러', use: '보스·폭딜', ratio: '완력 2.5 : 체력 1 : 순발 0.5',
      desc: '고화력 단타 특화 — 보스·폭딜 순간 화력', weights: { hp: 2, atk: 7, def: 0, spd: 1 } },
    { id: 'tank', icon: '🛡️', name: '체건 주술/탱커', use: '안정·서포터', ratio: '체력 2 : 건강 1.5 : 순발 0.5',
      desc: '생존력·은혜 주술 지원 — 오래 버티는 탱커', weights: { hp: 5, atk: 0, def: 4, spd: 1 } }
  ];
  /* 만포 (version 1).xlsx — G16·반올림 오류 수정본 (일관 Math.round K · 표기 Math.floor) */
  const CLASSIC_PRESETS = {
    dual: { id: 'dual', name: '클래식 듀얼', levels: [140, 139, 140, 140, 140], before: [[109, 4, 4], [34, 4, 161], [50, 3, 250], [30, 3, 232], [40, 2, 363]], postLv: 146 },
    speed: { id: 'speed', name: '클래식 순캐', levels: [140, 140, 140, 140, 140], before: [[109, 4, 4], [133, 4, 4], [155, 3, 3], [173, 3, 3], [177, 2, 2]], postLv: 146 }
  };
  const CLASSIC_CONST = { capLv: 140, bonus: [10, 20, 30, 40, 50], quest: 20, floorLv: 85 };

  P.D = {
    EL_ORDER, ELS, EL_INDEX, SPECIES, SPECIES_LIST, STARTERS,
    MAPS, MAP_ORDER, PORTALS, MATS, MAT_ORDER, MAX_GRADE,
    KINDS, SLOT_NAMES, SLOT_KEYS, GRADE_ORDER, GRADE_MUL, RECIPES, SPELLS,
    COMMON_SKILLS, COMMON_SKILL_ORDER, EXTRA_SKILL_SLOTS, DEFAULT_EXTRA_SKILLS, WEAPON_TRAITS, HIT_BALANCE,
    RAID_MAX_STAGE, RAID_DAILY_FREE, RAID_EXTRA_COST, RAID_BOSSES, AWAKEN_STONES, AWAKEN_ORDER, MAX_AWAKEN, SOUL_SHARD, RAID_SHOP, RAID_SHOP_MAP, ACCOUNT_BOX_MAX, BAG_SIZE, BAG_COUNT,
    CONS, CONS_ORDER, LASSO_MUL, SHOP_GEAR, SHOP_MATS, BOTS, BOT_MAP,
    MAX_LV, MAX_LV_6, MAX_PET_LV, MAX_PET_LV_RB, REBIRTH_LV, maxHeroLv, maxPetLv, MAX_REBIRTH, MAX_PET_RB, PARTY_MAX, BOX_MAX, LINEUP_MAX, MAX_ENH, MAX_BONUS_FRUIT,
    DAGUL, RIDE_STAGES, PET_REBIRTH_COST, TITLES, REBIRTH_GIFTS,
    QUEST_TYPES, CONTRIB_MILESTONES, ATTR_PRESETS, STAT_PRESETS,
    FAMILIES, CAPTURE_FAMILIES, OHYEONGJE_IDS, AEGIS_IDS, OH_EVO_IDS, OH_SYNTH_IDS, V42_FAMILY_IDS, ROLE_TAGS, ACQUIRE_NOTES,
    PET_ART, V43_ART, RIDE_ART, RIDE_DEFAULT, RIDE_SPR, RIDE_FALLBACK, artKeyOf, rideBase, rideSprite, softTint, rideArt,
    RB_STAGES, rbStage, rbStyle, DEFAULT_BOT, HUNT_ZONES, VILLAGE_AREAS, REBIRTH_CAVES, BATTLE_SETTINGS_DEFAULT, PET_KEEP_GRADES,
    BUILD_PRESETS, CLASSIC_PRESETS, CLASSIC_CONST,
    EXP_GUIDE: { heroExpNeed: null }
  };
})(window.PRIM = window.PRIM || {});
