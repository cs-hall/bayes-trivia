/**
 * The year bins the posterior engine works on.
 *
 * From LINEAR_FROM (1000 BCE) onwards every year is its own bin. Earlier,
 * bins grow with age (years before AGE_ORIGIN) by a fixed ratio, so deep time
 * costs a few thousand bins rather than millions: about 6 years wide at
 * 1000 BCE, 25 at 10,000 BCE, and ~400,000 at 200 million BCE.
 *
 * Bins are global and numbered by a key that increases with the year, so
 * every board uses the same bins and a year's bin is found in O(1). Card
 * selection keeps two cards out of the same bin (the order of two cards in
 * one bin would be undecidable).
 */

/** Years from this one on get one bin each. */
export const LINEAR_FROM = -1000;
/** Ages are counted back from this fixed year, so the bins never move. */
const AGE_ORIGIN = 2100;
/** Each older bin is this much wider than the one after it. */
const RATIO = 1.002;
const LOG_RATIO = Math.log(RATIO);
const LINEAR_EDGE = LINEAR_FROM - 0.5;
const LINEAR_EDGE_AGE = AGE_ORIGIN - LINEAR_EDGE;
/** Keys of the age bins sit below every year's key. */
const FIRST_AGE_KEY = LINEAR_FROM - 1;

/** The upper edge of age bin k (k = 0 is the newest). */
function ageEdge(k: number): number {
  return AGE_ORIGIN - LINEAR_EDGE_AGE * Math.exp(k * LOG_RATIO);
}

/** The bin a year falls in: the year itself from 1000 BCE on, a negative
 * key below LINEAR_FROM for earlier years. Keys increase with the year. */
export function yearBinKey(year: number): number {
  if (year >= LINEAR_EDGE) return Math.floor(year + 0.5);
  const k = Math.floor(
    Math.log((AGE_ORIGIN - year) / LINEAR_EDGE_AGE) / LOG_RATIO,
  );
  return FIRST_AGE_KEY - Math.max(0, k);
}

/** [lower edge, upper edge] of a bin. */
export function binEdges(key: number): [number, number] {
  if (key >= LINEAR_FROM) return [key - 0.5, key + 0.5];
  const k = FIRST_AGE_KEY - key;
  return [ageEdge(k + 1), ageEdge(k)];
}

export interface YearGrid {
  /** Bin centres (the year itself for single-year bins). */
  centres: Float64Array;
  /** size + 1 edges: bin j spans edges[j]..edges[j + 1]. */
  edges: Float64Array;
  /** Key of bin 0; bin j has key firstKey + j. */
  firstKey: number;
  widths: Float64Array;
}

/** The bins covering lo..hi, plus one spare bin at each end. */
export function buildYearGrid(lo: number, hi: number): YearGrid {
  const firstKey = yearBinKey(lo) - 1;
  const lastKey = yearBinKey(hi) + 1;
  const size = lastKey - firstKey + 1;
  const centres = new Float64Array(size);
  const edges = new Float64Array(size + 1);
  const widths = new Float64Array(size);
  for (let j = 0; j < size; j += 1) {
    const key = firstKey + j;
    const [a, b] = binEdges(key);
    edges[j] = a;
    edges[j + 1] = b;
    widths[j] = b - a;
    centres[j] = key >= LINEAR_FROM ? key : (a + b) / 2;
  }
  return { centres, edges, firstKey, widths };
}
