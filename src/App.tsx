import React, { useEffect, useRef, useState } from 'react';
import { CompanionGameScreen } from './components/CompanionGameScreen';
import { DataManagementModal } from './components/DataManagementModal';
import { GameOverScreen } from './components/GameOverScreen';
import { GameScreen } from './components/GameScreen';
import { HomeTab } from './components/HomeTab';
import { LeagueTab } from './components/LeagueTab';
import { LobbyShell, LobbyTabKey } from './components/LobbyShell';
import { RecordsTab } from './components/RecordsTab';
import { RulebookModal } from './components/RulebookModal';
import { SetupScreen } from './components/SetupScreen';
import { getDefaultChallenges, KBO_TEAMS } from './engine/gameData';
import { Difficulty, GameConfig, GameMode } from './engine/types';
import { useCompanionController } from './hooks/useCompanionController';
import { useGameController } from './hooks/useGameController';
import {
  ActiveGameRecord,
  FullBackupPayload,
  HallOfFameEntry,
  MatchRecord,
  SeasonLeagueState,
} from './types/storage';
import {
  completeChampionshipFinal,
  completeLeagueRound,
  createNewSeasonLeague,
  getUserMatchForRound,
  simulateAiMatch,
} from './utils/leagueEngine';
import {
  addUser2P,
  appendHallOfFame,
  appendMatchRecord,
  clearAllStorageData,
  deleteMatchRecord,
  deleteUser2P,
  loadActiveGame,
  loadHallOfFame,
  loadMatchHistory,
  loadSeasonLeague,
  loadUsers2P,
  renameUser2P,
  restoreBackupPayload,
  saveActiveGame,
  saveSeasonLeague,
} from './utils/storageManager';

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
  const [lobbyTab, setLobbyTab] = useState<LobbyTabKey>('home');
  const [setupMode, setSetupMode] = useState<GameMode | null>(null);
  const [rulebookOpen, setRulebookOpen] = useState(false);
  const [dataModalOpen, setDataModalOpen] = useState(false);

  // Persistent Storage States
  const [activeGame, setActiveGame] = useState<ActiveGameRecord | null>(() =>
    loadActiveGame()
  );
  const [seasonLeague, setSeasonLeague] = useState<SeasonLeagueState | null>(() =>
    loadSeasonLeague()
  );
  const [hallOfFame, setHallOfFame] = useState<HallOfFameEntry[]>(() =>
    loadHallOfFame()
  );
  const [matchHistory, setMatchHistory] = useState<MatchRecord[]>(() =>
    loadMatchHistory()
  );
  const [users2P, setUsers2P] = useState<string[]>(() => loadUsers2P());

  // Metadata for current live game
  const [currentLeagueMeta, setCurrentLeagueMeta] = useState<
    ActiveGameRecord['leagueMeta'] | null
  >(null);
  const [currentUsers2P, setCurrentUsers2P] = useState<{
    awayUser: string;
    homeUser: string;
  } | null>(null);

  // Guard against double-recording on GAME_OVER
  const gameRecordedRef = useRef(false);

  const {
    gameState,
    rollingDice,
    cardPopup,
    runnerSelectModal,
    challengeModal,
    startNewGame,
    restoreGameState,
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

  // --- Auto-save Active Game & Auto-record on GAME_OVER (AI Single / AI League) ---
  useEffect(() => {
    if (!gameState) return;

    if (gameState.phase !== 'GAME_OVER') {
      gameRecordedRef.current = false;
      const rec: ActiveGameRecord = {
        savedAt: new Date().toISOString(),
        modeTag: currentLeagueMeta ? 'ai_league' : 'ai_single',
        aiGameState: gameState,
        leagueMeta: currentLeagueMeta ?? undefined,
      };
      saveActiveGame(rec);
      setActiveGame(rec);
      return;
    }

    // GAME_OVER! Record once
    if (gameRecordedRef.current) return;
    gameRecordedRef.current = true;

    saveActiveGame(null);
    setActiveGame(null);

    const record: MatchRecord = {
      id: `m_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      playedAt: new Date().toISOString(),
      modeTag: currentLeagueMeta ? 'ai_league' : 'ai_single',
      difficulty: gameState.config.difficulty,
      innings: gameState.config.innings,
      awayTeam: gameState.awayTeamName,
      homeTeam: gameState.homeTeamName,
      awayScore: gameState.awayScore,
      homeScore: gameState.homeScore,
      inningScores: gameState.inningScores,
      winner: gameState.winner ?? 'draw',
      walkOff: gameState.walkOff,
      leagueInfo: currentLeagueMeta ?? undefined,
    };
    setMatchHistory(appendMatchRecord(record));

    // Update AI Season League if this was a league match
    if (currentLeagueMeta && seasonLeague) {
      if (currentLeagueMeta.isFinal) {
        const res = completeChampionshipFinal(
          seasonLeague,
          gameState.awayScore,
          gameState.homeScore
        );
        saveSeasonLeague(res.nextLeague);
        setSeasonLeague(res.nextLeague);
        setHallOfFame(appendHallOfFame(res.hallOfFameEntry));
      } else {
        const res = completeLeagueRound(
          seasonLeague,
          currentLeagueMeta.round,
          gameState.awayScore,
          gameState.homeScore
        );
        saveSeasonLeague(res.nextLeague);
        setSeasonLeague(res.nextLeague);
        if (res.hallOfFameEntry) {
          setHallOfFame(appendHallOfFame(res.hallOfFameEntry));
        }
      }
    }
  }, [gameState, currentLeagueMeta, seasonLeague]);

  // --- Auto-save Active Game & Auto-record on GAME_OVER (2P Companion) ---
  useEffect(() => {
    const cs = companion.companionState;
    if (!cs) return;

    if (cs.step !== 'GAME_OVER') {
      gameRecordedRef.current = false;
      const rec: ActiveGameRecord = {
        savedAt: new Date().toISOString(),
        modeTag: 'local_2p',
        companionState: cs,
        companionHistory: companion.historyStack.slice(-10),
        users2P: currentUsers2P ?? undefined,
      };
      saveActiveGame(rec);
      setActiveGame(rec);
      return;
    }

    if (gameRecordedRef.current) return;
    gameRecordedRef.current = true;

    saveActiveGame(null);
    setActiveGame(null);

    const g = cs.game;
    const p1IsAway = g.awayTeamName === g.config.playerTeamName;
    const resolvedAwayUser = currentUsers2P
      ? p1IsAway
        ? currentUsers2P.awayUser
        : currentUsers2P.homeUser
      : undefined;
    const resolvedHomeUser = currentUsers2P
      ? p1IsAway
        ? currentUsers2P.homeUser
        : currentUsers2P.awayUser
      : undefined;

    const record: MatchRecord = {
      id: `m_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      playedAt: new Date().toISOString(),
      modeTag: 'local_2p',
      difficulty: g.config.difficulty,
      innings: g.config.innings,
      awayTeam: g.awayTeamName,
      homeTeam: g.homeTeamName,
      awayUser: resolvedAwayUser,
      homeUser: resolvedHomeUser,
      awayScore: g.awayScore,
      homeScore: g.homeScore,
      inningScores: g.inningScores,
      winner: g.winner ?? 'draw',
      walkOff: g.walkOff,
    };
    setMatchHistory(appendMatchRecord(record));
  }, [companion.companionState, companion.historyStack, currentUsers2P]);

  // --- Launch Handlers ---
  const handleStartFromSetup = (
    config: GameConfig,
    usersSel?: { awayUser: string; homeUser: string }
  ) => {
    setLastConfig(config);
    setSetupMode(null);
    setCurrentLeagueMeta(null);
    gameRecordedRef.current = false;

    if (config.mode === 'local_2p') {
      returnToSetup();
      // Store as { awayUser: 1P user, homeUser: 2P user } and match by actual team name on record save
      setCurrentUsers2P(usersSel ?? null);
      companion.startCompanionGame(config);
    } else {
      setCurrentUsers2P(null);
      companion.exitCompanionGame();
      startNewGame(config);
    }
  };

  const handleResumeActiveGame = () => {
    if (!activeGame) return;
    setSetupMode(null);
    gameRecordedRef.current = false;
    if (activeGame.modeTag === 'local_2p' && activeGame.companionState) {
      returnToSetup();
      setCurrentLeagueMeta(null);
      setCurrentUsers2P(activeGame.users2P ?? null);
      companion.restoreCompanionGame(
        activeGame.companionState,
        activeGame.companionHistory ?? []
      );
    } else if (activeGame.aiGameState) {
      companion.exitCompanionGame();
      setCurrentUsers2P(null);
      setCurrentLeagueMeta(activeGame.leagueMeta ?? null);
      restoreGameState(activeGame.aiGameState);
    }
  };

  const handleAbandonActiveGame = () => {
    saveActiveGame(null);
    setActiveGame(null);
  };

  const handleReturnToLobby = () => {
    const wasLeague = Boolean(currentLeagueMeta);
    returnToSetup();
    companion.exitCompanionGame();
    setCurrentLeagueMeta(null);
    setCurrentUsers2P(null);
    setSetupMode(null);
    setLobbyTab(wasLeague ? 'league' : 'home');
  };

  const handleReplay = () => {
    if (currentLeagueMeta) {
      // For league matches, "다시하기" returns cleanly to the League tab for the next round
      handleReturnToLobby();
      return;
    }
    gameRecordedRef.current = false;
    if (lastConfig.mode === 'local_2p') {
      companion.startCompanionGame(lastConfig);
    } else {
      startNewGame(lastConfig);
    }
  };

  // --- League Handlers ---
  const nextSeasonNumber =
    (hallOfFame.reduce((max, h) => Math.max(max, h.seasonNumber), 0) || 0) + 1;

  const handleCreateSeason = (params: {
    userTeam: string;
    innings: 3 | 5 | 7 | 9;
    difficulty: Difficulty;
    challengesPerTeam: number;
  }) => {
    const created = createNewSeasonLeague({
      seasonNumber: nextSeasonNumber,
      ...params,
    });
    saveSeasonLeague(created);
    setSeasonLeague(created);
  };

  const handleStartNextLeagueMatch = () => {
    if (!seasonLeague) return;
    gameRecordedRef.current = false;
    companion.exitCompanionGame();
    setCurrentUsers2P(null);

    if (seasonLeague.status === 'FINAL' && seasonLeague.finalMatch) {
      const fm = seasonLeague.finalMatch;
      const userIsAway = fm.awayTeam === seasonLeague.userTeam;
      const opponent = userIsAway ? fm.homeTeam : fm.awayTeam;
      const cfg: GameConfig = {
        innings: seasonLeague.innings,
        playerTeamName: seasonLeague.userTeam,
        aiTeamName: opponent,
        firstAttack: userIsAway ? 'first' : 'second',
        extraInnings: true, // Championship Final must decide a winner!
        challengesPerTeam: seasonLeague.challengesPerTeam,
        mode: 'vs_ai',
        difficulty: seasonLeague.difficulty,
      };
      setCurrentLeagueMeta({
        seasonNumber: seasonLeague.seasonNumber,
        round: 19,
        isFinal: true,
      });
      setLastConfig(cfg);
      startNewGame(cfg);
      return;
    }

    const match = getUserMatchForRound(seasonLeague, seasonLeague.currentRound);
    if (!match) return;
    const userIsAway = match.awayTeam === seasonLeague.userTeam;
    const opponent = userIsAway ? match.homeTeam : match.awayTeam;

    const cfg: GameConfig = {
      innings: seasonLeague.innings,
      playerTeamName: seasonLeague.userTeam,
      aiTeamName: opponent,
      firstAttack: userIsAway ? 'first' : 'second',
      extraInnings: false, // Regular season allows draws!
      challengesPerTeam: seasonLeague.challengesPerTeam,
      mode: 'vs_ai',
      difficulty: seasonLeague.difficulty,
    };
    setCurrentLeagueMeta({
      seasonNumber: seasonLeague.seasonNumber,
      round: seasonLeague.currentRound,
      isFinal: false,
    });
    setLastConfig(cfg);
    startNewGame(cfg);
  };

  const handleSimulateAiFinal = () => {
    if (!seasonLeague || seasonLeague.status !== 'FINAL' || !seasonLeague.finalMatch) {
      return;
    }
    const sim = simulateAiMatch(seasonLeague.innings, false);
    const res = completeChampionshipFinal(seasonLeague, sim.awayScore, sim.homeScore);
    saveSeasonLeague(res.nextLeague);
    setSeasonLeague(res.nextLeague);
    setHallOfFame(appendHallOfFame(res.hallOfFameEntry));
  };

  const handleAbandonSeason = () => {
    saveSeasonLeague(null);
    setSeasonLeague(null);
    if (activeGame?.modeTag === 'ai_league') {
      saveActiveGame(null);
      setActiveGame(null);
    }
  };

  // --- Data Management Handlers ---
  const handleRestoreBackup = (payload: FullBackupPayload) => {
    restoreBackupPayload(payload);
    setActiveGame(payload.activeGame);
    setSeasonLeague(payload.seasonLeague);
    setHallOfFame(payload.seasonHallOfFame);
    setMatchHistory(payload.matchHistory);
    setUsers2P(payload.users2P);
  };

  const handleClearAllData = () => {
    clearAllStorageData();
    setActiveGame(null);
    setSeasonLeague(null);
    setHallOfFame([]);
    setMatchHistory([]);
    setUsers2P([]);
  };

  // --- Render ---
  return (
    <main className="max-w-[430px] mx-auto h-[100dvh] flex flex-col overflow-hidden bg-slate-50 shadow-2xl relative">
      {companion.companionState ? (
        companion.companionState.step === 'GAME_OVER' ? (
          <GameOverScreen
            state={companion.companionState.game}
            onReplay={handleReplay}
            onReturnToSetup={handleReturnToLobby}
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
            onReturnToLobby={handleReturnToLobby}
          />
        )
      ) : gameState ? (
        gameState.phase === 'GAME_OVER' ? (
          <GameOverScreen
            state={gameState}
            onReplay={handleReplay}
            onReturnToSetup={handleReturnToLobby}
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
            onReturnToLobby={handleReturnToLobby}
          />
        )
      ) : setupMode ? (
        <SetupScreen
          initialConfig={{ ...lastConfig, mode: setupMode }}
          users2P={users2P}
          onAddUser2P={(name) => setUsers2P(addUser2P(name))}
          onStart={handleStartFromSetup}
          onBack={() => setSetupMode(null)}
          onOpenRulebook={() => setRulebookOpen(true)}
        />
      ) : (
        <LobbyShell
          activeTab={lobbyTab}
          hideHeader={lobbyTab === 'league'}
          onChangeTab={setLobbyTab}
          onOpenRulebook={() => setRulebookOpen(true)}
          onOpenDataModal={() => setDataModalOpen(true)}
        >
          {lobbyTab === 'home' && (
            <HomeTab
              activeGame={activeGame}
              seasonLeague={seasonLeague}
              onResumeGame={handleResumeActiveGame}
              onAbandonActiveGame={handleAbandonActiveGame}
              onOpenAiSingleSetup={() => setSetupMode('vs_ai')}
              onGoToLeagueTab={() => setLobbyTab('league')}
              onOpen2PSetup={() => setSetupMode('local_2p')}
            />
          )}
          {lobbyTab === 'league' && (
            <LeagueTab
              league={seasonLeague}
              nextSeasonNumber={nextSeasonNumber}
              onCreateSeason={handleCreateSeason}
              onStartNextLeagueMatch={handleStartNextLeagueMatch}
              onSimulateAiFinal={handleSimulateAiFinal}
              onAbandonSeason={handleAbandonSeason}
              onGoHome={() => setLobbyTab('home')}
              onOpenRulebook={() => setRulebookOpen(true)}
            />
          )}
          {lobbyTab === 'records' && (
            <RecordsTab
              matchHistory={matchHistory}
              users2P={users2P}
              hallOfFame={hallOfFame}
              onDeleteMatch={(id) => setMatchHistory(deleteMatchRecord(id))}
              onRenameUser={(oldName, newName) =>
                setUsers2P(renameUser2P(oldName, newName))
              }
              onDeleteUser={(name) => setUsers2P(deleteUser2P(name))}
            />
          )}
        </LobbyShell>
      )}

      <RulebookModal open={rulebookOpen} onClose={() => setRulebookOpen(false)} />
      <DataManagementModal
        open={dataModalOpen}
        onClose={() => setDataModalOpen(false)}
        onRestoreBackup={handleRestoreBackup}
        onClearAllData={handleClearAllData}
      />
    </main>
  );
};

export default App;
