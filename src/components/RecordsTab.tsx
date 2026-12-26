import React, { useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Edit3,
  Trash2,
  Trophy,
  Users,
} from 'lucide-react';
import { HallOfFameEntry, MatchModeTag, MatchRecord } from '../types/storage';
import { TeamBadge } from './TeamBadge';

interface RecordsTabProps {
  matchHistory: MatchRecord[];
  users2P: string[];
  hallOfFame: HallOfFameEntry[];
  onDeleteMatch: (id: string) => void;
  onRenameUser: (oldName: string, newName: string) => void;
  onDeleteUser: (name: string) => void;
}

type Segment = 'matches' | 'users2p' | 'hof';
type ModeFilter = 'all' | MatchModeTag;

function formatDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso.slice(0, 10);
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const mi = String(d.getMinutes()).padStart(2, '0');
  return `${d.getFullYear()}.${mm}.${dd} ${hh}:${mi}`;
}

export const RecordsTab: React.FC<RecordsTabProps> = ({
  matchHistory,
  users2P,
  hallOfFame,
  onDeleteMatch,
  onRenameUser,
  onDeleteUser,
}) => {
  const [segment, setSegment] = useState<Segment>('matches');
  const [modeFilter, setModeFilter] = useState<ModeFilter>('all');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  // 2P H2H selectors & rename state
  const [h2hA, setH2hA] = useState<string>(users2P[0] ?? '');
  const [h2hB, setH2hB] = useState<string>(users2P[1] ?? '');
  const [editingUser, setEditingUser] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState('');

  const filteredMatches = useMemo(() => {
    if (modeFilter === 'all') return matchHistory;
    return matchHistory.filter((m) => m.modeTag === modeFilter);
  }, [matchHistory, modeFilter]);

  const matches2P = useMemo(
    () => matchHistory.filter((m) => m.modeTag === 'local_2p'),
    [matchHistory]
  );

  // Per-user stats across all 2P matches (registered users + historical names)
  const userStats = useMemo(() => {
    const map = new Map<
      string,
      { name: string; wins: number; draws: number; losses: number; runs: number; games: number }
    >();
    for (const u of users2P) {
      map.set(u, { name: u, wins: 0, draws: 0, losses: 0, runs: 0, games: 0 });
    }
    for (const m of matches2P) {
      const a = m.awayUser;
      const h = m.homeUser;
      if (a) {
        if (!map.has(a)) map.set(a, { name: a, wins: 0, draws: 0, losses: 0, runs: 0, games: 0 });
        const st = map.get(a)!;
        st.games += 1;
        st.runs += m.awayScore;
        if (m.winner === 'away') st.wins += 1;
        else if (m.winner === 'home') st.losses += 1;
        else st.draws += 1;
      }
      if (h) {
        if (!map.has(h)) map.set(h, { name: h, wins: 0, draws: 0, losses: 0, runs: 0, games: 0 });
        const st = map.get(h)!;
        st.games += 1;
        st.runs += m.homeScore;
        if (m.winner === 'home') st.wins += 1;
        else if (m.winner === 'away') st.losses += 1;
        else st.draws += 1;
      }
    }
    return Array.from(map.values()).sort((a, b) => b.wins - a.wins || b.games - a.games);
  }, [users2P, matches2P]);

  const allUserNames = useMemo(() => userStats.map((u) => u.name), [userStats]);

  const h2hSummary = useMemo(() => {
    if (!h2hA || !h2hB || h2hA === h2hB) return null;
    let aWins = 0;
    let bWins = 0;
    let draws = 0;
    let aRuns = 0;
    let bRuns = 0;
    for (const m of matches2P) {
      if (m.awayUser === h2hA && m.homeUser === h2hB) {
        aRuns += m.awayScore;
        bRuns += m.homeScore;
        if (m.winner === 'away') aWins += 1;
        else if (m.winner === 'home') bWins += 1;
        else draws += 1;
      } else if (m.awayUser === h2hB && m.homeUser === h2hA) {
        bRuns += m.awayScore;
        aRuns += m.homeScore;
        if (m.winner === 'away') bWins += 1;
        else if (m.winner === 'home') aWins += 1;
        else draws += 1;
      }
    }
    return { total: aWins + bWins + draws, aWins, bWins, draws, aRuns, bRuns };
  }, [h2hA, h2hB, matches2P]);

  return (
    <div className="px-3.5 py-3.5 space-y-3">
      {/* Top 3-Segment Control */}
      <div className="grid grid-cols-3 rounded-xl bg-slate-200/80 p-1 text-xs font-extrabold">
        {(
          [
            { key: 'matches', label: '경기 기록' },
            { key: 'users2p', label: '2인 전적' },
            { key: 'hof', label: '명예의 전당' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setSegment(tab.key)}
            className={`rounded-lg py-2 transition ${
              segment === tab.key
                ? 'bg-white text-[#0f2942] shadow-xs'
                : 'text-slate-500'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Segment 1: Match History */}
      {segment === 'matches' && (
        <div className="space-y-2.5">
          {/* Sub-filter Pills */}
          <div className="flex gap-1.5 overflow-x-auto pb-0.5">
            {(
              [
                { key: 'all', label: '전체' },
                { key: 'ai_single', label: 'AI 단판' },
                { key: 'ai_league', label: 'AI 리그' },
                { key: 'local_2p', label: '2인 연계' },
              ] as const
            ).map((f) => (
              <button
                key={f.key}
                type="button"
                onClick={() => setModeFilter(f.key)}
                className={`rounded-full px-3 py-1 text-[11px] font-extrabold shrink-0 transition ${
                  modeFilter === f.key
                    ? 'bg-[#0f2942] text-white'
                    : 'bg-white text-slate-600 border border-slate-200'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {filteredMatches.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white py-10 text-center text-xs font-bold text-slate-400">
              저장된 경기 기록이 없습니다.
            </div>
          ) : (
            <div className="space-y-2">
              {filteredMatches.map((m) => {
                const expanded = expandedId === m.id;
                const modeBadge =
                  m.modeTag === 'ai_league'
                    ? `AI 리그 ${m.leagueInfo?.isFinal ? '결승' : `R${m.leagueInfo?.round ?? ''}`}`
                    : m.modeTag === 'local_2p'
                    ? '2인 실물 연계'
                    : 'AI 단판';
                const cols = Math.max(m.innings, m.inningScores.away.length);

                return (
                  <div
                    key={m.id}
                    className="rounded-2xl border border-slate-200 bg-white p-3 shadow-2xs space-y-2"
                  >
                    <div className="flex items-center justify-between text-[10px]">
                      <div className="flex items-center gap-1.5">
                        <span className="rounded-md bg-slate-100 px-1.5 py-0.5 font-extrabold text-[#0f2942]">
                          {modeBadge}
                        </span>
                        <span className="font-semibold text-slate-400">
                          {formatDate(m.playedAt)}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => onDeleteMatch(m.id)}
                        className="rounded-lg p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition"
                        aria-label="기록 삭제"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => setExpandedId(expanded ? null : m.id)}
                      className="flex w-full items-center justify-between gap-2 text-left"
                    >
                      <div className="flex items-center gap-1.5 min-w-0 flex-1">
                        <TeamBadge teamName={m.awayTeam} size="sm" />
                        <div className="min-w-0">
                          <div className="truncate text-xs font-black text-slate-900">
                            {m.awayTeam}
                          </div>
                          {m.awayUser && (
                            <div className="truncate text-[10px] font-bold text-emerald-700">
                              {m.awayUser}
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="px-2 text-base font-black text-[#0f2942] tabular-nums shrink-0">
                        {m.awayScore} : {m.homeScore}
                      </div>

                      <div className="flex items-center justify-end gap-1.5 min-w-0 flex-1 text-right">
                        <div className="min-w-0">
                          <div className="truncate text-xs font-black text-slate-900">
                            {m.homeTeam}
                          </div>
                          {m.homeUser && (
                            <div className="truncate text-[10px] font-bold text-emerald-700">
                              {m.homeUser}
                            </div>
                          )}
                        </div>
                        <TeamBadge teamName={m.homeTeam} size="sm" />
                      </div>

                      {expanded ? (
                        <ChevronUp className="h-4 w-4 text-slate-400 shrink-0" />
                      ) : (
                        <ChevronDown className="h-4 w-4 text-slate-400 shrink-0" />
                      )}
                    </button>

                    {/* Expandable Inning Boxscore */}
                    {expanded && (
                      <div className="overflow-x-auto rounded-xl bg-slate-50 p-2 border border-slate-100">
                        <table className="w-full text-center tabular-nums text-[10px] border-collapse">
                          <thead>
                            <tr className="border-b border-slate-200 text-slate-400">
                              <th className="py-1 pr-2 text-left">TEAM</th>
                              {Array.from({ length: cols }, (_, i) => (
                                <th key={i} className="px-1 py-1">
                                  {i + 1}
                                </th>
                              ))}
                              <th className="pl-1.5 py-1 font-black text-emerald-700">R</th>
                            </tr>
                          </thead>
                          <tbody>
                            <tr className="border-b border-slate-100">
                              <td className="py-1 pr-2 text-left font-bold truncate max-w-[74px]">
                                {m.awayTeam}
                              </td>
                              {Array.from({ length: cols }, (_, i) => (
                                <td key={i} className="px-1 py-1 text-slate-600">
                                  {m.inningScores.away[i] ?? '-'}
                                </td>
                              ))}
                              <td className="pl-1.5 py-1 font-black">{m.awayScore}</td>
                            </tr>
                            <tr>
                              <td className="py-1 pr-2 text-left font-bold truncate max-w-[74px]">
                                {m.homeTeam}
                              </td>
                              {Array.from({ length: cols }, (_, i) => (
                                <td key={i} className="px-1 py-1 text-slate-600">
                                  {m.inningScores.home[i] ?? '-'}
                                </td>
                              ))}
                              <td className="pl-1.5 py-1 font-black">{m.homeScore}</td>
                            </tr>
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Segment 2: 2P User Stats + Head-to-Head + User Management */}
      {segment === 'users2p' && (
        <div className="space-y-3">
          {/* Head-to-Head Selector */}
          <section className="rounded-2xl bg-white p-3.5 shadow-sm border border-slate-200/80 space-y-2.5">
            <div className="flex items-center gap-1.5 text-xs font-black text-[#0f2942]">
              <Users className="h-4 w-4 text-emerald-700" />
              <span>상대 전적 (Head-to-Head)</span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <select
                value={h2hA}
                onChange={(e) => setH2hA(e.target.value)}
                className="rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs font-bold text-slate-800"
              >
                <option value="">유저 A 선택</option>
                {allUserNames.map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
              <select
                value={h2hB}
                onChange={(e) => setH2hB(e.target.value)}
                className="rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs font-bold text-slate-800"
              >
                <option value="">유저 B 선택</option>
                {allUserNames.map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            </div>
            {h2hSummary ? (
              <div className="rounded-xl bg-[#0f2942] p-3 text-center text-white">
                <div className="text-[11px] font-bold text-slate-300">
                  총 {h2hSummary.total}경기 (무승부 {h2hSummary.draws})
                </div>
                <div className="mt-1 flex items-center justify-around text-sm font-black">
                  <span>
                    {h2hA} <strong className="text-emerald-400">{h2hSummary.aWins}승</strong>
                  </span>
                  <span className="text-slate-400">VS</span>
                  <span>
                    {h2hB} <strong className="text-amber-300">{h2hSummary.bWins}승</strong>
                  </span>
                </div>
              </div>
            ) : (
              <p className="text-center text-[11px] font-semibold text-slate-400">
                서로 다른 유저 2명을 선택하면 상대 전적이 표시됩니다.
              </p>
            )}
          </section>

          {/* Per-User Stats & Management */}
          <section className="rounded-2xl bg-white p-3.5 shadow-sm border border-slate-200/80 space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-black text-slate-800">유저 통산 성적 & 관리</h3>
              <span className="text-[10px] text-slate-400">삭제 시 과거 기록은 유지됨</span>
            </div>

            {userStats.length === 0 ? (
              <p className="py-6 text-center text-xs font-bold text-slate-400">
                등록된 2인 유저가 없습니다. 2인 실물 연계 설정에서 추가해 보세요.
              </p>
            ) : (
              <div className="divide-y divide-slate-100">
                {userStats.map((u) => {
                  const isRegistered = users2P.includes(u.name);
                  const decided = u.wins + u.losses;
                  const winPct = decided === 0 ? 0 : u.wins / decided;
                  const avgRuns = u.games === 0 ? 0 : u.runs / u.games;

                  return (
                    <div key={u.name} className="py-2.5 flex items-center justify-between gap-2">
                      {editingUser === u.name ? (
                        <div className="flex flex-1 items-center gap-1.5">
                          <input
                            type="text"
                            maxLength={12}
                            value={editDraft}
                            onChange={(e) => setEditDraft(e.target.value)}
                            className="flex-1 rounded-lg border border-emerald-500 px-2 py-1 text-xs font-bold"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              onRenameUser(u.name, editDraft);
                              setEditingUser(null);
                            }}
                            className="rounded-lg bg-emerald-700 px-2.5 py-1 text-[11px] font-black text-white"
                          >
                            저장
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingUser(null)}
                            className="rounded-lg bg-slate-200 px-2 py-1 text-[11px] font-bold text-slate-600"
                          >
                            취소
                          </button>
                        </div>
                      ) : (
                        <>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="truncate text-xs font-black text-slate-900">
                                {u.name}
                              </span>
                              {!isRegistered && (
                                <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[9px] font-bold text-slate-400">
                                  기록 보존
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] font-semibold text-slate-500 tabular-nums">
                              {u.wins}승 {u.draws}무 {u.losses}패 · 승률 {winPct.toFixed(3)} · 평균{' '}
                              {avgRuns.toFixed(1)}득점
                            </div>
                          </div>
                          {isRegistered && (
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingUser(u.name);
                                  setEditDraft(u.name);
                                }}
                                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                                aria-label="이름 수정"
                              >
                                <Edit3 className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => onDeleteUser(u.name)}
                                className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                                aria-label="유저 삭제"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          )}
                        </>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}

      {/* Segment 3: Hall of Fame */}
      {segment === 'hof' && (
        <div className="space-y-2.5">
          {hallOfFame.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white py-10 text-center text-xs font-bold text-slate-400">
              완료된 AI 시즌 리그 기록이 아직 없습니다.
            </div>
          ) : (
            hallOfFame.map((entry) => (
              <div
                key={entry.id}
                className="rounded-2xl border border-amber-200 bg-white p-3.5 shadow-2xs space-y-2"
              >
                <div className="flex items-center justify-between text-[10px]">
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 font-black text-amber-800">
                    <Trophy className="h-3 w-3" />제 {entry.seasonNumber}회 시즌
                  </span>
                  <span className="font-semibold text-slate-400">
                    {formatDate(entry.completedAt)}
                  </span>
                </div>

                <div className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 border border-slate-100">
                  <div className="flex items-center gap-2">
                    <TeamBadge teamName={entry.championTeam} size="md" />
                    <div>
                      <div className="text-[10px] font-bold text-amber-700">
                        우승팀 {entry.hadFinal ? '(결승전 승)' : ''}
                      </div>
                      <div className="text-sm font-black text-slate-900">
                        {entry.championTeam}
                      </div>
                    </div>
                  </div>
                  <div className="text-right text-[11px]">
                    <div className="font-extrabold text-[#0f2942]">
                      내 팀: {entry.userRank}위
                    </div>
                    <div className="font-semibold text-slate-500 tabular-nums">
                      {entry.userRecord.wins}승 {entry.userRecord.draws}무{' '}
                      {entry.userRecord.losses}패
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
};
