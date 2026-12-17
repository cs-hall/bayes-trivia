import { style } from "@vanilla-extract/css";
import { vars } from "./theme.css";

export const wrapper = style({
  display: "flex",
  flexDirection: "column",
  width: "100%",
});

/**
 * The text to copy, as a slip of paper in the index-card style, hanging
 * straight off the Close button so it reads as that button's drop-down.
 */
export const sheet = style({
  background: vars.color.paper,
  border: `1px solid ${vars.color.ink}`,
  borderRadius: 0,
  borderTop: "none",
  boxShadow: "0 0.25rem 1rem rgba(0, 0, 0, 0.12)",
  display: "flex",
  flexDirection: "column",
  gap: vars.space.sm,
  padding: vars.space.md,
});

export const preview = style({
  color: vars.color.ink,
  fontFamily: vars.font.ledger,
  fontSize: "0.875rem",
  lineHeight: 1.45,
  margin: 0,
  maxHeight: "40vh",
  overflow: "auto",
  textAlign: "left",
  userSelect: "text",
  whiteSpace: "pre-wrap",
  wordBreak: "break-word",
});

export const copyButton = style({
  alignSelf: "center",
  minWidth: "8rem",
});
