import React from 'react';
import { RotateCcw, Settings, Trophy } from 'lucide-react';
import { getHumanTeam } from '../engine/baseballEngine';
import { GameState } from '../engine/types';

interface GameOverScreenProps {
  state: GameState;
  onReplay: () => void;
  onReturnToSetup: () => void;
}

export const GameOverScreen: React.FC<GameOverScreenProps> = ({
  state,
  onReplay,
  onReturnToSetup,
}) => {
  const is2P = state.config.mode === 'local_2p';
  const humanTeam = getHumanTeam(state);
  const humanWon = state.winner === humanTeam;
  const isDraw = state.winner === 'draw';
  const winnerName =
    state.winner === 'away' ? state.awayTeamName : state.homeTeamName;

  const resultTitle = isDraw
    ? '무승부!'
    : is2P
    ? state.walkOff
      ? `${winnerName} 끝내기 승리!`
      : `${winnerName} 승리!`
    : humanWon
    ? state.walkOff
      ? '짜릿한 끝내기 승리!'
      : '승리했습니다!'
    : state.walkOff
    ? '아쉬운 끝내기 패배'
    : '패배했습니다';

  const totalCols = Math.max(state.config.innings, state.inningScores.away.length);

  return (
    <div className="flex h-full flex-col justify-between bg-slate-50 overflow-y-auto">
      {/* Top Result Banner */}
      <div
        className={`px-6 pt-10 pb-8 text-center text-white ${
          isDraw
            ? 'bg-slate-700'
            : humanWon
            ? 'bg-gradient-to-b from-emerald-700 to-emerald-800'
            : 'bg-gradient-to-b from-[#0f2942] to-slate-900'
        }`}
      >
        <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-white/15 backdrop-blur-xs">
          <Trophy className={`h-7 w-7 ${humanWon ? 'text-amber-300' : 'text-slate-200'}`} />
        </div>
        <span className="text-[11px] font-bold tracking-widest uppercase opacity-80">
          GAME OVER
        </span>
        <h1 className="mt-1 text-2xl font-black tracking-tight">{resultTitle}</h1>
        <p className="mt-1.5 text-xs opacity-90">{state.logMessage}</p>
      </div>

      {/* Center: Final Score & Boxscore */}
      <div className="flex-1 px-4 py-5 space-y-4">
        {/* Big Score Card */}
        <div className="rounded-2xl bg-white p-5 shadow-sm border border-slate-200/80">
          <div className="grid grid-cols-3 items-center text-center">
            <div>
              <div className="text-[10px] font-bold text-slate-400">
                AWAY {!is2P && (state.awayControl === 'human' ? '(나)' : '(AI)')}
              </div>
              <div className="mt-0.5 truncate text-sm font-black text-slate-900">
                {state.awayTeamName}
              </div>
              <div className="mt-2 text-4xl font-black text-[#0f2942] tabular-nums">
                {state.awayScore}
              </div>
            </div>

            <div className="text-lg font-black text-slate-300">VS</div>

            <div>
              <div className="text-[10px] font-bold text-slate-400">
                HOME {!is2P && (state.homeControl === 'human' ? '(나)' : '(AI)')}
              </div>
              <div className="mt-0.5 truncate text-sm font-black text-slate-900">
                {state.homeTeamName}
              </div>
              <div className="mt-2 text-4xl font-black text-emerald-700 tabular-nums">
                {state.homeScore}
              </div>
            </div>
          </div>
        </div>

        {/* Inning-by-Inning Boxscore */}
        <div className="rounded-2xl bg-white p-4 shadow-sm border border-slate-200/80">
          <h2 className="mb-2.5 text-xs font-extrabold text-slate-700">이닝별 박스스코어</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-center border-collapse tabular-nums text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-[10px] text-slate-400">
                  <th className="py-1.5 pr-2 text-left font-bold">TEAM</th>
                  {Array.from({ length: totalCols }, (_, i) => (
                    <th key={i} className="px-1.5 py-1.5 font-bold">
                      {i + 1}
                    </th>
                  ))}
                  <th className="pl-2 py-1.5 font-black text-emerald-700">R</th>
                </tr>
              </thead>
              <tbody>
                <tr className="border-b border-slate-100">
                  <td className="py-2 pr-2 text-left font-bold text-slate-800 truncate max-w-[82px]">
                    {state.awayTeamName}
                  </td>
                  {Array.from({ length: totalCols }, (_, i) => (
                    <td key={i} className="px-1.5 py-2 text-slate-600">
                      {state.inningScores.away[i] ?? '-'}
                    </td>
                  ))}
                  <td className="pl-2 py-2 font-black text-slate-900">{state.awayScore}</td>
                </tr>
                <tr>
                  <td className="py-2 pr-2 text-left font-bold text-slate-800 truncate max-w-[82px]">
                    {state.homeTeamName}
                  </td>
                  {Array.from({ length: totalCols }, (_, i) => (
                    <td key={i} className="px-1.5 py-2 text-slate-600">
                      {state.inningScores.home[i] ?? '-'}
                    </td>
                  ))}
                  <td className="pl-2 py-2 font-black text-slate-900">{state.homeScore}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Bottom Action Buttons */}
      <div className="grid grid-cols-2 gap-2.5 px-4 pb-5 pt-2 shrink-0">
        <button
          type="button"
          onClick={onReturnToSetup}
          className="flex items-center justify-center gap-1.5 rounded-2xl border border-slate-300 bg-white py-3.5 text-xs font-extrabold text-slate-700 hover:bg-slate-100 active:scale-[0.98] transition"
        >
          <Settings className="h-4 w-4" />
          설정으로 이동
        </button>
        <button
          type="button"
          onClick={onReplay}
          className="flex items-center justify-center gap-1.5 rounded-2xl bg-emerald-700 py-3.5 text-xs font-black text-white shadow-md shadow-emerald-900/20 hover:bg-emerald-800 active:scale-[0.98] transition"
        >
          <RotateCcw className="h-4 w-4" />
          다시하기
        </button>
      </div>
    </div>
  );
};
