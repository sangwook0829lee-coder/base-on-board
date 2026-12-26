import React from 'react';
import { ArrowRight, Shield, Sword } from 'lucide-react';
import { CardActivationPopupState } from '../hooks/useGameController';

interface CardActivationModalProps {
  popup: CardActivationPopupState | null;
  onConfirm: () => void;
}

export const CardActivationModal: React.FC<CardActivationModalProps> = ({
  popup,
  onConfirm,
}) => {
  if (!popup) return null;

  const { card, teamName, isHuman } = popup;
  const isOffense = card.side === 'offense';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-5 backdrop-blur-[2px]">
      <div className="animate-pop-in w-full max-w-[330px] overflow-hidden rounded-3xl bg-white shadow-2xl border-2 border-white/80">
        {/* Top Banner */}
        <div
          className={`flex flex-col items-center px-5 pt-5 pb-4 text-white ${
            isOffense
              ? 'bg-gradient-to-b from-emerald-600 to-emerald-700'
              : 'bg-gradient-to-b from-[#143554] to-[#0f2942]'
          }`}
        >
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[11px] font-extrabold tracking-wide">
            {isOffense ? <Sword className="h-3.5 w-3.5" /> : <Shield className="h-3.5 w-3.5" />}
            {isHuman ? `${teamName} (나)` : `${teamName} (상대)`} · {isOffense ? '공격 카드' : '수비 카드'}
          </span>

          {/* Big Card Code Badge */}
          <div className="mt-4 flex h-20 w-20 items-center justify-center rounded-2xl bg-white/15 ring-4 ring-white/20 shadow-inner">
            <span className="text-3xl font-black tracking-tight">{card.code}</span>
          </div>

          <h2 className="mt-3 text-xl font-black tracking-tight">{card.name}</h2>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4">
          <div className="rounded-2xl bg-slate-50 p-3.5 text-center border border-slate-200/80">
            <p className="text-sm font-extrabold text-slate-900">{card.summary}</p>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{card.description}</p>
          </div>

          <button
            type="button"
            onClick={onConfirm}
            className={`flex w-full items-center justify-center gap-2 rounded-2xl py-3.5 text-sm font-black text-white shadow-lg active:scale-[0.98] transition ${
              isOffense
                ? 'bg-emerald-700 hover:bg-emerald-800 shadow-emerald-900/20'
                : 'bg-[#0f2942] hover:bg-[#163a5c] shadow-slate-900/20'
            }`}
          >
            <span>다음으로 진행</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
