import { style } from "@vanilla-extract/css";
import { vars } from "./theme.css";

export const panel = style({
  background: vars.color.paper,
  border: `1px solid ${vars.color.paperEdge}`,
  borderTop: `0.3125rem solid ${vars.color.ink}`,
  boxShadow: "0 0.375rem 1.5rem rgba(0, 0, 0, 0.08)",
  boxSizing: "border-box",
  color: vars.color.ink,
  position: "relative",
  width: `min(100%, ${vars.size.contentWidth})`,
});

export const wide = style({
  width: `min(100%, ${vars.size.contentWidthWide})`,
});

export const header = style({
  alignItems: "center",
  borderBottom: `1px solid ${vars.color.paperRule}`,
  color: vars.color.inkMuted,
  display: "flex",
  fontFamily: vars.font.ledger,
  fontSize: "0.8125rem",
  gap: "0.75rem",
  justifyContent: "space-between",
  letterSpacing: "0.02em",
  padding: "0.4375rem 1.25rem",
  textTransform: "uppercase",
});

export const headerLeft = style({
  color: vars.color.ink,
  minWidth: 0,
});

export const headerRight = style({
  flex: "none",
  whiteSpace: "nowrap",
});

export const body = style({
  display: "flex",
  flexDirection: "column",
  gap: vars.space.lg,
  padding: "1.25rem 1.25rem 1.375rem",
});

/** Plain serif copy inside a panel. */
export const copy = style({
  color: vars.color.ink,
  fontFamily: vars.font.serif,
  fontSize: "1rem",
  lineHeight: 1.5,
  margin: 0,
});

/** A small Courier line under the actions ("Next in 6h 12m"). */
export const footnote = style({
  color: vars.color.inkMuted,
  fontFamily: vars.font.ledger,
  fontSize: "0.8125rem",
  letterSpacing: "0.04em",
  textAlign: "center",
  textTransform: "uppercase",
});
