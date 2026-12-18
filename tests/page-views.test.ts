import assert from "node:assert/strict";
import { test } from "node:test";
import {
  getPageViewsRange,
  medianMonthlyViews,
} from "../content/wikidata/enwiki-metadata";

test("page views: the median month, so one spike doesn't count", () => {
  assert.equal(medianMonthlyViews([]), null);
  assert.equal(medianMonthlyViews([5_000]), 5_000);
  // A month of news (6.6M) among ordinary months of ~20k.
  const months = [20_000, 21_000, 19_000, 6_600_000, 22_000, 18_000];
  assert.equal(medianMonthlyViews(months), 20_500);
});

test("page views: the last 12 full months", () => {
  const range = getPageViewsRange(new Date(Date.UTC(2026, 11, 18)));
  assert.equal(range.label, "2025-12..2026-11");
  assert.equal(range.startTimestamp, "2025120100");
  assert.equal(range.endTimestamp, "2026120100");
  // January wraps back into the previous year.
  assert.equal(
    getPageViewsRange(new Date(Date.UTC(2027, 0, 3))).label,
    "2026-01..2026-12",
  );
});
