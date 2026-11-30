import assert from "node:assert/strict";
import { test } from "node:test";
import { createDailyStateFromPlan, DailyPlan } from "../lib/daily-plan";
import { drawNextCard } from "../lib/game-selection";
import { PreparedCard } from "../types/game";

const card = (n: number): PreparedCard =>
  ({
    deckId: "d",
    deckThemeHue: 0,
    fact: "",
    id: `c${n}`,
    image: "",
    pageViews: null,
    qid: `Q${n}`,
    rank: 0,
    spacingBucket: 0,
    subtitle: "",
    title: `Card ${n}`,
    wikipediaSlug: null,
    year: 1000 + n * 10,
  }) as PreparedCard;

const plan: DailyPlan = {
  cards: [0, 1, 2, 3, 4, 5].map(card),
  dateKey: "2026-12-01",
  level: 3,
  par: 110,
  rawPar: 14,
  version: 1,
};

test("a plan deals its cards in order, then runs out", () => {
  const state = createDailyStateFromPlan(plan, null);
  assert.equal(state.next?.id, "c0");
  assert.equal(state.nextButOne?.id, "c1");
  assert.equal(state.lives, 3);
  const drawn = [];
  for (let k = 0; k < 5; k += 1) drawn.push(drawNextCard(state)?.id ?? null);
  assert.deepEqual(drawn, ["c2", "c3", "c4", "c5", null]);
});

test("resuming from a snapshot skips the cards already dealt", () => {
  const placed = [plan.cards[0], plan.cards[1]].map((c, i) => ({
    ...c,
    played: { correct: i === 0, placementIndex: i, showDate: false },
  }));
  const state = createDailyStateFromPlan(plan, null, {
    dateKey: plan.dateKey,
    deckCursors: [],
    lives: 2,
    next: plan.cards[2],
    nextButOne: plan.cards[3],
    played: placed,
    randomState: null,
    recentDeckIds: [],
  });
  assert.equal(state.lives, 2);
  assert.equal(state.played.length, 2);
  assert.equal(state.next?.id, "c2");
  assert.equal(drawNextCard(state)?.id, "c4");
});
