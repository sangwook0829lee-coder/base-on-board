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
import {
  createChallengeDeck,
  createDeck,
  discardHand,
  drawCards,
  drawChallengeCard,
  playAndRefillCard,
} from './deckUtils';
import {
  BaseKey,
  BasesState,
  BatFace,
  CardInstance,
  CardSide,
  ChallengeCardResult,
  GameConfig,
  GameState,
  HitFace,
  PendingChallenge,
  PitchFace,
  PlayOutcomeSnapshot,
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

export function getOccupiedBases(bases: BasesState): BaseKey[] {
  const list: BaseKey[] = [];
  if (bases.third) list.push('third');
  if (bases.second) list.push('second');
  if (bases.first) list.push('first');
  return list;
}

export function getChallengesLeft(state: GameState, team: TeamSide): number {
  return team === 'away' ? state.challengesRemaining.away : state.challengesRemaining.home;
}

export function getActiveSide(state: GameState): CardSide | null {
  switch (state.phase) {
    case 'PRE_PITCH_OFFENSE':
    case 'COUNTER_PICKOFF':
    case 'POST_PITCH_OFFENSE':
    case 'POST_CONTACT_OFFENSE':
    case 'POST_HR_OFFENSE':
    case 'INFIELD_FLY_CHECK':
    case 'POST_BAT_OFFENSE_ERROR':
    case 'POST_HIT_OFFENSE':
    case 'AWAIT_BAT':
    case 'AWAIT_HIT':
      return 'offense';
    case 'PRE_PITCH_DEFENSE':
    case 'COUNTER_STEAL':
    case 'COUNTER_BUNT':
    case 'AWAIT_PITCH':
    case 'POST_PITCH_DEFENSE':
    case 'POST_BAT_DEFENSE':
    case 'POST_HIT_DEFENSE':
    case 'AWAIT_RUNNER_SELECT':
      return 'defense';
    default:
      return null;
  }
}

export function getActiveTeam(state: GameState): TeamSide | null {
  if (state.phase === 'CHALLENGE_WINDOW' && state.pendingChallenge) {
    return state.pendingChallenge.challengerTeam;
  }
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

  const {
    bases,
    phase,
    pendingPitch,
    pendingBat,
    pendingHit,
    pendingCard,
    outs,
    balls,
    strikes,
    activeRunPlay,
    iflDeclared,
  } = state;

  switch (phase) {
    case 'PRE_PITCH_OFFENSE':
      if (card.code === 'SB2') return bases.first && !bases.second;
      if (card.code === 'SB3') return bases.second && !bases.third;
      if (card.code === 'SBH') return bases.third;
      if (card.code === 'BK') return hasAnyRunner(bases);
      if (card.code === 'HNR') return bases.first && !bases.third;
      if (card.code === 'RNH') return balls === 3 && bases.first && !bases.third;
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
        return (
          pendingCard.card.code === 'PO1' ||
          pendingCard.card.code === 'PO2' ||
          pendingCard.card.code === 'CO1' ||
          pendingCard.card.code === 'CO3'
        );
      }
      return false;

    case 'POST_PITCH_OFFENSE':
      if (card.code === 'HBP') return pendingPitch === 'B';
      if (card.code === 'WP') {
        if (!hasAnyRunner(bases)) return false;
        if (pendingPitch === 'B') return true;
        if (pendingPitch === 'SM') return !(outs === 2 && strikes === 2);
        return false;
      }
      if (card.code === 'SNO') {
        return pendingPitch === 'SM' && strikes === 2 && (!bases.first || outs === 2);
      }
      if (card.code === 'CIB') {
        return pendingPitch === 'SM';
      }
      return false;

    case 'POST_PITCH_DEFENSE': {
      const isWalkOrK =
        (pendingPitch === 'B' && balls === 3) ||
        ((pendingPitch === 'S' || pendingPitch === 'SM') && strikes === 2);
      if (card.code === 'CO1') {
        return (
          !isWalkOrK &&
          bases.first &&
          (pendingPitch === 'S' || pendingPitch === 'SM' || pendingPitch === 'B')
        );
      }
      if (card.code === 'CO3') {
        return (
          !isWalkOrK &&
          bases.third &&
          (pendingPitch === 'S' || pendingPitch === 'SM' || pendingPitch === 'B')
        );
      }
      if (card.code === 'FFO') {
        return pendingPitch === 'F';
      }
      return false;
    }

    case 'POST_CONTACT_OFFENSE':
      if (outs > 1) return false;
      if (card.code === 'SB') return (bases.first || bases.second) && !bases.third;
      if (card.code === 'SQ1' || card.code === 'SQ2') return bases.third;
      return false;

    case 'COUNTER_BUNT':
      if (!pendingCard) return false;
      if (card.code === 'BD') {
        return (
          pendingCard.card.code === 'SB' ||
          pendingCard.card.code === 'SQ1' ||
          pendingCard.card.code === 'SQ2'
        );
      }
      return false;

    case 'POST_HR_OFFENSE':
      return card.code === 'HRC' && pendingBat === 'HR';

    case 'POST_BAT_DEFENSE':
      if (card.code === 'GDP') {
        return (
          activeRunPlay !== 'HNR' &&
          (pendingBat === 'GF' || pendingBat === 'G3' || pendingBat === 'GA') &&
          outs < 2 &&
          bases.first
        );
      }
      if (card.code === 'GBH') {
        return pendingBat === 'GA' && (bases.second || bases.third);
      }
      if (card.code === 'GTP') {
        return (
          activeRunPlay !== 'HNR' &&
          pendingBat === 'GF' &&
          outs === 0 &&
          bases.first &&
          bases.second
        );
      }
      if (card.code === 'LDP') {
        return pendingBat === 'HT' && outs <= 1 && hasAnyRunner(bases);
      }
      if (card.code === 'A3F') {
        return (
          activeRunPlay !== 'HNR' &&
          outs <= 1 &&
          bases.second &&
          (pendingBat === 'F2' || pendingBat === 'FA')
        );
      }
      if (card.code === 'AHF') {
        return (
          activeRunPlay !== 'HNR' &&
          outs <= 1 &&
          bases.third &&
          (pendingBat === 'F3' || pendingBat === 'FA')
        );
      }
      if (card.code === 'IFD') {
        if (activeRunPlay === 'HNR' || pendingBat !== 'PO' || outs > 1 || !bases.first) {
          return false;
        }
        // Condition 1: 1B or 1+3B (not infield fly) -> always allowed
        // Condition 2: 1+2B or Loaded (infield fly) -> only if offense did NOT declare IFL
        return !bases.second || !iflDeclared;
      }
      if (card.code === 'RHB') {
        return (
          activeRunPlay !== 'HNR' &&
          (pendingBat === 'GF' || pendingBat === 'GA') &&
          (bases.first || bases.second)
        );
      }
      return false;

    case 'POST_BAT_OFFENSE_ERROR':
      if (card.code === 'E') {
        return (
          pendingBat === 'GF' ||
          pendingBat === 'G3' ||
          pendingBat === 'GA' ||
          pendingBat === 'PO' ||
          pendingBat === 'FO' ||
          pendingBat === 'F2' ||
          pendingBat === 'F3' ||
          pendingBat === 'FA'
        );
      }
      if (card.code === 'IOB') {
        return (
          hasAnyRunner(bases) &&
          (pendingBat === 'GF' || pendingBat === 'GA' || pendingBat === 'PO')
        );
      }
      return false;

    case 'POST_HIT_OFFENSE':
      return card.code === '1H1E' && pendingHit !== null;

    case 'POST_HIT_DEFENSE':
      if (!pendingHit) return false;
      if (card.code === 'A2') return pendingHit === 'D2' || pendingHit === 'D3';
      if (card.code === 'A3H') {
        return (
          bases.first &&
          (pendingHit === 'L2' ||
            pendingHit === 'C2' ||
            pendingHit === 'R2' ||
            pendingHit === 'D2')
        );
      }
      if (card.code === 'AHH') {
        return (
          bases.second &&
          (pendingHit === 'L2' || pendingHit === 'C2' || pendingHit === 'R2')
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
// Scoring, Snapshots & Base Running Helpers
// ==========================================

function emptyBases(): BasesState {
  return { first: false, second: false, third: false };
}

function cloneInningScores(scores: { away: (number | null)[]; home: (number | null)[] }) {
  return {
    away: [...scores.away],
    home: [...scores.home],
  };
}

function addRunsToSnapshot(
  state: GameState,
  runs: number
): {
  awayScore: number;
  homeScore: number;
  inningScores: { away: (number | null)[]; home: (number | null)[] };
} {
  const scores = cloneInningScores(state.inningScores);
  let awayScore = state.awayScore;
  let homeScore = state.homeScore;
  if (runs <= 0) {
    return { awayScore, homeScore, inningScores: scores };
  }
  const batting = getOffenseTeam(state);
  const idx = state.inning - 1;
  if (batting === 'away') {
    awayScore += runs;
    scores.away[idx] = (scores.away[idx] ?? 0) + runs;
  } else {
    homeScore += runs;
    scores.home[idx] = (scores.home[idx] ?? 0) + runs;
  }
  return { awayScore, homeScore, inningScores: scores };
}

function buildSnapshot(
  state: GameState,
  overrides: {
    bases: BasesState;
    outs: number;
    balls: number;
    strikes: number;
    addedRuns: number;
    logMessage: string;
  }
): PlayOutcomeSnapshot {
  const scored = addRunsToSnapshot(state, overrides.addedRuns);
  return {
    bases: { ...overrides.bases },
    outs: Math.min(3, overrides.outs),
    balls: overrides.balls,
    strikes: overrides.strikes,
    awayScore: scored.awayScore,
    homeScore: scored.homeScore,
    inningScores: scored.inningScores,
    logMessage: overrides.logMessage,
  };
}

function isWalkOffScore(state: GameState, awayScore: number, homeScore: number): boolean {
  return (
    state.half === 'bottom' &&
    state.inning >= state.config.innings &&
    homeScore > awayScore
  );
}

/** Consume RNH card from offense hand & refill (used when pitch is not Foul). */
function consumePendingRnh(state: GameState): GameState {
  if (!state.rnhCardUid) return state;
  const refill = playAndRefillCard(state.offenseHand, state.offenseDeck, state.rnhCardUid);
  return {
    ...state,
    offenseHand: refill.hand,
    offenseDeck: refill.deck,
    rnhCardUid: null,
  };
}

function commitSnapshot(state: GameState, snap: PlayOutcomeSnapshot): GameState {
  const cleared: GameState = {
    ...state,
    bases: { ...snap.bases },
    outs: snap.outs,
    balls: snap.balls,
    strikes: snap.strikes,
    awayScore: snap.awayScore,
    homeScore: snap.homeScore,
    inningScores: cloneInningScores(snap.inningScores),
    pendingPitch: null,
    pendingBat: null,
    pendingHit: null,
    pendingDefenseBatCard: null,
    pendingCard: null,
    pendingRunnerSelection: null,
    pendingChallenge: null,
    activeRunPlay: null,
    rnhCardUid: null,
    iflDeclared: false,
    logMessage: snap.logMessage,
  };

  if (isWalkOffScore(cleared, cleared.awayScore, cleared.homeScore)) {
    return {
      ...cleared,
      phase: 'GAME_OVER',
      winner: 'home',
      walkOff: true,
      logMessage: `끝내기! ${cleared.homeTeamName} 승리! (${snap.logMessage})`,
    };
  }

  if (cleared.outs < 3) {
    return {
      ...cleared,
      phase: 'PRE_PITCH_OFFENSE',
    };
  }

  const offenseDeck = discardHand(cleared.offenseHand, cleared.offenseDeck);
  const defenseDeck = discardHand(cleared.defenseHand, cleared.defenseDeck);

  const retiredState: GameState = {
    ...cleared,
    outs: 3,
    balls: 0,
    strikes: 0,
    bases: emptyBases(),
    offenseDeck,
    defenseDeck,
    offenseHand: [],
    defenseHand: [],
  };

  const isFinalOrExtra = cleared.inning >= cleared.config.innings;
  if (cleared.half === 'top' && isFinalOrExtra && cleared.homeScore > cleared.awayScore) {
    return {
      ...retiredState,
      phase: 'GAME_OVER',
      winner: 'home',
      logMessage: `${snap.logMessage} — 경기 종료! ${cleared.homeTeamName} 승리!`,
    };
  }

  if (cleared.half === 'bottom' && isFinalOrExtra) {
    if (cleared.homeScore !== cleared.awayScore) {
      const winner: TeamSide =
        cleared.homeScore > cleared.awayScore ? 'home' : 'away';
      const winName = winner === 'home' ? cleared.homeTeamName : cleared.awayTeamName;
      return {
        ...retiredState,
        phase: 'GAME_OVER',
        winner,
        logMessage: `${snap.logMessage} — 경기 종료! ${winName} 승리!`,
      };
    }
    if (!cleared.config.extraInnings) {
      return {
        ...retiredState,
        phase: 'GAME_OVER',
        winner: 'draw',
        logMessage: `${snap.logMessage} — 경기 종료! 무승부!`,
      };
    }
  }

  return {
    ...retiredState,
    phase: 'HALF_INNING_OVER',
    logMessage: `${snap.logMessage} — 3아웃! 공수 교대`,
  };
}

function presentOrCommitChallenge(
  state: GameState,
  challenge: PendingChallenge
): GameState {
  const left = getChallengesLeft(state, challenge.challengerTeam);
  if (left <= 0) {
    return commitSnapshot(state, challenge.confirmSnapshot);
  }

  const snap = challenge.confirmSnapshot;
  return {
    ...state,
    bases: { ...snap.bases },
    outs: snap.outs,
    balls: snap.balls,
    strikes: snap.strikes,
    awayScore: snap.awayScore,
    homeScore: snap.homeScore,
    inningScores: cloneInningScores(snap.inningScores),
    pendingPitch: null,
    pendingBat: null,
    pendingHit: null,
    pendingDefenseBatCard: null,
    pendingCard: null,
    pendingRunnerSelection: null,
    activeRunPlay: null,
    rnhCardUid: null,
    iflDeclared: false,
    pendingChallenge: challenge,
    phase: 'CHALLENGE_WINDOW',
    logMessage: snap.logMessage,
  };
}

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

function advanceAllPlusBatterOne(bases: BasesState): { bases: BasesState; runs: number } {
  const runs = bases.third ? 1 : 0;
  return {
    bases: {
      first: true,
      second: bases.first,
      third: bases.second,
    },
    runs,
  };
}

function applyWalkOrHBP(bases: BasesState): { bases: BasesState; runs: number } {
  let runs = 0;
  let first = true;
  let second = bases.second;
  let third = bases.third;

  if (bases.first) {
    if (bases.second) {
      if (bases.third) runs += 1;
      third = true;
    }
    second = true;
  }

  return { bases: { first, second, third }, runs };
}

function applyGroundForce(bases: BasesState): { bases: BasesState; detail: string } {
  if (!bases.first) {
    return {
      bases: { ...bases },
      detail: '땅볼 타자 아웃! (주자 정지)',
    };
  }
  if (bases.second && bases.third) {
    return {
      bases: { first: true, second: true, third: true },
      detail: '만루 땅볼! 홈에서 포스 아웃 (타자 1루 출루)',
    };
  }
  if (bases.second) {
    return {
      bases: { first: true, second: true, third: bases.third },
      detail: '땅볼! 3루에서 선행 주자 포스 아웃 (타자 1루)',
    };
  }
  return {
    bases: { first: true, second: false, third: bases.third },
    detail: '땅볼! 2루에서 선행 주자 포스 아웃 (타자 1루)',
  };
}

function computeNormalHit(
  bases: BasesState,
  face: HitFace
): { bases: BasesState; runs: number } {
  let nextBases: BasesState = emptyBases();
  let runs = 0;

  switch (face) {
    case 'iH':
    case 'L1':
    case 'C1':
    case 'R1':
      if (bases.third) runs += 1;
      nextBases = { first: true, second: bases.first, third: bases.second };
      break;

    case 'L2':
    case 'C2':
    case 'R2':
      if (bases.third) runs += 1;
      if (bases.second) runs += 1;
      nextBases = { first: true, second: false, third: bases.first };
      break;

    case 'D2':
      if (bases.third) runs += 1;
      if (bases.second) runs += 1;
      nextBases = { first: false, second: true, third: bases.first };
      break;

    case 'D3':
      runs = (bases.first ? 1 : 0) + (bases.second ? 1 : 0) + (bases.third ? 1 : 0);
      nextBases = { first: false, second: true, third: false };
      break;

    case 'T3':
      runs = (bases.first ? 1 : 0) + (bases.second ? 1 : 0) + (bases.third ? 1 : 0);
      nextBases = { first: false, second: false, third: true };
      break;
  }

  return { bases: nextBases, runs };
}

/** HNR/RNH Hit: Existing runners advance +1 extra base; batter stays at normal hit base. */
function computeHitWithHnr(
  bases: BasesState,
  face: HitFace
): { bases: BasesState; runs: number } {
  let runs = 0;
  let nextBases: BasesState = emptyBases();

  switch (face) {
    case 'iH':
    case 'L1':
    case 'C1':
    case 'R1':
      // Runners +2, batter 1B
      if (bases.third) runs += 1;
      if (bases.second) runs += 1;
      nextBases = { first: true, second: false, third: bases.first };
      break;

    case 'L2':
    case 'C2':
    case 'R2':
      // Runners +3 (all score!), batter 1B
      runs = (bases.first ? 1 : 0) + (bases.second ? 1 : 0) + (bases.third ? 1 : 0);
      nextBases = { first: true, second: false, third: false };
      break;

    case 'D2':
    case 'D3':
      // Runners +3 (all score!), batter 2B
      runs = (bases.first ? 1 : 0) + (bases.second ? 1 : 0) + (bases.third ? 1 : 0);
      nextBases = { first: false, second: true, third: false };
      break;

    case 'T3':
      // All runners score, batter 3B
      runs = (bases.first ? 1 : 0) + (bases.second ? 1 : 0) + (bases.third ? 1 : 0);
      nextBases = { first: false, second: false, third: true };
      break;
  }

  return { bases: nextBases, runs };
}

function computeBaseHit(state: GameState, face: HitFace): { bases: BasesState; runs: number } {
  return state.activeRunPlay === 'HNR'
    ? computeHitWithHnr(state.bases, face)
    : computeNormalHit(state.bases, face);
}

function computeHitWith1H1E(
  state: GameState,
  face: HitFace
): { bases: BasesState; runs: number } {
  const baseHit = computeBaseHit(state, face);
  const extra = advanceAllRunnersOne(baseHit.bases);
  return {
    bases: extra.bases,
    runs: baseHit.runs + extra.runs,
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

  const rawOffenseDeck = createDeck('offense', config.difficulty);
  const rawDefenseDeck = createDeck('defense', config.difficulty);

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

    challengesRemaining: {
      away: config.challengesPerTeam,
      home: config.challengesPerTeam,
    },
    challengeDeck: createChallengeDeck(),
    pendingChallenge: null,

    offenseDeck: offDraw.deck,
    defenseDeck: defDraw.deck,
    offenseHand: offDraw.drawn,
    defenseHand: defDraw.drawn,

    phase: 'PRE_PITCH_OFFENSE',
    pendingPitch: null,
    pendingBat: null,
    pendingHit: null,
    pendingDefenseBatCard: null,
    pendingCard: null,
    pendingRunnerSelection: null,

    activeRunPlay: null,
    rnhCardUid: null,
    iflDeclared: false,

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
    pendingHit: null,
    pendingDefenseBatCard: null,
    pendingCard: null,
    pendingRunnerSelection: null,
    pendingChallenge: null,
    activeRunPlay: null,
    rnhCardUid: null,
    iflDeclared: false,
    logMessage: `${nextInning}회 ${halfLabel} ${battingTeamName}의 공격! 새 손패 4장을 받았습니다.`,
  };
}

// ==========================================
// Special Pro Actions: IFL Token & Runner Selection
// ==========================================

export function declareInfieldFly(state: GameState): GameState {
  if (state.phase !== 'INFIELD_FLY_CHECK') return state;
  const snap = buildSnapshot(state, {
    bases: state.bases,
    outs: state.outs + 1,
    balls: 0,
    strikes: 0,
    addedRuns: 0,
    logMessage: '인필드플라이(IFL) 선언! 타자만 아웃 확정 (주자 보호, IFD 차단)',
  });
  return commitSnapshot({ ...state, iflDeclared: true }, snap);
}

export function resolveRunnerSelection(state: GameState, chosenBase: BaseKey): GameState {
  if (state.phase !== 'AWAIT_RUNNER_SELECT' || !state.pendingRunnerSelection) return state;

  const { reason } = state.pendingRunnerSelection;
  const offenseTeam = getOffenseTeam(state);
  const baseLabel =
    chosenBase === 'third' ? '3루' : chosenBase === 'second' ? '2루' : '1루';

  if (reason === 'LDP' || reason === 'HNR_FLYOUT') {
    const outBases = { ...state.bases, [chosenBase]: false };
    const revAdv = advanceAllPlusBatterOne(state.bases);
    const playName = reason === 'LDP' ? '직선타 병살(LDP)' : '히트앤드런 뜬공 병살';

    const confirmSnapshot = buildSnapshot(state, {
      bases: outBases,
      outs: state.outs + 2,
      balls: 0,
      strikes: 0,
      addedRuns: 0,
      logMessage: `${playName}! 타자와 ${baseLabel} 주자 동시 아웃 (2아웃)!`,
    });
    const reverseSnapshot = buildSnapshot(state, {
      bases: revAdv.bases,
      outs: state.outs,
      balls: 0,
      strikes: 0,
      addedRuns: revAdv.runs,
      logMessage: `${playName} 번복! 타자 1루 세이프, 주자 진루${revAdv.runs > 0 ? ` (${revAdv.runs}득점!)` : ''}`,
    });

    return presentOrCommitChallenge(state, {
      challengerTeam: offenseTeam,
      callSummary: `${playName} 2아웃 판정`,
      isHighLeverage: true,
      confirmSnapshot,
      reverseSnapshot,
    });
  }

  // RHB: chosen 1B or 2B runner out (+1 out), batter safe at 1B
  const outBases = { ...state.bases };
  if (chosenBase === 'first') {
    outBases.first = true; // 1B runner out, batter takes 1B
  } else {
    // 2B runner out; batter takes 1B (if 1B occupied, 1B forced to 2B)
    outBases.second = state.bases.first;
    outBases.first = true;
  }

  const revAdv = advanceAllPlusBatterOne(state.bases);

  const confirmSnapshot = buildSnapshot(state, {
    bases: outBases,
    outs: state.outs + 1,
    balls: 0,
    strikes: 0,
    addedRuns: 0,
    logMessage: `타구 맞은 주자 아웃(RHB)! ${baseLabel} 주자 아웃, 타자 1루 세이프`,
  });
  const reverseSnapshot = buildSnapshot(state, {
    bases: revAdv.bases,
    outs: state.outs,
    balls: 0,
    strikes: 0,
    addedRuns: revAdv.runs,
    logMessage: `타구 아웃 번복! 타자 1루 세이프 및 전원 진루${revAdv.runs > 0 ? ` (${revAdv.runs}득점!)` : ''}`,
  });

  return presentOrCommitChallenge(state, {
    challengerTeam: offenseTeam,
    callSummary: `타구 맞은 주자(RHB) ${baseLabel} 아웃 판정`,
    isHighLeverage: chosenBase === 'second' || state.outs >= 1,
    confirmSnapshot,
    reverseSnapshot,
  });
}

// ==========================================
// Challenge Actions
// ==========================================

export function passChallenge(state: GameState): GameState {
  if (state.phase !== 'CHALLENGE_WINDOW' || !state.pendingChallenge) return state;
  return commitSnapshot(state, state.pendingChallenge.confirmSnapshot);
}

export function requestChallenge(state: GameState): {
  result: ChallengeCardResult;
  nextState: GameState;
} {
  if (state.phase !== 'CHALLENGE_WINDOW' || !state.pendingChallenge) {
    return { result: 'Confirm', nextState: state };
  }

  const challenger = state.pendingChallenge.challengerTeam;
  const drawn = drawChallengeCard(state.challengeDeck);

  const nextRemaining = {
    away:
      challenger === 'away'
        ? Math.max(0, state.challengesRemaining.away - 1)
        : state.challengesRemaining.away,
    home:
      challenger === 'home'
        ? Math.max(0, state.challengesRemaining.home - 1)
        : state.challengesRemaining.home,
  };

  const withDeck: GameState = {
    ...state,
    challengeDeck: drawn.deck,
    challengesRemaining: nextRemaining,
  };

  const chosenSnapshot =
    drawn.result === 'Reverse'
      ? state.pendingChallenge.reverseSnapshot
      : state.pendingChallenge.confirmSnapshot;

  const prefix =
    drawn.result === 'Reverse' ? '[비디오 판독 번복!] ' : '[비디오 판독 원심 유지] ';

  const committed = commitSnapshot(withDeck, {
    ...chosenSnapshot,
    logMessage: `${prefix}${chosenSnapshot.logMessage}`,
  });

  return {
    result: drawn.result,
    nextState: committed,
  };
}

// ==========================================
// Phase Actions (Pass / Play Card / Dice Rolls)
// ==========================================

export function passCurrentPhase(state: GameState): GameState {
  switch (state.phase) {
    case 'PRE_PITCH_OFFENSE':
      return { ...state, phase: 'PRE_PITCH_DEFENSE' };

    case 'PRE_PITCH_DEFENSE':
      return { ...state, phase: 'AWAIT_PITCH' };

    case 'COUNTER_STEAL':
      return resolveStealSuccess(state);

    case 'COUNTER_PICKOFF':
      return resolvePickoffSuccess(state);

    case 'POST_PITCH_OFFENSE':
      return { ...state, phase: 'POST_PITCH_DEFENSE' };

    case 'POST_PITCH_DEFENSE':
      return resolvePendingPitch(state);

    case 'POST_CONTACT_OFFENSE':
      return { ...state, phase: 'AWAIT_BAT' };

    case 'COUNTER_BUNT':
      return resolveBuntSuccess(state);

    case 'POST_HR_OFFENSE':
      return resolveProHomeRunWithChallenge(state);

    case 'INFIELD_FLY_CHECK':
      // Offense did NOT declare IFL -> proceed to defense check (IFD allowed!)
      return {
        ...state,
        iflDeclared: false,
        phase: 'POST_BAT_DEFENSE',
        logMessage: '인필드플라이 미선언! 수비 카드(IFD) 확인 중...',
      };

    case 'POST_BAT_DEFENSE':
      if (state.pendingBat === 'HT') {
        return {
          ...state,
          pendingBat: null,
          phase: 'AWAIT_HIT',
          logMessage: '안타(HT)! 파란색 안타 주사위를 굴립니다.',
        };
      }
      return { ...state, phase: 'POST_BAT_OFFENSE_ERROR' };

    case 'POST_BAT_OFFENSE_ERROR':
      return resolvePendingBatOrDefenseCard(state);

    case 'POST_HIT_OFFENSE':
      return { ...state, phase: 'POST_HIT_DEFENSE' };

    case 'POST_HIT_DEFENSE':
      return resolvePendingNormalHit(state);

    case 'CHALLENGE_WINDOW':
      return passChallenge(state);

    default:
      return state;
  }
}

export function playCard(
  state: GameState,
  cardUid: string,
  side: CardSide,
  targetBase?: BaseKey
): GameState {
  const hand = side === 'offense' ? state.offenseHand : state.defenseHand;
  const card = hand.find((c) => c.uid === cardUid);
  if (!card || !isCardPlayable(state, card, side)) {
    return state;
  }

  // Special case: RNH is NOT discarded until pitch resolves (returns to hand on Foul!)
  if (card.code === 'RNH') {
    return {
      ...state,
      activeRunPlay: 'RNH',
      rnhCardUid: card.uid,
      phase: 'PRE_PITCH_DEFENSE',
      logMessage: '런 앤드 히트(RNH) 작전 개시! 투구 결과에 따라 작전이 적용됩니다.',
    };
  }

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
  const offenseTeam = getOffenseTeam(state);
  const defenseTeam = getDefenseTeam(state);

  switch (card.code) {
    // --- Pre-pitch Offense ---
    case 'BK': {
      const adv = advanceAllRunnersOne(next.bases);
      const snap = buildSnapshot(next, {
        bases: adv.bases,
        outs: next.outs,
        balls: next.balls,
        strikes: next.strikes,
        addedRuns: adv.runs,
        logMessage: `보크(BK) 선언! 모든 주자 1베이스 진루${adv.runs > 0 ? ` (${adv.runs}득점!)` : ''}`,
      });
      return commitSnapshot(next, snap);
    }

    case 'HNR': {
      return {
        ...next,
        activeRunPlay: 'HNR',
        lastDice: { kind: 'pitch', face: 'C', label: '히트앤드런(C)' },
        phase: 'AWAIT_BAT',
        logMessage: '히트 앤드 런(HNR)! 투구 생략(C 확정) → 바로 타격 주사위를 굴립니다.',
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

    // --- Post-pitch Defense (CO1 / CO3 / FFO) ---
    case 'CO1':
    case 'CO3': {
      // Apply pitch count increment (non-walk, non-strikeout guaranteed by playability check)
      let balls = next.balls;
      let strikes = next.strikes;
      if (next.pendingPitch === 'B') balls += 1;
      if (next.pendingPitch === 'S' || next.pendingPitch === 'SM') strikes += 1;

      next = consumePendingRnh({
        ...next,
        balls,
        strikes,
        pendingPitch: null,
        activeRunPlay: null,
      });

      return {
        ...next,
        pendingCard: { card: refill.playedCard, actor: actorTeam },
        phase: 'COUNTER_PICKOFF',
        logMessage: `${def.name}(${card.code}) 시도! 공격팀 POE 대응 확인 중...`,
      };
    }

    case 'FFO': {
      next = consumePendingRnh(next);
      const snap = buildSnapshot(next, {
        bases: next.bases,
        outs: next.outs + 1,
        balls: 0,
        strikes: 0,
        addedRuns: 0,
        logMessage: '파울 플라이 아웃(FFO)! 파울 타구를 잡아 타자 아웃!',
      });
      return commitSnapshot(next, snap);
    }

    // --- Counter Steal (Defense) ---
    case 'CS2':
    case 'CS3':
    case 'CSH': {
      const outBases = { ...next.bases };
      const safeBases = { ...next.bases };
      let safeRuns = 0;

      if (card.code === 'CS2') {
        outBases.first = false;
        safeBases.first = false;
        safeBases.second = true;
      } else if (card.code === 'CS3') {
        outBases.second = false;
        safeBases.second = false;
        safeBases.third = true;
        if (next.pendingCard?.rnhDoubleSteal && next.bases.first) {
          outBases.first = false;
          outBases.second = true;
          safeBases.first = false;
          safeBases.second = true;
        }
      } else {
        outBases.third = false;
        safeBases.third = false;
        safeRuns = 1;
      }

      const confirmSnapshot = buildSnapshot(next, {
        bases: outBases,
        outs: next.outs + 1,
        balls: next.balls,
        strikes: next.strikes,
        addedRuns: 0,
        logMessage: `${def.name}(${card.code}) 성공! 주자 아웃!`,
      });
      const reverseSnapshot = buildSnapshot(next, {
        bases: safeBases,
        outs: next.outs,
        balls: next.balls,
        strikes: next.strikes,
        addedRuns: safeRuns,
        logMessage: `도루 세이프 판정!${safeRuns > 0 ? ' 1득점!' : ''}`,
      });

      return presentOrCommitChallenge(next, {
        challengerTeam: offenseTeam,
        callSummary: `${def.name}(${card.code}) 아웃 판정`,
        isHighLeverage: card.code === 'CSH' || card.code === 'CS3' || next.outs >= 1,
        confirmSnapshot,
        reverseSnapshot,
      });
    }

    // --- Counter Pickoff (Offense POE -> PO1 / PO2 / CO1 / CO3) ---
    case 'POE': {
      const pickCode = next.pendingCard?.card.code;
      const adv = advanceAllRunnersOne(next.bases);
      const revBases = { ...next.bases };
      if (pickCode === 'PO1' || pickCode === 'CO1') revBases.first = false;
      if (pickCode === 'PO2') revBases.second = false;
      if (pickCode === 'CO3') revBases.third = false;

      const confirmSnapshot = buildSnapshot(next, {
        bases: adv.bases,
        outs: next.outs,
        balls: next.balls,
        strikes: next.strikes,
        addedRuns: adv.runs,
        logMessage: `견제 악송구(POE)! 견제 무효, 전원 1베이스 진루${adv.runs > 0 ? ` (${adv.runs}득점!)` : ''}`,
      });
      const reverseSnapshot = buildSnapshot(next, {
        bases: revBases,
        outs: next.outs + 1,
        balls: next.balls,
        strikes: next.strikes,
        addedRuns: 0,
        logMessage: '견제사 아웃으로 번복! 주자 아웃!',
      });

      return presentOrCommitChallenge(next, {
        challengerTeam: defenseTeam,
        callSummary: '견제 악송구(POE) 세이프 판정',
        isHighLeverage: adv.runs > 0 || adv.bases.third || next.outs === 2,
        confirmSnapshot,
        reverseSnapshot,
      });
    }

    // --- Post-pitch Offense (HBP / WP / SNO / CIB) ---
    case 'HBP': {
      next = consumePendingRnh(next);
      const res = applyWalkOrHBP(next.bases);
      const snap = buildSnapshot(next, {
        bases: res.bases,
        outs: next.outs,
        balls: 0,
        strikes: 0,
        addedRuns: res.runs,
        logMessage: `몸에 맞는 공(HBP)! 타자 1루 출루${res.runs > 0 ? ` (밀어내기 ${res.runs}득점!)` : ''}`,
      });
      return commitSnapshot(next, snap);
    }

    case 'WP': {
      const adv = advanceAllRunnersOne(next.bases);
      const scored = addRunsToSnapshot(next, adv.runs);
      next = {
        ...next,
        bases: adv.bases,
        awayScore: scored.awayScore,
        homeScore: scored.homeScore,
        inningScores: scored.inningScores,
      };
      if (isWalkOffScore(next, next.awayScore, next.homeScore)) {
        return {
          ...next,
          pendingPitch: null,
          phase: 'GAME_OVER',
          winner: 'home',
          walkOff: true,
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

    case 'SNO': {
      next = consumePendingRnh(next);
      const adv = advanceAllPlusBatterOne(next.bases);
      const confirmSnapshot = buildSnapshot(next, {
        bases: adv.bases,
        outs: next.outs,
        balls: 0,
        strikes: 0,
        addedRuns: adv.runs,
        logMessage: `스트라이크아웃 낫아웃(SNO)! 타자 1루 세이프, 주자 진루${adv.runs > 0 ? ` (${adv.runs}득점!)` : ''}`,
      });
      const reverseSnapshot = buildSnapshot(next, {
        bases: next.bases,
        outs: next.outs + 1,
        balls: 0,
        strikes: 0,
        addedRuns: 0,
        logMessage: '낫아웃 번복! 1루 아웃 (삼진 처리)!',
      });
      return presentOrCommitChallenge(next, {
        challengerTeam: defenseTeam,
        callSummary: '스트라이크아웃 낫아웃(SNO) 세이프 판정',
        isHighLeverage: adv.runs > 0 || next.outs === 2,
        confirmSnapshot,
        reverseSnapshot,
      });
    }

    case 'CIB': {
      next = consumePendingRnh(next);
      const adv = advanceAllPlusBatterOne(next.bases);
      const snap = buildSnapshot(next, {
        bases: adv.bases,
        outs: next.outs,
        balls: 0,
        strikes: 0,
        addedRuns: adv.runs,
        logMessage: `포수의 타격 방해(CIB)! 타자 1루 출루, 전원 1루 진루${adv.runs > 0 ? ` (${adv.runs}득점!)` : ''}`,
      });
      return commitSnapshot(next, snap);
    }

    // --- Post-contact Offense (Intermediate Bunt / Squeeze) ---
    case 'SB':
    case 'SQ1':
    case 'SQ2': {
      return {
        ...next,
        pendingCard: { card: refill.playedCard, actor: actorTeam },
        phase: 'COUNTER_BUNT',
        logMessage: `${def.name}(${card.code}) 시도! 수비팀 번트 수비 확인 중...`,
      };
    }

    // --- Counter Bunt (Defense BD) ---
    case 'BD': {
      const buntCode = next.pendingCard?.card.code;
      const bdBases = { ...next.bases };
      if (buntCode === 'SQ1' || buntCode === 'SQ2' || bdBases.third) {
        bdBases.third = next.bases.second;
        bdBases.second = next.bases.first;
        bdBases.first = true;
      } else if (bdBases.second) {
        bdBases.third = false;
        bdBases.second = next.bases.first;
        bdBases.first = true;
      } else {
        bdBases.third = false;
        bdBases.second = false;
        bdBases.first = true;
      }

      const revAdv = advanceAllPlusBatterOne(next.bases);

      const confirmSnapshot = buildSnapshot(next, {
        bases: bdBases,
        outs: next.outs + 1,
        balls: 0,
        strikes: 0,
        addedRuns: 0,
        logMessage: '번트 수비 성공(BD)! 선행 주자 아웃, 타자 1루 세이프',
      });
      const reverseSnapshot = buildSnapshot(next, {
        bases: revAdv.bases,
        outs: next.outs,
        balls: 0,
        strikes: 0,
        addedRuns: revAdv.runs,
        logMessage: `선행 주자 세이프 번복! 전원 진루${revAdv.runs > 0 ? ` (${revAdv.runs}득점!)` : ''}`,
      });

      return presentOrCommitChallenge(next, {
        challengerTeam: offenseTeam,
        callSummary: '번트 수비(BD) 선행 주자 아웃 판정',
        isHighLeverage: next.bases.third || next.bases.second || next.outs >= 1,
        confirmSnapshot,
        reverseSnapshot,
      });
    }

    // --- Post-HR Offense (Pro HRC) ---
    case 'HRC': {
      const snap = computeHomeRunSnapshot(next, true);
      return commitSnapshot(next, snap);
    }

    // --- Post-bat Defense (GDP / GBH / GTP) ---
    case 'GDP':
    case 'GBH':
    case 'GTP': {
      return {
        ...next,
        pendingDefenseBatCard: card.code,
        phase: 'POST_BAT_OFFENSE_ERROR',
        logMessage: `${def.name}(${card.code}) 선언! 공격팀 실책(E) 확인 중...`,
      };
    }

    // --- Post-bat Defense: IFD (Infield Fly Double Play) ---
    case 'IFD': {
      const outBases = { ...next.bases, first: false };
      const revAdv = advanceAllPlusBatterOne(next.bases);

      const confirmSnapshot = buildSnapshot(next, {
        bases: outBases,
        outs: next.outs + 2,
        balls: 0,
        strikes: 0,
        addedRuns: 0,
        logMessage: '내야 뜬공 병살(IFD)! 1루 주자와 타자 동시 아웃 (더블플레이)!',
      });
      const reverseSnapshot = buildSnapshot(next, {
        bases: revAdv.bases,
        outs: next.outs,
        balls: 0,
        strikes: 0,
        addedRuns: revAdv.runs,
        logMessage: `내야 뜬공 병살 번복! 타자 1루 세이프, 주자 진루${revAdv.runs > 0 ? ` (${revAdv.runs}득점!)` : ''}`,
      });

      return presentOrCommitChallenge(next, {
        challengerTeam: offenseTeam,
        callSummary: '내야 뜬공 병살(IFD) 2아웃 판정',
        isHighLeverage: true,
        confirmSnapshot,
        reverseSnapshot,
      });
    }

    // --- Post-bat Defense: LDP (Lineout Double Play on HT) ---
    case 'LDP': {
      const occupied = getOccupiedBases(next.bases);
      if (targetBase && next.bases[targetBase]) {
        return resolveRunnerSelection(
          {
            ...next,
            phase: 'AWAIT_RUNNER_SELECT',
            pendingRunnerSelection: {
              reason: 'LDP',
              title: '직선타 병살(LDP) 주자 선택',
              subtitle: '타자와 함께 아웃시킬 주자 1명을 선택하세요.',
              occupiedBases: occupied,
            },
          },
          targetBase
        );
      }
      if (occupied.length <= 1) {
        return resolveRunnerSelection(
          {
            ...next,
            phase: 'AWAIT_RUNNER_SELECT',
            pendingRunnerSelection: {
              reason: 'LDP',
              title: '직선타 병살(LDP) 주자 선택',
              subtitle: '타자와 함께 아웃시킬 주자 1명을 선택하세요.',
              occupiedBases: occupied,
            },
          },
          occupied[0] ?? 'first'
        );
      }
      return {
        ...next,
        phase: 'AWAIT_RUNNER_SELECT',
        pendingRunnerSelection: {
          reason: 'LDP',
          title: '직선타 병살(LDP) 주자 선택',
          subtitle: '타자와 함께 아웃시킬 주자 1명을 선택하세요.',
          occupiedBases: occupied,
        },
        logMessage: '직선타 병살(LDP)! 아웃시킬 주자를 선택하세요.',
      };
    }

    // --- Post-bat Defense: RHB (Runner Hit By Batted Ball) ---
    case 'RHB': {
      const eligible: BaseKey[] = [];
      if (next.bases.second) eligible.push('second');
      if (next.bases.first) eligible.push('first');

      if (targetBase && eligible.includes(targetBase)) {
        return resolveRunnerSelection(
          {
            ...next,
            phase: 'AWAIT_RUNNER_SELECT',
            pendingRunnerSelection: {
              reason: 'RHB',
              title: '타구 맞은 주자(RHB) 선택',
              subtitle: '타구에 맞아 아웃될 주자(1루/2루)를 선택하세요.',
              occupiedBases: eligible,
            },
          },
          targetBase
        );
      }
      if (eligible.length <= 1) {
        return resolveRunnerSelection(
          {
            ...next,
            phase: 'AWAIT_RUNNER_SELECT',
            pendingRunnerSelection: {
              reason: 'RHB',
              title: '타구 맞은 주자(RHB) 선택',
              subtitle: '타구에 맞아 아웃될 주자(1루/2루)를 선택하세요.',
              occupiedBases: eligible,
            },
          },
          eligible[0] ?? 'first'
        );
      }
      return {
        ...next,
        phase: 'AWAIT_RUNNER_SELECT',
        pendingRunnerSelection: {
          reason: 'RHB',
          title: '타구 맞은 주자(RHB) 선택',
          subtitle: '타구에 맞아 아웃될 주자(1루/2루)를 선택하세요.',
          occupiedBases: eligible,
        },
        logMessage: '타구 맞은 주자(RHB)! 아웃시킬 주자(1루/2루)를 선택하세요.',
      };
    }

    // --- Post-bat Defense: A3F / AHF ---
    case 'A3F': {
      const willBeThirdOut = next.outs + 2 >= 3;
      const outBases = { ...next.bases, second: false };
      let outRuns = 0;
      if (!willBeThirdOut) {
        if (next.pendingBat === 'FA') {
          if (next.bases.third) {
            outRuns = 1;
            outBases.third = false;
          }
          if (next.bases.first) {
            outBases.second = true;
            outBases.first = false;
          }
        } else if (next.pendingBat === 'F2' && next.bases.third) {
          outRuns = 1;
          outBases.third = false;
        }
      }

      const revBases = { ...next.bases, second: false, third: true };
      let revRuns = 0;
      if (next.bases.third) revRuns = 1;
      if (next.pendingBat === 'FA' && next.bases.first) {
        revBases.second = true;
        revBases.first = false;
      }

      const confirmSnapshot = buildSnapshot(next, {
        bases: outBases,
        outs: next.outs + 2,
        balls: 0,
        strikes: 0,
        addedRuns: outRuns,
        logMessage: `3루 보살(A3F)! 타자 및 2루 태그업 주자 더블 아웃!${outRuns > 0 ? ' (3루 주자 득점)' : ''}`,
      });
      const reverseSnapshot = buildSnapshot(next, {
        bases: revBases,
        outs: next.outs + 1,
        balls: 0,
        strikes: 0,
        addedRuns: revRuns,
        logMessage: `3루 태그업 세이프 번복! 타자만 아웃, 2루 주자 3루 안착${revRuns > 0 ? ' (3루 득점)' : ''}`,
      });

      return presentOrCommitChallenge(next, {
        challengerTeam: offenseTeam,
        callSummary: '희생플라이 3루 보살(A3F) 더블 아웃 판정',
        isHighLeverage: true,
        confirmSnapshot,
        reverseSnapshot,
      });
    }

    case 'AHF': {
      const willBeThirdOut = next.outs + 2 >= 3;
      const outBases = { ...next.bases, third: false };
      if (!willBeThirdOut && next.pendingBat === 'FA') {
        outBases.third = next.bases.second;
        outBases.second = next.bases.first;
        outBases.first = false;
      }

      const revBases = { ...next.bases, third: false };
      if (next.pendingBat === 'FA') {
        revBases.third = next.bases.second;
        revBases.second = next.bases.first;
        revBases.first = false;
      }

      const confirmSnapshot = buildSnapshot(next, {
        bases: outBases,
        outs: next.outs + 2,
        balls: 0,
        strikes: 0,
        addedRuns: 0,
        logMessage: '홈 보살(AHF)! 3루 태그업 주자 홈에서 아웃 (득점 취소, 더블 아웃)!',
      });
      const reverseSnapshot = buildSnapshot(next, {
        bases: revBases,
        outs: next.outs + 1,
        balls: 0,
        strikes: 0,
        addedRuns: 1,
        logMessage: '홈 태그업 세이프 번복! 3루 주자 득점 인정 (타자만 아웃)',
      });

      return presentOrCommitChallenge(next, {
        challengerTeam: offenseTeam,
        callSummary: '희생플라이 홈 보살(AHF) 더블 아웃 판정',
        isHighLeverage: true,
        confirmSnapshot,
        reverseSnapshot,
      });
    }

    // --- Post-bat Offense: E (Error) / IOB (Obstruction) ---
    case 'E':
    case 'IOB': {
      const adv = advanceAllPlusBatterOne(next.bases);
      const label = card.code === 'E' ? '수비 실책(E)' : '야수의 주루 방해(IOB)';
      const confirmSnapshot = buildSnapshot(next, {
        bases: adv.bases,
        outs: next.outs,
        balls: 0,
        strikes: 0,
        addedRuns: adv.runs,
        logMessage: `${label}! 아웃 무효, 타자 1루 출루 및 전원 진루${adv.runs > 0 ? ` (${adv.runs}득점!)` : ''}`,
      });
      const reverseSnapshot = computeBatOrDefenseCardSnapshot(next);

      return presentOrCommitChallenge(next, {
        challengerTeam: defenseTeam,
        callSummary: `${label} 세이프 판정`,
        isHighLeverage: adv.runs > 0 || next.outs >= 1 || next.pendingDefenseBatCard !== null,
        confirmSnapshot,
        reverseSnapshot,
      });
    }

    // --- Post-hit Offense (1H1E — blocks assists!) ---
    case '1H1E': {
      const hitFace = next.pendingHit!;
      const info = HIT_FACE_MAP[hitFace];
      const enhanced = computeHitWith1H1E(next, hitFace);
      const normal = computeBaseHit(next, hitFace);

      const confirmSnapshot = buildSnapshot(next, {
        bases: enhanced.bases,
        outs: next.outs,
        balls: 0,
        strikes: 0,
        addedRuns: enhanced.runs,
        logMessage: `원히트 원에러(1H1E)! ${info.label} + 전원 1베이스 추가 진루${enhanced.runs > 0 ? ` (${enhanced.runs}득점!)` : ''}`,
      });
      const reverseSnapshot = buildSnapshot(next, {
        bases: normal.bases,
        outs: next.outs,
        balls: 0,
        strikes: 0,
        addedRuns: normal.runs,
        logMessage: `실책 취소! 일반 ${info.label}(${hitFace})로 정정${normal.runs > 0 ? ` (${normal.runs}득점)` : ''}`,
      });

      return presentOrCommitChallenge(next, {
        challengerTeam: defenseTeam,
        callSummary: '원히트 원에러(1H1E) 추가 진루 판정',
        isHighLeverage: enhanced.runs > normal.runs || enhanced.bases.third,
        confirmSnapshot,
        reverseSnapshot,
      });
    }

    // --- Post-hit Defense Assists (A2 / A3H / AHH) ---
    case 'A2': {
      const hitFace = next.pendingHit!;
      const info = HIT_FACE_MAP[hitFace];
      const normal = computeBaseHit(next, hitFace);
      const assistBases = { ...normal.bases, second: false };

      const confirmSnapshot = buildSnapshot(next, {
        bases: assistBases,
        outs: next.outs + 1,
        balls: 0,
        strikes: 0,
        addedRuns: normal.runs,
        logMessage: `2루 보살(A2)! 타자 주자 2루에서 아웃${normal.runs > 0 ? ` (기존 주자 ${normal.runs}득점 유지)` : ''}`,
      });
      const reverseSnapshot = buildSnapshot(next, {
        bases: normal.bases,
        outs: next.outs,
        balls: 0,
        strikes: 0,
        addedRuns: normal.runs,
        logMessage: `2루 세이프 번복! ${info.label}(${hitFace}) 인정${normal.runs > 0 ? ` (${normal.runs}득점!)` : ''}`,
      });

      return presentOrCommitChallenge(next, {
        challengerTeam: offenseTeam,
        callSummary: '2루 보살(A2) 아웃 판정',
        isHighLeverage: true,
        confirmSnapshot,
        reverseSnapshot,
      });
    }

    case 'A3H': {
      const hitFace = next.pendingHit!;
      const info = HIT_FACE_MAP[hitFace];
      const normal = computeBaseHit(next, hitFace);
      const assistBases = { ...normal.bases, third: false };

      const confirmSnapshot = buildSnapshot(next, {
        bases: assistBases,
        outs: next.outs + 1,
        balls: 0,
        strikes: 0,
        addedRuns: normal.runs,
        logMessage: `3루 보살(A3H)! 3루로 달리던 1루 주자 아웃${normal.runs > 0 ? ` (${normal.runs}득점 유지)` : ''}`,
      });
      const reverseSnapshot = buildSnapshot(next, {
        bases: normal.bases,
        outs: next.outs,
        balls: 0,
        strikes: 0,
        addedRuns: normal.runs,
        logMessage: `3루 세이프 번복! ${info.label}(${hitFace}) 1루 주자 3루 안착`,
      });

      return presentOrCommitChallenge(next, {
        challengerTeam: offenseTeam,
        callSummary: '3루 보살(A3H) 아웃 판정',
        isHighLeverage: true,
        confirmSnapshot,
        reverseSnapshot,
      });
    }

    case 'AHH': {
      const hitFace = next.pendingHit!;
      const info = HIT_FACE_MAP[hitFace];
      const normal = computeBaseHit(next, hitFace);
      const reducedRuns = Math.max(0, normal.runs - 1);

      const confirmSnapshot = buildSnapshot(next, {
        bases: normal.bases,
        outs: next.outs + 1,
        balls: 0,
        strikes: 0,
        addedRuns: reducedRuns,
        logMessage: '홈 보살(AHH)! 홈으로 쇄도하던 2루 주자 아웃 (득점 취소)!',
      });
      const reverseSnapshot = buildSnapshot(next, {
        bases: normal.bases,
        outs: next.outs,
        balls: 0,
        strikes: 0,
        addedRuns: normal.runs,
        logMessage: `홈 세이프 번복! ${info.label}(${hitFace}) 2루 주자 득점 인정!`,
      });

      return presentOrCommitChallenge(next, {
        challengerTeam: offenseTeam,
        callSummary: '홈 보살(AHH) 아웃 판정',
        isHighLeverage: true,
        confirmSnapshot,
        reverseSnapshot,
      });
    }

    default:
      return state;
  }
}

// ==========================================
// Resolution Helpers
// ==========================================

function computeHomeRunSnapshot(state: GameState, isCenterHR: boolean): PlayOutcomeSnapshot {
  const runners =
    (state.bases.first ? 1 : 0) +
    (state.bases.second ? 1 : 0) +
    (state.bases.third ? 1 : 0);
  const totalRuns = runners + 1;
  const hrLabel =
    totalRuns === 4
      ? '만루 홈런!'
      : totalRuns === 3
      ? '쓰리런 홈런!'
      : totalRuns === 2
      ? '투런 홈런!'
      : '솔로 홈런!';
  const prefix = isCenterHR ? '중월 홈런(HRC) 확정! ' : '';
  return buildSnapshot(state, {
    bases: emptyBases(),
    outs: state.outs,
    balls: 0,
    strikes: 0,
    addedRuns: totalRuns,
    logMessage: `${prefix}${hrLabel} (${totalRuns}득점!)`,
  });
}

function resolveProHomeRunWithChallenge(state: GameState): GameState {
  const confirmSnapshot = computeHomeRunSnapshot(state, false);
  const reverseSnapshot = buildSnapshot(state, {
    bases: state.bases,
    outs: state.outs + 1,
    balls: 0,
    strikes: 0,
    addedRuns: 0,
    logMessage: '홈런 판정 번복! 펜스 앞 포구 아웃 (득점 취소)!',
  });

  return presentOrCommitChallenge(state, {
    challengerTeam: getDefenseTeam(state),
    callSummary: '홈런(HR) 판정',
    isHighLeverage: true,
    confirmSnapshot,
    reverseSnapshot,
  });
}

function resolveStealSuccess(state: GameState): GameState {
  const code = state.pendingCard?.card.code;
  const bases = { ...state.bases };
  const outBases = { ...state.bases };
  let runs = 0;
  let label = '도루';

  if (code === 'SB2') {
    bases.first = false;
    bases.second = true;
    outBases.first = false;
    label = '2루 도루(SB2)';
  } else if (code === 'SB3') {
    bases.second = false;
    bases.third = true;
    outBases.second = false;
    if (state.pendingCard?.rnhDoubleSteal && state.bases.first) {
      bases.first = false;
      bases.second = true;
      outBases.first = false;
      outBases.second = true;
      label = '런앤드히트 더블스틸';
    } else {
      label = '3루 도루(SB3)';
    }
  } else if (code === 'SBH') {
    bases.third = false;
    outBases.third = false;
    runs = 1;
    label = '홈스틸(SBH)';
  }

  const confirmSnapshot = buildSnapshot(state, {
    bases,
    outs: state.outs,
    balls: state.balls,
    strikes: state.strikes,
    addedRuns: runs,
    logMessage: `${label} 성공!${runs > 0 ? ' 1득점!' : ''}`,
  });
  const reverseSnapshot = buildSnapshot(state, {
    bases: outBases,
    outs: state.outs + 1,
    balls: state.balls,
    strikes: state.strikes,
    addedRuns: 0,
    logMessage: `${label} 태그 아웃으로 번복! 주자 아웃!`,
  });

  return presentOrCommitChallenge(state, {
    challengerTeam: getDefenseTeam(state),
    callSummary: `${label} 세이프 판정`,
    isHighLeverage: code === 'SBH' || code === 'SB3' || state.outs === 2,
    confirmSnapshot,
    reverseSnapshot,
  });
}

function resolvePickoffSuccess(state: GameState): GameState {
  const code = state.pendingCard?.card.code;
  const bases = { ...state.bases };
  let label = '견제사';

  if (code === 'PO1' || code === 'CO1') {
    bases.first = false;
    label = code === 'CO1' ? '포수 1루 견제사(CO1)' : '1루 견제사(PO1)';
  } else if (code === 'PO2') {
    bases.second = false;
    label = '2루 견제사(PO2)';
  } else if (code === 'CO3') {
    bases.third = false;
    label = '포수 3루 견제사(CO3)';
  }

  const confirmSnapshot = buildSnapshot(state, {
    bases,
    outs: state.outs + 1,
    balls: state.balls,
    strikes: state.strikes,
    addedRuns: 0,
    logMessage: `${label} 성공! 주자 아웃!`,
  });
  const reverseSnapshot = buildSnapshot(state, {
    bases: { ...state.bases },
    outs: state.outs,
    balls: state.balls,
    strikes: state.strikes,
    addedRuns: 0,
    logMessage: '견제 세이프 번복! 주자 귀루 성공!',
  });

  return presentOrCommitChallenge(state, {
    challengerTeam: getOffenseTeam(state),
    callSummary: `${label} 아웃 판정`,
    isHighLeverage: code === 'PO2' || code === 'CO3' || state.outs >= 1,
    confirmSnapshot,
    reverseSnapshot,
  });
}

function resolveBuntSuccess(state: GameState): GameState {
  const code = state.pendingCard?.card.code;
  const offenseTeam = getOffenseTeam(state);
  const defenseTeam = getDefenseTeam(state);

  if (code === 'SQ2') {
    const adv = advanceAllPlusBatterOne(state.bases);
    const confirmSnapshot = buildSnapshot(state, {
      bases: adv.bases,
      outs: state.outs,
      balls: 0,
      strikes: 0,
      addedRuns: adv.runs,
      logMessage: '스퀴즈 2(SQ2) 대성공! 3루 주자 득점, 타자 1루 세이프!',
    });
    const reverseSnapshot = buildSnapshot(state, {
      bases: { ...state.bases },
      outs: state.outs + 1,
      balls: 0,
      strikes: 0,
      addedRuns: 0,
      logMessage: '스퀴즈 2(SQ2) 번복! 타자 아웃 및 득점·진루 취소!',
    });

    return presentOrCommitChallenge(state, {
      challengerTeam: defenseTeam,
      callSummary: '스퀴즈 2(SQ2) 세이프 판정',
      isHighLeverage: true,
      confirmSnapshot,
      reverseSnapshot,
    });
  }

  const adv = advanceAllRunnersOne(state.bases);
  const safeAdv = advanceAllPlusBatterOne(state.bases);
  const label = code === 'SQ1' ? '스퀴즈 1(SQ1)' : '희생번트(SB)';

  const confirmSnapshot = buildSnapshot(state, {
    bases: adv.bases,
    outs: state.outs + 1,
    balls: 0,
    strikes: 0,
    addedRuns: adv.runs,
    logMessage: `${label} 성공! 타자 아웃, 모든 주자 1루 진루${adv.runs > 0 ? ` (${adv.runs}득점!)` : ''}`,
  });
  const reverseSnapshot = buildSnapshot(state, {
    bases: safeAdv.bases,
    outs: state.outs,
    balls: 0,
    strikes: 0,
    addedRuns: safeAdv.runs,
    logMessage: `${label} 1루 세이프 번복! 타자 1루 출루 및 주자 진루${safeAdv.runs > 0 ? ` (${safeAdv.runs}득점!)` : ''}`,
  });

  return presentOrCommitChallenge(state, {
    challengerTeam: offenseTeam,
    callSummary: `${label} 타자 아웃 판정`,
    isHighLeverage: code === 'SQ1' || state.outs === 1,
    confirmSnapshot,
    reverseSnapshot,
  });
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
    if (state.activeRunPlay === 'RNH') {
      // RNH on C -> consume RNH, switch to HNR batting rules, go straight to AWAIT_BAT!
      const consumed = consumePendingRnh(withDice);
      return {
        ...consumed,
        pendingPitch: null,
        activeRunPlay: 'HNR',
        phase: 'AWAIT_BAT',
        logMessage: '런 앤드 히트(RNH) 컨택트! 히트앤드런 타격 규칙으로 타격합니다.',
      };
    }
    return {
      ...withDice,
      pendingPitch: null,
      phase: 'POST_CONTACT_OFFENSE',
      logMessage: '컨택트(C)! 타격 주사위를 굴립니다.',
    };
  }

  if (face === 'B' || face === 'SM') {
    return {
      ...withDice,
      phase: 'POST_PITCH_OFFENSE',
      logMessage: `투구 결과: ${info.label}(${face})`,
    };
  }

  // S or F -> check POST_PITCH_DEFENSE (CO1/CO3 on S, FFO on F)
  return {
    ...withDice,
    phase: 'POST_PITCH_DEFENSE',
    logMessage: `투구 결과: ${info.label}(${face})`,
  };
}

function resolvePendingPitch(state: GameState): GameState {
  const face = state.pendingPitch;
  if (!face) return { ...state, phase: 'PRE_PITCH_OFFENSE' };

  const wasRnh = state.activeRunPlay === 'RNH';

  // F (Foul)
  if (face === 'F') {
    const nextStrikes = state.strikes < 2 ? state.strikes + 1 : 2;
    const rnhNote = wasRnh ? ' (RNH 카드 손패 복귀!)' : '';
    return {
      ...state,
      strikes: nextStrikes,
      pendingPitch: null,
      activeRunPlay: null,
      rnhCardUid: null, // Returned untouched to hand!
      phase: 'PRE_PITCH_OFFENSE',
      logMessage: `파울(F)! 카운트 ${state.balls}B-${nextStrikes}S${rnhNote}`,
    };
  }

  // Consume RNH on S, SM, B
  const next = wasRnh ? consumePendingRnh(state) : state;

  if (face === 'S' || face === 'SM') {
    const nextStrikes = next.strikes + 1;
    if (nextStrikes >= 3) {
      const label = face === 'SM' ? '헛스윙 삼진 아웃!' : '루킹 삼진 아웃!';
      const snap = buildSnapshot(next, {
        bases: next.bases,
        outs: next.outs + 1,
        balls: 0,
        strikes: 0,
        addedRuns: 0,
        logMessage: label,
      });
      return commitSnapshot(next, snap);
    }

    // RNH on S / SM -> Steal attempt (CS2 / CS3 counterable!)
    if (wasRnh && next.bases.first) {
      const stealCode = next.bases.second ? 'SB3' : 'SB2';
      return {
        ...next,
        strikes: nextStrikes,
        pendingPitch: null,
        activeRunPlay: null,
        pendingCard: {
          card: { uid: `rnh_steal_${Date.now()}`, code: stealCode },
          actor: getOffenseTeam(next),
          rnhDoubleSteal: next.bases.first && next.bases.second,
        },
        phase: 'COUNTER_STEAL',
        logMessage: `런 앤드 히트(RNH) ${PITCH_FACE_MAP[face].label}! 주자 도루 시도 (CS 대응 확인)`,
      };
    }

    return {
      ...next,
      strikes: nextStrikes,
      pendingPitch: null,
      activeRunPlay: null,
      phase: 'PRE_PITCH_OFFENSE',
      logMessage: `${PITCH_FACE_MAP[face].label}(${face})! 카운트 ${next.balls}B-${nextStrikes}S`,
    };
  }

  if (face === 'B') {
    const nextBalls = next.balls + 1;
    if (nextBalls >= 4) {
      const walk = applyWalkOrHBP(next.bases);
      const snap = buildSnapshot(next, {
        bases: walk.bases,
        outs: next.outs,
        balls: 0,
        strikes: 0,
        addedRuns: walk.runs,
        logMessage: `볼넷(BB)! 타자 1루 출루${walk.runs > 0 ? ` (밀어내기 ${walk.runs}득점!)` : ''}`,
      });
      return commitSnapshot(next, snap);
    }
    return {
      ...next,
      balls: nextBalls,
      pendingPitch: null,
      activeRunPlay: null,
      phase: 'PRE_PITCH_OFFENSE',
      logMessage: `볼(B)! 카운트 ${nextBalls}B-${next.strikes}S`,
    };
  }

  return { ...next, pendingPitch: null, activeRunPlay: null, phase: 'PRE_PITCH_OFFENSE' };
}

export function applyBatRoll(state: GameState, face: BatFace): GameState {
  const info = BAT_FACE_MAP[face];
  const isHnr = state.activeRunPlay === 'HNR';
  // Under HNR, GF and G3 convert to GA (and GDP is blocked)
  const effectiveFace: BatFace = isHnr && (face === 'GF' || face === 'G3') ? 'GA' : face;

  const withDice: GameState = {
    ...state,
    pendingBat: effectiveFace,
    pendingDefenseBatCard: null,
    iflDeclared: false,
    lastDice: { kind: 'bat', face, label: info.label },
  };

  // 1. Home Run
  if (effectiveFace === 'HR') {
    if (state.config.difficulty === 'advanced') {
      return {
        ...withDice,
        phase: 'POST_HR_OFFENSE',
        logMessage: '홈런(HR)! 공격팀 중월 홈런(HRC) 확인 중...',
      };
    }
    const snap = computeHomeRunSnapshot(withDice, false);
    return commitSnapshot(withDice, snap);
  }

  // 2. HNR special conversion: FO / PO -> Lineout Double Play (LDP)
  if (isHnr && (face === 'FO' || face === 'PO')) {
    if (state.outs >= 2) {
      const snap = buildSnapshot(withDice, {
        bases: state.bases,
        outs: 3,
        balls: 0,
        strikes: 0,
        addedRuns: 0,
        logMessage: `히트앤드런 중 ${info.label}(${face})! 타자 아웃 (3아웃)`,
      });
      return commitSnapshot(withDice, snap);
    }
    const occupied = getOccupiedBases(state.bases);
    if (occupied.length <= 1) {
      return resolveRunnerSelection(
        {
          ...withDice,
          phase: 'AWAIT_RUNNER_SELECT',
          pendingRunnerSelection: {
            reason: 'HNR_FLYOUT',
            title: '히트앤드런 뜬공 병살 주자 선택',
            subtitle: '아웃시킬 주자 1명을 선택하세요.',
            occupiedBases: occupied,
          },
        },
        occupied[0] ?? 'first'
      );
    }
    return {
      ...withDice,
      phase: 'AWAIT_RUNNER_SELECT',
      pendingRunnerSelection: {
        reason: 'HNR_FLYOUT',
        title: '히트앤드런 뜬공 병살 주자 선택',
        subtitle: '타자와 함께 아웃시킬 주자 1명을 선택하세요.',
        occupiedBases: occupied,
      },
      logMessage: `히트앤드런 중 ${info.label}(${face})! 직선타 병살 주자를 선택하세요.`,
    };
  }

  // 3. Hit (HT)
  if (effectiveFace === 'HT') {
    if (state.outs <= 1 && hasAnyRunner(state.bases)) {
      return {
        ...withDice,
        phase: 'POST_BAT_DEFENSE',
        logMessage: '안타(HT)! 수비 카드 확인 중...',
      };
    }
    return {
      ...withDice,
      pendingBat: null,
      phase: 'AWAIT_HIT',
      logMessage: isHnr
        ? '히트앤드런 안타(HT)! 안타 주사위 굴림 (주자 +1루 추가 진루)'
        : '안타(HT)! 파란색 안타 주사위를 굴립니다.',
    };
  }

  // 4. Pro Infield Fly Token check: Pro + 0~1 outs + (1+2B or Loaded) + PO
  if (
    effectiveFace === 'PO' &&
    !isHnr &&
    state.config.difficulty === 'advanced' &&
    state.outs <= 1 &&
    state.bases.first &&
    state.bases.second
  ) {
    return {
      ...withDice,
      phase: 'INFIELD_FLY_CHECK',
      logMessage: '내야 뜬공(PO)! 인필드플라이(IFL) 상황입니다.',
    };
  }

  // 5. All other batting outs -> POST_BAT_DEFENSE -> POST_BAT_OFFENSE_ERROR
  const hnrNote =
    isHnr && (face === 'GF' || face === 'G3')
      ? ' (HNR: GA 진루타로 전환, GDP 불가)'
      : isHnr && (face === 'F2' || face === 'F3' || face === 'FA')
      ? ' (HNR: 주자 진루 불가)'
      : '';

  return {
    ...withDice,
    phase: 'POST_BAT_DEFENSE',
    logMessage: `타격 결과: ${info.label}(${face})${hnrNote}`,
  };
}

function computeBatOrDefenseCardSnapshot(state: GameState): PlayOutcomeSnapshot {
  const defCard = state.pendingDefenseBatCard;
  const face = state.pendingBat;
  const isHnr = state.activeRunPlay === 'HNR';

  if (defCard === 'GTP') {
    return buildSnapshot(state, {
      bases: emptyBases(),
      outs: 3,
      balls: 0,
      strikes: 0,
      addedRuns: 0,
      logMessage: '땅볼 삼중살(GTP)! 주자 2명과 타자 동시 아웃 (즉시 3아웃)!',
    });
  }

  if (defCard === 'GBH') {
    return buildSnapshot(state, {
      bases: { ...state.bases },
      outs: state.outs + 1,
      balls: 0,
      strikes: 0,
      addedRuns: 0,
      logMessage: '주자 묶어두기(GBH)! 주자 진루 차단, 타자만 아웃!',
    });
  }

  if (defCard === 'GDP') {
    const isG3 = face === 'G3';
    const bases = { ...state.bases, first: false };
    let runs = 0;
    if (isG3 && state.outs === 0 && bases.third) {
      bases.third = false;
      runs = 1;
    }
    return buildSnapshot(state, {
      bases,
      outs: state.outs + 2,
      balls: 0,
      strikes: 0,
      addedRuns: runs,
      logMessage: `병살타(GDP) 완성! 2아웃!${runs > 0 ? ' (3루 주자 득점)' : ''}`,
    });
  }

  const willBeThirdOut = state.outs + 1 >= 3;

  // Under HNR, F2 / F3 / FA do NOT allow runner advance (return to original bases)
  if (isHnr && (face === 'F2' || face === 'F3' || face === 'FA')) {
    return buildSnapshot(state, {
      bases: state.bases,
      outs: state.outs + 1,
      balls: 0,
      strikes: 0,
      addedRuns: 0,
      logMessage: `히트앤드런 뜬공(${face})! 주자 원위치 복귀, 타자만 아웃`,
    });
  }

  switch (face) {
    case 'GF': {
      if (willBeThirdOut) {
        return buildSnapshot(state, {
          bases: state.bases,
          outs: 3,
          balls: 0,
          strikes: 0,
          addedRuns: 0,
          logMessage: '땅볼(GF) 아웃!',
        });
      }
      const gf = applyGroundForce(state.bases);
      return buildSnapshot(state, {
        bases: gf.bases,
        outs: state.outs + 1,
        balls: 0,
        strikes: 0,
        addedRuns: 0,
        logMessage: gf.detail,
      });
    }

    case 'G3': {
      if (willBeThirdOut) {
        return buildSnapshot(state, {
          bases: state.bases,
          outs: 3,
          balls: 0,
          strikes: 0,
          addedRuns: 0,
          logMessage: '땅볼(G3) 아웃! (3아웃으로 득점 무효)',
        });
      }
      let runs = 0;
      const beforeGF = { ...state.bases };
      if (beforeGF.third) {
        beforeGF.third = false;
        runs = 1;
      }
      const gf = applyGroundForce(beforeGF);
      return buildSnapshot(state, {
        bases: gf.bases,
        outs: state.outs + 1,
        balls: 0,
        strikes: 0,
        addedRuns: runs,
        logMessage: `${runs > 0 ? '3루 주자 득점! ' : ''}${gf.detail}`,
      });
    }

    case 'GA': {
      if (willBeThirdOut) {
        return buildSnapshot(state, {
          bases: state.bases,
          outs: 3,
          balls: 0,
          strikes: 0,
          addedRuns: 0,
          logMessage: '땅볼(GA) 아웃!',
        });
      }
      const adv = advanceAllRunnersOne(state.bases);
      return buildSnapshot(state, {
        bases: adv.bases,
        outs: state.outs + 1,
        balls: 0,
        strikes: 0,
        addedRuns: adv.runs,
        logMessage: `${isHnr ? '히트앤드런 진루타(GA)' : '진루타 땅볼(GA)'}! 타자 아웃, 전원 1루 진루${adv.runs > 0 ? ` (${adv.runs}득점!)` : ''}`,
      });
    }

    case 'PO':
      return buildSnapshot(state, {
        bases: state.bases,
        outs: state.outs + 1,
        balls: 0,
        strikes: 0,
        addedRuns: 0,
        logMessage: '내야 뜬공(PO)! 타자 아웃 (주자 정지)',
      });

    case 'FO':
      return buildSnapshot(state, {
        bases: state.bases,
        outs: state.outs + 1,
        balls: 0,
        strikes: 0,
        addedRuns: 0,
        logMessage: '외야 뜬공(FO)! 타자 아웃 (주자 정지)',
      });

    case 'F2': {
      if (willBeThirdOut) {
        return buildSnapshot(state, {
          bases: state.bases,
          outs: 3,
          balls: 0,
          strikes: 0,
          addedRuns: 0,
          logMessage: '외야 뜬공(F2) 아웃!',
        });
      }
      let runs = 0;
      const bases = { ...state.bases };
      if (bases.third) {
        runs += 1;
        bases.third = false;
      }
      if (bases.second) {
        bases.third = true;
        bases.second = false;
      }
      const extra =
        runs > 0
          ? ' (3루 주자 득점!)'
          : bases.third && !state.bases.third
          ? ' (2루 주자 3루 진루)'
          : '';
      return buildSnapshot(state, {
        bases,
        outs: state.outs + 1,
        balls: 0,
        strikes: 0,
        addedRuns: runs,
        logMessage: `외야 뜬공(F2)! 타자 아웃${extra}`,
      });
    }

    case 'F3': {
      if (willBeThirdOut) {
        return buildSnapshot(state, {
          bases: state.bases,
          outs: 3,
          balls: 0,
          strikes: 0,
          addedRuns: 0,
          logMessage: '외야 뜬공(F3) 아웃!',
        });
      }
      let runs = 0;
      const bases = { ...state.bases };
      if (bases.third) {
        runs = 1;
        bases.third = false;
      }
      return buildSnapshot(state, {
        bases,
        outs: state.outs + 1,
        balls: 0,
        strikes: 0,
        addedRuns: runs,
        logMessage: `희생플라이(F3)! 타자 아웃.${runs > 0 ? ' 3루 주자 태그업 득점!' : ''}`,
      });
    }

    case 'FA': {
      if (willBeThirdOut) {
        return buildSnapshot(state, {
          bases: state.bases,
          outs: 3,
          balls: 0,
          strikes: 0,
          addedRuns: 0,
          logMessage: '깊은 외야 뜬공(FA) 아웃!',
        });
      }
      const adv = advanceAllRunnersOne(state.bases);
      return buildSnapshot(state, {
        bases: adv.bases,
        outs: state.outs + 1,
        balls: 0,
        strikes: 0,
        addedRuns: adv.runs,
        logMessage: `깊은 뜬공(FA)! 타자 아웃, 전원 1루 진루${adv.runs > 0 ? ` (${adv.runs}득점!)` : ''}`,
      });
    }

    default:
      return buildSnapshot(state, {
        bases: state.bases,
        outs: state.outs + 1,
        balls: 0,
        strikes: 0,
        addedRuns: 0,
        logMessage: '타자 아웃!',
      });
  }
}

function resolvePendingBatOrDefenseCard(state: GameState): GameState {
  const defCard = state.pendingDefenseBatCard;
  const face = state.pendingBat;
  const confirmSnapshot = computeBatOrDefenseCardSnapshot(state);

  const isChallengeable =
    defCard !== null || face === 'GF' || face === 'G3' || face === 'GA';

  if (!isChallengeable) {
    return commitSnapshot(state, confirmSnapshot);
  }

  const revAdv = advanceAllPlusBatterOne(state.bases);
  const reverseSnapshot = buildSnapshot(state, {
    bases: revAdv.bases,
    outs: state.outs,
    balls: 0,
    strikes: 0,
    addedRuns: revAdv.runs,
    logMessage: `세이프 판정으로 번복! 타자 1루 출루, 주자 진루${revAdv.runs > 0 ? ` (${revAdv.runs}득점!)` : ''}`,
  });

  const callLabel =
    defCard === 'GTP'
      ? '땅볼 삼중살(GTP) 3아웃 판정'
      : defCard === 'GDP'
      ? '병살타(GDP) 2아웃 판정'
      : defCard === 'GBH'
      ? '주자 묶어두기(GBH) 아웃 판정'
      : `땅볼(${face}) 아웃 판정`;

  return presentOrCommitChallenge(state, {
    challengerTeam: getOffenseTeam(state),
    callSummary: callLabel,
    isHighLeverage:
      defCard !== null ||
      state.bases.second ||
      state.bases.third ||
      state.outs === 2,
    confirmSnapshot,
    reverseSnapshot,
  });
}

export function applyHitRoll(state: GameState, face: HitFace): GameState {
  const info = HIT_FACE_MAP[face];
  return {
    ...state,
    pendingHit: face,
    lastDice: { kind: 'hit', face, label: info.label },
    phase: 'POST_HIT_OFFENSE',
    logMessage: `안타 결과: ${info.label}(${face})`,
  };
}

function resolvePendingNormalHit(state: GameState): GameState {
  const face = state.pendingHit;
  if (!face) return { ...state, phase: 'PRE_PITCH_OFFENSE' };
  const info = HIT_FACE_MAP[face];
  const isHnr = state.activeRunPlay === 'HNR';
  const hitRes = computeBaseHit(state, face);

  const snap = buildSnapshot(state, {
    bases: hitRes.bases,
    outs: state.outs,
    balls: 0,
    strikes: 0,
    addedRuns: hitRes.runs,
    logMessage: `${isHnr ? '히트앤드런 ' : ''}${info.label}(${face})!${isHnr ? ' (주자 +1루 추가 진루)' : ''}${hitRes.runs > 0 ? ` (${hitRes.runs}타점 득점!)` : ''}`,
  });

  return commitSnapshot(state, snap);
}
