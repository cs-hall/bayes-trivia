import { formatBits, GameBits } from "../lib/bits-score";
import Score from "./score";
import * as styles from "../styles/score.css";

interface Props {
  /** Prior and posterior bits; without them the raw score is the headline. */
  bits?: GameBits;
  score: number;
}

/**
 * The game's score: Prior bits as the headline, with Post bits and the raw
 * score (correct placements) under it.
 */
export default function ScoreHeadline(props: Props) {
  const { bits, score } = props;
  if (!bits) return <Score score={score} title="Score" />;
  return (
    <div className={styles.headline}>
      <span title="Bits over a blind guess from your priors: each bit means twice the probability on the true year">
        <Score score={formatBits(bits.prior)} title="Prior bits" />
      </span>
      <div className={styles.subScores}>
        <span title="Bits over a blind guess from your final posteriors (priors plus the card order)">
          Post bits{" "}
          <b className={styles.subValue}>{formatBits(bits.posterior)}</b>
        </span>
        <span title="Cards placed in the right slot">
          Raw Score <b className={styles.subValue}>{score}</b>
        </span>
      </div>
    </div>
  );
}
