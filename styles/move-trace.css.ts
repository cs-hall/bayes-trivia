import { style } from "@vanilla-extract/css";
import { vars } from "./theme.css";

/** The same red as a misplaced card's top rule. */
const red = vars.color.miss;

export const overlay = style({
  left: 0,
  overflow: "visible",
  pointerEvents: "none",
  position: "absolute",
  top: 0,
  // Above the cards, so the line to the moved card isn't hidden.
  zIndex: 5,
});

/** The highlight layer: behind the cards. */
export const overlayBehind = style([overlay, { zIndex: 0 }]);

export const band = style({
  fill: red,
  fillOpacity: 0.12,
});

export const edges = style({
  fill: "none",
  stroke: red,
  strokeLinecap: "round",
  strokeWidth: 2.5,
});

export const line = style({
  fill: "none",
  stroke: red,
  strokeLinecap: "round",
  strokeWidth: 2.5,
});

export const head = style({
  fill: "none",
  stroke: red,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  strokeWidth: 2.5,
});
