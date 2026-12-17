import classNames from "classnames";
import { motion, useAnimationControls, useReducedMotion } from "motion/react";
import React from "react";
import { formatBitsCompact } from "../lib/bits-score";
import { Rank, RevealDetail } from "../lib/hidden-dates-context";
import { createWikimediaImageCandidates } from "../lib/image";
import { formatRank } from "../lib/rank";
import { useCardImage } from "../lib/use-card-image";
import { Card } from "../types/cards";
import { formatYear } from "./index-card";
import * as styles from "../styles/review-panel.css";

interface Props {
  card: Card & { id: string };
  detail: RevealDetail;
  onClose: () => void;
  /**
   * "deck": the next card's panel, hanging just below the deck, over the
   * timeline chart. "below": a placed card's, under the card row (the board
   * scrolls to it during play).
   */
  placement: "deck" | "below";
  /**
   * During play the board's layout is fixed to the window, so a "below"
   * panel hangs off the bottom of the card row instead of joining the
   * layout; the board scrolls down to it.
   */
  hanging?: boolean;
}

const HIDDEN = "?";

/**
 * Opens when a card is tapped (one at a time): the true year beside the
 * prior and posterior, a range chart of the three, the card's picture large
 * in the middle, and a ledger of its bits with each one's rank among the
 * game's cards. At the end it adds the card's blurb and links. During play
 * the true year, the bits and the blurb (which often gives the year away)
 * are hidden; the prior and posterior are shown, as they are known.
 */
export default function ReviewPanel({
  card,
  detail,
  hanging = false,
  onClose,
  placement,
}: Props) {
  const reduceMotion = useReducedMotion();
  // Turns over into view, like the card flipping to its back, each time it
  // opens or switches to another card (one panel is reused, not replaced).
  const flip = useAnimationControls();
  React.useEffect(() => {
    flip.set(reduceMotion ? { opacity: 0 } : { opacity: 0, rotateY: -80 });
    void flip.start({
      opacity: 1,
      rotateY: 0,
      transition: {
        duration: reduceMotion ? 0.12 : 0.38,
        ease: [0.22, 1, 0.36, 1],
      },
    });
  }, [card.id, flip, reduceMotion]);
  const sectionRef = React.useRef<HTMLElement | null>(null);
  // Under the row, bring it into view (the board scrolls to it).
  React.useEffect(() => {
    if (placement !== "below") return;
    const frame = window.requestAnimationFrame(() => {
      sectionRef.current?.scrollIntoView({
        behavior: reduceMotion ? "auto" : "smooth",
        block: "nearest",
      });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [card.id, placement, reduceMotion]);
  const imageCandidates = React.useMemo(
    () =>
      createWikimediaImageCandidates({
        image: card.image,
        imageRepo: card.imageRepo,
      }),
    [card.image, card.imageRepo],
  );
  const { imageSrc } = useCardImage(imageCandidates);
  // The picture's width ÷ height, once loaded: it's scaled to fill as much
  // of its region as its shape allows.
  const [photoRatio, setPhotoRatio] = React.useState(4 / 3);
  const { hidden } = detail;

  const bits = (value: null | number, signed = false) =>
    hidden || value === null
      ? hidden
        ? HIDDEN
        : "–"
      : `${signed && value > 0 ? "+" : ""}${formatBitsCompact(value)}`;
  const rankText = (rank: null | Rank) =>
    hidden ? "" : rank ? formatRank(rank) : "";
  const rankTitle = (rank: null | Rank) =>
    rank?.tied ? "Tied with another card" : undefined;
  const tone = (value: null | number) =>
    hidden || value === null
      ? undefined
      : value >= 0
        ? styles.good
        : styles.bad;
  const placementText =
    detail.correct === null
      ? "–"
      : detail.correct
        ? "right"
        : detail.placementOffset !== undefined
          ? `off by ${detail.placementOffset}`
          : "missed";

  const ledger: Array<{
    label: string;
    rank?: null | Rank;
    tone?: string;
    value: string;
  }> = [
    {
      label: "prior",
      rank: detail.priorRank,
      tone: tone(detail.priorBits),
      value: bits(detail.priorBits),
    },
    {
      label: "posterior",
      rank: detail.posteriorRank,
      tone: tone(detail.posteriorBits),
      value: bits(detail.posteriorBits),
    },
    {
      label: "learned",
      rank: detail.learningRank,
      tone: tone(detail.learningBits),
      value: bits(detail.learningBits, true),
    },
    {
      label: "placement",
      tone:
        detail.correct === null
          ? undefined
          : detail.correct
            ? styles.good
            : styles.bad,
      value: placementText,
    },
  ];

  return (
    <motion.section
      animate={flip}
      aria-label={`${card.title}: details`}
      className={classNames(
        styles.panel,
        placement === "deck"
          ? styles.deck
          : hanging
            ? styles.hanging
            : styles.below,
        detail.correct === null
          ? styles.unplaced
          : detail.correct
            ? styles.correct
            : styles.incorrect,
      )}
      data-review-panel=""
      ref={sectionRef}
      // A tap anywhere on it closes it.
      onClick={onClose}
      style={{ transformPerspective: 1400 }}
      title="Tap to close"
    >
      <div className={styles.main}>
        <div className={styles.heading}>
          <span className={styles.number}>No. {detail.number}</span>
          <span className={styles.title}>{card.title}</span>
        </div>
        {card.subtitle ? (
          <div className={styles.subtitle}>{card.subtitle}</div>
        ) : null}
        <div className={styles.dates}>
          <span className={styles.dateLabel}>Actual</span>
          <span className={hidden ? styles.actualHidden : styles.actual}>
            {hidden ? HIDDEN : formatYear(card.year)}
          </span>
          <span />
          <span className={styles.dateLabel}>Prior</span>
          <span className={styles.prior}>{detail.prior?.year ?? "–"}</span>
          <span className={styles.spread}>{detail.prior?.spread ?? ""}</span>
          <span className={styles.dateLabel}>Posterior</span>
          <span className={styles.posterior}>
            {detail.posterior?.year ?? "–"}
          </span>
          <span className={styles.spread}>
            {detail.posterior?.spread ?? ""}
          </span>
        </div>
        <RangeChart chart={detail.chart} />
        {hidden ? (
          <p className={styles.hiddenNote}>
            The true year, the bits and the card's blurb show at the end.
          </p>
        ) : (
          <p className={styles.fact}>
            {card.fact}{" "}
            <span className={styles.links}>
              <a
                href={`https://www.wikidata.org/wiki/${card.qid}`}
                onClick={(event) => event.stopPropagation()}
                rel="noopener noreferrer"
                target="_blank"
              >
                Wikidata
              </a>
              {card.wikipediaSlug ? (
                <>
                  {" · "}
                  <a
                    href={`https://en.wikipedia.org/wiki/${card.wikipediaSlug}`}
                    onClick={(event) => event.stopPropagation()}
                    rel="noopener noreferrer"
                    target="_blank"
                  >
                    Wikipedia
                  </a>
                </>
              ) : null}
            </span>
          </p>
        )}
      </div>
      <div className={styles.photoColumn}>
        {imageSrc ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            alt=""
            className={styles.photo}
            crossOrigin="anonymous"
            draggable={false}
            onLoad={(event) => {
              const { naturalHeight, naturalWidth } = event.currentTarget;
              if (naturalWidth > 0 && naturalHeight > 0) {
                setPhotoRatio(naturalWidth / naturalHeight);
              }
            }}
            src={imageSrc}
            style={
              {
                [styles.photoRatioVar]: String(photoRatio),
              } as React.CSSProperties
            }
          />
        ) : null}
      </div>
      <div className={styles.ledger}>
        <div className={styles.ledgerHead}>
          <span>Bits ledger</span>
          <span>rank</span>
        </div>
        {ledger.map((row) => (
          <div className={styles.ledgerRow} key={row.label}>
            <span className={styles.ledgerLabel}>{row.label}</span>
            <span className={classNames(styles.ledgerValue, row.tone)}>
              {row.value}
            </span>
            <span
              className={styles.ledgerRank}
              title={rankTitle(row.rank ?? null)}
            >
              {rankText(row.rank ?? null)}
            </span>
          </div>
        ))}
      </div>
    </motion.section>
  );
}

/** Tick spacing of 1, 2 or 5 × 10ⁿ years, about five ticks across. */
function tickStep(span: number): number {
  const raw = span / 5;
  const power = 10 ** Math.floor(Math.log10(raw));
  const unit = raw / power;
  return (unit < 1.5 ? 1 : unit < 3.5 ? 2 : unit < 7.5 ? 5 : 10) * power;
}

const WIDTH = 360;
const LEFT = 10;
const RIGHT = WIDTH - 10;

/**
 * The prior and posterior as ±1 sd bars with a dot at the centre, and the
 * true year (once known) as a line, on a shared axis.
 */
function RangeChart({ chart }: { chart: RevealDetail["chart"] }) {
  const ends: number[] = [];
  if (chart.truth !== null) ends.push(chart.truth);
  if (chart.prior) {
    ends.push(
      chart.prior.mu - chart.prior.sigma,
      chart.prior.mu + chart.prior.sigma,
    );
  }
  if (chart.posterior) {
    ends.push(
      chart.posterior.median - chart.posterior.sd,
      chart.posterior.median + chart.posterior.sd,
    );
  }
  if (ends.length === 0) return null;
  let lo = Math.min(...ends);
  let hi = Math.max(...ends);
  const pad = Math.max((hi - lo) * 0.08, 5);
  lo -= pad;
  hi += pad;
  const x = (year: number) => LEFT + ((year - lo) / (hi - lo)) * (RIGHT - LEFT);
  const step = tickStep(hi - lo);
  const ticks: number[] = [];
  for (let t = Math.ceil(lo / step) * step; t <= hi; t += step) ticks.push(t);
  const tickLabel = (year: number) =>
    year < 0 ? `${Math.abs(year)} BCE` : String(year);

  return (
    <svg
      aria-hidden="true"
      className={styles.chart}
      viewBox={`0 0 ${WIDTH} 54`}
    >
      <line className={styles.axis} x1={LEFT} x2={RIGHT} y1={38} y2={38} />
      {ticks.map((t) => (
        <g key={t}>
          <line className={styles.axis} x1={x(t)} x2={x(t)} y1={38} y2={34} />
          <text className={styles.tickLabel} x={x(t)} y={50}>
            {tickLabel(t)}
          </text>
        </g>
      ))}
      {chart.prior ? (
        <g className={styles.priorMark}>
          <line
            x1={x(chart.prior.mu - chart.prior.sigma)}
            x2={x(chart.prior.mu + chart.prior.sigma)}
            y1={14}
            y2={14}
          />
          <circle cx={x(chart.prior.mu)} cy={14} r={3} />
        </g>
      ) : null}
      {chart.posterior ? (
        <g className={styles.posteriorMark}>
          <line
            x1={x(chart.posterior.median - chart.posterior.sd)}
            x2={x(chart.posterior.median + chart.posterior.sd)}
            y1={26}
            y2={26}
          />
          <circle cx={x(chart.posterior.median)} cy={26} r={3} />
        </g>
      ) : null}
      {chart.truth !== null ? (
        <line
          className={styles.truthMark}
          x1={x(chart.truth)}
          x2={x(chart.truth)}
          y1={4}
          y2={38}
        />
      ) : null}
    </svg>
  );
}
