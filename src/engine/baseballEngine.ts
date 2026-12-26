import {
  BAT_DIE_POOL,
  BAT_FACE_MAP,
  CARD_DEFINITIONS,
  HAND_SIZE,
  HIT_DIE_POOL,
  HIT_FACE_MAP,
  PITCH_DIE_POOL,
  PITCH_FACE_MAP,
} from './gameData';
import { createDeck, discardHand, drawCards, playAndRefillCard } from './deckUtils';
import {
  BasesState,
  BatFace,
  CardInstance,
  CardSide,
  GameConfig,
  GameState,
  HitFace,
  PitchFace,
  PlayerControl,
  TeamSide,
} from './types';

// ==========================================
// Helper Queries (Pure)
// ==========================================

export function getOffenseTeam(state: GameState): TeamSide {
  return state.half === 'top' ? 'away' : 'home';
}

export function getDefenseTeam(state: GameState): TeamSide {
  return state.half === 'top' ? 'home' : 'away';
}

export function getTeamControl(state: GameState, team: TeamSide): PlayerControl {
  return team === 'away' ? state.awayControl : state.homeControl;
}

export function getTeamName(state: GameState, team: TeamSide): string {
  return team === 'away' ? state.awayTeamName : state.homeTeamName;
}

export function getHumanTeam(state: GameState): TeamSide {
  return state.awayControl === 'human' ? 'away' : 'home';
}

export function getHumanRole(state: GameState): CardSide {
  return getOffenseTeam(state) === getHumanTeam(state) ? 'offense' : 'defense';
}

export function getHumanHand(state: GameState): CardInstance[] {
  return getHumanRole(state) === 'offense' ? state.offenseHand : state.defenseHand;
}

export function hasAnyRunner(bases: BasesState): boolean {
  return bases.first || bases.second || bases.third;
}

/**
 * Which side (offense or defense) is currently expected to act in the current phase?
 */
export function getActiveSide(state: GameState): CardSide | null {
  switch (state.phase) {
    case 'PRE_PITCH_OFFENSE':
    case 'COUNTER_PICKOFF':
    case 'POST_PITCH_OFFENSE':
    case 'AWAIT_BAT':
    case 'AWAIT_HIT':
      return 'offense';
    case 'PRE_PITCH_DEFENSE':
    case 'COUNTER_STEAL':
    case 'AWAIT_PITCH':
    case 'POST_BAT_DEFENSE':
      return 'defense';
    default:
      return null;
  }
}

export function getActiveTeam(state: GameState): TeamSide | null {
  const side = getActiveSide(state);
  if (!side) return null;
  return side === 'offense' ? getOffenseTeam(state) : getDefenseTeam(state);
}

export function isHumanTurn(state: GameState): boolean {
  const activeTeam = getActiveTeam(state);
  if (!activeTeam) return false;
  return getTeamControl(state, activeTeam) === 'human';
}

export function isCardPlayable(
  state: GameState,
  card: CardInstance,
  cardOwnerSide: CardSide
): boolean {
  const activeSide = getActiveSide(state);
  if (activeSide !== cardOwnerSide) return false;

  const { bases, phase, pendingPitch, pendingBat, pendingCard, outs, strikes } = state;

  switch (phase) {
    case 'PRE_PITCH_OFFENSE':
      if (card.code === 'SB2') return bases.first && !bases.second;
      if (card.code === 'SB3') return bases.second && !bases.third;
      if (card.code === 'SBH') return bases.third;
      if (card.code === 'BK') return hasAnyRunner(bases);
      return false;

    case 'PRE_PITCH_DEFENSE':
      if (card.code === 'PO1') return bases.first;
      if (card.code === 'PO2') return bases.second;
      return false;

    case 'COUNTER_STEAL':
      if (!pendingCard) return false;
      if (card.code === 'CS2') return pendingCard.card.code === 'SB2';
      if (card.code === 'CS3') return pendingCard.card.code === 'SB3';
      if (card.code === 'CSH') return pendingCard.card.code === 'SBH';
      return false;

    case 'COUNTER_PICKOFF':
      if (!pendingCard) return false;
      if (card.code === 'POE') {
        return pendingCard.card.code === 'PO1' || pendingCard.card.code === 'PO2';
      }
      return false;

    case 'POST_PITCH_OFFENSE':
      if (card.code === 'HBP') return pendingPitch === 'B';
      if (card.code === 'WP') {
        if (!hasAnyRunner(bases)) return false;
        if (pendingPitch === 'B') return true;
        if (pendingPitch === 'SM') {
          // Avoid wasting WP on a 2-out, 2-strike swinging strikeout
          return !(outs === 2 && strikes === 2);
        }
        return false;
      }
      return false;

    case 'POST_BAT_DEFENSE':
      if (card.code === 'GDP') {
        return (
          (pendingBat === 'GF' || pendingBat === 'G3' || pendingBat === 'GA') &&
          outs < 2 &&
          bases.first
        );
      }
      return false;

    default:
      return false;
  }
}

export function getPlayableCards(state: GameState, side: CardSide): CardInstance[] {
  const hand = side === 'offense' ? state.offenseHand : state.defenseHand;
  return hand.filter((card) => isCardPlayable(state, card, side));
}

// ==========================================
// Random Dice Rollers
// ==========================================

export function rollPitchDie(): PitchFace {
  return PITCH_DIE_POOL[Math.floor(Math.random() * PITCH_DIE_POOL.length)];
}

export function rollBatDie(): BatFace {
  return BAT_DIE_POOL[Math.floor(Math.random() * BAT_DIE_POOL.length)];
}

export function rollHitDie(): HitFace {
  return HIT_DIE_POOL[Math.floor(Math.random() * HIT_DIE_POOL.length)];
}

// ==========================================
// Scoring & Base Running Helpers
// ==========================================

function emptyBases(): BasesState {
  return { first: false, second: false, third: false };
}

function addRuns(state: GameState, runs: number): GameState {
  if (runs <= 0) return state;

  const batting = getOffenseTeam(state);
  const idx = state.inning - 1;
  const awayInnings = [...state.inningScores.away];
  const homeInnings = [...state.inningScores.home];

  let awayScore = state.awayScore;
  let homeScore = state.homeScore;

  if (batting === 'away') {
    awayScore += runs;
    awayInnings[idx] = (awayInnings[idx] ?? 0) + runs;
  } else {
    homeScore += runs;
    homeInnings[idx] = (homeInnings[idx] ?? 0) + runs;
  }

  let next: GameState = {
    ...state,
    awayScore,
    homeScore,
    inningScores: { away: awayInnings, home: homeInnings },
  };

  // Walk-off check: Bottom of final or extra inning, Home takes the lead!
  if (
    state.half === 'bottom' &&
    state.inning >= state.config.innings &&
    homeScore > awayScore
  ) {
    next = {
      ...next,
      phase: 'GAME_OVER',
      winner: 'home',
      walkOff: true,
      pendingPitch: null,
      pendingBat: null,
      pendingCard: null,
    };
  }

  return next;
}

/** Advance all existing runners by 1 base (3B scores). Batter is NOT placed. */
function advanceAllRunnersOne(bases: BasesState): { bases: BasesState; runs: number } {
  const runs = bases.third ? 1 : 0;
  return {
    bases: {
      first: false,
      second: bases.first,
      third: bases.second,
    },
    runs,
  };
}

/** Walk or HBP: batter to 1B, only forced runners advance. */
function applyWalkOrHBP(bases: BasesState): { bases: BasesState; runs: number } {
  let runs = 0;
  let first = true;
  let second = bases.second;
  let third = bases.third;

  if (bases.first) {
    if (bases.second) {
      if (bases.third) {
        runs += 1;
      }
      third = true;
    }
    second = true;
  }

  return { bases: { first, second, third }, runs };
}

/** GF: Force out lead forced runner (batter to 1B); if no force, batter out & runners hold. */
function applyGroundForce(bases: BasesState): {
  bases: BasesState;
  detail: string;
} {
  if (!bases.first) {
    return {
      bases: { ...bases },
      detail: '땅볼 타자 아웃! (주자 정지)',
    };
  }

  // Force exists because 1B is occupied
  if (bases.second && bases.third) {
    // Bases loaded -> 3B forced out at home
    return {
      bases: { first: true, second: true, third: true },
      detail: '만루 땅볼! 홈에서 포스 아웃 (타자 1루 출루)',
    };
  }
  if (bases.second) {
    // 1B & 2B -> 2B forced out at 3B
    return {
      bases: { first: true, second: true, third: bases.third },
      detail: '땅볼! 3루에서 선행 주자 포스 아웃 (타자 1루)',
    };
  }
  // 1B only or 1B & 3B -> 1B forced out at 2B, 3B holds
  return {
    bases: { first: true, second: false, third: bases.third },
    detail: '땅볼! 2루에서 선행 주자 포스 아웃 (타자 1루)',
  };
}

/** Handle recording outs and checking for 3-out half-inning end or game end. */
function finalizeOuts(state: GameState, addedOuts: number, logMessage: string): GameState {
  if (state.phase === 'GAME_OVER') {
    return { ...state, logMessage };
  }

  const totalOuts = Math.min(3, state.outs + addedOuts);
  if (totalOuts < 3) {
    return {
      ...state,
      outs: totalOuts,
      pendingPitch: null,
      pendingBat: null,
      pendingCard: null,
      phase: 'PRE_PITCH_OFFENSE',
      logMessage,
    };
  }

  // 3 outs! Discard remaining hands
  const offenseDeck = discardHand(state.offenseHand, state.offenseDeck);
  const defenseDeck = discardHand(state.defenseHand, state.defenseDeck);

  const baseState: GameState = {
    ...state,
    outs: 3,
    balls: 0,
    strikes: 0,
    bases: emptyBases(),
    offenseDeck,
    defenseDeck,
    offenseHand: [],
    defenseHand: [],
    pendingPitch: null,
    pendingBat: null,
    pendingCard: null,
  };

  // Check if game is over
  const isFinalOrExtra = state.inning >= state.config.innings;
  if (state.half === 'top' && isFinalOrExtra && state.homeScore > state.awayScore) {
    return {
      ...baseState,
      phase: 'GAME_OVER',
      winner: 'home',
      logMessage: `${logMessage} — 경기 종료! ${state.homeTeamName} 승리!`,
    };
  }

  if (state.half === 'bottom' && isFinalOrExtra) {
    if (state.homeScore !== state.awayScore) {
      const winner: TeamSide = state.homeScore > state.awayScore ? 'home' : 'away';
      const winName = winner === 'home' ? state.homeTeamName : state.awayTeamName;
      return {
        ...baseState,
        phase: 'GAME_OVER',
        winner,
        logMessage: `${logMessage} — 경기 종료! ${winName} 승리!`,
      };
    }
    if (!state.config.extraInnings) {
      return {
        ...baseState,
        phase: 'GAME_OVER',
        winner: 'draw',
        logMessage: `${logMessage} — 경기 종료! 무승부!`,
      };
    }
  }

  return {
    ...baseState,
    phase: 'HALF_INNING_OVER',
    logMessage: `${logMessage} — 3아웃! 공수 교대`,
  };
}

// ==========================================
// Game Initialization & Half-Inning Transition
// ==========================================

export function createInitialGameState(config: GameConfig): GameState {
  let playerIsAway: boolean;
  if (config.firstAttack === 'first') {
    playerIsAway = true;
  } else if (config.firstAttack === 'second') {
    playerIsAway = false;
  } else {
    playerIsAway = Math.random() < 0.5;
  }

  const awayTeamName = playerIsAway ? config.playerTeamName : config.aiTeamName;
  const homeTeamName = playerIsAway ? config.aiTeamName : config.playerTeamName;
  const awayControl: PlayerControl = playerIsAway ? 'human' : 'ai';
  const homeControl: PlayerControl = playerIsAway ? 'ai' : 'human';

  const rawOffenseDeck = createDeck('offense');
  const rawDefenseDeck = createDeck('defense');

  const offDraw = drawCards(rawOffenseDeck, HAND_SIZE);
  const defDraw = drawCards(rawDefenseDeck, HAND_SIZE);

  const awayInnings: (number | null)[] = Array(config.innings).fill(null);
  const homeInnings: (number | null)[] = Array(config.innings).fill(null);
  awayInnings[0] = 0;

  return {
    config,
    awayTeamName,
    homeTeamName,
    awayControl,
    homeControl,

    inning: 1,
    half: 'top',
    balls: 0,
    strikes: 0,
    outs: 0,
    bases: emptyBases(),

    awayScore: 0,
    homeScore: 0,
    inningScores: {
      away: awayInnings,
      home: homeInnings,
    },

    offenseDeck: offDraw.deck,
    defenseDeck: defDraw.deck,
    offenseHand: offDraw.drawn,
    defenseHand: defDraw.drawn,

    phase: 'PRE_PITCH_OFFENSE',
    pendingPitch: null,
    pendingBat: null,
    pendingCard: null,
    lastDice: null,

    logMessage: `경기 시작! 1회 초 ${awayTeamName}의 공격입니다.`,
    winner: null,
    walkOff: false,
  };
}

export function startNextHalfInning(state: GameState): GameState {
  if (state.phase !== 'HALF_INNING_OVER') return state;

  const nextHalf = state.half === 'top' ? 'bottom' : 'top';
  const nextInning = state.half === 'top' ? state.inning : state.inning + 1;

  const awayInnings = [...state.inningScores.away];
  const homeInnings = [...state.inningScores.home];
  const idx = nextInning - 1;

  while (awayInnings.length <= idx) awayInnings.push(null);
  while (homeInnings.length <= idx) homeInnings.push(null);

  if (nextHalf === 'top') {
    awayInnings[idx] = 0;
  } else {
    homeInnings[idx] = 0;
  }

  const offDraw = drawCards(state.offenseDeck, HAND_SIZE);
  const defDraw = drawCards(state.defenseDeck, HAND_SIZE);

  const battingTeamName = nextHalf === 'top' ? state.awayTeamName : state.homeTeamName;
  const halfLabel = nextHalf === 'top' ? '초' : '말';

  return {
    ...state,
    inning: nextInning,
    half: nextHalf,
    balls: 0,
    strikes: 0,
    outs: 0,
    bases: emptyBases(),
    inningScores: { away: awayInnings, home: homeInnings },
    offenseDeck: offDraw.deck,
    defenseDeck: defDraw.deck,
    offenseHand: offDraw.drawn,
    defenseHand: defDraw.drawn,
    phase: 'PRE_PITCH_OFFENSE',
    lastDice: null,
    pendingPitch: null,
    pendingBat: null,
    pendingCard: null,
    logMessage: `${nextInning}회 ${halfLabel} ${battingTeamName}의 공격! 새 손패 4장을 받았습니다.`,
  };
}

// ==========================================
// Phase Actions (Pass / Play Card / Dice Rolls)
// ==========================================

export function passCurrentPhase(state: GameState): GameState {
  switch (state.phase) {
    case 'PRE_PITCH_OFFENSE':
      return {
        ...state,
        phase: 'PRE_PITCH_DEFENSE',
      };

    case 'PRE_PITCH_DEFENSE':
      return {
        ...state,
        phase: 'AWAIT_PITCH',
      };

    case 'COUNTER_STEAL':
      return resolveStealSuccess(state);

    case 'COUNTER_PICKOFF':
      return resolvePickoffSuccess(state);

    case 'POST_PITCH_OFFENSE':
      return resolvePendingPitch(state);

    case 'POST_BAT_DEFENSE':
      return resolvePendingBat(state);

    default:
      return state;
  }
}

export function playCard(state: GameState, cardUid: string, side: CardSide): GameState {
  const hand = side === 'offense' ? state.offenseHand : state.defenseHand;
  const card = hand.find((c) => c.uid === cardUid);
  if (!card || !isCardPlayable(state, card, side)) {
    return state;
  }

  // Consume card & immediately refill 1 card
  const refill = playAndRefillCard(
    hand,
    side === 'offense' ? state.offenseDeck : state.defenseDeck,
    cardUid
  );
  if (!refill.playedCard) return state;

  let next: GameState = {
    ...state,
    offenseHand: side === 'offense' ? refill.hand : state.offenseHand,
    offenseDeck: side === 'offense' ? refill.deck : state.offenseDeck,
    defenseHand: side === 'defense' ? refill.hand : state.defenseHand,
    defenseDeck: side === 'defense' ? refill.deck : state.defenseDeck,
  };

  const def = CARD_DEFINITIONS[card.code];
  const actorTeam = side === 'offense' ? getOffenseTeam(state) : getDefenseTeam(state);

  switch (card.code) {
    // --- Pre-pitch Offense ---
    case 'BK': {
      const adv = advanceAllRunnersOne(next.bases);
      next = { ...next, bases: adv.bases };
      next = addRuns(next, adv.runs);
      const runText = adv.runs > 0 ? ` (${adv.runs}득점!)` : '';
      return {
        ...next,
        phase: next.phase === 'GAME_OVER' ? 'GAME_OVER' : 'PRE_PITCH_OFFENSE',
        logMessage:
          next.phase === 'GAME_OVER'
            ? `보크(BK)! 끝내기 득점! ${next.homeTeamName} 승리!`
            : `보크(BK) 선언! 모든 주자 1베이스 진루${runText}`,
      };
    }

    case 'SB2':
    case 'SB3':
    case 'SBH': {
      return {
        ...next,
        pendingCard: { card: refill.playedCard, actor: actorTeam },
        phase: 'COUNTER_STEAL',
        logMessage: `${def.name}(${card.code}) 시도! 수비팀 대응 확인 중...`,
      };
    }

    // --- Pre-pitch Defense ---
    case 'PO1':
    case 'PO2': {
      return {
        ...next,
        pendingCard: { card: refill.playedCard, actor: actorTeam },
        phase: 'COUNTER_PICKOFF',
        logMessage: `${def.name}(${card.code}) 시도! 공격팀 대응 확인 중...`,
      };
    }

    // --- Counter Steal (Defense) ---
    case 'CS2':
    case 'CS3':
    case 'CSH': {
      const bases = { ...next.bases };
      if (card.code === 'CS2') bases.first = false;
      if (card.code === 'CS3') bases.second = false;
      if (card.code === 'CSH') bases.third = false;
      next = { ...next, bases, pendingCard: null };
      return finalizeOuts(next, 1, `${def.name}(${card.code}) 성공! 주자 아웃!`);
    }

    // --- Counter Pickoff (Offense) ---
    case 'POE': {
      const adv = advanceAllRunnersOne(next.bases);
      next = { ...next, bases: adv.bases, pendingCard: null };
      next = addRuns(next, adv.runs);
      const runText = adv.runs > 0 ? ` (${adv.runs}득점!)` : '';
      return {
        ...next,
        phase: next.phase === 'GAME_OVER' ? 'GAME_OVER' : 'PRE_PITCH_DEFENSE',
        logMessage:
          next.phase === 'GAME_OVER'
            ? `견제 악송구(POE)! 끝내기 득점! ${next.homeTeamName} 승리!`
            : `견제 악송구(POE)! 견제 무효, 모든 주자 1베이스 진루${runText}`,
      };
    }

    // --- Post-pitch Offense ---
    case 'HBP': {
      const res = applyWalkOrHBP(next.bases);
      next = {
        ...next,
        bases: res.bases,
        balls: 0,
        strikes: 0,
        pendingPitch: null,
      };
      next = addRuns(next, res.runs);
      const runText = res.runs > 0 ? ` (밀어내기 ${res.runs}득점!)` : '';
      return {
        ...next,
        phase: next.phase === 'GAME_OVER' ? 'GAME_OVER' : 'PRE_PITCH_OFFENSE',
        logMessage:
          next.phase === 'GAME_OVER'
            ? `몸에 맞는 공(HBP)! 끝내기 밀어내기! ${next.homeTeamName} 승리!`
            : `몸에 맞는 공(HBP)! 타자 1루 출루${runText}`,
      };
    }

    case 'WP': {
      const adv = advanceAllRunnersOne(next.bases);
      next = { ...next, bases: adv.bases };
      next = addRuns(next, adv.runs);
      if (next.phase === 'GAME_OVER') {
        return {
          ...next,
          pendingPitch: null,
          logMessage: `폭투(WP)! 끝내기 득점! ${next.homeTeamName} 승리!`,
        };
      }
      const runText = adv.runs > 0 ? ` (${adv.runs}득점!)` : '';
      const resolved = resolvePendingPitch(next);
      return {
        ...resolved,
        logMessage: `폭투(WP)로 주자 진루${runText} / ${resolved.logMessage}`,
      };
    }

    // --- Post-bat Defense ---
    case 'GDP': {
      const isG3 = next.pendingBat === 'G3';
      const bases = { ...next.bases, first: false };
      let runs = 0;

      // On G3 with 0 outs (so GDP makes 2 outs, not 3rd out), 3B runner scores
      if (isG3 && next.outs === 0 && bases.third) {
        bases.third = false;
        runs = 1;
      }

      next = {
        ...next,
        bases,
        balls: 0,
        strikes: 0,
        pendingBat: null,
      };
      if (runs > 0) {
        next = addRuns(next, runs);
      }
      const runText = runs > 0 ? ' (3루 주자 득점)' : '';
      return finalizeOuts(next, 2, `병살타(GDP) 완성! 2아웃!${runText}`);
    }

    default:
      return state;
  }
}

function resolveStealSuccess(state: GameState): GameState {
  const code = state.pendingCard?.card.code;
  const bases = { ...state.bases };
  let runs = 0;
  let label = '도루';

  if (code === 'SB2') {
    bases.first = false;
    bases.second = true;
    label = '2루 도루(SB2)';
  } else if (code === 'SB3') {
    bases.second = false;
    bases.third = true;
    label = '3루 도루(SB3)';
  } else if (code === 'SBH') {
    bases.third = false;
    runs = 1;
    label = '홈스틸(SBH)';
  }

  let next: GameState = {
    ...state,
    bases,
    pendingCard: null,
  };
  next = addRuns(next, runs);

  return {
    ...next,
    phase: next.phase === 'GAME_OVER' ? 'GAME_OVER' : 'PRE_PITCH_OFFENSE',
    logMessage:
      next.phase === 'GAME_OVER'
        ? `짜릿한 끝내기 홈스틸! ${next.homeTeamName} 승리!`
        : `${label} 성공!${runs > 0 ? ' 1득점!' : ''}`,
  };
}

function resolvePickoffSuccess(state: GameState): GameState {
  const code = state.pendingCard?.card.code;
  const bases = { ...state.bases };
  let label = '견제사';

  if (code === 'PO1') {
    bases.first = false;
    label = '1루 견제사(PO1)';
  } else if (code === 'PO2') {
    bases.second = false;
    label = '2루 견제사(PO2)';
  }

  const next: GameState = {
    ...state,
    bases,
    pendingCard: null,
  };

  return finalizeOuts(next, 1, `${label} 성공! 주자 아웃!`);
}

// ==========================================
// Dice Roll Application
// ==========================================

export function applyPitchRoll(state: GameState, face: PitchFace): GameState {
  const info = PITCH_FACE_MAP[face];
  const withDice: GameState = {
    ...state,
    pendingPitch: face,
    lastDice: { kind: 'pitch', face, label: info.label },
  };

  if (face === 'C') {
    return {
      ...withDice,
      pendingPitch: null,
      phase: 'AWAIT_BAT',
      logMessage: '컨택트(C)! 타격 주사위를 굴립니다.',
    };
  }

  // If B or SM, give offense an opportunity for HBP / WP
  if (face === 'B' || face === 'SM') {
    return {
      ...withDice,
      phase: 'POST_PITCH_OFFENSE',
      logMessage: `투구 결과: ${info.label}(${face})`,
    };
  }

  // S or F resolve immediately
  return resolvePendingPitch(withDice);
}

function resolvePendingPitch(state: GameState): GameState {
  const face = state.pendingPitch;
  if (!face) return { ...state, phase: 'PRE_PITCH_OFFENSE' };

  if (face === 'S' || face === 'SM') {
    const nextStrikes = state.strikes + 1;
    if (nextStrikes >= 3) {
      const next = { ...state, balls: 0, strikes: 0, pendingPitch: null };
      const label = face === 'SM' ? '헛스윙 삼진 아웃!' : '루킹 삼진 아웃!';
      return finalizeOuts(next, 1, label);
    }
    return {
      ...state,
      strikes: nextStrikes,
      pendingPitch: null,
      phase: 'PRE_PITCH_OFFENSE',
      logMessage: `${PITCH_FACE_MAP[face].label}(${face})! 카운트 ${state.balls}B-${nextStrikes}S`,
    };
  }

  if (face === 'F') {
    const nextStrikes = state.strikes < 2 ? state.strikes + 1 : 2;
    return {
      ...state,
      strikes: nextStrikes,
      pendingPitch: null,
      phase: 'PRE_PITCH_OFFENSE',
      logMessage: `파울(F)! 카운트 ${state.balls}B-${nextStrikes}S`,
    };
  }

  if (face === 'B') {
    const nextBalls = state.balls + 1;
    if (nextBalls >= 4) {
      const walk = applyWalkOrHBP(state.bases);
      let next: GameState = {
        ...state,
        balls: 0,
        strikes: 0,
        bases: walk.bases,
        pendingPitch: null,
      };
      next = addRuns(next, walk.runs);
      const runText = walk.runs > 0 ? ` (밀어내기 ${walk.runs}득점!)` : '';
      return {
        ...next,
        phase: next.phase === 'GAME_OVER' ? 'GAME_OVER' : 'PRE_PITCH_OFFENSE',
        logMessage:
          next.phase === 'GAME_OVER'
            ? `끝내기 밀어내기 볼넷! ${next.homeTeamName} 승리!`
            : `볼넷(BB)! 타자 1루 출루${runText}`,
      };
    }
    return {
      ...state,
      balls: nextBalls,
      pendingPitch: null,
      phase: 'PRE_PITCH_OFFENSE',
      logMessage: `볼(B)! 카운트 ${nextBalls}B-${state.strikes}S`,
    };
  }

  return { ...state, pendingPitch: null, phase: 'PRE_PITCH_OFFENSE' };
}

export function applyBatRoll(state: GameState, face: BatFace): GameState {
  const info = BAT_FACE_MAP[face];
  const withDice: GameState = {
    ...state,
    pendingBat: face,
    lastDice: { kind: 'bat', face, label: info.label },
  };

  if (face === 'HT') {
    return {
      ...withDice,
      pendingBat: null,
      phase: 'AWAIT_HIT',
      logMessage: '안타(HT)! 파란색 안타 주사위를 굴립니다.',
    };
  }

  if (face === 'HR') {
    const runners =
      (state.bases.first ? 1 : 0) +
      (state.bases.second ? 1 : 0) +
      (state.bases.third ? 1 : 0);
    const totalRuns = runners + 1;
    let next: GameState = {
      ...withDice,
      balls: 0,
      strikes: 0,
      bases: emptyBases(),
      pendingBat: null,
    };
    next = addRuns(next, totalRuns);
    const hrLabel =
      totalRuns === 4
        ? '만루 홈런!'
        : totalRuns === 3
        ? '쓰리런 홈런!'
        : totalRuns === 2
        ? '투런 홈런!'
        : '솔로 홈런!';
    return {
      ...next,
      phase: next.phase === 'GAME_OVER' ? 'GAME_OVER' : 'PRE_PITCH_OFFENSE',
      logMessage:
        next.phase === 'GAME_OVER'
          ? `끝내기 ${hrLabel} ${next.homeTeamName} 승리!`
          : `${hrLabel} (${totalRuns}득점!)`,
    };
  }

  // Groundballs (GF, G3, GA): give defense a chance for GDP if outs < 2 and runner on 1B
  if ((face === 'GF' || face === 'G3' || face === 'GA') && state.outs < 2 && state.bases.first) {
    return {
      ...withDice,
      phase: 'POST_BAT_DEFENSE',
      logMessage: `타격 결과: ${info.label}(${face}) — 수비 카드 확인 중`,
    };
  }

  return resolvePendingBat(withDice);
}

function resolvePendingBat(state: GameState): GameState {
  const face = state.pendingBat;
  if (!face) return { ...state, phase: 'PRE_PITCH_OFFENSE' };

  const willBeThirdOut = state.outs + 1 >= 3;
  let next: GameState = {
    ...state,
    balls: 0,
    strikes: 0,
    pendingBat: null,
  };

  switch (face) {
    case 'GF': {
      if (willBeThirdOut) {
        return finalizeOuts(next, 1, '땅볼(GF) 아웃!');
      }
      const gf = applyGroundForce(next.bases);
      next = { ...next, bases: gf.bases };
      return finalizeOuts(next, 1, gf.detail);
    }

    case 'G3': {
      if (willBeThirdOut) {
        return finalizeOuts(next, 1, '땅볼(G3) 아웃! (3아웃으로 득점 무효)');
      }
      let runs = 0;
      const basesBeforeGF = { ...next.bases };
      if (basesBeforeGF.third) {
        basesBeforeGF.third = false;
        runs = 1;
      }
      const gf = applyGroundForce(basesBeforeGF);
      next = { ...next, bases: gf.bases };
      next = addRuns(next, runs);
      const runText = runs > 0 ? '3루 주자 득점! ' : '';
      if (next.phase === 'GAME_OVER') {
        return {
          ...next,
          logMessage: `끝내기 땅볼 타점(G3)! ${next.homeTeamName} 승리!`,
        };
      }
      return finalizeOuts(next, 1, `${runText}${gf.detail}`);
    }

    case 'GA': {
      if (willBeThirdOut) {
        return finalizeOuts(next, 1, '땅볼(GA) 아웃!');
      }
      const adv = advanceAllRunnersOne(next.bases);
      next = { ...next, bases: adv.bases };
      next = addRuns(next, adv.runs);
      if (next.phase === 'GAME_OVER') {
        return {
          ...next,
          logMessage: `끝내기 진루타(GA)! ${next.homeTeamName} 승리!`,
        };
      }
      const runText = adv.runs > 0 ? ` (${adv.runs}득점!)` : '';
      return finalizeOuts(next, 1, `진루타 땅볼(GA)! 타자 아웃, 전원 1루 진루${runText}`);
    }

    case 'PO':
      return finalizeOuts(next, 1, '내야 뜬공(PO)! 타자 아웃 (주자 정지)');

    case 'FO':
      return finalizeOuts(next, 1, '외야 뜬공(FO)! 타자 아웃 (주자 정지)');

    case 'F2': {
      if (willBeThirdOut) {
        return finalizeOuts(next, 1, '외야 뜬공(F2) 아웃!');
      }
      let runs = 0;
      const bases = { ...next.bases };
      if (bases.third) {
        runs += 1;
        bases.third = false;
      }
      if (bases.second) {
        bases.third = true;
        bases.second = false;
      }
      next = { ...next, bases };
      next = addRuns(next, runs);
      if (next.phase === 'GAME_OVER') {
        return {
          ...next,
          logMessage: `끝내기 희생플라이(F2)! ${next.homeTeamName} 승리!`,
        };
      }
      const extra =
        runs > 0 ? ' (3루 주자 득점!)' : bases.third && !state.bases.third ? ' (2루 주자 3루 진루)' : '';
      return finalizeOuts(next, 1, `외야 뜬공(F2)! 타자 아웃${extra}`);
    }

    case 'F3': {
      if (willBeThirdOut) {
        return finalizeOuts(next, 1, '외야 뜬공(F3) 아웃!');
      }
      let runs = 0;
      const bases = { ...next.bases };
      if (bases.third) {
        runs = 1;
        bases.third = false;
      }
      next = { ...next, bases };
      next = addRuns(next, runs);
      if (next.phase === 'GAME_OVER') {
        return {
          ...next,
          logMessage: `끝내기 희생플라이(F3)! ${next.homeTeamName} 승리!`,
        };
      }
      const extra = runs > 0 ? ' 3루 주자 태그업 득점!' : '';
      return finalizeOuts(next, 1, `희생플라이(F3)! 타자 아웃.${extra}`);
    }

    case 'FA': {
      if (willBeThirdOut) {
        return finalizeOuts(next, 1, '깊은 외야 뜬공(FA) 아웃!');
      }
      const adv = advanceAllRunnersOne(next.bases);
      next = { ...next, bases: adv.bases };
      next = addRuns(next, adv.runs);
      if (next.phase === 'GAME_OVER') {
        return {
          ...next,
          logMessage: `끝내기 깊은 희생플라이(FA)! ${next.homeTeamName} 승리!`,
        };
      }
      const runText = adv.runs > 0 ? ` (${adv.runs}득점!)` : '';
      return finalizeOuts(next, 1, `깊은 뜬공(FA)! 타자 아웃, 전원 1루 진루${runText}`);
    }

    default:
      return finalizeOuts(next, 1, '타자 아웃!');
  }
}

export function applyHitRoll(state: GameState, face: HitFace): GameState {
  const info = HIT_FACE_MAP[face];
  const { bases } = state;
  let nextBases: BasesState = emptyBases();
  let runs = 0;

  switch (face) {
    // All runners advance 1 base, batter to 1B
    case 'iH':
    case 'L1':
    case 'C1':
    case 'R1': {
      if (bases.third) runs += 1;
      nextBases = {
        first: true,
        second: bases.first,
        third: bases.second,
      };
      break;
    }

    // All runners advance 2 bases (2B & 3B score, 1B -> 3B), batter to 1B
    case 'L2':
    case 'C2':
    case 'R2': {
      if (bases.third) runs += 1;
      if (bases.second) runs += 1;
      nextBases = {
        first: true,
        second: false,
        third: bases.first,
      };
      break;
    }

    // Batter to 2B, all runners advance 2 bases (1B -> 3B, 2B & 3B score)
    case 'D2': {
      if (bases.third) runs += 1;
      if (bases.second) runs += 1;
      nextBases = {
        first: false,
        second: true,
        third: bases.first,
      };
      break;
    }

    // Batter to 2B, all runners score
    case 'D3': {
      runs = (bases.first ? 1 : 0) + (bases.second ? 1 : 0) + (bases.third ? 1 : 0);
      nextBases = { first: false, second: true, third: false };
      break;
    }

    // Batter to 3B, all runners score
    case 'T3': {
      runs = (bases.first ? 1 : 0) + (bases.second ? 1 : 0) + (bases.third ? 1 : 0);
      nextBases = { first: false, second: false, third: true };
      break;
    }
  }

  let next: GameState = {
    ...state,
    balls: 0,
    strikes: 0,
    bases: nextBases,
    lastDice: { kind: 'hit', face, label: info.label },
  };
  next = addRuns(next, runs);

  const runText = runs > 0 ? ` (${runs}타점 득점!)` : '';
  return {
    ...next,
    phase: next.phase === 'GAME_OVER' ? 'GAME_OVER' : 'PRE_PITCH_OFFENSE',
    logMessage:
      next.phase === 'GAME_OVER'
        ? `끝내기 ${info.label}(${face})! ${next.homeTeamName} 승리!`
        : `${info.label}(${face})!${runText}`,
  };
}
