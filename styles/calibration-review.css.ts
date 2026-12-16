import { createVar, style } from "@vanilla-extract/css";
import { darkMode } from "./foundation";
import { vars } from "./theme.css";

const outsideColor = createVar();

/** An index card: paper, ink edge, a ruled header line. */
export const review = style({
  vars: { [outsideColor]: "#eb6834" },
  ...darkMode({ vars: { [outsideColor]: "#d95926" } }),
  // Opaque, so the card-to-chart lines pass behind the review rather than
  // showing through.
  background: vars.color.paper,
  border: `1px solid ${vars.color.paperEdge}`,
  borderTop: `0.3125rem solid ${vars.color.ink}`,
  color: vars.color.ink,
  display: "flex",
  flexDirection: "column",
  fontFamily: vars.font.serif,
  gap: "0.75rem",
  padding: "0 1.25rem 1.125rem",
  position: "relative",
  width: "100%",
});

/** Collapsed: the header and the score only. */
export const reviewCollapsed = style([review, { paddingBottom: "0.875rem" }]);

/** "DAILY · DEC 16TH 2026 ........ EASY (1/5) · PAR 130" */
export const cardHeader = style({
  alignItems: "center",
  borderBottom: `1px solid ${vars.color.paperRule}`,
  color: vars.color.inkMuted,
  display: "flex",
  fontFamily: vars.font.ledger,
  fontSize: "0.8125rem",
  gap: "0.75rem",
  justifyContent: "space-between",
  letterSpacing: "0.02em",
  margin: "0 -1.25rem",
  padding: "0.4375rem 0.75rem 0.4375rem 1.25rem",
  textTransform: "uppercase",
});

export const cardHeaderLeft = style({ color: vars.color.ink });

export const cardHeaderRight = style({
  alignItems: "center",
  display: "flex",
  gap: "0.625rem",
  whiteSpace: "nowrap",
});

export const collapseButton = style({
  background: "transparent",
  border: `1px solid ${vars.color.paperRule}`,
  borderRadius: "0.125rem",
  color: vars.color.inkMuted,
  cursor: "pointer",
  fontFamily: vars.font.ledger,
  fontSize: "0.75rem",
  padding: "0.0625rem 0.4375rem",
  textTransform: "none",
  whiteSpace: "nowrap",
  selectors: { "&:hover": { color: vars.color.ink } },
});

export const headline = style({
  alignItems: "baseline",
  display: "flex",
  gap: vars.space.md,
  justifyContent: "space-between",
  paddingTop: "0.25rem",
});

/** This game / All games, as file tabs on a rule. */
export const tabs = style({
  borderBottom: `1px solid ${vars.color.paperRule}`,
  display: "flex",
  gap: "1.25rem",
  marginTop: "0.25rem",
});

export const tab = style({
  background: "transparent",
  border: "none",
  borderBottom: "2px solid transparent",
  color: vars.color.inkMuted,
  cursor: "pointer",
  fontFamily: vars.font.ledger,
  fontSize: "0.875rem",
  marginBottom: "-1px",
  padding: "0.25rem 0",
  whiteSpace: "nowrap",
  selectors: {
    '&[aria-selected="true"]': {
      borderBottomColor: vars.color.ink,
      color: vars.color.ink,
    },
    "&:hover": { color: vars.color.ink },
  },
});

export const best = style({
  color: vars.color.inkMuted,
  fontSize: vars.fontSize.md,
  whiteSpace: "nowrap",
});

export const muted = style({
  color: vars.color.inkMuted,
  fontSize: "0.875rem",
});

export const metrics = style({
  display: "flex",
  flexDirection: "column",
  fontSize: "0.9375rem",
  gap: "0.375rem",
  lineHeight: 1.4,
  margin: 0,
  paddingLeft: "1.125rem",
});

// ---- Funnel chart --------------------------------------------------------

export const funnelBox = style({
  width: "100%",
});

export const bandOuter = style({
  fill: vars.color.ink,
  opacity: 0.06,
});

export const bandInner = style({
  fill: vars.color.ink,
  opacity: 0.1,
});

export const zeroLine = style({
  stroke: vars.color.ink,
  strokeOpacity: 0.3,
});

export const tick = style({
  fill: vars.color.inkMuted,
  fontFamily: vars.font.serif,
  fontSize: "11px",
  fontVariantNumeric: "tabular-nums lining-nums",
});

export const axisTitle = style({
  fill: vars.color.inkMuted,
  fontFamily: vars.font.serif,
  fontSize: "11px",
  fontStyle: "italic",
});

export const dot = style({
  fill: vars.color.ink,
  fillOpacity: 0.8,
  stroke: vars.color.paper,
  strokeWidth: 1.5,
});

/** Missed by more than twice the player's ±. */
export const dotOutside = style([
  dot,
  {
    fill: outsideColor,
    fillOpacity: 1,
  },
]);
