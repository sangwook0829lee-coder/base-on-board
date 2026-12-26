import {
  getActiveSide,
  getChallengesLeft,
  getPlayableCards,
} from './baseballEngine';
import { BaseKey, CardInstance, GameState } from './types';

/**
 * AI card decision logic across Lite, Intermediate, and Pro cards.
 */
export function decideAICardPlay(state: GameState): CardInstance | null {
  const activeSide = getActiveSide(state);
  if (!activeSide) return null;

  const playable = getPlayableCards(state, activeSide);
  if (playable.length === 0) return null;

  // Counter phases: 90% probability
  if (
    state.phase === 'COUNTER_STEAL' ||
    state.phase === 'COUNTER_PICKOFF' ||
    state.phase === 'COUNTER_BUNT'
  ) {
    return Math.random() < 0.9 ? playable[0] : null;
  }

  // Post-HR Offense (Pro HRC): 95% if defense still has challenges left
  if (state.phase === 'POST_HR_OFFENSE') {
    const hrc = playable.find((c) => c.code === 'HRC');
    if (hrc && Math.random() < 0.95) return hrc;
    return null;
  }

  // Post-pitch Defense (Pro CO1 / CO3 / FFO)
  if (state.phase === 'POST_PITCH_DEFENSE') {
    const ffo = playable.find((c) => c.code === 'FFO');
    if (ffo && Math.random() < 0.85) return ffo;

    const co3 = playable.find((c) => c.code === 'CO3');
    if (co3 && Math.random() < 0.7) return co3;

    const co1 = playable.find((c) => c.code === 'CO1');
    if (co1 && Math.random() < 0.6) return co1;

    return null;
  }

  // Post-contact Offense (SB / SQ1 / SQ2)
  if (state.phase === 'POST_CONTACT_OFFENSE') {
    const sq2 = playable.find((c) => c.code === 'SQ2');
    if (sq2 && Math.random() < 0.65) return sq2;

    const sq1 = playable.find((c) => c.code === 'SQ1');
    if (sq1 && Math.random() < 0.55) return sq1;

    const sb = playable.find((c) => c.code === 'SB');
    if (sb && Math.random() < 0.5) return sb;

    return null;
  }

  // Post-bat Defense (GTP / LDP / IFD / AHF / A3F / GDP / RHB / GBH)
  if (state.phase === 'POST_BAT_DEFENSE') {
    const gtp = playable.find((c) => c.code === 'GTP');
    if (gtp && Math.random() < 0.95) return gtp;

    const ldp = playable.find((c) => c.code === 'LDP');
    if (ldp && Math.random() < 0.9) return ldp;

    const ifd = playable.find((c) => c.code === 'IFD');
    if (ifd && Math.random() < 0.9) return ifd;

    const ahf = playable.find((c) => c.code === 'AHF');
    if (ahf && Math.random() < 0.85) return ahf;

    const a3f = playable.find((c) => c.code === 'A3F');
    if (a3f && Math.random() < 0.75) return a3f;

    const gdp = playable.find((c) => c.code === 'GDP');
    if (gdp && Math.random() < 0.7) return gdp;

    const rhb = playable.find((c) => c.code === 'RHB');
    if (rhb && Math.random() < 0.7) return rhb;

    const gbh = playable.find((c) => c.code === 'GBH');
    if (gbh && Math.random() < 0.65) return gbh;

    return null;
  }

  // Post-bat Offense Error / Obstruction (E / IOB)
  if (state.phase === 'POST_BAT_OFFENSE_ERROR') {
    const iob = playable.find((c) => c.code === 'IOB');
    if (iob) {
      const prob = state.pendingDefenseBatCard !== null || state.bases.third ? 0.85 : 0.7;
      if (Math.random() < prob) return iob;
    }
    const err = playable.find((c) => c.code === 'E');
    if (err) {
      const prob = state.pendingDefenseBatCard !== null || state.bases.third ? 0.85 : 0.65;
      if (Math.random() < prob) return err;
    }
    return null;
  }

  // Post-hit Offense (1H1E)
  if (state.phase === 'POST_HIT_OFFENSE') {
    const oneH = playable.find((c) => c.code === '1H1E');
    if (oneH && Math.random() < 0.85) return oneH;
    return null;
  }

  // Post-hit Defense Assists (AHH / A3H / A2)
  if (state.phase === 'POST_HIT_DEFENSE') {
    const ahh = playable.find((c) => c.code === 'AHH');
    if (ahh && Math.random() < 0.85) return ahh;

    const a3h = playable.find((c) => c.code === 'A3H');
    if (a3h && Math.random() < 0.75) return a3h;

    const a2 = playable.find((c) => c.code === 'A2');
    if (a2 && Math.random() < 0.75) return a2;

    return null;
  }

  // Post-pitch Offense (SNO / CIB / HBP / WP)
  if (state.phase === 'POST_PITCH_OFFENSE') {
    const sno = playable.find((c) => c.code === 'SNO');
    if (sno && Math.random() < 0.9) return sno;

    const cib = playable.find((c) => c.code === 'CIB');
    if (cib && Math.random() < 0.8) return cib;

    const wp = playable.find((c) => c.code === 'WP');
    if (wp && state.bases.third && Math.random() < 0.7) return wp;

    const hbp = playable.find((c) => c.code === 'HBP');
    if (hbp && state.balls < 3 && Math.random() < 0.65) return hbp;

    if (wp && Math.random() < 0.55) return wp;
    return null;
  }

  // Pre-pitch Offense (BK / RNH / HNR / SBH / SB3 / SB2)
  if (state.phase === 'PRE_PITCH_OFFENSE') {
    const bk = playable.find((c) => c.code === 'BK');
    if (bk && Math.random() < 0.65) return bk;

    const rnh = playable.find((c) => c.code === 'RNH');
    if (rnh && Math.random() < 0.7) return rnh;

    const hnr = playable.find((c) => c.code === 'HNR');
    if (hnr && Math.random() < 0.6) return hnr;

    const sbh = playable.find((c) => c.code === 'SBH');
    if (sbh && Math.random() < 0.5) return sbh;

    const sb3 = playable.find((c) => c.code === 'SB3');
    if (sb3 && Math.random() < 0.55) return sb3;

    const sb2 = playable.find((c) => c.code === 'SB2');
    if (sb2 && Math.random() < 0.6) return sb2;

    return null;
  }

  // Pre-pitch Defense (PO1 / PO2)
  if (state.phase === 'PRE_PITCH_DEFENSE') {
    const po2 = playable.find((c) => c.code === 'PO2');
    if (po2 && Math.random() < 0.6) return po2;

    const po1 = playable.find((c) => c.code === 'PO1');
    if (po1 && Math.random() < 0.55) return po1;

    return null;
  }

  return null;
}

/**
 * AI target runner selection (LDP / RHB / HNR_FLYOUT):
 * Always chooses the lead eligible runner (3B > 2B > 1B; for RHB 2B > 1B).
 */
export function decideAIRunnerTarget(state: GameState): BaseKey {
  const occupied = state.pendingRunnerSelection?.occupiedBases ?? [];
  return occupied[0] ?? 'first';
}

/**
 * AI Infield Fly (IFL) declaration:
 * 80% chance to declare IFL and protect runners; 20% chance to miss it.
 */
export function decideAIInfieldFly(): boolean {
  return Math.random() < 0.8;
}

/**
 * AI Challenge logic:
 * 30% ~ 40% probability when AI has challenges remaining and the call is high-leverage.
 */
export function decideAIChallenge(state: GameState): boolean {
  if (state.phase !== 'CHALLENGE_WINDOW' || !state.pendingChallenge) return false;
  const { challengerTeam, isHighLeverage } = state.pendingChallenge;
  if (getChallengesLeft(state, challengerTeam) <= 0) return false;
  if (!isHighLeverage) return false;

  const isLateInning = state.inning >= state.config.innings;
  const prob = isLateInning ? 0.4 : 0.35;
  return Math.random() < prob;
}
