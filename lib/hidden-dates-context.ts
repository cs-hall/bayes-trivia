import React from "react";

/**
 * Where a card's value sits among the game's cards, best first. Ties share
 * a place (competition ranking: 1st, T-2nd, T-2nd, 4th).
 */
export interface Rank {
  place: number;
  tied: boolean;
}

/**
 * Shown on a card's index card and in its panel. During play the true year
 * and everything worked out from it (bits, ranks, badges) is unknown:
 * `hidden` is true and those fields are null.
 */
export interface RevealDetail {
  /** True during play: the true year and the bits are still hidden. */
  hidden: boolean;
  /** Order the card was dealt in, from 1. */
  number: number;
  /** Placed in the right slot; null for the card not yet placed. */
  correct: boolean | null;
  /**
   * Slots between where a misplaced card was dropped and where it belongs;
   * missing on games saved before this was recorded.
   */
  placementOffset?: number;
  /** Numbers for the panel's range chart. */
  chart: {
    truth: number | null;
    prior: { mu: number; sigma: number } | null;
    posterior: { median: number; sd: number } | null;
  };
  /** Posterior bits minus prior bits: what the order taught. */
  learningBits: null | number;
  priorRank: Rank | null;
  posteriorRank: Rank | null;
  learningRank: Rank | null;
  /** The final posterior's median and spread: "1892", "±12". */
  posterior: { spread: string; year: string } | null;
  /** The player's prior: "1900", "±50"; null if the card had none. */
  prior: { spread: string; year: string } | null;
  /** Bits over a blind guess at the true year (see bits-score). */
  posteriorBits: null | number;
  priorBits: null | number;
  /** "best" / "worst" prior by log score, if this card is either. */
  rank: "best" | "worst" | null;
  /** "best" / "worst" learning: the biggest / smallest gain in log score at
   * the true year from prior to posterior. */
  learning: "best" | "worst" | null;
}

export interface HiddenDatesValue {
  /** Card the player has tapped to enlarge and highlight, if any. */
  focusedId: null | string;
  /** Pill label per played card id while dates are hidden. */
  labels: Record<string, string>;
  /** Tap on a placed card: toggles its focus. */
  onCardTap?: (id: string) => void;
  /** Per-card details for the placed cards' index cards (card id → detail). */
  revealDetails?: Record<string, RevealDetail>;
  /**
   * The same for the cards in the deck (the one about to be placed and the
   * one under it), drawn as index cards too.
   */
  deckDetails?: Record<string, RevealDetail>;
  /** True once the game is over: real years and card backs are shown. */
  revealed: boolean;
}

export const HiddenDatesContext = React.createContext<HiddenDatesValue>({
  focusedId: null,
  labels: {},
  revealed: true,
});

export function useHiddenDates() {
  return React.useContext(HiddenDatesContext);
}
