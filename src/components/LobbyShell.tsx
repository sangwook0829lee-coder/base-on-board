import React from 'react';
import { BarChart3, BookOpen, Home, Settings, Trophy } from 'lucide-react';
import { playSfx } from '../utils/soundManager';

export type LobbyTabKey = 'home' | 'league' | 'records';

interface LobbyShellProps {
  activeTab: LobbyTabKey;
  hideHeader?: boolean;
  onChangeTab: (tab: LobbyTabKey) => void;
  onOpenRulebook: () => void;
  onOpenDataModal: () => void;
  children: React.ReactNode;
}

export const LobbyShell: React.FC<LobbyShellProps> = ({
  activeTab,
  hideHeader = false,
  onChangeTab,
  onOpenRulebook,
  onOpenDataModal,
  children,
}) => {
  return (
    <div className="flex h-full w-full flex-col bg-slate-50 overflow-hidden">
      {/* Top Header */}
      {!hideHeader && (
        <header className="flex items-center justify-between bg-[#0f2942] px-4 py-3.5 text-white shadow-sm shrink-0">
          <div>
            <h1 className="text-lg font-black tracking-tight leading-none">Base on Board</h1>
            <p className="mt-0.5 text-[10px] font-semibold text-emerald-300">
              야구 보드게임 · KBO 10구단 에디션
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onOpenRulebook}
              className="inline-flex items-center gap-1 rounded-xl bg-white/10 px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-white/20 active:scale-95 transition border border-white/15"
            >
              <BookOpen className="h-3.5 w-3.5 text-emerald-300" />
              룰북
            </button>
            <button
              type="button"
              onClick={onOpenDataModal}
              className="inline-flex items-center gap-1 rounded-xl bg-white/10 px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-white/20 active:scale-95 transition border border-white/15"
            >
              <Settings className="h-3.5 w-3.5 text-amber-300" />
              데이터
            </button>
          </div>
        </header>
      )}

      {/* Scrollable Tab Content */}
      <div className="flex-1 overflow-y-auto">{children}</div>

      {/* Bottom Fixed 3-Tab Navigation Bar */}
      <nav className="grid grid-cols-3 border-t border-slate-200 bg-white py-1.5 shadow-[0_-2px_10px_rgba(15,41,66,0.06)] shrink-0">
        <button
          type="button"
          onClick={() => {
            playSfx('click');
            onChangeTab('home');
          }}
          className={`flex flex-col items-center justify-center gap-0.5 py-1 transition ${
            activeTab === 'home' ? 'text-emerald-700' : 'text-slate-400'
          }`}
        >
          <Home className="h-5 w-5" />
          <span className="text-[10px] font-black">⚾ 홈</span>
        </button>
        <button
          type="button"
          onClick={() => {
            playSfx('click');
            onChangeTab('league');
          }}
          className={`flex flex-col items-center justify-center gap-0.5 py-1 transition ${
            activeTab === 'league' ? 'text-emerald-700' : 'text-slate-400'
          }`}
        >
          <Trophy className="h-5 w-5" />
          <span className="text-[10px] font-black">🏆 리그</span>
        </button>
        <button
          type="button"
          onClick={() => {
            playSfx('click');
            onChangeTab('records');
          }}
          className={`flex flex-col items-center justify-center gap-0.5 py-1 transition ${
            activeTab === 'records' ? 'text-emerald-700' : 'text-slate-400'
          }`}
        >
          <BarChart3 className="h-5 w-5" />
          <span className="text-[10px] font-black">📊 기록실</span>
        </button>
      </nav>
    </div>
  );
};
