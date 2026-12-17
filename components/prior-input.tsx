import classNames from "classnames";
import React from "react";
import { parseYear } from "../lib/gap-odds";
import * as styles from "../styles/prior-input.css";

/**
 * How the prior input under the card is drawn. The game uses
 * DEFAULT_PRIOR_INPUT_STYLE; `?prior=a|b|c` in the URL overrides it, to
 * compare the options.
 *
 * - "slip": a paper slip hanging off the bottom of the card, Courier labels.
 * - "form": a line to fill in, like a form: "Prior ____ ± ___ years".
 * - "ledger": two labelled ledger cells (year, ± years) side by side.
 */
export type PriorInputStyle = "slip" | "form" | "ledger";
export const DEFAULT_PRIOR_INPUT_STYLE: PriorInputStyle = "slip";

const STYLE_BY_LETTER: Record<string, PriorInputStyle> = {
  a: "slip",
  b: "form",
  c: "ledger",
};

function useInputStyle(): PriorInputStyle {
  const [inputStyle, setInputStyle] = React.useState(DEFAULT_PRIOR_INPUT_STYLE);
  React.useEffect(() => {
    const letter = new URLSearchParams(window.location.search).get("prior");
    const fromUrl = letter ? STYLE_BY_LETTER[letter.toLowerCase()] : undefined;
    if (fromUrl) setInputStyle(fromUrl);
  }, []);
  return inputStyle;
}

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
 * The prior for the card about to be placed (a year and a ±), right under
 * the card.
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
  const inputStyle = useInputStyle();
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

  const yearInput = (
    <input
      aria-label="Prior: your best guess of the year"
      className={styles.year}
      id="bayes-prior-year"
      inputMode="text"
      onChange={(e) => onYearTextChange(e.target.value)}
      placeholder="1850"
      ref={yearInputRef}
      value={yearText}
    />
  );
  const sigmaInput = (
    <input
      aria-label="Uncertainty in years (one standard deviation)"
      className={styles.sigma}
      id="bayes-prior-sigma"
      inputMode="decimal"
      onChange={(e) => onSigmaTextChange(e.target.value)}
      placeholder="50"
      value={sigmaText}
    />
  );

  return (
    <div
      className={classNames(styles.root, styles[inputStyle])}
      data-bayes-panel=""
      data-tutorial-part="prior"
    >
      {inputStyle === "ledger" ? (
        <div className={styles.cells}>
          <label className={styles.cell}>
            <span className={styles.cellLabel}>Prior year</span>
            {yearInput}
          </label>
          <label className={styles.cell}>
            <span className={styles.cellLabel}>± years</span>
            {sigmaInput}
          </label>
        </div>
      ) : (
        <div className={styles.line}>
          <span className={styles.label}>Prior</span>
          {yearInput}
          <span className={styles.plusMinus}>±</span>
          {sigmaInput}
          {inputStyle === "form" ? (
            <span className={styles.unit}>years</span>
          ) : null}
        </div>
      )}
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
