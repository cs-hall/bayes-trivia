import { globalStyle, style } from "@vanilla-extract/css";
import {
  items as playedItems,
  itemSlot as playedItemSlot,
} from "./played-item-list.css";
import { vars } from "./theme.css";

export const wrapper = style({
  color: vars.color.text,
  display: "flex",
  flexDirection: "column",
  height: "100%",
  minHeight: 0,
  overflow: "hidden",
  position: "relative",
  width: "100%",
});

export const top = style({
  alignItems: "center",
  display: "flex",
  flex: "0 0 50%",
  flexDirection: "column",
  gap: vars.space.xl,
  justifyContent: "flex-end",
  minHeight: 0,
  paddingTop: vars.space.xl,
  position: "relative",
});

export const topGameOver = style({
  justifyContent: "center",
  paddingBottom: vars.space.lg,
  paddingTop: vars.space.lg,
});

export const statusArea = style({
  position: "relative",
  width: `min(100%, ${vars.size.boardStatusWidth})`,
});

/** Game over: room for the review card's score and ledger side by side. */
export const statusAreaGameOver = style({
  width: `min(100%, ${vars.size.contentWidthWide})`,
});

export const statusLayer = style({
  display: "flex",
  justifyContent: "center",
  width: "100%",
});

export const bottom = style({
  alignItems: "flex-start",
  display: "flex",
  flex: "0 0 50%",
  minHeight: 0,
  overflowX: "auto",
  overflowY: "hidden",
  paddingTop: vars.space.lg,
  position: "relative",
  width: "100%",
});

// Gap-odds panel open: let top/bottom share the remaining height, and on
// shorter screens shrink the cards so deck, timeline and panel all fit.
const shortScreen = "screen and (max-height: 62rem)";

export const wrapperWithOdds = style({
  "@media": {
    [shortScreen]: {
      vars: {
        [vars.size.cardHeight]: "9.25rem",
        [vars.size.cardWidth]: "7rem",
        [vars.size.deckStackWidth]: "8rem",
        [vars.size.deckWidth]: "10rem",
      },
    },
  },
});

// The top (lives and deck, or the game review) sits above the timeline
// chart and takes only the height it needs; the card row below the chart
// gets the rest.
export const topWithOdds = style({
  flex: "0 0 auto",
  gap: vars.space.sm,
  paddingTop: vars.space.sm,
});

export const bottomWithOdds = style({
  flex: "1 1 0",
  // Room between the chart's axis and the card row for the lines joining
  // them to bend, and for the row's bent year axis and its labels.
  paddingTop: "3.5rem",
});

/**
 * Final screen: nothing is dragged any more, so the board scrolls vertically
 * and every part (Bayes chart, game review, card row) keeps its full height.
 */
export const wrapperRevealed = style({
  overflowX: "hidden",
  overflowY: "auto",
});

export const topRevealed = style({
  flex: "0 0 auto",
});

export const bottomRevealed = style({
  flex: "0 0 auto",
  paddingBottom: vars.space.lg,
});

// Index cards (during play and at the end): one height across the row, so
// their year and bits lines align.
globalStyle(`${bottom} ${playedItems}`, { alignItems: "stretch" });
globalStyle(`${bottom} ${playedItemSlot} > *`, { display: "flex" });
