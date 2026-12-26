import React, { useState } from 'react';
import { BookOpen, Dices, Layers, X } from 'lucide-react';
import {
  BAT_DICE_FACES,
  DEFENSE_CARD_LIST,
  HIT_DICE_FACES,
  OFFENSE_CARD_LIST,
  PITCH_DICE_FACES,
} from '../engine/gameData';

interface RulebookModalProps {
  open: boolean;
  onClose: () => void;
}

type TabKey = 'basics' | 'dice' | 'cards';

export const RulebookModal: React.FC<RulebookModalProps> = ({ open, onClose }) => {
  const [tab, setTab] = useState<TabKey>('basics');

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-3 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="animate-pop-in flex max-h-[85dvh] w-full max-w-[390px] flex-col overflow-hidden rounded-2xl bg-white shadow-2xl border border-slate-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between bg-[#0f2942] px-4 py-3 text-white shrink-0">
          <div className="flex items-center gap-2">
            <BookOpen className="h-4 w-4 text-emerald-400" />
            <h2 className="text-sm font-extrabold tracking-tight">Base on Board 룰북 (초급 Lite)</h2>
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

        {/* Tabs */}
        <div className="grid grid-cols-3 border-b border-slate-200 bg-slate-50 text-xs font-bold shrink-0">
          <button
            type="button"
            onClick={() => setTab('basics')}
            className={`flex items-center justify-center gap-1 py-2.5 border-b-2 transition ${
              tab === 'basics'
                ? 'border-emerald-700 text-emerald-800 bg-white'
                : 'border-transparent text-slate-500'
            }`}
          >
            <BookOpen className="h-3.5 w-3.5" />
            기본 규칙
          </button>
          <button
            type="button"
            onClick={() => setTab('dice')}
            className={`flex items-center justify-center gap-1 py-2.5 border-b-2 transition ${
              tab === 'dice'
                ? 'border-emerald-700 text-emerald-800 bg-white'
                : 'border-transparent text-slate-500'
            }`}
          >
            <Dices className="h-3.5 w-3.5" />
            3단계 주사위
          </button>
          <button
            type="button"
            onClick={() => setTab('cards')}
            className={`flex items-center justify-center gap-1 py-2.5 border-b-2 transition ${
              tab === 'cards'
                ? 'border-emerald-700 text-emerald-800 bg-white'
                : 'border-transparent text-slate-500'
            }`}
          >
            <Layers className="h-3.5 w-3.5" />
            카드 (34장)
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-4 text-xs leading-relaxed text-slate-700 space-y-3">
          {tab === 'basics' && (
            <>
              <section className="rounded-xl bg-slate-50 p-3 border border-slate-100 space-y-1.5">
                <h3 className="font-extrabold text-[#0f2942] text-xs">1. 게임 진행 흐름</h3>
                <p>• 3단계 주사위(투구 11면 → 타격 12면 → 안타 12면)와 공수 카드로 승부하는 야구 보드게임입니다.</p>
                <p>• 투구 전 공격/수비 카드를 사용할 수 있으며, 현재 타이밍에 낼 수 있는 카드만 컬러로 활성화됩니다.</p>
                <p>• 낼 수 있는 카드가 없으면 기다림 없이 자동으로 다음 단계로 넘어갑니다.</p>
              </section>

              <section className="rounded-xl bg-slate-50 p-3 border border-slate-100 space-y-1.5">
                <h3 className="font-extrabold text-[#0f2942] text-xs">2. 카드 운영 규칙</h3>
                <p>• 매 반이닝 시작 시 공격팀은 공격 덱에서 4장, 수비팀은 수비 덱에서 4장을 뽑습니다.</p>
                <p>• 카드를 사용하면 즉시 1장을 보충해 항상 4장을 유지합니다.</p>
                <p>• 3아웃 공수 교대 시 남은 손패는 모두 버려지며, 덱이 소진되면 버린 더미를 자동 셔플합니다.</p>
              </section>

              <section className="rounded-xl bg-slate-50 p-3 border border-slate-100 space-y-1.5">
                <h3 className="font-extrabold text-[#0f2942] text-xs">3. 조작 방법</h3>
                <p>• <span className="font-bold text-emerald-700">짧게 탭</span>: 활성화된 카드 즉시 사용</p>
                <p>• <span className="font-bold text-slate-900">길게 누르기 / ⓘ 아이콘</span>: 카드 상세 설명 보기</p>
              </section>
            </>
          )}

          {tab === 'dice' && (
            <div className="space-y-4">
              <div>
                <h3 className="mb-1.5 flex items-center gap-1.5 font-extrabold text-slate-900">
                  <span className="inline-block h-3 w-3 rounded border border-slate-400 bg-white" />
                  1단계: 투구 주사위 (흰색 · 11면)
                </h3>
                <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
                  {PITCH_DICE_FACES.map((f) => (
                    <div key={f.code} className="flex items-center justify-between px-3 py-1.5">
                      <div>
                        <span className="font-extrabold text-[#0f2942] mr-1.5">{f.code}</span>
                        <span className="font-semibold text-slate-700">{f.label}</span>
                        <span className="ml-1.5 text-[11px] text-slate-500">({f.shortDesc})</span>
                      </div>
                      <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-slate-600 shrink-0">
                        {f.count}/11
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="mb-1.5 flex items-center gap-1.5 font-extrabold text-slate-900">
                  <span className="inline-block h-3 w-3 rounded border border-amber-500 bg-amber-300" />
                  2단계: 타격 주사위 (노란색 · C일 때)
                </h3>
                <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
                  {BAT_DICE_FACES.map((f) => (
                    <div key={f.code} className="flex items-center justify-between px-3 py-1.5 gap-2">
                      <div>
                        <span className="font-extrabold text-amber-700 mr-1.5">{f.code}</span>
                        <span className="font-semibold text-slate-800">{f.shortDesc}</span>
                      </div>
                      <span className="rounded bg-amber-50 px-1.5 py-0.5 text-[10px] font-bold text-amber-800 shrink-0">
                        {f.count}/12
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="mb-1.5 flex items-center gap-1.5 font-extrabold text-slate-900">
                  <span className="inline-block h-3 w-3 rounded border border-sky-600 bg-sky-500" />
                  3단계: 안타 주사위 (파란색 · HT일 때)
                </h3>
                <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
                  {HIT_DICE_FACES.map((f) => (
                    <div key={f.code} className="flex items-center justify-between px-3 py-1.5 gap-2">
                      <div>
                        <span className="font-extrabold text-sky-700 mr-1.5">{f.code}</span>
                        <span className="font-semibold text-slate-800">{f.shortDesc}</span>
                      </div>
                      <span className="rounded bg-sky-50 px-1.5 py-0.5 text-[10px] font-bold text-sky-800 shrink-0">
                        {f.count}/12
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {tab === 'cards' && (
            <div className="space-y-4">
              <div>
                <h3 className="mb-1.5 font-extrabold text-emerald-800">공격 카드 (19장)</h3>
                <div className="divide-y divide-slate-100 rounded-xl border border-emerald-200 bg-white">
                  {OFFENSE_CARD_LIST.map((c) => (
                    <div key={c.code} className="px-3 py-2">
                      <div className="flex items-center justify-between">
                        <span className="font-extrabold text-emerald-800">
                          {c.code} · {c.name}
                        </span>
                        <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700">
                          {c.count}장 · {c.timingLabel}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[11px] text-slate-600">{c.summary}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="mb-1.5 font-extrabold text-[#0f2942]">수비 카드 (15장)</h3>
                <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
                  {DEFENSE_CARD_LIST.map((c) => (
                    <div key={c.code} className="px-3 py-2">
                      <div className="flex items-center justify-between">
                        <span className="font-extrabold text-[#0f2942]">
                          {c.code} · {c.name}
                        </span>
                        <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-slate-600">
                          {c.count}장 · {c.timingLabel}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[11px] text-slate-600">{c.summary}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
