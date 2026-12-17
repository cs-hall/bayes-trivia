import classNames from "classnames";
import React from "react";
import { GameBits } from "../lib/bits-score";
import { DAILY_DIFFICULTY, formatTimeUntilNextDaily } from "../lib/daily";
import { buildShareText } from "../lib/share";
import { useDailyRating } from "../lib/use-daily-rating";
import DailyCompletedSummary from "./daily-completed-summary";
import { DAILY_DATE_LOCALE, formatDailyDate } from "./daily-meta-chips";
import DailyRatingLine from "./daily-rating-line";
import IndexPanel from "./index-panel";
import PageShell from "./page-shell";
import * as buttonStyles from "../styles/button.css";
import * as styles from "../styles/daily-entry-screen.css";
import * as panelStyles from "../styles/index-panel.css";

interface Props {
  /** Prior and posterior bits of today's finished game, if it had priors. */
  completedBits?: GameBits | null;
  completedResults?: boolean[] | null;
  completedScore?: number | null;
  dailyDateKey: string;
  embedded?: boolean;
  onStart: () => void;
}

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

  const shareMessage = React.useMemo(
    () =>
      completedScore === null
        ? ""
        : buildShareText({
            bits: completedBits ?? undefined,
            rating: rating ?? undefined,
            dateKey: dailyDateKey,
            difficulty: DAILY_DIFFICULTY,
            mode: "daily",
            path: "/daily",
            results: completedResults ?? undefined,
            score: completedScore,
          }),
    [completedBits, completedResults, completedScore, dailyDateKey, rating],
  );

  const content = (
    <div className={styles.screen}>
      <div className={styles.stage}>
        {completedScore === null ? (
          <IndexPanel
            header={{
              left: `Daily · ${formattedDailyDate}`,
              right: <DailyRatingLine compact rating={rating} />,
            }}
          >
            <p className={panelStyles.copy}>
              Today&apos;s cards, the same for everyone. Give each a prior,
              place it on the timeline, and see how many bits you earn.
            </p>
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
            <div className={panelStyles.footnote}>{nextDailyText}</div>
          </IndexPanel>
        ) : (
          <DailyCompletedSummary
            bits={completedBits ?? undefined}
            rating={rating}
            dailyLabel={`Daily · ${formattedDailyDate}`}
            nextDailyText={nextDailyText}
            score={completedScore}
            shareMessage={shareMessage}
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
