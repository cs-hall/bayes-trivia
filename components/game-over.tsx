import classNames from "classnames";
import { motion } from "motion/react";
import React from "react";
import { GameBits } from "../lib/bits-score";
import { CalibrationRecord } from "../lib/calibration";
import { formatTimeUntilNextDaily } from "../lib/daily";
import { buildShareText, getShareResults } from "../lib/share";
import { useDailyRating } from "../lib/use-daily-rating";
import { PlayedCard } from "../types/cards";
import { GameDifficulty } from "../types/game";
import { GameMode, SelectionRoute } from "../types/routes";
import Button from "./button";
import CalibrationReview from "./calibration-review";
import DailyCompletedSummary from "./daily-completed-summary";
import { DAILY_DATE_LOCALE, formatDailyDate } from "./daily-meta-chips";
import FreePlayBreadcrumbs from "./free-play-breadcrumbs";
import Score from "./score";
import ShareSheet from "./share-sheet";
import * as buttonStyles from "../styles/button.css";
import * as styles from "../styles/game-over.css";

interface Props {
  /** Prior and posterior bits over a blind guess, summed over the cards. */
  bits?: GameBits;
  /** Best Prior bits for this route and difficulty (free play). */
  bestBits?: null | number;
  /** Every card scored on this device (this game included). */
  calibrationHistory?: CalibrationRecord[];
  /** This game's cards with a prior. */
  calibrationRecords?: CalibrationRecord[];
  dailyDateKey?: string;
  difficulty: GameDifficulty;
  gameMode: GameMode;
  highscore: number;
  played: PlayedCard[];
  resetGame?: () => void;
  routePath: string;
  score: number;
  selectionRoute?: SelectionRoute;
  showImmediately?: boolean;
}

export default function GameOver(props: Props) {
  const {
    bestBits = null,
    bits,
    calibrationHistory = [],
    calibrationRecords = [],
    dailyDateKey,
    difficulty,
    gameMode,
    highscore,
    played,
    resetGame,
    routePath,
    score,
    selectionRoute,
    showImmediately = false,
  } = props;

  const dailyRating = useDailyRating(
    gameMode === "daily" ? dailyDateKey : undefined,
  );
  const [nextDailyText, setNextDailyText] = React.useState(() =>
    formatTimeUntilNextDaily(new Date(), "Next in"),
  );
  const formattedDailyDate = React.useMemo(() => {
    if (!dailyDateKey) {
      return "";
    }

    return formatDailyDate(dailyDateKey, DAILY_DATE_LOCALE);
  }, [dailyDateKey]);

  React.useEffect(() => {
    if (gameMode !== "daily") {
      return;
    }

    const updateNextDailyText = () => {
      setNextDailyText(formatTimeUntilNextDaily(new Date(), "Next in"));
    };

    updateNextDailyText();
    const intervalId = window.setInterval(updateNextDailyText, 30000);

    return () => {
      window.clearInterval(intervalId);
    };
  }, [gameMode]);

  const shareMessage = React.useMemo(
    () =>
      buildShareText({
        bestBits: gameMode === "free-play" ? bestBits : undefined,
        bits,
        dateKey: dailyDateKey,
        rating: gameMode === "daily" ? (dailyRating ?? undefined) : undefined,
        difficulty,
        highscore: gameMode === "free-play" ? highscore : undefined,
        mode: gameMode,
        path: routePath,
        results: getShareResults(played),
        score,
        selectionRoute,
      }),
    [
      bestBits,
      bits,
      dailyDateKey,
      dailyRating,
      difficulty,
      gameMode,
      highscore,
      played,
      routePath,
      score,
      selectionRoute,
    ],
  );

  if (gameMode === "daily" && dailyDateKey) {
    return (
      <motion.div
        animate={{ opacity: 1 }}
        className={styles.gameOver}
        initial={showImmediately ? false : { opacity: 0 }}
        transition={{ duration: 0.24, ease: "easeOut" }}
      >
        <motion.div
          animate={{ opacity: 1 }}
          className={styles.dailySummary}
          initial={showImmediately ? false : { opacity: 0 }}
          transition={{ delay: 0.14, duration: 0.28, ease: "easeOut" }}
        >
          <DailyCompletedSummary
            rating={dailyRating}
            dailyLabel={`Daily · ${formattedDailyDate}`}
            nextDailyText={nextDailyText}
            review={
              calibrationRecords.length > 0
                ? (header) => (
                    <CalibrationReview
                      bits={bits}
                      header={header}
                      history={calibrationHistory}
                      par={dailyRating?.par}
                      records={calibrationRecords}
                      score={score}
                    />
                  )
                : undefined
            }
            score={score}
            shareMessage={shareMessage}
          />
        </motion.div>
      </motion.div>
    );
  }

  return (
    <motion.div
      animate={{ opacity: 1 }}
      className={styles.gameOver}
      initial={{ opacity: 0 }}
      transition={{ duration: 0.24, ease: "easeOut" }}
    >
      <motion.div
        animate={{ opacity: 1 }}
        className={styles.freePlaySummary}
        initial={{ opacity: 0 }}
        transition={{ delay: 0.14, duration: 0.28, ease: "easeOut" }}
      >
        <div className={styles.summaryStack}>
          {selectionRoute ? (
            <FreePlayBreadcrumbs selectionRoute={selectionRoute} />
          ) : null}
          {calibrationRecords.length > 0 ? (
            <CalibrationReview
              bestBits={bestBits}
              bits={bits}
              history={calibrationHistory}
              highscore={highscore}
              records={calibrationRecords}
              score={score}
            />
          ) : (
            <div className={styles.scoresWrapper}>
              <Score score={score} title="Score" />
              <Score score={highscore} title="Best" />
            </div>
          )}
          <div className={styles.buttons}>
            {resetGame ? (
              <Button
                className={buttonStyles.stamp}
                fullWidth
                onClick={resetGame}
                text="Play again"
              />
            ) : null}
            <ShareSheet
              buttonClassName={classNames(
                buttonStyles.fullWidth,
                buttonStyles.stamp,
                { [buttonStyles.stampMinimal]: !!resetGame },
              )}
              text={shareMessage}
            />
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}
