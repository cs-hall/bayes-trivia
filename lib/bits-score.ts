/**
 * Bits: how much more probability a guess put on the true year than a blind
 * guess would have. Per card, log₂(density at the true year ÷ blind density),
 * summed over the game. 0 = no better than blind; each bit is a factor of 2;
 * negative = worse than blind. No cap: a confident miss can cost thousands.
 */

import { YearBounds } from "./hidden-posterior";

/** With no lower bound set, the blind guess covers 3000 BCE to the end. */
export const BLIND_RANGE_START = -3000;

/** Natural-log density per year of a blind guess over the game's range. */
export function blindLogDensity(bounds: YearBounds): number {
  const start = Number.isFinite(bounds.min) ? bounds.min : BLIND_RANGE_START;
  return -Math.log(Math.max(1, bounds.max - start + 1));
}

/** A natural-log density per year at the true year, as bits over blind. */
export function logScoreToBits(logScore: number, bounds: YearBounds): number {
  return (logScore - blindLogDensity(bounds)) / Math.LN2;
}

/** "12.3", "−4.0", "−28,841": one decimal below 100, whole numbers above. */
export function formatBits(bits: number): string {
  if (!Number.isFinite(bits)) return bits > 0 ? "∞" : "−∞";
  const text =
    Math.abs(bits) < 100
      ? Math.abs(bits).toFixed(1)
      : Math.round(Math.abs(bits)).toLocaleString("en-US");
  return bits < 0 && text !== "0.0" ? `−${text}` : text;
}
