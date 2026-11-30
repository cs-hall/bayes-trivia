import React from "react";

/** Shown under a card's true year on the final screen. */
export interface RevealDetail {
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
  /** Per-card estimates for the final screen (card id → detail). */
  revealDetails?: Record<string, RevealDetail>;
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
