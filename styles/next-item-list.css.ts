import { style } from "@vanilla-extract/css";
import { vars } from "./theme.css";

export const container = style({
  alignItems: "flex-end",
  display: "flex",
  justifyContent: "center",
  pointerEvents: "none",
});

export const wrapper = style({
  pointerEvents: "auto",
  position: "relative",
  width: vars.size.deckWidth,
});

export const list = style({
  display: "flex",
  justifyContent: "center",
  // Tight: the deck sits above the timeline chart, and the card row below
  // the chart needs the height.
  padding: `${vars.space.sm} ${vars.space.md} ${vars.space.sm}`,
});

// Sized for the index-card face (see item-card.css.ts indexDeckCard).
export const stack = style({
  height: `calc(${vars.size.cardHeight} + 2.75rem)`,
  position: "relative",
  width: `calc(${vars.size.cardWidth} + 3.75rem)`,
});

export const stackBase = style({
  alignItems: "flex-start",
  display: "flex",
  inset: 0,
  justifyContent: "center",
  position: "absolute",
  zIndex: 1,
});

export const topCardSlot = style([
  stackBase,
  {
    zIndex: 2,
  },
]);

export const topCardAnchor = style({
  height: `calc(${vars.size.cardHeight} + 2.75rem)`,
  position: "relative",
  width: `calc(${vars.size.cardWidth} + 2.5rem)`,
});
