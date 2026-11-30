import React from "react";
import { GameBits } from "../lib/bits-score";
import { DailyRating } from "../lib/use-daily-rating";
import DailyRatingLine from "./daily-rating-line";
import ScoreHeadline from "./score-headline";
import ShareSheet from "./share-sheet";
import * as styles from "../styles/daily-completed-summary.css";

interface Props {
  /** Prior and posterior bits, when the game had priors. */
  bits?: GameBits;
  dailyLabel: string;
  nextDailyText: string;
  /** Today's difficulty (null while it's being worked out). */
  rating?: DailyRating | null;
  score: number;
  /** The text the Share sheet shows and copies. */
  shareMessage: string;
  /** The game review (score headline and calibration), when there is one. */
  review?: React.ReactNode;
}

export default function DailyCompletedSummary(props: Props) {
  const {
    bits,
    dailyLabel,
    nextDailyText,
    rating,
    review,
    score,
    shareMessage,
  } = props;

  return (
    <div className={styles.summary}>
      <div className={styles.dailyLabel}>{dailyLabel}</div>
      {rating !== undefined ? <DailyRatingLine rating={rating} /> : null}
      {review ?? (
        <div className={styles.score}>
          <ScoreHeadline bits={bits} score={score} />
        </div>
      )}
      <ShareSheet buttonClassName={styles.shareButton} text={shareMessage} />
      <div className={styles.metaText}>{nextDailyText}</div>
    </div>
  );
}
