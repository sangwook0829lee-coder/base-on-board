import React, { useState } from 'react';
import { ArrowLeft, BookOpen, ChevronDown, Play, Plus, Sparkles } from 'lucide-react';
import { getDefaultChallenges, KBO_TEAMS } from '../engine/gameData';
import { Difficulty, FirstAttackOption, GameConfig, GameMode } from '../engine/types';
import { TeamBadge } from './TeamBadge';

interface SetupScreenProps {
  initialConfig: GameConfig;
  users2P: string[];
  onAddUser2P: (name: string) => void;
  onStart: (
    config: GameConfig,
    users2PSelection?: { awayUser: string; homeUser: string }
  ) => void;
  onBack?: () => void;
  onOpenRulebook: () => void;
}

const INNING_OPTIONS: (3 | 5 | 7 | 9)[] = [3, 5, 7, 9];

const FIRST_ATTACK_OPTIONS: { value: FirstAttackOption; label: string; sub: string }[] = [
  { value: 'first', label: '선공', sub: '초 공격' },
  { value: 'second', label: '후공', sub: '말 공격' },
  { value: 'random', label: '랜덤', sub: '자동 결정' },
];

export const SetupScreen: React.FC<SetupScreenProps> = ({
  initialConfig,
  users2P,
  onAddUser2P,
  onStart,
  onBack,
  onOpenRulebook,
}) => {
  const [innings, setInnings] = useState<3 | 5 | 7 | 9>(initialConfig.innings);
  const [playerTeamName, setPlayerTeamName] = useState(initialConfig.playerTeamName);
  const [aiTeamName, setAiTeamName] = useState(initialConfig.aiTeamName);
  const [firstAttack, setFirstAttack] = useState<FirstAttackOption>(initialConfig.firstAttack);
  const [extraInnings, setExtraInnings] = useState(initialConfig.extraInnings);
  const mode: GameMode = initialConfig.mode;
  const [difficulty, setDifficulty] = useState<Difficulty>(initialConfig.difficulty);
  const [challengesPerTeam, setChallengesPerTeam] = useState<number>(
    initialConfig.challengesPerTeam
  );

  // 2P User selection (always at least 2 distinct choices, dropdowns without duplicates)
  const availableUsers = React.useMemo(() => {
    const base = [...users2P];
    if (!base.includes('플레이어 1') && base.length < 2) base.push('플레이어 1');
    if (!base.includes('플레이어 2') && base.length < 2) base.push('플레이어 2');
    return base;
  }, [users2P]);

  const [user1, setUser1] = useState<string>(() => availableUsers[0] ?? '플레이어 1');
  const [user2, setUser2] = useState<string>(
    () => availableUsers.find((u) => u !== (availableUsers[0] ?? '플레이어 1')) ?? '플레이어 2'
  );
  const [newUserName, setNewUserName] = useState('');

  const handleUser1Change = (nextUser: string) => {
    if (nextUser === user2) {
      setUser2(user1);
    }
    setUser1(nextUser);
  };

  const handleUser2Change = (nextUser: string) => {
    if (nextUser === user1) {
      setUser1(user2);
    }
    setUser2(nextUser);
  };

  const handleRegisterNewUser = () => {
    const trimmed = newUserName.trim();
    if (!trimmed) return;
    onAddUser2P(trimmed);
    if (user1 === '플레이어 1' && trimmed !== user2) {
      setUser1(trimmed);
    } else if (user2 === '플레이어 2' && trimmed !== user1) {
      setUser2(trimmed);
    } else if (trimmed !== user2) {
      setUser1(trimmed);
    }
    setNewUserName('');
  };

  const handleInningsChange = (num: 3 | 5 | 7 | 9) => {
    setInnings(num);
    setChallengesPerTeam(getDefaultChallenges(num));
  };

  const handlePlayerTeamChange = (nextTeam: string) => {
    if (nextTeam === aiTeamName) {
      setAiTeamName(playerTeamName);
    }
    setPlayerTeamName(nextTeam);
  };

  const handleAiTeamChange = (nextTeam: string) => {
    if (nextTeam === playerTeamName) {
      setPlayerTeamName(aiTeamName);
    }
    setAiTeamName(nextTeam);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cfg: GameConfig = {
      innings,
      playerTeamName: playerTeamName || KBO_TEAMS[0],
      aiTeamName: aiTeamName || KBO_TEAMS[1],
      firstAttack,
      extraInnings,
      challengesPerTeam,
      mode,
      difficulty,
    };
    if (mode === 'local_2p') {
      const u1 = user1.trim() || '플레이어 1';
      const u2 = user2.trim() || '플레이어 2';
      onAddUser2P(u1);
      onAddUser2P(u2);
      onStart(cfg, { awayUser: u1, homeUser: u2 });
    } else {
      onStart(cfg);
    }
  };

  return (
    <div className="flex h-full flex-col bg-slate-50">
      {/* Top Banner */}
      <header className="relative overflow-hidden bg-[#0f2942] px-5 pt-5 pb-4 text-white shrink-0">
        <div className="absolute -right-8 -top-8 h-32 w-32 rounded-full bg-emerald-600/20 blur-xl" />
        <div className="flex items-start justify-between">
          <div>
            <div className="flex items-center gap-2">
              {onBack && (
                <button
                  type="button"
                  onClick={onBack}
                  className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-2 py-1 text-[11px] font-bold text-white hover:bg-white/20 active:scale-95 transition"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  로비
                </button>
              )}
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600/25 px-2.5 py-0.5 text-[10px] font-bold text-emerald-300 border border-emerald-400/30">
                <Sparkles className="h-3 w-3" />
                {mode === 'local_2p' ? '2인 실물 연계 설정' : 'AI 단판 경기 설정'}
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

      {/* Form Body */}
      <form
        onSubmit={handleSubmit}
        className="flex flex-1 flex-col justify-between overflow-y-auto px-4 py-4 gap-3.5"
      >
        <div className="space-y-3.5">
          {/* Difficulty */}
          <section className="rounded-2xl bg-white p-3.5 shadow-sm border border-slate-200/80 space-y-2.5">
            <div>
              <label className="text-[11px] font-bold text-slate-500">카드 난이도</label>
              <div className="mt-1.5 grid grid-cols-3 gap-1.5">
                <button
                  type="button"
                  onClick={() => setDifficulty('lite')}
                  className={`flex flex-col items-center rounded-xl py-1.5 transition active:scale-95 ${
                    difficulty === 'lite'
                      ? 'border-2 border-emerald-700 bg-emerald-50/70'
                      : 'border border-slate-200 bg-slate-50 hover:bg-slate-100'
                  }`}
                >
                  <span
                    className={`text-xs font-extrabold ${
                      difficulty === 'lite' ? 'text-emerald-800' : 'text-slate-700'
                    }`}
                  >
                    초급 Lite
                  </span>
                  <span
                    className={`text-[9px] font-bold ${
                      difficulty === 'lite' ? 'text-emerald-600' : 'text-slate-400'
                    }`}
                  >
                    34장 덱
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setDifficulty('intermediate')}
                  className={`flex flex-col items-center rounded-xl py-1.5 transition active:scale-95 ${
                    difficulty === 'intermediate'
                      ? 'border-2 border-emerald-700 bg-emerald-50/70'
                      : 'border border-slate-200 bg-slate-50 hover:bg-slate-100'
                  }`}
                >
                  <span
                    className={`text-xs font-extrabold ${
                      difficulty === 'intermediate' ? 'text-emerald-800' : 'text-slate-700'
                    }`}
                  >
                    중급 Lite
                  </span>
                  <span
                    className={`text-[9px] font-bold ${
                      difficulty === 'intermediate' ? 'text-emerald-600' : 'text-slate-400'
                    }`}
                  >
                    64장 덱
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setDifficulty('advanced')}
                  className={`flex flex-col items-center rounded-xl py-1.5 transition active:scale-95 ${
                    difficulty === 'advanced'
                      ? 'border-2 border-emerald-700 bg-emerald-50/70'
                      : 'border border-slate-200 bg-slate-50 hover:bg-slate-100'
                  }`}
                >
                  <span
                    className={`text-xs font-extrabold ${
                      difficulty === 'advanced' ? 'text-emerald-800' : 'text-slate-700'
                    }`}
                  >
                    고급 Pro
                  </span>
                  <span
                    className={`text-[9px] font-bold ${
                      difficulty === 'advanced' ? 'text-emerald-600' : 'text-slate-400'
                    }`}
                  >
                    80장 덱
                  </span>
                </button>
              </div>
            </div>
          </section>

          {/* Team Names */}
          <section className="rounded-2xl bg-white p-3.5 shadow-sm border border-slate-200/80 space-y-2.5">
            <div>
              <label className="text-[11px] font-bold text-slate-500">구단 선택</label>
              <div className="mt-1.5 grid grid-cols-2 gap-2.5">
                <div>
                  <div className="flex items-center gap-1.5">
                    <TeamBadge teamName={playerTeamName} size="xs" />
                    <span className="text-[10px] font-bold text-emerald-700">
                      {mode === 'local_2p' ? '1P 구단' : '내 팀 (Player)'}
                    </span>
                  </div>
                  <div className="relative mt-1">
                    <select
                      value={playerTeamName}
                      onChange={(e) => handlePlayerTeamChange(e.target.value)}
                      className="w-full appearance-none rounded-xl border border-slate-200 bg-slate-50 py-2 pl-3 pr-7 text-xs font-extrabold text-slate-900 focus:border-emerald-600 focus:bg-white focus:outline-none"
                    >
                      {KBO_TEAMS.map((team) => (
                        <option key={team} value={team}>
                          {team}
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                  </div>
                </div>
                <div>
                  <div className="flex items-center gap-1.5">
                    <TeamBadge teamName={aiTeamName} size="xs" />
                    <span className="text-[10px] font-bold text-[#0f2942]">
                      {mode === 'local_2p' ? '2P 구단' : '상대 팀 (AI)'}
                    </span>
                  </div>
                  <div className="relative mt-1">
                    <select
                      value={aiTeamName}
                      onChange={(e) => handleAiTeamChange(e.target.value)}
                      className="w-full appearance-none rounded-xl border border-slate-200 bg-slate-50 py-2 pl-3 pr-7 text-xs font-extrabold text-slate-900 focus:border-[#0f2942] focus:bg-white focus:outline-none"
                    >
                      {KBO_TEAMS.map((team) => (
                        <option key={team} value={team}>
                          {team}
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                  </div>
                </div>
              </div>
            </div>

            {/* 2P User Registration & Selection */}
            {mode === 'local_2p' && (
              <div className="border-t border-slate-100 pt-2.5 space-y-2">
                <label className="text-[11px] font-bold text-slate-500">
                  플레이어 선택 / 등록 (중복 선택 불가 · 전적 자동 저장)
                </label>
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <span className="text-[10px] font-bold text-emerald-700">플레이어 1 (1P)</span>
                    <div className="relative mt-1">
                      <select
                        value={user1}
                        onChange={(e) => handleUser1Change(e.target.value)}
                        className="w-full appearance-none rounded-xl border border-slate-200 bg-slate-50 py-2 pl-3 pr-7 text-xs font-extrabold text-slate-900 focus:border-emerald-600 focus:bg-white focus:outline-none"
                      >
                        {availableUsers.map((u) => (
                          <option key={u} value={u} disabled={u === user2}>
                            {u === user2 ? `${u} (2P 선택됨)` : u}
                          </option>
                        ))}
                      </select>
                      <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                    </div>
                  </div>
                  <div>
                    <span className="text-[10px] font-bold text-[#0f2942]">플레이어 2 (2P)</span>
                    <div className="relative mt-1">
                      <select
                        value={user2}
                        onChange={(e) => handleUser2Change(e.target.value)}
                        className="w-full appearance-none rounded-xl border border-slate-200 bg-slate-50 py-2 pl-3 pr-7 text-xs font-extrabold text-slate-900 focus:border-[#0f2942] focus:bg-white focus:outline-none"
                      >
                        {availableUsers.map((u) => (
                          <option key={u} value={u} disabled={u === user1}>
                            {u === user1 ? `${u} (1P 선택됨)` : u}
                          </option>
                        ))}
                      </select>
                      <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                    </div>
                  </div>
                </div>

                {/* + Add New User */}
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    maxLength={12}
                    value={newUserName}
                    onChange={(e) => setNewUserName(e.target.value)}
                    placeholder="+ 새 유저 이름 입력"
                    className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-900 focus:border-emerald-600 focus:bg-white focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleRegisterNewUser}
                    className="inline-flex items-center gap-1 rounded-xl bg-emerald-700 px-3 py-1.5 text-xs font-black text-white active:scale-95 transition shrink-0"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    등록
                  </button>
                </div>
              </div>
            )}
          </section>

          {/* Innings & First/Second & Extra Innings */}
          <section className="rounded-2xl bg-white p-3.5 shadow-sm border border-slate-200/80 space-y-3">
            <div>
              <label className="text-[11px] font-bold text-slate-500">이닝 수</label>
              <div className="mt-1.5 grid grid-cols-4 gap-2">
                {INNING_OPTIONS.map((num) => (
                  <button
                    key={num}
                    type="button"
                    onClick={() => handleInningsChange(num)}
                    className={`rounded-xl py-2 text-xs font-extrabold transition active:scale-95 ${
                      innings === num
                        ? 'bg-[#0f2942] text-white shadow-sm'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {num}이닝
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="text-[11px] font-bold text-slate-500">선공 / 후공</label>
              <div className="mt-1.5 grid grid-cols-3 gap-2">
                {FIRST_ATTACK_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setFirstAttack(opt.value)}
                    className={`rounded-xl py-2 px-2 text-center transition active:scale-95 ${
                      firstAttack === opt.value
                        ? 'bg-emerald-700 text-white shadow-sm'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    <div className="text-xs font-extrabold">{opt.label}</div>
                    <div
                      className={`text-[10px] ${
                        firstAttack === opt.value ? 'text-emerald-100' : 'text-slate-400'
                      }`}
                    >
                      {opt.sub}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between pt-1">
              <div>
                <div className="text-xs font-extrabold text-slate-800">챌린지 횟수</div>
                <div className="text-[10px] text-slate-500">팀당 비디오 판독 기회 (0~5회)</div>
              </div>
              <div className="flex gap-1">
                {[0, 1, 2, 3, 4, 5].map((cnt) => (
                  <button
                    key={cnt}
                    type="button"
                    onClick={() => setChallengesPerTeam(cnt)}
                    className={`h-7 w-7 rounded-lg text-xs font-extrabold transition active:scale-95 ${
                      challengesPerTeam === cnt
                        ? 'bg-[#0f2942] text-white shadow-sm'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {cnt}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between pt-1">
              <div>
                <div className="text-xs font-extrabold text-slate-800">연장전 허용</div>
                <div className="text-[10px] text-slate-500">
                  동점 시 승부가 날 때까지 연장 이닝 진행
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={extraInnings}
                onClick={() => setExtraInnings((v) => !v)}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                  extraInnings ? 'bg-emerald-600' : 'bg-slate-300'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
                    extraInnings ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>
          </section>
        </div>

        {/* Play Ball Button */}
        <button
          type="submit"
          className="flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-700 py-3.5 text-sm font-black text-white shadow-lg shadow-emerald-900/20 hover:bg-emerald-800 active:scale-[0.98] transition shrink-0"
        >
          <Play className="h-4 w-4 fill-current" />
          플레이볼! (경기 시작)
        </button>
      </form>
    </div>
  );
};
