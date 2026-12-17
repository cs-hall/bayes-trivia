import { style } from "@vanilla-extract/css";
import { media } from "./foundation";
import { vars } from "./theme.css";

export const breadcrumbs = style({
  alignItems: "center",
  display: "flex",
  flexWrap: "nowrap",
  gap: vars.space.xs,
  // On a card's header line, from the left.
  justifyContent: "flex-start",
  width: "100%",
});

export const breadcrumbItem = style({
  alignItems: "center",
  display: "inline-flex",
  gap: vars.space.xs,
  minWidth: 0,
  whiteSpace: "nowrap",
});

export const breadcrumbSeparator = style({
  color: vars.color.inkMuted,
  fontFamily: vars.font.ledger,
  fontSize: "0.8125rem",
});

/** In the ledger face, like the cards' header lines. */
export const breadcrumbLink = style({
  color: vars.color.inkMuted,
  fontFamily: vars.font.ledger,
  fontSize: "0.8125rem",
  fontWeight: 400,
  letterSpacing: "0.02em",
  lineHeight: vars.lineHeight.tight,
  textDecoration: "none",
  textTransform: "uppercase",
  selectors: {
    "&:hover": {
      color: vars.color.ink,
    },
  },
});

export const breadcrumbCurrent = style([
  breadcrumbLink,
  {
    color: vars.color.ink,
  },
]);

export const compactEllipsis = style({
  "@media": {
    [media.narrow]: {
      maxWidth: vars.size.compactBreadcrumbWidth,
    },
  },
});
