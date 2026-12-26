import {
  BatFace,
  CardCode,
  CardDefinition,
  DiceFaceInfo,
  HitFace,
  PitchFace,
} from './types';

// ==========================================
// 1. 3-Stage 12-Sided Dice Definitions
// ==========================================

export const PITCH_DICE_FACES: DiceFaceInfo<PitchFace>[] = [
  {
    code: 'S',
    count: 2,
    label: '스트라이크',
    shortDesc: '스트라이크 +1',
    detailDesc: '스트라이크 카운트가 1 증가합니다. 3스트라이크가 되면 삼진 아웃됩니다.',
  },
  {
    code: 'SM',
    count: 1,
    label: '헛스윙',
    shortDesc: '스트라이크 +1 (폭투 가능)',
    detailDesc: '헛스윙 스트라이크입니다. 주자가 있을 때 공격팀이 폭투(WP) 카드를 사용할 수 있습니다.',
  },
  {
    code: 'F',
    count: 1,
    label: '파울',
    shortDesc: '2S 미만 시 스트라이크 +1',
    detailDesc: '스트라이크가 2 미만이면 1 증가하고, 2스트라이크에서는 카운트가 유지됩니다.',
  },
  {
    code: 'B',
    count: 4,
    label: '볼',
    shortDesc: '볼 +1 (HBP/WP 가능)',
    detailDesc: '볼 카운트가 1 증가합니다. 4볼이면 볼넷으로 출루합니다. 공격팀이 HBP 또는 WP 카드를 사용할 수 있습니다.',
  },
  {
    code: 'C',
    count: 3,
    label: '컨택트',
    shortDesc: '타격 주사위 굴림',
    detailDesc: '타자가 공을 맞혔습니다! 노란색 타격 주사위를 굴려 타구 결과를 결정합니다.',
  },
];

export const BAT_DICE_FACES: DiceFaceInfo<BatFace>[] = [
  {
    code: 'GF',
    count: 1,
    label: '땅볼(포스)',
    shortDesc: '선행 주자 포스 아웃',
    detailDesc: '포스 상황이면 선행 주자 포스 아웃(타자 1루), 포스 상황이 아니면 타자 아웃 및 주자 정지.',
  },
  {
    code: 'G3',
    count: 1,
    label: '땅볼(3루득점)',
    shortDesc: '3루 주자 득점 + GF',
    detailDesc: '2아웃 미만일 때 3루 주자가 먼저 득점한 뒤 남은 주자에 GF(포스 아웃) 규칙을 적용합니다.',
  },
  {
    code: 'GA',
    count: 1,
    label: '진루타 땅볼',
    shortDesc: '전원 1루 진루 + 타자 아웃',
    detailDesc: '타자는 아웃되지만, 3아웃이 아니면 모든 주자가 1베이스씩 진루합니다.',
  },
  {
    code: 'PO',
    count: 1,
    label: '내야 뜬공',
    shortDesc: '타자 아웃, 주자 정지',
    detailDesc: '내야 플라이로 타자가 아웃되고 모든 주자는 제자리에 머뭅니다.',
  },
  {
    code: 'FO',
    count: 1,
    label: '외야 뜬공',
    shortDesc: '타자 아웃, 주자 정지',
    detailDesc: '외야 플라이로 타자가 아웃되고 모든 주자는 제자리에 머뭅니다.',
  },
  {
    code: 'F2',
    count: 1,
    label: '외야 뜬공(2루진루)',
    shortDesc: '2루 주자 진루(3루 득점) + 타자 아웃',
    detailDesc: '타자는 아웃되고, 3아웃이 아니면 2루 주자가 3루로 진루(3루 주자가 있으면 득점)합니다.',
  },
  {
    code: 'F3',
    count: 1,
    label: '희생플라이',
    shortDesc: '3루 주자 득점 + 타자 아웃',
    detailDesc: '타자는 아웃되고, 3아웃이 아니면 3루 주자가 태그업하여 득점합니다.',
  },
  {
    code: 'FA',
    count: 1,
    label: '깊은 뜬공',
    shortDesc: '전원 1루 진루 + 타자 아웃',
    detailDesc: '타자는 아웃되고, 3아웃이 아니면 모든 주자가 태그업하여 1베이스씩 진루합니다.',
  },
  {
    code: 'HT',
    count: 3,
    label: '안타!',
    shortDesc: '안타 주사위 굴림',
    detailDesc: '깨끗한 안타입니다! 파란색 안타 주사위를 굴려 안타 종류와 진루를 결정합니다.',
  },
  {
    code: 'HR',
    count: 1,
    label: '홈런!',
    shortDesc: '전원 득점',
    detailDesc: '담장을 넘기는 홈런! 타자와 모든 주자가 홈을 밟아 득점합니다.',
  },
];

export const HIT_DICE_FACES: DiceFaceInfo<HitFace>[] = [
  {
    code: 'iH',
    count: 1,
    label: '내야 안타',
    shortDesc: '전원 1베이스 진루',
    detailDesc: '빠른 발로 만든 내야 안타! 타자 1루, 모든 주자 1베이스 진루(3루 득점).',
  },
  {
    code: 'L1',
    count: 1,
    label: '좌전 1루타',
    shortDesc: '전원 1베이스 진루',
    detailDesc: '좌익수 앞 안타! 타자 1루, 모든 주자 1베이스 진루(3루 득점).',
  },
  {
    code: 'L2',
    count: 2,
    label: '좌전 2진루타',
    shortDesc: '전원 2베이스 진루',
    detailDesc: '좌측 깊은 단타! 타자 1루, 1루 주자는 3루로, 2·3루 주자는 모두 득점합니다.',
  },
  {
    code: 'C1',
    count: 1,
    label: '중전 1루타',
    shortDesc: '전원 1베이스 진루',
    detailDesc: '중견수 앞 안타! 타자 1루, 모든 주자 1베이스 진루(3루 득점).',
  },
  {
    code: 'C2',
    count: 1,
    label: '중전 2진루타',
    shortDesc: '전원 2베이스 진루',
    detailDesc: '중견수 앞 깊은 단타! 타자 1루, 1루 주자는 3루로, 2·3루 주자는 모두 득점합니다.',
  },
  {
    code: 'R1',
    count: 1,
    label: '우전 1루타',
    shortDesc: '전원 1베이스 진루',
    detailDesc: '우익수 앞 안타! 타자 1루, 모든 주자 1베이스 진루(3루 득점).',
  },
  {
    code: 'R2',
    count: 2,
    label: '우전 2진루타',
    shortDesc: '전원 2베이스 진루',
    detailDesc: '우측 깊은 단타! 타자 1루, 1루 주자는 3루로, 2·3루 주자는 모두 득점합니다.',
  },
  {
    code: 'D2',
    count: 1,
    label: '2루타',
    shortDesc: '타자 2루, 주자 2베이스 진루',
    detailDesc: '깔끔한 2루타! 타자는 2루, 1루 주자는 3루 정지, 2·3루 주자는 득점합니다.',
  },
  {
    code: 'D3',
    count: 1,
    label: '싹쓸이 2루타',
    shortDesc: '타자 2루, 모든 주자 득점',
    detailDesc: '외야를 가르는 장타! 타자는 2루에 안착하고 모든 주자가 홈인합니다.',
  },
  {
    code: 'T3',
    count: 1,
    label: '3루타',
    shortDesc: '타자 3루, 모든 주자 득점',
    detailDesc: '우중간을 가르는 3루타! 타자는 3루까지 질주하고 모든 주자가 득점합니다.',
  },
];

// Expand weighted 12-face arrays for uniform rolling
function expandFaces<T extends string>(defs: DiceFaceInfo<T>[]): T[] {
  const arr: T[] = [];
  for (const def of defs) {
    for (let i = 0; i < def.count; i++) {
      arr.push(def.code);
    }
  }
  return arr;
}

export const PITCH_DIE_POOL: PitchFace[] = expandFaces(PITCH_DICE_FACES); // length 11 (S:2, SM:1, F:1, B:4, C:3)
export const BAT_DIE_POOL: BatFace[] = expandFaces(BAT_DICE_FACES);       // length 12
export const HIT_DIE_POOL: HitFace[] = expandFaces(HIT_DICE_FACES);       // length 12

export const PITCH_FACE_MAP = Object.fromEntries(
  PITCH_DICE_FACES.map((f) => [f.code, f])
) as Record<PitchFace, DiceFaceInfo<PitchFace>>;

export const BAT_FACE_MAP = Object.fromEntries(
  BAT_DICE_FACES.map((f) => [f.code, f])
) as Record<BatFace, DiceFaceInfo<BatFace>>;

export const HIT_FACE_MAP = Object.fromEntries(
  HIT_DICE_FACES.map((f) => [f.code, f])
) as Record<HitFace, DiceFaceInfo<HitFace>>;

// ==========================================
// 2. Lite Deck: 34 Cards (15 Defense / 19 Offense)
// ==========================================

export const CARD_DEFINITIONS: Record<CardCode, CardDefinition> = {
  // --- Defense (15 cards) ---
  CS2: {
    code: 'CS2',
    side: 'defense',
    count: 3,
    name: '2루 도루 저지',
    shortLabel: '2루 저지',
    timing: 'COUNTER_STEAL',
    timingLabel: '상대 SB2 대응',
    summary: '2루 도루(SB2) 저지 → 1아웃',
    description: '공격팀이 2루 도루(SB2)를 시도할 때 즉시 발동하여 도루를 무효화하고 1루 주자를 아웃시킵니다.',
    counterTo: ['SB2'],
    tier: 'lite',
  },
  CS3: {
    code: 'CS3',
    side: 'defense',
    count: 3,
    name: '3루 도루 저지',
    shortLabel: '3루 저지',
    timing: 'COUNTER_STEAL',
    timingLabel: '상대 SB3 대응',
    summary: '3루 도루(SB3) 저지 → 1아웃',
    description: '공격팀이 3루 도루(SB3)를 시도할 때 즉시 발동하여 도루를 무효화하고 2루 주자를 아웃시킵니다.',
    counterTo: ['SB3'],
    tier: 'lite',
  },
  CSH: {
    code: 'CSH',
    side: 'defense',
    count: 1,
    name: '홈스틸 저지',
    shortLabel: '홈 저지',
    timing: 'COUNTER_STEAL',
    timingLabel: '상대 SBH 대응',
    summary: '홈스틸(SBH) 저지 → 1아웃',
    description: '공격팀이 홈스틸(SBH)을 시도할 때 즉시 발동하여 득점을 막고 3루 주자를 태그 아웃시킵니다.',
    counterTo: ['SBH'],
    tier: 'lite',
  },
  GDP: {
    code: 'GDP',
    side: 'defense',
    count: 3,
    name: '병살타',
    shortLabel: '병살타',
    timing: 'POST_BAT_DEFENSE',
    timingLabel: '땅볼 타구 시',
    summary: '1루 주자 + 타자 동시 아웃 (2아웃)',
    description: '2아웃 미만이고 1루에 주자가 있을 때 땅볼(GF/G3/GA)이 나오면 1루 주자와 타자를 동시에 아웃시킵니다.',
    tier: 'lite',
  },
  PO1: {
    code: 'PO1',
    side: 'defense',
    count: 3,
    name: '1루 견제사',
    shortLabel: '1루 견제',
    timing: 'PRE_PITCH_DEFENSE',
    timingLabel: '투구 전',
    summary: '1루 주자 견제 아웃 (POE 대응 가능)',
    description: '투구 전 1루에 주자가 있을 때 사용합니다. 공격팀이 견제 악송구(POE)로 막지 못하면 1루 주자가 아웃됩니다.',
    tier: 'lite',
  },
  PO2: {
    code: 'PO2',
    side: 'defense',
    count: 2,
    name: '2루 견제사',
    shortLabel: '2루 견제',
    timing: 'PRE_PITCH_DEFENSE',
    timingLabel: '투구 전',
    summary: '2루 주자 견제 아웃 (POE 대응 가능)',
    description: '투구 전 2루에 주자가 있을 때 사용합니다. 공격팀이 견제 악송구(POE)로 막지 못하면 2루 주자가 아웃됩니다.',
    tier: 'lite',
  },

  // --- Offense (19 cards) ---
  HBP: {
    code: 'HBP',
    side: 'offense',
    count: 2,
    name: '몸에 맞는 공',
    shortLabel: '사구 출루',
    timing: 'POST_PITCH_OFFENSE',
    timingLabel: '볼(B) 판정 시',
    summary: '타자 즉시 1루 출루 (밀어내기 진루)',
    description: '투구 결과가 볼(B)일 때 발동합니다. 타자가 몸에 맞는 공으로 즉시 1루에 출루하며 포스 주자가 1루씩 진루합니다.',
    tier: 'lite',
  },
  WP: {
    code: 'WP',
    side: 'offense',
    count: 3,
    name: '폭투',
    shortLabel: '폭투 진루',
    timing: 'POST_PITCH_OFFENSE',
    timingLabel: '볼(B)/헛스윙(SM) 시',
    summary: '모든 주자 1베이스 진루 (3루 득점)',
    description: '주자가 있을 때 볼(B) 또는 헛스윙(SM)이 나오면 발동합니다. 볼/스트라이크 카운트는 반영되며 모든 주자가 1베이스 진루합니다.',
    tier: 'lite',
  },
  BK: {
    code: 'BK',
    side: 'offense',
    count: 2,
    name: '보크',
    shortLabel: '보크 진루',
    timing: 'PRE_PITCH_OFFENSE',
    timingLabel: '투구 전',
    summary: '모든 주자 1베이스 안전 진루',
    description: '투구 전 주자가 있을 때 발동합니다. 투수의 보크가 선언되어 모든 주자가 안전하게 1베이스씩 진루(3루 득점)합니다.',
    tier: 'lite',
  },
  POE: {
    code: 'POE',
    side: 'offense',
    count: 2,
    name: '견제 악송구',
    shortLabel: '견제 실책',
    timing: 'COUNTER_PICKOFF',
    timingLabel: '상대 PO1/PO2 대응',
    summary: '견제 무효 + 모든 주자 1베이스 진루',
    description: '수비팀이 견제(PO1/PO2)를 시도할 때 즉시 발동합니다. 견제 아웃을 무효화하고 악송구로 모든 주자가 1베이스 진루합니다.',
    counterTo: ['PO1', 'PO2'],
    tier: 'lite',
  },
  SB2: {
    code: 'SB2',
    side: 'offense',
    count: 5,
    name: '2루 도루',
    shortLabel: '2루 도루',
    timing: 'PRE_PITCH_OFFENSE',
    timingLabel: '투구 전',
    summary: '1루 주자 → 2루 진루 (CS2 대응 가능)',
    description: '투구 전 1루에 주자가 있고 2루가 비어 있을 때 사용합니다. 수비팀이 CS2로 저지하지 못하면 2루 도루에 성공합니다.',
    tier: 'lite',
  },
  SB3: {
    code: 'SB3',
    side: 'offense',
    count: 4,
    name: '3루 도루',
    shortLabel: '3루 도루',
    timing: 'PRE_PITCH_OFFENSE',
    timingLabel: '투구 전',
    summary: '2루 주자 → 3루 진루 (CS3 대응 가능)',
    description: '투구 전 2루에 주자가 있고 3루가 비어 있을 때 사용합니다. 수비팀이 CS3로 저지하지 못하면 3루 도루에 성공합니다.',
    tier: 'lite',
  },
  SBH: {
    code: 'SBH',
    side: 'offense',
    count: 1,
    name: '홈스틸',
    shortLabel: '홈스틸',
    timing: 'PRE_PITCH_OFFENSE',
    timingLabel: '투구 전',
    summary: '3루 주자 → 홈 득점 (CSH 대응 가능)',
    description: '투구 전 3루에 주자가 있을 때 사용합니다. 수비팀이 CSH로 저지하지 못하면 짜릿한 홈스틸로 1점을 얻습니다.',
    tier: 'lite',
  },
};

export const DEFENSE_CARD_LIST: CardDefinition[] = Object.values(CARD_DEFINITIONS).filter(
  (c) => c.side === 'defense'
);

export const OFFENSE_CARD_LIST: CardDefinition[] = Object.values(CARD_DEFINITIONS).filter(
  (c) => c.side === 'offense'
);

export const HAND_SIZE = 4;

export const KBO_TEAMS = [
  'LG TWINS',
  '두산 BEARS',
  '기아 TIGERS',
  '롯데 GIANTS',
  'SSG LANDERS',
  'NC DINOS',
  '한화 EAGLES',
  '삼성 LIONS',
  'KT WIZ',
  '키움 HEROES',
] as const;
