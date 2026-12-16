import { createVar, globalStyle, style } from "@vanilla-extract/css";
import { focusedCard } from "./item-card.css";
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
  // A little wider than a playing card: the title and years need the room.
  width: `calc(${vars.size.cardWidth} + 2.5rem)`,
  userSelect: "none",
  WebkitUserSelect: "none",
});

export const correct = style({ vars: { [statusColor]: vars.color.truth } });
export const incorrect = style({ vars: { [statusColor]: vars.color.miss } });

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

export const verdict = style({
  color: statusColor,
  textTransform: "uppercase",
});

export const number = style({
  color: vars.color.inkMuted,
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
  maxHeight: vars.size.cardWidth,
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
