import { useCallback, useEffect, useRef, useState } from 'react';
import {
  applyBatRoll,
  applyHitRoll,
  applyPitchRoll,
  createInitialGameState,
  declareInfieldFly,
  getActiveSide,
  getActiveTeam,
  getPlayableCards,
  getTeamControl,
  getTeamName,
  isHumanTurn,
  passChallenge,
  passCurrentPhase,
  playCard,
  requestChallenge,
  resolveRunnerSelection,
  rollBatDie,
  rollHitDie,
  rollPitchDie,
  startNextHalfInning,
} from '../engine/baseballEngine';
import {
  decideAICardPlay,
  decideAIChallenge,
  decideAIInfieldFly,
  decideAIRunnerTarget,
} from '../engine/aiPlayer';
import { CARD_DEFINITIONS } from '../engine/gameData';
import {
  BaseKey,
  CardDefinition,
  CardSide,
  ChallengeCardResult,
  DiceKind,
  GameConfig,
  GameState,
  PendingRunnerSelection,
} from '../engine/types';
import { playSfx } from '../utils/soundManager';

export interface CardActivationPopupState {
  card: CardDefinition;
  cardUid: string;
  side: CardSide;
  teamName: string;
  isHuman: boolean;
}

export interface ChallengeModalState {
  challengerTeamName: string;
  isHumanChallenger: boolean;
  callSummary: string;
  result: ChallengeCardResult;
  resultLogMessage: string;
  nextState: GameState;
}

const CARD_DECISION_PHASES = new Set([
  'PRE_PITCH_OFFENSE',
  'PRE_PITCH_DEFENSE',
  'COUNTER_STEAL',
  'COUNTER_PICKOFF',
  'POST_PITCH_OFFENSE',
  'POST_PITCH_DEFENSE',
  'POST_CONTACT_OFFENSE',
  'COUNTER_BUNT',
  'POST_HR_OFFENSE',
  'POST_BAT_DEFENSE',
  'POST_BAT_OFFENSE_ERROR',
  'POST_HIT_OFFENSE',
  'POST_HIT_DEFENSE',
]);

export function useGameController() {
  const [gameState, setGameState] = useState<GameState | null>(null);
  const [rollingDice, setRollingDice] = useState<DiceKind | null>(null);
  const [cardPopup, setCardPopup] = useState<CardActivationPopupState | null>(null);
  const [challengeModal, setChallengeModal] = useState<ChallengeModalState | null>(null);

  const timersRef = useRef<number[]>([]);

  const clearTimers = useCallback(() => {
    for (const id of timersRef.current) {
      window.clearTimeout(id);
    }
    timersRef.current = [];
  }, []);

  const schedule = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(() => {
      timersRef.current = timersRef.current.filter((t) => t !== id);
      fn();
    }, ms);
    timersRef.current.push(id);
  }, []);

  const startNewGame = useCallback(
    (config: GameConfig) => {
      clearTimers();
      setRollingDice(null);
      setCardPopup(null);
      setChallengeModal(null);
      setGameState(createInitialGameState(config));
    },
    [clearTimers]
  );

  const restoreGameState = useCallback(
    (saved: GameState) => {
      clearTimers();
      setRollingDice(null);
      setCardPopup(null);
      setChallengeModal(null);
      setGameState(saved);
    },
    [clearTimers]
  );

  const returnToSetup = useCallback(() => {
    clearTimers();
    setRollingDice(null);
    setCardPopup(null);
    setChallengeModal(null);
    setGameState(null);
  }, [clearTimers]);

  const executeRoll = useCallback(
    (kind: DiceKind) => {
      playSfx('dice_roll');
      setRollingDice(kind);
      schedule(() => {
        setRollingDice(null);

        // Roll ONCE outside setGameState updater so React StrictMode double-invocation
        // never rolls two different faces or triggers overlapping SFX!
        if (kind === 'pitch') {
          const face = rollPitchDie();
          switch (face) {
            case 'S':
            case 'SM':
              playSfx('strike');
              break;
            case 'B':
              playSfx('ball');
              break;
            case 'F':
              playSfx('foul');
              break;
            case 'C':
              playSfx('c');
              break;
          }
          setGameState((prev) =>
            prev && prev.phase === 'AWAIT_PITCH' ? applyPitchRoll(prev, face) : prev
          );
          return;
        }

        if (kind === 'bat') {
          const face = rollBatDie();
          switch (face) {
            case 'HR':
              playSfx('homerun');
              break;
            case 'HT':
              playSfx('ht');
              break;
            default:
              playSfx('out');
              break;
          }
          setGameState((prev) =>
            prev && prev.phase === 'AWAIT_BAT' ? applyBatRoll(prev, face) : prev
          );
          return;
        }

        if (kind === 'hit') {
          const face = rollHitDie();
          switch (face) {
            case 'D2':
            case 'D3':
            case 'T3':
              playSfx('extra_hit');
              break;
            default:
              playSfx('hit');
              break;
          }
          setGameState((prev) =>
            prev && prev.phase === 'AWAIT_HIT' ? applyHitRoll(prev, face) : prev
          );
        }
      }, 520);
    },
    [schedule]
  );

  // Show RunnerSelectModal when phase is AWAIT_RUNNER_SELECT and it's Human's turn
  const runnerSelectModal: PendingRunnerSelection | null =
    gameState &&
    gameState.phase === 'AWAIT_RUNNER_SELECT' &&
    isHumanTurn(gameState) &&
    !rollingDice &&
    !cardPopup &&
    !challengeModal
      ? gameState.pendingRunnerSelection
      : null;

  const isOverlayOpen = Boolean(
    rollingDice || cardPopup || runnerSelectModal || challengeModal
  );

  // Human clicks the primary action button
  const handlePrimaryAction = useCallback(() => {
    if (!gameState || isOverlayOpen) return;

    const { phase } = gameState;

    if (phase === 'HALF_INNING_OVER') {
      playSfx('click');
      setGameState((prev) => (prev ? startNextHalfInning(prev) : prev));
      return;
    }

    if (phase === 'AWAIT_PITCH') {
      executeRoll('pitch');
      return;
    }
    if (phase === 'AWAIT_BAT') {
      executeRoll('bat');
      return;
    }
    if (phase === 'AWAIT_HIT') {
      executeRoll('hit');
      return;
    }

    if (!isHumanTurn(gameState)) return;

    if (phase === 'CHALLENGE_WINDOW') {
      playSfx('click');
      setGameState((prev) => (prev ? passChallenge(prev) : prev));
      return;
    }

    if (phase === 'INFIELD_FLY_CHECK') {
      playSfx('click');
      setGameState((prev) => (prev ? passCurrentPhase(prev) : prev));
      return;
    }

    if (phase === 'PRE_PITCH_DEFENSE') {
      setGameState((prev) => (prev ? passCurrentPhase(prev) : prev));
      schedule(() => {
        executeRoll('pitch');
      }, 40);
      return;
    }

    if (CARD_DECISION_PHASES.has(phase)) {
      playSfx('click');
      setGameState((prev) => (prev ? passCurrentPhase(prev) : prev));
    }
  }, [gameState, isOverlayOpen, executeRoll, schedule]);

  // Human clicks [IFL 선언] button in ActionPanel
  const handleDeclareInfieldFly = useCallback(() => {
    if (!gameState || isOverlayOpen) return;
    if (gameState.phase !== 'INFIELD_FLY_CHECK' || !isHumanTurn(gameState)) return;
    playSfx('card_play');
    setGameState((prev) => (prev ? declareInfieldFly(prev) : prev));
  }, [gameState, isOverlayOpen]);

  // Human taps a playable card in hand -> show large activation popup first
  const handlePlayHumanCard = useCallback(
    (cardUid: string, side: CardSide) => {
      if (!gameState || isOverlayOpen) return;
      if (!isHumanTurn(gameState)) return;

      const hand = side === 'offense' ? gameState.offenseHand : gameState.defenseHand;
      const card = hand.find((c) => c.uid === cardUid);
      const activeTeam = getActiveTeam(gameState);
      if (!card || !activeTeam) return;

      playSfx('card_play');
      setCardPopup({
        card: CARD_DEFINITIONS[card.code],
        cardUid: card.uid,
        side,
        teamName: getTeamName(gameState, activeTeam),
        isHuman: true,
      });
    },
    [gameState, isOverlayOpen]
  );

  // User clicks "다음으로 진행" on either Human or AI card popup
  const handleConfirmCardPopup = useCallback(() => {
    if (!cardPopup || !gameState) return;
    const { card, cardUid, side } = cardPopup;
    setCardPopup(null);
    if (card.code === 'HRC') {
      playSfx('homerun');
    } else if (
      card.code === 'GDP' ||
      card.code === 'GTP' ||
      card.code === 'LDP' ||
      card.code === 'IFD' ||
      card.code === 'A3F' ||
      card.code === 'AHF'
    ) {
      playSfx('double_play');
    } else {
      playSfx('click');
    }
    setGameState((prev) => (prev ? playCard(prev, cardUid, side) : prev));
  }, [cardPopup, gameState]);

  // Human selects target runner in RunnerSelectModal (LDP / RHB / HNR FO-PO)
  const handleSelectRunner = useCallback((base: BaseKey) => {
    playSfx('double_play');
    setGameState((prev) => (prev ? resolveRunnerSelection(prev, base) : prev));
  }, []);

  // Human clicks [챌린지 요청] in ActionPanel
  const handleRequestChallenge = useCallback(() => {
    if (!gameState || isOverlayOpen) return;
    if (gameState.phase !== 'CHALLENGE_WINDOW' || !gameState.pendingChallenge) return;
    if (!isHumanTurn(gameState)) return;

    const challenger = gameState.pendingChallenge.challengerTeam;
    const { result, nextState } = requestChallenge(gameState);

    setChallengeModal({
      challengerTeamName: getTeamName(gameState, challenger),
      isHumanChallenger: true,
      callSummary: gameState.pendingChallenge.callSummary,
      result,
      resultLogMessage: nextState.logMessage,
      nextState,
    });
  }, [gameState, isOverlayOpen]);

  // User confirms challenge result modal -> commit nextState
  const handleConfirmChallengeModal = useCallback(() => {
    if (!challengeModal) return;
    const { nextState } = challengeModal;
    setChallengeModal(null);
    setGameState(nextState);
  }, [challengeModal]);

  // Automatic turn progression
  useEffect(() => {
    if (!gameState || isOverlayOpen) return;

    const { phase } = gameState;
    if (phase === 'GAME_OVER' || phase === 'HALF_INNING_OVER') return;

    // 1. Runner Selection (AI auto-picks; Human sees RunnerSelectModal)
    if (phase === 'AWAIT_RUNNER_SELECT') {
      if (isHumanTurn(gameState)) return;
      const target = decideAIRunnerTarget(gameState);
      const id = window.setTimeout(() => {
        setGameState((prev) => (prev ? resolveRunnerSelection(prev, target) : prev));
      }, 250);
      return () => window.clearTimeout(id);
    }

    // 2. Pro Infield Fly Token check (AI 80% declares; Human waits for [IFL 선언] / [패스])
    if (phase === 'INFIELD_FLY_CHECK') {
      if (isHumanTurn(gameState)) return;
      const aiDeclares = decideAIInfieldFly();
      const id = window.setTimeout(() => {
        setGameState((prev) => {
          if (!prev) return prev;
          return aiDeclares ? declareInfieldFly(prev) : passCurrentPhase(prev);
        });
      }, 280);
      return () => window.clearTimeout(id);
    }

    // 3. Challenge Window (AI decision; Human waits for button)
    if (phase === 'CHALLENGE_WINDOW' && gameState.pendingChallenge) {
      const challenger = gameState.pendingChallenge.challengerTeam;
      if (getTeamControl(gameState, challenger) === 'human') {
        return;
      }

      const aiWantsChallenge = decideAIChallenge(gameState);
      if (aiWantsChallenge) {
        const callSummary = gameState.pendingChallenge.callSummary;
        const challengerTeamName = getTeamName(gameState, challenger);
        const id = window.setTimeout(() => {
          const { result, nextState } = requestChallenge(gameState);
          setChallengeModal({
            challengerTeamName,
            isHumanChallenger: false,
            callSummary,
            result,
            resultLogMessage: nextState.logMessage,
            nextState,
          });
        }, 320);
        return () => window.clearTimeout(id);
      } else {
        const id = window.setTimeout(() => {
          setGameState((prev) => (prev ? passChallenge(prev) : prev));
        }, 60);
        return () => window.clearTimeout(id);
      }
    }

    const activeSide = getActiveSide(gameState);
    const activeTeam = getActiveTeam(gameState);
    if (!activeSide || !activeTeam) return;

    const control = getTeamControl(gameState, activeTeam);

    // 4. Card decision phases
    if (CARD_DECISION_PHASES.has(phase)) {
      if (control === 'human') {
        const playable = getPlayableCards(gameState, activeSide);
        if (playable.length === 0) {
          const id = window.setTimeout(() => {
            setGameState((prev) => (prev ? passCurrentPhase(prev) : prev));
          }, 50);
          return () => window.clearTimeout(id);
        }
        return;
      }

      // AI card decision
      const aiChoice = decideAICardPlay(gameState);
      if (aiChoice) {
        const def = CARD_DEFINITIONS[aiChoice.code];
        const teamName = getTeamName(gameState, activeTeam);

        const startId = window.setTimeout(() => {
          playSfx('card_play');
          setCardPopup({
            card: def,
            cardUid: aiChoice.uid,
            side: activeSide,
            teamName,
            isHuman: false,
          });
        }, 250);

        return () => window.clearTimeout(startId);
      } else {
        const delay =
          phase === 'COUNTER_STEAL' ||
          phase === 'COUNTER_PICKOFF' ||
          phase === 'COUNTER_BUNT'
            ? 280
            : 50;
        const id = window.setTimeout(() => {
          setGameState((prev) => (prev ? passCurrentPhase(prev) : prev));
        }, delay);
        return () => window.clearTimeout(id);
      }
    }
  }, [gameState, isOverlayOpen]);

  // State-driven SFX ONLY for score, inning change, and game over transitions
  const prevSnapshotRef = useRef<{
    totalScore: number;
    phase: GameState['phase'];
  } | null>(null);

  useEffect(() => {
    if (!gameState) {
      prevSnapshotRef.current = null;
      return;
    }
    const totalScore = gameState.awayScore + gameState.homeScore;
    const prev = prevSnapshotRef.current;

    if (prev) {
      if (gameState.phase === 'GAME_OVER' && prev.phase !== 'GAME_OVER') {
        playSfx('game_over');
      } else if (
        gameState.phase === 'HALF_INNING_OVER' &&
        prev.phase !== 'HALF_INNING_OVER'
      ) {
        playSfx('inning_change');
      } else if (totalScore > prev.totalScore) {
        window.setTimeout(() => playSfx('score'), 160);
      }
    }

    prevSnapshotRef.current = {
      totalScore,
      phase: gameState.phase,
    };
  }, [gameState]);

  useEffect(() => {
    return () => clearTimers();
  }, [clearTimers]);

  return {
    gameState,
    rollingDice,
    cardPopup,
    runnerSelectModal,
    challengeModal,
    startNewGame,
    restoreGameState,
    returnToSetup,
    handlePrimaryAction,
    handleDeclareInfieldFly,
    handlePlayHumanCard,
    handleConfirmCardPopup,
    handleSelectRunner,
    handleRequestChallenge,
    handleConfirmChallengeModal,
  };
}
