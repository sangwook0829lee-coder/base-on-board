import React from 'react';
import { CompanionState } from '../engine/companionEngine';
import {
  BaseKey,
  BatFace,
  CardCode,
  ChallengeCardResult,
  HitFace,
  PitchFace,
  TeamSide,
} from '../engine/types';
import { ManualChallengeModalState } from '../hooks/useCompanionController';
import { BaseballDiamond } from './BaseballDiamond';
import { CompanionActionPanel } from './CompanionActionPanel';
import { CompanionInputPanel } from './CompanionInputPanel';
import { ManualChallengeModal } from './ManualChallengeModal';
import { RunnerSelectModal } from './RunnerSelectModal';
import { Scoreboard } from './Scoreboard';

interface CompanionGameScreenProps {
  state: CompanionState;
  canUndo: boolean;
  manualChallengeModal: ManualChallengeModalState | null;
  onUndo: () => void;
  onPitchInput: (face: PitchFace) => void;
  onBatInput: (face: BatFace) => void;
  onHitInput: (face: HitFace) => void;
  onCardInput: (code: CardCode) => void;
  onCounterChoice: (countered: boolean) => void;
  onRunnerSelect: (base: BaseKey) => void;
  onDeclareIfl: () => void;
  onConfirmPlay: () => void;
  onNextHalfInning: () => void;
  onOpenManualChallenge: () => void;
  onSelectChallengeTeam: (team: TeamSide) => void;
  onSubmitManualChallenge: (result: ChallengeCardResult) => void;
  onCloseManualChallenge: () => void;
  onOpenRulebook: () => void;
  onReturnToLobby?: () => void;
}

export const CompanionGameScreen: React.FC<CompanionGameScreenProps> = ({
  state,
  canUndo,
  manualChallengeModal,
  onUndo,
  onPitchInput,
  onBatInput,
  onHitInput,
  onCardInput,
  onCounterChoice,
  onRunnerSelect,
  onDeclareIfl,
  onConfirmPlay,
  onNextHalfInning,
  onOpenManualChallenge,
  onSelectChallengeTeam,
  onSubmitManualChallenge,
  onCloseManualChallenge,
  onOpenRulebook,
  onReturnToLobby,
}) => {
  return (
    <div className="flex h-full w-full flex-col overflow-hidden bg-slate-50">
      {/* 1. Top 12%: Scoreboard */}
      <Scoreboard
        state={state.game}
        onOpenRulebook={onOpenRulebook}
        onReturnToLobby={onReturnToLobby}
      />

      {/* 2. Upper-mid 43%: Baseball Diamond + Jumbotron Center Banner + Red Undo Button + 2-line Log */}
      <BaseballDiamond
        state={state.game}
        rollingDice={null}
        companionBanner={state.banner}
        onUndo={onUndo}
        canUndo={canUndo}
      />

      {/* 3. Lower-mid 15%: Companion Action Bar */}
      <CompanionActionPanel
        state={state}
        onConfirmPlay={onConfirmPlay}
        onDeclareIfl={onDeclareIfl}
        onOpenChallenge={onOpenManualChallenge}
        onCounterChoice={onCounterChoice}
        onNextHalfInning={onNextHalfInning}
      />

      {/* 4. Bottom 30%: Physical Dice & Card Input Pad */}
      <CompanionInputPanel
        state={state}
        onPitchInput={onPitchInput}
        onBatInput={onBatInput}
        onHitInput={onHitInput}
        onCardInput={onCardInput}
        onOpenChallenge={onOpenManualChallenge}
      />

      {/* Reuse Runner Selection Modal (LDP / RHB / HNR FO-PO) */}
      <RunnerSelectModal
        modal={state.step === 'RUNNER_SELECT' ? state.runnerSelection : null}
        onSelectBase={onRunnerSelect}
      />

      {/* Manual Physical Challenge Modal */}
      <ManualChallengeModal
        modal={manualChallengeModal}
        game={state.game}
        onSelectTeam={onSelectChallengeTeam}
        onSubmitResult={onSubmitManualChallenge}
        onClose={onCloseManualChallenge}
      />
    </div>
  );
};
