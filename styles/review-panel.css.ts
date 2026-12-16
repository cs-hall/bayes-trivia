import { createVar, globalStyle, style } from "@vanilla-extract/css";
import { vars } from "./theme.css";

const statusColor = createVar();

export const panel = style({
  background: vars.color.paper,
  border: `1px solid ${vars.color.paperEdge}`,
  // Green for a card placed right, red for a misplaced one.
  borderTop: `0.3125rem solid ${statusColor}`,
  boxSizing: "border-box",
  color: vars.color.ink,
  display: "flex",
  flex: "0 0 auto",
  gap: "1.75rem",
  // Up close to the card row (which keeps padding below its cards).
  margin: `-2.5rem auto ${vars.space.xl}`,
  maxWidth: "72rem",
  padding: "1rem 1.25rem 1.125rem",
  position: "relative",
  width: `calc(100% - 2 * ${vars.space.xl})`,
  // Room for the lower half of the tallest picture (24rem).
  minHeight: "13.5rem",
  // Above the card row, so the picture can rise over it.
  zIndex: 6,
});

export const correct = style({ vars: { [statusColor]: vars.color.truth } });
export const incorrect = style({ vars: { [statusColor]: vars.color.miss } });

export const close = style({
  background: "none",
  border: "none",
  color: vars.color.inkMuted,
  cursor: "pointer",
  fontSize: "1.25rem",
  lineHeight: 1,
  padding: "0.25rem 0.5rem",
  position: "absolute",
  right: "0.25rem",
  top: "0.25rem",
  selectors: { "&:hover": { color: vars.color.ink } },
});

export const main = style({
  flex: "1 1 22rem",
  minWidth: 0,
});

/** The picture, centred on the panel; half of it rises over the card row. */
export const photoColumn = style({
  alignItems: "flex-start",
  alignSelf: "flex-start",
  display: "flex",
  flex: "0 0 24rem",
  // No height of its own: the picture overflows, half above the panel (over
  // the card row) and half into it, so the panel is only as tall as its text.
  height: 0,
  justifyContent: "center",
});

export const photo = style({
  background: vars.color.photoMount,
  border: `0.4375rem solid ${vars.color.photoMount}`,
  boxShadow: `0 0 0 0.5px ${vars.color.paperRule}, 0 0.5rem 1.5rem rgba(0, 0, 0, 0.28)`,
  boxSizing: "border-box",
  display: "block",
  height: "auto",
  maxHeight: "24rem",
  maxWidth: "100%",
  objectFit: "contain",
  transform: "translateY(-50%) rotate(-1.6deg)",
  width: "auto",
});

export const heading = style({
  alignItems: "baseline",
  display: "flex",
  gap: "0.625rem",
  paddingRight: "1.5rem",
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
