import React from 'react';
import { Shield } from 'lucide-react';
import { BaseKey, PendingRunnerSelection } from '../engine/types';

interface RunnerSelectModalProps {
  modal: PendingRunnerSelection | null;
  onSelectBase: (base: BaseKey) => void;
}

const BASE_LABELS: Record<BaseKey, { title: string; sub: string }> = {
  third: { title: '3루 주자 아웃', sub: '가장 앞선 주자 (득점 차단)' },
  second: { title: '2루 주자 아웃', sub: '득점권 주자 제거' },
  first: { title: '1루 주자 아웃', sub: '1루 주자 제거' },
};

export const RunnerSelectModal: React.FC<RunnerSelectModalProps> = ({
  modal,
  onSelectBase,
}) => {
  if (!modal) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-5 backdrop-blur-[2px]">
      <div className="animate-pop-in w-full max-w-[320px] overflow-hidden rounded-3xl bg-white shadow-2xl border border-slate-200">
        <div className="flex items-center justify-center gap-2 bg-[#0f2942] px-5 py-4 text-white">
          <Shield className="h-4.5 w-4.5 text-emerald-400" />
          <h2 className="text-base font-black tracking-tight">{modal.title}</h2>
        </div>

        <div className="p-4 space-y-2.5">
          <p className="text-center text-xs font-bold text-slate-600">{modal.subtitle}</p>

          <div className="space-y-2 pt-1">
            {modal.occupiedBases.map((base) => (
              <button
                key={base}
                type="button"
                onClick={() => onSelectBase(base)}
                className="flex w-full items-center justify-between rounded-2xl border-2 border-[#0f2942]/20 bg-slate-50 px-4 py-3 text-left hover:border-[#0f2942] hover:bg-white active:scale-[0.98] transition"
              >
                <div>
                  <div className="text-sm font-black text-[#0f2942]">
                    {BASE_LABELS[base].title}
                  </div>
                  <div className="text-[11px] font-semibold text-slate-500">
                    {BASE_LABELS[base].sub}
                  </div>
                </div>
                <span className="rounded-lg bg-[#0f2942] px-2.5 py-1 text-[11px] font-black text-white">
                  선택
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
