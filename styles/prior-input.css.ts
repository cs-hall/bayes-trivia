import { style } from "@vanilla-extract/css";
import { vars } from "./theme.css";

export const root = style({
  color: vars.color.ink,
  display: "flex",
  flexDirection: "column",
  gap: "0.5rem",
  // Close under the card.
  margin: "-0.75rem auto 0",
  position: "relative",
  zIndex: 3,
});

/** "Prior ____ ± ___ years", a line to fill in like a form. */
export const line = style({
  alignItems: "baseline",
  display: "flex",
  fontFamily: vars.font.serif,
  fontSize: "1.375rem",
  gap: "0.5rem",
  justifyContent: "center",
});

export const label = style({ fontStyle: "italic" });
export const plusMinus = style({});
export const unit = style({
  color: vars.color.inkMuted,
  fontStyle: "italic",
});

const blank = {
  background: "transparent",
  border: "none",
  borderBottom: `2px dotted ${vars.color.ink}`,
  borderRadius: 0,
  color: vars.color.ink,
  fontFamily: vars.font.serif,
  fontSize: "1.5rem",
  fontVariantNumeric: "tabular-nums lining-nums",
  minWidth: 0,
  outline: "none",
  padding: "0 0.125rem",
  textAlign: "center",
} as const;

export const year = style([blank, { width: "5rem" }]);
export const sigma = style([blank, { width: "3.25rem" }]);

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
