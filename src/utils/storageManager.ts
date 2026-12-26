import {
  ActiveGameRecord,
  FullBackupPayload,
  HallOfFameEntry,
  MatchRecord,
  SeasonLeagueState,
} from '../types/storage';

const KEYS = {
  activeGame: 'bob_active_game',
  seasonLeague: 'bob_season_league',
  seasonHallOfFame: 'bob_season_hof',
  matchHistory: 'bob_match_history',
  users2P: 'bob_users_2p',
} as const;

function safeRead<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWrite<T>(key: string, value: T | null): void {
  try {
    if (value === null) {
      window.localStorage.removeItem(key);
    } else {
      window.localStorage.setItem(key, JSON.stringify(value));
    }
  } catch {
    // Ignore storage quota errors gracefully
  }
}

// --- Active Game ---
export function loadActiveGame(): ActiveGameRecord | null {
  return safeRead<ActiveGameRecord | null>(KEYS.activeGame, null);
}

export function saveActiveGame(record: ActiveGameRecord | null): void {
  safeWrite(KEYS.activeGame, record);
}

// --- Season League ---
export function loadSeasonLeague(): SeasonLeagueState | null {
  return safeRead<SeasonLeagueState | null>(KEYS.seasonLeague, null);
}

export function saveSeasonLeague(league: SeasonLeagueState | null): void {
  safeWrite(KEYS.seasonLeague, league);
}

// --- Season Hall of Fame ---
export function loadHallOfFame(): HallOfFameEntry[] {
  return safeRead<HallOfFameEntry[]>(KEYS.seasonHallOfFame, []);
}

export function saveHallOfFame(entries: HallOfFameEntry[]): void {
  safeWrite(KEYS.seasonHallOfFame, entries);
}

export function appendHallOfFame(entry: HallOfFameEntry): HallOfFameEntry[] {
  const next = [entry, ...loadHallOfFame()];
  saveHallOfFame(next);
  return next;
}

// --- Match History ---
export function loadMatchHistory(): MatchRecord[] {
  return safeRead<MatchRecord[]>(KEYS.matchHistory, []);
}

export function saveMatchHistory(records: MatchRecord[]): void {
  safeWrite(KEYS.matchHistory, records);
}

export function appendMatchRecord(record: MatchRecord): MatchRecord[] {
  const next = [record, ...loadMatchHistory()];
  saveMatchHistory(next);
  return next;
}

export function deleteMatchRecord(id: string): MatchRecord[] {
  const next = loadMatchHistory().filter((r) => r.id !== id);
  saveMatchHistory(next);
  return next;
}

// --- 2P Users ---
export function loadUsers2P(): string[] {
  return safeRead<string[]>(KEYS.users2P, []);
}

export function saveUsers2P(users: string[]): void {
  safeWrite(KEYS.users2P, users);
}

export function addUser2P(name: string): string[] {
  const trimmed = name.trim();
  if (!trimmed) return loadUsers2P();
  const current = loadUsers2P();
  if (current.includes(trimmed)) return current;
  const next = [...current, trimmed];
  saveUsers2P(next);
  return next;
}

export function renameUser2P(oldName: string, newName: string): string[] {
  const trimmed = newName.trim();
  if (!trimmed || oldName === trimmed) return loadUsers2P();
  const current = loadUsers2P();
  if (current.includes(trimmed)) return current;
  const next = current.map((u) => (u === oldName ? trimmed : u));
  saveUsers2P(next);
  return next;
}

/**
 * Policy: Removing a registered user ONLY removes them from the selection list.
 * All historical MatchRecord entries preserve their original text names.
 */
export function deleteUser2P(name: string): string[] {
  const next = loadUsers2P().filter((u) => u !== name);
  saveUsers2P(next);
  return next;
}

// --- Full JSON Export / Import / Clear ---
export function buildBackupPayload(): FullBackupPayload {
  return {
    schemaVersion: 1,
    exportedAt: new Date().toISOString(),
    activeGame: loadActiveGame(),
    seasonLeague: loadSeasonLeague(),
    seasonHallOfFame: loadHallOfFame(),
    matchHistory: loadMatchHistory(),
    users2P: loadUsers2P(),
  };
}

export function downloadBackupJSON(): void {
  const payload = buildBackupPayload();
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const dateStr = new Date().toISOString().slice(0, 10);
  a.href = url;
  a.download = `base-on-board-backup-${dateStr}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

export function validateBackupJSON(rawText: string): {
  valid: boolean;
  payload?: FullBackupPayload;
  error?: string;
} {
  try {
    const parsed = JSON.parse(rawText) as Partial<FullBackupPayload>;
    if (!parsed || typeof parsed !== 'object') {
      return { valid: false, error: '올바른 JSON 파일 형식이 아닙니다.' };
    }
    if (parsed.schemaVersion !== 1) {
      return { valid: false, error: '지원하지 않는 백업 파일 버전입니다.' };
    }
    if (
      !Array.isArray(parsed.matchHistory) ||
      !Array.isArray(parsed.seasonHallOfFame) ||
      !Array.isArray(parsed.users2P)
    ) {
      return { valid: false, error: '필수 데이터 항목이 누락된 백업 파일입니다.' };
    }
    return {
      valid: true,
      payload: {
        schemaVersion: 1,
        exportedAt: parsed.exportedAt ?? new Date().toISOString(),
        activeGame: parsed.activeGame ?? null,
        seasonLeague: parsed.seasonLeague ?? null,
        seasonHallOfFame: parsed.seasonHallOfFame,
        matchHistory: parsed.matchHistory,
        users2P: parsed.users2P,
      },
    };
  } catch {
    return { valid: false, error: 'JSON 파싱에 실패했습니다. 손상된 파일입니다.' };
  }
}

export function restoreBackupPayload(payload: FullBackupPayload): void {
  saveActiveGame(payload.activeGame);
  saveSeasonLeague(payload.seasonLeague);
  saveHallOfFame(payload.seasonHallOfFame);
  saveMatchHistory(payload.matchHistory);
  saveUsers2P(payload.users2P);
}

export function clearAllStorageData(): void {
  saveActiveGame(null);
  saveSeasonLeague(null);
  saveHallOfFame([]);
  saveMatchHistory([]);
  saveUsers2P([]);
}
