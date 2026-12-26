import { KBO_TEAMS } from '../engine/gameData';
import { Difficulty } from '../engine/types';
import {
  HallOfFameEntry,
  LeagueMatch,
  LeagueTeamStanding,
  SeasonLeagueState,
} from '../types/storage';

// ==========================================
// 1. 10-Team 18-Round Double Round-Robin Schedule (Berger Algorithm)
// ==========================================

export function generate18RoundSchedule(): LeagueMatch[] {
  const teams = [...KBO_TEAMS];
  // Shuffle teams slightly for varied season order
  for (let i = teams.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [teams[i], teams[j]] = [teams[j], teams[i]];
  }

  const n = teams.length; // 10
  const halfRounds = n - 1; // 9
  const fixed = teams[0];
  const rotating = teams.slice(1); // 9 teams

  const firstHalf: LeagueMatch[] = [];

  for (let r = 0; r < halfRounds; r++) {
    const roundNum = r + 1;
    const roundPairs: [string, string][] = [];

    // Pair fixed team with rotating[0], alternating home/away each round
    if (r % 2 === 0) {
      roundPairs.push([fixed, rotating[0]]);
    } else {
      roundPairs.push([rotating[0], fixed]);
    }

    // Pair remaining teams
    for (let i = 1; i < n / 2; i++) {
      const t1 = rotating[i];
      const t2 = rotating[rotating.length - i];
      if ((r + i) % 2 === 0) {
        roundPairs.push([t1, t2]);
      } else {
        roundPairs.push([t2, t1]);
      }
    }

    roundPairs.forEach(([awayTeam, homeTeam], idx) => {
      firstHalf.push({
        id: `r${roundNum}_m${idx + 1}`,
        round: roundNum,
        awayTeam,
        homeTeam,
        awayScore: null,
        homeScore: null,
        completed: false,
      });
    });

    // Rotate clockwise
    const last = rotating.pop()!;
    rotating.unshift(last);
  }

  // Second half (Rounds 10~18): mirror away & home so every pair plays 1 Away + 1 Home
  const secondHalf: LeagueMatch[] = firstHalf.map((m, idx) => ({
    id: `r${m.round + halfRounds}_m${(idx % 5) + 1}`,
    round: m.round + halfRounds,
    awayTeam: m.homeTeam,
    homeTeam: m.awayTeam,
    awayScore: null,
    homeScore: null,
    completed: false,
  }));

  return [...firstHalf, ...secondHalf];
}

export function createNewSeasonLeague(params: {
  seasonNumber: number;
  userTeam: string;
  innings: 3 | 5 | 7 | 9;
  difficulty: Difficulty;
  challengesPerTeam: number;
}): SeasonLeagueState {
  return {
    seasonNumber: params.seasonNumber,
    startedAt: new Date().toISOString(),
    userTeam: params.userTeam,
    innings: params.innings,
    difficulty: params.difficulty,
    challengesPerTeam: params.challengesPerTeam,
    currentRound: 1,
    schedule: generate18RoundSchedule(),
    status: 'REGULAR',
    finalMatch: null,
    champion: null,
  };
}

// ==========================================
// 2. Realistic Baseball Score Simulation (AI vs AI)
// ==========================================

function simulateTeamRuns(innings: number): number {
  let runs = 0;
  for (let i = 0; i < innings; i++) {
    const r = Math.random();
    if (r < 0.68) runs += 0;
    else if (r < 0.86) runs += 1;
    else if (r < 0.95) runs += 2;
    else if (r < 0.985) runs += 3;
    else runs += 4;
  }
  return runs;
}

export function simulateAiMatch(
  innings: number,
  allowDraw: boolean
): { awayScore: number; homeScore: number } {
  let awayScore = simulateTeamRuns(innings);
  let homeScore = simulateTeamRuns(innings);

  if (!allowDraw && awayScore === homeScore) {
    // Extra innings until decisive
    while (awayScore === homeScore) {
      awayScore += simulateTeamRuns(1);
      homeScore += simulateTeamRuns(1);
    }
  }
  return { awayScore, homeScore };
}

// ==========================================
// 3. KBO Standings Calculation
// ==========================================

export function computeKboStandings(league: SeasonLeagueState): LeagueTeamStanding[] {
  const map = new Map<
    string,
    {
      teamName: string;
      games: number;
      wins: number;
      draws: number;
      losses: number;
      runsScored: number;
      runsAllowed: number;
    }
  >();

  for (const name of KBO_TEAMS) {
    map.set(name, {
      teamName: name,
      games: 0,
      wins: 0,
      draws: 0,
      losses: 0,
      runsScored: 0,
      runsAllowed: 0,
    });
  }

  for (const m of league.schedule) {
    if (!m.completed || m.awayScore === null || m.homeScore === null) continue;
    const away = map.get(m.awayTeam);
    const home = map.get(m.homeTeam);
    if (!away || !home) continue;

    away.games += 1;
    home.games += 1;
    away.runsScored += m.awayScore;
    away.runsAllowed += m.homeScore;
    home.runsScored += m.homeScore;
    home.runsAllowed += m.awayScore;

    if (m.awayScore > m.homeScore) {
      away.wins += 1;
      home.losses += 1;
    } else if (m.homeScore > m.awayScore) {
      home.wins += 1;
      away.losses += 1;
    } else {
      away.draws += 1;
      home.draws += 1;
    }
  }

  const list: LeagueTeamStanding[] = Array.from(map.values()).map((t) => {
    const decided = t.wins + t.losses;
    const winPct = decided === 0 ? 0 : t.wins / decided;
    return {
      ...t,
      runDiff: t.runsScored - t.runsAllowed,
      winPct,
      gamesBehind: 0,
      rank: 1,
    };
  });

  // Sort: 1) WinPct -> 2) Wins -> 3) RunDiff -> 4) RunsScored
  list.sort((a, b) => {
    if (Math.abs(b.winPct - a.winPct) > 1e-9) return b.winPct - a.winPct;
    if (b.wins !== a.wins) return b.wins - a.wins;
    if (b.runDiff !== a.runDiff) return b.runDiff - a.runDiff;
    if (b.runsScored !== a.runsScored) return b.runsScored - a.runsScored;
    return a.teamName.localeCompare(b.teamName);
  });

  const leader = list[0];
  return list.map((t, idx) => {
    const gb =
      idx === 0
        ? 0
        : ((leader.wins - t.wins) + (t.losses - leader.losses)) / 2;
    return {
      ...t,
      gamesBehind: Math.max(0, gb),
      rank: idx + 1,
    };
  });
}

// ==========================================
// 4. Round Completion & Championship Final Logic
// ==========================================

export function getUserMatchForRound(
  league: SeasonLeagueState,
  round: number
): LeagueMatch | undefined {
  return league.schedule.find(
    (m) =>
      m.round === round &&
      (m.awayTeam === league.userTeam || m.homeTeam === league.userTeam)
  );
}

export function getOtherMatchesForRound(
  league: SeasonLeagueState,
  round: number
): LeagueMatch[] {
  return league.schedule.filter(
    (m) =>
      m.round === round &&
      m.awayTeam !== league.userTeam &&
      m.homeTeam !== league.userTeam
  );
}

/**
 * Record user's round result + simultaneously simulate the other 4 AI vs AI matches in that round.
 * If Round 18 completes, checks for 1st-place winPct tie -> enters FINAL or completes season!
 */
export function completeLeagueRound(
  league: SeasonLeagueState,
  round: number,
  userAwayScore: number,
  userHomeScore: number
): {
  nextLeague: SeasonLeagueState;
  hallOfFameEntry: HallOfFameEntry | null;
} {
  const nextSchedule = league.schedule.map((m) => {
    if (m.round !== round) return m;
    const isUserMatch =
      m.awayTeam === league.userTeam || m.homeTeam === league.userTeam;
    if (isUserMatch) {
      return {
        ...m,
        awayScore: userAwayScore,
        homeScore: userHomeScore,
        completed: true,
      };
    }
    const sim = simulateAiMatch(league.innings, true);
    return {
      ...m,
      awayScore: sim.awayScore,
      homeScore: sim.homeScore,
      completed: true,
    };
  });

  const updated: SeasonLeagueState = {
    ...league,
    schedule: nextSchedule,
    currentRound: Math.min(18, round + 1),
  };

  if (round < 18) {
    return { nextLeague: updated, hallOfFameEntry: null };
  }

  // Regular season finished (18 rounds)! Check 1st vs 2nd winPct tie
  const standings = computeKboStandings(updated);
  const topWinPct = standings[0].winPct;
  const tiedTop = standings.filter((t) => Math.abs(t.winPct - topWinPct) < 1e-9);

  if (tiedTop.length >= 2) {
    // Top 2 by runDiff -> runsScored advance to Championship Final (1-game extra-innings decisive)
    const finalists = [...tiedTop].sort((a, b) => {
      if (b.runDiff !== a.runDiff) return b.runDiff - a.runDiff;
      return b.runsScored - a.runsScored;
    });
    const seed1 = finalists[0];
    const seed2 = finalists[1];

    return {
      nextLeague: {
        ...updated,
        status: 'FINAL',
        finalMatch: {
          awayTeam: seed2.teamName,
          homeTeam: seed1.teamName,
          awayScore: null,
          homeScore: null,
          winner: null,
          completed: false,
        },
      },
      hallOfFameEntry: null,
    };
  }

  // Clear sole champion!
  const champion = standings[0].teamName;
  const runnerUp = standings[1].teamName;
  const completedLeague: SeasonLeagueState = {
    ...updated,
    status: 'COMPLETED',
    champion,
  };

  return {
    nextLeague: completedLeague,
    hallOfFameEntry: buildHallOfFameEntry(completedLeague, standings, champion, runnerUp, false),
  };
}

export function completeChampionshipFinal(
  league: SeasonLeagueState,
  awayScore: number,
  homeScore: number
): {
  nextLeague: SeasonLeagueState;
  hallOfFameEntry: HallOfFameEntry;
} {
  const fm = league.finalMatch!;
  const champion = awayScore > homeScore ? fm.awayTeam : fm.homeTeam;
  const runnerUp = awayScore > homeScore ? fm.homeTeam : fm.awayTeam;

  const standings = computeKboStandings(league);
  const completedLeague: SeasonLeagueState = {
    ...league,
    status: 'COMPLETED',
    champion,
    finalMatch: {
      ...fm,
      awayScore,
      homeScore,
      winner: champion,
      completed: true,
    },
  };

  return {
    nextLeague: completedLeague,
    hallOfFameEntry: buildHallOfFameEntry(completedLeague, standings, champion, runnerUp, true),
  };
}

function buildHallOfFameEntry(
  league: SeasonLeagueState,
  standings: LeagueTeamStanding[],
  championTeam: string,
  runnerUpTeam: string,
  hadFinal: boolean
): HallOfFameEntry {
  const userStanding = standings.find((s) => s.teamName === league.userTeam) ?? standings[0];
  return {
    id: `hof_${league.seasonNumber}_${Date.now()}`,
    seasonNumber: league.seasonNumber,
    completedAt: new Date().toISOString(),
    championTeam,
    runnerUpTeam,
    userTeam: league.userTeam,
    userRank:
      championTeam === league.userTeam
        ? 1
        : runnerUpTeam === league.userTeam && hadFinal
        ? 2
        : userStanding.rank,
    userRecord: {
      wins: userStanding.wins,
      draws: userStanding.draws,
      losses: userStanding.losses,
      winPct: userStanding.winPct,
    },
    hadFinal,
    difficulty: league.difficulty,
    innings: league.innings,
  };
}
