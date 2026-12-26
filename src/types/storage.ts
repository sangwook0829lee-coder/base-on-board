import { CompanionState } from '../engine/companionEngine';
import { Difficulty, GameState, TeamSide } from '../engine/types';

export type MatchModeTag = 'ai_single' | 'ai_league' | 'local_2p';

export interface ActiveGameRecord {
  savedAt: string;
  modeTag: MatchModeTag;
  /** For AI Single & AI League */
  aiGameState?: GameState;
  /** For AI League match linkage */
  leagueMeta?: {
    seasonNumber: number;
    round: number; // 1~18, or 19 for Championship Final
    isFinal: boolean;
  };
  /** For 2P Companion */
  companionState?: CompanionState;
  companionHistory?: CompanionState[];
  users2P?: {
    awayUser: string;
    homeUser: string;
  };
}

export interface MatchRecord {
  id: string;
  playedAt: string; // ISO string
  modeTag: MatchModeTag;
  difficulty: Difficulty;
  innings: number;
  awayTeam: string;
  homeTeam: string;
  /** Only populated for 2P Companion mode */
  awayUser?: string;
  homeUser?: string;
  awayScore: number;
  homeScore: number;
  inningScores: {
    away: (number | null)[];
    home: (number | null)[];
  };
  winner: TeamSide | 'draw';
  walkOff?: boolean;
  leagueInfo?: {
    seasonNumber: number;
    round: number;
    isFinal: boolean;
  };
}

// ==========================================
// AI Season League Types
// ==========================================

export interface LeagueMatch {
  id: string;
  round: number; // 1~18
  awayTeam: string;
  homeTeam: string;
  awayScore: number | null;
  homeScore: number | null;
  completed: boolean;
}

export interface LeagueTeamStanding {
  teamName: string;
  games: number;
  wins: number;
  draws: number;
  losses: number;
  runsScored: number;
  runsAllowed: number;
  runDiff: number;
  winPct: number;
  gamesBehind: number;
  rank: number;
}

export interface ChampionshipFinal {
  awayTeam: string;
  homeTeam: string;
  awayScore: number | null;
  homeScore: number | null;
  winner: string | null;
  completed: boolean;
}

export interface SeasonLeagueState {
  seasonNumber: number;
  startedAt: string;
  userTeam: string;
  innings: 3 | 5 | 7 | 9;
  difficulty: Difficulty;
  challengesPerTeam: number;
  /** 1 ~ 18 */
  currentRound: number;
  /** All 90 regular season matches (18 rounds x 5 matches) */
  schedule: LeagueMatch[];
  status: 'REGULAR' | 'FINAL' | 'COMPLETED';
  finalMatch: ChampionshipFinal | null;
  champion: string | null;
}

export interface HallOfFameEntry {
  id: string;
  seasonNumber: number;
  completedAt: string;
  championTeam: string;
  runnerUpTeam: string;
  userTeam: string;
  userRank: number;
  userRecord: {
    wins: number;
    draws: number;
    losses: number;
    winPct: number;
  };
  hadFinal: boolean;
  difficulty: Difficulty;
  innings: number;
}

export interface FullBackupPayload {
  schemaVersion: 1;
  exportedAt: string;
  activeGame: ActiveGameRecord | null;
  seasonLeague: SeasonLeagueState | null;
  seasonHallOfFame: HallOfFameEntry[];
  matchHistory: MatchRecord[];
  users2P: string[];
}
