import React from 'react';
import { ChevronRight, Play, RotateCcw, Swords, Trophy, Users } from 'lucide-react';
import { ActiveGameRecord, SeasonLeagueState } from '../types/storage';
import { computeKboStandings } from '../utils/leagueEngine';
import { TeamBadge } from './TeamBadge';

interface HomeTabProps {
  activeGame: ActiveGameRecord | null;
  seasonLeague: SeasonLeagueState | null;
  onResumeGame: () => void;
  onAbandonActiveGame: () => void;
  onOpenAiSingleSetup: () => void;
  onGoToLeagueTab: () => void;
  onOpen2PSetup: () => void;
}

export const HomeTab: React.FC<HomeTabProps> = ({
  activeGame,
  seasonLeague,
  onResumeGame,
  onAbandonActiveGame,
  onOpenAiSingleSetup,
  onGoToLeagueTab,
  onOpen2PSetup,
}) => {
  const activeSummary = (() => {
    if (!activeGame) return null;
    const g =
      activeGame.modeTag === 'local_2p'
        ? activeGame.companionState?.game
        : activeGame.aiGameState;
    if (!g) return null;
    const modeLabel =
      activeGame.modeTag === 'ai_league'
        ? `AI 시즌 리그 (R${activeGame.leagueMeta?.round ?? 1})`
        : activeGame.modeTag === 'local_2p'
        ? '2인 실물 연계'
        : 'AI 단판 경기';
    return {
      modeLabel,
      inningText: `${g.inning}회 ${g.half === 'top' ? '초' : '말'}`,
      awayTeam: g.awayTeamName,
      homeTeam: g.homeTeamName,
      awayScore: g.awayScore,
      homeScore: g.homeScore,
    };
  })();

  const leagueSummary = (() => {
    if (!seasonLeague) return null;
    const standings = computeKboStandings(seasonLeague);
    const mine = standings.find((s) => s.teamName === seasonLeague.userTeam);
    return {
      userTeam: seasonLeague.userTeam,
      rank: mine?.rank ?? 1,
      wins: mine?.wins ?? 0,
      draws: mine?.draws ?? 0,
      losses: mine?.losses ?? 0,
      status: seasonLeague.status,
      round: seasonLeague.currentRound,
    };
  })();

  return (
    <div className="space-y-3.5 px-4 py-4">
      {/* 1. Resume Active Game Card */}
      {activeSummary && (
        <section className="rounded-2xl border-2 border-emerald-600 bg-white p-3.5 shadow-md space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-700 px-2.5 py-0.5 text-[10px] font-black text-white">
              <RotateCcw className="h-3 w-3" />
              진행 중인 경기
            </span>
            <span className="text-[11px] font-bold text-slate-500">
              {activeSummary.modeLabel} · {activeSummary.inningText}
            </span>
          </div>

          <div className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 border border-slate-100">
            <div className="flex items-center gap-1.5 min-w-0">
              <TeamBadge teamName={activeSummary.awayTeam} size="sm" />
              <span className="truncate text-xs font-extrabold text-slate-800">
                {activeSummary.awayTeam}
              </span>
            </div>
            <div className="px-2 text-base font-black text-[#0f2942] tabular-nums shrink-0">
              {activeSummary.awayScore} : {activeSummary.homeScore}
            </div>
            <div className="flex items-center gap-1.5 min-w-0 justify-end">
              <span className="truncate text-xs font-extrabold text-slate-800">
                {activeSummary.homeTeam}
              </span>
              <TeamBadge teamName={activeSummary.homeTeam} size="sm" />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={onResumeGame}
              className="col-span-2 flex items-center justify-center gap-1.5 rounded-xl bg-emerald-700 py-2.5 text-xs font-black text-white shadow-sm active:scale-[0.98] transition"
            >
              <Play className="h-3.5 w-3.5 fill-current" />
              이어하기
            </button>
            <button
              type="button"
              onClick={onAbandonActiveGame}
              className="rounded-xl border border-rose-200 bg-rose-50 py-2.5 text-xs font-extrabold text-rose-700 active:scale-[0.98] transition"
            >
              포기
            </button>
          </div>
        </section>
      )}

      {/* 2. Mode Entry Cards */}
      <div className="space-y-2.5">
        <h2 className="text-[11px] font-extrabold tracking-wide text-slate-500 px-0.5">
          게임 모드 선택
        </h2>

        {/* Card 1: AI Single Game */}
        <button
          type="button"
          onClick={onOpenAiSingleSetup}
          className="flex w-full items-center justify-between rounded-2xl border border-slate-200 bg-white p-4 text-left shadow-sm hover:border-[#0f2942]/40 active:scale-[0.99] transition"
        >
          <div className="flex items-center gap-3.5">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#0f2942] text-white shadow-xs shrink-0">
              <Swords className="h-5 w-5 text-emerald-300" />
            </div>
            <div>
              <div className="text-sm font-black text-slate-900">AI 단판 경기</div>
              <p className="mt-0.5 text-[11px] font-semibold text-slate-500">
                초급(34) · 중급(64) · 고급 Pro(80) 1인 대결
              </p>
            </div>
          </div>
          <ChevronRight className="h-5 w-5 text-slate-400 shrink-0" />
        </button>

        {/* Card 2: AI Season League */}
        <button
          type="button"
          onClick={onGoToLeagueTab}
          className="flex w-full items-center justify-between rounded-2xl border border-slate-200 bg-white p-4 text-left shadow-sm hover:border-amber-500/60 active:scale-[0.99] transition"
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-500 text-slate-950 shadow-xs shrink-0">
              <Trophy className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="text-sm font-black text-slate-900">AI 시즌 리그</span>
                <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[9px] font-black text-amber-800">
                  KBO 10구단
                </span>
              </div>
              {leagueSummary ? (
                <p className="mt-0.5 truncate text-[11px] font-bold text-emerald-700">
                  {leagueSummary.userTeam} · 현재 {leagueSummary.rank}위 ({leagueSummary.wins}승{' '}
                  {leagueSummary.draws}무 {leagueSummary.losses}패) ·{' '}
                  {leagueSummary.status === 'FINAL'
                    ? '결승전'
                    : leagueSummary.status === 'COMPLETED'
                    ? '시즌 완료'
                    : `${leagueSummary.round}/18R`}
                </p>
              ) : (
                <p className="mt-0.5 text-[11px] font-semibold text-slate-500">
                  18라운드 풀리그 · KBO 순위 · 1위 결정전
                </p>
              )}
            </div>
          </div>
          <span className="rounded-lg bg-slate-100 px-2 py-1 text-[10px] font-extrabold text-[#0f2942] shrink-0">
            {leagueSummary ? '리그로 이동' : '새 시즌 시작'}
          </span>
        </button>

        {/* Card 3: 2P Physical Companion */}
        <button
          type="button"
          onClick={onOpen2PSetup}
          className="flex w-full items-center justify-between rounded-2xl border border-slate-200 bg-white p-4 text-left shadow-sm hover:border-emerald-600/50 active:scale-[0.99] transition"
        >
          <div className="flex items-center gap-3.5">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-700 text-white shadow-xs shrink-0">
              <Users className="h-5 w-5" />
            </div>
            <div>
              <div className="text-sm font-black text-slate-900">2인 실물 연계</div>
              <p className="mt-0.5 text-[11px] font-semibold text-slate-500">
                보드게임 하이브리드 · 유저 전적 & 상대전적 기록
              </p>
            </div>
          </div>
          <ChevronRight className="h-5 w-5 text-slate-400 shrink-0" />
        </button>
      </div>
    </div>
  );
};
