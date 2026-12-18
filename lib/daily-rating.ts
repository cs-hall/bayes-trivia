/**
 * Daily difficulty: how a reference player would score on today's cards.
 *
 * The reference player knows every date to ±15% of its age (so ±5 years for
 * an event 33 years ago, ±375 for 500 BCE) and is calibrated: their misses
 * are the size their ± says. They place each card in the slot the best-guess
 * analysis rates most likely, and their game ends after three mistakes.
 *
 * Their expected score has a closed form, no simulation needed:
 * - A calibrated prior's expected log score at the truth is the log density
 *   at its own centre minus ½ nat, so each card's expected Prior bits is
 *   known exactly.
 * - A calibrated player's best slot is right as often as they say it is, so
 *   P(correct) for each card is the best-guess odds of a prior centred on
 *   the true year, on the board of the earlier cards' (true-centred) priors.
 * - Mistakes add up as independent coin flips; tracking P(0, 1 or 2
 *   mistakes so far) gives P(the game reaches each card).
 * Par = Σ P(reach card) × expected bits of that card. Checked against 256
 * simulated players per day: within a few bits, closer than 32 simulations.
 */

import { GameState, PreparedCard } from "../types/game";
import { logScoreToBits } from "./bits-score";
import { drawNextCard } from "./game-selection";
import {
  buildHiddenBoard,
  hiddenGapProbabilities,
  MAX_YEAR,
  Prior,
  PRIOR_SIGMA_MAX,
  priorLogScore,
  resolveBounds,
} from "./hidden-posterior";

/** The reference player's ±, as a share of how long ago the event was. */
export const REFERENCE_SPREAD = 0.15;
/** Cards dealt per daily game, at most: well past where anyone gets to (the
 * reference player is out after ~20 cards; a strong one after ~40). */
export const MAX_CARDS = 80;

/**
 * The years of the cards today's game deals, in order. Mirrors the board:
 * place `next` at its true spot (only the years matter for what's drawn),
 * promote `nextButOne`, draw a new one. Takes the freshly created daily state
 * (it isn't changed).
 */
export function dailyCardSequence(
  state: GameState,
  max = MAX_CARDS,
): PreparedCard[] {
  let s: GameState = {
    ...state,
    decks: state.decks.map((deck) => ({ ...deck })),
    played: [...state.played],
    recentDeckIds: [...state.recentDeckIds],
    usedQids: new Set(state.usedQids),
    usedYears: new Set(state.usedYears),
  };
  const cards: PreparedCard[] = [];
  while (s.next && cards.length < max) {
    const card = s.next;
    cards.push(card);
    const played = [
      ...s.played,
      {
        ...card,
        played: {
          correct: true,
          placementIndex: cards.length - 1,
          showDate: false,
        },
      },
    ].sort((a, b) => a.year - b.year);
    s = {
      ...s,
      next: s.nextButOne,
      nextButOne: null,
      played,
      recentDeckIds: [...s.recentDeckIds],
      usedQids: new Set(s.usedQids),
      usedYears: new Set(s.usedYears),
    };
    s.nextButOne = drawNextCard(s);
  }
  return cards;
}

/** What the reference player needs of each card: its year and views. */
export interface RatedCard {
  /** Monthly English Wikipedia page views; null if unknown. */
  pageViews: number | null;
  year: number;
}

/** The cards today's game deals, in order, as the reference player sees them. */
export function dailyRatedSequence(
  state: GameState,
  max = MAX_CARDS,
): RatedCard[] {
  return dailyCardSequence(state, max).map((card) => ({
    pageViews: card.pageViews,
    year: card.year,
  }));
}

export interface ReferenceResult {
  /** Expected Prior bits of the reference player: the day's par. */
  par: number;
  /** Expected number of cards they place correctly. */
  rawPar: number;
}

/**
 * Recent events aren't known to the year: the reference player's ± never
 * goes much below this many years, however recent the card.
 */
export const REFERENCE_FLOOR_YEARS = 5;
/**
 * Median monthly page views of the daily cards: a card this well known gets
 * the plain ±; better known cards a narrower one, less known a wider one.
 */
export const REFERENCE_VIEWS = 57_500;
/** How strongly views narrow or widen the ± (a power of the views ratio). */
export const VIEWS_EXPONENT = 0.2;

/**
 * How well known a card is, as a factor on the ±: (typical views ÷ this
 * card's views) ^ 0.2, kept within ½× to 2.5×. Ten times the views gives a
 * ± about 37% narrower; a tenth of the views, about 58% wider.
 */
export function knownnessFactor(pageViews: number | null): number {
  if (pageViews === null || !(pageViews > 0)) return 1;
  return Math.min(
    2.5,
    Math.max(0.5, Math.pow(REFERENCE_VIEWS / pageViews, VIEWS_EXPONENT)),
  );
}

/**
 * The reference player's ±: 15% of the card's age, with a floor of a few
 * years (combined in quadrature, so it only matters for recent cards),
 * narrowed for well-known cards and widened for obscure ones; within what
 * the game allows.
 */
export function referenceSigma(
  year: number,
  pageViews: number | null = null,
): number {
  const age = MAX_YEAR + 1 - year;
  const base = Math.hypot(REFERENCE_FLOOR_YEARS, REFERENCE_SPREAD * age);
  return Math.min(
    PRIOR_SIGMA_MAX,
    Math.max(1, base * knownnessFactor(pageViews)),
  );
}

/** ½ nat in bits: a calibrated prior's expected shortfall from its peak. */
const HALF_NAT_BITS = 0.5 / Math.LN2;

/** The reference player's expected Prior bits and raw score on these cards
 * (in the order they're dealt). */
export function rateDailyCards(cards: RatedCard[]): ReferenceResult {
  const bounds = resolveBounds(null, null);
  const placed: { prior: Prior; year: number }[] = [];
  // P(0, 1, 2 mistakes so far); the rest of the probability is game over.
  let mistakes = [1, 0, 0];
  let par = 0;
  let rawPar = 0;
  for (const { pageViews, year } of cards) {
    const alive = mistakes[0] + mistakes[1] + mistakes[2];
    if (alive < 1e-4) break;
    const prior = { mu: year, sigma: referenceSigma(year, pageViews) };
    const bits =
      logScoreToBits(priorLogScore(prior, year, bounds), bounds) -
      HALF_NAT_BITS;
    par += alive * bits;
    if (placed.length > 0) {
      const board = buildHiddenBoard(
        placed.map((p) => p.prior),
        bounds,
      );
      const right = Math.max(...hiddenGapProbabilities(board, prior));
      const wrong = 1 - right;
      rawPar += alive * right;
      mistakes = [
        mistakes[0] * right,
        mistakes[1] * right + mistakes[0] * wrong,
        mistakes[2] * right + mistakes[1] * wrong,
      ];
    }
    placed.push({ prior, year });
    placed.sort((a, b) => a.year - b.year);
  }
  return { par, rawPar };
}

/**
 * Par Prior bits at the boundaries between levels: the quintiles of par over
 * 100 days (Dec 2026 – Mar 2027; par ranged 75–113), so about a fifth of
 * days fall in each level. Lower par = harder.
 */
export const LEVEL_CUTS = [85, 91, 95, 100];
export const LEVEL_NAMES = ["Easy", "Fair", "Medium", "Hard", "Very hard"];

/** 1 (easiest) to 5 (hardest). */
export function difficultyLevel(par: number): number {
  let level = 5;
  for (const cut of LEVEL_CUTS) if (par >= cut) level -= 1;
  return Math.max(1, Math.min(5, level));
}
