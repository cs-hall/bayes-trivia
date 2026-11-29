/**
 * Hidden-date mode: the player never sees a card's year, only the order of
 * the placed cards. Each card i carries the player's prior N(mu_i, sigma_i).
 *
 *   p(Y_1..Y_n | order) ∝ Π N(Y_i; mu_i, sigma_i) · 1[Y_1 < Y_2 < ... < Y_n]
 *
 * The order constraints form a chain, so on a grid of (integer) years the
 * posterior is solved exactly by forward–backward with running sums.
 *
 * For a new card X, "X lands in gap g" (g = 0..n) has weight
 *   W_g(x) = P(Y_{g-1} < x < Y_g, rest ordered) / P(rest ordered)
 * which, for each x, sums to 1 over g: it is P(gap g | X = x). The odds for
 * a prior N(mu, sigma) are then Σ_x N(x; mu, sigma) · W_g(x).
 *
 * Everything runs in log space. When the order contradicts confident priors
 * the relevant probabilities can be far below 1e-308 (e.g. 1e-10000), which
 * would round to zero and leave a card with no posterior at all; their logs
 * are ordinary numbers, so the answer stays exact however extreme.
 */

import { normCdf } from "./gap-odds";
import { buildYearGrid, yearBinKey } from "./year-grid";

export const PRIOR_SIGMA_MIN = 0.5;
export const PRIOR_SIGMA_MAX = 5000;

/** No card can be dated after the current year. */
export const MAX_YEAR = new Date().getFullYear();

/**
 * Years every card is known to lie in (inclusive). Free play can restrict
 * the deck to a range; the cap at the current year always applies.
 */
export interface YearBounds {
  max: number;
  min: number;
}

export const DEFAULT_BOUNDS: YearBounds = { max: MAX_YEAR, min: -Infinity };

export function resolveBounds(
  min: number | null | undefined,
  max: number | null | undefined,
): YearBounds {
  return {
    max: Math.min(MAX_YEAR, max ?? MAX_YEAR),
    min: min ?? -Infinity,
  };
}

export interface Prior {
  mu: number;
  sigma: number;
}

export interface CardPosterior {
  /** Posterior CDF at a year (used to score the reveal). */
  cdf: (year: number) => number;
  mean: number;
  median: number;
  q05: number;
  q25: number;
  q75: number;
  q95: number;
  sd: number;
}

export interface HiddenBoard {
  bounds: YearBounds;
  /** Display domain for the timeline axis. */
  domain: [number, number];
  /** Grid of year bin centres (single years from 1000 BCE; wider before). */
  grid: Float64Array;
  /** size + 1 bin edges: bin j spans edges[j]..edges[j + 1]. */
  edges: Float64Array;
  /** Key (see year-grid) of bin 0. */
  firstKey: number;
  /** Bin widths in years. */
  widths: Float64Array;
  /** Normalised marginal posterior mass per card on the grid. */
  marginals: Float64Array[];
  /** The same, as natural logs (exact even where the mass underflows). */
  logMarginals: Float64Array[];
  posteriors: CardPosterior[];
  priors: Prior[];
  /** P(gap g | X = grid[j]) for g = 0..n. */
  gapGivenX: Float64Array[];
}

const LOG_SQRT_2PI = 0.5 * Math.log(2 * Math.PI);

/** log Φ(z), accurate far into the lower tail. */
function logNormCdf(z: number): number {
  if (z === -Infinity) return -Infinity;
  if (z > -30) return Math.log(normCdf(z));
  // Asymptotic series for the Mills ratio.
  const z2 = z * z;
  return (
    -0.5 * z2 -
    Math.log(-z) -
    LOG_SQRT_2PI +
    Math.log1p(-1 / z2 + 3 / (z2 * z2) - 15 / (z2 * z2 * z2))
  );
}

/** log(e^b − e^a) for a ≤ b. */
function logDiffExp(b: number, a: number): number {
  if (a === -Infinity) return b;
  if (!(b > a)) return -Infinity;
  return b + Math.log(-Math.expm1(a - b));
}

/** log P(a < Y ≤ b) for Y ~ N(mu, s), computed from the nearer tail so it
 * never rounds to zero. */
function logNormMassBetween(prior: Prior, a: number, b: number): number {
  const s = Math.max(prior.sigma, PRIOR_SIGMA_MIN);
  const za = (a - prior.mu) / s;
  const zb = (b - prior.mu) / s;
  if (za >= 0) return logDiffExp(logNormCdf(-za), logNormCdf(-zb));
  if (zb <= 0) return logDiffExp(logNormCdf(zb), logNormCdf(za));
  // A sliver around the centre of a very wide prior: Φ(zb) − Φ(za) would
  // lose all its digits, so use density × width.
  if (zb - za < 1e-4) {
    const mid = (za + zb) / 2;
    return -0.5 * mid * mid - LOG_SQRT_2PI + Math.log(zb - za);
  }
  return Math.log(normCdf(zb) - normCdf(za));
}

function logAddExp(a: number, b: number): number {
  if (a === -Infinity) return b;
  if (b === -Infinity) return a;
  return a > b
    ? a + Math.log1p(Math.exp(b - a))
    : b + Math.log1p(Math.exp(a - b));
}

/** log Σ exp(arr). */
function logSumExp(arr: Float64Array): number {
  let max = -Infinity;
  for (let j = 0; j < arr.length; j += 1) if (arr[j] > max) max = arr[j];
  if (max === -Infinity) return -Infinity;
  let sum = 0;
  for (let j = 0; j < arr.length; j += 1) sum += Math.exp(arr[j] - max);
  return max + Math.log(sum);
}

/** Subtract log Σ exp(arr) so it sums to 1; returns that log sum. */
function logNormaliseInPlace(arr: Float64Array): number {
  const total = logSumExp(arr);
  if (total === -Infinity) return total;
  for (let j = 0; j < arr.length; j += 1) arr[j] -= total;
  return total;
}

/** A prior's log mass per grid bin; years outside the bounds are −∞. */
function logBinMass(
  edges: Float64Array,
  prior: Prior,
  bounds: YearBounds = DEFAULT_BOUNDS,
) {
  const out = new Float64Array(edges.length - 1);
  for (let j = 0; j < out.length; j += 1) {
    const a = edges[j];
    const b = edges[j + 1];
    const inside = b > bounds.min - 0.5 && a < bounds.max + 0.5;
    out[j] = inside ? logNormMassBetween(prior, a, b) : -Infinity;
  }
  return out;
}

/** Index of the board bin holding a year, or −1 off the grid. */
export function binIndex(board: HiddenBoard, year: number): number {
  const j = yearBinKey(year) - board.firstKey;
  return j >= 0 && j < board.grid.length ? j : -1;
}

/** The nearest board bin to a year (clamped to the grid). */
export function nearestBin(board: HiddenBoard, year: number): number {
  const j = yearBinKey(year) - board.firstKey;
  return Math.max(0, Math.min(board.grid.length - 1, j));
}

/**
 * Density per year of grid masses at the given years, linear between bin
 * centres (so zoomed-in curves stay smooth) and 0 off the grid. Comparable
 * across boards with different grids.
 */
export function densityOnGrid(
  board: HiddenBoard,
  mass: Float64Array,
  xs: number[],
): number[] {
  const { grid, widths } = board;
  const size = grid.length;
  const at = (j: number) => (j >= 0 && j < size ? mass[j] / widths[j] : 0);
  return xs.map((x) => {
    if (x < board.edges[0] || x > board.edges[size]) return 0;
    let j = nearestBin(board, x);
    // Interpolate between the two centres either side of x.
    if (x < grid[j]) j -= 1;
    if (j < 0) return at(0) * Math.max(0, 1 - (grid[0] - x) / widths[0]);
    if (j >= size - 1) {
      const last = size - 1;
      return at(last) * Math.max(0, 1 - (x - grid[last]) / widths[last]);
    }
    const t = (x - grid[j]) / (grid[j + 1] - grid[j]);
    return at(j) + (at(j + 1) - at(j)) * t;
  });
}

/** exp of a normalised log array. */
function expArray(arr: Float64Array) {
  const out = new Float64Array(arr.length);
  for (let j = 0; j < arr.length; j += 1) out[j] = Math.exp(arr[j]);
  return out;
}

function quantile(mass: Float64Array, grid: Float64Array, q: number): number {
  let total = 0;
  for (let j = 0; j < mass.length; j += 1) total += mass[j];
  // No mass at all: say so rather than report the grid's last year.
  if (!(total > 0)) return NaN;
  let acc = 0;
  for (let j = 0; j < mass.length; j += 1) {
    acc += mass[j];
    if (acc >= q * total) return grid[j];
  }
  return grid[grid.length - 1];
}

export function buildHiddenBoard(
  priors: Prior[],
  bounds: YearBounds = DEFAULT_BOUNDS,
  /** Extra years the grid must cover (e.g. true years, once revealed). */
  cover: number[] = [],
): HiddenBoard {
  const n = priors.length;
  let lo = Infinity;
  let hi = -Infinity;
  for (const p of priors) {
    lo = Math.min(lo, p.mu - 6 * p.sigma);
    hi = Math.max(hi, p.mu + 6 * p.sigma);
  }
  for (const year of cover) {
    lo = Math.min(lo, year - 1);
    hi = Math.max(hi, year + 1);
  }
  if (n === 0) {
    lo = 0;
    hi = 1;
  }
  hi = Math.min(hi, bounds.max + 1);
  lo = Math.max(lo, bounds.min - 1);
  if (!(hi - lo >= 10)) {
    // Priors all outside the bounds: cover the bounds themselves.
    lo = Number.isFinite(bounds.min) ? bounds.min - 1 : hi - 10;
    hi = Math.max(hi, lo + 10);
  }
  const { centres: grid, edges, firstKey, widths } = buildYearGrid(lo, hi);
  const size = grid.length;

  const logP = priors.map((p) => logBinMass(edges, p, bounds));

  // Forward: F_i ∝ p_i(y) Σ_{y' < y} F_{i-1}(y'). fBelow[i][j] keeps
  // log Σ_{j' < j} F_{i-1}(j'), reused for the gap weights.
  const F: Float64Array[] = [];
  const fBelow: Float64Array[] = [];
  const logF: number[] = [];
  for (let i = 0; i < n; i += 1) {
    const f = new Float64Array(size);
    const below = new Float64Array(size);
    if (i === 0) {
      f.set(logP[0]);
      below.fill(0);
    } else {
      let cum = -Infinity;
      const prev = F[i - 1];
      for (let j = 0; j < size; j += 1) {
        below[j] = cum;
        f[j] = logP[i][j] + cum;
        cum = logAddExp(cum, prev[j]);
      }
    }
    const total = logNormaliseInPlace(f);
    logF.push((i === 0 ? 0 : logF[i - 1]) + total);
    F.push(f);
    fBelow.push(below);
  }

  // Backward: R_i ∝ p_i(y) Σ_{y' > y} R_{i+1}(y'). rAbove[i][j] keeps
  // log Σ_{j' > j} R_{i+1}(j') (0 for the last card: nothing above).
  const R: Float64Array[] = new Array(n);
  const rAbove: Float64Array[] = new Array(n);
  const logR: number[] = new Array(n);
  for (let i = n - 1; i >= 0; i -= 1) {
    const r = new Float64Array(size);
    const above = new Float64Array(size);
    if (i === n - 1) {
      r.set(logP[i]);
      above.fill(0);
    } else {
      let cum = -Infinity;
      const next = R[i + 1];
      for (let j = size - 1; j >= 0; j -= 1) {
        above[j] = cum;
        r[j] = logP[i][j] + cum;
        cum = logAddExp(cum, next[j]);
      }
    }
    const total = logNormaliseInPlace(r);
    logR[i] = (i === n - 1 ? 0 : logR[i + 1]) + total;
    R[i] = r;
    rAbove[i] = above;
  }
  const logZ = n > 0 ? logF[n - 1] : 0;

  // Marginals: F_i(y) · Σ_{y' > y} R_{i+1}(y')
  const logMarginals: Float64Array[] = [];
  const marginals: Float64Array[] = [];
  for (let i = 0; i < n; i += 1) {
    const m = new Float64Array(size);
    for (let j = 0; j < size; j += 1) m[j] = F[i][j] + rAbove[i][j];
    logNormaliseInPlace(m);
    logMarginals.push(m);
    marginals.push(expArray(m));
  }

  // P(gap g | X = x): (Σ F_{g-1} below x) · (Σ R_g above x) with the chain
  // scales restored, normalised over g at each x.
  const logW: Float64Array[] = [];
  for (let g = 0; g <= n; g += 1) {
    const w = new Float64Array(size);
    const scale =
      (g >= 1 ? logF[g - 1] : 0) + (g <= n - 1 ? logR[g] : 0) - logZ;
    // Left: Σ_{j' < j} F_{g-1}(j') is fBelow[g] (or, past the last card,
    // a running sum over F_{n-1}). Right: Σ_{j' > j} R_g(j') is rAbove[g-1]
    // (or, before the first card, a running sum over R_0).
    let leftCum = -Infinity;
    let rightAll: Float64Array | null = null;
    if (g === 0 && n > 0) {
      rightAll = new Float64Array(size);
      let cum = -Infinity;
      for (let j = size - 1; j >= 0; j -= 1) {
        rightAll[j] = cum;
        cum = logAddExp(cum, R[0][j]);
      }
    }
    for (let j = 0; j < size; j += 1) {
      let left: number;
      if (g === 0) left = 0;
      else if (g < n) left = fBelow[g][j];
      else {
        left = leftCum;
        leftCum = logAddExp(leftCum, F[n - 1][j]);
      }
      const right =
        g === n
          ? 0
          : g === 0
            ? (rightAll as Float64Array)[j]
            : rAbove[g - 1][j];
      w[j] = left + right + scale;
    }
    logW.push(w);
  }
  const gapGivenX: Float64Array[] = logW.map(() => new Float64Array(size));
  for (let j = 0; j < size; j += 1) {
    let total = -Infinity;
    for (let g = 0; g <= n; g += 1) total = logAddExp(total, logW[g][j]);
    if (total === -Infinity) continue;
    for (let g = 0; g <= n; g += 1) {
      gapGivenX[g][j] = Math.exp(logW[g][j] - total);
    }
  }

  const posteriors: CardPosterior[] = marginals.map((m) => {
    let mean = 0;
    for (let j = 0; j < size; j += 1) mean += m[j] * grid[j];
    let variance = 0;
    for (let j = 0; j < size; j += 1) variance += m[j] * (grid[j] - mean) ** 2;
    const cumulative = new Float64Array(size);
    let acc = 0;
    for (let j = 0; j < size; j += 1) {
      acc += m[j];
      cumulative[j] = acc;
    }
    return {
      cdf: (year: number) => {
        const idx = yearBinKey(year) - firstKey;
        if (idx < 0) return 0;
        if (idx >= size) return 1;
        // Mid-bin: half of the bin containing the year.
        return cumulative[idx] - m[idx] / 2;
      },
      mean,
      median: quantile(m, grid, 0.5),
      q05: quantile(m, grid, 0.05),
      q25: quantile(m, grid, 0.25),
      q75: quantile(m, grid, 0.75),
      q95: quantile(m, grid, 0.95),
      sd: Math.sqrt(variance),
    };
  });

  let dLo = Infinity;
  let dHi = -Infinity;
  for (const p of posteriors) {
    dLo = Math.min(dLo, p.q05);
    dHi = Math.max(dHi, p.q95);
  }
  if (!Number.isFinite(dLo)) {
    dLo = 0;
    dHi = 1;
  }
  const pad = Math.max((dHi - dLo) * 0.12, 40);

  return {
    bounds,
    domain: [
      Math.max(dLo - pad, bounds.min - pad * 0.25),
      Math.min(dHi + pad, bounds.max + pad * 0.25),
    ],
    edges,
    firstKey,
    gapGivenX,
    grid,
    logMarginals,
    marginals,
    posteriors,
    priors,
    widths,
  };
}

/** Gap odds for a prior N(mu, sigma) on the current hidden board. */
/** A prior as normalised mass on a board's grid, truncated to its bounds. */
export function priorMassOnGrid(board: HiddenBoard, prior: Prior) {
  // A prior far outside the bounds piles up at the nearest allowed year.
  const log = logBinMass(board.edges, prior, board.bounds);
  logNormaliseInPlace(log);
  return expArray(log);
}

export function hiddenGapProbabilities(board: HiddenBoard, prior: Prior) {
  const { edges, grid, gapGivenX } = board;
  const size = grid.length;
  const logMass = logBinMass(edges, prior, board.bounds);
  // The grid only spans the placed cards' priors. The rest of the allowed
  // years lie below every card (first slot) or above every card (last slot).
  const gridLo = edges[0];
  const gridHi = edges[size];
  const lo = Number.isFinite(board.bounds.min)
    ? board.bounds.min - 0.5
    : -Infinity;
  const hi = board.bounds.max + 0.5;
  const logLeftTail =
    lo < gridLo ? logNormMassBetween(prior, lo, gridLo) : -Infinity;
  const logRightTail =
    hi > gridHi ? logNormMassBetween(prior, gridHi, hi) : -Infinity;
  // Rescale by the largest term so nothing underflows; the prior is
  // truncated to the bounds, so renormalise at the end.
  let max = Math.max(logLeftTail, logRightTail);
  for (let j = 0; j < size; j += 1) max = Math.max(max, logMass[j]);
  if (max === -Infinity) return gapGivenX.map(() => 0);
  const leftTail = Math.exp(logLeftTail - max);
  const rightTail = Math.exp(logRightTail - max);
  const mass = logMass.map((v) => Math.exp(v - max));
  let total = leftTail + rightTail;
  for (let j = 0; j < size; j += 1) total += mass[j];
  const last = gapGivenX.length - 1;
  const probs = gapGivenX.map((w, g) => {
    let p = (g === 0 ? leftTail : 0) + (g === last ? rightTail : 0);
    for (let j = 0; j < size; j += 1) p += mass[j] * w[j];
    return p;
  });
  return total > 0 ? probs.map((p) => p / total) : probs;
}

/**
 * Log score of a prior at the true year: the natural log of the probability
 * the prior gave to that exact (whole) year, i.e. its N(mu, sigma) mass on
 * [year - 1/2, year + 1/2], renormalised to the known year bounds. Higher
 * (closer to 0) is better; a confident miss scores very low.
 */
/** Log posterior probability of the true year (per year), for a board card.
 * Exact (from the log marginals); the board's grid must cover the year, so
 * build it with the true years in `cover`. Off the grid: −∞. */
export function posteriorLogScore(
  board: HiddenBoard,
  index: number,
  year: number,
): number {
  const log = board.logMarginals[index];
  const bin = binIndex(board, year);
  if (!log || bin < 0) return -Infinity;
  return log[bin] - Math.log(board.widths[bin]);
}

export function priorLogScore(
  prior: Prior,
  year: number,
  bounds: YearBounds = DEFAULT_BOUNDS,
): number {
  const lo = Number.isFinite(bounds.min) ? bounds.min - 0.5 : -Infinity;
  const inside = logNormMassBetween(prior, lo, bounds.max + 0.5);
  return logNormMassBetween(prior, year - 0.5, year + 0.5) - inside;
}
