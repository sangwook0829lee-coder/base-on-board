import React, { useState } from 'react';
import { GameOverScreen } from './components/GameOverScreen';
import { GameScreen } from './components/GameScreen';
import { RulebookModal } from './components/RulebookModal';
import { SetupScreen } from './components/SetupScreen';
import { KBO_TEAMS } from './engine/gameData';
import { GameConfig } from './engine/types';
import { useGameController } from './hooks/useGameController';

const DEFAULT_CONFIG: GameConfig = {
  innings: 3,
  playerTeamName: KBO_TEAMS[0],
  aiTeamName: KBO_TEAMS[1],
  firstAttack: 'random',
  extraInnings: true,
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
    startNewGame,
    returnToSetup,
    handlePrimaryAction,
    handlePlayHumanCard,
    handleConfirmCardPopup,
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
          onPrimaryAction={handlePrimaryAction}
          onPlayCard={handlePlayHumanCard}
          onConfirmCardPopup={handleConfirmCardPopup}
          onOpenRulebook={() => setRulebookOpen(true)}
        />
      )}

      <RulebookModal open={rulebookOpen} onClose={() => setRulebookOpen(false)} />
    </main>
  );
};

export default App;
