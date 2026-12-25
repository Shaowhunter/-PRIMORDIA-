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
      id: 'steelrex', name: '강철 티라노', img: 'assets/pet_rex.png', tint: 'grayscale(.55) brightness(1.12) contrast(1.2) drop-shadow(0 0 10px #9fd3ff)', el: 'earth', role: '👑 레이드 보스', rare: true, boss: true, tier: 3,
      desc: '고대 기계 제단을 지키는 강철 껍질의 폭군. 모든 적을 쓸어버리는 강철 폭풍을 쓴다.',
      base: { hp: 70, atk: 19, def: 14, spd: 10 }, gr: { hp: 1.5, atk: 1.7, def: 1.3, spd: 1.0 },
      skill: { name: '강철 폭풍', mp: 14, kind: 'damage', power: 1.35, el: 'earth', aoe: true, desc: '강철 파편의 폭풍으로 모든 적에게 대지 피해를 입힌다.' },
      drops: ['steel', 'flame', 'bone'], exp: 180, stones: 120
    },
    leviathan: {
      id: 'leviathan', name: '심해 리바이어던', img: 'assets/pet_brachio.png', tint: 'hue-rotate(195deg) saturate(1.4) brightness(.82) drop-shadow(0 0 10px #6fd8ff)', el: 'water', role: '👑 레이드 보스', rare: true, boss: true, tier: 3,
      desc: '용암 아래 심해에서 깨어난 거대 수룡. 심해 해일로 모든 적을 집어삼킨다.',
      base: { hp: 85, atk: 15, def: 13, spd: 8 }, gr: { hp: 1.8, atk: 1.1, def: 1.4, spd: 0.7 },
      skill: { name: '심해 해일', mp: 14, kind: 'damage', power: 1.3, el: 'water', aoe: true, desc: '거대한 해일로 모든 적에게 물 속성 피해를 입힌다.' },
      drops: ['aqua', 'hide', 'steel'], exp: 220, stones: 150
    }
  };
  const SPECIES_LIST = ['earth', 'water', 'fire', 'wind', 'rex', 'brachio', 'steelrex', 'leviathan'];
  const STARTERS = ['earth', 'water', 'fire', 'wind'];

  /* ---------------- 맵 ---------------- */
  const MAPS = {
    village: {
      id: 'village', name: '초원 거점 마을', sub: '안전지대', kind: 'village', w: 48, h: 36, safe: true, lv: [1, 1],
      icon: '🏕', bgBattle: 'assets/bg_village.png', spawn: [24.5, 23.5], floor: '#7fbd4b',
      hint: '치유사 · 상점 · 합성 장인 · 우리지기 · 정령왕 · 족장 · 사냥봇 광장 · 워프 석비가 모두 있는 거점.'
    },
    meadow: {
      id: 'meadow', name: '앞마당 초원', sub: 'Lv.1~20', kind: 'field', w: 56, h: 40, safe: false, lv: [1, 20],
      icon: '🌾', bgBattle: 'assets/bg_field.png', spawn: [28.5, 5.5], floor: '#8ccf57',
      pool: ['earth', 'water', 'fire', 'wind'], weights: [3, 3, 3, 3], party: [1, 2], wildCount: 9,
      hint: '마을 남문 밖 초원. 돌껍질·물방울룡·불꽃랩터·바람익룡이 산다.'
    },
    cave1: {
      id: 'cave1', name: '속삭임 소동굴 1층', sub: 'Lv.15~30', kind: 'cave', w: 48, h: 36, safe: false, lv: [15, 30],
      icon: '🕳', bgBattle: 'assets/bg_canyon.png', spawn: [24.5, 30.5], floor: '#5b4a3c',
      pool: ['earth', 'fire', 'wind', 'water', 'brachio'], weights: [30, 28, 20, 18, 4], party: [2, 3], wildCount: 9,
      hint: '동굴 1층. 어두운 벽 사이로 야생 공룡들이 배회하고 가끔 안개브라키오가 나타난다.'
    },
    cave2: {
      id: 'cave2', name: '속삭임 소동굴 2층', sub: 'Lv.30~45', kind: 'cave', w: 48, h: 36, safe: false, lv: [30, 45],
      icon: '🕳', bgBattle: 'assets/bg_canyon.png', spawn: [24.5, 30.5], floor: '#54443a',
      pool: ['earth', 'fire', 'wind', 'water', 'brachio', 'rex'], weights: [26, 26, 18, 16, 7, 7], party: [2, 3], wildCount: 9,
      hint: '동굴 2층 깊은 곳. 안개브라키오와 태양티라노의 흔적이 늘어난다.'
    },
    crystal: {
      id: 'crystal', name: '깊은 수정 산호 던전', sub: 'Lv.40~85', kind: 'crystal', w: 56, h: 44, safe: false, lv: [40, 85],
      icon: '💠', bgBattle: 'assets/bg_oasis.png', spawn: [28.5, 39.5], floor: '#5b6fa2',
      pool: ['water', 'wind', 'earth', 'fire', 'brachio', 'rex'], weights: [26, 22, 18, 14, 10, 10], party: [3, 4], wildCount: 9,
      hint: '푸른 수정과 산호가 빛나는 깊은 던전. 고순발·고성장 희귀종이 살아간다.'
    },
    raid: {
      id: 'raid', name: '고대 용암·기계 제단', sub: 'Lv.80~140+', kind: 'raid', w: 56, h: 44, safe: false, lv: [80, 140],
      icon: '🌋', bgBattle: 'assets/bg_battle.png', spawn: [28.5, 39.5], floor: '#5a544d',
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

  /* ---------------- 소재 ---------------- */
  const MATS = {
    bone: { id: 'bone', name: '뼈', icon: '🦴' },
    hide: { id: 'hide', name: '가죽', icon: '🟫' },
    stone: { id: 'stone', name: '돌', icon: '🪨' },
    flame: { id: 'flame', name: '불꽃핵', icon: '🔴' },
    aqua: { id: 'aqua', name: '물결정', icon: '🔵' },
    gale: { id: 'gale', name: '바람깃', icon: '🪶' },
    steel: { id: 'steel', name: '강철파편', icon: '⚙️' }
  };
  const MAT_ORDER = ['bone', 'hide', 'stone', 'flame', 'aqua', 'gale', 'steel'];
  const MAX_GRADE = 10;

  /* ---------------- 장비 종류 / 아이템 ---------------- */
  const KINDS = {
    axe: { slot: 'weapon', name: '도끼', icon: '🪓', atk: 1.25, def: 0, spd: 0, hp: 0, desc: '높은 공격력의 근접 무기' },
    spear: { slot: 'weapon', name: '창', icon: '🔱', atk: 1.05, def: 0, spd: 0.12, hp: 0, desc: '공격과 순발의 균형 무기' },
    club: { slot: 'weapon', name: '곤봉', icon: '🏏', atk: 1.12, def: 0.25, spd: 0, hp: 0, desc: '방어도 함께 오르는 둔기' },
    bow: { slot: 'weapon', name: '활', icon: '🏹', atk: 0.9, def: 0, spd: 0.28, hp: 0, desc: '순발력이 크게 오르는 원거리 무기' },
    armor: { slot: 'armor', name: '합갑', icon: '🦺', atk: 0, def: 1.0, spd: 0, hp: 0.5, desc: '몸을 지키는 갑옷 (HP·방어)' },
    helmet: { slot: 'helmet', name: '합투', icon: '⛑️', atk: 0, def: 0.6, spd: 0, hp: 0.2, desc: '머리를 지키는 투구 (방어)' },
    charm: { slot: 'charm', name: '정령석', icon: '🔮', atk: 0, def: 0, spd: 0, hp: 0, desc: '정령 주술이 깃든 부적 (기력 증가)' }
  };
  const SLOT_NAMES = { weapon: '무기', armor: '갑옷', helmet: '투구', charm: '부적' };
  const SLOT_KEYS = ['weapon', 'armor', 'helmet', 'charm'];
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
    { id: 'charm_aurora', slot: 'charm', kind: 'charm', icon: '🌈', name: '오로라 정령석', spell: 'aurora', need: [['flame', 1], ['aqua', 1], ['gale', 1], ['stone', 1]], desc: '불꽃핵+물결정+바람깃+돌 → 속성 반전' }
  ];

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
  const MAX_LV = 80, MAX_PET_LV = 80, MAX_REBIRTH = 6, MAX_PET_RB = 3;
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

  P.D = {
    EL_ORDER, ELS, EL_INDEX, SPECIES, SPECIES_LIST, STARTERS,
    MAPS, MAP_ORDER, PORTALS, MATS, MAT_ORDER, MAX_GRADE,
    KINDS, SLOT_NAMES, SLOT_KEYS, GRADE_ORDER, GRADE_MUL, RECIPES, SPELLS,
    CONS, CONS_ORDER, LASSO_MUL, SHOP_GEAR, SHOP_MATS, BOTS, BOT_MAP,
    MAX_LV, MAX_PET_LV, MAX_REBIRTH, MAX_PET_RB, PARTY_MAX, BOX_MAX, LINEUP_MAX, MAX_ENH, MAX_BONUS_FRUIT,
    DAGUL, RIDE_STAGES, PET_REBIRTH_COST, TITLES, REBIRTH_GIFTS,
    QUEST_TYPES, CONTRIB_MILESTONES, ATTR_PRESETS, STAT_PRESETS,
    EXP_GUIDE: { heroExpNeed: null }
  };
})(window.PRIM = window.PRIM || {});
