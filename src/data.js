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
      id: 'earth', name: '돌껍질', img: 'assets/pet_earth.png', el: 'earth', role: '탱커', rare: false, tier: 1,
      desc: '돌껍질 같은 갑옷으로 파티를 지키는 든든한 탱커. 물(수) 속성에게 강하다.',
      base: { hp: 52, atk: 9, def: 12, spd: 6 }, gr: { hp: 1.35, atk: 0.70, def: 1.40, spd: 0.55 },
      skill: { name: '돌진', mp: 8, kind: 'damage', power: 1.6, el: 'earth', aoe: false, desc: '단단한 몸통으로 적 1명을 들이받아 큰 대지 피해를 입힌다.' },
      drops: ['bone', 'stone'], exp: 22, stones: 8
    },
    water: {
      id: 'water', name: '물방울룡', img: 'assets/pet_water.png', el: 'water', role: '균형', rare: false, tier: 1,
      desc: '공격·방어·순발이 고루 갖춰져 어떤 상황에서도 활약하는 올라운더.',
      base: { hp: 40, atk: 10, def: 9, spd: 9 }, gr: { hp: 1.0, atk: 1.0, def: 1.0, spd: 1.0 },
      skill: { name: '물대포', mp: 9, kind: 'damage', power: 1.62, el: 'water', aoe: false, desc: '맑은 물줄기를 쏘아 적 1명에게 물 속성 피해를 입힌다.' },
      drops: ['aqua', 'hide'], exp: 22, stones: 8
    },
    fire: {
      id: 'fire', name: '불꽃랩터', img: 'assets/pet_fire.png', el: 'fire', role: '공격수', rare: false, tier: 1,
      desc: '높은 공격력과 스킬 화력이 자랑. 불 속성 기술로 단숨에 적을 눕힌다.',
      base: { hp: 34, atk: 15, def: 6, spd: 12 }, gr: { hp: 0.8, atk: 1.4, def: 0.6, spd: 1.2 },
      skill: { name: '불꽃발톱', mp: 10, kind: 'damage', power: 1.88, el: 'fire', aoe: false, desc: '불꽃이 서린 발톱으로 적 1명에게 강렬한 불 피해를 입힌다.' },
      drops: ['flame', 'bone'], exp: 22, stones: 8
    },
    wind: {
      id: 'wind', name: '바람익룡', img: 'assets/pet_wind.png', el: 'wind', role: '순발형', rare: false, tier: 1,
      desc: '가장 빠른 순발력으로 늘 먼저 행동한다. 돌풍날개로 적 전체를 공격한다.',
      base: { hp: 32, atk: 10, def: 6, spd: 16 }, gr: { hp: 0.8, atk: 1.0, def: 0.6, spd: 1.6 },
      skill: { name: '돌풍날개', mp: 12, kind: 'damage', power: 1.18, el: 'wind', aoe: true, desc: '거센 날갯짓으로 모든 적에게 바람 속성 피해를 입힌다.' },
      drops: ['gale', 'hide'], exp: 22, stones: 8
    },
    rex: {
      id: 'rex', name: '태양티라노', img: 'assets/pet_rex.png', el: 'fire', role: '희귀 보스', rare: true, tier: 2,
      desc: '화석 대륙의 전설. 막강한 공격력의 태양포효를 지녔다.',
      base: { hp: 56, atk: 17, def: 10, spd: 10 }, gr: { hp: 1.3, atk: 1.5, def: 1.0, spd: 1.0 },
      skill: { name: '태양포효', mp: 12, kind: 'damage', power: 1.98, el: 'fire', aoe: false, desc: '작렬하는 태양의 포효로 적 1명에게 치명적인 불 피해를 입힌다.' },
      drops: ['flame', 'bone', 'steel'], exp: 60, stones: 24
    },
    brachio: {
      id: 'brachio', name: '안개브라키오', img: 'assets/pet_brachio.png', el: 'water', role: '힐러·탱커', rare: true, tier: 2,
      desc: '깊은 안개 속에 사는 신비한 희귀종. 안개치유로 아군 전체를 회복시킨다.',
      base: { hp: 62, atk: 10, def: 12, spd: 6 }, gr: { hp: 1.5, atk: 0.9, def: 1.2, spd: 0.6 },
      skill: { name: '안개치유', mp: 10, kind: 'heal', healPct: 0.28, el: null, aoe: true, desc: '푸른 안개로 아군 전체의 HP를 최대치의 28%만큼 회복시킨다.' },
      drops: ['aqua', 'hide'], exp: 60, stones: 24
    },
    steelrex: {
      id: 'steelrex', name: '강철 티라노', img: 'assets/boss_mech_rex.png', tint: null, el: 'earth', role: '👑 레이드 보스', rare: true, boss: true, tier: 3,
      desc: '고대 기계 제단을 지키는 강철 껍질의 폭군. 모든 적을 쓸어버리는 강철 폭풍을 쓴다.',
      base: { hp: 70, atk: 19, def: 14, spd: 10 }, gr: { hp: 1.5, atk: 1.7, def: 1.3, spd: 1.0 },
      skill: { name: '강철 폭풍', mp: 14, kind: 'damage', power: 1.35, el: 'earth', aoe: true, desc: '강철 파편의 폭풍으로 모든 적에게 대지 피해를 입힌다.' },
      drops: ['steel', 'flame', 'bone'], exp: 180, stones: 120
    },
    leviathan: {
      id: 'leviathan', name: '심해 리바이어던', img: 'assets/boss_leviathan.png', tint: null, el: 'water', role: '👑 레이드 보스', rare: true, boss: true, tier: 3,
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
    raid:       { id: 'raid',       name: '레이드',   icon: '👑', order: 9 }
  };
  const CAPTURE_FAMILIES = ['ohyeongje', 'crustacean', 'raptor', 'ptero', 'serpent', 'beast', 'guardian', 'aegis'];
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

  const SPECIES_LIST = ['earth', 'water', 'fire', 'wind', 'rex', 'brachio', 'steelrex', 'leviathan'].concat(Object.keys(NEW_SPECIES));
  const STARTERS = ['earth', 'water', 'fire', 'wind'];
  const OHYEONGJE_IDS = ['oh_earth', 'oh_fire', 'oh_water3fire7', 'oh_fire5wind5', 'oh_fire2wind8'];
  const AEGIS_IDS = ['aegis_terra', 'aegis_pyro', 'aegis_tide', 'aegis_gale'];

  /* 계열별 분류 (기존 8종은 classic/raid) */
  Object.keys(SPECIES).forEach(id => {
    const sp = SPECIES[id];
    if (!sp.family) sp.family = (!NEW_SPECIES[id] && (id === 'steelrex' || id === 'leviathan')) ? 'raid' : 'classic';
  });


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
    { id: 'egg_guard', name: '수호의 펫 알', ic: '🥚', cost: 600, kind: 'egg', pool: ['guard_azure', 'guard_white', 'guard_red', 'guard_black', 'aegis_terra', 'aegis_pyro', 'aegis_tide', 'aegis_gale'], minGrade: 'S', desc: '수호급 펫 1마리 (4대 수호짐승·6환생 수호공룡, S등급 이상)' },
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
  const ACCOUNT_BOX_MAX = 60;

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
  const PARTY_MAX = 4, BOX_MAX = 30, LINEUP_MAX = 4, MAX_ENH = 10, MAX_BONUS_FRUIT = 5;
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
    RAID_MAX_STAGE, RAID_DAILY_FREE, RAID_EXTRA_COST, RAID_BOSSES, AWAKEN_STONES, AWAKEN_ORDER, MAX_AWAKEN, SOUL_SHARD, RAID_SHOP, RAID_SHOP_MAP, ACCOUNT_BOX_MAX,
    CONS, CONS_ORDER, LASSO_MUL, SHOP_GEAR, SHOP_MATS, BOTS, BOT_MAP,
    MAX_LV, MAX_LV_6, MAX_PET_LV, MAX_PET_LV_RB, REBIRTH_LV, maxHeroLv, maxPetLv, MAX_REBIRTH, MAX_PET_RB, PARTY_MAX, BOX_MAX, LINEUP_MAX, MAX_ENH, MAX_BONUS_FRUIT,
    DAGUL, RIDE_STAGES, PET_REBIRTH_COST, TITLES, REBIRTH_GIFTS,
    QUEST_TYPES, CONTRIB_MILESTONES, ATTR_PRESETS, STAT_PRESETS,
    FAMILIES, CAPTURE_FAMILIES, OHYEONGJE_IDS, AEGIS_IDS,
    RB_STAGES, rbStage, rbStyle, DEFAULT_BOT, HUNT_ZONES, VILLAGE_AREAS, REBIRTH_CAVES, BATTLE_SETTINGS_DEFAULT, PET_KEEP_GRADES,
    BUILD_PRESETS, CLASSIC_PRESETS, CLASSIC_CONST,
    EXP_GUIDE: { heroExpNeed: null }
  };
})(window.PRIM = window.PRIM || {});
