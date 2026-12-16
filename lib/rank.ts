import { Rank } from "./hidden-dates-context";

/**
 * Ranks values best (highest) first. Values that display the same (equal
 * keys) tie and share a place, and the next place skips: 1st, T-2nd, T-2nd,
 * 4th. Returns a rank per id; ids with a null value get none.
 */
export function rankByValue(
  entries: Array<{ id: string; value: null | number }>,
  displayKey: (value: number) => string,
): Map<string, Rank> {
  const scored = entries.filter(
    (entry): entry is { id: string; value: number } =>
      entry.value !== null && !Number.isNaN(entry.value),
  );
  const keys = new Map(
    scored.map((entry) => [entry.id, displayKey(entry.value)]),
  );
  const ranks = new Map<string, Rank>();
  for (const entry of scored) {
    const key = keys.get(entry.id);
    let better = 0;
    let same = 0;
    for (const other of scored) {
      if (keys.get(other.id) === key) same += 1;
      else if (other.value > entry.value) better += 1;
    }
    ranks.set(entry.id, { place: better + 1, tied: same > 1 });
  }
  return ranks;
}

/** "1st", "2nd", "3rd", "11th", "22nd". */
export function ordinal(place: number): string {
  const lastTwo = place % 100;
  if (lastTwo >= 11 && lastTwo <= 13) return `${place}th`;
  const suffix = ["th", "st", "nd", "rd"][place % 10] ?? "th";
  return `${place}${suffix}`;
}

/** "1st", or "T-2nd" when tied. */
export function formatRank(rank: Rank): string {
  return `${rank.tied ? "T-" : ""}${ordinal(rank.place)}`;
}
