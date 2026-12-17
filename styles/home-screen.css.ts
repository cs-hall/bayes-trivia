import { globalStyle, style } from "@vanilla-extract/css";
import { media } from "./foundation";
import { vars } from "./theme.css";

export const home = style({
  alignItems: "center",
  display: "flex",
  flexDirection: "column",
  justifyContent: "center",
  minHeight: "100%",
});

export const wrapper = style({
  alignItems: "center",
  display: "flex",
  flexDirection: "column",
  justifyContent: "center",
  marginLeft: "auto",
  marginRight: "auto",
  minHeight: "100dvh",
  padding: `0 ${vars.space.xl}`,
  position: "relative",
  textAlign: "center",
  width: `min(100%, ${vars.size.pageWidth})`,
  "@media": {
    [media.compact]: {
      padding: `0 ${vars.space.lg}`,
      width: "100%",
    },
  },
});

export const stage = style({
  alignItems: "center",
  display: "flex",
  flexDirection: "column",
  gap: vars.space["5xl"],
  width: `min(100%, ${vars.size.contentWidth})`,
});

export const actions = style({
  display: "flex",
  flexDirection: "column",
  gap: vars.space.lg,
  width: "100%",
});

/** The home card, with room below for the sticky note on its corner. */
export const card = style({
  marginBottom: "4rem",
  width: `min(100%, ${vars.size.contentWidthWide})`,
});

// The title, sized for the card.
globalStyle(`${card} h1`, { fontSize: "3.75rem" });

/**
 * The game this one is forked from, as a yellow sticky note stuck over the
 * card's bottom-right corner.
 */
export const originalLink = style({
  backgroundColor: vars.color.noteCredit,
  // A darker strip along the top, where a sticky note's glue is.
  backgroundImage:
    "linear-gradient(180deg, rgba(0, 0, 0, 0.07) 0, rgba(0, 0, 0, 0.07) 0.3125rem, transparent 0.3125rem)",
  bottom: 0,
  boxShadow: "0 0.25rem 0.625rem rgba(0, 0, 0, 0.18)",
  color: vars.color.noteInk,
  display: "flex",
  flexDirection: "column",
  fontFamily: vars.font.ledger,
  gap: "0.125rem",
  padding: "0.75rem 0.875rem 0.625rem",
  position: "absolute",
  right: "-2.5rem",
  textAlign: "left",
  textDecoration: "none",
  transform: "translateY(78%) rotate(2.5deg)",
  transition: "transform 160ms ease",
  width: "12.5rem",
  selectors: {
    "&:hover": {
      color: vars.color.noteInk,
      transform: "translateY(75%) rotate(1deg)",
    },
    "&:focus-visible": {
      boxShadow: vars.shadow.focus,
    },
  },
});

export const originalKicker = style({
  color: vars.color.noteInkMuted,
  fontSize: "0.6875rem",
  letterSpacing: "0.08em",
  textTransform: "uppercase",
});

export const originalName = style({
  fontFamily: vars.font.serif,
  fontSize: "1.25rem",
  fontWeight: 600,
  lineHeight: 1.1,
});

export const originalMeta = style({
  fontSize: "0.75rem",
  lineHeight: 1.3,
});

export const about = style({});
export const footer = style({
  bottom: 0,
  color: vars.color.textMuted,
  fontFamily: vars.font.ledger,
  fontSize: vars.fontSize.sm,
  margin: 0,
  left: "50%",
  marginTop: 0,
  paddingBottom: `calc(${vars.space.lg} + env(safe-area-inset-bottom, 0px))`,
  paddingLeft: vars.space.xl,
  paddingRight: vars.space.xl,
  position: "fixed",
  transform: "translateX(-50%)",
  width: `min(100%, ${vars.size.pageWidth})`,
  "@media": {
    [media.compact]: {
      paddingBottom: `calc(${vars.space.md} + env(safe-area-inset-bottom, 0px))`,
      paddingLeft: vars.space.lg,
      paddingRight: vars.space.lg,
      width: "100%",
    },
  },
});
