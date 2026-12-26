import React from 'react';
import { CheckCircle2, RefreshCw, Video, X } from 'lucide-react';
import { ChallengeCardResult, GameState, TeamSide } from '../engine/types';
import { ManualChallengeModalState } from '../hooks/useCompanionController';

interface ManualChallengeModalProps {
  modal: ManualChallengeModalState | null;
  game: GameState;
  onSelectTeam: (team: TeamSide) => void;
  onSubmitResult: (result: ChallengeCardResult) => void;
  onClose: () => void;
}

export const ManualChallengeModal: React.FC<ManualChallengeModalProps> = ({
  modal,
  game,
  onSelectTeam,
  onSubmitResult,
  onClose,
}) => {
  if (!modal) return null;

  const awayLeft = game.challengesRemaining.away;
  const homeLeft = game.challengesRemaining.home;
  const selectedLeft = modal.selectedTeam === 'away' ? awayLeft : homeLeft;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-5 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="animate-pop-in w-full max-w-[340px] overflow-hidden rounded-3xl bg-white shadow-2xl border-2 border-white/80"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between bg-[#0f2942] px-5 py-4 text-white">
          <div className="flex items-center gap-2">
            <Video className="h-4.5 w-4.5 text-amber-300" />
            <h2 className="text-sm font-black tracking-tight">실물 챌린지 판독 입력</h2>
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
        <div className="p-4 space-y-3.5">
          <div className="rounded-2xl bg-slate-50 p-3 text-center border border-slate-200/80">
            <p className="text-[11px] font-bold text-slate-500">판독 대상</p>
            <p className="mt-0.5 text-xs font-black text-slate-900">{modal.callSummary}</p>
          </div>

          {/* Requesting Team Toggle */}
          <div>
            <p className="mb-1.5 text-[11px] font-bold text-slate-500">요청 팀 (남은 챌린지 1장 차감)</p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={awayLeft <= 0}
                onClick={() => onSelectTeam('away')}
                className={`rounded-xl border-2 px-2.5 py-2 text-xs font-extrabold transition ${
                  awayLeft <= 0
                    ? 'border-slate-200 bg-slate-100 text-slate-400 cursor-not-allowed'
                    : modal.selectedTeam === 'away'
                    ? 'border-emerald-600 bg-emerald-50 text-emerald-900'
                    : 'border-slate-200 bg-white text-slate-700'
                }`}
              >
                <div className="truncate">{game.awayTeamName}</div>
                <div className="text-[10px] font-bold opacity-75">남음 {awayLeft}장</div>
              </button>
              <button
                type="button"
                disabled={homeLeft <= 0}
                onClick={() => onSelectTeam('home')}
                className={`rounded-xl border-2 px-2.5 py-2 text-xs font-extrabold transition ${
                  homeLeft <= 0
                    ? 'border-slate-200 bg-slate-100 text-slate-400 cursor-not-allowed'
                    : modal.selectedTeam === 'home'
                    ? 'border-emerald-600 bg-emerald-50 text-emerald-900'
                    : 'border-slate-200 bg-white text-slate-700'
                }`}
              >
                <div className="truncate">{game.homeTeamName}</div>
                <div className="text-[10px] font-bold opacity-75">남음 {homeLeft}장</div>
              </button>
            </div>
          </div>

          {/* Physical Card Result Input Buttons */}
          <div>
            <p className="mb-1.5 text-[11px] font-bold text-slate-500">
              테이블에서 뒤집은 실물 챌린지 카드 결과를 선택하세요
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={selectedLeft <= 0}
                onClick={() => onSubmitResult('Confirm')}
                className="flex flex-col items-center justify-center gap-1 rounded-2xl bg-[#0f2942] py-3.5 text-white shadow-md active:scale-[0.98] transition disabled:opacity-40"
              >
                <CheckCircle2 className="h-5 w-5 text-emerald-300" />
                <span className="text-xs font-black">Confirm</span>
                <span className="text-[10px] font-bold text-slate-300">원심 유지</span>
              </button>
              <button
                type="button"
                disabled={selectedLeft <= 0}
                onClick={() => onSubmitResult('Reverse')}
                className="flex flex-col items-center justify-center gap-1 rounded-2xl bg-amber-500 py-3.5 text-slate-950 shadow-md active:scale-[0.98] transition disabled:opacity-40"
              >
                <RefreshCw className="h-5 w-5 text-amber-950" />
                <span className="text-xs font-black">Reverse</span>
                <span className="text-[10px] font-bold text-amber-950/80">판정 번복</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
