/**
 * Bits: how much more probability a guess put on the true year than a blind
 * guess would have. Per card, log₂(density at the true year ÷ blind density),
 * summed over the game. 0 = no better than blind; each bit is a factor of 2;
 * negative = worse than blind. No cap: a confident miss can cost thousands.
 */

import { PlayedCard } from "../types/cards";
import { boardForCards } from "./game-board";
import {
  HiddenBoard,
  posteriorLogScore,
  priorLogScore,
  YearBounds,
} from "./hidden-posterior";

/** With no lower bound set, the blind guess covers 3000 BCE to the end. */
export const BLIND_RANGE_START = -3000;

/** Natural-log density per year of a blind guess over the game's range. */
export function blindLogDensity(bounds: YearBounds): number {
  const start = Number.isFinite(bounds.min) ? bounds.min : BLIND_RANGE_START;
  return -Math.log(Math.max(1, bounds.max - start + 1));
}

/** A natural-log density per year at the true year, as bits over blind. */
export function logScoreToBits(logScore: number, bounds: YearBounds): number {
  return (logScore - blindLogDensity(bounds)) / Math.LN2;
}

/** "12.3", "−4.0", "−28,841": one decimal below 100, whole numbers above. */
export function formatBits(bits: number): string {
  if (!Number.isFinite(bits)) return bits > 0 ? "∞" : "−∞";
  const text =
    Math.abs(bits) < 100
      ? Math.abs(bits).toFixed(1)
      : Math.round(Math.abs(bits)).toLocaleString("en-US");
  return bits < 0 && text !== "0.0" ? `−${text}` : text;
}

export interface GameBits {
  posterior: number;
  prior: number;
}

/** Prior and posterior bits summed over the cards with a prior, given the
 * board built for them (with the true years covered). Null if none. */
export function sumGameBits(
  cards: PlayedCard[],
  board: HiddenBoard,
  bounds: YearBounds,
): GameBits | null {
  let prior = 0;
  let posterior = 0;
  let count = 0;
  cards.forEach((card, index) => {
    const cardPrior = card.played.prior;
    if (!cardPrior) return;
    prior += logScoreToBits(
      priorLogScore(cardPrior, card.year, bounds),
      bounds,
    );
    posterior += logScoreToBits(
      posteriorLogScore(board, index, card.year),
      bounds,
    );
    count += 1;
  });
  return count > 0 ? { posterior, prior } : null;
}

/** The same for a finished game's cards (e.g. a saved daily game). */
export function gameBitsForCards(
  cards: PlayedCard[],
  bounds: YearBounds,
): GameBits | null {
  if (cards.length === 0) return null;
  const board = boardForCards(
    cards,
    bounds,
    cards.map((card) => card.year),
  );
  return sumGameBits(cards, board, bounds);
}

/** Like formatBits, but short enough for a card: "−205k", "−12.4", "1.2M". */
export function formatBitsCompact(bits: number): string {
  if (!Number.isFinite(bits)) return bits > 0 ? "∞" : "−∞";
  const abs = Math.abs(bits);
  if (abs < 1000) return formatBits(bits);
  const [value, unit] = abs >= 1e6 ? [abs / 1e6, "M"] : [abs / 1e3, "k"];
  const text = `${value < 10 ? value.toFixed(1) : Math.round(value)}${unit}`;
  return bits < 0 ? `−${text}` : text;
}
