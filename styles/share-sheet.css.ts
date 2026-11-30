import { style } from "@vanilla-extract/css";
import { vars } from "./theme.css";

export const wrapper = style({
  display: "flex",
  flexDirection: "column",
  gap: vars.space.sm,
  width: "100%",
});

/** The pill holding the text to copy. */
export const sheet = style({
  background: vars.color.surface,
  border: `${vars.size.borderWidth} solid ${vars.color.border}`,
  borderRadius: "1rem",
  boxShadow: "0 0.25rem 1rem rgba(0, 0, 0, 0.12)",
  display: "flex",
  flexDirection: "column",
  gap: vars.space.sm,
  padding: vars.space.md,
});

export const preview = style({
  color: vars.color.text,
  fontFamily: vars.font.body,
  fontSize: vars.fontSize.sm,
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
