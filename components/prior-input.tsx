import React from "react";
import { parseYear } from "../lib/gap-odds";
import * as styles from "../styles/prior-input.css";

interface Props {
  /** The opening card: placed with a Place button rather than dragged. */
  awaitingFirstCard: boolean;
  /** Bumped when the player tries to place without a prior. */
  nudge: number;
  onConfirmFirstCard: () => void;
  onSigmaTextChange: (value: string) => void;
  onYearTextChange: (value: string) => void;
  sigmaText: string;
  yearText: string;
}

/**
 * The prior for the card about to be placed, right under the card, as a
 * line to fill in: "Prior ____ ± ___ years".
 */
export default function PriorInput({
  awaitingFirstCard,
  nudge,
  onConfirmFirstCard,
  onSigmaTextChange,
  onYearTextChange,
  sigmaText,
  yearText,
}: Props) {
  const yearInputRef = React.useRef<HTMLInputElement | null>(null);
  const [showNudge, setShowNudge] = React.useState(false);
  React.useEffect(() => {
    if (nudge === 0) return;
    setShowNudge(true);
    yearInputRef.current?.focus();
    const id = window.setTimeout(() => setShowNudge(false), 2600);
    return () => window.clearTimeout(id);
  }, [nudge]);

  const sigmaValue = Number(sigmaText);
  const hasPrior =
    parseYear(yearText) !== null &&
    sigmaText.trim() !== "" &&
    Number.isFinite(sigmaValue) &&
    sigmaValue > 0;

  return (
    <div className={styles.root} data-bayes-panel="" data-tutorial-part="prior">
      <div className={styles.line}>
        <label className={styles.label} htmlFor="bayes-prior-year">
          Prior
        </label>
        <input
          className={styles.year}
          id="bayes-prior-year"
          inputMode="text"
          onChange={(e) => onYearTextChange(e.target.value)}
          placeholder="1850"
          ref={yearInputRef}
          value={yearText}
        />
        <span className={styles.plusMinus}>±</span>
        <input
          aria-label="Uncertainty in years (one standard deviation)"
          className={styles.sigma}
          id="bayes-prior-sigma"
          inputMode="decimal"
          onChange={(e) => onSigmaTextChange(e.target.value)}
          placeholder="50"
          value={sigmaText}
        />
        <span className={styles.unit}>years</span>
      </div>
      {awaitingFirstCard ? (
        <button
          className={styles.place}
          disabled={!hasPrior}
          onClick={onConfirmFirstCard}
          type="button"
        >
          Place
        </button>
      ) : null}
      {showNudge ? (
        <div className={styles.nudge}>
          Set a prior (year and ±) before placing the card.
        </div>
      ) : null}
    </div>
  );
}
