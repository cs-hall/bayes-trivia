import { GameDifficulty } from "../types/game";

function getHighscoreStorageKey(path: string, difficulty: GameDifficulty) {
  return `highscore:${path}:${difficulty}`;
}

export function loadHighscore(
  path: string,
  difficulty: GameDifficulty,
): number {
  return Number(
    localStorage.getItem(getHighscoreStorageKey(path, difficulty)) ?? "0",
  );
}

export function saveHighscore(
  path: string,
  difficulty: GameDifficulty,
  score: number,
) {
  localStorage.setItem(getHighscoreStorageKey(path, difficulty), String(score));
}

function getBestBitsStorageKey(path: string, difficulty: GameDifficulty) {
  return `bestPriorBits:${path}:${difficulty}`;
}

/** Best Prior bits (the main score) for a route and difficulty, if any. */
export function loadBestBits(
  path: string,
  difficulty: GameDifficulty,
): null | number {
  try {
    const raw = localStorage.getItem(getBestBitsStorageKey(path, difficulty));
    const value = raw === null ? NaN : Number(raw);
    return Number.isFinite(value) ? value : null;
  } catch {
    return null;
  }
}

export function saveBestBits(
  path: string,
  difficulty: GameDifficulty,
  bits: number,
) {
  try {
    localStorage.setItem(getBestBitsStorageKey(path, difficulty), String(bits));
  } catch {
    // Storage unavailable: the best lasts for this visit.
  }
}
