import { PlayedCard } from "../types/cards";
import { GameDifficulty } from "../types/game";
import { GameMode, SelectionRoute } from "../types/routes";
import { withBasePath } from "./base-path";
import { formatBits, GameBits } from "./bits-score";
import { getSelectionRouteShareLabel } from "./categories";
const PRODUCTION_ORIGIN = "https://cs-hall.github.io";
const SHARE_BRAND_LABEL = "#bayeshistorybits";
const SHARE_RESULT_CORRECT = "🟩";
const SHARE_RESULT_INCORRECT = "🟥";

export function getDifficultyLabel(difficulty: GameDifficulty): string {
  if (difficulty === "easy") {
    return "Easy";
  }

  if (difficulty === "normal") {
    return "Normal";
  }

  return "Hard";
}

function getShareOrigin(): string {
  if (typeof window === "undefined") {
    return PRODUCTION_ORIGIN;
  }

  if (
    window.location.hostname === "localhost" ||
    window.location.hostname === "127.0.0.1"
  ) {
    return PRODUCTION_ORIGIN;
  }

  return window.location.origin;
}

export function buildShareUrl(path: string): string {
  return `${getShareOrigin()}${withBasePath(path)}`;
}

export function getShareResults(played: PlayedCard[]): boolean[] {
  return played
    .map((item, index) => ({
      item,
      placementIndex: item.played.placementIndex ?? index,
    }))
    .sort((left, right) => {
      return left.placementIndex - right.placementIndex;
    })
    .map(({ item }) => item.played.correct);
}

function buildResultRow(results?: boolean[]): string | null {
  if (!results || results.length === 0) {
    return null;
  }

  return results
    .map((result) => (result ? SHARE_RESULT_CORRECT : SHARE_RESULT_INCORRECT))
    .join("");
}

function formatShareDate(dateKey?: string): string {
  if (!dateKey) {
    return "";
  }

  const date = new Date(`${dateKey}T00:00:00.000Z`);
  const parts = new Intl.DateTimeFormat("en-US", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
    year: "numeric",
  }).formatToParts(date);
  const month = parts.find((part) => part.type === "month")?.value ?? "";
  const day = parts.find((part) => part.type === "day")?.value ?? "";
  const year = parts.find((part) => part.type === "year")?.value ?? "";

  return `${month} ${day} ${year}`.trim();
}

/** The score lines: Prior bits first when there are bits, else the raw score. */
function scoreLines(score: number, bits?: GameBits): string[] {
  if (!bits) return [`Score ${score}`];
  return [
    `Prior bits ${formatBits(bits.prior)}`,
    `Post bits ${formatBits(bits.posterior)} · Raw Score ${score}`,
  ];
}

export function buildShareText(args: {
  /** Best Prior bits (free play), shown as "Best" when there are bits. */
  bestBits?: null | number;
  bits?: GameBits;
  dateKey?: string;
  /** Today's difficulty (daily only). */
  rating?: { level: number; par: number };
  difficulty: GameDifficulty;
  highscore?: number;
  mode: GameMode;
  path: string;
  results?: boolean[];
  score: number;
  selectionRoute?: SelectionRoute;
}): string {
  const {
    bestBits,
    bits,
    dateKey,
    rating,
    difficulty,
    highscore,
    mode,
    path,
    results,
    score,
    selectionRoute,
  } = args;
  const url = buildShareUrl(path);
  const resultRow = buildResultRow(results);

  if (mode === "daily") {
    const lines = [
      `${SHARE_BRAND_LABEL} / Daily for ${formatShareDate(dateKey)}`,
    ];

    if (resultRow) {
      lines.push("", resultRow);
    }

    lines.push("", ...scoreLines(score, bits));
    if (rating) {
      lines.push(
        `Difficulty ${rating.level}/5 · Par ${Math.round(rating.par)} bits`,
      );
    }
    lines.push("", url);
    return lines.join("\n");
  }

  const titleParts = [SHARE_BRAND_LABEL];

  if (selectionRoute) {
    titleParts.push(getSelectionRouteShareLabel(selectionRoute));
  }

  titleParts.push(getDifficultyLabel(difficulty));

  const lines = [titleParts.join(" / ")];

  if (resultRow) {
    lines.push("", resultRow);
  }

  lines.push("", ...scoreLines(score, bits));

  if (bits) {
    if (typeof bestBits === "number")
      lines.push(`Best ${formatBits(bestBits)}`);
  } else if (typeof highscore === "number") {
    lines.push(`Best ${highscore}`);
  }

  lines.push("", url);
  return lines.join("\n");
}
