import assert from "node:assert/strict";
import { test } from "node:test";
import { difficultyLevel, rateDailyYears } from "../lib/daily-rating";
import { MAX_YEAR } from "../lib/hidden-posterior";

test("difficulty levels: lower par is harder", () => {
  assert.equal(difficultyLevel(140), 1);
  assert.equal(difficultyLevel(121), 1);
  assert.equal(difficultyLevel(120.9), 2);
  assert.equal(difficultyLevel(110), 3);
  assert.equal(difficultyLevel(105), 4);
  assert.equal(difficultyLevel(80), 5);
});

test("par: expected Prior bits, weighted by the chance of reaching each card", () => {
  // Far-apart modern cards: always placed right, so every card counts.
  const easy = rateDailyYears([1700, 1800, 1900, 2000]);
  assert.ok(easy.rawPar > 2.9 && easy.rawPar <= 3, `${easy.rawPar}`);
  // Each card earns log₂(range ÷ σ√(2π)) − ½ nat: e.g. 1900 at ±19.
  const one = rateDailyYears([1900]);
  const range = MAX_YEAR + 3000 + 1;
  const sigma = 0.15 * (MAX_YEAR + 1 - 1900);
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
