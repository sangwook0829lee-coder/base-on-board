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
    counterTo: ['PO1', 'PO2', 'CO1', 'CO3'],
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

  // ==========================================
  // 3. Intermediate Lite Cards: 30 Cards (18 Defense / 12 Offense)
  // ==========================================

  // --- Intermediate Defense (18 cards) ---
  BD: {
    code: 'BD',
    side: 'defense',
    count: 3,
    name: '번트 수비 성공',
    shortLabel: '번트 수비',
    timing: 'COUNTER_BUNT',
    timingLabel: '번트/스퀴즈 대응',
    summary: '선행 주자 아웃, 타자 1루 세이프',
    description: '공격팀이 희생번트(SB) 또는 스퀴즈(SQ1/SQ2)를 시도할 때 대응합니다. 선행 주자를 아웃시키고 타자만 1루에 출루시킵니다.',
    counterTo: ['SB', 'SQ1', 'SQ2'],
    tier: 'intermediate',
  },
  GBH: {
    code: 'GBH',
    side: 'defense',
    count: 3,
    name: '주자 묶어두기',
    shortLabel: '주자 묶기',
    timing: 'POST_BAT_DEFENSE',
    timingLabel: 'GA 땅볼 시',
    summary: '주자 진루 차단 + 타자만 아웃',
    description: '타격 결과가 GA이고 2루/3루(또는 2+3루)에 주자가 있을 때 발동합니다. 모든 주자의 진루를 막고 타자만 아웃시킵니다.',
    tier: 'intermediate',
  },
  GTP: {
    code: 'GTP',
    side: 'defense',
    count: 1,
    name: '땅볼 삼중살',
    shortLabel: '삼중살',
    timing: 'POST_BAT_DEFENSE',
    timingLabel: '0아웃 GF 시',
    summary: '주자 2명 + 타자 동시 아웃 (즉시 3아웃)',
    description: '0아웃, 주자 1·2루 또는 만루에서 GF가 나왔을 때 발동합니다. 주자 2명과 타자를 모두 잡아 즉시 3아웃으로 이닝을 종료합니다.',
    tier: 'intermediate',
  },
  LDP: {
    code: 'LDP',
    side: 'defense',
    count: 1,
    name: '직선타 병살',
    shortLabel: '직선 병살',
    timing: 'POST_BAT_DEFENSE',
    timingLabel: 'HT 타구 시',
    summary: '안타 주사위 생략, 타자 + 주자 1명 아웃',
    description: '0~1아웃, 주자가 있을 때 타격 결과 HT 직후 발동합니다. 안타 주사위를 생략하고 타자와 선택한 주자 1명을 동시에 아웃시킵니다.',
    tier: 'intermediate',
  },
  A2: {
    code: 'A2',
    side: 'defense',
    count: 2,
    name: '2루 보살',
    shortLabel: '2루 보살',
    timing: 'POST_HIT_DEFENSE',
    timingLabel: 'D2/D3 직후',
    summary: '타자 주자 2루에서 아웃 (기존 주자 유지)',
    description: '안타 결과가 D2 또는 D3일 때 직후 발동합니다. 기존 주자들의 진루·득점은 유지되며 타자 주자만 2루에서 아웃됩니다.',
    tier: 'intermediate',
  },
  A3H: {
    code: 'A3H',
    side: 'defense',
    count: 2,
    name: '3루 보살(안타)',
    shortLabel: '3루 보살',
    timing: 'POST_HIT_DEFENSE',
    timingLabel: 'L2/C2/R2/D2 시',
    summary: '3루로 향한 1루 주자 아웃',
    description: '안타 전 1루에 주자가 있었고 L2/C2/R2/D2가 나왔을 때 발동합니다. 3루까지 달리던 1루 주자를 아웃시킵니다.',
    tier: 'intermediate',
  },
  AHH: {
    code: 'AHH',
    side: 'defense',
    count: 2,
    name: '홈 보살(안타)',
    shortLabel: '홈 보살',
    timing: 'POST_HIT_DEFENSE',
    timingLabel: 'L2/C2/R2 시',
    summary: '홈으로 향한 2루 주자 아웃 (득점 취소)',
    description: '안타 전 2루에 주자가 있었고 L2/C2/R2가 나왔을 때 발동합니다. 홈으로 쇄도하던 2루 주자를 아웃시키고 득점을 취소합니다.',
    tier: 'intermediate',
  },
  A3F: {
    code: 'A3F',
    side: 'defense',
    count: 2,
    name: '3루 보살(희플)',
    shortLabel: '희플 3루보살',
    timing: 'POST_BAT_DEFENSE',
    timingLabel: 'F2/FA 직후',
    summary: '타자 아웃 + 2루 태그업 주자 아웃 (더블 아웃)',
    description: '0~1아웃, 2루에 주자가 있을 때 F2 또는 FA 직후 발동합니다. 3루로 태그업하던 2루 주자를 잡아 더블 아웃을 완성합니다.',
    tier: 'intermediate',
  },
  AHF: {
    code: 'AHF',
    side: 'defense',
    count: 2,
    name: '홈 보살(희플)',
    shortLabel: '희플 홈보살',
    timing: 'POST_BAT_DEFENSE',
    timingLabel: 'F3/FA 직후',
    summary: '타자 아웃 + 3루 태그업 주자 아웃 (득점 취소)',
    description: '0~1아웃, 3루에 주자가 있을 때 F3 또는 FA 직후 발동합니다. 홈으로 태그업하던 3루 주자를 잡아 득점을 막고 더블 아웃을 완성합니다.',
    tier: 'intermediate',
  },

  // --- Intermediate Offense (12 cards) ---
  SB: {
    code: 'SB',
    side: 'offense',
    count: 4,
    name: '희생번트',
    shortLabel: '희생번트',
    timing: 'POST_CONTACT_OFFENSE',
    timingLabel: '컨택트(C) 직후',
    summary: '모든 주자 1루 진루 + 타자 아웃 (BD 대응)',
    description: '0~1아웃, 1루/2루/1+2루 주자 상황에서 컨택트(C) 직후 발동합니다. 타격 주사위를 생략하고 모든 주자가 1루 진루하며 타자는 아웃됩니다.',
    tier: 'intermediate',
  },
  SQ1: {
    code: 'SQ1',
    side: 'offense',
    count: 3,
    name: '스퀴즈 1',
    shortLabel: '스퀴즈1',
    timing: 'POST_CONTACT_OFFENSE',
    timingLabel: '컨택트(C) 직후',
    summary: '3루 득점 + 타 주자 진루 + 타자 아웃',
    description: '0~1아웃, 3루 주자 상황에서 컨택트(C) 직후 발동합니다. 타격 주사위를 생략하고 3루 주자가 득점(타 주자 1루 진루), 타자는 아웃됩니다.',
    tier: 'intermediate',
  },
  SQ2: {
    code: 'SQ2',
    side: 'offense',
    count: 2,
    name: '스퀴즈 2',
    shortLabel: '스퀴즈2',
    timing: 'POST_CONTACT_OFFENSE',
    timingLabel: '컨택트(C) 직후',
    summary: '3루 득점 + 타자 1루 세이프 (전원 진루)',
    description: '0~1아웃, 3루 주자 상황에서 컨택트(C) 직후 발동합니다. 3루 주자가 득점하고 타자도 1루에 세이프(타 주자 1루 진루)됩니다.',
    tier: 'intermediate',
  },
  E: {
    code: 'E',
    side: 'offense',
    count: 2,
    name: '수비 실책',
    shortLabel: '수비 실책',
    timing: 'POST_BAT_OFFENSE_ERROR',
    timingLabel: '타격 아웃/병살 시',
    summary: '아웃 무효, 타자 1루 세이프 + 전원 1루 진루',
    description: '타격 아웃(GF~FA) 또는 수비 GBH/GDP/GTP 직후 발동합니다. 모든 아웃을 무효화하고 타자는 1루 출루, 모든 주자가 1베이스 진루합니다.',
    tier: 'intermediate',
  },
  '1H1E': {
    code: '1H1E',
    side: 'offense',
    count: 1,
    name: '원히트 원에러',
    shortLabel: '원히트 에러',
    timing: 'POST_HIT_OFFENSE',
    timingLabel: '안타 직후 (보살 전)',
    summary: '타자 포함 전원 +1베이스 추가 진루 (보살 차단)',
    description: '안타 주사위 직후 수비 보살보다 먼저 발동합니다. 타자 포함 모든 주자가 1베이스 추가 진루하며, 수비 보살(A2/A3H/AHH)을 차단합니다.',
    tier: 'intermediate',
  },

  // ==========================================
  // 4. Advanced Pro Cards: 16 Cards (7 Defense / 9 Offense)
  // ==========================================

  // --- Pro Defense (7 cards) ---
  IFD: {
    code: 'IFD',
    side: 'defense',
    count: 1,
    name: '내야 뜬공 병살',
    shortLabel: '인필드 병살',
    timing: 'POST_BAT_DEFENSE',
    timingLabel: '0~1아웃 PO 시',
    summary: '1루 주자 + 타자 동시 아웃 (더블플레이)',
    description: '0~1아웃, PO 타구에서 발동합니다. 1루/1+3루에서는 즉시, 1+2루/만루에서는 공격팀이 IFL 토큰을 선언하지 않았을 때 발동해 1루 주자와 타자를 동시 아웃시킵니다.',
    tier: 'advanced',
  },
  CO1: {
    code: 'CO1',
    side: 'defense',
    count: 2,
    name: '1루 견제사(포수)',
    shortLabel: '포수 1루견제',
    timing: 'POST_PITCH_DEFENSE',
    timingLabel: 'S/SM/B 직후',
    summary: '1루 주자 견제 아웃 (POE 대응 가능)',
    description: '투구 결과 S/SM/B 직후 1루에 주자가 있을 때 발동합니다. 공격팀이 견제 악송구(POE)로 막지 못하면 1루 주자가 아웃됩니다.',
    tier: 'advanced',
  },
  CO3: {
    code: 'CO3',
    side: 'defense',
    count: 1,
    name: '3루 견제사(포수)',
    shortLabel: '포수 3루견제',
    timing: 'POST_PITCH_DEFENSE',
    timingLabel: 'S/SM/B 직후',
    summary: '3루 주자 견제 아웃 (POE 대응 가능)',
    description: '투구 결과 S/SM/B 직후 3루에 주자가 있을 때 발동합니다. 공격팀이 견제 악송구(POE)로 막지 못하면 3루 주자가 아웃됩니다.',
    tier: 'advanced',
  },
  FFO: {
    code: 'FFO',
    side: 'defense',
    count: 2,
    name: '파울 플라이 아웃',
    shortLabel: '파울 플라이',
    timing: 'POST_PITCH_DEFENSE',
    timingLabel: '파울(F) 직후',
    summary: '파울 타구 포구 → 타자 아웃',
    description: '투구 결과 파울(F)이 나왔을 때 즉시 발동하여 파울 플라이로 타자를 아웃시킵니다.',
    tier: 'advanced',
  },
  RHB: {
    code: 'RHB',
    side: 'defense',
    count: 1,
    name: '타구 맞은 주자',
    shortLabel: '주자 타구아웃',
    timing: 'POST_BAT_DEFENSE',
    timingLabel: 'GF/GA 땅볼 시',
    summary: '1루/2루 주자 1명 아웃 + 타자 1루 세이프',
    description: 'GF 또는 GA 타구에서 1루 또는 2루 주자가 있을 때 발동합니다(3루 제외). 해당 주자 1명을 아웃시키고 타자는 1루 세이프 처리합니다.',
    tier: 'advanced',
  },

  // --- Pro Offense (9 cards) ---
  HRC: {
    code: 'HRC',
    side: 'offense',
    count: 2,
    name: '중월 홈런',
    shortLabel: '중월 홈런',
    timing: 'POST_HR_OFFENSE',
    timingLabel: '홈런(HR) 직후',
    summary: '수비팀 챌린지 차단 + 홈런 확정',
    description: '고급 Pro 모드에서 타격 결과 HR 직후 발동합니다. 수비팀의 비디오 판독(챌린지)을 완전히 차단하고 홈런을 확정합니다.',
    tier: 'advanced',
  },
  HNR: {
    code: 'HNR',
    side: 'offense',
    count: 2,
    name: '히트 앤드 런',
    shortLabel: '히트앤드런',
    timing: 'PRE_PITCH_OFFENSE',
    timingLabel: '투구 전 (1/1+2루)',
    summary: '투구 생략(C 확정) + 타격 특수 규칙 적용',
    description: '주자 1루 또는 1+2루에서 투구 전 발동합니다. 투구 생략 후 바로 타격하며 GF/G3→GA(GDP 불가), FO/PO→병살, F2/F3/FA→진루불가, HT→주자 +1루 추가 진루가 적용됩니다.',
    tier: 'advanced',
  },
  RNH: {
    code: 'RNH',
    side: 'offense',
    count: 1,
    name: '런 앤드 히트',
    shortLabel: '런앤드히트',
    timing: 'PRE_PITCH_OFFENSE',
    timingLabel: '3볼 (1/1+2루)',
    summary: '3볼 작전: S/SM→도루, B→볼넷, F→복귀, C→HNR',
    description: '3볼, 주자 1루 또는 1+2루에서 투구 전 발동합니다. S/SM은 도루(CS 대응 가능), B는 볼넷, F는 카드 손패 복귀, C는 히트앤드런 타격 규칙이 적용됩니다.',
    tier: 'advanced',
  },
  SNO: {
    code: 'SNO',
    side: 'offense',
    count: 2,
    name: '스트라이크아웃 낫아웃',
    shortLabel: '낫아웃 출루',
    timing: 'POST_PITCH_OFFENSE',
    timingLabel: '2S 헛스윙(SM) 시',
    summary: '삼진 무효! 타자 1루 세이프 + 주자 1루 진루',
    description: '2스트라이크에서 헛스윙(SM)이 나왔을 때 1루가 비어 있거나 2아웃이면 발동합니다. 타자가 1루로 출루하고 기존 주자가 1베이스 진루합니다.',
    tier: 'advanced',
  },
  CIB: {
    code: 'CIB',
    side: 'offense',
    count: 1,
    name: '포수의 타격 방해',
    shortLabel: '타격 방해',
    timing: 'POST_PITCH_OFFENSE',
    timingLabel: '헛스윙(SM) 직후',
    summary: '타자 1루 출루 + 모든 주자 1루 진루',
    description: '투구 결과 헛스윙(SM) 직후(2스트라이크 포함) 발동합니다. 포수의 타격 방해가 선언되어 타자가 1루에 출루하고 모든 주자가 1베이스 진루합니다.',
    tier: 'advanced',
  },
  IOB: {
    code: 'IOB',
    side: 'offense',
    count: 1,
    name: '야수의 주루 방해',
    shortLabel: '주루 방해',
    timing: 'POST_BAT_OFFENSE_ERROR',
    timingLabel: 'GF/GA/PO 시',
    summary: '아웃 무효, 타자 1루 세이프 + 전원 1루 진루',
    description: '주자가 있을 때 GF, GA, PO 타구 직후 발동합니다. 야수의 주루 방해가 선언되어 아웃이 무효화되고 타자 1루 출루 및 모든 주자가 1베이스 진루합니다.',
    tier: 'advanced',
  },
};

export const DEFENSE_CARD_LIST: CardDefinition[] = Object.values(CARD_DEFINITIONS).filter(
  (c) => c.side === 'defense'
);

export const OFFENSE_CARD_LIST: CardDefinition[] = Object.values(CARD_DEFINITIONS).filter(
  (c) => c.side === 'offense'
);

export const LITE_DEFENSE_CARDS = DEFENSE_CARD_LIST.filter((c) => c.tier === 'lite');
export const LITE_OFFENSE_CARDS = OFFENSE_CARD_LIST.filter((c) => c.tier === 'lite');
export const INTERMEDIATE_DEFENSE_CARDS = DEFENSE_CARD_LIST.filter((c) => c.tier === 'intermediate');
export const INTERMEDIATE_OFFENSE_CARDS = OFFENSE_CARD_LIST.filter((c) => c.tier === 'intermediate');
export const PRO_DEFENSE_CARDS = DEFENSE_CARD_LIST.filter((c) => c.tier === 'advanced');
export const PRO_OFFENSE_CARDS = OFFENSE_CARD_LIST.filter((c) => c.tier === 'advanced');

export const HAND_SIZE = 4;

export function getDefaultChallenges(innings: 3 | 5 | 7 | 9): number {
  if (innings <= 3) return 1;
  if (innings <= 5) return 2;
  return 3;
}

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
