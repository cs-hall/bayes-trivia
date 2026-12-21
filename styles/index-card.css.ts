import { createVar, globalStyle, style } from "@vanilla-extract/css";
import { focusedCard, indexFace } from "./item-card.css";
import { vars } from "./theme.css";

/** Green for a card placed right, red for a misplaced one. */
export const statusColor = createVar();

export const card = style({
  background: vars.color.paper,
  border: `1px solid ${vars.color.paperEdge}`,
  borderTop: `0.3125rem solid ${statusColor}`,
  boxSizing: "border-box",
  color: vars.color.ink,
  cursor: "pointer",
  display: "flex",
  flex: "1 1 auto",
  flexDirection: "column",
  position: "relative",
  // A little wider than a playing card: the title and years need the room.
  width: `calc(${vars.size.cardWidth} + 2.5rem)`,
  userSelect: "none",
  WebkitUserSelect: "none",
});

export const correct = style({ vars: { [statusColor]: vars.color.truth } });
export const incorrect = style({ vars: { [statusColor]: vars.color.miss } });
/** Not placed yet (the card about to be placed): an ink rule. */
export const unplaced = style({ vars: { [statusColor]: vars.color.ink } });

export const header = style({
  alignItems: "baseline",
  borderBottom: `1px solid ${vars.color.paperRule}`,
  display: "flex",
  fontFamily: vars.font.ledger,
  fontSize: "0.75rem",
  justifyContent: "space-between",
  letterSpacing: "0.02em",
  padding: "0.3125rem 0.625rem",
});

export const category = style({
  color: vars.color.inkMuted,
  overflow: "hidden",
  textOverflow: "ellipsis",
  textTransform: "uppercase",
  whiteSpace: "nowrap",
});

export const number = style({
  color: vars.color.inkMuted,
  flex: "none",
  marginLeft: "0.5rem",
  fontVariantNumeric: "tabular-nums",
});

export const title = style({
  fontFamily: vars.font.serif,
  fontSize: "0.9375rem",
  fontWeight: 600,
  lineHeight: 1.22,
  padding: "0.5rem 0.625rem 0",
});

export const subtitle = style({
  color: vars.color.inkMuted,
  fontFamily: vars.font.serif,
  fontSize: "0.75rem",
  lineHeight: 1.3,
  padding: "0.125rem 0.625rem 0",
});

/**
 * The picture uses the card's full width (tall ones are capped), centred in
 * whatever height the row leaves, so a wide picture on a card beside a tall
 * one doesn't leave a gap below it.
 */
export const photoWell = style({
  alignItems: "center",
  display: "flex",
  flex: "1 1 auto",
  justifyContent: "center",
  padding: "0.625rem 0.75rem 0.625rem",
});

export const photo = style({
  background: vars.color.photoMount,
  // A white mount, like a print tipped into the card.
  border: `0.1875rem solid ${vars.color.photoMount}`,
  boxShadow: `0 0 0 0.5px ${vars.color.paperRule}, 0 0.125rem 0.25rem rgba(0, 0, 0, 0.12)`,
  boxSizing: "border-box",
  display: "block",
  height: "auto",
  maxHeight: `calc(${vars.size.cardWidth} * 0.8)`,
  maxWidth: "100%",
  objectFit: "contain",
  width: "auto",
});

export const tiltLeft = style({ transform: "rotate(-1.8deg)" });
export const tiltRight = style({ transform: "rotate(1.5deg)" });

export const readout = style({
  marginTop: "auto",
});

globalStyle(`${photoWell} + ${readout}`, { marginTop: 0 });

export const years = style({
  alignItems: "baseline",
  borderTop: `1px solid ${vars.color.paperRule}`,
  display: "flex",
  flexWrap: "wrap",
  fontFamily: vars.font.serif,
  fontVariantNumeric: "tabular-nums lining-nums",
  columnGap: "0.4375rem",
  margin: "0 0.625rem",
  padding: "0.3125rem 0 0.25rem",
});

export const actual = style({
  color: statusColor,
  fontSize: "1.25rem",
  fontWeight: 600,
  lineHeight: 1.1,
});

export const priorPosterior = style({
  color: vars.color.inkMuted,
  fontSize: "0.8125rem",
  whiteSpace: "nowrap",
});

export const bits = style({
  background: vars.color.ledgerBand,
  display: "flex",
  fontFamily: vars.font.mono,
  fontSize: "0.75rem",
  fontVariantNumeric: "tabular-nums",
  justifyContent: "space-between",
  padding: "0.1875rem 0.625rem",
  whiteSpace: "nowrap",
});

export const bitsLabel = style({ color: vars.color.inkMuted });
export const gain = style({ color: vars.color.truth });
export const loss = style({ color: vars.color.miss });

// The tapped card keeps its square corners.
globalStyle(`${card}${focusedCard}`, {
  borderRadius: 0,
  boxShadow: `0 0 0 3px ${vars.color.ink}`,
});

/**
 * Best / worst prior (bottom left) and learning (bottom right): sticky notes
 * stuck over the card's bottom edge, a little askew.
 */
export const note = style({
  bottom: 0,
  boxShadow: "0 0.125rem 0.25rem rgba(0, 0, 0, 0.18)",
  color: vars.color.noteInk,
  fontFamily: vars.font.ledger,
  fontSize: "0.75rem",
  lineHeight: 1.15,
  padding: "0.375rem 0.5rem 0.3125rem",
  pointerEvents: "none",
  position: "absolute",
  textAlign: "center",
  // Two notes side by side on one card: each takes under half its width.
  maxWidth: "46%",
  zIndex: 2,
  // A darker strip along the top, where a sticky note's glue is.
  backgroundImage:
    "linear-gradient(180deg, rgba(0, 0, 0, 0.07) 0, rgba(0, 0, 0, 0.07) 0.25rem, transparent 0.25rem)",
});

export const priorNote = style({
  left: "0.375rem",
  // Stuck on below the bits strip, clear of its figures.
  transform: "translateY(90%) rotate(-3deg)",
});

export const learningNote = style({
  right: "0.375rem",
  transform: "translateY(90%) rotate(2.5deg)",
});

export const bestNote = style({ background: vars.color.noteBest });
export const worstNote = style({ background: vars.color.noteWorst });

// On the card about to be placed (a fixed-size card face), the picture
// takes the height the text leaves, but never less than a small print, so
// long text can't squeeze it away; the title stops at three lines and the
// description at two (the card's panel has them in full).
globalStyle(`${indexFace} ${photoWell}`, {
  flex: "1 1 0",
  minHeight: "4.25rem",
});
globalStyle(`${indexFace} ${photo}`, { maxHeight: "100%" });
globalStyle(`${indexFace} ${title}, ${indexFace} ${subtitle}`, {
  display: "-webkit-box",
  overflow: "hidden",
  WebkitBoxOrient: "vertical",
});
globalStyle(`${indexFace} ${title}`, { WebkitLineClamp: 3 });
globalStyle(`${indexFace} ${subtitle}`, { WebkitLineClamp: 2 });
