import classNames from "classnames";
import React from "react";
import { GameBits } from "../lib/bits-score";
import { DAILY_DIFFICULTY, formatTimeUntilNextDaily } from "../lib/daily";
import { buildShareText } from "../lib/share";
import { useDailyRating } from "../lib/use-daily-rating";
import DailyCompletedSummary from "./daily-completed-summary";
import { DAILY_DATE_LOCALE, formatDailyDate } from "./daily-meta-chips";
import DailyRatingLine from "./daily-rating-line";
import PageShell from "./page-shell";
import * as buttonStyles from "../styles/button.css";
import * as styles from "../styles/daily-entry-screen.css";

interface Props {
  /** Prior and posterior bits of today's finished game, if it had priors. */
  completedBits?: GameBits | null;
  completedResults?: boolean[] | null;
  completedScore?: number | null;
  dailyDateKey: string;
  embedded?: boolean;
  onStart: () => void;
}

const defaultShareText = "Share";

export default function DailyEntryScreen(props: Props) {
  const {
    completedBits = null,
    completedResults = null,
    completedScore = null,
    dailyDateKey,
    embedded = false,
    onStart,
  } = props;
  const [nextDailyText, setNextDailyText] = React.useState(() =>
    formatTimeUntilNextDaily(new Date()),
  );
  const rating = useDailyRating(dailyDateKey);
  const [shareText, setShareText] = React.useState(defaultShareText);
  const formattedDailyDate = React.useMemo(() => {
    return formatDailyDate(dailyDateKey, DAILY_DATE_LOCALE);
  }, [dailyDateKey]);

  React.useEffect(() => {
    const updateNextDailyText = () => {
      setNextDailyText(formatTimeUntilNextDaily(new Date()));
    };

    updateNextDailyText();
    const intervalId = window.setInterval(updateNextDailyText, 30000);

    return () => {
      window.clearInterval(intervalId);
    };
  }, []);

  const share = React.useCallback(async () => {
    if (completedScore === null) {
      return;
    }

    await navigator?.clipboard?.writeText(
      buildShareText({
        bits: completedBits ?? undefined,
        rating: rating ?? undefined,
        dateKey: dailyDateKey,
        difficulty: DAILY_DIFFICULTY,
        mode: "daily",
        path: "/daily",
        results: completedResults ?? undefined,
        score: completedScore,
      }),
    );
    setShareText("Copied");
    window.setTimeout(() => {
      setShareText(defaultShareText);
    }, 2000);
  }, [completedBits, completedResults, completedScore, dailyDateKey, rating]);

  const content = (
    <div className={styles.screen}>
      <div className={styles.stage}>
        {completedScore === null ? (
          <div className={styles.content}>
            <div
              className={styles.dailyLabel}
            >{`Daily / ${formattedDailyDate}`}</div>
            <DailyRatingLine rating={rating} />
            <button
              className={classNames(
                buttonStyles.button,
                buttonStyles.fullWidth,
              )}
              onClick={onStart}
              type="button"
            >
              Start
            </button>
          </div>
        ) : (
          <DailyCompletedSummary
            bits={completedBits ?? undefined}
            rating={rating}
            dailyLabel={`Daily / ${formattedDailyDate}`}
            nextDailyText={nextDailyText}
            onShare={share}
            score={completedScore}
            shareText={shareText}
          />
        )}
      </div>
    </div>
  );

  if (embedded) {
    return content;
  }

  return <PageShell>{content}</PageShell>;
}
