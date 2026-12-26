import React from 'react';
import { Shield, Sword, Video } from 'lucide-react';
import {
  canCompanionChallenge,
  CompanionState,
  getCompanionConfirmCards,
  getCompanionPitchCards,
  isCardAllowed,
} from '../engine/companionEngine';
import { hasAnyRunner } from '../engine/baseballEngine';
import { CARD_DEFINITIONS } from '../engine/gameData';
import { BatFace, CardCode, HitFace, PitchFace } from '../engine/types';

interface CompanionInputPanelProps {
  state: CompanionState;
  onPitchInput: (face: PitchFace) => void;
  onBatInput: (face: BatFace) => void;
  onHitInput: (face: HitFace) => void;
  onCardInput: (code: CardCode) => void;
  onOpenChallenge: () => void;
}

const PITCH_BUTTONS: { code: PitchFace; sub: string }[] = [
  { code: 'S', sub: '스트' },
  { code: 'SM', sub: '헛스윙' },
  { code: 'F', sub: '파울' },
  { code: 'B', sub: '볼' },
  { code: 'C', sub: '컨택트' },
];

const GROUND_BUTTONS: BatFace[] = ['GF', 'G3', 'GA'];
const FLY_BUTTONS: BatFace[] = ['PO', 'FO', 'F2', 'F3', 'FA'];
const HIT_BAT_BUTTONS: BatFace[] = ['HT', 'HR'];
const HIT_DIE_BUTTONS: HitFace[] = [
  'iH',
  'L1',
  'L2',
  'C1',
  'C2',
  'R1',
  'R2',
  'D2',
  'D3',
  'T3',
];

export const CompanionInputPanel: React.FC<CompanionInputPanelProps> = ({
  state,
  onPitchInput,
  onBatInput,
  onHitInput,
  onCardInput,
  onOpenChallenge,
}) => {
  const g = state.game;
  const diff = g.config.difficulty;

  const renderCardPill = (code: CardCode) => {
    const def = CARD_DEFINITIONS[code];
    const isOff = def.side === 'offense';
    return (
      <button
        key={code}
        type="button"
        onClick={() => onCardInput(code)}
        className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-[11px] font-extrabold shadow-2xs active:scale-95 transition ${
          isOff
            ? 'border-emerald-300 bg-emerald-50 text-emerald-900 hover:bg-emerald-100'
            : 'border-slate-300 bg-white text-[#0f2942] hover:bg-slate-50'
        }`}
      >
        {isOff ? (
          <Sword className="h-3 w-3 text-emerald-700 shrink-0" />
        ) : (
          <Shield className="h-3 w-3 text-[#0f2942] shrink-0" />
        )}
        <span>{code}</span>
        <span className="text-[10px] font-bold opacity-80">{def.shortLabel}</span>
      </button>
    );
  };

  // ① PITCH_INPUT
  if (state.step === 'PITCH_INPUT') {
    const pitchCards = getCompanionPitchCards(state);
    return (
      <div className="flex h-[30%] w-full flex-col justify-between bg-slate-100 px-3 pt-2 pb-2.5 shrink-0 overflow-hidden">
        <div className="flex items-center justify-between text-[10px] font-extrabold text-slate-500">
          <span>① 흰색 투구 주사위 입력</span>
          {state.activeRunPlay === 'RNH' && (
            <span className="rounded-full bg-emerald-700 px-2 py-0.5 text-white">
              RNH 작전 중
            </span>
          )}
        </div>

        {/* Top Row: White Pitch Die 5 buttons */}
        <div className="grid grid-cols-5 gap-1.5 my-1">
          {PITCH_BUTTONS.map((btn) => (
            <button
              key={btn.code}
              type="button"
              onClick={() => onPitchInput(btn.code)}
              className={`flex flex-col items-center justify-center rounded-xl border-2 py-2 shadow-xs active:scale-95 transition ${
                btn.code === 'C'
                  ? 'border-amber-400 bg-amber-50 text-amber-950'
                  : 'border-slate-300 bg-white text-slate-900 hover:bg-slate-50'
              }`}
            >
              <span className="text-base font-black leading-none">{btn.code}</span>
              <span className="mt-0.5 text-[9px] font-bold text-slate-500">{btn.sub}</span>
            </button>
          ))}
        </div>

        {/* Bottom Row: Eligible Pre-pitch & Retroactive Cards */}
        <div className="flex-1 overflow-y-auto pt-1">
          {pitchCards.length === 0 ? (
            <div className="flex h-full items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white/60 text-[11px] font-bold text-slate-400">
              현재 발동 가능한 전략카드가 없습니다
            </div>
          ) : (
            <div className="flex flex-wrap gap-1.5 content-start">
              {pitchCards.map(renderCardPill)}
            </div>
          )}
        </div>
      </div>
    );
  }

  // ② CONTACT_INPUT
  if (state.step === 'CONTACT_INPUT') {
    const buntCards: CardCode[] = [];
    if (g.outs <= 1 && state.activeRunPlay !== 'HNR') {
      if ((g.bases.first || g.bases.second) && !g.bases.third && isCardAllowed('SB', diff)) {
        buntCards.push('SB');
      }
      if (g.bases.third && isCardAllowed('SQ1', diff)) buntCards.push('SQ1');
      if (g.bases.third && isCardAllowed('SQ2', diff)) buntCards.push('SQ2');
    }

    return (
      <div className="flex h-[30%] w-full flex-col justify-between bg-slate-100 px-3 pt-1.5 pb-2 shrink-0 overflow-y-auto gap-1.5">
        <div className="flex items-center justify-between text-[10px] font-extrabold text-amber-800">
          <span>② 노란색 타격 주사위 입력</span>
          {state.activeRunPlay === 'HNR' && (
            <span className="rounded-full bg-emerald-700 px-2 py-0.5 text-white">
              HNR 규칙 적용 중
            </span>
          )}
        </div>

        {/* Ground + Hit/HR Row */}
        <div className="grid grid-cols-5 gap-1.5">
          {GROUND_BUTTONS.map((code) => (
            <button
              key={code}
              type="button"
              onClick={() => onBatInput(code)}
              className="rounded-xl border-2 border-amber-400/80 bg-amber-100/90 py-1.5 text-xs font-black text-amber-950 shadow-2xs active:scale-95 transition"
            >
              {code}
            </button>
          ))}
          {HIT_BAT_BUTTONS.map((code) => (
            <button
              key={code}
              type="button"
              onClick={() => onBatInput(code)}
              className={`rounded-xl border-2 py-1.5 text-xs font-black shadow-2xs active:scale-95 transition ${
                code === 'HR'
                  ? 'border-rose-500 bg-rose-600 text-white'
                  : 'border-sky-600 bg-sky-500 text-white'
              }`}
            >
              {code}
            </button>
          ))}
        </div>

        {/* Flyout Row */}
        <div className="grid grid-cols-5 gap-1.5">
          {FLY_BUTTONS.map((code) => (
            <button
              key={code}
              type="button"
              onClick={() => onBatInput(code)}
              className="rounded-xl border-2 border-amber-300 bg-amber-50 py-1.5 text-xs font-black text-amber-950 shadow-2xs active:scale-95 transition"
            >
              {code}
            </button>
          ))}
        </div>

        {/* Bunt Cards Row (if eligible) */}
        {buntCards.length > 0 && (
          <div className="flex flex-wrap gap-1.5 pt-0.5">{buntCards.map(renderCardPill)}</div>
        )}
      </div>
    );
  }

  // ③ HIT_INPUT
  if (state.step === 'HIT_INPUT') {
    const canLdp =
      g.outs <= 1 && hasAnyRunner(g.bases) && isCardAllowed('LDP', diff);
    return (
      <div className="flex h-[30%] w-full flex-col justify-between bg-slate-100 px-3 pt-1.5 pb-2 shrink-0 overflow-y-auto gap-1.5">
        <div className="flex items-center justify-between text-[10px] font-extrabold text-sky-800">
          <span>③ 파란색 안타 주사위 입력</span>
          {state.activeRunPlay === 'HNR' && (
            <span className="rounded-full bg-emerald-700 px-2 py-0.5 text-white">
              기존 주자 +1루 추가
            </span>
          )}
        </div>

        <div className="grid grid-cols-5 gap-1.5">
          {HIT_DIE_BUTTONS.map((code) => (
            <button
              key={code}
              type="button"
              onClick={() => onHitInput(code)}
              className={`rounded-xl border-2 py-2 text-xs font-black shadow-2xs active:scale-95 transition ${
                code === 'D2' || code === 'D3' || code === 'T3'
                  ? 'border-sky-700 bg-sky-600 text-white'
                  : 'border-sky-400 bg-sky-100 text-sky-950'
              }`}
            >
              {code}
            </button>
          ))}
        </div>

        {canLdp && (
          <div className="flex flex-wrap gap-1.5 pt-0.5">{renderCardPill('LDP')}</div>
        )}
      </div>
    );
  }

  // ④ CONFIRM_PLAY (Reaction Cards + Challenge Button)
  if (state.step === 'CONFIRM_PLAY') {
    const confirmCards = getCompanionConfirmCards(state);
    const showChallenge = canCompanionChallenge(state);

    return (
      <div className="flex h-[30%] w-full flex-col bg-slate-100 px-3 pt-2 pb-2.5 shrink-0 overflow-hidden">
        <div className="mb-1.5 flex items-center justify-between text-[10px] font-extrabold text-slate-500">
          <span>발동 가능한 대응 카드 / 챌린지</span>
          <span className="text-slate-400">없으면 상단 [확정] 버튼</span>
        </div>

        <div className="flex-1 overflow-y-auto">
          {confirmCards.length === 0 && !showChallenge ? (
            <div className="flex h-full items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white/60 text-xs font-bold text-slate-400">
              발동할 카드가 없으면 상단 [확정 / 다음 타자]를 눌러주세요.
            </div>
          ) : (
            <div className="flex flex-wrap gap-1.5 content-start">
              {confirmCards.map(renderCardPill)}
              {showChallenge && (
                <button
                  type="button"
                  onClick={onOpenChallenge}
                  className="inline-flex items-center gap-1 rounded-xl border-2 border-amber-500 bg-amber-100 px-2.5 py-1.5 text-[11px] font-black text-amber-950 shadow-2xs active:scale-95 transition"
                >
                  <Video className="h-3.5 w-3.5 text-amber-700" />
                  <span>챌린지 요청</span>
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    );
  }

  // ⑤ COUNTER_PROMPT / HALF_INNING_OVER
  return (
    <div className="flex h-[30%] w-full flex-col items-center justify-center bg-slate-100 px-4 text-center shrink-0">
      <div className="rounded-2xl border border-slate-200 bg-white px-4 py-4 shadow-2xs">
        <p className="text-xs font-extrabold text-slate-700 break-keep">
          {state.step === 'HALF_INNING_OVER'
            ? '3아웃 공수 교대! 손에 남은 카드를 모두 버리고 새 카드 4장을 받으세요.'
            : state.counterPrompt?.question ?? '상단 액션 바에서 진행을 선택하세요.'}
        </p>
      </div>
    </div>
  );
};
