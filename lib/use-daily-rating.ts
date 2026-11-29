import React from "react";
import { useDecks } from "../components/deck-provider";
import { DAILY_DIFFICULTY } from "./daily";
import {
  dailyYearSequence,
  difficultyLevel,
  rateDailyYears,
  ReferenceResult,
} from "./daily-rating";
import { collectLeafDeckIds, createDeckNodeListMap } from "./deck-tree";
import {
  createStateWithRetry,
  filterCardsBySelectionRoute,
  resolveSelectionDeck,
} from "./game-state";
import { createSeededRandom } from "./seeded-random";

export interface DailyRating extends ReferenceResult {
  /** 1 (easiest) to 5 (hardest). */
  level: number;
}

/** Bump when the reference player or the cut points change. */
const RATING_VERSION = 1;
const storageKey = (dateKey: string) =>
  `bayes-trivia:daily-rating:v${RATING_VERSION}:${dateKey}`;

function loadRating(dateKey: string): DailyRating | null {
  try {
    const raw = localStorage.getItem(storageKey(dateKey));
    if (!raw) return null;
    const value = JSON.parse(raw) as ReferenceResult;
    return Number.isFinite(value.par)
      ? { ...value, level: difficultyLevel(value.par) }
      : null;
  } catch {
    return null;
  }
}

function saveRating(dateKey: string, result: ReferenceResult) {
  try {
    localStorage.setItem(storageKey(dateKey), JSON.stringify(result));
  } catch {
    // Storage unavailable: it's recomputed next visit.
  }
}

/** Rate in a worker if possible, else on the main thread after a pause. */
function rateYears(years: number[], dateKey: string): Promise<ReferenceResult> {
  return new Promise((resolve) => {
    try {
      const worker = new Worker(
        new URL("./daily-rating.worker.ts", import.meta.url),
        { type: "module" },
      );
      worker.onmessage = (event: MessageEvent<ReferenceResult>) => {
        resolve(event.data);
        worker.terminate();
      };
      worker.onerror = () => {
        worker.terminate();
        window.setTimeout(() => resolve(rateDailyYears(years, dateKey)), 0);
      };
      worker.postMessage({ dateKey, years });
    } catch {
      window.setTimeout(() => resolve(rateDailyYears(years, dateKey)), 0);
    }
  });
}

/** One computation per day, shared by every component that asks. */
const pending = new Map<string, Promise<DailyRating>>();

/**
 * Today's difficulty: cached per day; otherwise the deck is loaded, today's
 * card order rebuilt exactly as the game deals it, and the reference player
 * simulated in the background. Null until it's ready.
 */
export function useDailyRating(
  dateKey: string | undefined,
): DailyRating | null {
  const { deckNodes, loadDecks, preloadTree, rootDeckId } = useDecks();
  const [rating, setRating] = React.useState<DailyRating | null>(null);

  React.useEffect(() => {
    if (!dateKey) return;
    const cached = loadRating(dateKey);
    if (cached) {
      setRating(cached);
      return;
    }
    if (!deckNodes || !rootDeckId) {
      void preloadTree();
      return;
    }
    let cancelled = false;
    let job = pending.get(dateKey);
    if (!job) {
      job = (async () => {
        const root = resolveSelectionDeck(deckNodes, "daily", null, rootDeckId);
        if (!root) throw new Error("No daily deck");
        // The same decks the daily game loads (see game-route-screen).
        const rootNode =
          createDeckNodeListMap(deckNodes).get(rootDeckId) ?? root;
        const loaded = await loadDecks(collectLeafDeckIds(rootNode));
        const state = await createStateWithRetry(
          root,
          filterCardsBySelectionRoute(loaded, null),
          DAILY_DIFFICULTY,
          { random: createSeededRandom(dateKey) },
        );
        const result = await rateYears(dailyYearSequence(state), dateKey);
        saveRating(dateKey, result);
        return { ...result, level: difficultyLevel(result.par) };
      })();
      pending.set(dateKey, job);
      job.catch(() => pending.delete(dateKey));
    }
    job.then(
      (value) => {
        if (!cancelled) setRating(value);
      },
      () => {},
    );
    return () => {
      cancelled = true;
    };
  }, [dateKey, deckNodes, loadDecks, preloadTree, rootDeckId]);

  return rating;
}
