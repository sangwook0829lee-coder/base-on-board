import {
  BAT_FACE_MAP,
  CARD_DEFINITIONS,
  HIT_FACE_MAP,
  PITCH_FACE_MAP,
} from './gameData';
import {
  getChallengesLeft,
  getDefenseTeam,
  getOccupiedBases,
  getOffenseTeam,
  hasAnyRunner,
} from './baseballEngine';
import {
  BaseKey,
  BasesState,
  BatFace,
  CardCode,
  ChallengeCardResult,
  Difficulty,
  GameConfig,
  GameState,
  HitFace,
  PendingChallenge,
  PendingRunnerSelection,
  PitchFace,
  PlayOutcomeSnapshot,
  TeamSide,
} from './types';

export type CompanionStep =
  | 'PITCH_INPUT'
  | 'CONTACT_INPUT'
  | 'HIT_INPUT'
  | 'COUNTER_PROMPT'
  | 'CONFIRM_PLAY'
  | 'RUNNER_SELECT'
  | 'HALF_INNING_OVER'
  | 'GAME_OVER';

export interface CompanionCenterBanner {
  kind: 'dice' | 'card' | 'info';
  code: string;
  label: string;
  color: 'white' | 'yellow' | 'blue' | 'offense' | 'defense' | 'amber';
}

export interface CompanionCounterPrompt {
  counterType: 'POE' | 'CS' | 'BD' | 'E';
  question: string;
  counterLabel: string;
  passLabel: string;
  sourceCode: CardCode;
  rnhDoubleSteal?: boolean;
  /** Snapshot of bases/counts before the counterable card was tapped */
  preState: CompanionState;
}

export interface CompanionRetroPitch {
  pitchFace: PitchFace;
  prePitchState: CompanionState;
}

export interface CompanionPendingPlay {
  kind: 'PITCH' | 'BAT' | 'HIT' | 'CARD';
  summary: string;
  batFace?: BatFace;
  hitFace?: HitFace;
  oneH1EApplied?: boolean;
  defenseBatCard?: 'GDP' | 'GBH' | 'GTP';
  /** Pre-play state before the current bat/hit/card was applied (used for reaction cards) */
  prePlayState: CompanionState;
  confirmSnapshot: PlayOutcomeSnapshot;
  challenge: PendingChallenge | null;
}

export interface CompanionState {
  /** Reuse core GameState fields for Scoreboard, Diamond, GameOverScreen */
  game: GameState;
  step: CompanionStep;
  activeRunPlay: 'HNR' | 'RNH' | null;
  iflDeclared: boolean;
  retroPitch: CompanionRetroPitch | null;
  counterPrompt: CompanionCounterPrompt | null;
  pendingPlay: CompanionPendingPlay | null;
  runnerSelection: PendingRunnerSelection | null;
  banner: CompanionCenterBanner | null;
}

// ==========================================
// Difficulty & Card Filter Helpers
// ==========================================

export function isCardAllowed(code: CardCode, difficulty: Difficulty): boolean {
  const def = CARD_DEFINITIONS[code];
  if (!def) return false;
  if (difficulty === 'lite') return def.tier === 'lite';
  if (difficulty === 'intermediate') return def.tier !== 'advanced';
  return true;
}

function emptyBases(): BasesState {
  return { first: false, second: false, third: false };
}

function cloneInningScores(scores: { away: (number | null)[]; home: (number | null)[] }) {
  return { away: [...scores.away], home: [...scores.home] };
}

function addRuns(
  game: GameState,
  runs: number
): {
  awayScore: number;
  homeScore: number;
  inningScores: { away: (number | null)[]; home: (number | null)[] };
} {
  const scores = cloneInningScores(game.inningScores);
  let awayScore = game.awayScore;
  let homeScore = game.homeScore;
  if (runs <= 0) return { awayScore, homeScore, inningScores: scores };
  const batting = getOffenseTeam(game);
  const idx = game.inning - 1;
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
  game: GameState,
  o: {
    bases: BasesState;
    outs: number;
    balls: number;
    strikes: number;
    addedRuns: number;
    logMessage: string;
  }
): PlayOutcomeSnapshot {
  const scored = addRuns(game, o.addedRuns);
  return {
    bases: { ...o.bases },
    outs: Math.min(3, o.outs),
    balls: o.balls,
    strikes: o.strikes,
    awayScore: scored.awayScore,
    homeScore: scored.homeScore,
    inningScores: scored.inningScores,
    logMessage: o.logMessage,
  };
}

function isWalkOff(game: GameState, awayScore: number, homeScore: number): boolean {
  return (
    game.half === 'bottom' &&
    game.inning >= game.config.innings &&
    homeScore > awayScore
  );
}

function advanceAllRunnersOne(bases: BasesState): { bases: BasesState; runs: number } {
  return {
    bases: { first: false, second: bases.first, third: bases.second },
    runs: bases.third ? 1 : 0,
  };
}

function advanceAllPlusBatterOne(bases: BasesState): { bases: BasesState; runs: number } {
  return {
    bases: { first: true, second: bases.first, third: bases.second },
    runs: bases.third ? 1 : 0,
  };
}

function applyWalkOrHBP(bases: BasesState): { bases: BasesState; runs: number } {
  let runs = 0;
  let second = bases.second;
  let third = bases.third;
  if (bases.first) {
    if (bases.second) {
      if (bases.third) runs += 1;
      third = true;
    }
    second = true;
  }
  return { bases: { first: true, second, third }, runs };
}

function applyGroundForce(bases: BasesState): { bases: BasesState; detail: string } {
  if (!bases.first) {
    return { bases: { ...bases }, detail: '땅볼 타자 아웃! (주자 정지)' };
  }
  if (bases.second && bases.third) {
    return {
      bases: { first: true, second: true, third: true },
      detail: '만루 땅볼! 홈에서 포스 아웃 (타자 1루)',
    };
  }
  if (bases.second) {
    return {
      bases: { first: true, second: true, third: bases.third },
      detail: '땅볼! 3루 포스 아웃 (타자 1루)',
    };
  }
  return {
    bases: { first: true, second: false, third: bases.third },
    detail: '땅볼! 2루 포스 아웃 (타자 1루)',
  };
}

function computeHitBases(
  bases: BasesState,
  face: HitFace,
  isHnr: boolean
): { bases: BasesState; runs: number } {
  let runs = 0;
  let next: BasesState = emptyBases();
  if (isHnr) {
    switch (face) {
      case 'iH':
      case 'L1':
      case 'C1':
      case 'R1':
        if (bases.third) runs += 1;
        if (bases.second) runs += 1;
        next = { first: true, second: false, third: bases.first };
        break;
      case 'L2':
      case 'C2':
      case 'R2':
        runs = (bases.first ? 1 : 0) + (bases.second ? 1 : 0) + (bases.third ? 1 : 0);
        next = { first: true, second: false, third: false };
        break;
      case 'D2':
      case 'D3':
        runs = (bases.first ? 1 : 0) + (bases.second ? 1 : 0) + (bases.third ? 1 : 0);
        next = { first: false, second: true, third: false };
        break;
      case 'T3':
        runs = (bases.first ? 1 : 0) + (bases.second ? 1 : 0) + (bases.third ? 1 : 0);
        next = { first: false, second: false, third: true };
        break;
    }
    return { bases: next, runs };
  }

  switch (face) {
    case 'iH':
    case 'L1':
    case 'C1':
    case 'R1':
      if (bases.third) runs += 1;
      next = { first: true, second: bases.first, third: bases.second };
      break;
    case 'L2':
    case 'C2':
    case 'R2':
      if (bases.third) runs += 1;
      if (bases.second) runs += 1;
      next = { first: true, second: false, third: bases.first };
      break;
    case 'D2':
      if (bases.third) runs += 1;
      if (bases.second) runs += 1;
      next = { first: false, second: true, third: bases.first };
      break;
    case 'D3':
      runs = (bases.first ? 1 : 0) + (bases.second ? 1 : 0) + (bases.third ? 1 : 0);
      next = { first: false, second: true, third: false };
      break;
    case 'T3':
      runs = (bases.first ? 1 : 0) + (bases.second ? 1 : 0) + (bases.third ? 1 : 0);
      next = { first: false, second: false, third: true };
      break;
  }
  return { bases: next, runs };
}

function applySnapshotPreview(game: GameState, snap: PlayOutcomeSnapshot): GameState {
  return {
    ...game,
    bases: { ...snap.bases },
    outs: snap.outs,
    balls: snap.balls,
    strikes: snap.strikes,
    awayScore: snap.awayScore,
    homeScore: snap.homeScore,
    inningScores: cloneInningScores(snap.inningScores),
    logMessage: snap.logMessage,
  };
}

function commitToNextPitch(
  state: CompanionState,
  snap: PlayOutcomeSnapshot,
  banner?: CompanionCenterBanner | null
): CompanionState {
  const nextGame = applySnapshotPreview(state.game, snap);

  if (isWalkOff(nextGame, nextGame.awayScore, nextGame.homeScore)) {
    return {
      ...state,
      game: {
        ...nextGame,
        phase: 'GAME_OVER',
        winner: 'home',
        walkOff: true,
        logMessage: `끝내기! ${nextGame.homeTeamName} 승리! (${snap.logMessage})`,
      },
      step: 'GAME_OVER',
      activeRunPlay: null,
      iflDeclared: false,
      retroPitch: null,
      counterPrompt: null,
      pendingPlay: null,
      runnerSelection: null,
      banner: banner ?? state.banner,
    };
  }

  if (nextGame.outs < 3) {
    return {
      ...state,
      game: { ...nextGame, phase: 'AWAIT_PITCH' },
      step: 'PITCH_INPUT',
      activeRunPlay: null,
      iflDeclared: false,
      retroPitch: null,
      counterPrompt: null,
      pendingPlay: null,
      runnerSelection: null,
      banner: banner !== undefined ? banner : state.banner,
    };
  }

  // 3 outs -> check game over or half-inning over
  const retiredGame: GameState = {
    ...nextGame,
    outs: 3,
    balls: 0,
    strikes: 0,
    bases: emptyBases(),
  };

  const isFinalOrExtra = retiredGame.inning >= retiredGame.config.innings;
  if (
    retiredGame.half === 'top' &&
    isFinalOrExtra &&
    retiredGame.homeScore > retiredGame.awayScore
  ) {
    return {
      ...state,
      game: {
        ...retiredGame,
        phase: 'GAME_OVER',
        winner: 'home',
        logMessage: `${snap.logMessage} — 경기 종료! ${retiredGame.homeTeamName} 승리!`,
      },
      step: 'GAME_OVER',
      activeRunPlay: null,
      iflDeclared: false,
      retroPitch: null,
      counterPrompt: null,
      pendingPlay: null,
      runnerSelection: null,
      banner: banner ?? state.banner,
    };
  }

  if (retiredGame.half === 'bottom' && isFinalOrExtra) {
    if (retiredGame.homeScore !== retiredGame.awayScore) {
      const winner: TeamSide =
        retiredGame.homeScore > retiredGame.awayScore ? 'home' : 'away';
      const winName =
        winner === 'home' ? retiredGame.homeTeamName : retiredGame.awayTeamName;
      return {
        ...state,
        game: {
          ...retiredGame,
          phase: 'GAME_OVER',
          winner,
          logMessage: `${snap.logMessage} — 경기 종료! ${winName} 승리!`,
        },
        step: 'GAME_OVER',
        activeRunPlay: null,
        iflDeclared: false,
        retroPitch: null,
        counterPrompt: null,
        pendingPlay: null,
        runnerSelection: null,
        banner: banner ?? state.banner,
      };
    }
    if (!retiredGame.config.extraInnings) {
      return {
        ...state,
        game: {
          ...retiredGame,
          phase: 'GAME_OVER',
          winner: 'draw',
          logMessage: `${snap.logMessage} — 경기 종료! 무승부!`,
        },
        step: 'GAME_OVER',
        activeRunPlay: null,
        iflDeclared: false,
        retroPitch: null,
        counterPrompt: null,
        pendingPlay: null,
        runnerSelection: null,
        banner: banner ?? state.banner,
      };
    }
  }

  return {
    ...state,
    game: {
      ...retiredGame,
      phase: 'HALF_INNING_OVER',
      logMessage: '3아웃 공수 교대! 손에 남은 카드를 모두 버리고 새 카드 4장을 받으세요.',
    },
    step: 'HALF_INNING_OVER',
    activeRunPlay: null,
    iflDeclared: false,
    retroPitch: null,
    counterPrompt: null,
    pendingPlay: null,
    runnerSelection: null,
    banner: {
      kind: 'info',
      code: '3 OUT',
      label: '공수 교대 · 새 카드 4장',
      color: 'defense',
    },
  };
}

// ==========================================
// Initialization & Half-Inning Transition
// ==========================================

export function createInitialCompanionState(config: GameConfig): CompanionState {
  let teamAIsAway: boolean;
  if (config.firstAttack === 'first') {
    teamAIsAway = true;
  } else if (config.firstAttack === 'second') {
    teamAIsAway = false;
  } else {
    teamAIsAway = Math.random() < 0.5;
  }

  const awayTeamName = teamAIsAway ? config.playerTeamName : config.aiTeamName;
  const homeTeamName = teamAIsAway ? config.aiTeamName : config.playerTeamName;

  const awayInnings: (number | null)[] = Array(config.innings).fill(null);
  const homeInnings: (number | null)[] = Array(config.innings).fill(null);
  awayInnings[0] = 0;

  const game: GameState = {
    config,
    awayTeamName,
    homeTeamName,
    awayControl: 'human',
    homeControl: 'human',
    inning: 1,
    half: 'top',
    balls: 0,
    strikes: 0,
    outs: 0,
    bases: emptyBases(),
    awayScore: 0,
    homeScore: 0,
    inningScores: { away: awayInnings, home: homeInnings },
    challengesRemaining: {
      away: config.challengesPerTeam,
      home: config.challengesPerTeam,
    },
    challengeDeck: { drawPile: [], discardPile: [] },
    pendingChallenge: null,
    offenseDeck: { drawPile: [], discardPile: [] },
    defenseDeck: { drawPile: [], discardPile: [] },
    offenseHand: [],
    defenseHand: [],
    phase: 'AWAIT_PITCH',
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
    logMessage: `2인 실물 연계 시작! 1회 초 ${awayTeamName} 공격 — 각 팀 카드 4장을 뽑으세요.`,
    winner: null,
    walkOff: false,
  };

  return {
    game,
    step: 'PITCH_INPUT',
    activeRunPlay: null,
    iflDeclared: false,
    retroPitch: null,
    counterPrompt: null,
    pendingPlay: null,
    runnerSelection: null,
    banner: null,
  };
}

export function companionStartNextHalfInning(state: CompanionState): CompanionState {
  if (state.step !== 'HALF_INNING_OVER') return state;
  const g = state.game;
  const nextHalf = g.half === 'top' ? 'bottom' : 'top';
  const nextInning = g.half === 'top' ? g.inning : g.inning + 1;

  const awayInnings = [...g.inningScores.away];
  const homeInnings = [...g.inningScores.home];
  const idx = nextInning - 1;
  while (awayInnings.length <= idx) awayInnings.push(null);
  while (homeInnings.length <= idx) homeInnings.push(null);

  if (nextHalf === 'top') awayInnings[idx] = 0;
  else homeInnings[idx] = 0;

  const battingName = nextHalf === 'top' ? g.awayTeamName : g.homeTeamName;
  const halfLabel = nextHalf === 'top' ? '초' : '말';

  return {
    ...state,
    game: {
      ...g,
      inning: nextInning,
      half: nextHalf,
      balls: 0,
      strikes: 0,
      outs: 0,
      bases: emptyBases(),
      inningScores: { away: awayInnings, home: homeInnings },
      phase: 'AWAIT_PITCH',
      logMessage: `${nextInning}회 ${halfLabel} ${battingName} 공격! 새 카드 4장을 들고 투구를 입력하세요.`,
    },
    step: 'PITCH_INPUT',
    activeRunPlay: null,
    iflDeclared: false,
    retroPitch: null,
    counterPrompt: null,
    pendingPlay: null,
    runnerSelection: null,
    banner: null,
  };
}

// ==========================================
// Step ①: Pitch Input (Fast 1-Tap + Retroactive Cards)
// ==========================================

export function companionInputPitch(
  state: CompanionState,
  face: PitchFace
): CompanionState {
  if (state.step !== 'PITCH_INPUT') return state;
  const g = state.game;
  const info = PITCH_FACE_MAP[face];
  const banner: CompanionCenterBanner = {
    kind: 'dice',
    code: face,
    label: `투구 · ${info.label}`,
    color: 'white',
  };

  // [C] Contact -> immediately transition to CONTACT_INPUT
  if (face === 'C') {
    const isRnh = state.activeRunPlay === 'RNH';
    return {
      ...state,
      game: {
        ...g,
        logMessage: isRnh
          ? '런앤드히트(RNH) 컨택트! 히트앤드런 규칙으로 타격 주사위를 입력하세요.'
          : '컨택트(C)! 노란색 타격 주사위 또는 번트 카드를 입력하세요.',
      },
      step: 'CONTACT_INPUT',
      activeRunPlay: isRnh ? 'HNR' : state.activeRunPlay,
      retroPitch: null,
      banner,
    };
  }

  const prePitchState: CompanionState = {
    ...state,
    retroPitch: null,
    banner,
  };

  // RNH special outcomes on S / SM / F / B
  if (state.activeRunPlay === 'RNH') {
    if (face === 'F') {
      const nextStrikes = g.strikes < 2 ? g.strikes + 1 : 2;
      const snap = buildSnapshot(g, {
        bases: g.bases,
        outs: g.outs,
        balls: g.balls,
        strikes: nextStrikes,
        addedRuns: 0,
        logMessage: `파울(F)! 카운트 ${g.balls}B-${nextStrikes}S (RNH 카드 손패 복귀)`,
      });
      // Pro FFO possible -> hold in CONFIRM_PLAY so defense can tap FFO!
      if (isCardAllowed('FFO', g.config.difficulty)) {
        return {
          ...state,
          game: applySnapshotPreview(g, snap),
          step: 'CONFIRM_PLAY',
          activeRunPlay: null,
          retroPitch: { pitchFace: 'F', prePitchState },
          pendingPlay: {
            kind: 'PITCH',
            summary: snap.logMessage,
            prePlayState: prePitchState,
            confirmSnapshot: snap,
            challenge: null,
          },
          banner,
        };
      }
      return {
        ...commitToNextPitch(state, snap, banner),
        retroPitch: { pitchFace: 'F', prePitchState },
      };
    }

    if (face === 'S' || face === 'SM') {
      const nextStrikes = g.strikes + 1;
      if (nextStrikes >= 3) {
        const snap = buildSnapshot(g, {
          bases: g.bases,
          outs: g.outs + 1,
          balls: 0,
          strikes: 0,
          addedRuns: 0,
          logMessage: face === 'SM' ? '헛스윙 삼진 아웃!' : '루킹 삼진 아웃!',
        });
        if (face === 'SM' && g.config.difficulty === 'advanced') {
          return {
            ...state,
            game: applySnapshotPreview(g, snap),
            step: 'CONFIRM_PLAY',
            activeRunPlay: null,
            retroPitch: { pitchFace: 'SM', prePitchState },
            pendingPlay: {
              kind: 'PITCH',
              summary: snap.logMessage,
              prePlayState: prePitchState,
              confirmSnapshot: snap,
              challenge: null,
            },
            banner,
          };
        }
        return commitToNextPitch(state, snap, banner);
      }

      // RNH Steal prompt (CS2/CS3 counter)
      const stealCode: CardCode = g.bases.second ? 'SB3' : 'SB2';
      const csLabel = stealCode === 'SB3' ? 'CS3(3루 저지)' : 'CS2(2루 저지)';
      const updatedGame = { ...g, strikes: nextStrikes };
      const preSteal: CompanionState = {
        ...state,
        game: updatedGame,
        activeRunPlay: null,
        retroPitch: null,
        banner,
      };
      return {
        ...preSteal,
        game: {
          ...updatedGame,
          logMessage: `런앤드히트(RNH) ${info.label}! 주자 도루 시도 — 수비팀 ${csLabel} 여부 확인`,
        },
        step: 'COUNTER_PROMPT',
        counterPrompt: {
          counterType: 'CS',
          question: `수비팀이 ${csLabel}를 냈나요?`,
          counterLabel: `${csLabel} 발동`,
          passLabel: '없음 (도루 성공)',
          sourceCode: stealCode,
          rnhDoubleSteal: g.bases.first && g.bases.second,
          preState: preSteal,
        },
      };
    }
  }

  // Normal S / SM / F / B
  if (face === 'S' || face === 'SM') {
    const nextStrikes = g.strikes + 1;
    const isStrikeout = nextStrikes >= 3;
    const snap = buildSnapshot(g, {
      bases: g.bases,
      outs: isStrikeout ? g.outs + 1 : g.outs,
      balls: isStrikeout ? 0 : g.balls,
      strikes: isStrikeout ? 0 : nextStrikes,
      addedRuns: 0,
      logMessage: isStrikeout
        ? face === 'SM'
          ? '헛스윙 삼진 아웃!'
          : '루킹 삼진 아웃!'
        : `${info.label}(${face})! 카운트 ${g.balls}B-${nextStrikes}S`,
    });

    // Exception: 2S SM in Pro (SNO / CIB possible) or 3rd out -> hold in CONFIRM_PLAY
    const needsHold =
      isStrikeout &&
      face === 'SM' &&
      (isCardAllowed('SNO', g.config.difficulty) || isCardAllowed('CIB', g.config.difficulty));

    if (needsHold) {
      return {
        ...state,
        game: applySnapshotPreview(g, snap),
        step: 'CONFIRM_PLAY',
        retroPitch: { pitchFace: face, prePitchState },
        pendingPlay: {
          kind: 'PITCH',
          summary: `${snap.logMessage} (SNO/CIB 확인)`,
          prePlayState: prePitchState,
          confirmSnapshot: snap,
          challenge: null,
        },
        banner,
      };
    }

    const committed = commitToNextPitch(state, snap, banner);
    return committed.step === 'PITCH_INPUT'
      ? { ...committed, retroPitch: { pitchFace: face, prePitchState } }
      : committed;
  }

  if (face === 'F') {
    const nextStrikes = g.strikes < 2 ? g.strikes + 1 : 2;
    const snap = buildSnapshot(g, {
      bases: g.bases,
      outs: g.outs,
      balls: g.balls,
      strikes: nextStrikes,
      addedRuns: 0,
      logMessage: `파울(F)! 카운트 ${g.balls}B-${nextStrikes}S`,
    });
    const committed = commitToNextPitch(state, snap, banner);
    return committed.step === 'PITCH_INPUT'
      ? { ...committed, retroPitch: { pitchFace: 'F', prePitchState } }
      : committed;
  }

  // B (Ball)
  const nextBalls = g.balls + 1;
  const isWalk = nextBalls >= 4;
  if (isWalk) {
    const walk = applyWalkOrHBP(g.bases);
    const snap = buildSnapshot(g, {
      bases: walk.bases,
      outs: g.outs,
      balls: 0,
      strikes: 0,
      addedRuns: walk.runs,
      logMessage: `볼넷(BB)! 타자 1루 출루${walk.runs > 0 ? ` (밀어내기 ${walk.runs}득점!)` : ''}`,
    });
    return commitToNextPitch(state, snap, banner);
  }

  const snap = buildSnapshot(g, {
    bases: g.bases,
    outs: g.outs,
    balls: nextBalls,
    strikes: g.strikes,
    addedRuns: 0,
    logMessage: `볼(B)! 카운트 ${nextBalls}B-${g.strikes}S`,
  });
  const committed = commitToNextPitch(state, snap, banner);
  return committed.step === 'PITCH_INPUT'
    ? { ...committed, retroPitch: { pitchFace: 'B', prePitchState } }
    : committed;
}

// ==========================================
// Step ②: Contact / Batting Input
// ==========================================

export function companionInputBat(state: CompanionState, face: BatFace): CompanionState {
  if (state.step !== 'CONTACT_INPUT') return state;
  const g = state.game;
  const info = BAT_FACE_MAP[face];
  const isHnr = state.activeRunPlay === 'HNR';
  const banner: CompanionCenterBanner = {
    kind: 'dice',
    code: face,
    label: `타격 · ${info.label}`,
    color: 'yellow',
  };

  // [HT] -> immediately enter HIT_INPUT
  if (face === 'HT') {
    return {
      ...state,
      game: {
        ...g,
        logMessage: isHnr
          ? '히트앤드런 안타(HT)! 파란색 안타 주사위를 입력하세요 (기존 주자 +1루 추가 진루).'
          : '안타(HT)! 파란색 안타 주사위(또는 수비 LDP)를 입력하세요.',
      },
      step: 'HIT_INPUT',
      banner,
    };
  }

  // HNR special: FO / PO -> Lineout Double Play (LDP)
  if (isHnr && (face === 'FO' || face === 'PO')) {
    if (g.outs >= 2) {
      const snap = buildSnapshot(g, {
        bases: g.bases,
        outs: 3,
        balls: 0,
        strikes: 0,
        addedRuns: 0,
        logMessage: `히트앤드런 중 ${info.label}(${face})! 타자 아웃 (3아웃)`,
      });
      return {
        ...state,
        game: applySnapshotPreview(g, snap),
        step: 'CONFIRM_PLAY',
        pendingPlay: {
          kind: 'BAT',
          batFace: face,
          summary: snap.logMessage,
          prePlayState: state,
          confirmSnapshot: snap,
          challenge: null,
        },
        banner,
      };
    }
    const occupied = getOccupiedBases(g.bases);
    if (occupied.length >= 2) {
      return {
        ...state,
        game: { ...g, logMessage: `히트앤드런 ${info.label}(${face})! 아웃시킬 주자를 선택하세요.` },
        step: 'RUNNER_SELECT',
        runnerSelection: {
          reason: 'HNR_FLYOUT',
          title: '히트앤드런 뜬공 병살 주자 선택',
          subtitle: '타자와 함께 아웃시킬 주자 1명을 선택하세요.',
          occupiedBases: occupied,
        },
        banner,
      };
    }
    return companionResolveRunnerSelect(
      {
        ...state,
        step: 'RUNNER_SELECT',
        runnerSelection: {
          reason: 'HNR_FLYOUT',
          title: '히트앤드런 뜬공 병살 주자 선택',
          subtitle: '아웃시킬 주자 1명을 선택하세요.',
          occupiedBases: occupied,
        },
        banner,
      },
      occupied[0] ?? 'first'
    );
  }

  // HR
  if (face === 'HR') {
    const runners =
      (g.bases.first ? 1 : 0) + (g.bases.second ? 1 : 0) + (g.bases.third ? 1 : 0);
    const totalRuns = runners + 1;
    const hrLabel =
      totalRuns === 4
        ? '만루 홈런!'
        : totalRuns === 3
        ? '쓰리런 홈런!'
        : totalRuns === 2
        ? '투런 홈런!'
        : '솔로 홈런!';
    const confirmSnapshot = buildSnapshot(g, {
      bases: emptyBases(),
      outs: g.outs,
      balls: 0,
      strikes: 0,
      addedRuns: totalRuns,
      logMessage: `${hrLabel} (${totalRuns}득점!)`,
    });
    const reverseSnapshot = buildSnapshot(g, {
      bases: g.bases,
      outs: g.outs + 1,
      balls: 0,
      strikes: 0,
      addedRuns: 0,
      logMessage: '홈런 판정 번복! 펜스 앞 포구 아웃 (득점 취소)!',
    });

    const hrChallenge: PendingChallenge | null =
      g.config.difficulty === 'advanced'
        ? {
            challengerTeam: getDefenseTeam(g),
            callSummary: '홈런(HR) 판정',
            isHighLeverage: true,
            confirmSnapshot,
            reverseSnapshot,
          }
        : null;

    return {
      ...state,
      game: applySnapshotPreview(g, confirmSnapshot),
      step: 'CONFIRM_PLAY',
      iflDeclared: false,
      pendingPlay: {
        kind: 'BAT',
        batFace: 'HR',
        summary: confirmSnapshot.logMessage,
        prePlayState: state,
        confirmSnapshot,
        challenge: hrChallenge,
      },
      banner,
    };
  }

  // Normal Batting Outs (GF, G3, GA, PO, FO, F2, F3, FA)
  const effectiveFace: BatFace = isHnr && (face === 'GF' || face === 'G3') ? 'GA' : face;
  const confirmSnapshot = computeBatOutSnapshot(g, effectiveFace, isHnr);
  const isChallengeable =
    effectiveFace === 'GF' || effectiveFace === 'G3' || effectiveFace === 'GA';
  const revAdv = advanceAllPlusBatterOne(g.bases);
  const challenge: PendingChallenge | null = isChallengeable
    ? {
        challengerTeam: getOffenseTeam(g),
        callSummary: `땅볼(${effectiveFace}) 아웃 판정`,
        isHighLeverage: true,
        confirmSnapshot,
        reverseSnapshot: buildSnapshot(g, {
          bases: revAdv.bases,
          outs: g.outs,
          balls: 0,
          strikes: 0,
          addedRuns: revAdv.runs,
          logMessage: `세이프 판정으로 번복! 타자 1루 출루, 주자 진루${revAdv.runs > 0 ? ` (${revAdv.runs}득점!)` : ''}`,
        }),
      }
    : null;

  return {
    ...state,
    game: applySnapshotPreview(g, confirmSnapshot),
    step: 'CONFIRM_PLAY',
    iflDeclared: false,
    pendingPlay: {
      kind: 'BAT',
      batFace: effectiveFace,
      summary: confirmSnapshot.logMessage,
      prePlayState: state,
      confirmSnapshot,
      challenge,
    },
    banner,
  };
}

function computeBatOutSnapshot(
  g: GameState,
  face: BatFace,
  isHnr: boolean
): PlayOutcomeSnapshot {
  const willBeThirdOut = g.outs + 1 >= 3;
  if (isHnr && (face === 'F2' || face === 'F3' || face === 'FA')) {
    return buildSnapshot(g, {
      bases: g.bases,
      outs: g.outs + 1,
      balls: 0,
      strikes: 0,
      addedRuns: 0,
      logMessage: `히트앤드런 뜬공(${face})! 주자 원위치 복귀, 타자만 아웃`,
    });
  }

  switch (face) {
    case 'GF': {
      if (willBeThirdOut) {
        return buildSnapshot(g, {
          bases: g.bases,
          outs: 3,
          balls: 0,
          strikes: 0,
          addedRuns: 0,
          logMessage: '땅볼(GF) 아웃!',
        });
      }
      const gf = applyGroundForce(g.bases);
      return buildSnapshot(g, {
        bases: gf.bases,
        outs: g.outs + 1,
        balls: 0,
        strikes: 0,
        addedRuns: 0,
        logMessage: gf.detail,
      });
    }
    case 'G3': {
      if (willBeThirdOut) {
        return buildSnapshot(g, {
          bases: g.bases,
          outs: 3,
          balls: 0,
          strikes: 0,
          addedRuns: 0,
          logMessage: '땅볼(G3) 아웃! (3아웃 득점 무효)',
        });
      }
      let runs = 0;
      const before = { ...g.bases };
      if (before.third) {
        before.third = false;
        runs = 1;
      }
      const gf = applyGroundForce(before);
      return buildSnapshot(g, {
        bases: gf.bases,
        outs: g.outs + 1,
        balls: 0,
        strikes: 0,
        addedRuns: runs,
        logMessage: `${runs > 0 ? '3루 주자 득점! ' : ''}${gf.detail}`,
      });
    }
    case 'GA': {
      if (willBeThirdOut) {
        return buildSnapshot(g, {
          bases: g.bases,
          outs: 3,
          balls: 0,
          strikes: 0,
          addedRuns: 0,
          logMessage: '땅볼(GA) 아웃!',
        });
      }
      const adv = advanceAllRunnersOne(g.bases);
      return buildSnapshot(g, {
        bases: adv.bases,
        outs: g.outs + 1,
        balls: 0,
        strikes: 0,
        addedRuns: adv.runs,
        logMessage: `${isHnr ? '히트앤드런 진루타(GA)' : '진루타 땅볼(GA)'}! 전원 1루 진루, 타자 아웃${adv.runs > 0 ? ` (${adv.runs}득점!)` : ''}`,
      });
    }
    case 'PO':
      return buildSnapshot(g, {
        bases: g.bases,
        outs: g.outs + 1,
        balls: 0,
        strikes: 0,
        addedRuns: 0,
        logMessage: '내야 뜬공(PO)! 타자 아웃 (주자 정지)',
      });
    case 'FO':
      return buildSnapshot(g, {
        bases: g.bases,
        outs: g.outs + 1,
        balls: 0,
        strikes: 0,
        addedRuns: 0,
        logMessage: '외야 뜬공(FO)! 타자 아웃 (주자 정지)',
      });
    case 'F2': {
      if (willBeThirdOut) {
        return buildSnapshot(g, {
          bases: g.bases,
          outs: 3,
          balls: 0,
          strikes: 0,
          addedRuns: 0,
          logMessage: '외야 뜬공(F2) 아웃!',
        });
      }
      let runs = 0;
      const bases = { ...g.bases };
      if (bases.third) {
        runs += 1;
        bases.third = false;
      }
      if (bases.second) {
        bases.third = true;
        bases.second = false;
      }
      return buildSnapshot(g, {
        bases,
        outs: g.outs + 1,
        balls: 0,
        strikes: 0,
        addedRuns: runs,
        logMessage: `외야 뜬공(F2)! 타자 아웃${runs > 0 ? ' (3루 주자 득점)' : bases.third && !g.bases.third ? ' (2루 주자 3루 진루)' : ''}`,
      });
    }
    case 'F3': {
      if (willBeThirdOut) {
        return buildSnapshot(g, {
          bases: g.bases,
          outs: 3,
          balls: 0,
          strikes: 0,
          addedRuns: 0,
          logMessage: '희생플라이(F3) 아웃!',
        });
      }
      let runs = 0;
      const bases = { ...g.bases };
      if (bases.third) {
        runs = 1;
        bases.third = false;
      }
      return buildSnapshot(g, {
        bases,
        outs: g.outs + 1,
        balls: 0,
        strikes: 0,
        addedRuns: runs,
        logMessage: `희생플라이(F3)! 타자 아웃${runs > 0 ? ' (3루 주자 득점!)' : ''}`,
      });
    }
    case 'FA': {
      if (willBeThirdOut) {
        return buildSnapshot(g, {
          bases: g.bases,
          outs: 3,
          balls: 0,
          strikes: 0,
          addedRuns: 0,
          logMessage: '깊은 외야 뜬공(FA) 아웃!',
        });
      }
      const adv = advanceAllRunnersOne(g.bases);
      return buildSnapshot(g, {
        bases: adv.bases,
        outs: g.outs + 1,
        balls: 0,
        strikes: 0,
        addedRuns: adv.runs,
        logMessage: `깊은 뜬공(FA)! 타자 아웃, 전원 1루 진루${adv.runs > 0 ? ` (${adv.runs}득점!)` : ''}`,
      });
    }
    default:
      return buildSnapshot(g, {
        bases: g.bases,
        outs: g.outs + 1,
        balls: 0,
        strikes: 0,
        addedRuns: 0,
        logMessage: '타자 아웃!',
      });
  }
}

// ==========================================
// Step ③: Hit Input
// ==========================================

export function companionInputHit(state: CompanionState, face: HitFace): CompanionState {
  if (state.step !== 'HIT_INPUT') return state;
  const g = state.game;
  const info = HIT_FACE_MAP[face];
  const isHnr = state.activeRunPlay === 'HNR';
  const hitRes = computeHitBases(g.bases, face, isHnr);
  const confirmSnapshot = buildSnapshot(g, {
    bases: hitRes.bases,
    outs: g.outs,
    balls: 0,
    strikes: 0,
    addedRuns: hitRes.runs,
    logMessage: `${isHnr ? '히트앤드런 ' : ''}${info.label}(${face})!${hitRes.runs > 0 ? ` (${hitRes.runs}타점 득점!)` : ''}`,
  });

  return {
    ...state,
    game: applySnapshotPreview(g, confirmSnapshot),
    step: 'CONFIRM_PLAY',
    pendingPlay: {
      kind: 'HIT',
      hitFace: face,
      oneH1EApplied: false,
      summary: confirmSnapshot.logMessage,
      prePlayState: state,
      confirmSnapshot,
      challenge: null,
    },
    banner: {
      kind: 'dice',
      code: face,
      label: `안타 · ${info.label}`,
      color: 'blue',
    },
  };
}

// ==========================================
// Strategy Card Inputs (Pre-pitch, Retroactive, Bunt, Bat/Hit Reactions)
// ==========================================

export function companionPlayCard(state: CompanionState, code: CardCode): CompanionState {
  const def = CARD_DEFINITIONS[code];
  const cardBanner: CompanionCenterBanner = {
    kind: 'card',
    code,
    label: def.name,
    color: def.side === 'offense' ? 'offense' : 'defense',
  };

  // --- Pre-pitch cards ---
  if (code === 'BK') {
    const base = state.game;
    const adv = advanceAllRunnersOne(base.bases);
    const snap = buildSnapshot(base, {
      bases: adv.bases,
      outs: base.outs,
      balls: base.balls,
      strikes: base.strikes,
      addedRuns: adv.runs,
      logMessage: `보크(BK) 선언! 전원 1베이스 진루${adv.runs > 0 ? ` (${adv.runs}득점!)` : ''}`,
    });
    return commitToNextPitch(state, snap, cardBanner);
  }

  if (code === 'HNR') {
    return {
      ...state,
      game: {
        ...state.game,
        logMessage: '히트 앤드 런(HNR)! 투구 생략(C 확정) → 타격 주사위를 입력하세요.',
      },
      step: 'CONTACT_INPUT',
      activeRunPlay: 'HNR',
      retroPitch: null,
      banner: cardBanner,
    };
  }

  if (code === 'RNH') {
    return {
      ...state,
      game: {
        ...state.game,
        logMessage: '런 앤드 히트(RNH) 선언! 흰색 투구 주사위를 입력하세요.',
      },
      step: 'PITCH_INPUT',
      activeRunPlay: 'RNH',
      retroPitch: null,
      banner: cardBanner,
    };
  }

  if (code === 'PO1' || code === 'PO2') {
    return {
      ...state,
      game: { ...state.game, logMessage: `${def.name}(${code})! 공격팀 POE 대응 여부 확인` },
      step: 'COUNTER_PROMPT',
      retroPitch: null,
      counterPrompt: {
        counterType: 'POE',
        question: '공격팀이 POE(견제 송구 실책)를 냈나요?',
        counterLabel: 'POE 발동',
        passLabel: '없음 (아웃 확정)',
        sourceCode: code,
        preState: state,
      },
      banner: cardBanner,
    };
  }

  if (code === 'SB2' || code === 'SB3' || code === 'SBH') {
    const csCode = code === 'SB2' ? 'CS2' : code === 'SB3' ? 'CS3' : 'CSH';
    return {
      ...state,
      game: { ...state.game, logMessage: `${def.name}(${code})! 수비팀 ${csCode} 대응 여부 확인` },
      step: 'COUNTER_PROMPT',
      retroPitch: null,
      counterPrompt: {
        counterType: 'CS',
        question: `수비팀이 ${csCode}(도루 저지)를 냈나요?`,
        counterLabel: `${csCode} 발동`,
        passLabel: '없음 (도루 성공)',
        sourceCode: code,
        preState: state,
      },
      banner: cardBanner,
    };
  }

  // --- Retroactive Post-Pitch cards (recalculate from prePitchState!) ---
  if (
    code === 'HBP' ||
    code === 'WP' ||
    code === 'CO1' ||
    code === 'CO3' ||
    code === 'FFO' ||
    code === 'SNO' ||
    code === 'CIB'
  ) {
    const pre = state.retroPitch?.prePitchState ?? state;
    const pFace = state.retroPitch?.pitchFace;
    const g = pre.game;

    if (code === 'HBP') {
      const res = applyWalkOrHBP(g.bases);
      const snap = buildSnapshot(g, {
        bases: res.bases,
        outs: g.outs,
        balls: 0,
        strikes: 0,
        addedRuns: res.runs,
        logMessage: `몸에 맞는 공(HBP)! 타자 1루 출루${res.runs > 0 ? ` (밀어내기 ${res.runs}득점!)` : ''}`,
      });
      return commitToNextPitch(pre, snap, cardBanner);
    }

    if (code === 'WP') {
      const adv = advanceAllRunnersOne(g.bases);
      let nextBalls = g.balls;
      let nextStrikes = g.strikes;
      let outs = g.outs;
      let bases = adv.bases;
      let runs = adv.runs;
      let extraLog = '';
      if (pFace === 'B') {
        nextBalls += 1;
        if (nextBalls >= 4) {
          const walk = applyWalkOrHBP(bases);
          bases = walk.bases;
          runs += walk.runs;
          nextBalls = 0;
          nextStrikes = 0;
          extraLog = ' + 볼넷 출루';
        }
      } else if (pFace === 'SM') {
        nextStrikes += 1;
        if (nextStrikes >= 3) {
          outs += 1;
          nextBalls = 0;
          nextStrikes = 0;
          extraLog = ' + 삼진 아웃';
        }
      }
      const snap = buildSnapshot(g, {
        bases,
        outs,
        balls: nextBalls,
        strikes: nextStrikes,
        addedRuns: runs,
        logMessage: `폭투(WP)! 모든 주자 1루 진루${runs > 0 ? ` (${runs}득점!)` : ''}${extraLog}`,
      });
      return commitToNextPitch(pre, snap, cardBanner);
    }

    if (code === 'CO1' || code === 'CO3') {
      const balls = pFace === 'B' ? g.balls + 1 : g.balls;
      const strikes = pFace === 'S' || pFace === 'SM' ? g.strikes + 1 : g.strikes;
      const prePick: CompanionState = {
        ...pre,
        game: { ...g, balls, strikes },
        retroPitch: null,
        banner: cardBanner,
      };
      return {
        ...prePick,
        game: { ...prePick.game, logMessage: `${def.name}(${code})! 공격팀 POE 대응 여부 확인` },
        step: 'COUNTER_PROMPT',
        counterPrompt: {
          counterType: 'POE',
          question: '공격팀이 POE(견제 송구 실책)를 냈나요?',
          counterLabel: 'POE 발동',
          passLabel: '없음 (아웃 확정)',
          sourceCode: code,
          preState: prePick,
        },
      };
    }

    if (code === 'FFO') {
      const snap = buildSnapshot(g, {
        bases: g.bases,
        outs: g.outs + 1,
        balls: 0,
        strikes: 0,
        addedRuns: 0,
        logMessage: '파울 플라이 아웃(FFO)! 타자 아웃!',
      });
      return commitToNextPitch(pre, snap, cardBanner);
    }

    if (code === 'CIB') {
      const adv = advanceAllPlusBatterOne(g.bases);
      const snap = buildSnapshot(g, {
        bases: adv.bases,
        outs: g.outs,
        balls: 0,
        strikes: 0,
        addedRuns: adv.runs,
        logMessage: `포수의 타격 방해(CIB)! 타자 1루 출루, 전원 진루${adv.runs > 0 ? ` (${adv.runs}득점!)` : ''}`,
      });
      return commitToNextPitch(pre, snap, cardBanner);
    }

    if (code === 'SNO') {
      const adv = advanceAllPlusBatterOne(g.bases);
      const confirmSnapshot = buildSnapshot(g, {
        bases: adv.bases,
        outs: g.outs,
        balls: 0,
        strikes: 0,
        addedRuns: adv.runs,
        logMessage: `스트라이크아웃 낫아웃(SNO)! 타자 1루 세이프${adv.runs > 0 ? ` (${adv.runs}득점!)` : ''}`,
      });
      const reverseSnapshot = buildSnapshot(g, {
        bases: g.bases,
        outs: g.outs + 1,
        balls: 0,
        strikes: 0,
        addedRuns: 0,
        logMessage: '낫아웃 번복! 1루 아웃 (삼진)!',
      });
      return {
        ...pre,
        game: applySnapshotPreview(g, confirmSnapshot),
        step: 'CONFIRM_PLAY',
        retroPitch: null,
        pendingPlay: {
          kind: 'CARD',
          summary: confirmSnapshot.logMessage,
          prePlayState: pre,
          confirmSnapshot,
          challenge: {
            challengerTeam: getDefenseTeam(g),
            callSummary: '스트라이크아웃 낫아웃(SNO) 세이프 판정',
            isHighLeverage: true,
            confirmSnapshot,
            reverseSnapshot,
          },
        },
        banner: cardBanner,
      };
    }
  }

  // --- Bunt / Squeeze (CONTACT_INPUT) ---
  if (code === 'SB' || code === 'SQ1' || code === 'SQ2') {
    return {
      ...state,
      game: { ...state.game, logMessage: `${def.name}(${code})! 수비팀 BD(번트 수비) 여부 확인` },
      step: 'COUNTER_PROMPT',
      counterPrompt: {
        counterType: 'BD',
        question: '수비팀이 BD(번트 수비 성공)를 냈나요?',
        counterLabel: 'BD 발동',
        passLabel: '없음 (번트 성공)',
        sourceCode: code,
        preState: state,
      },
      banner: cardBanner,
    };
  }

  // --- LDP (from HIT_INPUT) ---
  if (code === 'LDP') {
    const occupied = getOccupiedBases(state.game.bases);
    if (occupied.length >= 2) {
      return {
        ...state,
        game: { ...state.game, logMessage: '직선타 병살(LDP)! 아웃시킬 주자 1명을 선택하세요.' },
        step: 'RUNNER_SELECT',
        runnerSelection: {
          reason: 'LDP',
          title: '직선타 병살(LDP) 주자 선택',
          subtitle: '타자와 함께 아웃시킬 주자 1명을 선택하세요.',
          occupiedBases: occupied,
        },
        banner: cardBanner,
      };
    }
    return companionResolveRunnerSelect(
      {
        ...state,
        step: 'RUNNER_SELECT',
        runnerSelection: {
          reason: 'LDP',
          title: '직선타 병살(LDP) 주자 선택',
          subtitle: '타자와 함께 아웃시킬 주자 1명을 선택하세요.',
          occupiedBases: occupied,
        },
        banner: cardBanner,
      },
      occupied[0] ?? 'first'
    );
  }

  // --- Reactions during CONFIRM_PLAY (Bat & Hit) ---
  if (state.step === 'CONFIRM_PLAY' && state.pendingPlay) {
    const pre = state.pendingPlay.prePlayState;
    const g = pre.game;
    const batFace = state.pendingPlay.batFace;
    const hitFace = state.pendingPlay.hitFace;

    // Defense bat cards (GDP / GBH / GTP) -> Counter prompt for E if Intermediate+
    if (code === 'GDP' || code === 'GBH' || code === 'GTP') {
      const nextPre: CompanionState = {
        ...state,
        pendingPlay: { ...state.pendingPlay, defenseBatCard: code },
        banner: cardBanner,
      };
      if (isCardAllowed('E', g.config.difficulty)) {
        return {
          ...nextPre,
          game: { ...g, logMessage: `${def.name}(${code})! 공격팀 E(수비 실책) 여부 확인` },
          step: 'COUNTER_PROMPT',
          counterPrompt: {
            counterType: 'E',
            question: '공격팀이 E(수비 실책)을 냈나요?',
            counterLabel: 'E 발동',
            passLabel: '없음 (확정)',
            sourceCode: code,
            preState: nextPre,
          },
        };
      }
      return applyDefenseBatCardResult(nextPre, code, cardBanner);
    }

    if (code === 'IFD') {
      const outBases = { ...g.bases, first: false };
      const revAdv = advanceAllPlusBatterOne(g.bases);
      const confirmSnapshot = buildSnapshot(g, {
        bases: outBases,
        outs: g.outs + 2,
        balls: 0,
        strikes: 0,
        addedRuns: 0,
        logMessage: '내야 뜬공 병살(IFD)! 1루 주자와 타자 동시 아웃 (2아웃)!',
      });
      const reverseSnapshot = buildSnapshot(g, {
        bases: revAdv.bases,
        outs: g.outs,
        balls: 0,
        strikes: 0,
        addedRuns: revAdv.runs,
        logMessage: `인필드 병살 번복! 타자 1루 세이프, 주자 진루${revAdv.runs > 0 ? ` (${revAdv.runs}득점!)` : ''}`,
      });
      return {
        ...state,
        game: applySnapshotPreview(g, confirmSnapshot),
        pendingPlay: {
          ...state.pendingPlay,
          kind: 'CARD',
          summary: confirmSnapshot.logMessage,
          confirmSnapshot,
          challenge: {
            challengerTeam: getOffenseTeam(g),
            callSummary: '내야 뜬공 병살(IFD) 2아웃 판정',
            isHighLeverage: true,
            confirmSnapshot,
            reverseSnapshot,
          },
        },
        banner: cardBanner,
      };
    }

    if (code === 'RHB') {
      const eligible: BaseKey[] = [];
      if (g.bases.second) eligible.push('second');
      if (g.bases.first) eligible.push('first');
      if (eligible.length >= 2) {
        return {
          ...pre,
          game: { ...g, logMessage: '타구 맞은 주자(RHB)! 아웃시킬 주자(1루/2루)를 선택하세요.' },
          step: 'RUNNER_SELECT',
          runnerSelection: {
            reason: 'RHB',
            title: '타구 맞은 주자(RHB) 선택',
            subtitle: '타구에 맞아 아웃될 주자(1루/2루)를 선택하세요.',
            occupiedBases: eligible,
          },
          banner: cardBanner,
        };
      }
      return companionResolveRunnerSelect(
        {
          ...pre,
          step: 'RUNNER_SELECT',
          runnerSelection: {
            reason: 'RHB',
            title: '타구 맞은 주자(RHB) 선택',
            subtitle: '타구에 맞아 아웃될 주자(1루/2루)를 선택하세요.',
            occupiedBases: eligible,
          },
          banner: cardBanner,
        },
        eligible[0] ?? 'first'
      );
    }

    if (code === 'A3F' && (batFace === 'F2' || batFace === 'FA')) {
      const willBe3 = g.outs + 2 >= 3;
      const outBases = { ...g.bases, second: false };
      let outRuns = 0;
      if (!willBe3) {
        if (batFace === 'FA') {
          if (g.bases.third) {
            outRuns = 1;
            outBases.third = false;
          }
          if (g.bases.first) {
            outBases.second = true;
            outBases.first = false;
          }
        } else if (g.bases.third) {
          outRuns = 1;
          outBases.third = false;
        }
      }
      const revBases = { ...g.bases, second: false, third: true };
      const revRuns = g.bases.third ? 1 : 0;
      if (batFace === 'FA' && g.bases.first) {
        revBases.second = true;
        revBases.first = false;
      }
      const confirmSnapshot = buildSnapshot(g, {
        bases: outBases,
        outs: g.outs + 2,
        balls: 0,
        strikes: 0,
        addedRuns: outRuns,
        logMessage: `3루 보살(A3F)! 타자 및 2루 태그업 주자 더블 아웃!`,
      });
      const reverseSnapshot = buildSnapshot(g, {
        bases: revBases,
        outs: g.outs + 1,
        balls: 0,
        strikes: 0,
        addedRuns: revRuns,
        logMessage: '3루 태그업 세이프 번복! 2루 주자 3루 안착 (타자만 아웃)',
      });
      return {
        ...state,
        game: applySnapshotPreview(g, confirmSnapshot),
        pendingPlay: {
          ...state.pendingPlay,
          kind: 'CARD',
          summary: confirmSnapshot.logMessage,
          confirmSnapshot,
          challenge: {
            challengerTeam: getOffenseTeam(g),
            callSummary: '희생플라이 3루 보살(A3F) 판정',
            isHighLeverage: true,
            confirmSnapshot,
            reverseSnapshot,
          },
        },
        banner: cardBanner,
      };
    }

    if (code === 'AHF' && (batFace === 'F3' || batFace === 'FA')) {
      const willBe3 = g.outs + 2 >= 3;
      const outBases = { ...g.bases, third: false };
      if (!willBe3 && batFace === 'FA') {
        outBases.third = g.bases.second;
        outBases.second = g.bases.first;
        outBases.first = false;
      }
      const revBases = { ...g.bases, third: false };
      if (batFace === 'FA') {
        revBases.third = g.bases.second;
        revBases.second = g.bases.first;
        revBases.first = false;
      }
      const confirmSnapshot = buildSnapshot(g, {
        bases: outBases,
        outs: g.outs + 2,
        balls: 0,
        strikes: 0,
        addedRuns: 0,
        logMessage: '홈 보살(AHF)! 3루 태그업 주자 홈에서 아웃 (득점 취소, 더블 아웃)!',
      });
      const reverseSnapshot = buildSnapshot(g, {
        bases: revBases,
        outs: g.outs + 1,
        balls: 0,
        strikes: 0,
        addedRuns: 1,
        logMessage: '홈 태그업 세이프 번복! 3루 주자 득점 인정 (타자만 아웃)',
      });
      return {
        ...state,
        game: applySnapshotPreview(g, confirmSnapshot),
        pendingPlay: {
          ...state.pendingPlay,
          kind: 'CARD',
          summary: confirmSnapshot.logMessage,
          confirmSnapshot,
          challenge: {
            challengerTeam: getOffenseTeam(g),
            callSummary: '희생플라이 홈 보살(AHF) 판정',
            isHighLeverage: true,
            confirmSnapshot,
            reverseSnapshot,
          },
        },
        banner: cardBanner,
      };
    }

    if (code === 'E' || code === 'IOB') {
      const adv = advanceAllPlusBatterOne(g.bases);
      const label = code === 'E' ? '수비 실책(E)' : '야수의 주루 방해(IOB)';
      const confirmSnapshot = buildSnapshot(g, {
        bases: adv.bases,
        outs: g.outs,
        balls: 0,
        strikes: 0,
        addedRuns: adv.runs,
        logMessage: `${label}! 아웃 무효, 타자 1루 세이프 및 전원 진루${adv.runs > 0 ? ` (${adv.runs}득점!)` : ''}`,
      });
      const reverseSnapshot = state.pendingPlay.confirmSnapshot;
      return {
        ...state,
        game: applySnapshotPreview(g, confirmSnapshot),
        pendingPlay: {
          ...state.pendingPlay,
          kind: 'CARD',
          summary: confirmSnapshot.logMessage,
          confirmSnapshot,
          challenge: {
            challengerTeam: getDefenseTeam(g),
            callSummary: `${label} 세이프 판정`,
            isHighLeverage: true,
            confirmSnapshot,
            reverseSnapshot,
          },
        },
        banner: cardBanner,
      };
    }

    if (code === 'HRC' && batFace === 'HR') {
      const snap = {
        ...state.pendingPlay.confirmSnapshot,
        logMessage: `중월 홈런(HRC) 확정! (챌린지 불가) ${state.pendingPlay.confirmSnapshot.logMessage}`,
      };
      return {
        ...state,
        game: applySnapshotPreview(g, snap),
        pendingPlay: {
          ...state.pendingPlay,
          kind: 'CARD',
          summary: snap.logMessage,
          confirmSnapshot: snap,
          challenge: null, // Blocks defense challenge!
        },
        banner: cardBanner,
      };
    }

    // Hit reactions: 1H1E / A2 / A3H / AHH
    if (hitFace) {
      const isHnr = pre.activeRunPlay === 'HNR';
      const normal = computeHitBases(g.bases, hitFace, isHnr);
      const info = HIT_FACE_MAP[hitFace];

      if (code === '1H1E') {
        const extra = advanceAllRunnersOne(normal.bases);
        const totalRuns = normal.runs + extra.runs;
        const confirmSnapshot = buildSnapshot(g, {
          bases: extra.bases,
          outs: g.outs,
          balls: 0,
          strikes: 0,
          addedRuns: totalRuns,
          logMessage: `원히트 원에러(1H1E)! 전원 +1베이스 추가 진루 (보살 불가)${totalRuns > 0 ? ` (${totalRuns}득점!)` : ''}`,
        });
        const reverseSnapshot = buildSnapshot(g, {
          bases: normal.bases,
          outs: g.outs,
          balls: 0,
          strikes: 0,
          addedRuns: normal.runs,
          logMessage: `실책 취소! 일반 ${info.label}(${hitFace})로 정정`,
        });
        return {
          ...state,
          game: applySnapshotPreview(g, confirmSnapshot),
          pendingPlay: {
            ...state.pendingPlay,
            oneH1EApplied: true,
            summary: confirmSnapshot.logMessage,
            confirmSnapshot,
            challenge: {
              challengerTeam: getDefenseTeam(g),
              callSummary: '원히트 원에러(1H1E) 추가 진루 판정',
              isHighLeverage: true,
              confirmSnapshot,
              reverseSnapshot,
            },
          },
          banner: cardBanner,
        };
      }

      if (code === 'A2') {
        const confirmSnapshot = buildSnapshot(g, {
          bases: { ...normal.bases, second: false },
          outs: g.outs + 1,
          balls: 0,
          strikes: 0,
          addedRuns: normal.runs,
          logMessage: `2루 보살(A2)! 타자 주자 2루 아웃${normal.runs > 0 ? ` (기존 주자 ${normal.runs}득점 유지)` : ''}`,
        });
        const reverseSnapshot = buildSnapshot(g, {
          bases: normal.bases,
          outs: g.outs,
          balls: 0,
          strikes: 0,
          addedRuns: normal.runs,
          logMessage: `2루 세이프 번복! ${info.label}(${hitFace}) 인정!`,
        });
        return {
          ...state,
          game: applySnapshotPreview(g, confirmSnapshot),
          pendingPlay: {
            ...state.pendingPlay,
            kind: 'CARD',
            summary: confirmSnapshot.logMessage,
            confirmSnapshot,
            challenge: {
              challengerTeam: getOffenseTeam(g),
              callSummary: '2루 보살(A2) 아웃 판정',
              isHighLeverage: true,
              confirmSnapshot,
              reverseSnapshot,
            },
          },
          banner: cardBanner,
        };
      }

      if (code === 'A3H') {
        const confirmSnapshot = buildSnapshot(g, {
          bases: { ...normal.bases, third: false },
          outs: g.outs + 1,
          balls: 0,
          strikes: 0,
          addedRuns: normal.runs,
          logMessage: '3루 보살(A3H)! 3루로 달리던 1루 주자 아웃!',
        });
        const reverseSnapshot = buildSnapshot(g, {
          bases: normal.bases,
          outs: g.outs,
          balls: 0,
          strikes: 0,
          addedRuns: normal.runs,
          logMessage: '3루 세이프 번복! 1루 주자 3루 안착!',
        });
        return {
          ...state,
          game: applySnapshotPreview(g, confirmSnapshot),
          pendingPlay: {
            ...state.pendingPlay,
            kind: 'CARD',
            summary: confirmSnapshot.logMessage,
            confirmSnapshot,
            challenge: {
              challengerTeam: getOffenseTeam(g),
              callSummary: '3루 보살(A3H) 아웃 판정',
              isHighLeverage: true,
              confirmSnapshot,
              reverseSnapshot,
            },
          },
          banner: cardBanner,
        };
      }

      if (code === 'AHH') {
        const confirmSnapshot = buildSnapshot(g, {
          bases: normal.bases,
          outs: g.outs + 1,
          balls: 0,
          strikes: 0,
          addedRuns: Math.max(0, normal.runs - 1),
          logMessage: '홈 보살(AHH)! 홈 쇄도 2루 주자 아웃 (득점 취소)!',
        });
        const reverseSnapshot = buildSnapshot(g, {
          bases: normal.bases,
          outs: g.outs,
          balls: 0,
          strikes: 0,
          addedRuns: normal.runs,
          logMessage: '홈 세이프 번복! 2루 주자 득점 인정!',
        });
        return {
          ...state,
          game: applySnapshotPreview(g, confirmSnapshot),
          pendingPlay: {
            ...state.pendingPlay,
            kind: 'CARD',
            summary: confirmSnapshot.logMessage,
            confirmSnapshot,
            challenge: {
              challengerTeam: getOffenseTeam(g),
              callSummary: '홈 보살(AHH) 아웃 판정',
              isHighLeverage: true,
              confirmSnapshot,
              reverseSnapshot,
            },
          },
          banner: cardBanner,
        };
      }
    }
  }

  return state;
}

function applyDefenseBatCardResult(
  state: CompanionState,
  code: 'GDP' | 'GBH' | 'GTP',
  banner: CompanionCenterBanner
): CompanionState {
  const pre = state.pendingPlay!.prePlayState;
  const g = pre.game;
  const batFace = state.pendingPlay!.batFace;
  const revAdv = advanceAllPlusBatterOne(g.bases);

  let confirmSnapshot: PlayOutcomeSnapshot;
  let callSummary: string;

  if (code === 'GTP') {
    confirmSnapshot = buildSnapshot(g, {
      bases: emptyBases(),
      outs: 3,
      balls: 0,
      strikes: 0,
      addedRuns: 0,
      logMessage: '땅볼 삼중살(GTP)! 주자 2명 + 타자 즉시 3아웃!',
    });
    callSummary = '땅볼 삼중살(GTP) 3아웃 판정';
  } else if (code === 'GBH') {
    confirmSnapshot = buildSnapshot(g, {
      bases: { ...g.bases },
      outs: g.outs + 1,
      balls: 0,
      strikes: 0,
      addedRuns: 0,
      logMessage: '주자 묶어두기(GBH)! 주자 진루 차단, 타자만 아웃!',
    });
    callSummary = '주자 묶어두기(GBH) 아웃 판정';
  } else {
    const bases = { ...g.bases, first: false };
    let runs = 0;
    if (batFace === 'G3' && g.outs === 0 && bases.third) {
      bases.third = false;
      runs = 1;
    }
    confirmSnapshot = buildSnapshot(g, {
      bases,
      outs: g.outs + 2,
      balls: 0,
      strikes: 0,
      addedRuns: runs,
      logMessage: `병살타(GDP) 완성! 2아웃!${runs > 0 ? ' (3루 주자 득점)' : ''}`,
    });
    callSummary = '병살타(GDP) 2아웃 판정';
  }

  const reverseSnapshot = buildSnapshot(g, {
    bases: revAdv.bases,
    outs: g.outs,
    balls: 0,
    strikes: 0,
    addedRuns: revAdv.runs,
    logMessage: `세이프 판정 번복! 타자 1루 출루, 전원 진루${revAdv.runs > 0 ? ` (${revAdv.runs}득점!)` : ''}`,
  });

  return {
    ...state,
    game: applySnapshotPreview(g, confirmSnapshot),
    step: 'CONFIRM_PLAY',
    counterPrompt: null,
    pendingPlay: {
      ...state.pendingPlay!,
      kind: 'CARD',
      summary: confirmSnapshot.logMessage,
      confirmSnapshot,
      challenge: {
        challengerTeam: getOffenseTeam(g),
        callSummary,
        isHighLeverage: true,
        confirmSnapshot,
        reverseSnapshot,
      },
    },
    banner,
  };
}

// ==========================================
// Step ④: Counter Prompt Resolution
// ==========================================

export function companionResolveCounter(
  state: CompanionState,
  countered: boolean
): CompanionState {
  if (state.step !== 'COUNTER_PROMPT' || !state.counterPrompt) return state;
  const { counterType, sourceCode, rnhDoubleSteal, preState } = state.counterPrompt;
  const g = preState.game;
  const offenseTeam = getOffenseTeam(g);
  const defenseTeam = getDefenseTeam(g);

  if (counterType === 'POE') {
    const outBases = { ...g.bases };
    if (sourceCode === 'PO1' || sourceCode === 'CO1') outBases.first = false;
    if (sourceCode === 'PO2') outBases.second = false;
    if (sourceCode === 'CO3') outBases.third = false;

    if (countered) {
      const adv = advanceAllRunnersOne(g.bases);
      const confirmSnapshot = buildSnapshot(g, {
        bases: adv.bases,
        outs: g.outs,
        balls: g.balls,
        strikes: g.strikes,
        addedRuns: adv.runs,
        logMessage: `견제 악송구(POE)! 견제 무효, 전원 1베이스 진루${adv.runs > 0 ? ` (${adv.runs}득점!)` : ''}`,
      });
      const reverseSnapshot = buildSnapshot(g, {
        bases: outBases,
        outs: g.outs + 1,
        balls: g.balls,
        strikes: g.strikes,
        addedRuns: 0,
        logMessage: '견제사 아웃으로 번복! 주자 아웃!',
      });
      return {
        ...preState,
        game: applySnapshotPreview(g, confirmSnapshot),
        step: 'CONFIRM_PLAY',
        counterPrompt: null,
        pendingPlay: {
          kind: 'CARD',
          summary: confirmSnapshot.logMessage,
          prePlayState: preState,
          confirmSnapshot,
          challenge: {
            challengerTeam: defenseTeam,
            callSummary: '견제 악송구(POE) 세이프 판정',
            isHighLeverage: true,
            confirmSnapshot,
            reverseSnapshot,
          },
        },
        banner: { kind: 'card', code: 'POE', label: '견제 악송구', color: 'offense' },
      };
    } else {
      const confirmSnapshot = buildSnapshot(g, {
        bases: outBases,
        outs: g.outs + 1,
        balls: g.balls,
        strikes: g.strikes,
        addedRuns: 0,
        logMessage: `${CARD_DEFINITIONS[sourceCode].name}(${sourceCode}) 성공! 주자 아웃!`,
      });
      const reverseSnapshot = buildSnapshot(g, {
        bases: { ...g.bases },
        outs: g.outs,
        balls: g.balls,
        strikes: g.strikes,
        addedRuns: 0,
        logMessage: '견제 세이프 번복! 주자 귀루 성공!',
      });
      return {
        ...preState,
        game: applySnapshotPreview(g, confirmSnapshot),
        step: 'CONFIRM_PLAY',
        counterPrompt: null,
        pendingPlay: {
          kind: 'CARD',
          summary: confirmSnapshot.logMessage,
          prePlayState: preState,
          confirmSnapshot,
          challenge: {
            challengerTeam: offenseTeam,
            callSummary: `${CARD_DEFINITIONS[sourceCode].name}(${sourceCode}) 아웃 판정`,
            isHighLeverage: true,
            confirmSnapshot,
            reverseSnapshot,
          },
        },
        banner: state.banner,
      };
    }
  }

  if (counterType === 'CS') {
    const outBases = { ...g.bases };
    const safeBases = { ...g.bases };
    let safeRuns = 0;

    if (sourceCode === 'SB2') {
      outBases.first = false;
      safeBases.first = false;
      safeBases.second = true;
    } else if (sourceCode === 'SB3') {
      outBases.second = false;
      safeBases.second = false;
      safeBases.third = true;
      if (rnhDoubleSteal && g.bases.first) {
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

    const csCode = sourceCode === 'SB2' ? 'CS2' : sourceCode === 'SB3' ? 'CS3' : 'CSH';

    if (countered) {
      const confirmSnapshot = buildSnapshot(g, {
        bases: outBases,
        outs: g.outs + 1,
        balls: g.balls,
        strikes: g.strikes,
        addedRuns: 0,
        logMessage: `${CARD_DEFINITIONS[csCode].name}(${csCode}) 성공! 주자 아웃!`,
      });
      const reverseSnapshot = buildSnapshot(g, {
        bases: safeBases,
        outs: g.outs,
        balls: g.balls,
        strikes: g.strikes,
        addedRuns: safeRuns,
        logMessage: `도루 세이프 판정!${safeRuns > 0 ? ' 1득점!' : ''}`,
      });
      return {
        ...preState,
        game: applySnapshotPreview(g, confirmSnapshot),
        step: 'CONFIRM_PLAY',
        counterPrompt: null,
        pendingPlay: {
          kind: 'CARD',
          summary: confirmSnapshot.logMessage,
          prePlayState: preState,
          confirmSnapshot,
          challenge: {
            challengerTeam: offenseTeam,
            callSummary: `${CARD_DEFINITIONS[csCode].name}(${csCode}) 아웃 판정`,
            isHighLeverage: true,
            confirmSnapshot,
            reverseSnapshot,
          },
        },
        banner: { kind: 'card', code: csCode, label: CARD_DEFINITIONS[csCode].name, color: 'defense' },
      };
    } else {
      const confirmSnapshot = buildSnapshot(g, {
        bases: safeBases,
        outs: g.outs,
        balls: g.balls,
        strikes: g.strikes,
        addedRuns: safeRuns,
        logMessage: `${rnhDoubleSteal ? '런앤드히트 더블스틸' : CARD_DEFINITIONS[sourceCode].name} 성공!${safeRuns > 0 ? ' 1득점!' : ''}`,
      });
      const reverseSnapshot = buildSnapshot(g, {
        bases: outBases,
        outs: g.outs + 1,
        balls: g.balls,
        strikes: g.strikes,
        addedRuns: 0,
        logMessage: '도루 태그 아웃으로 번복! 주자 아웃!',
      });
      return {
        ...preState,
        game: applySnapshotPreview(g, confirmSnapshot),
        step: 'CONFIRM_PLAY',
        counterPrompt: null,
        pendingPlay: {
          kind: 'CARD',
          summary: confirmSnapshot.logMessage,
          prePlayState: preState,
          confirmSnapshot,
          challenge: {
            challengerTeam: defenseTeam,
            callSummary: `${CARD_DEFINITIONS[sourceCode].name} 세이프 판정`,
            isHighLeverage: true,
            confirmSnapshot,
            reverseSnapshot,
          },
        },
        banner: state.banner,
      };
    }
  }

  if (counterType === 'BD') {
    if (countered) {
      const bdBases = { ...g.bases };
      if (sourceCode === 'SQ1' || sourceCode === 'SQ2' || bdBases.third) {
        bdBases.third = g.bases.second;
        bdBases.second = g.bases.first;
        bdBases.first = true;
      } else if (bdBases.second) {
        bdBases.third = false;
        bdBases.second = g.bases.first;
        bdBases.first = true;
      } else {
        bdBases.third = false;
        bdBases.second = false;
        bdBases.first = true;
      }
      const revAdv = advanceAllPlusBatterOne(g.bases);
      const confirmSnapshot = buildSnapshot(g, {
        bases: bdBases,
        outs: g.outs + 1,
        balls: 0,
        strikes: 0,
        addedRuns: 0,
        logMessage: '번트 수비 성공(BD)! 선행 주자 아웃, 타자 1루 세이프',
      });
      const reverseSnapshot = buildSnapshot(g, {
        bases: revAdv.bases,
        outs: g.outs,
        balls: 0,
        strikes: 0,
        addedRuns: revAdv.runs,
        logMessage: `선행 주자 세이프 번복! 전원 진루${revAdv.runs > 0 ? ` (${revAdv.runs}득점!)` : ''}`,
      });
      return {
        ...preState,
        game: applySnapshotPreview(g, confirmSnapshot),
        step: 'CONFIRM_PLAY',
        counterPrompt: null,
        pendingPlay: {
          kind: 'CARD',
          summary: confirmSnapshot.logMessage,
          prePlayState: preState,
          confirmSnapshot,
          challenge: {
            challengerTeam: offenseTeam,
            callSummary: '번트 수비(BD) 선행 주자 아웃 판정',
            isHighLeverage: true,
            confirmSnapshot,
            reverseSnapshot,
          },
        },
        banner: { kind: 'card', code: 'BD', label: '번트 수비 성공', color: 'defense' },
      };
    } else {
      if (sourceCode === 'SQ2') {
        const adv = advanceAllPlusBatterOne(g.bases);
        const confirmSnapshot = buildSnapshot(g, {
          bases: adv.bases,
          outs: g.outs,
          balls: 0,
          strikes: 0,
          addedRuns: adv.runs,
          logMessage: '스퀴즈 2(SQ2) 대성공! 3루 주자 득점, 타자 1루 세이프!',
        });
        const reverseSnapshot = buildSnapshot(g, {
          bases: { ...g.bases },
          outs: g.outs + 1,
          balls: 0,
          strikes: 0,
          addedRuns: 0,
          logMessage: '스퀴즈 2 번복! 타자 아웃 및 득점·진루 취소!',
        });
        return {
          ...preState,
          game: applySnapshotPreview(g, confirmSnapshot),
          step: 'CONFIRM_PLAY',
          counterPrompt: null,
          pendingPlay: {
            kind: 'CARD',
            summary: confirmSnapshot.logMessage,
            prePlayState: preState,
            confirmSnapshot,
            challenge: {
              challengerTeam: defenseTeam,
              callSummary: '스퀴즈 2(SQ2) 세이프 판정',
              isHighLeverage: true,
              confirmSnapshot,
              reverseSnapshot,
            },
          },
          banner: state.banner,
        };
      }
      const adv = advanceAllRunnersOne(g.bases);
      const safeAdv = advanceAllPlusBatterOne(g.bases);
      const label = sourceCode === 'SQ1' ? '스퀴즈 1(SQ1)' : '희생번트(SB)';
      const confirmSnapshot = buildSnapshot(g, {
        bases: adv.bases,
        outs: g.outs + 1,
        balls: 0,
        strikes: 0,
        addedRuns: adv.runs,
        logMessage: `${label} 성공! 타자 아웃, 전원 1루 진루${adv.runs > 0 ? ` (${adv.runs}득점!)` : ''}`,
      });
      const reverseSnapshot = buildSnapshot(g, {
        bases: safeAdv.bases,
        outs: g.outs,
        balls: 0,
        strikes: 0,
        addedRuns: safeAdv.runs,
        logMessage: `${label} 1루 세이프 번복! 타자 1루 출루`,
      });
      return {
        ...preState,
        game: applySnapshotPreview(g, confirmSnapshot),
        step: 'CONFIRM_PLAY',
        counterPrompt: null,
        pendingPlay: {
          kind: 'CARD',
          summary: confirmSnapshot.logMessage,
          prePlayState: preState,
          confirmSnapshot,
          challenge: {
            challengerTeam: offenseTeam,
            callSummary: `${label} 타자 아웃 판정`,
            isHighLeverage: true,
            confirmSnapshot,
            reverseSnapshot,
          },
        },
        banner: state.banner,
      };
    }
  }

  // counterType === 'E' (after GDP / GBH / GTP)
  if (counterType === 'E') {
    const defResult = applyDefenseBatCardResult(
      preState,
      sourceCode as 'GDP' | 'GBH' | 'GTP',
      state.banner!
    );
    if (!countered) {
      return defResult;
    }
    // Offense played E!
    const origPre = preState.pendingPlay!.prePlayState;
    const origG = origPre.game;
    const adv = advanceAllPlusBatterOne(origG.bases);
    const confirmSnapshot = buildSnapshot(origG, {
      bases: adv.bases,
      outs: origG.outs,
      balls: 0,
      strikes: 0,
      addedRuns: adv.runs,
      logMessage: `수비 실책(E)! ${CARD_DEFINITIONS[sourceCode].name} 무효, 타자 1루 출루 및 전원 진루${adv.runs > 0 ? ` (${adv.runs}득점!)` : ''}`,
    });
    const reverseSnapshot = defResult.pendingPlay!.confirmSnapshot;
    return {
      ...preState,
      game: applySnapshotPreview(origG, confirmSnapshot),
      step: 'CONFIRM_PLAY',
      counterPrompt: null,
      pendingPlay: {
        ...preState.pendingPlay!,
        kind: 'CARD',
        summary: confirmSnapshot.logMessage,
        confirmSnapshot,
        challenge: {
          challengerTeam: getDefenseTeam(origG),
          callSummary: '수비 실책(E) 세이프 판정',
          isHighLeverage: true,
          confirmSnapshot,
          reverseSnapshot,
        },
      },
      banner: { kind: 'card', code: 'E', label: '수비 실책', color: 'offense' },
    };
  }

  return state;
}

// ==========================================
// Step ⑤: Runner Select, IFL Declare, Confirm Play, Physical Challenge
// ==========================================

export function companionResolveRunnerSelect(
  state: CompanionState,
  chosenBase: BaseKey
): CompanionState {
  if (state.step !== 'RUNNER_SELECT' || !state.runnerSelection) return state;
  const g = state.game;
  const { reason } = state.runnerSelection;
  const offenseTeam = getOffenseTeam(g);
  const baseLabel =
    chosenBase === 'third' ? '3루' : chosenBase === 'second' ? '2루' : '1루';

  if (reason === 'LDP' || reason === 'HNR_FLYOUT') {
    const outBases = { ...g.bases, [chosenBase]: false };
    const revAdv = advanceAllPlusBatterOne(g.bases);
    const playName = reason === 'LDP' ? '직선타 병살(LDP)' : '히트앤드런 뜬공 병살';
    const confirmSnapshot = buildSnapshot(g, {
      bases: outBases,
      outs: g.outs + 2,
      balls: 0,
      strikes: 0,
      addedRuns: 0,
      logMessage: `${playName}! 타자와 ${baseLabel} 주자 동시 아웃 (2아웃)!`,
    });
    const reverseSnapshot = buildSnapshot(g, {
      bases: revAdv.bases,
      outs: g.outs,
      balls: 0,
      strikes: 0,
      addedRuns: revAdv.runs,
      logMessage: `${playName} 번복! 타자 1루 세이프 및 전원 진루`,
    });
    return {
      ...state,
      game: applySnapshotPreview(g, confirmSnapshot),
      step: 'CONFIRM_PLAY',
      runnerSelection: null,
      pendingPlay: {
        kind: 'CARD',
        summary: confirmSnapshot.logMessage,
        prePlayState: state,
        confirmSnapshot,
        challenge: {
          challengerTeam: offenseTeam,
          callSummary: `${playName} 2아웃 판정`,
          isHighLeverage: true,
          confirmSnapshot,
          reverseSnapshot,
        },
      },
    };
  }

  // RHB
  const outBases = { ...g.bases };
  if (chosenBase === 'first') {
    outBases.first = true;
  } else {
    outBases.second = g.bases.first;
    outBases.first = true;
  }
  const revAdv = advanceAllPlusBatterOne(g.bases);
  const confirmSnapshot = buildSnapshot(g, {
    bases: outBases,
    outs: g.outs + 1,
    balls: 0,
    strikes: 0,
    addedRuns: 0,
    logMessage: `타구 맞은 주자 아웃(RHB)! ${baseLabel} 주자 아웃, 타자 1루 세이프`,
  });
  const reverseSnapshot = buildSnapshot(g, {
    bases: revAdv.bases,
    outs: g.outs,
    balls: 0,
    strikes: 0,
    addedRuns: revAdv.runs,
    logMessage: '타구 아웃 번복! 타자 1루 세이프 및 전원 진루',
  });
  return {
    ...state,
    game: applySnapshotPreview(g, confirmSnapshot),
    step: 'CONFIRM_PLAY',
    runnerSelection: null,
    pendingPlay: {
      kind: 'CARD',
      summary: confirmSnapshot.logMessage,
      prePlayState: state,
      confirmSnapshot,
      challenge: {
        challengerTeam: offenseTeam,
        callSummary: `타구 맞은 주자(RHB) ${baseLabel} 아웃 판정`,
        isHighLeverage: true,
        confirmSnapshot,
        reverseSnapshot,
      },
    },
  };
}

export function companionDeclareIfl(state: CompanionState): CompanionState {
  if (state.step !== 'CONFIRM_PLAY' || !state.pendingPlay) return state;
  const snap = {
    ...state.pendingPlay.confirmSnapshot,
    logMessage: '인필드플라이(IFL) 선언! 타자만 아웃 확정 (IFD 차단)',
  };
  return {
    ...state,
    iflDeclared: true,
    game: applySnapshotPreview(state.game, snap),
    pendingPlay: {
      ...state.pendingPlay,
      summary: snap.logMessage,
      confirmSnapshot: snap,
    },
    banner: { kind: 'info', code: 'IFL', label: '인필드플라이 선언', color: 'offense' },
  };
}

export function companionConfirmPlay(state: CompanionState): CompanionState {
  if (state.step !== 'CONFIRM_PLAY' || !state.pendingPlay) return state;
  return commitToNextPitch(state, state.pendingPlay.confirmSnapshot, state.banner);
}

export function companionApplyManualChallenge(
  state: CompanionState,
  challengerTeam: TeamSide,
  result: ChallengeCardResult
): CompanionState {
  if (state.step !== 'CONFIRM_PLAY' || !state.pendingPlay?.challenge) return state;
  const ch = state.pendingPlay.challenge;
  const g = state.game;

  const nextRemaining = {
    away:
      challengerTeam === 'away'
        ? Math.max(0, g.challengesRemaining.away - 1)
        : g.challengesRemaining.away,
    home:
      challengerTeam === 'home'
        ? Math.max(0, g.challengesRemaining.home - 1)
        : g.challengesRemaining.home,
  };

  const chosen = result === 'Reverse' ? ch.reverseSnapshot : ch.confirmSnapshot;
  const prefix =
    result === 'Reverse' ? '[비디오 판독 번복!] ' : '[비디오 판독 원심 유지] ';

  const withRemaining: CompanionState = {
    ...state,
    game: { ...g, challengesRemaining: nextRemaining },
  };

  return commitToNextPitch(
    withRemaining,
    { ...chosen, logMessage: `${prefix}${chosen.logMessage}` },
    {
      kind: 'info',
      code: result === 'Reverse' ? 'REVERSE' : 'CONFIRM',
      label: result === 'Reverse' ? '판정 번복!' : '원심 유지',
      color: result === 'Reverse' ? 'amber' : 'defense',
    }
  );
}

// ==========================================
// Dynamic Context-Filtered Card Lists for CompanionInputPanel
// ==========================================

export function getCompanionPitchCards(state: CompanionState): CardCode[] {
  const g = state.game;
  const diff = g.config.difficulty;
  const cards: CardCode[] = [];

  // 1. Pre-pitch cards (based on current bases/balls)
  if (hasAnyRunner(g.bases) && isCardAllowed('BK', diff)) cards.push('BK');
  if (g.bases.first && !g.bases.second && isCardAllowed('SB2', diff)) cards.push('SB2');
  if (g.bases.second && !g.bases.third && isCardAllowed('SB3', diff)) cards.push('SB3');
  if (g.bases.third && isCardAllowed('SBH', diff)) cards.push('SBH');
  if (g.bases.first && !g.bases.third && isCardAllowed('HNR', diff)) cards.push('HNR');
  if (g.balls === 3 && g.bases.first && !g.bases.third && isCardAllowed('RNH', diff)) {
    cards.push('RNH');
  }
  if (g.bases.first && isCardAllowed('PO1', diff)) cards.push('PO1');
  if (g.bases.second && isCardAllowed('PO2', diff)) cards.push('PO2');

  // 2. Retroactive post-pitch cards (based on just-tapped pitch!)
  if (state.retroPitch) {
    const pFace = state.retroPitch.pitchFace;
    const preG = state.retroPitch.prePitchState.game;
    const isWalkOrK =
      (pFace === 'B' && preG.balls === 3) ||
      ((pFace === 'S' || pFace === 'SM') && preG.strikes === 2);

    if (pFace === 'B' && isCardAllowed('HBP', diff)) cards.push('HBP');
    if (
      (pFace === 'B' || pFace === 'SM') &&
      hasAnyRunner(preG.bases) &&
      !(pFace === 'SM' && preG.outs === 2 && preG.strikes === 2) &&
      isCardAllowed('WP', diff)
    ) {
      cards.push('WP');
    }
    if (
      pFace === 'SM' &&
      preG.strikes === 2 &&
      (!preG.bases.first || preG.outs === 2) &&
      isCardAllowed('SNO', diff)
    ) {
      cards.push('SNO');
    }
    if (pFace === 'SM' && isCardAllowed('CIB', diff)) cards.push('CIB');
    if (
      !isWalkOrK &&
      (pFace === 'S' || pFace === 'SM' || pFace === 'B') &&
      preG.bases.first &&
      isCardAllowed('CO1', diff)
    ) {
      cards.push('CO1');
    }
    if (
      !isWalkOrK &&
      (pFace === 'S' || pFace === 'SM' || pFace === 'B') &&
      preG.bases.third &&
      isCardAllowed('CO3', diff)
    ) {
      cards.push('CO3');
    }
    if (pFace === 'F' && isCardAllowed('FFO', diff)) cards.push('FFO');
  }

  return Array.from(new Set(cards));
}

export function getCompanionConfirmCards(state: CompanionState): CardCode[] {
  if (state.step !== 'CONFIRM_PLAY' || !state.pendingPlay) return [];
  const pp = state.pendingPlay;
  const pre = pp.prePlayState;
  const g = pre.game;
  const diff = g.config.difficulty;
  const isHnr = pre.activeRunPlay === 'HNR';
  const cards: CardCode[] = [];

  // Exception pitch confirm (e.g. 2S SM or Pro RNH F)
  if (pp.kind === 'PITCH' && state.retroPitch) {
    const pFace = state.retroPitch.pitchFace;
    if (
      pFace === 'SM' &&
      g.strikes === 2 &&
      (!g.bases.first || g.outs === 2) &&
      isCardAllowed('SNO', diff)
    ) {
      cards.push('SNO');
    }
    if (pFace === 'SM' && isCardAllowed('CIB', diff)) cards.push('CIB');
    if (pFace === 'F' && isCardAllowed('FFO', diff)) cards.push('FFO');
    return cards;
  }

  // Batting reactions
  if (pp.kind === 'BAT' && pp.batFace) {
    const f = pp.batFace;
    if (f === 'HR') {
      if (isCardAllowed('HRC', diff)) cards.push('HRC');
      return cards;
    }

    if (!isHnr && (f === 'GF' || f === 'G3' || f === 'GA') && g.outs < 2 && g.bases.first && isCardAllowed('GDP', diff)) {
      cards.push('GDP');
    }
    if (f === 'GA' && (g.bases.second || g.bases.third) && isCardAllowed('GBH', diff)) {
      cards.push('GBH');
    }
    if (!isHnr && f === 'GF' && g.outs === 0 && g.bases.first && g.bases.second && isCardAllowed('GTP', diff)) {
      cards.push('GTP');
    }
    if (!isHnr && g.outs <= 1 && g.bases.second && (f === 'F2' || f === 'FA') && isCardAllowed('A3F', diff)) {
      cards.push('A3F');
    }
    if (!isHnr && g.outs <= 1 && g.bases.third && (f === 'F3' || f === 'FA') && isCardAllowed('AHF', diff)) {
      cards.push('AHF');
    }
    if (
      !isHnr &&
      f === 'PO' &&
      g.outs <= 1 &&
      g.bases.first &&
      (!g.bases.second || !state.iflDeclared) &&
      isCardAllowed('IFD', diff)
    ) {
      cards.push('IFD');
    }
    if (!isHnr && (f === 'GF' || f === 'GA') && (g.bases.first || g.bases.second) && isCardAllowed('RHB', diff)) {
      cards.push('RHB');
    }
    if (isCardAllowed('E', diff)) cards.push('E');
    if (hasAnyRunner(g.bases) && (f === 'GF' || f === 'GA' || f === 'PO') && isCardAllowed('IOB', diff)) {
      cards.push('IOB');
    }
    return cards;
  }

  // Hit reactions
  if (pp.kind === 'HIT' && pp.hitFace) {
    const h = pp.hitFace;
    if (!pp.oneH1EApplied && isCardAllowed('1H1E', diff)) {
      cards.push('1H1E');
    }
    // Assist cards blocked once 1H1E is applied!
    if (!pp.oneH1EApplied) {
      if ((h === 'D2' || h === 'D3') && isCardAllowed('A2', diff)) cards.push('A2');
      if (g.bases.first && (h === 'L2' || h === 'C2' || h === 'R2' || h === 'D2') && isCardAllowed('A3H', diff)) {
        cards.push('A3H');
      }
      if (g.bases.second && (h === 'L2' || h === 'C2' || h === 'R2') && isCardAllowed('AHH', diff)) {
        cards.push('AHH');
      }
    }
  }

  return cards;
}

export function canCompanionDeclareIfl(state: CompanionState): boolean {
  if (state.step !== 'CONFIRM_PLAY' || !state.pendingPlay || state.iflDeclared) return false;
  if (state.pendingPlay.kind !== 'BAT' || state.pendingPlay.batFace !== 'PO') return false;
  const pre = state.pendingPlay.prePlayState;
  const g = pre.game;
  return (
    g.config.difficulty === 'advanced' &&
    pre.activeRunPlay !== 'HNR' &&
    g.outs <= 1 &&
    g.bases.first &&
    g.bases.second
  );
}

export function canCompanionChallenge(state: CompanionState): boolean {
  if (state.step !== 'CONFIRM_PLAY' || !state.pendingPlay?.challenge) return false;
  const g = state.game;
  return g.challengesRemaining.away > 0 || g.challengesRemaining.home > 0;
}

export function getCompanionChallengeDefaultTeam(state: CompanionState): TeamSide {
  const ch = state.pendingPlay?.challenge;
  if (!ch) return 'away';
  if (getChallengesLeft(state.game, ch.challengerTeam) > 0) {
    return ch.challengerTeam;
  }
  return ch.challengerTeam === 'away' ? 'home' : 'away';
}
