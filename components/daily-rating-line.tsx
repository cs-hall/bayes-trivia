import { LEVEL_NAMES } from "../lib/daily-rating";
import { DailyRating } from "../lib/use-daily-rating";
import * as styles from "../styles/daily-completed-summary.css";

/** "Difficulty: Medium (3/5) · Par 112 bits", or a placeholder while the
 * day is being rated. */
export default function DailyRatingLine(props: {
  /** Short form for a card header: "Easy 1/5 · par 130". */
  compact?: boolean;
  rating: DailyRating | null;
}) {
  const { compact, rating } = props;
  if (compact) {
    return (
      <span title="How a reference player who knows every date to ±15% of its age, with honest ±s, scores on today's cards (average Prior bits = par)">
        {rating
          ? `${LEVEL_NAMES[rating.level - 1]} ${rating.level}/5 · par ${Math.round(rating.par)}`
          : "Rating…"}
      </span>
    );
  }
  return (
    <div
      className={styles.ratingLine}
      title="How a reference player who knows every date to ±15% of its age, with honest ±s, scores on today's cards (average Prior bits = par)"
    >
      {rating ? (
        <>
          Difficulty{" "}
          <b>
            {LEVEL_NAMES[rating.level - 1]} ({rating.level}/5)
          </b>{" "}
          · Par <b>{Math.round(rating.par)}</b> bits
        </>
      ) : (
        <span className={styles.ratingPending}>Rating today's cards…</span>
      )}
    </div>
  );
}
