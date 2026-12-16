import classNames from "classnames";
import React from "react";
import { formatBitsCompact } from "../lib/bits-score";
import { Rank, RevealDetail } from "../lib/hidden-dates-context";
import { createWikimediaImageCandidates } from "../lib/image";
import { formatRank } from "../lib/rank";
import { useCardImage } from "../lib/use-card-image";
import { PlayedCard } from "../types/cards";
import { formatYear } from "./index-card";
import * as styles from "../styles/review-panel.css";

interface Props {
  card: PlayedCard;
  detail: RevealDetail;
  onClose: () => void;
}

/**
 * Opens under the card row on the final screen when a card is tapped: the
 * true year beside the prior and posterior, a range chart of the three, the
 * card's blurb and links, a ledger of its bits with each one's rank among
 * the game's cards, and between them the card's picture, large and tilted,
 * rising over the card row.
 */
export default function ReviewPanel({ card, detail, onClose }: Props) {
  const imageCandidates = React.useMemo(
    () =>
      createWikimediaImageCandidates({
        image: card.image,
        imageRepo: card.imageRepo,
      }),
    [card.image, card.imageRepo],
  );
  const { imageSrc } = useCardImage(imageCandidates);
  const bits = (value: null | number, signed = false) =>
    value === null
      ? "–"
      : `${signed && value > 0 ? "+" : ""}${formatBitsCompact(value)}`;
  const rankText = (rank: null | Rank) => (rank ? formatRank(rank) : "");
  const rankTitle = (rank: null | Rank) =>
    rank?.tied ? "Tied with another card" : undefined;
  const placement = detail.correct
    ? "right"
    : detail.placementOffset !== undefined
      ? `off by ${detail.placementOffset}`
      : "missed";
  const tone = (value: null | number) =>
    value === null ? undefined : value >= 0 ? styles.good : styles.bad;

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
      tone: detail.correct ? styles.good : styles.bad,
      value: placement,
    },
  ];

  return (
    <section
      aria-label={`${card.title}: details`}
      className={classNames(
        styles.panel,
        detail.correct ? styles.correct : styles.incorrect,
      )}
    >
      <button
        aria-label="Close"
        className={styles.close}
        onClick={onClose}
        type="button"
      >
        ×
      </button>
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
          <span className={styles.actual}>{formatYear(card.year)}</span>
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
        <p className={styles.fact}>
          {card.fact}{" "}
          <span className={styles.links}>
            <a
              href={`https://www.wikidata.org/wiki/${card.qid}`}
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
                  rel="noopener noreferrer"
                  target="_blank"
                >
                  Wikipedia
                </a>
              </>
            ) : null}
          </span>
        </p>
      </div>
      <div className={styles.photoColumn}>
        {imageSrc ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            alt=""
            className={styles.photo}
            crossOrigin="anonymous"
            draggable={false}
            src={imageSrc}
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
    </section>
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
 * true year as a line, on a shared axis.
 */
function RangeChart({ chart }: { chart: RevealDetail["chart"] }) {
  const ends = [chart.truth];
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
      <line
        className={styles.truthMark}
        x1={x(chart.truth)}
        x2={x(chart.truth)}
        y1={4}
        y2={38}
      />
    </svg>
  );
}
