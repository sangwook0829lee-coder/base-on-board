import React, { useRef } from 'react';
import { Info, Shield, Sword } from 'lucide-react';
import {
  getHumanHand,
  getHumanRole,
  isCardPlayable,
  isHumanTurn,
} from '../engine/baseballEngine';
import { CARD_DEFINITIONS } from '../engine/gameData';
import { CardDefinition, CardInstance, CardSide, GameState } from '../engine/types';

interface HandTrayProps {
  state: GameState;
  disabled: boolean;
  onPlayCard: (cardUid: string, side: CardSide) => void;
  onInspectCard: (card: CardDefinition) => void;
}

export const HandTray: React.FC<HandTrayProps> = ({
  state,
  disabled,
  onPlayCard,
  onInspectCard,
}) => {
  const humanRole = getHumanRole(state);
  const hand = getHumanHand(state);
  const humanCanAct = isHumanTurn(state) && !disabled;
  const isOffense = humanRole === 'offense';

  const deckRemaining = isOffense
    ? state.offenseDeck.drawPile.length
    : state.defenseDeck.drawPile.length;

  const longPressTimerRef = useRef<number | null>(null);
  const longPressTriggeredRef = useRef(false);

  const clearLongPress = () => {
    if (longPressTimerRef.current !== null) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  };

  const handlePointerDown = (def: CardDefinition) => {
    longPressTriggeredRef.current = false;
    clearLongPress();
    longPressTimerRef.current = window.setTimeout(() => {
      longPressTriggeredRef.current = true;
      onInspectCard(def);
    }, 450);
  };

  const handlePointerUp = (card: CardInstance, playable: boolean) => {
    clearLongPress();
    if (longPressTriggeredRef.current) {
      longPressTriggeredRef.current = false;
      return;
    }
    if (playable && humanCanAct) {
      onPlayCard(card.uid, humanRole);
    }
  };

  return (
    <div className="flex h-[30%] w-full flex-col justify-between bg-slate-100 px-3 pt-2 pb-3 shrink-0">
      {/* Tray Header */}
      <div className="flex items-center justify-between text-[11px] font-bold">
        <div className="flex items-center gap-1.5">
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-extrabold text-white ${
              isOffense ? 'bg-emerald-700' : 'bg-[#0f2942]'
            }`}
          >
            {isOffense ? <Sword className="h-3 w-3" /> : <Shield className="h-3 w-3" />}
            {isOffense ? '내 공격 손패' : '내 수비 손패'}
          </span>
          <span className="text-[10px] text-slate-400">탭: 사용 · 길게/ⓘ: 설명</span>
        </div>
        <span className="text-[10px] font-bold text-slate-500">덱 잔여 {deckRemaining}장</span>
      </div>

      {/* 4 Cards Horizontal Grid */}
      <div className="grid flex-1 grid-cols-4 gap-2 pt-2.5 items-stretch">
        {hand.length === 0 ? (
          <div className="col-span-4 flex items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white/50 text-xs font-bold text-slate-400">
            새 이닝 손패를 배분하는 중...
          </div>
        ) : (
          hand.map((card) => {
            const def = CARD_DEFINITIONS[card.code];
            const playable = humanCanAct && isCardPlayable(state, card, humanRole);

            return (
              <div
                key={card.uid}
                role="button"
                tabIndex={0}
                onPointerDown={() => handlePointerDown(def)}
                onPointerUp={() => handlePointerUp(card, playable)}
                onPointerLeave={clearLongPress}
                onPointerCancel={clearLongPress}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    if (playable) onPlayCard(card.uid, humanRole);
                  }
                }}
                className={`relative flex flex-col justify-between rounded-2xl border-2 p-2 text-left select-none transition-all duration-200 ${
                  playable
                    ? isOffense
                      ? '-translate-y-2.5 border-emerald-600 bg-white shadow-lg shadow-emerald-900/15 ring-2 ring-emerald-400/50 cursor-pointer active:scale-95'
                      : '-translate-y-2.5 border-[#0f2942] bg-white shadow-lg shadow-slate-900/20 ring-2 ring-sky-400/50 cursor-pointer active:scale-95'
                    : 'translate-y-0 border-slate-300 bg-slate-200/80 grayscale opacity-45 cursor-default'
                }`}
              >
                {/* Top Row: Code Badge + Info Icon */}
                <div className="flex items-start justify-between gap-0.5">
                  <span
                    className={`rounded-md px-1.5 py-0.5 text-[10px] font-black tracking-tight text-white ${
                      isOffense ? 'bg-emerald-700' : 'bg-[#0f2942]'
                    }`}
                  >
                    {def.code}
                  </span>
                  <button
                    type="button"
                    onPointerDown={(e) => e.stopPropagation()}
                    onPointerUp={(e) => e.stopPropagation()}
                    onClick={(e) => {
                      e.stopPropagation();
                      onInspectCard(def);
                    }}
                    className="rounded-full p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                    aria-label={`${def.name} 상세 설명`}
                  >
                    <Info className="h-3.5 w-3.5" />
                  </button>
                </div>

                {/* Middle: Card Name */}
                <div className="my-1">
                  <div className="text-[11px] font-black leading-tight text-slate-900 break-keep">
                    {def.shortLabel}
                  </div>
                </div>

                {/* Bottom: Timing / Playable Pill */}
                <div
                  className={`rounded-lg px-1.5 py-1 text-center text-[9px] font-extrabold leading-tight ${
                    playable
                      ? isOffense
                        ? 'bg-emerald-50 text-emerald-800'
                        : 'bg-sky-50 text-[#0f2942]'
                      : 'bg-slate-300/60 text-slate-600'
                  }`}
                >
                  {playable ? '사용 가능!' : def.timingLabel}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
