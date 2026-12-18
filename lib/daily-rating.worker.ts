/// <reference lib="webworker" />
import { RatedCard, rateDailyCards } from "./daily-rating";

/** Rates a daily game's cards off the main thread (a few seconds of work). */
self.onmessage = (
  event: MessageEvent<{ cards: RatedCard[]; dateKey: string }>,
) => {
  const { cards } = event.data;
  self.postMessage(rateDailyCards(cards));
};
