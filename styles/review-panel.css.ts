import { createVar, globalStyle, style } from "@vanilla-extract/css";
import { vars } from "./theme.css";

const statusColor = createVar();

export const panel = style({
  alignItems: "flex-start",
  cursor: "pointer",
  background: vars.color.paper,
  border: `1px solid ${vars.color.paperEdge}`,
  // Green for a card placed right, red for a misplaced one.
  borderTop: `0.3125rem solid ${statusColor}`,
  boxSizing: "border-box",
  color: vars.color.ink,
  display: "flex",
  flex: "0 0 auto",
  gap: "1.75rem",
  maxWidth: "72rem",
  padding: "1rem 1.25rem 1.125rem",
  width: `calc(100% - 2 * ${vars.space.xl})`,
});

/** Final screen: in the page, up close under the card row. */
export const below = style({
  // Close under the row, below the cards' sticky notes.
  margin: `-1rem auto ${vars.space.xl}`,
  position: "relative",
  zIndex: 6,
});

/**
 * During play, a placed card's panel: hangs below the card row (the bottom
 * of the board), outside the fixed layout, and the board scrolls to it.
 */
export const hanging = style({
  boxShadow: "0 0.75rem 2.5rem rgba(0, 0, 0, 0.18)",
  left: 0,
  marginLeft: "auto",
  marginRight: "auto",
  position: "absolute",
  right: 0,
  top: "calc(100% + 0.5rem)",
  zIndex: 20,
});

/**
 * The next card's panel: over the deck (as if the card had turned over),
 * short enough to leave the prior inputs below it uncovered.
 */
export const deck = style({
  boxShadow: "0 0.75rem 2.5rem rgba(0, 0, 0, 0.22)",
  left: 0,
  marginLeft: "auto",
  marginRight: "auto",
  position: "absolute",
  right: 0,
  top: "0.25rem",
  zIndex: 20,
});

/** Anchors the next card's panel at the top of the deck area. */
export const deckAnchor = style({
  flex: "0 0 auto",
  height: 0,
  position: "relative",
  width: "100%",
  zIndex: 20,
});

export const correct = style({ vars: { [statusColor]: vars.color.truth } });
/** The card not yet placed: no verdict, so an ink rule. */
export const unplaced = style({ vars: { [statusColor]: vars.color.ink } });
export const incorrect = style({ vars: { [statusColor]: vars.color.miss } });

export const main = style({
  flex: "0 1 24rem",
  minWidth: 0,
});

/**
 * The picture's region, between the two text columns: the picture (with a
 * thin white mount) is scaled up as far as fits inside it, keeping its
 * shape, so a wide picture fills its width and a tall one its height.
 */
export const photoColumn = style({
  alignItems: "center",
  alignSelf: "center",
  containerType: "size",
  display: "flex",
  flex: "1 1 22rem",
  height: "17rem",
  justifyContent: "center",
  minWidth: 0,
});

/** The picture's width ÷ height, set once it loads. */
export const photoRatioVar = "--photo-ratio";
const mount = "0.4375rem";

export const photo = style({
  aspectRatio: `var(${photoRatioVar}) / 1`,
  background: vars.color.photoMount,
  border: `${mount} solid ${vars.color.photoMount}`,
  boxShadow: `0 0 0 0.5px ${vars.color.paperRule}, 0 0.375rem 1rem rgba(0, 0, 0, 0.2)`,
  boxSizing: "content-box",
  display: "block",
  // As wide as the region allows, or as wide as its height allows at this
  // shape, whichever is smaller (a little inside, for the tilt).
  width: `min(96cqw - 2 * ${mount}, (96cqh - 2 * ${mount}) * var(${photoRatioVar}))`,
  height: "auto",
  objectFit: "cover",
  transform: "rotate(-1.6deg)",
});

export const heading = style({
  alignItems: "baseline",
  display: "flex",
  gap: "0.625rem",
});

export const number = style({
  color: vars.color.inkMuted,
  flex: "none",
  fontFamily: vars.font.ledger,
  fontSize: "0.8125rem",
});

export const title = style({
  fontFamily: vars.font.serif,
  fontSize: "1.1875rem",
  fontWeight: 600,
  lineHeight: 1.25,
});

export const subtitle = style({
  color: vars.color.inkMuted,
  fontFamily: vars.font.serif,
  fontSize: "0.875rem",
  marginTop: "0.125rem",
});

/** Actual / Prior / Posterior: label, year, spread. */
export const dates = style({
  alignItems: "baseline",
  columnGap: "0.75rem",
  display: "grid",
  fontFamily: vars.font.serif,
  fontVariantNumeric: "tabular-nums lining-nums",
  gridTemplateColumns: "5.5rem auto 1fr",
  marginTop: "0.625rem",
  rowGap: "0.0625rem",
});

export const dateLabel = style({
  color: vars.color.inkMuted,
  fontSize: "0.875rem",
});

const dateValue = style({ fontSize: "1.375rem", lineHeight: 1.25 });
export const actual = style([dateValue, { color: vars.color.truth }]);
/** The true year while it's hidden: a plain "?". */
export const actualHidden = style([dateValue, { color: vars.color.inkMuted }]);
export const prior = style([dateValue, { color: vars.color.prior }]);
export const posterior = style([dateValue, { color: vars.color.ink }]);

export const spread = style({
  color: vars.color.inkMuted,
  fontSize: "1rem",
});

export const chart = style({
  display: "block",
  marginTop: "0.5rem",
  maxWidth: "30rem",
  width: "100%",
});

export const axis = style({ stroke: vars.color.inkMuted, strokeWidth: 0.7 });

export const tickLabel = style({
  fill: vars.color.inkMuted,
  fontFamily: vars.font.serif,
  fontSize: "9.5px",
  textAnchor: "middle",
});

export const priorMark = style({
  fill: vars.color.prior,
  stroke: vars.color.prior,
  strokeWidth: 2.2,
});

export const posteriorMark = style({
  fill: vars.color.ink,
  stroke: vars.color.ink,
  strokeWidth: 2.2,
});

export const truthMark = style({
  stroke: vars.color.truth,
  strokeWidth: 2,
});

export const hiddenNote = style({
  color: vars.color.inkMuted,
  fontFamily: vars.font.serif,
  fontSize: "0.875rem",
  fontStyle: "italic",
  margin: "0.625rem 0 0",
});

export const fact = style({
  color: vars.color.ink,
  fontFamily: vars.font.serif,
  fontSize: "0.9375rem",
  lineHeight: 1.45,
  margin: "0.625rem 0 0",
  maxWidth: "36rem",
});

export const links = style({
  fontSize: "0.8125rem",
  whiteSpace: "nowrap",
});

globalStyle(`${links} a`, { color: vars.color.inkMuted });

/** The bits, one per line on green-bar bands, with ranks in a tab column. */
export const ledger = style({
  alignSelf: "flex-start",
  flex: "0 0 17rem",
  fontFamily: vars.font.ledger,
  fontSize: "0.9375rem",
  fontVariantNumeric: "tabular-nums",
  marginTop: "1.75rem",
});

export const ledgerHead = style({
  color: vars.color.inkMuted,
  display: "flex",
  fontSize: "0.75rem",
  justifyContent: "space-between",
  letterSpacing: "0.04em",
  padding: "0 0.5rem 0.25rem",
  textTransform: "uppercase",
});

export const ledgerRow = style({
  alignItems: "baseline",
  display: "grid",
  gap: "0.75rem",
  gridTemplateColumns: "1fr auto 3.5rem",
  padding: "0.3125rem 0.5rem",
  whiteSpace: "nowrap",
  selectors: {
    "&:nth-of-type(even)": { background: vars.color.ledgerBand },
  },
});

export const ledgerLabel = style({ color: vars.color.inkMuted });
export const ledgerValue = style({ textAlign: "right" });
export const ledgerRank = style({
  color: vars.color.ink,
  textAlign: "right",
});

export const good = style({ color: vars.color.truth });
export const bad = style({ color: vars.color.miss });

globalStyle(`${deck} ${photoColumn}`, { height: "13rem" });
