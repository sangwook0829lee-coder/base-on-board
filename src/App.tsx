import React, { useState } from 'react';
import { GameOverScreen } from './components/GameOverScreen';
import { GameScreen } from './components/GameScreen';
import { RulebookModal } from './components/RulebookModal';
import { SetupScreen } from './components/SetupScreen';
import { getDefaultChallenges, KBO_TEAMS } from './engine/gameData';
import { GameConfig } from './engine/types';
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

  const handleStart = (config: GameConfig) => {
    setLastConfig(config);
    startNewGame(config);
  };

  return (
    <main className="max-w-[430px] mx-auto h-[100dvh] flex flex-col overflow-hidden bg-slate-50 shadow-2xl relative">
      {!gameState ? (
        <SetupScreen
          initialConfig={lastConfig}
          onStart={handleStart}
          onOpenRulebook={() => setRulebookOpen(true)}
        />
      ) : gameState.phase === 'GAME_OVER' ? (
        <GameOverScreen
          state={gameState}
          onReplay={() => startNewGame(lastConfig)}
          onReturnToSetup={returnToSetup}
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
