import classNames from "classnames";
import { formatBitsCompact as formatBits } from "../lib/bits-score";
import { RevealDetail } from "../lib/hidden-dates-context";
import * as styles from "../styles/reveal-grid.css";

/**
 * Under a revealed card's true year, in three columns:
 *
 *   Prior    Posterior
 *   1400  →  2008
 *   ±100     ±5
 *   −12.4 →  −444
 *        bits
 *
 * The posterior bits are green if the card order helped (more bits than the
 * prior) and red if it hurt: the same difference that picks best and worst
 * learning.
 */
export default function RevealGrid(props: { detail: RevealDetail }) {
  const { posterior, posteriorBits, prior, priorBits } = props.detail;
  const bitsText = (bits: null | number) =>
    bits === null ? "–" : formatBits(bits);
  const gain =
    priorBits !== null && posteriorBits !== null
      ? posteriorBits - priorBits
      : null;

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
      <span className={styles.bits}>{bitsText(priorBits)}</span>
      <span className={styles.arrow}>→</span>
      <span
        className={classNames(
          styles.bits,
          gain === null ? undefined : gain >= 0 ? styles.good : styles.bad,
        )}
      >
        {bitsText(posteriorBits)}
      </span>
      <span className={styles.footLabel}>bits</span>
    </div>
  );
}
