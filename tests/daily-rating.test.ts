import assert from "node:assert/strict";
import { test } from "node:test";
import { difficultyLevel, rateDailyYears } from "../lib/daily-rating";

test("difficulty levels: lower par is harder", () => {
  assert.equal(difficultyLevel(140), 1);
  assert.equal(difficultyLevel(124), 1);
  assert.equal(difficultyLevel(123.9), 2);
  assert.equal(difficultyLevel(116), 3);
  assert.equal(difficultyLevel(105), 4);
  assert.equal(difficultyLevel(80), 5);
});

test("the reference player's par is the same for everyone on a day", () => {
  const years = [1789, 2014, 2022, 1367, 2002, 1923, 2006, 1642, 1950, 1066];
  const a = rateDailyYears(years, "2026-11-28", 8);
  const b = rateDailyYears(years, "2026-11-28", 8);
  assert.deepEqual(a, b);
  const other = rateDailyYears(years, "2026-11-29", 8);
  assert.notEqual(a.par, other.par);
  // A ±15% player earns a few bits a card on these.
  assert.ok(a.par > 20 && a.par < 120, `${a.par}`);
  assert.ok(a.rawPar >= 0 && a.rawPar <= years.length - 1);
});
