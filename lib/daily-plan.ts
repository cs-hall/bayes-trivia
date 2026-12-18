/**
 * Daily plans: each day's cards, in the order the game deals them, with the
 * day's par and difficulty. Written for the next couple of months when the
 * site is deployed (scripts/build-daily-plans.ts), so the daily game loads
 * one small file instead of every deck. Days without a plan fall back to
 * dealing from the decks, which gives the same cards.
 */

import { Card } from "../types/cards";
import { DeckNode } from "../types/decks";
import { GameState, PreparedCard } from "../types/game";
import { DailyGameSnapshot } from "../types/routes";
import { withBasePath } from "./base-path";
import { DAILY_DIFFICULTY } from "./daily";
import {
  dailyCardSequence,
  difficultyLevel,
  rateDailyCards,
  ReferenceResult,
} from "./daily-rating";
import {
  collectLeafDeckIds,
  createDeckNodeListMap,
  createDeckNodeMap,
} from "./deck-tree";
import {
  createStateWithRetry,
  filterCardsBySelectionRoute,
  normalizePlayedCardsForSnapshot,
  resolveSelectionDeck,
} from "./game-state";
import { createSeededRandom } from "./seeded-random";

/** Bump when the plan format, the deal or the rating changes. */
export const DAILY_PLAN_VERSION = 2;
/** Plans are written for this many days after the deploy. */
export const DAILY_PLAN_DAYS = 60;

export interface DailyPlan extends ReferenceResult {
  cards: PreparedCard[];
  dateKey: string;
  /** 1 (easiest) to 5 (hardest). */
  level: number;
  version: number;
}

/** The daily game's starting state, dealt from the decks exactly as the
 * game does (same decks, same order, same seed). */
export async function createDailyStartState(
  deckTree: DeckNode,
  loadDecks: (ids: readonly string[]) => Promise<Map<string, Card[]>>,
  dateKey: string,
): Promise<GameState> {
  const deckNodes = Array.from(createDeckNodeMap(deckTree).values());
  const root = resolveSelectionDeck(deckNodes, "daily", null, deckTree.id);
  const rootNode = createDeckNodeListMap(deckNodes).get(deckTree.id);
  if (!root || !rootNode) throw new Error("No daily deck");
  const loaded = await loadDecks(collectLeafDeckIds(rootNode));
  return createStateWithRetry(
    root,
    filterCardsBySelectionRoute(loaded, null),
    DAILY_DIFFICULTY,
    { random: createSeededRandom(dateKey) },
  );
}

/** A day's plan from its starting state. */
export function buildDailyPlan(state: GameState, dateKey: string): DailyPlan {
  const cards = dailyCardSequence(state);
  const rating = rateDailyCards(
    cards.map((card) => ({ pageViews: card.pageViews, year: card.year })),
  );
  return {
    ...rating,
    cards,
    dateKey,
    level: difficultyLevel(rating.par),
    version: DAILY_PLAN_VERSION,
  };
}

const planRequests = new Map<string, Promise<DailyPlan | null>>();

/** The deployed plan for a day, or null if there isn't one. */
export function fetchDailyPlan(dateKey: string): Promise<DailyPlan | null> {
  let request = planRequests.get(dateKey);
  if (!request) {
    request = fetch(withBasePath(`/daily-plans/${dateKey}.json`))
      .then((response) => (response.ok ? response.json() : null))
      .then((plan: DailyPlan | null) =>
        plan &&
        plan.version === DAILY_PLAN_VERSION &&
        plan.dateKey === dateKey &&
        Array.isArray(plan.cards) &&
        plan.cards.length >= 2
          ? plan
          : null,
      )
      .catch(() => null);
    planRequests.set(dateKey, request);
  }
  return request;
}

/**
 * A daily game dealt from its plan: the first two cards are up, the rest
 * wait in order. From a snapshot, the game resumes where it was: the cards
 * already played or showing are skipped.
 */
export function createDailyStateFromPlan(
  plan: DailyPlan,
  selectedRootDeck: DeckNode | null,
  snapshot?: DailyGameSnapshot,
): GameState {
  const random = createSeededRandom(
    plan.dateKey,
    snapshot?.randomState ?? undefined,
  );
  if (!snapshot) {
    const [next, nextButOne, ...rest] = plan.cards;
    return {
      badlyPlaced: null,
      decks: [],
      difficulty: DAILY_DIFFICULTY,
      imageCache: [],
      lives: 3,
      next,
      nextButOne,
      played: [],
      random,
      recentDeckIds: [],
      scriptedQueue: rest,
      selectedRootDeck,
      usedQids: new Set([next.qid, nextButOne.qid]),
      usedYears: new Set([next.year, nextButOne.year]),
    };
  }
  const dealt =
    snapshot.played.length +
    (snapshot.next ? 1 : 0) +
    (snapshot.nextButOne ? 1 : 0);
  const shown = [
    ...snapshot.played,
    ...(snapshot.next ? [snapshot.next] : []),
    ...(snapshot.nextButOne ? [snapshot.nextButOne] : []),
  ];
  return {
    badlyPlaced: null,
    decks: [],
    difficulty: DAILY_DIFFICULTY,
    imageCache: [],
    lives: snapshot.lives,
    next: snapshot.next,
    nextButOne: snapshot.nextButOne,
    played: normalizePlayedCardsForSnapshot(snapshot.played),
    random,
    recentDeckIds: [...snapshot.recentDeckIds],
    scriptedQueue: plan.cards.slice(dealt),
    selectedRootDeck,
    usedQids: new Set(shown.map((card) => card.qid)),
    usedYears: new Set(shown.map((card) => card.year)),
  };
}
