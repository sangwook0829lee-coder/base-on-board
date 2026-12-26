import React, { useEffect, useState } from 'react';
import { HelpCircle, Home, Volume2, VolumeX } from 'lucide-react';
import { getKboTeamInfo } from '../engine/kboTeams';
import { GameState } from '../engine/types';
import {
  getSoundSettings,
  playSfx,
  subscribeSoundSettings,
  updateSoundSettings,
} from '../utils/soundManager';

interface ScoreboardProps {
  state: GameState;
  onOpenRulebook: () => void;
  onReturnToLobby?: () => void;
}

export const Scoreboard: React.FC<ScoreboardProps> = ({
  state,
  onOpenRulebook,
  onReturnToLobby,
}) => {
  const [sfxEnabled, setSfxEnabled] = useState(() => getSoundSettings().sfxEnabled);

  useEffect(() => {
    return subscribeSoundSettings((s) => setSfxEnabled(s.sfxEnabled));
  }, []);

  const handleToggleMute = () => {
    const next = updateSoundSettings({ sfxEnabled: !sfxEnabled });
    if (next.sfxEnabled) playSfx('click');
  };
  const awayBatting = state.half === 'top';
  const totalCols = Math.max(state.config.innings, state.inningScores.away.length);
  const awayColor = getKboTeamInfo(state.awayTeamName).primaryColor;
  const homeColor = getKboTeamInfo(state.homeTeamName).primaryColor;

  return (
    <div className="relative flex h-[12%] min-h-[76px] w-full items-center gap-1.5 bg-[#0f2942] px-2.5 py-1.5 text-white shadow-md z-30 shrink-0">
      {/* Inning-by-Inning Scoreboard Table */}
      <div className="flex-1 overflow-x-auto">
        <table className="w-full border-collapse text-center tabular-nums leading-none">
          <thead>
            <tr className="border-b border-white/15 text-[11px] text-slate-400">
              <th className="py-1 pr-1.5 text-left font-bold min-w-[92px]">TEAM</th>
              {Array.from({ length: totalCols }, (_, i) => {
                const isCurrent = i + 1 === state.inning;
                return (
                  <th
                    key={i}
                    className={`px-1 py-1 font-extrabold ${
                      isCurrent ? 'text-amber-300' : 'text-slate-400'
                    }`}
                  >
                    {i + 1}
                  </th>
                );
              })}
              <th className="pl-1.5 py-1 font-black text-emerald-400">R</th>
              <th className="pl-1.5 py-1 font-bold text-amber-300 text-[10px]">챌</th>
            </tr>
          </thead>
          <tbody className="text-xs">
            {/* Away Team Row */}
            <tr className="border-b border-white/10">
              <td className="py-1.5 pr-1.5 text-left">
                <span
                  className={`flex items-center gap-1 truncate max-w-[96px] font-bold ${
                    awayBatting ? 'text-amber-300' : 'text-slate-200'
                  }`}
                >
                  <span
                    className="inline-block h-2 w-2 rounded-full shrink-0"
                    style={{ backgroundColor: awayColor }}
                  />
                  <span className="truncate">
                    {awayBatting ? '▸' : ''}
                    {state.awayTeamName}
                  </span>
                </span>
              </td>
              {Array.from({ length: totalCols }, (_, i) => {
                const isCurrentCell = i + 1 === state.inning && awayBatting;
                return (
                  <td
                    key={i}
                    className={`px-1 py-1.5 font-semibold ${
                      isCurrentCell
                        ? 'rounded bg-amber-400/20 text-amber-200 font-black'
                        : 'text-slate-300'
                    }`}
                  >
                    {state.inningScores.away[i] ?? '-'}
                  </td>
                );
              })}
              <td className="pl-1.5 py-1.5 text-sm font-black text-white">
                {state.awayScore}
              </td>
              <td className="pl-1.5 py-1.5 text-[11px] font-extrabold text-amber-300">
                {state.challengesRemaining.away}
              </td>
            </tr>

            {/* Home Team Row */}
            <tr>
              <td className="py-1.5 pr-1.5 text-left">
                <span
                  className={`flex items-center gap-1 truncate max-w-[96px] font-bold ${
                    !awayBatting ? 'text-amber-300' : 'text-slate-200'
                  }`}
                >
                  <span
                    className="inline-block h-2 w-2 rounded-full shrink-0"
                    style={{ backgroundColor: homeColor }}
                  />
                  <span className="truncate">
                    {!awayBatting ? '▸' : ''}
                    {state.homeTeamName}
                  </span>
                </span>
              </td>
              {Array.from({ length: totalCols }, (_, i) => {
                const isCurrentCell = i + 1 === state.inning && !awayBatting;
                return (
                  <td
                    key={i}
                    className={`px-1 py-1.5 font-semibold ${
                      isCurrentCell
                        ? 'rounded bg-amber-400/20 text-amber-200 font-black'
                        : 'text-slate-300'
                    }`}
                  >
                    {state.inningScores.home[i] ?? '-'}
                  </td>
                );
              })}
              <td className="pl-1.5 py-1.5 text-sm font-black text-white">
                {state.homeScore}
              </td>
              <td className="pl-1.5 py-1.5 text-[11px] font-extrabold text-amber-300">
                {state.challengesRemaining.home}
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Right: Optional Lobby [Home] + Sound [🔊/🔇] + Rulebook [?] Buttons */}
      <div className="flex items-center gap-1 shrink-0">
        {onReturnToLobby && (
          <button
            type="button"
            onClick={onReturnToLobby}
            className="flex h-7 w-7 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 active:scale-95 transition"
            aria-label="로비로 돌아가기"
            title="로비로 돌아가기 (자동 저장됨)"
          >
            <Home className="h-3.5 w-3.5" />
          </button>
        )}
        <button
          type="button"
          onClick={handleToggleMute}
          className="flex h-7 w-7 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 active:scale-95 transition"
          aria-label={sfxEnabled ? '효과음 끄기' : '효과음 켜기'}
          title={sfxEnabled ? '효과음 끄기' : '효과음 켜기'}
        >
          {sfxEnabled ? (
            <Volume2 className="h-3.5 w-3.5 text-emerald-300" />
          ) : (
            <VolumeX className="h-3.5 w-3.5 text-slate-400" />
          )}
        </button>
        <button
          type="button"
          onClick={onOpenRulebook}
          className="flex h-7 w-7 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 active:scale-95 transition"
          aria-label="룰북 열기"
        >
          <HelpCircle className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
};
