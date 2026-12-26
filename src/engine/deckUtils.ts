import { CARD_DEFINITIONS, HAND_SIZE } from './gameData';
import {
  CardInstance,
  CardSide,
  ChallengeCardResult,
  ChallengeDeckState,
  DeckState,
  Difficulty,
} from './types';

let uidCounter = 1;

export function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function createDeck(side: CardSide, difficulty: Difficulty = 'lite'): DeckState {
  const cards: CardInstance[] = [];
  for (const def of Object.values(CARD_DEFINITIONS)) {
    if (def.side !== side) continue;
    if (difficulty === 'lite' && def.tier !== 'lite') continue;
    if (difficulty === 'intermediate' && def.tier === 'advanced') continue;

    for (let i = 0; i < def.count; i++) {
      cards.push({
        uid: `${def.code}_${uidCounter++}`,
        code: def.code,
      });
    }
  }
  return {
    drawPile: shuffleArray(cards),
    discardPile: [],
  };
}

export function drawCards(
  deck: DeckState,
  count: number
): { drawn: CardInstance[]; deck: DeckState } {
  let drawPile = [...deck.drawPile];
  let discardPile = [...deck.discardPile];
  const drawn: CardInstance[] = [];

  for (let i = 0; i < count; i++) {
    if (drawPile.length === 0) {
      if (discardPile.length === 0) break;
      drawPile = shuffleArray(discardPile);
      discardPile = [];
    }
    const card = drawPile.pop();
    if (card) drawn.push(card);
  }

  return {
    drawn,
    deck: { drawPile, discardPile },
  };
}

/**
 * Play a card from hand -> move to discard pile -> immediately draw 1 card to keep hand at 4.
 */
export function playAndRefillCard(
  hand: CardInstance[],
  deck: DeckState,
  cardUid: string
): {
  playedCard: CardInstance | null;
  hand: CardInstance[];
  deck: DeckState;
} {
  const idx = hand.findIndex((c) => c.uid === cardUid);
  if (idx === -1) {
    return { playedCard: null, hand, deck };
  }

  const playedCard = hand[idx];
  const remainingHand = [...hand.slice(0, idx), ...hand.slice(idx + 1)];
  const nextDeck: DeckState = {
    drawPile: [...deck.drawPile],
    discardPile: [...deck.discardPile, playedCard],
  };

  const needed = Math.max(0, HAND_SIZE - remainingHand.length);
  const { drawn, deck: refilledDeck } = drawCards(nextDeck, needed);

  return {
    playedCard,
    hand: [...remainingHand, ...drawn],
    deck: refilledDeck,
  };
}

/**
 * Discard all cards in hand to discardPile (used at 3 outs / half-inning end).
 */
export function discardHand(hand: CardInstance[], deck: DeckState): DeckState {
  return {
    drawPile: [...deck.drawPile],
    discardPile: [...deck.discardPile, ...hand],
  };
}

// ==========================================
// Challenge Deck (10 Confirm + 10 Reverse)
// ==========================================

export function createChallengeDeck(): ChallengeDeckState {
  const cards: ChallengeCardResult[] = [
    ...Array<ChallengeCardResult>(10).fill('Confirm'),
    ...Array<ChallengeCardResult>(10).fill('Reverse'),
  ];
  return {
    drawPile: shuffleArray(cards),
    discardPile: [],
  };
}

export function drawChallengeCard(deck: ChallengeDeckState): {
  result: ChallengeCardResult;
  deck: ChallengeDeckState;
} {
  let drawPile = [...deck.drawPile];
  let discardPile = [...deck.discardPile];

  if (drawPile.length === 0) {
    drawPile = shuffleArray(
      discardPile.length > 0 ? discardPile : createChallengeDeck().drawPile
    );
    discardPile = [];
  }

  const result = drawPile.pop() ?? 'Confirm';
  discardPile.push(result);

  return {
    result,
    deck: { drawPile, discardPile },
  };
}
