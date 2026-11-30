import assert from "node:assert/strict";
import { test } from "node:test";
import {
  blindLogDensity,
  formatBits,
  formatBitsCompact,
  logScoreToBits,
} from "../lib/bits-score";
import { priorLogScore, resolveBounds } from "../lib/hidden-posterior";

const close = (a: number, b: number, tol: number) =>
  assert.ok(Math.abs(a - b) <= tol, `${a} vs ${b}`);

test("the blind range runs from 3000 BCE when no lower bound is set", () => {
  close(-blindLogDensity(resolveBounds(null, 2026)), Math.log(5027), 1e-9);
  close(-blindLogDensity({ min: 1900, max: 2000 }), Math.log(101), 1e-9);
});

test("bits: a spot-on guess earns log₂(range ÷ 2.5σ); a far miss costs a lot", () => {
  const bounds = { min: -1974, max: 2026 }; // 4,001 years
  const bits = (mu: number, sigma: number, year: number) =>
    logScoreToBits(priorLogScore({ mu, sigma }, year, bounds), bounds);
  close(
    bits(1000, 50, 1000),
    Math.log2(4001 / (50 * Math.sqrt(2 * Math.PI))),
    0.01,
  );
  // Each extra ±σ of miss costs z²/(2 ln 2) bits.
  close(bits(1000, 50, 1100), bits(1000, 50, 1000) - 2 / Math.LN2, 0.01);
  // Halving σ earns one bit when spot on.
  close(bits(1000, 25, 1000) - bits(1000, 50, 1000), 1, 0.01);
  // No cap.
  assert.ok(bits(1900, 0.5, 1800) < -28000);
  // A vague guess is barely better than blind.
  assert.ok(bits(0, 2000, 0) > 0 && bits(0, 2000, 0) < 1);
});

test("formatBits", () => {
  assert.equal(formatBits(12.34), "12.3");
  assert.equal(formatBits(-4), "−4.0");
  assert.equal(formatBits(-28841.4), "−28,841");
  assert.equal(formatBits(-0.01), "0.0");
});

test("formatBitsCompact fits large values on a card", () => {
  assert.equal(formatBitsCompact(-12.44), "−12.4");
  assert.equal(formatBitsCompact(-444), "−444");
  assert.equal(formatBitsCompact(-205471), "−205k");
  assert.equal(formatBitsCompact(-4321), "−4.3k");
  assert.equal(formatBitsCompact(1_500_000), "1.5M");
});
