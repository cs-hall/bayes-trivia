import classNames from "classnames";
import { formatBitsCompact } from "../lib/bits-score";
import { getDeckTitle } from "../lib/categories";
import { RevealDetail } from "../lib/hidden-dates-context";
import { Card, PreparedCardFields } from "../types/cards";
import * as styles from "../styles/index-card.css";

interface Props {
  className?: string;
  detail: RevealDetail;
  imageSrc: null | string;
  item: Card & PreparedCardFields;
  onClick?: () => void;
  style?: React.CSSProperties;
}

export function formatYear(year: number): string {
  return year < 0 ? `${Math.abs(year)} BCE` : String(year);
}

/**
 * A played card on the final screen, as a library index card: a header with
 * its category and the order it was dealt, the title, the picture tipped in at
 * a slight angle, then the true year with the prior → posterior years, and a
 * strip with the bits. Sticky notes on the bottom edge mark the best and
 * worst prior (left) and learning (right). During play the true year and the
 * bits show as "?". Tapping opens the full numbers in a panel below the
 * row (see ReviewPanel).
 */
export default function IndexCard({
  className,
  detail,
  imageSrc,
  item,
  onClick,
  style,
}: Props) {
  return (
    <div
      className={classNames(
        styles.card,
        detail.correct === null
          ? styles.unplaced
          : detail.correct
            ? styles.correct
            : styles.incorrect,
        className,
      )}
      onClick={onClick}
      style={style}
    >
      <IndexCardBody detail={detail} imageSrc={imageSrc} item={item} />
      {detail.rank ? (
        <span
          className={classNames(
            styles.note,
            styles.priorNote,
            detail.rank === "best" ? styles.bestNote : styles.worstNote,
          )}
        >
          {detail.rank === "best" ? "Best prior" : "Worst prior"}
        </span>
      ) : null}
      {detail.learning ? (
        <span
          className={classNames(
            styles.note,
            styles.learningNote,
            detail.learning === "best" ? styles.bestNote : styles.worstNote,
          )}
          title={
            detail.learning === "best"
              ? "The placements moved this card closest to its true year, relative to your prior"
              : "The placements moved this card furthest from its true year, relative to your prior"
          }
        >
          {detail.learning === "best" ? "Best learning" : "Worst learning"}
        </span>
      ) : null}
    </div>
  );
}

/**
 * An index card's contents: the header (category and deal number), title,
 * the picture tipped in, the true year with prior → posterior years, and the
 * bits strip. Shared by the cards in the row and the card about to be placed
 * (which shows it on the face of a card that can still flip).
 */
export function IndexCardBody({
  detail,
  imageSrc,
  item,
}: {
  detail: RevealDetail;
  imageSrc: null | string;
  item: Card & PreparedCardFields;
}) {
  const { hidden } = detail;
  const bits = (value: null | number) =>
    hidden ? "?" : value === null ? "–" : formatBitsCompact(value);
  const gain = hidden ? null : detail.learningBits;
  return (
    <>
      <div className={styles.header}>
        <span className={styles.category}>
          {getDeckTitle(item.deckId) ?? "Card"}
        </span>
        <span className={styles.number}>No. {detail.number}</span>
      </div>
      <div className={styles.title}>{item.title}</div>
      {item.subtitle ? (
        <div className={styles.subtitle}>{item.subtitle}</div>
      ) : null}
      {imageSrc ? (
        <div className={styles.photoWell}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            alt=""
            className={classNames(
              styles.photo,
              detail.number % 2 === 0 ? styles.tiltRight : styles.tiltLeft,
            )}
            crossOrigin="anonymous"
            draggable={false}
            onContextMenu={(event) => event.preventDefault()}
            src={imageSrc}
          />
        </div>
      ) : null}
      <div className={styles.readout}>
        <div className={styles.years}>
          <span className={styles.actual}>
            {hidden ? "?" : formatYear(item.year)}
          </span>
          {detail.prior || detail.posterior ? (
            <span className={styles.priorPosterior}>
              {detail.prior?.year ?? "–"} → {detail.posterior?.year ?? "–"}
            </span>
          ) : null}
        </div>
        <div className={styles.bits}>
          <span className={styles.bitsLabel}>bits</span>
          <span>
            {bits(detail.priorBits)} →{" "}
            <span
              className={
                gain === null
                  ? undefined
                  : gain >= 0
                    ? styles.gain
                    : styles.loss
              }
            >
              {bits(detail.posteriorBits)}
            </span>
          </span>
        </div>
      </div>
    </>
  );
}
