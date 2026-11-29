import assert from "node:assert/strict";
import { test } from "node:test";
import {
  binEdges,
  buildYearGrid,
  LINEAR_FROM,
  yearBinKey,
} from "../lib/year-grid";

test("single-year bins from 1000 BCE; wider, contiguous bins before", () => {
  assert.equal(yearBinKey(1969), 1969);
  assert.equal(yearBinKey(LINEAR_FROM), LINEAR_FROM);
  assert.ok(yearBinKey(LINEAR_FROM - 1) < LINEAR_FROM);
  const [a, b] = binEdges(yearBinKey(-10000));
  assert.ok(b - a > 15 && b - a < 40, `${b - a}`);
  assert.ok(a <= -10000 && -10000 < b);
  const deep = binEdges(yearBinKey(-200_000_000));
  assert.ok(deep[0] <= -200_000_000 && -200_000_000 < deep[1]);
});

test("a grid's bins are contiguous, ordered, and keyed consecutively", () => {
  const grid = buildYearGrid(-150_000_000, 2026);
  assert.ok(grid.centres.length < 12000, `${grid.centres.length}`);
  for (let j = 0; j < grid.centres.length; j += 1) {
    assert.ok(
      grid.edges[j] < grid.centres[j] && grid.centres[j] < grid.edges[j + 1],
    );
    assert.ok(
      Math.abs(grid.widths[j] - (grid.edges[j + 1] - grid.edges[j])) < 1e-6,
    );
    assert.equal(yearBinKey(grid.centres[j]), grid.firstKey + j);
  }
  // Keys increase with the year everywhere.
  let previous = -Infinity;
  for (const year of [-1e8, -1e6, -50000, -3000, -1001, -1000, 0, 2026]) {
    const key = yearBinKey(year);
    assert.ok(key > previous, `${year}`);
    previous = key;
  }
});
