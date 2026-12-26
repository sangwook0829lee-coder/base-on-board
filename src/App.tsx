import React, { useState } from 'react';
import { CompanionGameScreen } from './components/CompanionGameScreen';
import { GameOverScreen } from './components/GameOverScreen';
import { GameScreen } from './components/GameScreen';
import { RulebookModal } from './components/RulebookModal';
import { SetupScreen } from './components/SetupScreen';
import { getDefaultChallenges, KBO_TEAMS } from './engine/gameData';
import { GameConfig } from './engine/types';
import { useCompanionController } from './hooks/useCompanionController';
import { useGameController } from './hooks/useGameController';

const DEFAULT_CONFIG: GameConfig = {
  innings: 3,
  playerTeamName: KBO_TEAMS[0],
  aiTeamName: KBO_TEAMS[1],
  firstAttack: 'random',
  extraInnings: true,
  challengesPerTeam: getDefaultChallenges(3),
  mode: 'vs_ai',
  difficulty: 'lite',
};

export const App: React.FC = () => {
  const [lastConfig, setLastConfig] = useState<GameConfig>(DEFAULT_CONFIG);
  const [rulebookOpen, setRulebookOpen] = useState(false);

  const {
    gameState,
    rollingDice,
    cardPopup,
    runnerSelectModal,
    challengeModal,
    startNewGame,
    returnToSetup,
    handlePrimaryAction,
    handleDeclareInfieldFly,
    handlePlayHumanCard,
    handleConfirmCardPopup,
    handleSelectRunner,
    handleRequestChallenge,
    handleConfirmChallengeModal,
  } = useGameController();

  const companion = useCompanionController();

  const handleStart = (config: GameConfig) => {
    setLastConfig(config);
    if (config.mode === 'local_2p') {
      returnToSetup();
      companion.startCompanionGame(config);
    } else {
      companion.exitCompanionGame();
      startNewGame(config);
    }
  };

  const handleReturnToSetup = () => {
    returnToSetup();
    companion.exitCompanionGame();
  };

  const handleReplay = () => {
    if (lastConfig.mode === 'local_2p') {
      companion.startCompanionGame(lastConfig);
    } else {
      startNewGame(lastConfig);
    }
  };

  return (
    <main className="max-w-[430px] mx-auto h-[100dvh] flex flex-col overflow-hidden bg-slate-50 shadow-2xl relative">
      {companion.companionState ? (
        companion.companionState.step === 'GAME_OVER' ? (
          <GameOverScreen
            state={companion.companionState.game}
            onReplay={handleReplay}
            onReturnToSetup={handleReturnToSetup}
          />
        ) : (
          <CompanionGameScreen
            state={companion.companionState}
            canUndo={companion.canUndo}
            manualChallengeModal={companion.manualChallengeModal}
            onUndo={companion.handleUndo}
            onPitchInput={companion.handlePitchInput}
            onBatInput={companion.handleBatInput}
            onHitInput={companion.handleHitInput}
            onCardInput={companion.handleCardInput}
            onCounterChoice={companion.handleCounterChoice}
            onRunnerSelect={companion.handleRunnerSelect}
            onDeclareIfl={companion.handleDeclareIfl}
            onConfirmPlay={companion.handleConfirmPlay}
            onNextHalfInning={companion.handleNextHalfInning}
            onOpenManualChallenge={companion.handleOpenManualChallenge}
            onSelectChallengeTeam={companion.handleSelectChallengeTeam}
            onSubmitManualChallenge={companion.handleSubmitManualChallenge}
            onCloseManualChallenge={companion.handleCloseManualChallenge}
            onOpenRulebook={() => setRulebookOpen(true)}
          />
        )
      ) : !gameState ? (
        <SetupScreen
          initialConfig={lastConfig}
          onStart={handleStart}
          onOpenRulebook={() => setRulebookOpen(true)}
        />
      ) : gameState.phase === 'GAME_OVER' ? (
        <GameOverScreen
          state={gameState}
          onReplay={handleReplay}
          onReturnToSetup={handleReturnToSetup}
        />
      ) : (
        <GameScreen
          state={gameState}
          rollingDice={rollingDice}
          cardPopup={cardPopup}
          runnerSelectModal={runnerSelectModal}
          challengeModal={challengeModal}
          onPrimaryAction={handlePrimaryAction}
          onDeclareInfieldFly={handleDeclareInfieldFly}
          onPlayCard={handlePlayHumanCard}
          onConfirmCardPopup={handleConfirmCardPopup}
          onSelectRunner={handleSelectRunner}
          onRequestChallenge={handleRequestChallenge}
          onConfirmChallengeModal={handleConfirmChallengeModal}
          onOpenRulebook={() => setRulebookOpen(true)}
        />
      )}

      <RulebookModal open={rulebookOpen} onClose={() => setRulebookOpen(false)} />
    </main>
  );
};

export default App;
