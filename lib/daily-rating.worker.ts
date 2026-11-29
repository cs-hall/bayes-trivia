/// <reference lib="webworker" />
import { rateDailyYears } from "./daily-rating";

/** Rates a daily game's cards off the main thread (a few seconds of work). */
self.onmessage = (
  event: MessageEvent<{ dateKey: string; years: number[] }>,
) => {
  const { dateKey, years } = event.data;
  self.postMessage(rateDailyYears(years, dateKey));
};
