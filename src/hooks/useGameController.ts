import { useCallback, useEffect, useRef, useState } from 'react';
import {
  applyBatRoll,
  applyHitRoll,
  applyPitchRoll,
  createInitialGameState,
  getActiveSide,
  getActiveTeam,
  getPlayableCards,
  getTeamControl,
  getTeamName,
  isHumanTurn,
  passCurrentPhase,
  playCard,
  rollBatDie,
  rollHitDie,
  rollPitchDie,
  startNextHalfInning,
} from '../engine/baseballEngine';
import { decideAICardPlay } from '../engine/aiPlayer';
import { CARD_DEFINITIONS } from '../engine/gameData';
import {
  CardDefinition,
  CardSide,
  DiceKind,
  GameConfig,
  GameState,
} from '../engine/types';

export interface CardActivationPopupState {
  card: CardDefinition;
  cardUid: string;
  side: CardSide;
  teamName: string;
  isHuman: boolean;
}

const CARD_DECISION_PHASES = new Set([
  'PRE_PITCH_OFFENSE',
  'PRE_PITCH_DEFENSE',
  'COUNTER_STEAL',
  'COUNTER_PICKOFF',
  'POST_PITCH_OFFENSE',
  'POST_BAT_DEFENSE',
]);

export function useGameController() {
  const [gameState, setGameState] = useState<GameState | null>(null);
  const [rollingDice, setRollingDice] = useState<DiceKind | null>(null);
  const [cardPopup, setCardPopup] = useState<CardActivationPopupState | null>(null);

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
      setGameState(createInitialGameState(config));
    },
    [clearTimers]
  );

  const returnToSetup = useCallback(() => {
    clearTimers();
    setRollingDice(null);
    setCardPopup(null);
    setGameState(null);
  }, [clearTimers]);

  const executeRoll = useCallback(
    (kind: DiceKind) => {
      setRollingDice(kind);
      schedule(() => {
        setRollingDice(null);
        setGameState((prev) => {
          if (!prev) return prev;
          if (kind === 'pitch' && prev.phase === 'AWAIT_PITCH') {
            return applyPitchRoll(prev, rollPitchDie());
          }
          if (kind === 'bat' && prev.phase === 'AWAIT_BAT') {
            return applyBatRoll(prev, rollBatDie());
          }
          if (kind === 'hit' && prev.phase === 'AWAIT_HIT') {
            return applyHitRoll(prev, rollHitDie());
          }
          return prev;
        });
      }, 520);
    },
    [schedule]
  );

  // Human clicks the primary action button
  const handlePrimaryAction = useCallback(() => {
    if (!gameState || rollingDice || cardPopup) return;

    const { phase } = gameState;

    // Half-inning transition: user confirms after reading 3rd-out result
    if (phase === 'HALF_INNING_OVER') {
      setGameState((prev) => (prev ? startNextHalfInning(prev) : prev));
      return;
    }

    // Dice roll phases: user controls pacing for both offense & defense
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

    // If human is in PRE_PITCH_DEFENSE (skipping pickoff), go straight into rolling pitch!
    if (phase === 'PRE_PITCH_DEFENSE') {
      setGameState((prev) => (prev ? passCurrentPhase(prev) : prev));
      schedule(() => {
        executeRoll('pitch');
      }, 40);
      return;
    }

    // Any other card decision phase: pass and continue
    if (CARD_DECISION_PHASES.has(phase)) {
      setGameState((prev) => (prev ? passCurrentPhase(prev) : prev));
    }
  }, [gameState, rollingDice, cardPopup, executeRoll, schedule]);

  // Human taps a playable card in hand -> show large activation popup first
  const handlePlayHumanCard = useCallback(
    (cardUid: string, side: CardSide) => {
      if (!gameState || rollingDice || cardPopup) return;
      if (!isHumanTurn(gameState)) return;

      const hand = side === 'offense' ? gameState.offenseHand : gameState.defenseHand;
      const card = hand.find((c) => c.uid === cardUid);
      const activeTeam = getActiveTeam(gameState);
      if (!card || !activeTeam) return;

      setCardPopup({
        card: CARD_DEFINITIONS[card.code],
        cardUid: card.uid,
        side,
        teamName: getTeamName(gameState, activeTeam),
        isHuman: true,
      });
    },
    [gameState, rollingDice, cardPopup]
  );

  // User clicks "다음으로 진행" on either Human or AI card popup
  const handleConfirmCardPopup = useCallback(() => {
    if (!cardPopup) return;
    const { cardUid, side } = cardPopup;
    setCardPopup(null);
    setGameState((prev) => (prev ? playCard(prev, cardUid, side) : prev));
  }, [cardPopup]);

  // Automatic turn progression (Auto-skip when human has no playable cards, AI card decisions)
  // Dice rolls, card popups & half-inning transitions wait for user button tap so every judgment can be read clearly.
  useEffect(() => {
    if (!gameState || rollingDice || cardPopup) return;

    const { phase } = gameState;
    if (phase === 'GAME_OVER' || phase === 'HALF_INNING_OVER') return;

    const activeSide = getActiveSide(gameState);
    const activeTeam = getActiveTeam(gameState);
    if (!activeSide || !activeTeam) return;

    const control = getTeamControl(gameState, activeTeam);

    // Card decision phases
    if (CARD_DECISION_PHASES.has(phase)) {
      if (control === 'human') {
        const playable = getPlayableCards(gameState, activeSide);
        if (playable.length === 0) {
          // Interrupt UX: zero-delay auto-advance if human has no playable card
          const id = window.setTimeout(() => {
            setGameState((prev) => (prev ? passCurrentPhase(prev) : prev));
          }, 50);
          return () => window.clearTimeout(id);
        }
        // Otherwise wait for human input!
        return;
      }

      // AI card decision
      const aiChoice = decideAICardPlay(gameState);
      if (aiChoice) {
        const def = CARD_DEFINITIONS[aiChoice.code];
        const teamName = getTeamName(gameState, activeTeam);

        // Show large card activation popup and wait for user to tap "다음으로 진행"
        const startId = window.setTimeout(() => {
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
          phase === 'COUNTER_STEAL' || phase === 'COUNTER_PICKOFF' ? 320 : 60;
        const id = window.setTimeout(() => {
          setGameState((prev) => (prev ? passCurrentPhase(prev) : prev));
        }, delay);
        return () => window.clearTimeout(id);
      }
    }
  }, [gameState, rollingDice, cardPopup]);

  // Cleanup on unmount
  useEffect(() => {
    return () => clearTimers();
  }, [clearTimers]);

  return {
    gameState,
    rollingDice,
    cardPopup,
    startNewGame,
    returnToSetup,
    handlePrimaryAction,
    handlePlayHumanCard,
    handleConfirmCardPopup,
  };
}
