import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  Settings,
  Smartphone,
  Trash2,
  Upload,
  Volume2,
  X,
} from 'lucide-react';
import { FullBackupPayload } from '../types/storage';
import {
  getSoundSettings,
  playSfx,
  SoundSettings,
  subscribeSoundSettings,
  triggerHaptic,
  updateSoundSettings,
} from '../utils/soundManager';
import {
  downloadBackupJSON,
  validateBackupJSON,
} from '../utils/storageManager';

interface DataManagementModalProps {
  open: boolean;
  onClose: () => void;
  onRestoreBackup: (payload: FullBackupPayload) => void;
  onClearAllData: () => void;
}

export const DataManagementModal: React.FC<DataManagementModalProps> = ({
  open,
  onClose,
  onRestoreBackup,
  onClearAllData,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [pendingPayload, setPendingPayload] = useState<FullBackupPayload | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [resetStep, setResetStep] = useState<0 | 1 | 2>(0);
  const [soundSettings, setSoundSettings] = useState<SoundSettings>(() =>
    getSoundSettings()
  );

  useEffect(() => {
    return subscribeSoundSettings(setSoundSettings);
  }, []);

  if (!open) return null;

  const handleClose = () => {
    setPendingPayload(null);
    setFeedback(null);
    setResetStep(0);
    onClose();
  };

  const handleExport = () => {
    downloadBackupJSON();
    setFeedback({ type: 'ok', text: 'JSON 백업 파일이 다운로드되었습니다.' });
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const res = validateBackupJSON(String(reader.result ?? ''));
      if (!res.valid || !res.payload) {
        setPendingPayload(null);
        setFeedback({ type: 'err', text: res.error ?? '유효하지 않은 파일입니다.' });
      } else {
        setFeedback(null);
        setPendingPayload(res.payload);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleConfirmRestore = () => {
    if (!pendingPayload) return;
    onRestoreBackup(pendingPayload);
    setPendingPayload(null);
    setFeedback({ type: 'ok', text: '백업 데이터가 성공적으로 복원되었습니다!' });
  };

  const handleConfirmReset = () => {
    onClearAllData();
    setResetStep(0);
    setFeedback({ type: 'ok', text: '모든 저장 데이터가 초기화되었습니다.' });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-[2px]"
      onClick={handleClose}
    >
      <div
        className="animate-pop-in w-full max-w-[360px] overflow-hidden rounded-2xl bg-white shadow-2xl border border-slate-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between bg-[#0f2942] px-4 py-3.5 text-white">
          <div className="flex items-center gap-2">
            <Settings className="h-4 w-4 text-emerald-400" />
            <h2 className="text-sm font-black tracking-tight">데이터 백업 및 관리</h2>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="rounded-full p-1 hover:bg-white/15 active:scale-95 transition"
            aria-label="닫기"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 space-y-3.5 text-xs">
          {feedback && (
            <div
              className={`flex items-center gap-2 rounded-xl px-3 py-2.5 font-bold ${
                feedback.type === 'ok'
                  ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                  : 'bg-rose-50 text-rose-700 border border-rose-200'
              }`}
            >
              {feedback.type === 'ok' ? (
                <CheckCircle2 className="h-4 w-4 shrink-0" />
              ) : (
                <AlertTriangle className="h-4 w-4 shrink-0" />
              )}
              <span>{feedback.text}</span>
            </div>
          )}

          {/* Sound & Haptic Settings */}
          <div className="rounded-2xl bg-slate-50 p-3.5 border border-slate-200/80 space-y-2.5">
            <div className="flex items-center gap-1.5 font-extrabold text-slate-800">
              <Volume2 className="h-3.5 w-3.5 text-emerald-700" />
              <span>사운드 & 진동</span>
            </div>

            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-700">효과음 (SFX)</span>
              <button
                type="button"
                role="switch"
                aria-checked={soundSettings.sfxEnabled}
                onClick={() => {
                  const next = updateSoundSettings({
                    sfxEnabled: !soundSettings.sfxEnabled,
                  });
                  if (next.sfxEnabled) playSfx('click');
                }}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                  soundSettings.sfxEnabled ? 'bg-emerald-600' : 'bg-slate-300'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
                    soundSettings.sfxEnabled ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            <div className="flex items-center gap-2.5">
              <span className="text-[11px] font-bold text-slate-500 shrink-0">음량</span>
              <input
                type="range"
                min={0}
                max={100}
                step={5}
                disabled={!soundSettings.sfxEnabled}
                value={Math.round(soundSettings.sfxVolume * 100)}
                onChange={(e) => {
                  updateSoundSettings({ sfxVolume: Number(e.target.value) / 100 });
                }}
                onMouseUp={() => playSfx('click')}
                onTouchEnd={() => playSfx('click')}
                className="flex-1 accent-emerald-700 disabled:opacity-40"
              />
              <span className="w-8 text-right text-[11px] font-extrabold text-slate-700 tabular-nums">
                {Math.round(soundSettings.sfxVolume * 100)}%
              </span>
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 font-bold text-slate-700">
                <Smartphone className="h-3.5 w-3.5 text-slate-500" />
                <span>진동 (햅틱)</span>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={soundSettings.hapticEnabled}
                onClick={() => {
                  const next = updateSoundSettings({
                    hapticEnabled: !soundSettings.hapticEnabled,
                  });
                  if (next.hapticEnabled) triggerHaptic([35]);
                }}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                  soundSettings.hapticEnabled ? 'bg-emerald-600' : 'bg-slate-300'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
                    soundSettings.hapticEnabled ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>
          </div>

          {/* Export / Import */}
          <div className="rounded-2xl bg-slate-50 p-3.5 border border-slate-200/80 space-y-2.5">
            <div>
              <h3 className="font-extrabold text-slate-800">JSON 백업 / 복원</h3>
              <p className="mt-0.5 text-[11px] text-slate-500">
                경기 기록, 2인 유저, 진행 중 시즌, 명예의 전당을 파일로 저장하거나 복원합니다.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleExport}
                className="flex items-center justify-center gap-1.5 rounded-xl bg-[#0f2942] py-2.5 text-xs font-extrabold text-white active:scale-95 transition"
              >
                <Download className="h-3.5 w-3.5" />
                내보내기
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white py-2.5 text-xs font-extrabold text-slate-800 hover:bg-slate-100 active:scale-95 transition"
              >
                <Upload className="h-3.5 w-3.5" />
                불러오기
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                onChange={handleFileChange}
                className="hidden"
              />
            </div>

            {/* Restore Confirmation Box */}
            {pendingPayload && (
              <div className="rounded-xl border border-amber-300 bg-amber-50 p-3 space-y-2">
                <p className="font-extrabold text-amber-900">
                  백업 파일 확인 완료! 현재 데이터를 덮어쓸까요?
                </p>
                <p className="text-[11px] text-amber-800">
                  경기 기록 {pendingPayload.matchHistory.length}건 · 유저{' '}
                  {pendingPayload.users2P.length}명 · 명예의 전당{' '}
                  {pendingPayload.seasonHallOfFame.length}건
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setPendingPayload(null)}
                    className="rounded-lg bg-white py-1.5 font-bold text-slate-600 border border-slate-300"
                  >
                    취소
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirmRestore}
                    className="rounded-lg bg-amber-600 py-1.5 font-black text-white"
                  >
                    덮어쓰기 복원
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* 2-Step Reset All Data */}
          <div className="rounded-2xl bg-rose-50/70 p-3.5 border border-rose-200 space-y-2">
            <div className="flex items-center gap-1.5 font-extrabold text-rose-800">
              <Trash2 className="h-3.5 w-3.5" />
              <span>전체 데이터 초기화</span>
            </div>

            {resetStep === 0 && (
              <button
                type="button"
                onClick={() => setResetStep(1)}
                className="w-full rounded-xl border border-rose-300 bg-white py-2 text-xs font-extrabold text-rose-700 hover:bg-rose-50 active:scale-95 transition"
              >
                모든 저장 데이터 초기화
              </button>
            )}

            {resetStep === 1 && (
              <div className="space-y-2">
                <p className="text-[11px] font-bold text-rose-700">
                  1단계 확인: 진행 중인 경기, 시즌 리그, 모든 기록과 유저가 삭제됩니다. 계속할까요?
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setResetStep(0)}
                    className="rounded-lg bg-white py-1.5 font-bold text-slate-600 border border-slate-300"
                  >
                    취소
                  </button>
                  <button
                    type="button"
                    onClick={() => setResetStep(2)}
                    className="rounded-lg bg-rose-600 py-1.5 font-black text-white"
                  >
                    네, 계속합니다
                  </button>
                </div>
              </div>
            )}

            {resetStep === 2 && (
              <div className="space-y-2">
                <p className="text-[11px] font-black text-rose-800">
                  2단계 최종 확인: 삭제 후 복구할 수 없습니다. 정말 초기화하시겠습니까?
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setResetStep(0)}
                    className="rounded-lg bg-white py-1.5 font-bold text-slate-600 border border-slate-300"
                  >
                    취소
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirmReset}
                    className="rounded-lg bg-rose-700 py-1.5 font-black text-white"
                  >
                    최종 초기화 실행
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
