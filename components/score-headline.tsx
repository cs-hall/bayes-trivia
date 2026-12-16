import classNames from "classnames";
import { formatBits, GameBits } from "../lib/bits-score";
import Score from "./score";
import * as styles from "../styles/score.css";

interface Props {
  /** Best Prior bits for this game type (free play). */
  bestBits?: null | number;
  /** Prior and posterior bits; without them the raw score is the headline. */
  bits?: GameBits;
  /** Today's par in Prior bits (daily). */
  par?: number;
  score: number;
}

/**
 * The game's score in the index-card style: Prior bits as the headline, and
 * beside it a ledger with how it compares to par, Post bits, the raw score
 * (cards placed right) and the best.
 */
export default function ScoreHeadline(props: Props) {
  const { bestBits, bits, par, score } = props;
  if (!bits) return <Score score={score} title="Score" />;
  const signed = (value: number) =>
    `${value > 0 ? "+" : ""}${formatBits(value)}`;
  const vsPar = par === undefined ? null : bits.prior - par;
  const rows: Array<{
    label: string;
    title: string;
    tone?: string;
    value: string;
  }> = [];
  if (vsPar !== null) {
    rows.push({
      label: "vs par",
      title: `Prior bits minus today's par (${Math.round(par!)} bits)`,
      tone: vsPar >= 0 ? styles.good : styles.bad,
      value: signed(vsPar),
    });
  }
  rows.push(
    {
      label: "post bits",
      title:
        "Bits over a blind guess from your final posteriors (priors plus the card order)",
      value: formatBits(bits.posterior),
    },
    {
      label: "raw score",
      title: "Cards placed in the right slot",
      value: String(score),
    },
  );
  if (bestBits !== undefined && bestBits !== null) {
    rows.push({
      label: "best",
      title: "Your best Prior bits for this game type",
      value: formatBits(bestBits),
    });
  }

  return (
    <div className={styles.headline}>
      <div
        className={styles.prior}
        title="Bits over a blind guess from your priors: each bit means twice the probability on the true year"
      >
        <span className={styles.priorLabel}>Prior bits</span>
        <span className={styles.priorValue}>{formatBits(bits.prior)}</span>
      </div>
      <div className={styles.ledger}>
        {rows.map((row) => (
          <div className={styles.ledgerRow} key={row.label} title={row.title}>
            <span className={styles.ledgerLabel}>{row.label}</span>
            <span className={classNames(styles.ledgerValue, row.tone)}>
              {row.value}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
