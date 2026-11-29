import { style } from "@vanilla-extract/css";
import { vars } from "./theme.css";

export const score = style({
  alignItems: "baseline",
  color: vars.color.text,
  display: "flex",
  gap: vars.space.sm,
});

export const title = style({
  color: vars.color.textMuted,
  fontSize: vars.fontSize.lg,
  fontWeight: vars.fontWeight.semibold,
});

export const value = style({
  fontFamily: vars.font.display,
  fontSize: vars.fontSize["2xl"],
  fontVariantNumeric: "tabular-nums",
  fontWeight: vars.fontWeight.bold,
  lineHeight: 1,
});

/** Prior bits, with the sub-scores under it. */
export const headline = style({
  display: "flex",
  flexDirection: "column",
  gap: vars.space.xxs,
});

/** "Post bits 41.2 · Raw Score 7", smaller and muted under the headline. */
export const subScores = style({
  color: vars.color.textMuted,
  columnGap: vars.space.md,
  display: "flex",
  flexWrap: "wrap",
  fontSize: vars.fontSize.md,
  fontWeight: vars.fontWeight.semibold,
});

export const subValue = style({
  color: vars.color.text,
  fontVariantNumeric: "tabular-nums",
  fontWeight: vars.fontWeight.bold,
  marginLeft: "0.3em",
});
