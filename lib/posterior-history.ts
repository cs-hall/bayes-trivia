/**
 * Posterior history: each card's posterior after every placement from its
 * own onwards, for the end-of-game view. Saved as the game goes, trimmed to
 * where the curve is not ~0, so a 20-card game costs well under a megabyte.
 */

import { HiddenBoard } from "./hidden-posterior";

/** A posterior on a stretch of the year grid, as density per year. */
export interface TrimmedCurve {
  /** Bin centres, ascending. */
  x: Float64Array;
  /** Density per year at each centre. */
  density: Float32Array;
}

/** Bins below this fraction of the peak are dropped from the ends. */
const TRIM = 1e-7;

export function trimCurve(
  board: Pick<HiddenBoard, "grid" | "widths">,
  mass: Float64Array,
): TrimmedCurve {
  let peak = 0;
  for (let j = 0; j < mass.length; j += 1) peak = Math.max(peak, mass[j]);
  const cutoff = peak * TRIM;
  let first = 0;
  while (first < mass.length - 1 && !(mass[first] > cutoff)) first += 1;
  let last = mass.length - 1;
  while (last > first && !(mass[last] > cutoff)) last -= 1;
  const density = new Float32Array(last - first + 1);
  for (let j = first; j <= last; j += 1) {
    density[j - first] = mass[j] / board.widths[j];
  }
  return { density, x: board.grid.slice(first, last + 1) };
}

/** Every card's posterior on a board, trimmed. */
export function trimBoard(board: HiddenBoard): TrimmedCurve[] {
  return board.marginals.map((mass) => trimCurve(board, mass));
}

/** Density per year at each x (linear between centres; 0 outside). */
export function sampleCurve(curve: TrimmedCurve, xs: number[]): number[] {
  const { density, x } = curve;
  const n = x.length;
  const half0 = n > 1 ? (x[1] - x[0]) / 2 : 0.5;
  const halfN = n > 1 ? (x[n - 1] - x[n - 2]) / 2 : 0.5;
  return xs.map((year) => {
    if (n === 0 || year < x[0] - half0 || year > x[n - 1] + halfN) return 0;
    if (year <= x[0]) return density[0];
    if (year >= x[n - 1]) return density[n - 1];
    // Binary search for the centres either side.
    let lo = 0;
    let hi = n - 1;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (x[mid] <= year) lo = mid;
      else hi = mid;
    }
    const t = (year - x[lo]) / (x[hi] - x[lo]);
    return density[lo] + (density[hi] - density[lo]) * t;
  });
}

/** Approximate bytes held by a set of histories. */
export function historyBytes(histories: Iterable<TrimmedCurve[]>): number {
  let bytes = 0;
  for (const curves of histories) {
    for (const curve of curves) {
      bytes += curve.density.byteLength + curve.x.byteLength + 16;
    }
  }
  return bytes;
}
