import React from 'react';
import { ArrowRight, Check, ShieldAlert, Video } from 'lucide-react';
import {
  canCompanionChallenge,
  canCompanionDeclareIfl,
  CompanionState,
} from '../engine/companionEngine';

interface CompanionActionPanelProps {
  state: CompanionState;
  onConfirmPlay: () => void;
  onDeclareIfl: () => void;
  onOpenChallenge: () => void;
  onCounterChoice: (countered: boolean) => void;
  onNextHalfInning: () => void;
}

export const CompanionActionPanel: React.FC<CompanionActionPanelProps> = ({
  state,
  onConfirmPlay,
  onDeclareIfl,
  onOpenChallenge,
  onCounterChoice,
  onNextHalfInning,
}) => {
  // 1. Half-inning over banner
  if (state.step === 'HALF_INNING_OVER') {
    return (
      <div className="flex h-[15%] min-h-[82px] w-full flex-col justify-center gap-1.5 bg-white px-4 py-2 border-b border-slate-200/80 shrink-0">
        <p className="truncate text-center text-[11px] font-bold text-rose-600">
          3아웃 공수 교대! 남은 카드 전량 폐기 후 새 카드 4장을 받으세요.
        </p>
        <button
          type="button"
          onClick={onNextHalfInning}
          className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#0f2942] py-3 text-sm font-black text-white shadow-md active:scale-[0.98] transition"
        >
          <span>다음 이닝 시작</span>
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    );
  }

  // 2. Counter prompt (POE / CS / BD / E)
  if (state.step === 'COUNTER_PROMPT' && state.counterPrompt) {
    const cp = state.counterPrompt;
    return (
      <div className="flex h-[15%] min-h-[82px] w-full flex-col justify-center gap-1.5 bg-white px-4 py-2 border-b border-slate-200/80 shrink-0">
        <p className="truncate text-center text-[11px] font-extrabold text-rose-700">
          {cp.question}
        </p>
        <div className="flex w-full items-center gap-2">
          <button
            type="button"
            onClick={() => onCounterChoice(true)}
            className="flex flex-1 items-center justify-center rounded-2xl bg-rose-600 py-3 text-xs font-black text-white shadow-md active:scale-[0.98] transition"
          >
            {cp.counterLabel}
          </button>
          <button
            type="button"
            onClick={() => onCounterChoice(false)}
            className="flex flex-1 items-center justify-center rounded-2xl bg-[#0f2942] py-3 text-xs font-black text-white shadow-md active:scale-[0.98] transition"
          >
            {cp.passLabel}
          </button>
        </div>
      </div>
    );
  }

  // 3. Confirm play (after Bat / Hit / Counter / Exception Pitch)
  if (state.step === 'CONFIRM_PLAY' && state.pendingPlay) {
    const showIfl = canCompanionDeclareIfl(state);
    const showChallenge = canCompanionChallenge(state);
    const confirmLabel =
      state.pendingPlay.kind === 'PITCH' ? '확인 / 다음' : '확정 / 다음 타자';

    return (
      <div className="flex h-[15%] min-h-[82px] w-full flex-col justify-center gap-1.5 bg-white px-4 py-2 border-b border-slate-200/80 shrink-0">
        <p className="truncate text-center text-[11px] font-extrabold text-slate-700">
          {state.pendingPlay.summary}
        </p>
        <div className="flex w-full items-center gap-1.5">
          {showIfl && (
            <button
              type="button"
              onClick={onDeclareIfl}
              className="flex items-center justify-center gap-1 rounded-2xl bg-emerald-700 px-3 py-3 text-xs font-black text-white shadow-md active:scale-[0.98] transition shrink-0"
            >
              <ShieldAlert className="h-3.5 w-3.5" />
              <span>IFL 선언</span>
            </button>
          )}
          {showChallenge && (
            <button
              type="button"
              onClick={onOpenChallenge}
              className="flex items-center justify-center gap-1 rounded-2xl bg-amber-500 px-3 py-3 text-xs font-black text-slate-950 shadow-md active:scale-[0.98] transition shrink-0"
            >
              <Video className="h-3.5 w-3.5" />
              <span>챌린지</span>
            </button>
          )}
          <button
            type="button"
            onClick={onConfirmPlay}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-2xl bg-[#0f2942] py-3 text-sm font-black text-white shadow-md active:scale-[0.98] transition"
          >
            <Check className="h-4 w-4" />
            <span>{confirmLabel}</span>
          </button>
        </div>
      </div>
    );
  }

  // 4. Direct Input Steps (PITCH_INPUT / CONTACT_INPUT / HIT_INPUT)
  const guideText =
    state.step === 'PITCH_INPUT'
      ? '하단 패드에서 실물 투구 주사위 또는 전략카드를 탭하세요.'
      : state.step === 'CONTACT_INPUT'
      ? '하단 패드에서 노란색 타격 주사위 또는 번트를 입력하세요.'
      : '하단 패드에서 파란색 안타 주사위 결과를 입력하세요.';

  const badgeText =
    state.step === 'PITCH_INPUT'
      ? '1단계 · 투구 입력 대기'
      : state.step === 'CONTACT_INPUT'
      ? '2단계 · 타격 입력 대기'
      : '3단계 · 안타 입력 대기';

  const badgeColor =
    state.step === 'PITCH_INPUT'
      ? 'bg-slate-100 text-[#0f2942] border-slate-200'
      : state.step === 'CONTACT_INPUT'
      ? 'bg-amber-50 text-amber-900 border-amber-300'
      : 'bg-sky-50 text-sky-900 border-sky-300';

  return (
    <div className="flex h-[15%] min-h-[82px] w-full flex-col justify-center gap-1.5 bg-white px-4 py-2 border-b border-slate-200/80 shrink-0">
      <p className="truncate text-center text-[11px] font-bold text-slate-600">{guideText}</p>
      <div
        className={`flex w-full items-center justify-center rounded-2xl border py-2.5 text-xs font-black ${badgeColor}`}
      >
        {badgeText}
      </div>
    </div>
  );
};
