import { style } from "@vanilla-extract/css";
import { vars } from "./theme.css";

/** A plain "Score 7" (games without priors). */
export const score = style({
  alignItems: "baseline",
  color: vars.color.ink,
  display: "flex",
  fontFamily: vars.font.serif,
  gap: vars.space.sm,
});

export const title = style({
  color: vars.color.inkMuted,
  fontSize: vars.fontSize.lg,
});

export const value = style({
  fontSize: vars.fontSize["2xl"],
  fontVariantNumeric: "tabular-nums lining-nums",
  fontWeight: 600,
  lineHeight: 1,
});

/** Prior bits on the left, the ledger on the right. */
export const headline = style({
  alignItems: "flex-start",
  display: "flex",
  flex: "1 1 auto",
  flexWrap: "wrap",
  gap: "1.25rem",
  justifyContent: "space-between",
});

export const prior = style({
  display: "flex",
  flexDirection: "column",
  fontFamily: vars.font.serif,
});

export const priorLabel = style({
  color: vars.color.inkMuted,
  fontSize: "0.9375rem",
});

export const priorValue = style({
  color: vars.color.ink,
  fontSize: "2.5rem",
  fontVariantNumeric: "tabular-nums lining-nums",
  fontWeight: 600,
  letterSpacing: "-0.01em",
  lineHeight: 1.05,
});

/** The sub-scores on green-bar bands, like a card's bits ledger. */
export const ledger = style({
  flex: "0 1 15rem",
  fontFamily: vars.font.ledger,
  fontSize: "0.9375rem",
  fontVariantNumeric: "tabular-nums",
  minWidth: "12rem",
});

export const ledgerRow = style({
  alignItems: "baseline",
  display: "flex",
  justifyContent: "space-between",
  padding: "0.25rem 0.5rem",
  whiteSpace: "nowrap",
  selectors: {
    "&:nth-of-type(odd)": { background: vars.color.ledgerBand },
  },
});

export const ledgerLabel = style({ color: vars.color.inkMuted });
export const ledgerValue = style({ color: vars.color.ink });
export const good = style({ color: vars.color.truth });
export const bad = style({ color: vars.color.miss });
