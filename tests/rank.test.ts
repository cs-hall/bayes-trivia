import assert from "node:assert/strict";
import { test } from "node:test";
import { formatRank, ordinal, rankByValue } from "../lib/rank";

test("ranks best first; ties share a place and the next place skips", () => {
  const ranks = rankByValue(
    [
      { id: "a", value: 3.04 },
      { id: "b", value: 5 },
      { id: "c", value: 3.01 },
      { id: "d", value: -1 },
      { id: "e", value: null },
    ],
    (value) => value.toFixed(1),
  );
  assert.deepEqual(ranks.get("b"), { place: 1, tied: false });
  assert.deepEqual(ranks.get("a"), { place: 2, tied: true });
  assert.deepEqual(ranks.get("c"), { place: 2, tied: true });
  assert.deepEqual(ranks.get("d"), { place: 4, tied: false });
  assert.equal(ranks.has("e"), false);
});

test("ordinals and ties", () => {
  assert.deepEqual([1, 2, 3, 4, 11, 12, 13, 21, 22, 101].map(ordinal), [
    "1st",
    "2nd",
    "3rd",
    "4th",
    "11th",
    "12th",
    "13th",
    "21st",
    "22nd",
    "101st",
  ]);
  assert.equal(formatRank({ place: 2, tied: true }), "T-2nd");
  assert.equal(formatRank({ place: 1, tied: false }), "1st");
});
