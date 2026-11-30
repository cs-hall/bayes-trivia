/**
 * Writes the daily plans (each day's cards in dealing order, par and
 * difficulty) into the built site: <out>/daily-plans/<YYYY-MM-DD>.json, from
 * yesterday to DAILY_PLAN_DAYS days ahead (Eastern dates, like the game).
 *
 * Usage: bun scripts/build-daily-plans.ts out
 */
import fs from "node:fs";
import path from "node:path";
import { getCurrentDailyDateKey } from "../lib/daily";
import {
  buildDailyPlan,
  createDailyStartState,
  DAILY_PLAN_DAYS,
} from "../lib/daily-plan";
import { Card } from "../types/cards";
import { DeckNode } from "../types/decks";

const outDir = process.argv[2];
if (!outDir) {
  console.error("Usage: bun scripts/build-daily-plans.ts <out dir>");
  process.exit(1);
}
const decksDir = path.join(outDir, "decks");
const deckTree = JSON.parse(
  fs.readFileSync(path.join(decksDir, "index.json"), "utf8"),
) as DeckNode;
const deckCache = new Map<string, Card[]>();
const loadDecks = async (ids: readonly string[]) =>
  new Map(
    ids.map((id) => {
      let cards = deckCache.get(id);
      if (!cards) {
        cards = JSON.parse(
          fs.readFileSync(path.join(decksDir, `${id}.json`), "utf8"),
        ) as Card[];
        deckCache.set(id, cards);
      }
      return [id, cards] as const;
    }),
  );

/** "2026-11-30" plus n days. */
function addDays(dateKey: string, n: number) {
  const [y, m, d] = dateKey.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
}

const today = getCurrentDailyDateKey();
const dir = path.join(outDir, "daily-plans");
fs.mkdirSync(dir, { recursive: true });
const started = performance.now();
let bytes = 0;
for (let n = -1; n <= DAILY_PLAN_DAYS; n += 1) {
  const dateKey = addDays(today, n);
  const state = await createDailyStartState(deckTree, loadDecks, dateKey);
  const plan = buildDailyPlan(state, dateKey);
  const json = JSON.stringify(plan);
  bytes += json.length;
  fs.writeFileSync(path.join(dir, `${dateKey}.json`), json);
}
console.log(
  `Daily plans ${addDays(today, -1)} … ${addDays(today, DAILY_PLAN_DAYS)}: ` +
    `${DAILY_PLAN_DAYS + 2} files, ${(bytes / 1024 / (DAILY_PLAN_DAYS + 2)).toFixed(0)} KB each, ` +
    `${((performance.now() - started) / 1000).toFixed(0)} s`,
);
