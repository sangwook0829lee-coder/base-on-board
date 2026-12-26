import React, { useState } from 'react';
import { CardDefinition, CardSide, DiceKind, GameState } from '../engine/types';
import { CardActivationPopupState } from '../hooks/useGameController';
import { ActionPanel } from './ActionPanel';
import { BaseballDiamond } from './BaseballDiamond';
import { CardActivationModal } from './CardActivationModal';
import { CardDetailModal } from './CardDetailModal';
import { HandTray } from './HandTray';
import { Scoreboard } from './Scoreboard';

interface GameScreenProps {
  state: GameState;
  rollingDice: DiceKind | null;
  cardPopup: CardActivationPopupState | null;
  onPrimaryAction: () => void;
  onPlayCard: (cardUid: string, side: CardSide) => void;
  onConfirmCardPopup: () => void;
  onOpenRulebook: () => void;
}

export const GameScreen: React.FC<GameScreenProps> = ({
  state,
  rollingDice,
  cardPopup,
  onPrimaryAction,
  onPlayCard,
  onConfirmCardPopup,
  onOpenRulebook,
}) => {
  const [inspectedCard, setInspectedCard] = useState<CardDefinition | null>(null);

  return (
    <div className="flex h-full w-full flex-col overflow-hidden bg-slate-50">
      {/* 1. Top 12%: Scoreboard */}
      <Scoreboard state={state} onOpenRulebook={onOpenRulebook} />

      {/* 2. Upper-mid 43%: Baseball Diamond + Dice + 1-line Log */}
      <BaseballDiamond state={state} rollingDice={rollingDice} />

      {/* 3. Lower-mid 15%: Prompt + Primary Action Button */}
      <ActionPanel
        state={state}
        rollingDice={rollingDice}
        cardPopup={cardPopup}
        onPrimaryAction={onPrimaryAction}
      />

      {/* 4. Bottom 30%: 4-Card Hand Tray */}
      <HandTray
        state={state}
        disabled={Boolean(rollingDice || cardPopup)}
        onPlayCard={onPlayCard}
        onInspectCard={setInspectedCard}
      />

      {/* Card Activation Modal (Human & AI) */}
      <CardActivationModal popup={cardPopup} onConfirm={onConfirmCardPopup} />

      {/* Card Detail Popup */}
      <CardDetailModal card={inspectedCard} onClose={() => setInspectedCard(null)} />
    </div>
  );
};
