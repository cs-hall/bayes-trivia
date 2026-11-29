/**
 * Daily difficulty: how a reference player would score on today's cards.
 *
 * The reference player knows every date to ±15% of its age (so ±5 years for
 * an event 33 years ago, ±375 for 500 BCE) and is calibrated: each prior is
 * centred on a random draw from that spread around the true year, with that
 * ± entered. They place each card in the slot the best-guess analysis rates
 * most likely, and their game ends after three mistakes, like a real one.
 *
 * Their average Prior bits over many seeded runs is the day's par; the
 * difficulty level (1–5) places the par among typical days.
 */

import { GameState } from "../types/game";
import { logScoreToBits } from "./bits-score";
import { drawNextCard } from "./game-selection";
import {
  buildHiddenBoard,
  hiddenGapProbabilities,
  MAX_YEAR,
  Prior,
  priorLogScore,
  resolveBounds,
} from "./hidden-posterior";
import { createSeededRandom } from "./seeded-random";

/** The reference player's ±, as a share of how long ago the event was. */
export const REFERENCE_SPREAD = 0.15;
export const REFERENCE_RUNS = 32;
const LIVES = 3;
const MAX_CARDS = 80;

/**
 * The years of the cards today's game deals, in order. Mirrors the board:
 * place `next` at its true spot (only the years matter for what's drawn),
 * promote `nextButOne`, draw a new one. Takes the freshly created daily state
 * (it isn't changed).
 */
export function dailyYearSequence(state: GameState, max = MAX_CARDS): number[] {
  let s: GameState = {
    ...state,
    played: [...state.played],
    recentDeckIds: [...state.recentDeckIds],
    usedQids: new Set(state.usedQids),
    usedYears: new Set(state.usedYears),
  };
  const years: number[] = [];
  while (s.next && years.length < max) {
    const card = s.next;
    years.push(card.year);
    const played = [
      ...s.played,
      {
        ...card,
        played: {
          correct: true,
          placementIndex: years.length - 1,
          showDate: false,
        },
      },
    ].sort((a, b) => a.year - b.year);
    s = {
      ...s,
      next: s.nextButOne,
      nextButOne: null,
      played,
      recentDeckIds: [...s.recentDeckIds],
      usedQids: new Set(s.usedQids),
      usedYears: new Set(s.usedYears),
    };
    s.nextButOne = drawNextCard(s);
  }
  return years;
}

export interface ReferenceResult {
  /** Average Prior bits of the reference player: the day's par. */
  par: number;
  /** Average number of cards they placed correctly. */
  rawPar: number;
}

/** One reference game on these years; returns its Prior bits and raw score. */
function referenceGame(years: number[], random: () => number) {
  const bounds = resolveBounds(null, null);
  const gauss = () =>
    Math.sqrt(-2 * Math.log(random() + 1e-12)) *
    Math.cos(2 * Math.PI * random());
  const placed: { prior: Prior; year: number }[] = [];
  let mistakes = 0;
  let correct = 0;
  let bits = 0;
  for (const year of years) {
    if (mistakes >= LIVES) break;
    const sigma = Math.max(1, REFERENCE_SPREAD * (MAX_YEAR + 1 - year));
    const prior = { mu: Math.round(year + gauss() * sigma), sigma };
    if (placed.length > 0) {
      const board = buildHiddenBoard(
        placed.map((p) => p.prior),
        bounds,
      );
      const odds = hiddenGapProbabilities(board, prior);
      const choice = odds.indexOf(Math.max(...odds));
      const truth = placed.filter((p) => p.year < year).length;
      if (choice === truth) correct += 1;
      else mistakes += 1;
    }
    bits += logScoreToBits(priorLogScore(prior, year, bounds), bounds);
    placed.push({ prior, year });
    placed.sort((a, b) => a.year - b.year);
  }
  return { bits, correct };
}

/** The reference player's average over seeded runs (the same for everyone
 * on the same day). */
export function rateDailyYears(
  years: number[],
  dateKey: string,
  runs = REFERENCE_RUNS,
): ReferenceResult {
  const random = createSeededRandom(`reference:${dateKey}`);
  let bits = 0;
  let correct = 0;
  for (let k = 0; k < runs; k += 1) {
    const game = referenceGame(years, random);
    bits += game.bits;
    correct += game.correct;
  }
  return { par: bits / runs, rawPar: correct / runs };
}

/**
 * Par Prior bits at the boundaries between levels: the quintiles of par over
 * 100 simulated days (Dec 2026 – Mar 2027, 32 runs each; par ranged 72–137),
 * so about a fifth of days fall in each level. Lower par = harder.
 */
export const LEVEL_CUTS = [103, 110, 117, 124];
export const LEVEL_NAMES = ["Easy", "Fair", "Medium", "Hard", "Very hard"];

/** 1 (easiest) to 5 (hardest). */
export function difficultyLevel(par: number): number {
  let level = 5;
  for (const cut of LEVEL_CUTS) if (par >= cut) level -= 1;
  return Math.max(1, Math.min(5, level));
}
