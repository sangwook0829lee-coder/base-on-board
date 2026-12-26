import React, { useState } from 'react';
import {
  BaseKey,
  CardDefinition,
  CardSide,
  DiceKind,
  GameState,
  PendingRunnerSelection,
} from '../engine/types';
import {
  CardActivationPopupState,
  ChallengeModalState,
} from '../hooks/useGameController';
import { ActionPanel } from './ActionPanel';
import { BaseballDiamond } from './BaseballDiamond';
import { CardActivationModal } from './CardActivationModal';
import { CardDetailModal } from './CardDetailModal';
import { ChallengeModal } from './ChallengeModal';
import { HandTray } from './HandTray';
import { RunnerSelectModal } from './RunnerSelectModal';
import { Scoreboard } from './Scoreboard';

interface GameScreenProps {
  state: GameState;
  rollingDice: DiceKind | null;
  cardPopup: CardActivationPopupState | null;
  runnerSelectModal: PendingRunnerSelection | null;
  challengeModal: ChallengeModalState | null;
  onPrimaryAction: () => void;
  onDeclareInfieldFly: () => void;
  onPlayCard: (cardUid: string, side: CardSide) => void;
  onConfirmCardPopup: () => void;
  onSelectRunner: (base: BaseKey) => void;
  onRequestChallenge: () => void;
  onConfirmChallengeModal: () => void;
  onOpenRulebook: () => void;
  onReturnToLobby?: () => void;
}

export const GameScreen: React.FC<GameScreenProps> = ({
  state,
  rollingDice,
  cardPopup,
  runnerSelectModal,
  challengeModal,
  onPrimaryAction,
  onDeclareInfieldFly,
  onPlayCard,
  onConfirmCardPopup,
  onSelectRunner,
  onRequestChallenge,
  onConfirmChallengeModal,
  onOpenRulebook,
  onReturnToLobby,
}) => {
  const [inspectedCard, setInspectedCard] = useState<CardDefinition | null>(null);
  const overlayDisabled = Boolean(
    rollingDice || cardPopup || runnerSelectModal || challengeModal
  );

  return (
    <div className="flex h-full w-full flex-col overflow-hidden bg-slate-50">
      {/* 1. Top 12%: Scoreboard */}
      <Scoreboard
        state={state}
        onOpenRulebook={onOpenRulebook}
        onReturnToLobby={onReturnToLobby}
      />

      {/* 2. Upper-mid 43%: Baseball Diamond + Dice + 2-line Log */}
      <BaseballDiamond state={state} rollingDice={rollingDice} />

      {/* 3. Lower-mid 15%: Prompt + Primary Action Button (+ Challenge / IFL button when eligible) */}
      <ActionPanel
        state={state}
        rollingDice={rollingDice}
        cardPopup={cardPopup}
        onPrimaryAction={onPrimaryAction}
        onRequestChallenge={onRequestChallenge}
        onDeclareInfieldFly={onDeclareInfieldFly}
      />

      {/* 4. Bottom 30%: 4-Card Hand Tray */}
      <HandTray
        state={state}
        disabled={overlayDisabled}
        onPlayCard={onPlayCard}
        onInspectCard={setInspectedCard}
      />

      {/* Card Activation Modal (Human & AI) */}
      <CardActivationModal popup={cardPopup} onConfirm={onConfirmCardPopup} />

      {/* Runner Selection Modal (LDP / RHB / HNR FO-PO) */}
      <RunnerSelectModal modal={runnerSelectModal} onSelectBase={onSelectRunner} />

      {/* Video Review Challenge Modal */}
      <ChallengeModal modal={challengeModal} onConfirm={onConfirmChallengeModal} />

      {/* Card Detail Popup */}
      <CardDetailModal card={inspectedCard} onClose={() => setInspectedCard(null)} />
    </div>
  );
};
