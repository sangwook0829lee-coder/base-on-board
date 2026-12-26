import React, { useEffect, useState } from 'react';
import { ArrowRight, CheckCircle2, RefreshCw, Video } from 'lucide-react';
import { ChallengeModalState } from '../hooks/useGameController';
import { playSfx } from '../utils/soundManager';

interface ChallengeModalProps {
  modal: ChallengeModalState | null;
  onConfirm: () => void;
}

export const ChallengeModal: React.FC<ChallengeModalProps> = ({ modal, onConfirm }) => {
  const [revealed, setRevealed] = useState(false);

  useEffect(() => {
    if (!modal) {
      setRevealed(false);
      return;
    }
    setRevealed(false);
    const id = window.setTimeout(() => {
      setRevealed(true);
      playSfx(modal.result === 'Reverse' ? 'challenge_reverse' : 'challenge_confirm');
    }, 550);
    return () => window.clearTimeout(id);
  }, [modal]);

  if (!modal) return null;

  const isReverse = modal.result === 'Reverse';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-5 backdrop-blur-[2px]">
      <div className="animate-pop-in w-full max-w-[330px] overflow-hidden rounded-3xl bg-white shadow-2xl border-2 border-white/80">
        {/* Header */}
        <div
          className={`flex flex-col items-center px-5 pt-5 pb-4 text-white transition-colors duration-300 ${
            !revealed
              ? 'bg-gradient-to-b from-slate-700 to-slate-800'
              : isReverse
              ? 'bg-gradient-to-b from-amber-500 to-amber-600'
              : 'bg-gradient-to-b from-[#143554] to-[#0f2942]'
          }`}
        >
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[11px] font-extrabold tracking-wide">
            <Video className="h-3.5 w-3.5" />
            {modal.challengerTeamName} ({modal.isHumanChallenger ? '나' : 'AI'}) 챌린지 요청
          </span>

          {/* Flip Card Visual */}
          <div
            className="mt-4 flex h-24 w-44 flex-col items-center justify-center rounded-2xl bg-white/15 ring-4 ring-white/25 shadow-inner transition-transform duration-500"
            style={{
              transform: revealed ? 'rotateY(0deg)' : 'rotateY(180deg)',
            }}
          >
            {!revealed ? (
              <div className="flex flex-col items-center" style={{ transform: 'rotateY(180deg)' }}>
                <Video className="h-7 w-7 animate-pulse text-amber-300" />
                <span className="mt-1 text-xs font-extrabold tracking-wider">
                  비디오 판독 중...
                </span>
              </div>
            ) : isReverse ? (
              <div className="flex flex-col items-center">
                <RefreshCw className="h-7 w-7 text-white" />
                <span className="mt-1 text-xl font-black tracking-tight">REVERSE</span>
                <span className="text-[11px] font-extrabold text-amber-100">판정 번복!</span>
              </div>
            ) : (
              <div className="flex flex-col items-center">
                <CheckCircle2 className="h-7 w-7 text-emerald-300" />
                <span className="mt-1 text-xl font-black tracking-tight">CONFIRM</span>
                <span className="text-[11px] font-extrabold text-slate-200">원심 유지</span>
              </div>
            )}
          </div>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4">
          <div className="rounded-2xl bg-slate-50 p-3.5 text-center border border-slate-200/80">
            <p className="text-[11px] font-bold text-slate-500">판독 대상: {modal.callSummary}</p>
            <p className="mt-1.5 text-sm font-extrabold text-slate-900 break-keep">
              {revealed ? modal.resultLogMessage : '심판진이 리플레이를 확인하고 있습니다...'}
            </p>
          </div>

          <button
            type="button"
            disabled={!revealed}
            onClick={onConfirm}
            className={`flex w-full items-center justify-center gap-2 rounded-2xl py-3.5 text-sm font-black text-white shadow-lg transition ${
              !revealed
                ? 'bg-slate-300 text-slate-500 cursor-not-allowed shadow-none'
                : isReverse
                ? 'bg-amber-600 hover:bg-amber-700 active:scale-[0.98]'
                : 'bg-[#0f2942] hover:bg-[#163a5c] active:scale-[0.98]'
            }`}
          >
            <span>{revealed ? '판독 결과 적용' : '판독 중...'}</span>
            {revealed && <ArrowRight className="h-4 w-4" />}
          </button>
        </div>
      </div>
    </div>
  );
};
