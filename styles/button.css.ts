import { style } from "@vanilla-extract/css";
import { vars } from "./theme.css";
import { action, actionContent, actionIcon, actionLabel } from "./ui.css";

/**
 * Buttons in the index-card style: an ink stamp with square corners in the
 * ledger face (see stamp below); minimal buttons are ink on paper.
 */
const stampLook = {
  background: vars.color.ink,
  borderColor: vars.color.ink,
  borderRadius: "0.125rem",
  boxShadow: "none",
  color: vars.color.paper,
  fontFamily: vars.font.ledger,
  selectors: {
    "&:hover": {
      background: `color-mix(in srgb, ${vars.color.ink} 86%, ${vars.color.paper})`,
      borderColor: vars.color.ink,
      color: vars.color.paper,
    },
  },
};

export const button = style([action({ tone: "primary" }), stampLook]);

export const fullWidth = style({
  width: "100%",
});

export const minimal = style({
  background: vars.color.paper,
  borderColor: vars.color.paperEdge,
  boxShadow: "none",
  color: vars.color.ink,
  selectors: {
    "&:hover": {
      background: `color-mix(in srgb, ${vars.color.ink} 6%, ${vars.color.paper})`,
      borderColor: vars.color.ink,
      color: vars.color.ink,
    },
  },
});

/**
 * Game-over actions in the index-card style: an ink stamp with square
 * corners in the ledger face. The minimal form is ink on paper.
 */
export const stamp = style(stampLook);

export const stampMinimal = style({
  background: vars.color.paper,
  borderColor: vars.color.paperEdge,
  color: vars.color.ink,
  selectors: {
    "&:hover": {
      background: `color-mix(in srgb, ${vars.color.ink} 6%, ${vars.color.paper})`,
      borderColor: vars.color.ink,
      color: vars.color.ink,
    },
  },
});

export const withTrailingIcon = style({
  justifyContent: "space-between",
});

export const content = actionContent;

export const label = actionLabel;

export const icon = actionIcon;
