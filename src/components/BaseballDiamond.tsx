import React from 'react';
import { Undo2 } from 'lucide-react';
import { CompanionCenterBanner } from '../engine/companionEngine';
import { DiceKind, GameState } from '../engine/types';

interface BaseballDiamondProps {
  state: GameState;
  rollingDice: DiceKind | null;
  companionBanner?: CompanionCenterBanner | null;
  onUndo?: () => void;
  canUndo?: boolean;
}

function getDiceVisual(kind: DiceKind) {
  switch (kind) {
    case 'pitch':
      return {
        bg: 'bg-white text-slate-900 border-slate-300',
        ring: 'ring-slate-300/60',
        badge: '투구 (흰색)',
        badgeBg: 'bg-slate-100 text-slate-700',
      };
    case 'bat':
      return {
        bg: 'bg-amber-300 text-amber-950 border-amber-500',
        ring: 'ring-amber-400/60',
        badge: '타격 (노란색)',
        badgeBg: 'bg-amber-100 text-amber-900',
      };
    case 'hit':
      return {
        bg: 'bg-sky-500 text-white border-sky-700',
        ring: 'ring-sky-400/60',
        badge: '안타 (파란색)',
        badgeBg: 'bg-sky-100 text-sky-900',
      };
  }
}

export const BaseballDiamond: React.FC<BaseballDiamondProps> = ({
  state,
  rollingDice,
  companionBanner,
  onUndo,
  canUndo,
}) => {
  const { bases, lastDice, logMessage } = state;
  const halfLabel = state.half === 'top' ? '초' : '말';
  const offenseTeamName = state.half === 'top' ? state.awayTeamName : state.homeTeamName;
  const defenseTeamName = state.half === 'top' ? state.homeTeamName : state.awayTeamName;

  const activeDiceKind: DiceKind | null = rollingDice ?? lastDice?.kind ?? null;
  const diceStyle = activeDiceKind ? getDiceVisual(activeDiceKind) : null;

  return (
    <div className="relative flex h-[43%] w-full flex-col justify-between overflow-hidden bg-gradient-to-b from-emerald-50 via-white to-slate-50 px-3 pt-2 pb-1.5 border-b border-slate-200/80 shrink-0">
      {/* Top Overlay Row: Left = B/S/O Lamps (+ Inning), Right = Offense & Defense Teams */}
      <div className="pointer-events-none absolute top-2 left-3 right-3 flex items-start justify-between gap-2 z-10">
        {/* Top-Left: Inning + B/S/O Lamps (+20% scaled) */}
        <div className="flex flex-col gap-1.5 rounded-xl bg-[#0f2942]/92 px-3 py-2 text-white shadow-sm border border-slate-700/60">
          <div className="flex items-center justify-between gap-2 border-b border-white/15 pb-1">
            <span className="text-xs font-black text-amber-300 leading-none">
              {state.inning}회 {halfLabel}
            </span>
          </div>
          <div className="flex flex-col gap-1 text-[11px] font-extrabold tracking-wide leading-none">
            <div className="flex items-center gap-2">
              <span className="w-3 text-emerald-400">B</span>
              <div className="flex gap-1.5">
                {[0, 1, 2].map((i) => (
                  <span
                    key={i}
                    className={`h-2.5 w-2.5 rounded-full border border-emerald-400/50 transition ${
                      i < state.balls ? 'bg-emerald-400 shadow-[0_0_6px_#34d399]' : 'bg-slate-800'
                    }`}
                  />
                ))}
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-3 text-amber-400">S</span>
              <div className="flex gap-1.5">
                {[0, 1].map((i) => (
                  <span
                    key={i}
                    className={`h-2.5 w-2.5 rounded-full border border-amber-400/50 transition ${
                      i < state.strikes ? 'bg-amber-400 shadow-[0_0_6px_#fbbf24]' : 'bg-slate-800'
                    }`}
                  />
                ))}
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-3 text-rose-400">O</span>
              <div className="flex gap-1.5">
                {[0, 1].map((i) => (
                  <span
                    key={i}
                    className={`h-2.5 w-2.5 rounded-full border border-rose-400/50 transition ${
                      i < state.outs ? 'bg-rose-500 shadow-[0_0_6px_#f43f5e]' : 'bg-slate-800'
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Top-Right: Offense & Defense Team Badges (+20% scaled) */}
        <div className="flex flex-col items-end gap-1.5 text-xs font-bold">
          <div className="flex items-center gap-1.5 rounded-xl bg-white/95 px-2.5 py-1.5 border border-emerald-200 shadow-2xs">
            <span className="rounded-md bg-emerald-700 px-2 py-0.5 text-[11px] font-black text-white leading-tight">
              공격
            </span>
            <span className="max-w-[100px] truncate font-extrabold text-emerald-800">
              {offenseTeamName}
            </span>
          </div>
          <div className="flex items-center gap-1.5 rounded-xl bg-white/95 px-2.5 py-1.5 border border-slate-200 shadow-2xs">
            <span className="rounded-md bg-[#0f2942] px-2 py-0.5 text-[11px] font-black text-white leading-tight">
              수비
            </span>
            <span className="max-w-[100px] truncate font-extrabold text-[#0f2942]">
              {defenseTeamName}
            </span>
          </div>
        </div>
      </div>

      {/* Baseball Field SVG + Center Dice */}
      <div className="relative flex flex-1 items-center justify-center min-h-0 pt-3 pb-1">
        <svg
          viewBox="10 2 240 206"
          className="h-full max-h-[252px] w-auto drop-shadow-xs"
          aria-label="야구 다이아몬드"
        >
          {/* Outfield Grass Arc */}
          <path
            d="M 130 198 L 16 95 A 146 146 0 0 1 244 95 Z"
            fill="#15803d"
            opacity="0.16"
          />
          <path
            d="M 130 198 L 28 104 A 132 132 0 0 1 232 104 Z"
            fill="#15803d"
            opacity="0.12"
          />

          {/* Infield Dirt Diamond */}
          <polygon
            points="130,34 212,116 130,198 48,116"
            fill="#fef3c7"
            stroke="#d97706"
            strokeOpacity="0.35"
            strokeWidth="2"
          />
          {/* Inner Grass Diamond */}
          <polygon
            points="130,52 194,116 130,180 66,116"
            fill="#16a34a"
            fillOpacity="0.22"
          />

          {/* Basepaths */}
          <line x1="130" y1="194" x2="206" y2="116" stroke="#ffffff" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="206" y1="116" x2="130" y2="38" stroke="#ffffff" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="130" y1="38" x2="54" y2="116" stroke="#ffffff" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="54" y1="116" x2="130" y2="194" stroke="#ffffff" strokeWidth="2.5" strokeLinecap="round" />

          {/* Pitcher's Mound */}
          <circle cx="130" cy="116" r="10" fill="#fde68a" stroke="#d97706" strokeOpacity="0.4" strokeWidth="1.5" />

          {/* Home Plate */}
          <polygon
            points="130,201 137,194 137,188 123,188 123,194"
            fill="#ffffff"
            stroke="#0f2942"
            strokeWidth="1.5"
          />

          {/* 1st Base */}
          <g transform="translate(206, 116)">
            <rect
              x="-11"
              y="-11"
              width="22"
              height="22"
              rx="3"
              transform="rotate(45)"
              fill={bases.first ? '#f59e0b' : '#ffffff'}
              stroke={bases.first ? '#b45309' : '#64748b'}
              strokeWidth={bases.first ? '2.5' : '1.5'}
            />
            {bases.first && (
              <circle
                cx="0"
                cy="0"
                r="6"
                fill="#ffffff"
                className="animate-runner-pulse"
                style={{ transformOrigin: '0px 0px' }}
              />
            )}
            <text
              x="22"
              y="4"
              textAnchor="start"
              className="fill-slate-500 text-[10px] font-bold"
            >
              1B
            </text>
          </g>

          {/* 2nd Base */}
          <g transform="translate(130, 38)">
            <rect
              x="-11"
              y="-11"
              width="22"
              height="22"
              rx="3"
              transform="rotate(45)"
              fill={bases.second ? '#f59e0b' : '#ffffff'}
              stroke={bases.second ? '#b45309' : '#64748b'}
              strokeWidth={bases.second ? '2.5' : '1.5'}
            />
            {bases.second && (
              <circle
                cx="0"
                cy="0"
                r="6"
                fill="#ffffff"
                className="animate-runner-pulse"
                style={{ transformOrigin: '0px 0px' }}
              />
            )}
            <text
              x="0"
              y="-19"
              textAnchor="middle"
              className="fill-slate-500 text-[10px] font-bold"
            >
              2B
            </text>
          </g>

          {/* 3rd Base */}
          <g transform="translate(54, 116)">
            <rect
              x="-11"
              y="-11"
              width="22"
              height="22"
              rx="3"
              transform="rotate(45)"
              fill={bases.third ? '#f59e0b' : '#ffffff'}
              stroke={bases.third ? '#b45309' : '#64748b'}
              strokeWidth={bases.third ? '2.5' : '1.5'}
            />
            {bases.third && (
              <circle
                cx="0"
                cy="0"
                r="6"
                fill="#ffffff"
                className="animate-runner-pulse"
                style={{ transformOrigin: '0px 0px' }}
              />
            )}
            <text
              x="-22"
              y="4"
              textAnchor="end"
              className="fill-slate-500 text-[10px] font-bold"
            >
              3B
            </text>
          </g>
        </svg>

        {/* Center Dice Display Overlay (1P vs AI) OR Jumbotron Banner (2P Companion) */}
        {companionBanner ? (
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center pt-3">
            <div
              className={`animate-pop-in flex min-w-[96px] flex-col items-center justify-center rounded-2xl border-2 px-3.5 py-2 shadow-lg ring-4 ${
                companionBanner.color === 'white'
                  ? 'bg-white text-slate-900 border-slate-300 ring-slate-300/60'
                  : companionBanner.color === 'yellow'
                  ? 'bg-amber-300 text-amber-950 border-amber-500 ring-amber-400/60'
                  : companionBanner.color === 'blue'
                  ? 'bg-sky-500 text-white border-sky-700 ring-sky-400/60'
                  : companionBanner.color === 'offense'
                  ? 'bg-emerald-700 text-white border-emerald-900 ring-emerald-400/50'
                  : companionBanner.color === 'amber'
                  ? 'bg-amber-500 text-slate-950 border-amber-700 ring-amber-400/60'
                  : 'bg-[#0f2942] text-white border-slate-900 ring-sky-400/40'
              }`}
            >
              <span className="text-2xl font-black tracking-tight leading-none">
                {companionBanner.code}
              </span>
              <span className="mt-1 text-[10px] font-extrabold opacity-90 leading-none">
                {companionBanner.label}
              </span>
            </div>
          </div>
        ) : (
          activeDiceKind &&
          diceStyle && (
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center pt-3">
              <div
                className={`flex h-16 w-16 flex-col items-center justify-center rounded-2xl border-2 shadow-lg ring-4 transition ${
                  diceStyle.bg
                } ${diceStyle.ring} ${rollingDice ? 'animate-dice-roll' : 'animate-pop-in'}`}
              >
                <span className="text-xl font-black tracking-tight leading-none">
                  {rollingDice ? '?' : lastDice?.face}
                </span>
                {!rollingDice && lastDice && (
                  <span className="mt-0.5 text-[9px] font-bold opacity-85 leading-none max-w-[56px] truncate">
                    {lastDice.label}
                  </span>
                )}
              </div>
              <span
                className={`mt-1.5 rounded-full px-2 py-0.5 text-[10px] font-extrabold shadow-xs ${diceStyle.badgeBg}`}
              >
                {rollingDice ? `${diceStyle.badge} 굴리는 중...` : diceStyle.badge}
              </span>
            </div>
          )
        )}
        {/* Bottom-Right Red Undo Button (2P Companion mode only) */}
        {onUndo && (
          <button
            type="button"
            disabled={!canUndo}
            onClick={onUndo}
            className="absolute right-0 bottom-1.5 z-20 inline-flex items-center gap-1 rounded-xl bg-rose-600 px-3 py-1.5 text-xs font-black text-white shadow-md shadow-rose-900/25 hover:bg-rose-700 active:scale-95 transition disabled:opacity-35 disabled:cursor-not-allowed"
            aria-label="되돌리기"
          >
            <Undo2 className="h-3.5 w-3.5" />
            <span>되돌리기</span>
          </button>
        )}
      </div>

      {/* Bottom 2-Line Play-by-Play Log */}
      <div className="flex min-h-[46px] items-center justify-center rounded-xl bg-[#0f2942]/95 px-3.5 py-2 text-center shadow-xs z-10">
        <p className="line-clamp-2 text-sm font-bold leading-snug text-white break-keep">
          {logMessage}
        </p>
      </div>
    </div>
  );
};
