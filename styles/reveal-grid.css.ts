import { style } from "@vanilla-extract/css";
import { vars } from "./theme.css";

/** Prior | → | Posterior, as wide as the card (7rem on a phone). */
export const grid = style({
  alignItems: "baseline",
  columnGap: "0.125rem",
  display: "grid",
  fontFamily: vars.font.body,
  fontSize: "0.6875rem",
  fontVariantNumeric: "tabular-nums",
  gridTemplateColumns: "minmax(0, 1fr) auto minmax(0, 1fr)",
  justifyItems: "center",
  lineHeight: 1.25,
  maxWidth: vars.size.cardWidth,
  width: "100%",
});

const clip = style({
  maxWidth: "100%",
  overflow: "hidden",
  textOverflow: "ellipsis",
  whiteSpace: "nowrap",
});

// Not clipped: "Posterior" may run a hair into the arrow column.
export const head = style({
  fontSize: "0.625rem",
  fontWeight: vars.fontWeight.semibold,
  opacity: 0.75,
  whiteSpace: "nowrap",
});

export const year = style([
  clip,
  { color: vars.color.text, fontWeight: vars.fontWeight.semibold },
]);

export const spread = style([clip, { fontSize: "0.625rem", opacity: 0.8 }]);

export const arrow = style({ opacity: 0.6 });

export const bits = style([
  clip,
  {
    color: vars.color.text,
    fontWeight: vars.fontWeight.bold,
    marginTop: "0.125rem",
  },
]);

export const unit = style({
  fontSize: "0.5625rem",
  fontWeight: vars.fontWeight.regular,
  opacity: 0.7,
});

/** "bits" between the two values. */
export const middleLabel = style({
  fontSize: "0.5625rem",
  opacity: 0.65,
});

/** "bits" on its own line under the row. */
export const footLabel = style({
  fontSize: "0.5625rem",
  gridColumn: "1 / -1",
  lineHeight: 1,
  opacity: 0.65,
});

export const good = style({ color: vars.color.success });
export const bad = style({ color: vars.color.danger });

/** "bits" under a value. */
export const unitBelow = style({
  fontSize: "0.5625rem",
  lineHeight: 1,
  opacity: 0.65,
});
