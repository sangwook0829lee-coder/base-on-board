import React from 'react';
import { ArrowRight, Dices } from 'lucide-react';
import {
  getHumanRole,
  getPlayableCards,
  isHumanTurn,
} from '../engine/baseballEngine';
import { DiceKind, GameState } from '../engine/types';
import { CardActivationPopupState } from '../hooks/useGameController';

interface ActionPanelProps {
  state: GameState;
  rollingDice: DiceKind | null;
  cardPopup: CardActivationPopupState | null;
  onPrimaryAction: () => void;
}

export const ActionPanel: React.FC<ActionPanelProps> = ({
  state,
  rollingDice,
  cardPopup,
  onPrimaryAction,
}) => {
  const humanTurn = isHumanTurn(state);
  const humanRole = getHumanRole(state);
  const playableCount = getPlayableCards(state, humanRole).length;
  const busy = Boolean(rollingDice || cardPopup);

  let prompt = '상대 팀의 행동을 기다리는 중...';
  let buttonLabel = '진행 대기 중';
  let buttonStyle = 'bg-slate-200 text-slate-500 cursor-not-allowed';
  let buttonEnabled = false;
  let isDiceAction = false;

  if (state.phase === 'HALF_INNING_OVER') {
    prompt = '3아웃! 판정을 확인한 뒤 공수 교대를 진행하세요.';
    buttonLabel = '공수 교대 (다음 이닝)';
    buttonStyle =
      'bg-[#0f2942] text-white shadow-md shadow-slate-900/20 hover:bg-[#163a5c] active:scale-[0.98]';
    buttonEnabled = true;
  } else if (cardPopup) {
    prompt = `${cardPopup.teamName}이(가) ${cardPopup.card.name} 카드를 발동했습니다!`;
    buttonLabel = '카드 확인 중...';
  } else if (rollingDice) {
    const diceName =
      rollingDice === 'pitch' ? '투구' : rollingDice === 'bat' ? '타격' : '안타';
    prompt = `${diceName} 주사위가 구르고 있습니다...`;
    buttonLabel = `${diceName} 주사위 굴리는 중...`;
  } else if (humanTurn) {
    switch (state.phase) {
      case 'AWAIT_PITCH':
        prompt = '내 수비 차례입니다. 흰색 투구 주사위를 굴려주세요!';
        buttonLabel = '투구하기';
        buttonStyle =
          'bg-[#0f2942] text-white shadow-md shadow-slate-900/20 hover:bg-[#163a5c] active:scale-[0.98]';
        buttonEnabled = true;
        isDiceAction = true;
        break;

      case 'AWAIT_BAT':
        prompt = '컨택트 성공! 노란색 타격 주사위를 굴려주세요!';
        buttonLabel = '타격하기';
        buttonStyle =
          'bg-amber-500 text-slate-950 shadow-md shadow-amber-900/20 hover:bg-amber-400 active:scale-[0.98]';
        buttonEnabled = true;
        isDiceAction = true;
        break;

      case 'AWAIT_HIT':
        prompt = '안타! 파란색 안타 주사위를 굴려 진루를 결정하세요!';
        buttonLabel = '안타 주사위';
        buttonStyle =
          'bg-sky-600 text-white shadow-md shadow-sky-900/20 hover:bg-sky-700 active:scale-[0.98]';
        buttonEnabled = true;
        isDiceAction = true;
        break;

      case 'PRE_PITCH_DEFENSE':
        prompt =
          playableCount > 0
            ? '견제 카드를 사용하거나 바로 투구하세요!'
            : '투구할 준비가 되었습니다.';
        buttonLabel = '투구하기';
        buttonStyle =
          'bg-[#0f2942] text-white shadow-md shadow-slate-900/20 hover:bg-[#163a5c] active:scale-[0.98]';
        buttonEnabled = true;
        isDiceAction = true;
        break;

      case 'PRE_PITCH_OFFENSE':
        prompt = '투구 전 공격 카드(도루/보크)를 사용하거나 패스하세요.';
        buttonLabel = '패스하고 진행';
        buttonStyle =
          'bg-emerald-700 text-white shadow-md shadow-emerald-900/20 hover:bg-emerald-800 active:scale-[0.98]';
        buttonEnabled = true;
        break;

      case 'POST_PITCH_OFFENSE':
        prompt = '투구 결과에 공격 카드(HBP/WP)를 사용하거나 패스하세요.';
        buttonLabel = '패스하고 진행';
        buttonStyle =
          'bg-emerald-700 text-white shadow-md shadow-emerald-900/20 hover:bg-emerald-800 active:scale-[0.98]';
        buttonEnabled = true;
        break;

      case 'POST_BAT_DEFENSE':
        prompt = '땅볼 타구! 병살타(GDP) 카드를 사용하거나 패스하세요.';
        buttonLabel = '패스하고 진행';
        buttonStyle =
          'bg-[#0f2942] text-white shadow-md shadow-slate-900/20 hover:bg-[#163a5c] active:scale-[0.98]';
        buttonEnabled = true;
        break;

      case 'COUNTER_STEAL':
        prompt = '상대가 도루를 시도했습니다! 저지 카드로 막거나 패스하세요.';
        buttonLabel = '패스하고 진행';
        buttonStyle =
          'bg-rose-600 text-white shadow-md shadow-rose-900/20 hover:bg-rose-700 active:scale-[0.98]';
        buttonEnabled = true;
        break;

      case 'COUNTER_PICKOFF':
        prompt = '상대가 견제를 시도했습니다! 견제 악송구(POE)로 반격하거나 패스하세요.';
        buttonLabel = '패스하고 진행';
        buttonStyle =
          'bg-rose-600 text-white shadow-md shadow-rose-900/20 hover:bg-rose-700 active:scale-[0.98]';
        buttonEnabled = true;
        break;
    }
  } else {
    // AI's turn: user taps to roll AI's dice so every pitch/bat/hit judgment is clearly visible
    if (state.phase === 'AWAIT_PITCH') {
      prompt = '나의 타석입니다. 버튼을 눌러 투구 주사위를 굴리세요!';
      buttonLabel = '나의 타석 진행';
      buttonStyle =
        'bg-emerald-700 text-white shadow-md shadow-emerald-900/20 hover:bg-emerald-800 active:scale-[0.98]';
      buttonEnabled = true;
      isDiceAction = true;
    } else if (state.phase === 'AWAIT_BAT') {
      prompt = '컨택트! 버튼을 눌러 상대 타격 주사위를 확인하세요!';
      buttonLabel = '상대 타격 진행';
      buttonStyle =
        'bg-amber-500 text-slate-950 shadow-md shadow-amber-900/20 hover:bg-amber-400 active:scale-[0.98]';
      buttonEnabled = true;
      isDiceAction = true;
    } else if (state.phase === 'AWAIT_HIT') {
      prompt = '상대 안타! 버튼을 눌러 안타 주사위를 확인하세요!';
      buttonLabel = '상대 안타 주사위';
      buttonStyle =
        'bg-sky-600 text-white shadow-md shadow-sky-900/20 hover:bg-sky-700 active:scale-[0.98]';
      buttonEnabled = true;
      isDiceAction = true;
    } else {
      prompt = 'AI가 상황을 판단하고 있습니다...';
      buttonLabel = 'AI 진행 중...';
    }
  }

  return (
    <div className="flex h-[15%] min-h-[82px] w-full flex-col justify-center gap-1.5 bg-white px-4 py-2 border-b border-slate-200/80 shrink-0">
      <p className="truncate text-center text-[11px] font-bold text-slate-600">{prompt}</p>
      <button
        type="button"
        disabled={!buttonEnabled || busy}
        onClick={onPrimaryAction}
        className={`flex w-full items-center justify-center gap-2 rounded-2xl py-3 text-sm font-black tracking-tight transition ${buttonStyle}`}
      >
        {isDiceAction ? (
          <Dices className="h-4.5 w-4.5" />
        ) : buttonEnabled ? (
          <ArrowRight className="h-4 w-4" />
        ) : null}
        <span>{buttonLabel}</span>
      </button>
    </div>
  );
};
