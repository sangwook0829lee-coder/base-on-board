import React, { useState } from 'react';
import { ArrowLeft, Award, BookOpen, Flag, Play, Sparkles, Trophy } from 'lucide-react';
import { getDefaultChallenges, KBO_TEAMS } from '../engine/gameData';
import { getKboTeamInfo } from '../engine/kboTeams';
import { Difficulty } from '../engine/types';
import { SeasonLeagueState } from '../types/storage';
import {
  computeKboStandings,
  getOtherMatchesForRound,
  getUserMatchForRound,
} from '../utils/leagueEngine';
import { TeamBadge } from './TeamBadge';

interface LeagueTabProps {
  league: SeasonLeagueState | null;
  nextSeasonNumber: number;
  onCreateSeason: (params: {
    userTeam: string;
    innings: 3 | 5 | 7 | 9;
    difficulty: Difficulty;
    challengesPerTeam: number;
  }) => void;
  onStartNextLeagueMatch: () => void;
  onSimulateAiFinal: () => void;
  onAbandonSeason: () => void;
  onGoHome: () => void;
  onOpenRulebook: () => void;
}

const INNING_OPTIONS: (3 | 5 | 7 | 9)[] = [3, 5, 7, 9];

export const LeagueTab: React.FC<LeagueTabProps> = ({
  league,
  nextSeasonNumber,
  onCreateSeason,
  onStartNextLeagueMatch,
  onSimulateAiFinal,
  onAbandonSeason,
  onGoHome,
  onOpenRulebook,
}) => {
  const [userTeam, setUserTeam] = useState<string>(KBO_TEAMS[0]);
  const [innings, setInnings] = useState<3 | 5 | 7 | 9>(3);
  const [difficulty, setDifficulty] = useState<Difficulty>('intermediate');
  const [challengesPerTeam, setChallengesPerTeam] = useState<number>(
    getDefaultChallenges(3)
  );
  const [confirmAbandon, setConfirmAbandon] = useState(false);

  const renderTopHeader = (badgeText: string) => (
    <header className="relative overflow-hidden bg-[#0f2942] px-5 pt-5 pb-4 text-white shrink-0">
      <div className="absolute -right-8 -top-8 h-32 w-32 rounded-full bg-emerald-600/20 blur-xl" />
      <div className="flex items-start justify-between">
        <div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onGoHome}
              className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-2 py-1 text-[11px] font-bold text-white hover:bg-white/20 active:scale-95 transition"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              로비
            </button>
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600/25 px-2.5 py-0.5 text-[10px] font-bold text-emerald-300 border border-emerald-400/30">
              <Sparkles className="h-3 w-3" />
              {badgeText}
            </span>
          </div>
          <h1 className="mt-1.5 text-xl font-black tracking-tight">Base on Board</h1>
        </div>
        <button
          type="button"
          onClick={onOpenRulebook}
          className="flex items-center gap-1 rounded-xl bg-white/10 px-3 py-1.5 text-xs font-bold text-white hover:bg-white/20 active:scale-95 transition border border-white/15"
        >
          <BookOpen className="h-3.5 w-3.5 text-emerald-300" />
          룰북
        </button>
      </div>
    </header>
  );

  // --- A. No Active Season: Create New Season Form ---
  if (!league) {
    return (
      <div className="flex flex-col">
        {renderTopHeader(`AI 시즌 리그 · 제 ${nextSeasonNumber}회`)}
        <div className="px-4 py-4 space-y-3.5">

        {/* Team Picker Grid (10 KBO teams) */}
        <section className="rounded-2xl bg-white p-3.5 shadow-sm border border-slate-200/80 space-y-2">
          <label className="text-[11px] font-bold text-slate-500">내 구단 선택</label>
          <div className="grid grid-cols-2 gap-1.5">
            {KBO_TEAMS.map((team) => {
              const info = getKboTeamInfo(team);
              const selected = userTeam === team;
              return (
                <button
                  key={team}
                  type="button"
                  onClick={() => setUserTeam(team)}
                  className={`flex items-center gap-2 rounded-xl px-2.5 py-2 text-left transition active:scale-95 ${
                    selected
                      ? 'border-2 bg-slate-50 shadow-xs'
                      : 'border border-slate-200 bg-white hover:bg-slate-50'
                  }`}
                  style={selected ? { borderColor: info.primaryColor } : undefined}
                >
                  <TeamBadge teamName={team} size="sm" />
                  <span className="truncate text-xs font-extrabold text-slate-900">
                    {team}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* League Settings */}
        <section className="rounded-2xl bg-white p-3.5 shadow-sm border border-slate-200/80 space-y-3">
          <div>
            <label className="text-[11px] font-bold text-slate-500">경기 이닝</label>
            <div className="mt-1.5 grid grid-cols-4 gap-1.5">
              {INNING_OPTIONS.map((num) => (
                <button
                  key={num}
                  type="button"
                  onClick={() => {
                    setInnings(num);
                    setChallengesPerTeam(getDefaultChallenges(num));
                  }}
                  className={`rounded-xl py-1.5 text-xs font-extrabold transition ${
                    innings === num
                      ? 'bg-[#0f2942] text-white'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {num}이닝
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="text-[11px] font-bold text-slate-500">카드 난이도</label>
            <div className="mt-1.5 grid grid-cols-3 gap-1.5">
              {(
                [
                  { v: 'lite', label: '초급 Lite', sub: '34장' },
                  { v: 'intermediate', label: '중급 Lite', sub: '64장' },
                  { v: 'advanced', label: '고급 Pro', sub: '80장' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.v}
                  type="button"
                  onClick={() => setDifficulty(opt.v)}
                  className={`rounded-xl py-1.5 text-center transition ${
                    difficulty === opt.v
                      ? 'border-2 border-emerald-700 bg-emerald-50 text-emerald-900'
                      : 'border border-slate-200 bg-slate-50 text-slate-600'
                  }`}
                >
                  <div className="text-xs font-extrabold">{opt.label}</div>
                  <div className="text-[9px] font-bold opacity-75">{opt.sub}</div>
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold text-slate-800">챌린지 횟수</span>
            <div className="flex gap-1">
              {[0, 1, 2, 3, 4, 5].map((cnt) => (
                <button
                  key={cnt}
                  type="button"
                  onClick={() => setChallengesPerTeam(cnt)}
                  className={`h-7 w-7 rounded-lg text-xs font-extrabold ${
                    challengesPerTeam === cnt
                      ? 'bg-[#0f2942] text-white'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {cnt}
                </button>
              ))}
            </div>
          </div>
        </section>

        <button
          type="button"
          onClick={() =>
            onCreateSeason({ userTeam, innings, difficulty, challengesPerTeam })
          }
          className="flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-700 py-3.5 text-sm font-black text-white shadow-md active:scale-[0.98] transition"
        >
          <Play className="h-4 w-4 fill-current" />
          시즌 리그 개막하기!
        </button>
        </div>
      </div>
    );
  }

  // --- B. Active / Completed Season Dashboard ---
  const standings = computeKboStandings(league);
  const nextUserMatch =
    league.status === 'REGULAR'
      ? getUserMatchForRound(league, league.currentRound)
      : undefined;
  const lastCompletedRound =
    league.status === 'REGULAR' ? league.currentRound - 1 : 18;
  const lastRoundOthers =
    lastCompletedRound >= 1
      ? getOtherMatchesForRound(league, lastCompletedRound)
      : [];

  const userInFinal =
    league.status === 'FINAL' &&
    league.finalMatch &&
    (league.finalMatch.awayTeam === league.userTeam ||
      league.finalMatch.homeTeam === league.userTeam);

  return (
    <div className="flex flex-col">
      {renderTopHeader(`AI 시즌 리그 · 제 ${league.seasonNumber}회`)}
      <div className="px-3.5 py-3.5 space-y-3">
      {/* Season Header + Next Match / Final / Champion Card */}
      {league.status === 'COMPLETED' && league.champion && (
        <section className="rounded-2xl bg-gradient-to-br from-amber-500 to-amber-600 p-4 text-slate-950 shadow-md space-y-2.5 text-center">
          <div className="inline-flex items-center gap-1 rounded-full bg-white/30 px-3 py-0.5 text-[10px] font-black">
            <Award className="h-3.5 w-3.5" />제 {league.seasonNumber}회 시즌 종료
          </div>
          <div className="flex items-center justify-center gap-2.5">
            <TeamBadge teamName={league.champion} size="lg" />
            <div className="text-left">
              <div className="text-[10px] font-extrabold opacity-80">최종 우승팀</div>
              <div className="text-lg font-black">{league.champion}</div>
            </div>
          </div>
          <button
            type="button"
            onClick={onAbandonSeason}
            className="w-full rounded-xl bg-[#0f2942] py-2.5 text-xs font-black text-white active:scale-[0.98] transition"
          >
            새 시즌 준비하기
          </button>
        </section>
      )}

      {league.status === 'FINAL' && league.finalMatch && (
        <section className="rounded-2xl border-2 border-amber-500 bg-white p-3.5 shadow-md space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="rounded-full bg-amber-500 px-2.5 py-0.5 text-[10px] font-black text-slate-950">
              최종 결승전 (1위 결정전)
            </span>
            <span className="text-[10px] font-bold text-slate-500">연장전 승부</span>
          </div>
          <div className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2.5 border border-slate-100">
            <div className="flex items-center gap-1.5">
              <TeamBadge teamName={league.finalMatch.awayTeam} size="md" />
              <div>
                <div className="text-[9px] font-bold text-slate-400">선공(원정)</div>
                <div className="text-xs font-black text-slate-900">
                  {league.finalMatch.awayTeam}
                </div>
              </div>
            </div>
            <span className="text-xs font-black text-slate-400">VS</span>
            <div className="flex items-center gap-1.5 text-right">
              <div>
                <div className="text-[9px] font-bold text-slate-400">후공(홈)</div>
                <div className="text-xs font-black text-slate-900">
                  {league.finalMatch.homeTeam}
                </div>
              </div>
              <TeamBadge teamName={league.finalMatch.homeTeam} size="md" />
            </div>
          </div>
          {userInFinal ? (
            <button
              type="button"
              onClick={onStartNextLeagueMatch}
              className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-amber-500 py-3 text-xs font-black text-slate-950 shadow-sm active:scale-[0.98] transition"
            >
              <Play className="h-4 w-4 fill-current" />
              결승전 경기 시작!
            </button>
          ) : (
            <button
              type="button"
              onClick={onSimulateAiFinal}
              className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#0f2942] py-3 text-xs font-black text-white shadow-sm active:scale-[0.98] transition"
            >
              <Trophy className="h-4 w-4 text-amber-300" />
              결승 결과 확인 (AI 시뮬레이션)
            </button>
          )}
        </section>
      )}

      {league.status === 'REGULAR' && nextUserMatch && (
        <section className="rounded-2xl border border-emerald-200 bg-white p-3.5 shadow-sm space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="rounded-full bg-[#0f2942] px-2.5 py-0.5 text-[10px] font-black text-white">
              {league.currentRound} / 18 라운드
            </span>
            <span className="text-[10px] font-bold text-slate-500">
              {league.innings}이닝 · 무승부 허용
            </span>
          </div>

          <div className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2.5 border border-slate-100">
            <div className="flex items-center gap-1.5 min-w-0">
              <TeamBadge teamName={nextUserMatch.awayTeam} size="md" />
              <div className="min-w-0">
                <div className="text-[9px] font-bold text-slate-400">
                  선공 {nextUserMatch.awayTeam === league.userTeam ? '(내 팀)' : ''}
                </div>
                <div className="truncate text-xs font-black text-slate-900">
                  {nextUserMatch.awayTeam}
                </div>
              </div>
            </div>
            <span className="px-2 text-xs font-black text-slate-400">VS</span>
            <div className="flex items-center gap-1.5 text-right min-w-0">
              <div className="min-w-0">
                <div className="text-[9px] font-bold text-slate-400">
                  후공 {nextUserMatch.homeTeam === league.userTeam ? '(내 팀)' : ''}
                </div>
                <div className="truncate text-xs font-black text-slate-900">
                  {nextUserMatch.homeTeam}
                </div>
              </div>
              <TeamBadge teamName={nextUserMatch.homeTeam} size="md" />
            </div>
          </div>

          <button
            type="button"
            onClick={onStartNextLeagueMatch}
            className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-700 py-3 text-xs font-black text-white shadow-sm active:scale-[0.98] transition"
          >
            <Play className="h-3.5 w-3.5 fill-current" />
            경기 시작
          </button>
        </section>
      )}

      {/* 1~10 KBO Standings Table */}
      <section className="rounded-2xl bg-white p-3 shadow-sm border border-slate-200/80">
        <div className="mb-2 flex items-center justify-between">
          <h3 className="text-xs font-black text-[#0f2942]">
            제 {league.seasonNumber}회 KBO 구단 순위표
          </h3>
          <span className="text-[10px] font-bold text-slate-400">승률·다승·득실차 순</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-center tabular-nums text-[10px]">
            <thead>
              <tr className="border-b border-slate-200 text-slate-400">
                <th className="py-1.5 px-1 font-bold">#</th>
                <th className="py-1.5 px-1 text-left font-bold">구단</th>
                <th className="py-1.5 px-1 font-bold">경기</th>
                <th className="py-1.5 px-1 font-bold">승</th>
                <th className="py-1.5 px-1 font-bold">무</th>
                <th className="py-1.5 px-1 font-bold">패</th>
                <th className="py-1.5 px-1 font-bold text-[#0f2942]">승률</th>
                <th className="py-1.5 px-1 font-bold">게임차</th>
                <th className="py-1.5 px-1 font-bold">득실</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {standings.map((row) => {
                const isMine = row.teamName === league.userTeam;
                return (
                  <tr
                    key={row.teamName}
                    className={isMine ? 'bg-emerald-50/90 font-extrabold' : ''}
                  >
                    <td className="py-1.5 px-1 font-black text-slate-700">{row.rank}</td>
                    <td className="py-1.5 px-1 text-left">
                      <div className="flex items-center gap-1.5">
                        <TeamBadge teamName={row.teamName} size="xs" />
                        <span className="truncate max-w-[74px] font-bold text-slate-900">
                          {row.teamName}
                        </span>
                      </div>
                    </td>
                    <td className="py-1.5 px-1 text-slate-600">{row.games}</td>
                    <td className="py-1.5 px-1 font-bold text-slate-800">{row.wins}</td>
                    <td className="py-1.5 px-1 text-slate-500">{row.draws}</td>
                    <td className="py-1.5 px-1 text-slate-600">{row.losses}</td>
                    <td className="py-1.5 px-1 font-black text-[#0f2942]">
                      {row.winPct.toFixed(3)}
                    </td>
                    <td className="py-1.5 px-1 text-slate-500">
                      {row.rank === 1 ? '-' : row.gamesBehind.toFixed(1)}
                    </td>
                    <td
                      className={`py-1.5 px-1 font-bold ${
                        row.runDiff > 0
                          ? 'text-emerald-700'
                          : row.runDiff < 0
                          ? 'text-rose-600'
                          : 'text-slate-500'
                      }`}
                    >
                      {row.runDiff > 0 ? `+${row.runDiff}` : row.runDiff}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Last Round Other 4 AI Matches */}
      {lastRoundOthers.length > 0 && (
        <section className="rounded-2xl bg-white p-3 shadow-sm border border-slate-200/80 space-y-2">
          <h3 className="text-[11px] font-black text-slate-700">
            직전 {lastCompletedRound}라운드 타 구장 결과
          </h3>
          <div className="grid grid-cols-2 gap-1.5">
            {lastRoundOthers.map((m) => (
              <div
                key={m.id}
                className="flex items-center justify-between rounded-xl bg-slate-50 px-2 py-1.5 text-[10px] border border-slate-100"
              >
                <div className="flex items-center gap-1 min-w-0">
                  <TeamBadge teamName={m.awayTeam} size="xs" />
                  <span className="truncate font-bold text-slate-700">
                    {getKboTeamInfo(m.awayTeam).abbr}
                  </span>
                </div>
                <span className="font-black text-[#0f2942] tabular-nums px-1">
                  {m.awayScore}:{m.homeScore}
                </span>
                <div className="flex items-center gap-1 min-w-0">
                  <span className="truncate font-bold text-slate-700">
                    {getKboTeamInfo(m.homeTeam).abbr}
                  </span>
                  <TeamBadge teamName={m.homeTeam} size="xs" />
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Abandon Season Button */}
      {league.status !== 'COMPLETED' && (
        <div className="pt-1">
          {!confirmAbandon ? (
            <button
              type="button"
              onClick={() => setConfirmAbandon(true)}
              className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-rose-200 bg-white py-2.5 text-xs font-bold text-rose-600 hover:bg-rose-50 transition"
            >
              <Flag className="h-3.5 w-3.5" />
              시즌 중도 포기
            </button>
          ) : (
            <div className="rounded-xl border border-rose-300 bg-rose-50 p-3 space-y-2 text-center">
              <p className="text-xs font-extrabold text-rose-800">
                진행 중인 시즌을 정말 포기하고 초기화할까요?
              </p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmAbandon(false)}
                  className="rounded-lg bg-white py-1.5 text-xs font-bold text-slate-600 border border-slate-300"
                >
                  취소
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setConfirmAbandon(false);
                    onAbandonSeason();
                  }}
                  className="rounded-lg bg-rose-600 py-1.5 text-xs font-black text-white"
                >
                  포기 확정
                </button>
              </div>
            </div>
          )}
        </div>
      )}
      </div>
    </div>
  );
};
