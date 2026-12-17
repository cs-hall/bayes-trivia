import { globalStyle, style } from "@vanilla-extract/css";
import { vars } from "./theme.css";

/** As wide as the card it sits under (see item-card.css.ts indexDeckCard). */
const cardWidth = `calc(${vars.size.cardWidth} + 2.5rem)`;

export const root = style({
  color: vars.color.ink,
  display: "flex",
  flexDirection: "column",
  gap: "0.5rem",
  margin: "0 auto",
  position: "relative",
  zIndex: 3,
});

export const line = style({
  alignItems: "baseline",
  display: "flex",
  gap: "0.375rem",
  justifyContent: "center",
});

export const label = style({});
export const plusMinus = style({});
export const unit = style({});
export const cells = style({ display: "flex" });
export const cell = style({ display: "flex", flexDirection: "column" });
export const cellLabel = style({});

const inputBase = {
  color: vars.color.ink,
  fontFamily: vars.font.serif,
  fontSize: "1.25rem",
  fontVariantNumeric: "tabular-nums lining-nums",
  minWidth: 0,
  outline: "none",
  textAlign: "center",
} as const;

export const year = style([inputBase, { width: "5rem" }]);
export const sigma = style([inputBase, { width: "3.25rem" }]);

export const place = style({
  background: vars.color.ink,
  border: `1px solid ${vars.color.ink}`,
  borderRadius: "0.125rem",
  color: vars.color.paper,
  cursor: "pointer",
  fontFamily: vars.font.ledger,
  fontSize: "0.875rem",
  letterSpacing: "0.08em",
  padding: "0.5rem 0.75rem",
  textTransform: "uppercase",
  selectors: {
    "&:disabled": { cursor: "default", opacity: 0.4 },
  },
});

export const nudge = style({
  color: vars.color.miss,
  fontFamily: vars.font.serif,
  fontSize: "0.875rem",
  fontStyle: "italic",
  textAlign: "center",
});

// ---- A: a paper slip hanging off the bottom of the card ----
export const slip = style({
  background: vars.color.paper,
  border: `1px solid ${vars.color.paperEdge}`,
  borderTop: `1px dashed ${vars.color.paperRule}`,
  boxShadow: "0 0.25rem 0.75rem rgba(0, 0, 0, 0.08)",
  // Hangs straight off the bottom of the card (closing the deck's gap).
  marginTop: "-1rem",
  padding: "0.5rem 0.625rem 0.625rem",
  width: cardWidth,
});
globalStyle(`${slip} ${label}`, {
  color: vars.color.inkMuted,
  fontFamily: vars.font.ledger,
  fontSize: "0.75rem",
  letterSpacing: "0.06em",
  textTransform: "uppercase",
});
globalStyle(`${slip} ${plusMinus}`, {
  color: vars.color.inkMuted,
  fontFamily: vars.font.serif,
});
globalStyle(`${slip} input`, {
  background: "transparent",
  border: "none",
  borderBottom: `1px solid ${vars.color.ink}`,
  borderRadius: 0,
  padding: "0.0625rem 0",
});

// ---- B: a line to fill in, like a form ----
export const form = style({
  marginTop: "-0.75rem",
});
globalStyle(`${form} ${line}`, {
  fontFamily: vars.font.serif,
  fontSize: "1.375rem",
  gap: "0.5rem",
});
globalStyle(`${form} ${label}`, { fontStyle: "italic" });
globalStyle(`${form} ${unit}`, {
  color: vars.color.inkMuted,
  fontStyle: "italic",
});
globalStyle(`${form} input`, {
  background: "transparent",
  border: "none",
  borderBottom: `2px dotted ${vars.color.ink}`,
  borderRadius: 0,
  fontSize: "1.5rem",
  padding: "0 0.125rem",
});

// ---- C: two labelled ledger cells side by side ----
export const ledger = style({
  // Hangs straight off the bottom of the card, like the slip.
  marginTop: "-1rem",
  width: cardWidth,
});
globalStyle(`${ledger} ${cells}`, {
  border: `1px solid ${vars.color.paperEdge}`,
  borderTop: `1px dashed ${vars.color.paperRule}`,
});
globalStyle(`${ledger} ${cell}`, {
  background: vars.color.ledgerBand,
  flex: "1 1 0",
  padding: "0.1875rem 0.5rem 0.25rem",
});
globalStyle(`${ledger} ${cell} + ${cell}`, {
  background: vars.color.paper,
  borderLeft: `1px solid ${vars.color.paperEdge}`,
});
globalStyle(`${ledger} ${cellLabel}`, {
  color: vars.color.inkMuted,
  fontFamily: vars.font.ledger,
  fontSize: "0.6875rem",
  letterSpacing: "0.06em",
  textTransform: "uppercase",
});
globalStyle(`${ledger} input`, {
  background: "transparent",
  border: "none",
  borderRadius: 0,
  padding: "0.125rem 0",
  textAlign: "left",
  width: "100%",
});
