import { PlayedCard } from "../types/cards";
import {
  buildHiddenBoard,
  HiddenBoard,
  Prior,
  YearBounds,
} from "./hidden-posterior";

/** Stand-in ± for a card with no prior (e.g. from an older saved game). */
export const VAGUE_PRIOR_SIGMA = 1000;

/** The board for these cards (in timeline order), with a vague stand-in
 * prior for any card that has none. */
export function boardForCards(
  cards: PlayedCard[],
  bounds: YearBounds,
  /** Years the grid must reach (the true years, once revealed). */
  cover: number[] = [],
): HiddenBoard {
  const known = cards
    .map((card) => card.played.prior)
    .filter((prior): prior is Prior => prior !== undefined);
  const fallbackMu =
    known.length > 0
      ? known.reduce((sum, prior) => sum + prior.mu, 0) / known.length
      : 1500;
  const priors = cards.map(
    (card) => card.played.prior ?? { mu: fallbackMu, sigma: VAGUE_PRIOR_SIGMA },
  );
  return buildHiddenBoard(priors, bounds, cover);
}
