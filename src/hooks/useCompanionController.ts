import { useCallback, useEffect, useRef, useState } from 'react';
import {
  companionApplyManualChallenge,
  companionConfirmPlay,
  companionDeclareIfl,
  companionInputBat,
  companionInputHit,
  companionInputPitch,
  companionPlayCard,
  companionResolveCounter,
  companionResolveRunnerSelect,
  companionStartNextHalfInning,
  CompanionState,
  createInitialCompanionState,
  getCompanionChallengeDefaultTeam,
} from '../engine/companionEngine';
import {
  BaseKey,
  BatFace,
  CardCode,
  ChallengeCardResult,
  GameConfig,
  HitFace,
  PitchFace,
  TeamSide,
} from '../engine/types';
import { playSfx } from '../utils/soundManager';

const MAX_HISTORY = 15;

export interface ManualChallengeModalState {
  callSummary: string;
  selectedTeam: TeamSide;
}

export function useCompanionController() {
  const [companionState, setCompanionState] = useState<CompanionState | null>(null);
  const [historyStack, setHistoryStack] = useState<CompanionState[]>([]);
  const [manualChallengeModal, setManualChallengeModal] =
    useState<ManualChallengeModalState | null>(null);

  const applyWithHistory = useCallback(
    (updater: (prev: CompanionState) => CompanionState) => {
      setCompanionState((prev) => {
        if (!prev) return prev;
        const next = updater(prev);
        if (next !== prev) {
          setHistoryStack((h) => [...h.slice(-(MAX_HISTORY - 1)), prev]);
        }
        return next;
      });
    },
    []
  );

  const startCompanionGame = useCallback((config: GameConfig) => {
    setHistoryStack([]);
    setManualChallengeModal(null);
    setCompanionState(createInitialCompanionState(config));
  }, []);

  const restoreCompanionGame = useCallback(
    (saved: CompanionState, savedHistory: CompanionState[] = []) => {
      setHistoryStack(savedHistory.slice(-MAX_HISTORY));
      setManualChallengeModal(null);
      setCompanionState(saved);
    },
    []
  );

  const exitCompanionGame = useCallback(() => {
    setHistoryStack([]);
    setManualChallengeModal(null);
    setCompanionState(null);
  }, []);

  const handleUndo = useCallback(() => {
    playSfx('click');
    setManualChallengeModal(null);
    setHistoryStack((prevStack) => {
      if (prevStack.length === 0) return prevStack;
      const last = prevStack[prevStack.length - 1];
      setCompanionState(last);
      return prevStack.slice(0, -1);
    });
  }, []);

  const handlePitchInput = useCallback(
    (face: PitchFace) => {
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
      applyWithHistory((prev) => companionInputPitch(prev, face));
    },
    [applyWithHistory]
  );

  const handleBatInput = useCallback(
    (face: BatFace) => {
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
      applyWithHistory((prev) => companionInputBat(prev, face));
    },
    [applyWithHistory]
  );

  const handleHitInput = useCallback(
    (face: HitFace) => {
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
      applyWithHistory((prev) => companionInputHit(prev, face));
    },
    [applyWithHistory]
  );

  const handleCardInput = useCallback(
    (code: CardCode) => {
      if (code === 'HRC') playSfx('homerun');
      else if (
        code === 'GDP' ||
        code === 'GTP' ||
        code === 'LDP' ||
        code === 'IFD' ||
        code === 'A3F' ||
        code === 'AHF'
      ) {
        playSfx('double_play');
      } else {
        playSfx('card_play');
      }
      applyWithHistory((prev) => companionPlayCard(prev, code));
    },
    [applyWithHistory]
  );

  const handleCounterChoice = useCallback(
    (countered: boolean) => {
      playSfx(countered ? 'card_play' : 'click');
      applyWithHistory((prev) => companionResolveCounter(prev, countered));
    },
    [applyWithHistory]
  );

  const handleRunnerSelect = useCallback(
    (base: BaseKey) => {
      playSfx('double_play');
      applyWithHistory((prev) => companionResolveRunnerSelect(prev, base));
    },
    [applyWithHistory]
  );

  const handleDeclareIfl = useCallback(() => {
    playSfx('card_play');
    applyWithHistory((prev) => companionDeclareIfl(prev));
  }, [applyWithHistory]);

  const handleConfirmPlay = useCallback(() => {
    playSfx('click');
    applyWithHistory((prev) => companionConfirmPlay(prev));
  }, [applyWithHistory]);

  const handleNextHalfInning = useCallback(() => {
    playSfx('click');
    applyWithHistory((prev) => companionStartNextHalfInning(prev));
  }, [applyWithHistory]);

  const handleOpenManualChallenge = useCallback(() => {
    if (!companionState || !companionState.pendingPlay?.challenge) return;
    playSfx('click');
    setManualChallengeModal({
      callSummary: companionState.pendingPlay.challenge.callSummary,
      selectedTeam: getCompanionChallengeDefaultTeam(companionState),
    });
  }, [companionState]);

  const handleSelectChallengeTeam = useCallback((team: TeamSide) => {
    playSfx('click');
    setManualChallengeModal((prev) => (prev ? { ...prev, selectedTeam: team } : prev));
  }, []);

  const handleSubmitManualChallenge = useCallback(
    (result: ChallengeCardResult) => {
      if (!manualChallengeModal) return;
      playSfx(result === 'Reverse' ? 'challenge_reverse' : 'challenge_confirm');
      const team = manualChallengeModal.selectedTeam;
      setManualChallengeModal(null);
      applyWithHistory((prev) => companionApplyManualChallenge(prev, team, result));
    },
    [manualChallengeModal, applyWithHistory]
  );

  const handleCloseManualChallenge = useCallback(() => {
    setManualChallengeModal(null);
  }, []);

  // State-driven SFX for score, inning change, and game over in 2P Companion
  const prevCompRef = useRef<{
    totalScore: number;
    step: CompanionState['step'];
  } | null>(null);

  useEffect(() => {
    if (!companionState) {
      prevCompRef.current = null;
      return;
    }
    const totalScore = companionState.game.awayScore + companionState.game.homeScore;
    const prev = prevCompRef.current;
    if (prev) {
      if (companionState.step === 'GAME_OVER' && prev.step !== 'GAME_OVER') {
        playSfx('game_over');
      } else if (
        companionState.step === 'HALF_INNING_OVER' &&
        prev.step !== 'HALF_INNING_OVER'
      ) {
        playSfx('inning_change');
      } else if (totalScore > prev.totalScore) {
        window.setTimeout(() => playSfx('score'), 160);
      }
    }
    prevCompRef.current = { totalScore, step: companionState.step };
  }, [companionState]);

  return {
    companionState,
    historyStack,
    canUndo: historyStack.length > 0,
    manualChallengeModal,
    startCompanionGame,
    restoreCompanionGame,
    exitCompanionGame,
    handleUndo,
    handlePitchInput,
    handleBatInput,
    handleHitInput,
    handleCardInput,
    handleCounterChoice,
    handleRunnerSelect,
    handleDeclareIfl,
    handleConfirmPlay,
    handleNextHalfInning,
    handleOpenManualChallenge,
    handleSelectChallengeTeam,
    handleSubmitManualChallenge,
    handleCloseManualChallenge,
  };
}
