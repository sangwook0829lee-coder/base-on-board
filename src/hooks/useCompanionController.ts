import { useCallback, useState } from 'react';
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
      applyWithHistory((prev) => companionInputPitch(prev, face));
    },
    [applyWithHistory]
  );

  const handleBatInput = useCallback(
    (face: BatFace) => {
      applyWithHistory((prev) => companionInputBat(prev, face));
    },
    [applyWithHistory]
  );

  const handleHitInput = useCallback(
    (face: HitFace) => {
      applyWithHistory((prev) => companionInputHit(prev, face));
    },
    [applyWithHistory]
  );

  const handleCardInput = useCallback(
    (code: CardCode) => {
      applyWithHistory((prev) => companionPlayCard(prev, code));
    },
    [applyWithHistory]
  );

  const handleCounterChoice = useCallback(
    (countered: boolean) => {
      applyWithHistory((prev) => companionResolveCounter(prev, countered));
    },
    [applyWithHistory]
  );

  const handleRunnerSelect = useCallback(
    (base: BaseKey) => {
      applyWithHistory((prev) => companionResolveRunnerSelect(prev, base));
    },
    [applyWithHistory]
  );

  const handleDeclareIfl = useCallback(() => {
    applyWithHistory((prev) => companionDeclareIfl(prev));
  }, [applyWithHistory]);

  const handleConfirmPlay = useCallback(() => {
    applyWithHistory((prev) => companionConfirmPlay(prev));
  }, [applyWithHistory]);

  const handleNextHalfInning = useCallback(() => {
    applyWithHistory((prev) => companionStartNextHalfInning(prev));
  }, [applyWithHistory]);

  const handleOpenManualChallenge = useCallback(() => {
    if (!companionState || !companionState.pendingPlay?.challenge) return;
    setManualChallengeModal({
      callSummary: companionState.pendingPlay.challenge.callSummary,
      selectedTeam: getCompanionChallengeDefaultTeam(companionState),
    });
  }, [companionState]);

  const handleSelectChallengeTeam = useCallback((team: TeamSide) => {
    setManualChallengeModal((prev) => (prev ? { ...prev, selectedTeam: team } : prev));
  }, []);

  const handleSubmitManualChallenge = useCallback(
    (result: ChallengeCardResult) => {
      if (!manualChallengeModal) return;
      const team = manualChallengeModal.selectedTeam;
      setManualChallengeModal(null);
      applyWithHistory((prev) => companionApplyManualChallenge(prev, team, result));
    },
    [manualChallengeModal, applyWithHistory]
  );

  const handleCloseManualChallenge = useCallback(() => {
    setManualChallengeModal(null);
  }, []);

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
