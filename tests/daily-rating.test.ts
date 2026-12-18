import assert from "node:assert/strict";
import { test } from "node:test";
import {
  difficultyLevel,
  knownnessFactor,
  rateDailyCards,
  REFERENCE_FLOOR_YEARS,
  REFERENCE_VIEWS,
  referenceSigma,
} from "../lib/daily-rating";
import { MAX_YEAR } from "../lib/hidden-posterior";

/** Cards with these years and unknown views (so the plain ±). */
const years = (ys: number[]) => ys.map((year) => ({ pageViews: null, year }));
const rateDailyYears = (ys: number[]) => rateDailyCards(years(ys));

test("difficulty levels: lower par is harder", () => {
  assert.equal(difficultyLevel(120), 1);
  assert.equal(difficultyLevel(100), 1);
  assert.equal(difficultyLevel(99.9), 2);
  assert.equal(difficultyLevel(93), 3);
  assert.equal(difficultyLevel(88), 4);
  assert.equal(difficultyLevel(80), 5);
});

test("par: expected Prior bits, weighted by the chance of reaching each card", () => {
  // Far-apart modern cards: always placed right, so every card counts.
  const easy = rateDailyYears([1700, 1800, 1900, 2000]);
  assert.ok(easy.rawPar > 2.9 && easy.rawPar <= 3, `${easy.rawPar}`);
  // Each card earns log₂(range ÷ σ√(2π)) − ½ nat: e.g. 1900 at about ±19.
  const one = rateDailyYears([1900]);
  const range = MAX_YEAR + 3000 + 1;
  const sigma = Math.hypot(REFERENCE_FLOOR_YEARS, 0.15 * (MAX_YEAR + 1 - 1900));
  const expected =
    Math.log2(range / (sigma * Math.sqrt(2 * Math.PI))) - 0.5 / Math.LN2;
  assert.ok(Math.abs(one.par - expected) < 0.05, `${one.par} vs ${expected}`);
  // Crowded cards: mistakes likely, so later cards count less.
  const crowded = rateDailyYears([
    1900, 1905, 1902, 1908, 1903, 1906, 1901, 1907,
  ]);
  assert.ok(crowded.rawPar < 5, `${crowded.rawPar}`);
  // Deterministic.
  assert.deepEqual(
    rateDailyYears([1789, 2014, 1367]),
    rateDailyYears([1789, 2014, 1367]),
  );
});

test("reference ±: a floor of a few years for recent cards", () => {
  // Last year's card: 15% of its age would be well under a year.
  const recent = referenceSigma(MAX_YEAR - 1);
  assert.ok(recent >= REFERENCE_FLOOR_YEARS, `${recent}`);
  assert.ok(recent < REFERENCE_FLOOR_YEARS + 0.5, `${recent}`);
  // Old cards: the floor makes no real difference.
  const old = referenceSigma(1500);
  const plain = 0.15 * (MAX_YEAR + 1 - 1500);
  assert.ok(Math.abs(old - plain) / plain < 0.01, `${old} vs ${plain}`);
});

test("reference ±: narrower for well-known cards, wider for obscure ones", () => {
  assert.equal(knownnessFactor(null), 1);
  assert.equal(knownnessFactor(REFERENCE_VIEWS), 1);
  assert.ok(knownnessFactor(REFERENCE_VIEWS * 10) < 1);
  assert.ok(knownnessFactor(REFERENCE_VIEWS / 10) > 1);
  // Kept within ½× and 2.5×.
  assert.equal(knownnessFactor(1e12), 0.5);
  assert.equal(knownnessFactor(1), 2.5);
  // So a famous card is worth more bits to the reference player.
  const famous = rateDailyCards([{ pageViews: 1_000_000, year: 1800 }]);
  const obscure = rateDailyCards([{ pageViews: 2_000, year: 1800 }]);
  assert.ok(famous.par > obscure.par, `${famous.par} vs ${obscure.par}`);
});
