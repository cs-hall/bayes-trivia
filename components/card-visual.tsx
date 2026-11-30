import classNames from "classnames";
import { motion, Transition } from "motion/react";
import React, { Fragment } from "react";
import { useHiddenDates } from "../lib/hidden-dates-context";
import { createWikimediaImageCandidates } from "../lib/image";
import { useCardImage } from "../lib/use-card-image";
import { useCardTheme } from "../lib/use-card-theme";
import { PlayedCard } from "../types/cards";
import { PreparedCard } from "../types/game";
import RevealGrid from "./reveal-grid";
import * as styles from "../styles/item-card.css";

type TransformValues = {
  rotateX?: number | number[];
  rotateY?: number | number[];
  scale?: number | number[];
  x?: number | number[];
  y?: number | number[];
  z?: number | number[];
};

type Props = {
  animateTransform?: TransformValues;
  backVariant?: "deck" | "fact";
  className?: string;
  flipped?: boolean;
  initialTransform?: false | TransformValues;
  item: PreparedCard | PlayedCard;
  loadImage?: boolean;
  onAnimationComplete?: () => void;
  onClick?: () => void;
  revealDatePill?: boolean;
  surface?: "deck" | "timeline";
  style?: React.CSSProperties;
  transition?: Transition;
};

/** The hues of the theme's success (sage) and danger colours. */
const CORRECT_HUE = 130;
const INCORRECT_HUE = 7;

const DEFAULT_TRANSITION: Transition = {
  type: "spring",
  stiffness: 340,
  damping: 28,
  mass: 1,
};

export default function CardVisual(props: Props) {
  const {
    animateTransform,
    backVariant = "fact",
    className,
    flipped = false,
    initialTransform = false,
    item,
    loadImage = true,
    onAnimationComplete,
    onClick,
    revealDatePill = true,
    surface = "timeline",
    style,
    transition = DEFAULT_TRANSITION,
  } = props;

  const imageCandidates = React.useMemo(
    () =>
      loadImage
        ? createWikimediaImageCandidates({
            image: item.image,
            imageRepo: item.imageRepo,
          })
        : [],
    [item.image, item.imageRepo, loadImage],
  );
  const { imageSrc } = useCardImage(imageCandidates);
  // Placed cards are green when placed right and red when not; cards not
  // yet placed are neutral grey.
  const cardThemeStyle = useCardTheme(
    "played" in item
      ? item.played.correct
        ? CORRECT_HUE
        : INCORRECT_HUE
      : null,
  );
  const hiddenDates = useHiddenDates();
  const datesHidden = !hiddenDates.revealed;
  const revealDetail =
    hiddenDates.revealed && "played" in item
      ? (hiddenDates.revealDetails?.[item.id] ?? null)
      : null;
  const yearLabel = datesHidden
    ? (hiddenDates.labels[item.id] ?? "?")
    : item.year < 0
      ? `${Math.abs(item.year)} BCE`
      : String(item.year);
  const effectiveAnimateTransform = animateTransform ?? {
    rotateY: flipped ? 180 : 0,
  };

  return (
    <div
      className={classNames(styles.itemCard, className, {
        [styles.deckCard]: surface === "deck",
        [styles.played]: "played" in item,
        [styles.flipped]: flipped,
        [styles.bestPriorCard]: revealDetail?.rank === "best",
        [styles.worstPriorCard]: revealDetail?.rank === "worst",
      })}
      onClick={onClick}
      style={{
        ...cardThemeStyle,
        ...style,
      }}
    >
      {revealDetail?.rank ? (
        <span
          className={
            revealDetail.rank === "best"
              ? styles.bestPriorTag
              : styles.worstPriorTag
          }
        >
          {revealDetail.rank === "best" ? "Best prior" : "Worst prior"}
        </span>
      ) : null}
      <div className={styles.cardScene}>
        <motion.div
          animate={effectiveAnimateTransform}
          className={styles.cardFaces}
          initial={initialTransform}
          onAnimationComplete={onAnimationComplete}
          transition={transition}
          style={{ transformStyle: "preserve-3d" }}
        >
          <div
            className={styles.front}
            style={{ pointerEvents: flipped ? "none" : "auto" }}
          >
            <div className={styles.cardContent}>
              <div className={styles.top}>
                <div className={styles.label}>{item.title}</div>
                <div className={styles.description}>{item.subtitle ?? ""}</div>
              </div>
              <div className={styles.image}>
                {imageSrc ? (
                  <div className={styles.imageFrame}>
                    <div className={styles.imageInner}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        alt=""
                        className={styles.imageForeground}
                        crossOrigin="anonymous"
                        decoding="sync"
                        draggable={false}
                        loading="eager"
                        onContextMenu={(event) => {
                          event.preventDefault();
                        }}
                        src={imageSrc}
                      />
                    </div>
                  </div>
                ) : null}
              </div>
            </div>
          </div>
          <div
            className={classNames(styles.back, {
              [styles.deckBack]: backVariant === "deck",
            })}
            style={{ pointerEvents: flipped ? "auto" : "none" }}
          >
            {backVariant === "deck" ? (
              <div className={styles.deckBackContent}>
                <div className={styles.deckBackMark}>W</div>
              </div>
            ) : (
              <div className={styles.cardContent}>
                <span className={styles.fact}>{item.fact}</span>
                <div className={styles.links}>
                  <a
                    href={`https://www.wikidata.org/wiki/${item.qid}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(event) => {
                      event.stopPropagation();
                    }}
                  >
                    Wikidata
                  </a>
                  {item.wikipediaSlug ? (
                    <Fragment>
                      <span className={styles.linkSeparator}>/</span>
                      <a
                        href={`https://en.wikipedia.org/wiki/${item.wikipediaSlug}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(event) => {
                          event.stopPropagation();
                        }}
                      >
                        Wikipedia
                      </a>
                    </Fragment>
                  ) : null}
                </div>
              </div>
            )}
          </div>
        </motion.div>
        {"played" in item ? (
          <>
            <div className={styles.datePillAnchor}>
              <motion.div
                animate={{
                  opacity: revealDatePill ? 1 : 0,
                  y: revealDatePill ? 0 : 6,
                }}
                className={classNames(styles.datePill, {
                  [styles.hiddenDatePill]: datesHidden,
                  [styles.correct]: item.played.correct,
                  [styles.incorrect]: !item.played.correct,
                })}
                initial={false}
                transition={{ duration: 0.2, ease: "easeOut" }}
              >
                <span>{yearLabel}</span>
              </motion.div>
            </div>
            {/* Outside the pill's 3D layer, so its small text stays sharp. */}
            {revealDetail ? (
              <div className={styles.revealDetail}>
                <div
                  className={
                    revealDetail.learning === "best"
                      ? styles.bestLearningYears
                      : revealDetail.learning === "worst"
                        ? styles.worstLearningYears
                        : styles.revealYears
                  }
                >
                  <RevealGrid detail={revealDetail} />
                </div>
                {revealDetail.learning ? (
                  <span
                    className={
                      revealDetail.learning === "best"
                        ? styles.bestLearningTag
                        : styles.worstLearningTag
                    }
                    title={
                      revealDetail.learning === "best"
                        ? "The placements moved this card closest to its true year, relative to your prior"
                        : "The placements moved this card furthest from its true year, relative to your prior"
                    }
                  >
                    {revealDetail.learning === "best"
                      ? "Best learning"
                      : "Worst learning"}
                  </span>
                ) : null}
              </div>
            ) : null}
          </>
        ) : null}
      </div>
    </div>
  );
}
