import { getActiveSide, getPlayableCards } from './baseballEngine';
import { CardInstance, GameState } from './types';

/**
 * AI card decision logic:
 * - Counter cards (POE, CS2, CS3, CSH): 90% probability when held
 * - Proactive cards (GDP, HBP, WP, BK, PO1, PO2, SB2, SB3, SBH): 50% ~ 70% strategic probability
 */
export function decideAICardPlay(state: GameState): CardInstance | null {
  const activeSide = getActiveSide(state);
  if (!activeSide) return null;

  const playable = getPlayableCards(state, activeSide);
  if (playable.length === 0) return null;

  // Counter phases: 90% probability
  if (state.phase === 'COUNTER_STEAL' || state.phase === 'COUNTER_PICKOFF') {
    return Math.random() < 0.9 ? playable[0] : null;
  }

  // Post-bat Defense (GDP): 70% probability (high value double play)
  if (state.phase === 'POST_BAT_DEFENSE') {
    const gdp = playable.find((c) => c.code === 'GDP');
    if (gdp && Math.random() < 0.7) {
      return gdp;
    }
    return null;
  }

  // Post-pitch Offense (HBP / WP): 55% ~ 65% probability
  if (state.phase === 'POST_PITCH_OFFENSE') {
    // Prefer WP when a runner is on 3B (scores immediately!)
    const wp = playable.find((c) => c.code === 'WP');
    if (wp && state.bases.third && Math.random() < 0.7) {
      return wp;
    }
    // Don't waste HBP on 3 balls (walk is already guaranteed!)
    const hbp = playable.find((c) => c.code === 'HBP');
    if (hbp && state.balls < 3 && Math.random() < 0.65) {
      return hbp;
    }
    if (wp && Math.random() < 0.55) {
      return wp;
    }
    return null;
  }

  // Pre-pitch Offense (BK, SBH, SB3, SB2): 50% ~ 65% probability
  if (state.phase === 'PRE_PITCH_OFFENSE') {
    const bk = playable.find((c) => c.code === 'BK');
    if (bk && Math.random() < 0.65) return bk;

    const sbh = playable.find((c) => c.code === 'SBH');
    if (sbh && Math.random() < 0.5) return sbh;

    const sb3 = playable.find((c) => c.code === 'SB3');
    if (sb3 && Math.random() < 0.55) return sb3;

    const sb2 = playable.find((c) => c.code === 'SB2');
    if (sb2 && Math.random() < 0.6) return sb2;

    return null;
  }

  // Pre-pitch Defense (PO1, PO2): 55% probability
  if (state.phase === 'PRE_PITCH_DEFENSE') {
    const po2 = playable.find((c) => c.code === 'PO2');
    if (po2 && Math.random() < 0.6) return po2;

    const po1 = playable.find((c) => c.code === 'PO1');
    if (po1 && Math.random() < 0.55) return po1;

    return null;
  }

  return null;
}
