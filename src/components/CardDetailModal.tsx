import React from 'react';
import { Shield, Sword, X } from 'lucide-react';
import { CardDefinition } from '../engine/types';

interface CardDetailModalProps {
  card: CardDefinition | null;
  onClose: () => void;
}

export const CardDetailModal: React.FC<CardDetailModalProps> = ({ card, onClose }) => {
  if (!card) return null;

  const isOffense = card.side === 'offense';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-5 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="animate-pop-in w-full max-w-[340px] overflow-hidden rounded-2xl bg-white shadow-2xl border border-slate-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          className={`flex items-center justify-between px-4 py-3.5 text-white ${
            isOffense ? 'bg-emerald-700' : 'bg-[#0f2942]'
          }`}
        >
          <div className="flex items-center gap-2">
            {isOffense ? <Sword className="h-4 w-4" /> : <Shield className="h-4 w-4" />}
            <span className="text-xs font-bold tracking-wider uppercase opacity-90">
              {isOffense ? '공격 카드' : '수비 카드'} · {card.code}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-1 hover:bg-white/15 active:scale-95 transition"
            aria-label="닫기"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 space-y-3">
          <div>
            <div className="flex items-baseline justify-between">
              <h3 className="text-lg font-extrabold text-slate-900">{card.name}</h3>
              <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600">
                덱 구성 {card.count}장
              </span>
            </div>
            <p className="mt-1 text-xs font-semibold text-emerald-700">
              발동 타이밍: {card.timingLabel}
            </p>
          </div>

          <div className="rounded-xl bg-slate-50 p-3 border border-slate-100">
            <p className="text-xs font-bold text-slate-800">{card.summary}</p>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
              {card.description}
            </p>
          </div>

          {card.counterTo && card.counterTo.length > 0 && (
            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-amber-700 bg-amber-50 px-3 py-2 rounded-lg border border-amber-200/70">
              <span>대응 대상:</span>
              <span className="font-bold">{card.counterTo.join(', ')}</span>
            </div>
          )}

          <button
            type="button"
            onClick={onClose}
            className="w-full rounded-xl bg-slate-900 py-2.5 text-xs font-bold text-white active:scale-[0.98] transition"
          >
            확인
          </button>
        </div>
      </div>
    </div>
  );
};
