import { style } from "@vanilla-extract/css";
import { vars } from "./theme.css";

export const toggle = style({
  alignItems: "center",
  background: vars.color.chip,
  border: `${vars.size.borderWidth} solid ${vars.color.border}`,
  borderRadius: "999px",
  color: vars.color.text,
  cursor: "pointer",
  display: "inline-flex",
  height: "2.25rem",
  justifyContent: "center",
  padding: 0,
  position: "fixed",
  right: `max(0.75rem, env(safe-area-inset-right))`,
  top: `max(0.75rem, env(safe-area-inset-top))`,
  width: "2.25rem",
  zIndex: 50,
  selectors: {
    "&:hover": { borderColor: vars.color.borderStrong },
    "&:focus-visible": { boxShadow: vars.shadow.focus, outline: "none" },
  },
});

export const icon = style({
  fill: "none",
  height: "1.125rem",
  stroke: "currentColor",
  strokeLinecap: "round",
  strokeLinejoin: "round",
  strokeWidth: 1.8,
  width: "1.125rem",
});
