export type GameMode = 'vs_ai' | 'local_2p';
export type Difficulty = 'lite' | 'intermediate' | 'advanced';
export type FirstAttackOption = 'first' | 'second' | 'random';
export type TeamSide = 'away' | 'home';
export type HalfInning = 'top' | 'bottom';
export type PlayerControl = 'human' | 'ai';

export interface GameConfig {
  innings: 3 | 5 | 7 | 9;
  playerTeamName: string;
  aiTeamName: string;
  firstAttack: FirstAttackOption;
  extraInnings: boolean;
  mode: GameMode;
  difficulty: Difficulty;
}

// --- Dice Types ---
export type DiceKind = 'pitch' | 'bat' | 'hit';

export type PitchFace = 'S' | 'SM' | 'F' | 'B' | 'C';
export type BatFace = 'GF' | 'G3' | 'GA' | 'PO' | 'FO' | 'F2' | 'F3' | 'FA' | 'HT' | 'HR';
export type HitFace = 'iH' | 'L1' | 'L2' | 'C1' | 'C2' | 'R1' | 'R2' | 'D2' | 'D3' | 'T3';
export type AnyDiceFace = PitchFace | BatFace | HitFace;

export interface DiceFaceInfo<T extends string = string> {
  code: T;
  count: number; // Faces out of 12
  label: string;
  shortDesc: string;
  detailDesc: string;
}

// --- Card Types ---
export type CardSide = 'offense' | 'defense';

export type DefenseCardCode = 'CS2' | 'CS3' | 'CSH' | 'GDP' | 'PO1' | 'PO2';
export type OffenseCardCode = 'HBP' | 'WP' | 'BK' | 'POE' | 'SB2' | 'SB3' | 'SBH';
export type CardCode = DefenseCardCode | OffenseCardCode;

export type CardTiming =
  | 'PRE_PITCH_OFFENSE'
  | 'PRE_PITCH_DEFENSE'
  | 'POST_PITCH_OFFENSE'
  | 'POST_BAT_DEFENSE'
  | 'COUNTER_STEAL'
  | 'COUNTER_PICKOFF';

export interface CardDefinition {
  code: CardCode;
  side: CardSide;
  count: number;
  name: string;
  shortLabel: string;
  timing: CardTiming;
  timingLabel: string;
  summary: string;
  description: string;
  counterTo?: CardCode[];
  tier: Difficulty;
}

export interface CardInstance {
  uid: string;
  code: CardCode;
}

export interface DeckState {
  drawPile: CardInstance[];
  discardPile: CardInstance[];
}

export interface BasesState {
  first: boolean;
  second: boolean;
  third: boolean;
}

/**
 * Phases of the game state machine.
 * Designed so UI & AI controller can cleanly inspect whose decision is needed.
 */
export type GamePhase =
  | 'PRE_PITCH_OFFENSE'   // Offense may play SB2/SB3/SBH/BK before pitch
  | 'PRE_PITCH_DEFENSE'   // Defense may play PO1/PO2 before pitch (or proceed to pitch)
  | 'COUNTER_STEAL'       // Defense may counter SB2/SB3/SBH with CS2/CS3/CSH
  | 'COUNTER_PICKOFF'     // Offense may counter PO1/PO2 with POE
  | 'AWAIT_PITCH'         // Pitcher rolls white pitch die
  | 'POST_PITCH_OFFENSE'  // Offense may play HBP (on B) or WP (on B/SM with runners)
  | 'AWAIT_BAT'           // Batter rolls yellow batting die (when Pitch = C)
  | 'POST_BAT_DEFENSE'    // Defense may play GDP (on GF/G3/GA with runner on 1B & outs < 2)
  | 'AWAIT_HIT'           // Batter rolls blue hit die (when Bat = HT)
  | 'HALF_INNING_OVER'    // Brief transition between halves
  | 'GAME_OVER';

export interface PendingCardAction {
  card: CardInstance;
  actor: TeamSide;
}

export interface DiceDisplayState {
  kind: DiceKind;
  face: AnyDiceFace;
  label: string;
}

export interface GameState {
  config: GameConfig;
  awayTeamName: string;
  homeTeamName: string;
  awayControl: PlayerControl;
  homeControl: PlayerControl;

  inning: number;
  half: HalfInning; // 'top' = away batting, 'bottom' = home batting
  balls: number;
  strikes: number;
  outs: number;
  bases: BasesState;

  awayScore: number;
  homeScore: number;
  /** Runs scored per inning: index 0 = 1st inning. null = not played yet */
  inningScores: {
    away: (number | null)[];
    home: (number | null)[];
  };

  offenseDeck: DeckState;
  defenseDeck: DeckState;
  offenseHand: CardInstance[];
  defenseHand: CardInstance[];

  phase: GamePhase;
  pendingPitch: PitchFace | null;
  pendingBat: BatFace | null;
  pendingCard: PendingCardAction | null;
  lastDice: DiceDisplayState | null;

  logMessage: string;
  winner: TeamSide | 'draw' | null;
  walkOff: boolean;
}
