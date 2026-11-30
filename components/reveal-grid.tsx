import classNames from "classnames";
import { formatBitsCompact as formatBits } from "../lib/bits-score";
import { RevealDetail } from "../lib/hidden-dates-context";
import * as styles from "../styles/reveal-grid.css";

/** How the bits row is labelled (options under review). */
export type RevealBitsStyle = "unit" | "middle" | "change";
export const REVEAL_BITS_STYLE: RevealBitsStyle = "change";

/**
 * Under a revealed card's true year, in three columns:
 *
 *   Prior      Posterior
 *   1900   →   1892
 *   ±50        ±12
 *   4.3        6.1           (the bits row: see RevealBitsStyle)
 */
export default function RevealGrid(props: {
  detail: RevealDetail;
  variant?: RevealBitsStyle;
}) {
  const { detail, variant = REVEAL_BITS_STYLE } = props;
  const { posterior, posteriorBits, prior, priorBits } = detail;
  const bitsText = (bits: null | number) =>
    bits === null ? "–" : formatBits(bits);
  const sign = (bits: null | number) =>
    bits === null ? undefined : bits >= 0 ? styles.good : styles.bad;
  const gain =
    priorBits !== null && posteriorBits !== null
      ? posteriorBits - priorBits
      : null;

  let bitsRow: React.ReactNode;
  if (variant === "middle") {
    // "bits" in the arrow column; each value green above a blind guess,
    // red below it.
    bitsRow = (
      <>
        <span className={classNames(styles.bits, sign(priorBits))}>
          {bitsText(priorBits)}
        </span>
        <span className={styles.middleLabel}>bits</span>
        <span className={classNames(styles.bits, sign(posteriorBits))}>
          {bitsText(posteriorBits)}
        </span>
      </>
    );
  } else if (variant === "change") {
    // An arrow like the years; the posterior green if the order helped,
    // red if it hurt.
    bitsRow = (
      <>
        <span className={styles.bits}>{bitsText(priorBits)}</span>
        <span className={styles.arrow}>→</span>
        <span className={classNames(styles.bits, sign(gain))}>
          {bitsText(posteriorBits)}
        </span>
        <span className={styles.footLabel}>bits</span>
      </>
    );
  } else {
    // Plain values, each with its unit under it.
    bitsRow = (
      <>
        <span className={styles.bits}>{bitsText(priorBits)}</span>
        <span />
        <span className={styles.bits}>{bitsText(posteriorBits)}</span>
        <span className={styles.unitBelow}>bits</span>
        <span />
        <span className={styles.unitBelow}>bits</span>
      </>
    );
  }

  return (
    <div
      className={styles.grid}
      title={
        gain === null
          ? undefined
          : `Bits over a blind guess at the true year. The order ${gain >= 0 ? "added" : "cost"} ${formatBits(Math.abs(gain))} bits.`
      }
    >
      <span className={styles.head}>Prior</span>
      <span />
      <span className={styles.head}>Posterior</span>
      <span className={styles.year}>{prior?.year ?? "–"}</span>
      <span className={styles.arrow}>→</span>
      <span className={styles.year}>{posterior?.year ?? "?"}</span>
      <span className={styles.spread}>{prior?.spread ?? ""}</span>
      <span />
      <span className={styles.spread}>{posterior?.spread ?? ""}</span>
      {bitsRow}
    </div>
  );
}
