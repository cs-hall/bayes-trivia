import { vars } from "./theme.css";

/**
 * Height of the card about to be placed (an index card on a face that flips,
 * so it can't grow with its text). Tall enough for a three-line title and a
 * two-line description above a picture; see index-card.css.ts.
 */
export const deckCardHeight = `calc(${vars.size.cardHeight} + 3.5rem)`;
