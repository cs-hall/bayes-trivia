import React from "react";
import AppHead from "../components/app-head";
import DailyEntryScreen from "../components/daily-entry-screen";
import GameRouteScreen from "../components/game-route-screen";
import { GameBits, gameBitsForCards } from "../lib/bits-score";
import { getCurrentDailyDateKey } from "../lib/daily";
import { loadDailyGameSnapshot } from "../lib/daily-storage";
import { resolveBounds } from "../lib/hidden-posterior";
import { getShareResults } from "../lib/share";

export default function DailyPage() {
  const [started, setStarted] = React.useState(false);
  const [completedResults, setCompletedResults] = React.useState<
    boolean[] | null
  >(null);
  const [completedScore, setCompletedScore] = React.useState<null | number>(
    null,
  );
  const [completedBits, setCompletedBits] = React.useState<GameBits | null>(
    null,
  );
  const dateKey = React.useMemo(() => getCurrentDailyDateKey(), []);

  React.useEffect(() => {
    const snapshot = loadDailyGameSnapshot();

    if (!snapshot || snapshot.dateKey !== dateKey || snapshot.lives > 0) {
      setCompletedResults(null);
      setCompletedScore(null);
      setCompletedBits(null);
      return;
    }

    setCompletedBits(
      gameBitsForCards(snapshot.played, resolveBounds(null, null)),
    );

    setCompletedResults(getShareResults(snapshot.played));
    setCompletedScore(
      snapshot.played.filter((item) => item.played.correct).length - 1,
    );
  }, [dateKey]);

  if (!started && completedScore === null) {
    return (
      <>
        <AppHead title="Daily | Bayes' History Bits" />
        <DailyEntryScreen
          completedBits={completedBits}
          completedResults={completedResults}
          completedScore={completedScore}
          dailyDateKey={dateKey}
          onStart={() => setStarted(true)}
        />
      </>
    );
  }

  return (
    <>
      <AppHead title="Daily | Bayes' History Bits" />
      <GameRouteScreen mode="daily" skipRouteIntro />
    </>
  );
}
