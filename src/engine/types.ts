export type GameMode = 'vs_ai' | 'local_2p';
export type Difficulty = 'lite' | 'intermediate' | 'advanced';
export type FirstAttackOption = 'first' | 'second' | 'random';
export type TeamSide = 'away' | 'home';
export type HalfInning = 'top' | 'bottom';
export type PlayerControl = 'human' | 'ai';
export type BaseKey = 'first' | 'second' | 'third';

export interface GameConfig {
  innings: 3 | 5 | 7 | 9;
  playerTeamName: string;
  aiTeamName: string;
  firstAttack: FirstAttackOption;
  extraInnings: boolean;
  challengesPerTeam: number; // 0 ~ 5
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
  count: number;
  label: string;
  shortDesc: string;
  detailDesc: string;
}

// --- Card Types ---
export type CardSide = 'offense' | 'defense';

export type LiteDefenseCardCode = 'CS2' | 'CS3' | 'CSH' | 'GDP' | 'PO1' | 'PO2';
export type IntermediateDefenseCardCode =
  | 'BD'
  | 'GBH'
  | 'GTP'
  | 'LDP'
  | 'A2'
  | 'A3H'
  | 'AHH'
  | 'A3F'
  | 'AHF';
export type ProDefenseCardCode = 'IFD' | 'CO1' | 'CO3' | 'FFO' | 'RHB';
export type DefenseCardCode =
  | LiteDefenseCardCode
  | IntermediateDefenseCardCode
  | ProDefenseCardCode;

export type LiteOffenseCardCode = 'HBP' | 'WP' | 'BK' | 'POE' | 'SB2' | 'SB3' | 'SBH';
export type IntermediateOffenseCardCode = 'SB' | 'SQ1' | 'SQ2' | 'E' | '1H1E';
export type ProOffenseCardCode = 'HRC' | 'HNR' | 'RNH' | 'SNO' | 'CIB' | 'IOB';
export type OffenseCardCode =
  | LiteOffenseCardCode
  | IntermediateOffenseCardCode
  | ProOffenseCardCode;

export type CardCode = DefenseCardCode | OffenseCardCode;

export type CardTiming =
  | 'PRE_PITCH_OFFENSE'
  | 'PRE_PITCH_DEFENSE'
  | 'POST_PITCH_OFFENSE'
  | 'POST_PITCH_DEFENSE'
  | 'POST_CONTACT_OFFENSE'
  | 'COUNTER_BUNT'
  | 'POST_HR_OFFENSE'
  | 'POST_BAT_DEFENSE'
  | 'POST_BAT_OFFENSE_ERROR'
  | 'POST_HIT_OFFENSE'
  | 'POST_HIT_DEFENSE'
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

// --- Challenge Types ---
export type ChallengeCardResult = 'Confirm' | 'Reverse';

export interface ChallengeDeckState {
  drawPile: ChallengeCardResult[];
  discardPile: ChallengeCardResult[];
}

export interface PlayOutcomeSnapshot {
  bases: BasesState;
  outs: number;
  balls: number;
  strikes: number;
  awayScore: number;
  homeScore: number;
  inningScores: {
    away: (number | null)[];
    home: (number | null)[];
  };
  logMessage: string;
}

export interface PendingChallenge {
  challengerTeam: TeamSide;
  callSummary: string;
  isHighLeverage: boolean;
  confirmSnapshot: PlayOutcomeSnapshot;
  reverseSnapshot: PlayOutcomeSnapshot;
}

export interface PendingRunnerSelection {
  reason: 'LDP' | 'RHB' | 'HNR_FLYOUT';
  title: string;
  subtitle: string;
  occupiedBases: BaseKey[];
  cardUid?: string;
}

export interface BasesState {
  first: boolean;
  second: boolean;
  third: boolean;
}

export type GamePhase =
  | 'PRE_PITCH_OFFENSE'      // Offense may play SB2/SB3/SBH/BK/HNR/RNH
  | 'PRE_PITCH_DEFENSE'      // Defense may play PO1/PO2
  | 'COUNTER_STEAL'          // Defense may counter SB2/SB3/SBH (or RNH steal) with CS2/CS3/CSH
  | 'COUNTER_PICKOFF'        // Offense may counter PO1/PO2/CO1/CO3 with POE
  | 'AWAIT_PITCH'            // Roll white pitch die
  | 'POST_PITCH_OFFENSE'     // Offense may play HBP/WP/SNO/CIB
  | 'POST_PITCH_DEFENSE'     // Defense may play CO1/CO3/FFO
  | 'POST_CONTACT_OFFENSE'   // Offense may play SB/SQ1/SQ2 after Pitch = C
  | 'COUNTER_BUNT'           // Defense may counter SB/SQ1/SQ2 with BD
  | 'AWAIT_BAT'              // Roll yellow batting die
  | 'POST_HR_OFFENSE'        // Pro: Offense may play HRC after HR to block defense challenge
  | 'INFIELD_FLY_CHECK'      // Pro: Offense may declare IFL token on PO with 0-1 outs & 1+2B / Loaded
  | 'POST_BAT_DEFENSE'       // Defense may play GDP/GBH/GTP/LDP/A3F/AHF/IFD/RHB
  | 'POST_BAT_OFFENSE_ERROR' // Offense may play E or IOB
  | 'AWAIT_HIT'              // Roll blue hit die
  | 'POST_HIT_OFFENSE'       // Offense may play 1H1E before defense assists
  | 'POST_HIT_DEFENSE'       // Defense may play A2/A3H/AHH (if no 1H1E)
  | 'AWAIT_RUNNER_SELECT'    // Defense selects which runner is out (LDP / RHB / HNR FO-PO)
  | 'CHALLENGE_WINDOW'       // Disadvantaged team may request video review
  | 'HALF_INNING_OVER'       // 3 outs transition
  | 'GAME_OVER';

export interface PendingCardAction {
  card: CardInstance;
  actor: TeamSide;
  /** True when RNH triggered a double-steal from 1+2B */
  rnhDoubleSteal?: boolean;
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
  half: HalfInning;
  balls: number;
  strikes: number;
  outs: number;
  bases: BasesState;

  awayScore: number;
  homeScore: number;
  inningScores: {
    away: (number | null)[];
    home: (number | null)[];
  };

  challengesRemaining: {
    away: number;
    home: number;
  };
  challengeDeck: ChallengeDeckState;
  pendingChallenge: PendingChallenge | null;

  offenseDeck: DeckState;
  defenseDeck: DeckState;
  offenseHand: CardInstance[];
  defenseHand: CardInstance[];

  phase: GamePhase;
  pendingPitch: PitchFace | null;
  pendingBat: BatFace | null;
  pendingHit: HitFace | null;
  pendingDefenseBatCard: 'GDP' | 'GBH' | 'GTP' | null;
  pendingCard: PendingCardAction | null;
  pendingRunnerSelection: PendingRunnerSelection | null;

  /** Pro flags */
  activeRunPlay: 'HNR' | 'RNH' | null;
  rnhCardUid: string | null;
  iflDeclared: boolean;

  lastDice: DiceDisplayState | null;

  logMessage: string;
  winner: TeamSide | 'draw' | null;
  walkOff: boolean;
}
