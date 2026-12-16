import classNames from "classnames";
import React from "react";
import { GameBits } from "../lib/bits-score";
import { DailyRating } from "../lib/use-daily-rating";
import DailyRatingLine from "./daily-rating-line";
import ScoreHeadline from "./score-headline";
import ShareSheet from "./share-sheet";
import * as buttonStyles from "../styles/button.css";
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
  /**
   * The game review, when there is one. It's given the date and difficulty
   * for its header line.
   */
  review?: (header: {
    left: React.ReactNode;
    right?: React.ReactNode;
  }) => React.ReactNode;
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
      {review ? (
        review({
          left: dailyLabel,
          right:
            rating !== undefined ? (
              <DailyRatingLine compact rating={rating} />
            ) : undefined,
        })
      ) : (
        <>
          <div className={styles.dailyLabel}>{dailyLabel}</div>
          {rating !== undefined ? <DailyRatingLine rating={rating} /> : null}
          <div className={styles.score}>
            <ScoreHeadline bits={bits} score={score} />
          </div>
        </>
      )}
      <ShareSheet
        buttonClassName={classNames(styles.shareButton, buttonStyles.stamp)}
        text={shareMessage}
      />
      <div className={styles.metaText}>{nextDailyText}</div>
    </div>
  );
}
