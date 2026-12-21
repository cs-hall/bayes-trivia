import React from "react";
import { useDecks } from "../components/deck-provider";
import { createDailyStartState, fetchDailyPlan } from "./daily-plan";
import {
  dailyRatedSequence,
  difficultyLevel,
  RatedCard,
  rateDailyCards,
  ReferenceResult,
} from "./daily-rating";

export interface DailyRating extends ReferenceResult {
  /** 1 (easiest) to 5 (hardest). */
  level: number;
}

/** Bump when the reference player or the cut points change. */
const RATING_VERSION = 4;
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
function rateCards(
  cards: RatedCard[],
  dateKey: string,
): Promise<ReferenceResult> {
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
        window.setTimeout(() => resolve(rateDailyCards(cards)), 0);
      };
      worker.postMessage({ cards, dateKey });
    } catch {
      window.setTimeout(() => resolve(rateDailyCards(cards)), 0);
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
  const { loadDecks, preloadTree } = useDecks();
  const [rating, setRating] = React.useState<DailyRating | null>(null);

  React.useEffect(() => {
    if (!dateKey) return;
    const cached = loadRating(dateKey);
    if (cached) {
      setRating(cached);
      return;
    }
    let cancelled = false;
    let job = pending.get(dateKey);
    if (!job) {
      job = (async () => {
        // The deployed plan has it; otherwise deal today's cards from the
        // decks and rate them here (a few seconds).
        const plan = await fetchDailyPlan(dateKey);
        const result = plan
          ? { par: plan.par, rawPar: plan.rawPar }
          : await rateCards(
              dailyRatedSequence(
                await createDailyStartState(
                  await preloadTree(),
                  loadDecks,
                  dateKey,
                ),
              ),
              dateKey,
            );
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
  }, [dateKey, loadDecks, preloadTree]);

  return rating;
}
