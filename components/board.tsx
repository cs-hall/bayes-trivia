import classNames from "classnames";
import { AnimatePresence, motion } from "motion/react";
import React from "react";
import {
  formatBitsCompact,
  logScoreToBits,
  sumGameBits,
} from "../lib/bits-score";
import { CalibrationRecord, loadHistory, recordGame } from "../lib/calibration";
import { boardForCards } from "../lib/game-board";
import {
  checkCorrect,
  drawNextCard,
  preloadImage,
} from "../lib/game-selection";
import { parseYear } from "../lib/gap-odds";
import { HiddenDatesContext, RevealDetail } from "../lib/hidden-dates-context";
import {
  Prior,
  PRIOR_SIGMA_MAX,
  PRIOR_SIGMA_MIN,
  posteriorLogScore,
  priorLogScore,
  resolveBounds,
} from "../lib/hidden-posterior";
import {
  createPlacementAnimationState,
  PlacementAnimationState,
  PlacementRequest,
} from "../lib/placement-animation";
import { TrimmedCurve, trimBoard, trimCurve } from "../lib/posterior-history";
import { rankByValue } from "../lib/rank";
import { EIFFEL_ID, TRAP_PRIOR, TutorialScene } from "../lib/tutorial";
import {
  intersectYearRange,
  useFreePlayYearRange,
} from "../lib/use-free-play-year-range";
import { PlayedCard } from "../types/cards";
import { GameDifficulty, GameState } from "../types/game";
import { PreparedCard } from "../types/game";
import { GameMode, SelectionRoute } from "../types/routes";
import BayesPanel from "./bayes-panel";
import DealAnimationLayer from "./deal-animation-layer";
import GameOver from "./game-over";
import Lives from "./lives";
import MoveTrace from "./move-trace";
import NextItemList from "./next-item-list";
import PlacementAnimationLayer from "./placement-animation-layer";
import PlayedItemList from "./played-item-list";
import PriorInput from "./prior-input";
import ReviewPanel from "./review-panel";
import TimelineLeaderLines from "./timeline-leader-lines";
import TutorialCoach, { STEP_FOCUS, TutorialStep } from "./tutorial-coach";
import * as styles from "../styles/board.css";
import * as reviewPanelStyles from "../styles/review-panel.css";

const DEAL_REVEAL_DELAY_MS = 120;
const DEAL_REVEAL_DURATION_MS = 760;
const GAME_OVER_FADE_DURATION_MS = 280;
const GAME_OVER_LINGER_DURATION_MS = 750;
const OPENING_DEAL_DELAY_MS = 500;
const OPENING_DEAL_DURATION_MS = 820;
const EDGE_SCROLL_THRESHOLD = 36;
const EDGE_SCROLL_MAX_STEP = 10;

/** Cards in the order they were placed. */
function placementOrder(cards: PlayedCard[]) {
  return cards
    .map((card, position) => ({
      card,
      order: card.played.placementIndex ?? position,
    }))
    .sort((a, b) => a.order - b.order)
    .map((entry) => entry.card);
}

function parsePrior(yearText: string, sigmaText: string): Prior | null {
  const mu = parseYear(yearText);
  const sigma = Number(sigmaText);
  if (mu === null || !Number.isFinite(sigma) || sigma <= 0) return null;
  return {
    mu,
    sigma: Math.min(PRIOR_SIGMA_MAX, Math.max(PRIOR_SIGMA_MIN, sigma)),
  };
}

/** { year: "500 BC", spread: "±75" }. */
function yearAndSpread(median: number, sd: number) {
  const year = Math.round(median);
  const spread =
    sd < 10 ? Math.max(1, Math.round(sd)) : Number(sd.toPrecision(2));
  return {
    spread: `±${spread.toLocaleString("en-US")}`,
    year: year < 0 ? `${Math.abs(year)} BC` : String(year),
  };
}

/** "≈1892 ±12". */
function formatEstimate(median: number, sd: number) {
  const { spread, year } = yearAndSpread(median, sd);
  return `≈${year} ${spread}`;
}

function clampEdgeScrollProgress(progress: number) {
  return Math.max(0, Math.min(1, progress));
}

interface Props {
  dailyDateKey?: string;
  difficulty: GameDifficulty;
  gameMode: GameMode;
  highscore: number;
  resetGame?: () => void;
  restoredFromSnapshot?: boolean;
  routePath: string;
  selectionRoute?: SelectionRoute;
  state: GameState;
  setState: (state: GameState) => void;
  /** Set when this board is a tutorial scene: shows the coach. */
  tutorial?: {
    onNextScene: () => void;
    onRestart: () => void;
    scene: TutorialScene;
  };
  updateHighscore: (score: number) => void;
  /** Best Prior bits for this route and difficulty (free play), if any. */
  bestPriorBits?: null | number;
  updateBestPriorBits?: (bits: number) => void;
}

interface FrozenDeckState {
  deckState: "hidden" | "ready" | "revealing";
  next: PreparedCard | null;
  reserve: PreparedCard | null;
}

export default function Board(props: Props) {
  const {
    dailyDateKey,
    difficulty,
    gameMode,
    highscore,
    resetGame,
    restoredFromSnapshot = false,
    routePath,
    selectionRoute,
    state,
    tutorial,
    setState,
    updateHighscore,
    bestPriorBits = null,
    updateBestPriorBits,
  } = props;
  const restoredCompletedGame = restoredFromSnapshot && state.lives <= 0;
  const inTutorial = tutorial !== undefined;

  const [isDragging, setIsDragging] = React.useState(false);
  const [deckState, setDeckState] = React.useState<
    "hidden" | "ready" | "revealing"
  >("hidden");
  const [previewIndex, setPreviewIndex] = React.useState<number | null>(null);
  const [openingDealInFlight, setOpeningDealInFlight] = React.useState(false);
  const [frozenDeckState, setFrozenDeckState] =
    React.useState<FrozenDeckState | null>(null);
  const [openingDeal, setOpeningDeal] = React.useState<null | {
    card: PreparedCard;
    from: {
      x: number;
      y: number;
    };
    to: {
      x: number;
      y: number;
    };
  }>(null);
  const [pendingPlacement, setPendingPlacement] =
    React.useState<PlacementRequest | null>(null);
  const [pendingResolvedState, setPendingResolvedState] =
    React.useState<GameState | null>(null);
  const [placementAnimation, setPlacementAnimation] =
    React.useState<PlacementAnimationState | null>(null);
  const [gameOverPhase, setGameOverPhase] = React.useState<
    "hud-exit" | "linger" | "playing" | "summary"
  >(restoredCompletedGame ? "summary" : "playing");
  const [hiddenPlayedCardId, setHiddenPlayedCardId] = React.useState<
    null | string
  >(null);
  const [priorYearText, setPriorYearText] = React.useState("");
  const [priorSigmaText, setPriorSigmaText] = React.useState("50");
  const [openingConfirmedId, setOpeningConfirmedId] = React.useState<
    null | string
  >(null);
  const [priorNudge, setPriorNudge] = React.useState(0);
  const currentPrior = parsePrior(priorYearText, priorSigmaText);
  const boardRef = React.useRef<HTMLDivElement | null>(null);
  const bottomRef = React.useRef<HTMLDivElement | null>(null);
  const deckAnchorRef = React.useRef<HTMLDivElement | null>(null);
  const openingAnchorRef = React.useRef<HTMLDivElement | null>(null);
  const [anchorVersion, setAnchorVersion] = React.useState(0);
  const dragDirectionRef = React.useRef<-1 | 0 | 1>(0);
  const lastDragCentreXRef = React.useRef<number | null>(null);
  const previousNextIdRef = React.useRef<string | null>(null);
  const previewIndexRef = React.useRef<number | null>(null);
  const isPlacementSettling =
    pendingPlacement !== null || placementAnimation !== null;
  const isDeckExhausted = state.next === null;
  const showLives = state.lives > 0 && !isDeckExhausted;
  const showGameOverSummary = gameOverPhase === "summary";
  const showLivesScene = showLives || !showGameOverSummary;
  const statusScene = showGameOverSummary ? "game-over" : "lives";
  const deckShown =
    showLives ||
    gameOverPhase === "linger" ||
    openingDealInFlight ||
    openingDeal !== null;
  const queuedDeckState = pendingResolvedState
    ? {
        next: pendingResolvedState.next,
        reserve: pendingResolvedState.nextButOne,
      }
    : null;
  const deckVisible =
    showLives ||
    gameOverPhase === "linger" ||
    gameOverPhase === "hud-exit" ||
    openingDealInFlight ||
    openingDeal !== null;
  const renderedDeckState =
    frozenDeckState &&
    (gameOverPhase === "linger" || gameOverPhase === "hud-exit")
      ? frozenDeckState
      : {
          deckState,
          next:
            isPlacementSettling && queuedDeckState
              ? queuedDeckState.next
              : state.next,
          reserve:
            isPlacementSettling && queuedDeckState
              ? queuedDeckState.reserve
              : state.nextButOne,
        };
  const timelineLayoutAnimationsEnabled =
    placementAnimation === null && showLives;
  const nextPlacementIndex = React.useMemo(() => {
    return (
      state.played.reduce((maxPlacementIndex, card, index) => {
        return Math.max(maxPlacementIndex, card.played.placementIndex ?? index);
      }, -1) + 1
    );
  }, [state.played]);

  const commitPlacedCard = React.useCallback(
    (card: PreparedCard) => {
      const promotedCard = state.nextButOne;
      const nextState: GameState = {
        ...state,
        imageCache: [],
        next: null,
        nextButOne: null,
        played: [
          ...state.played,
          {
            ...card,
            played: {
              correct: true,
              justPlaced: false,
              placementIndex: nextPlacementIndex,
              prior: currentPrior ?? undefined,
              showDate: false,
            },
          },
        ],
        recentDeckIds: [...state.recentDeckIds],
        usedQids: new Set(state.usedQids),
        usedYears: new Set(state.usedYears),
      };
      const upcomingCard = drawNextCard(nextState);
      const imageCache = [
        promotedCard ? preloadImage(promotedCard) : null,
        upcomingCard ? preloadImage(upcomingCard) : null,
      ].filter((image): image is HTMLImageElement => image !== null);

      setDeckState("hidden");
      setState({
        ...nextState,
        imageCache,
        next: promotedCard,
        nextButOne: upcomingCard,
      });
    },
    [currentPrior, nextPlacementIndex, setState, state],
  );

  const handleDeckAnchorChange = React.useCallback(
    (node: HTMLDivElement | null) => {
      if (deckAnchorRef.current !== node) {
        deckAnchorRef.current = node;
        setAnchorVersion((currentValue) => currentValue + 1);
      }
    },
    [],
  );

  const handleOpeningAnchorChange = React.useCallback(
    (node: HTMLDivElement | null) => {
      if (openingAnchorRef.current !== node) {
        openingAnchorRef.current = node;
        setAnchorVersion((currentValue) => currentValue + 1);
      }
    },
    [],
  );

  function getProjectedDropIndex(
    point: {
      x: number;
      y: number;
    },
    rect?: DOMRect | null,
  ): number | null {
    const bottomEl = bottomRef.current;
    if (!bottomEl) {
      return null;
    }

    const bottomRect = bottomEl.getBoundingClientRect();
    const probeY = rect ? rect.top + rect.height / 2 : point.y;
    if (probeY < bottomRect.top - 100 || probeY > bottomRect.bottom + 60) {
      return null;
    }

    let probeX = point.x;

    if (rect) {
      if (dragDirectionRef.current > 0) {
        probeX = rect.right;
      } else if (dragDirectionRef.current < 0) {
        probeX = rect.left;
      } else {
        probeX = rect.left + rect.width / 2;
      }
    }

    const playedItemEls = Array.from(
      bottomEl.querySelectorAll<HTMLElement>("[data-card-id]"),
    );
    if (playedItemEls.length === 0) {
      return 0;
    }

    for (let index = 0; index < playedItemEls.length; index += 1) {
      const itemRect = playedItemEls[index].getBoundingClientRect();
      const itemThreshold =
        dragDirectionRef.current > 0
          ? itemRect.left + itemRect.width * 0.75
          : dragDirectionRef.current < 0
            ? itemRect.left + itemRect.width * 0.25
            : itemRect.left + itemRect.width / 2;

      if (probeX < itemThreshold) {
        return index;
      }
    }

    return playedItemEls.length;
  }

  function maybeAutoScrollDuringDrag(
    point: { x: number; y: number },
    rect?: DOMRect | null,
  ) {
    const bottomEl = bottomRef.current;
    if (!bottomEl) {
      return;
    }

    const leftEdge = rect?.left ?? point.x;
    const rightEdge = rect?.right ?? point.x;
    let scrollDelta = 0;

    if (leftEdge < EDGE_SCROLL_THRESHOLD) {
      const progress = clampEdgeScrollProgress(
        1 - leftEdge / EDGE_SCROLL_THRESHOLD,
      );
      scrollDelta = -Math.ceil(progress * EDGE_SCROLL_MAX_STEP);
    } else if (rightEdge > window.innerWidth - EDGE_SCROLL_THRESHOLD) {
      const progress = clampEdgeScrollProgress(
        (rightEdge - (window.innerWidth - EDGE_SCROLL_THRESHOLD)) /
          EDGE_SCROLL_THRESHOLD,
      );
      scrollDelta = Math.ceil(progress * EDGE_SCROLL_MAX_STEP);
    }

    if (scrollDelta === 0) {
      return;
    }

    bottomEl.scrollLeft = Math.max(
      0,
      Math.min(
        bottomEl.scrollWidth - bottomEl.clientWidth,
        bottomEl.scrollLeft + scrollDelta,
      ),
    );
  }

  function onCardDragStart(
    point: { x: number; y: number },
    rect: DOMRect | null,
  ) {
    setIsDragging(true);
    dragDirectionRef.current = 0;
    lastDragCentreXRef.current = rect ? rect.left + rect.width / 2 : point.x;
    const nextPreviewIndex = getProjectedDropIndex(point, rect);
    previewIndexRef.current = nextPreviewIndex;
    setPreviewIndex(nextPreviewIndex);
    navigator.vibrate?.(20);
  }

  const updatePreviewIndex = React.useCallback(
    (nextPreviewIndex: number | null) => {
      if (previewIndexRef.current === nextPreviewIndex) {
        return;
      }

      previewIndexRef.current = nextPreviewIndex;
      setPreviewIndex(nextPreviewIndex);
    },
    [],
  );

  function commitDeckDrop(
    card: PreparedCard,
    droppedIndex: number,
    rect: DOMRect,
  ) {
    const newPlayed = [...state.played];
    const { correct, delta } = checkCorrect(newPlayed, card, droppedIndex);
    const finalIndex = correct ? droppedIndex : droppedIndex + delta;

    newPlayed.splice(finalIndex, 0, {
      ...card,
      played: {
        correct,
        justPlaced: false,
        placementIndex: nextPlacementIndex,
        prior: currentPrior ?? undefined,
        ...(correct
          ? {}
          : {
              placedBetween: {
                after: state.played[droppedIndex - 1]?.id ?? null,
                before: state.played[droppedIndex]?.id ?? null,
              },
              placementOffset: Math.abs(delta),
            }),
        showDate: false,
      },
    });

    const newNext = state.nextButOne;
    const nextState: GameState = {
      ...state,
      imageCache: [],
      next: null,
      nextButOne: null,
      played: newPlayed,
      recentDeckIds: [...state.recentDeckIds],
      usedQids: new Set(state.usedQids),
      usedYears: new Set(state.usedYears),
      badlyPlaced: null,
    };
    const newNextButOne = drawNextCard(nextState);
    const newImageCache = [
      newNext ? preloadImage(newNext) : null,
      newNextButOne ? preloadImage(newNextButOne) : null,
    ].filter((image): image is HTMLImageElement => image !== null);

    setHiddenPlayedCardId(card.id);
    setPendingPlacement({
      card,
      displayLives: state.lives,
      fromViewport: {
        x: rect.left,
        y: rect.top,
      },
    });
    setPendingResolvedState({
      ...nextState,
      imageCache: newImageCache,
      next: newNext,
      nextButOne: newNextButOne,
      lives: correct ? state.lives : state.lives - 1,
    });
    setDeckState("hidden");
    setState({
      ...nextState,
      imageCache: [...state.imageCache],
      next: state.next,
      nextButOne: state.nextButOne,
      lives: state.lives,
    });
  }

  function onCardDrop(point: { x: number; y: number }, rect: DOMRect | null) {
    setIsDragging(false);
    const droppedIndex = getProjectedDropIndex(point, rect);
    previewIndexRef.current = null;
    setPreviewIndex(null);

    if (state.next === null || droppedIndex === null || rect === null) {
      return false;
    }

    if (currentPrior === null) {
      // Every card needs a prior before it can be placed.
      setPriorNudge((value) => value + 1);
      return false;
    }

    commitDeckDrop(state.next, droppedIndex, rect);
    return true;
  }

  React.useEffect(() => {
    if (
      !restoredFromSnapshot ||
      !showLivesScene ||
      state.next === null ||
      state.played.length === 0
    ) {
      return;
    }

    previousNextIdRef.current = state.next.id;
    setDeckState("ready");
  }, [restoredFromSnapshot, showLivesScene, state.next, state.played.length]);

  React.useEffect(() => {
    const nextId = state.next?.id ?? null;
    if (nextId !== previousNextIdRef.current) {
      previousNextIdRef.current = nextId;
      setDeckState(nextId === null ? "hidden" : "hidden");
    }
  }, [state.next?.id]);

  React.useEffect(() => {
    if (
      pendingPlacement === null ||
      boardRef.current === null ||
      bottomRef.current === null
    ) {
      return;
    }

    const boardEl = boardRef.current;
    const bottomEl = bottomRef.current;

    if (!boardEl || !bottomEl) {
      return;
    }

    const nextPlacementAnimation = createPlacementAnimationState({
      boardEl,
      bottomEl,
      request: pendingPlacement,
    });

    if (!nextPlacementAnimation) {
      return;
    }

    setPlacementAnimation(nextPlacementAnimation);
    setPendingPlacement(null);
  }, [pendingPlacement, state.played]);

  React.useEffect(() => {
    if (state.badlyPlaced !== null || hiddenPlayedCardId !== null) {
      return;
    }

    const hiddenDateCard = state.played.find((item) => !item.played.showDate);
    if (!hiddenDateCard) {
      return;
    }

    const timeoutId = window.setTimeout(() => {
      setState({
        ...state,
        played: state.played.map((item) =>
          item.id === hiddenDateCard.id
            ? {
                ...item,
                played: { ...item.played, showDate: true },
              }
            : item,
        ),
      });
    }, 80);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [hiddenPlayedCardId, setState, state]);

  React.useEffect(() => {
    if (
      !showLivesScene ||
      openingDealInFlight ||
      openingDeal !== null ||
      state.next === null ||
      state.played.length !== 0 ||
      openingConfirmedId !== state.next.id
    ) {
      return;
    }

    const boardRect = boardRef.current?.getBoundingClientRect();
    const deckRect = deckAnchorRef.current?.getBoundingClientRect();
    const targetRect = openingAnchorRef.current?.getBoundingClientRect();

    if (!boardRect || !deckRect || !targetRect) {
      return;
    }

    const timeoutId = window.setTimeout(() => {
      setOpeningDealInFlight(true);
      setOpeningDeal({
        card: state.next!,
        from: {
          x: deckRect.left - boardRect.left,
          y: deckRect.top - boardRect.top,
        },
        to: {
          x: targetRect.left - boardRect.left,
          y: targetRect.top - boardRect.top,
        },
      });
    }, OPENING_DEAL_DELAY_MS);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [
    openingConfirmedId,
    openingDeal,
    openingDealInFlight,
    showLivesScene,
    state.next,
    state.played.length,
    anchorVersion,
  ]);

  React.useEffect(() => {
    if (openingDeal === null) {
      return;
    }

    const timeoutId = window.setTimeout(() => {
      commitPlacedCard(openingDeal.card);
      setOpeningDeal(null);
      setOpeningDealInFlight(false);
    }, OPENING_DEAL_DURATION_MS);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [commitPlacedCard, openingDeal]);

  React.useEffect(() => {
    if (showLives) {
      setFrozenDeckState(null);
      setGameOverPhase("playing");
      return;
    }

    if (gameOverPhase === "playing") {
      setFrozenDeckState({
        deckState,
        next: state.next,
        reserve: state.nextButOne,
      });
      setGameOverPhase("linger");
      return;
    }

    if (gameOverPhase === "linger") {
      const timeoutId = window.setTimeout(() => {
        setGameOverPhase("hud-exit");
      }, GAME_OVER_LINGER_DURATION_MS);

      return () => {
        window.clearTimeout(timeoutId);
      };
    }

    if (gameOverPhase === "hud-exit") {
      const timeoutId = window.setTimeout(() => {
        setGameOverPhase("summary");
      }, GAME_OVER_FADE_DURATION_MS);

      return () => {
        window.clearTimeout(timeoutId);
      };
    }
  }, [deckState, gameOverPhase, showLives, state.next, state.nextButOne]);

  React.useEffect(() => {
    if (
      !showLivesScene ||
      deckState !== "hidden" ||
      openingDealInFlight ||
      openingDeal !== null ||
      hiddenPlayedCardId !== null ||
      state.next === null ||
      state.badlyPlaced !== null ||
      state.played.length === 0 ||
      state.played.some((item) => !item.played.showDate)
    ) {
      return;
    }

    const timeoutId = window.setTimeout(() => {
      setDeckState("revealing");
    }, DEAL_REVEAL_DELAY_MS);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [
    deckState,
    openingDeal,
    openingDealInFlight,
    hiddenPlayedCardId,
    showLivesScene,
    state.badlyPlaced,
    state.next,
    state.played,
  ]);

  React.useEffect(() => {
    if (deckState !== "revealing") {
      return;
    }

    const timeoutId = window.setTimeout(() => {
      setDeckState("ready");
    }, DEAL_REVEAL_DURATION_MS);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [deckState]);

  const score = React.useMemo(() => {
    return state.played.filter((item) => item.played.correct).length - 1;
  }, [state.played]);

  React.useLayoutEffect(() => {
    if (score > highscore) {
      updateHighscore(score);
    }
  }, [score, highscore, updateHighscore]);

  // New card on deck: its prior starts empty (keep the ± as a default).
  const nextCardId = state.next?.id ?? null;
  const tutorialScene = tutorial?.scene ?? null;
  React.useEffect(() => {
    // Tutorial scene 2 starts with its example prior filled in.
    if (tutorialScene === 2 && nextCardId !== null) {
      setPriorYearText(String(TRAP_PRIOR.mu));
      setPriorSigmaText(String(TRAP_PRIOR.sigma));
      return;
    }
    setPriorYearText("");
  }, [nextCardId, tutorialScene]);

  const latestIndex = React.useMemo(() => {
    let latest: null | { index: number; position: number } = null;
    state.played.forEach((card, position) => {
      const placement = card.played.placementIndex ?? position;
      if (latest === null || placement > latest.index) {
        latest = { index: placement, position };
      }
    });
    return latest === null ? null : (latest as { position: number }).position;
  }, [state.played]);

  // Every card is known to lie in the free-play year range (and before now).
  const yearRange = useFreePlayYearRange().range;
  const effectiveRange =
    gameMode === "free-play" && !tutorial
      ? intersectYearRange(yearRange, selectionRoute)
      : { max: null, min: null };
  const bounds = React.useMemo(
    () => resolveBounds(effectiveRange.min, effectiveRange.max),
    [effectiveRange.min, effectiveRange.max],
  );

  const priorsKey = state.played
    .map(
      (card) =>
        `${card.id}:${card.played.prior?.mu}:${card.played.prior?.sigma}`,
    )
    .join("|");
  const revealed = state.lives <= 0 || isDeckExhausted;
  // Each card's posterior after every placement, saved as the game goes.
  const savedHistory = React.useRef<{
    count: number;
    curves: Map<string, TrimmedCurve[]>;
    key: string;
  }>({ count: 0, curves: new Map(), key: "" });
  const hidden = React.useMemo(() => {
    if (state.played.length === 0) return null;
    // Once revealed, the grid also covers every true year so the posterior
    // can be scored exactly there.
    const cover = revealed ? state.played.map((card) => card.year) : [];
    return { board: boardForCards(state.played, bounds, cover) };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [priorsKey, bounds, revealed]);

  React.useEffect(() => {
    const saved = savedHistory.current;
    const count = state.played.length;
    // A new game: start over.
    if (count === 0 || count < saved.count) {
      saved.count = 0;
      saved.curves = new Map();
      saved.key = "";
    }
    if (revealed || !hidden || count === 0) return;
    if (count === saved.count && priorsKey === saved.key) return;
    // Same placement, priors changed: replace that snapshot, don't add one.
    const replace = count === saved.count;
    const curves = trimBoard(hidden.board);
    state.played.forEach((card, i) => {
      const list = saved.curves.get(card.id) ?? [];
      if (replace && list.length > 0) list[list.length - 1] = curves[i];
      else list.push(curves[i]);
      saved.curves.set(card.id, list);
    });
    saved.count = count;
    saved.key = priorsKey;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hidden, revealed]);

  // The board before the latest placement, to show how it moved every card.
  const previous = React.useMemo(() => {
    if (revealed || latestIndex === null || state.played.length < 2) {
      return null;
    }
    const latest = state.played[latestIndex];
    const rest = state.played.filter((card) => card.id !== latest.id);
    return {
      board: boardForCards(rest, bounds),
      /** For each current card, its index on the previous board. */
      indexMap: state.played.map((card) =>
        card.id === latest.id ? null : rest.indexOf(card),
      ),
      /** The new card had only its prior before. */
      latestPrior: latest.played.prior ?? null,
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [priorsKey, bounds, latestIndex, revealed]);
  // Tapped card: enlarged above the row and highlighted on the Bayes curves.
  const [focusedId, setFocusedId] = React.useState<null | string>(null);
  // The next card's panel opens and closes on its own: tapping cards in the
  // row doesn't close it.
  const [nextOpen, setNextOpen] = React.useState(false);
  const handleCardTap = React.useCallback((id: string) => {
    setFocusedId((current) => (current === id ? null : id));
  }, []);
  const focusedIndex =
    focusedId === null
      ? null
      : state.played.findIndex((card) => card.id === focusedId);
  const focusedCard =
    focusedIndex !== null && focusedIndex >= 0
      ? state.played[focusedIndex]
      : null;
  // A misplaced card's move, from the slot it was dropped in to where it
  // belongs: for the tapped card, or (during play, with nothing tapped) the
  // card just placed. Hidden while dragging or while the card is landing.
  const latestPlayed =
    latestIndex !== null ? (state.played[latestIndex] ?? null) : null;
  const traceCandidate =
    focusedId !== null ? focusedCard : revealed ? null : latestPlayed;
  const traceCard =
    traceCandidate &&
    !traceCandidate.played.correct &&
    !isDragging &&
    traceCandidate.id !== hiddenPlayedCardId
      ? traceCandidate
      : null;
  // The card about to be placed was tapped: its prior is the curve to show.
  const nextFocused = nextOpen && !revealed && state.next !== null;

  // The tapped card's posterior after each placement from its own onwards
  // (the last is its posterior now, or its final one at the end). Saved
  // during play; if the saved list doesn't match (e.g. a game restored from
  // storage), rebuild it.
  const focusedHistory = React.useMemo(() => {
    if (!focusedCard) return null;
    const order = placementOrder(state.played);
    const start = order.findIndex((card) => card.id === focusedCard.id);
    if (start < 0) return null;
    const saved = savedHistory.current.curves.get(focusedCard.id);
    if (saved && saved.length === order.length - start) return saved;
    const steps: TrimmedCurve[] = [];
    for (let k = start; k < order.length; k += 1) {
      const placed = new Set(order.slice(0, k + 1).map((card) => card.id));
      const subset = state.played.filter((card) => placed.has(card.id));
      const board = boardForCards(subset, bounds);
      const index = subset.findIndex((card) => card.id === focusedCard.id);
      steps.push(trimCurve(board, board.marginals[index]));
    }
    return steps;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [revealed, focusedCard?.id, priorsKey, bounds]);
  // Close it when a drag starts or the timeline changes.
  React.useEffect(() => {
    if (!isDragging) return;
    setFocusedId(null);
    setNextOpen(false);
  }, [isDragging]);
  React.useEffect(() => {
    setFocusedId(null);
    setNextOpen(false);
  }, [state.played.length]);
  // ...or on a tap anywhere other than a card.
  React.useEffect(() => {
    if (focusedId === null && !nextOpen) return;
    const handler = (event: PointerEvent) => {
      const target = event.target as Element | null;
      if (
        target?.closest("[data-card-id]") ||
        target?.closest("[data-deck-card-id]") ||
        target?.closest("[data-review-panel]") ||
        target?.closest("[data-bayes-panel]")
      ) {
        return;
      }
      setFocusedId(null);
      setNextOpen(false);
    };
    document.addEventListener("pointerdown", handler, true);
    return () => document.removeEventListener("pointerdown", handler, true);
  }, [focusedId, nextOpen]);

  const hiddenDatesValue = React.useMemo(() => {
    const labels: Record<string, string> = {};
    if (hidden) {
      state.played.forEach((card, index) => {
        const posterior = hidden.board.posteriors[index];
        if (posterior) {
          labels[card.id] = formatEstimate(posterior.median, posterior.sd);
        }
      });
    }
    // Each card's index card and panel: prior and posterior estimates, and
    // at the end the bits and where each sits among the game's cards. During
    // play the true year and the bits stay hidden.
    let revealDetails: Record<string, RevealDetail> | undefined;
    if (hidden) {
      revealDetails = {};
      const clamp = (y: number) =>
        Math.max(
          Number.isFinite(bounds.min) ? bounds.min : -Infinity,
          Math.min(bounds.max, y),
        );
      // Deal order: the order of placement, from 1.
      const dealOrder = new Map(
        state.played
          .map((card, position) => ({
            id: card.id,
            order: card.played.placementIndex ?? position,
          }))
          .sort((a, b) => a.order - b.order)
          .map((entry, index) => [entry.id, index + 1]),
      );
      const bitsRows: Array<{
        id: string;
        learning: null | number;
        posterior: null | number;
        prior: null | number;
      }> = [];
      state.played.forEach((card, index) => {
        const posterior = hidden.board.posteriors[index];
        const prior = card.played.prior;
        const priorBits =
          revealed && prior
            ? logScoreToBits(priorLogScore(prior, card.year, bounds), bounds)
            : null;
        const posteriorBits =
          revealed && posterior
            ? logScoreToBits(
                posteriorLogScore(hidden.board, index, card.year),
                bounds,
              )
            : null;
        // Learning: how much the order moved belief toward the truth.
        const learningBits =
          priorBits !== null && posteriorBits !== null
            ? posteriorBits - priorBits
            : null;
        bitsRows.push({
          id: card.id,
          learning: learningBits,
          posterior: posteriorBits,
          prior: priorBits,
        });
        revealDetails![card.id] = {
          chart: {
            posterior: posterior
              ? { median: posterior.median, sd: posterior.sd }
              : null,
            prior: prior ? { mu: clamp(prior.mu), sigma: prior.sigma } : null,
            truth: revealed ? card.year : null,
          },
          correct: card.played.correct,
          hidden: !revealed,
          learning: null,
          learningBits,
          learningRank: null,
          number: dealOrder.get(card.id) ?? index + 1,
          placementOffset: card.played.placementOffset,
          posterior: posterior
            ? yearAndSpread(posterior.median, posterior.sd)
            : null,
          posteriorBits,
          posteriorRank: null,
          prior: prior ? yearAndSpread(clamp(prior.mu), prior.sigma) : null,
          priorBits,
          priorRank: null,
          rank: null,
        };
      });
      // Ranks by the bits as shown, so values that read the same tie.
      const rankOf = (key: "learning" | "posterior" | "prior") =>
        rankByValue(
          bitsRows.map((row) => ({ id: row.id, value: row[key] })),
          formatBitsCompact,
        );
      const priorRanks = rankOf("prior");
      const posteriorRanks = rankOf("posterior");
      const learningRanks = rankOf("learning");
      const ranked = bitsRows.filter((row) => row.prior !== null).length;
      for (const row of bitsRows) {
        const detail = revealDetails[row.id];
        detail.priorRank = priorRanks.get(row.id) ?? null;
        detail.posteriorRank = posteriorRanks.get(row.id) ?? null;
        detail.learningRank = learningRanks.get(row.id) ?? null;
        // Best / worst tags: an untied first or last place.
        const extreme = (rank: null | { place: number; tied: boolean }) =>
          !rank || rank.tied || ranked < 2
            ? null
            : rank.place === 1
              ? "best"
              : rank.place === ranked
                ? "worst"
                : null;
        detail.rank = extreme(detail.priorRank);
        detail.learning = extreme(detail.learningRank);
      }
    }
    return {
      focusedId,
      labels,
      onCardTap: handleCardTap,
      revealDetails,
      revealed,
    };
  }, [bounds, focusedId, handleCardTap, hidden, revealed, state.played]);

  // The prior being typed in for the card about to be placed.
  const nextPriorMu = currentPrior?.mu ?? null;
  const nextPriorSigma = currentPrior?.sigma ?? null;
  // The cards in the deck, drawn as index cards: the one about to be placed
  // shows the prior being typed in; neither has a posterior or verdict yet.
  const deckDetails = React.useMemo(() => {
    if (revealed) return undefined;
    const details: Record<string, RevealDetail> = {};
    const add = (
      card: null | { id: string },
      offset: number,
      withPrior: boolean,
    ) => {
      if (!card) return;
      const prior =
        withPrior && nextPriorMu !== null && nextPriorSigma !== null
          ? { mu: nextPriorMu, sigma: nextPriorSigma }
          : null;
      details[card.id] = {
        chart: { posterior: null, prior, truth: null },
        correct: null,
        hidden: true,
        learning: null,
        learningBits: null,
        learningRank: null,
        number: state.played.length + offset,
        posterior: null,
        posteriorBits: null,
        posteriorRank: null,
        prior: prior ? yearAndSpread(prior.mu, prior.sigma) : null,
        priorBits: null,
        priorRank: null,
        rank: null,
      };
    };
    add(state.next, 1, true);
    add(state.nextButOne, 2, false);
    return details;
  }, [
    nextPriorMu,
    nextPriorSigma,
    revealed,
    state.next,
    state.nextButOne,
    state.played.length,
  ]);
  const contextValue = React.useMemo(
    () => ({ ...hiddenDatesValue, deckDetails }),
    [deckDetails, hiddenDatesValue],
  );
  // A tapped card in the row (one at a time), and separately the card about
  // to be placed.
  const rowTarget = React.useMemo(() => {
    if (!focusedCard) return null;
    const detail = hiddenDatesValue.revealDetails?.[focusedCard.id];
    return detail ? { card: focusedCard, detail } : null;
  }, [focusedCard, hiddenDatesValue.revealDetails]);
  const nextTarget =
    nextFocused && state.next && deckDetails?.[state.next.id]
      ? { card: state.next, detail: deckDetails[state.next.id] }
      : null;

  // A placed card's panel opens under the row (during play the board then
  // scrolls to it); the next card's hangs below the deck, over the chart.
  const rowPanelOpen = !revealed && rowTarget !== null;
  // During play, back to the top when a placed card's panel closes.
  React.useEffect(() => {
    if (revealed || rowPanelOpen) return;
    boardRef.current?.scrollTo({ behavior: "smooth", top: 0 });
  }, [revealed, rowPanelOpen]);

  // Bits at the end: prior and posterior log scores at the true years, as
  // bits over a blind guess, summed over the cards with a prior.
  const gameBits = React.useMemo(() => {
    if (!revealed || !hidden) return null;
    return sumGameBits(state.played, hidden.board, bounds);
  }, [bounds, hidden, revealed, state.played]);

  // Prior bits are the main score: keep the best for free play.
  React.useEffect(() => {
    if (!gameBits || inTutorial || gameMode !== "free-play") return;
    if (bestPriorBits === null || gameBits.prior > bestPriorBits) {
      updateBestPriorBits?.(gameBits.prior);
    }
  }, [bestPriorBits, gameBits, gameMode, inTutorial, updateBestPriorBits]);

  // Calibration: this game's cards with a prior, and every card scored on
  // this device. A finished game is recorded once.
  const calibrationRecords = React.useMemo<CalibrationRecord[]>(() => {
    if (!revealed) return [];
    return state.played.flatMap((card) =>
      card.played.prior
        ? [
            {
              max: Number.isFinite(bounds.max) ? bounds.max : null,
              min: Number.isFinite(bounds.min) ? bounds.min : null,
              mu: card.played.prior.mu,
              sigma: card.played.prior.sigma,
              year: card.year,
            },
          ]
        : [],
    );
  }, [bounds, revealed, state.played]);
  const gameKey = state.played.map((card) => card.id).join("|");
  const [calibrationHistory, setCalibrationHistory] = React.useState<
    CalibrationRecord[]
  >([]);
  React.useEffect(() => {
    if (!revealed) return;
    setCalibrationHistory(
      // The tutorial's scripted games don't count towards the history.
      calibrationRecords.length > 0 && !inTutorial
        ? recordGame(gameKey, calibrationRecords)
        : loadHistory(),
    );
  }, [calibrationRecords, gameKey, inTutorial, revealed]);

  // Tutorial: which step the coach is on, from what the player has done.
  let tutorialStep: TutorialStep | null = null;
  if (tutorial) {
    const placed = state.played.length - (pendingResolvedState ? 1 : 0);
    if (tutorial.scene === 2) tutorialStep = revealed ? "end" : "trap";
    else if (placed <= 0) tutorialStep = currentPrior ? "curve" : "prior";
    else if (placed === 1) tutorialStep = currentPrior ? "slots" : "posterior";
    else tutorialStep = "update";
  }
  const eiffelIndex = tutorial
    ? state.played.findIndex((card) => card.id === EIFFEL_ID)
    : -1;
  const eiffelBefore =
    eiffelIndex >= 0 && state.played[eiffelIndex].played.prior
      ? state.played[eiffelIndex].played.prior
      : null;
  const eiffelAfter =
    eiffelIndex >= 0 ? hidden?.board.posteriors[eiffelIndex] : undefined;
  const tutorialEiffel =
    eiffelBefore && eiffelAfter && state.played.length >= 2
      ? {
          after: { median: eiffelAfter.median, sd: eiffelAfter.sd },
          before: { median: eiffelBefore.mu, sd: eiffelBefore.sigma },
        }
      : null;

  const handleReveal = React.useCallback(() => {
    if (isPlacementSettling || state.lives <= 0) return;
    setState({ ...state, lives: 0 });
  }, [isPlacementSettling, setState, state]);

  const awaitingFirstCard =
    state.played.length === 0 &&
    state.next !== null &&
    openingConfirmedId !== state.next.id &&
    !openingDealInFlight &&
    openingDeal === null;

  const showPanel = showLives || revealed;
  // The Bayes panel is always shown (there's no Hide button).
  const gapOddsExpanded = showPanel;

  return (
    <HiddenDatesContext.Provider value={contextValue}>
      <div
        ref={boardRef}
        className={classNames(styles.wrapper, {
          [styles.wrapperWithOdds]: gapOddsExpanded,
          // The board scrolls at the end, and during play while a card's
          // panel is open above the row.
          [styles.wrapperRevealed]:
            (revealed && showGameOverSummary) || rowPanelOpen,
        })}
        data-tutorial-focus={
          tutorialStep && !isDragging ? STEP_FOCUS[tutorialStep] : undefined
        }
      >
        {tutorial && tutorialStep ? (
          <TutorialCoach
            dragging={isDragging}
            eiffel={tutorialEiffel}
            lastCorrect={
              latestIndex !== null
                ? state.played[latestIndex].played.correct
                : true
            }
            onFill={(prior) => {
              setPriorYearText(String(prior.mu));
              setPriorSigmaText(String(prior.sigma));
            }}
            onNextScene={tutorial.onNextScene}
            onRestart={tutorial.onRestart}
            step={tutorialStep}
          />
        ) : null}
        {showPanel && gapOddsExpanded && hidden ? (
          <TimelineLeaderLines
            focusedIndex={
              focusedIndex !== null && focusedIndex >= 0
                ? focusedIndex
                : nextFocused
                  ? -1
                  : null
            }
            ids={state.played.map((card) => card.id)}
            latestIndex={latestIndex}
            medians={hidden.board.posteriors.map((p) => p.median)}
            rootRef={boardRef}
            slotNeighbours={
              isDragging && previewIndex !== null && !revealed
                ? [previewIndex - 1, previewIndex].filter(
                    (i) => i >= 0 && i < state.played.length,
                  )
                : null
            }
            trueYears={revealed ? state.played.map((card) => card.year) : null}
          />
        ) : null}
        {/* The next card's panel opens over the deck, as if the card had
            turned over. */}
        {nextTarget ? (
          <div className={reviewPanelStyles.deckAnchor}>
            <ReviewPanel
              card={nextTarget.card}
              detail={nextTarget.detail}
              onClose={() => setNextOpen(false)}
              placement="deck"
            />
          </div>
        ) : null}
        <div
          className={classNames(styles.top, {
            [styles.topGameOver]: showGameOverSummary,
            [styles.topWithOdds]: gapOddsExpanded,
            [styles.topRevealed]: revealed && showGameOverSummary,
          })}
        >
          <div
            className={classNames(styles.statusArea, {
              [styles.statusAreaGameOver]: showGameOverSummary,
            })}
          >
            <AnimatePresence mode="wait">
              {statusScene === "lives" ? (
                <motion.div
                  key="lives"
                  animate={{ opacity: gameOverPhase === "hud-exit" ? 0 : 1 }}
                  className={styles.statusLayer}
                  exit={{ opacity: 0 }}
                  initial={false}
                  transition={{ duration: 0.28, ease: "easeOut" }}
                >
                  <Lives lives={state.lives} />
                </motion.div>
              ) : (
                <motion.div
                  key="game-over"
                  animate={{ opacity: 1 }}
                  className={styles.statusLayer}
                  exit={{ opacity: 0 }}
                  initial={restoredCompletedGame ? false : { opacity: 0 }}
                  transition={{ duration: 0.28, ease: "easeOut" }}
                >
                  <GameOver
                    showImmediately={restoredCompletedGame}
                    dailyDateKey={dailyDateKey}
                    difficulty={difficulty}
                    gameMode={gameMode}
                    calibrationHistory={calibrationHistory}
                    bits={gameBits ?? undefined}
                    bestBits={bestPriorBits}
                    calibrationRecords={calibrationRecords}
                    highscore={highscore}
                    played={state.played}
                    resetGame={resetGame}
                    routePath={routePath}
                    score={score}
                    selectionRoute={selectionRoute}
                  />
                </motion.div>
              )}
            </AnimatePresence>
          </div>
          {deckVisible && renderedDeckState ? (
            <NextItemList
              deckAnchorRef={deckAnchorRef}
              onCardTap={
                state.next && !revealed
                  ? () => setNextOpen((open) => !open)
                  : undefined
              }
              deckState={renderedDeckState.deckState}
              next={openingDealInFlight ? null : renderedDeckState.next}
              onDeckAnchorChange={handleDeckAnchorChange}
              onCardDragMove={(point, rect) => {
                if (rect) {
                  const nextDragCentreX = rect.left + rect.width / 2;
                  const lastDragCentreX = lastDragCentreXRef.current;

                  if (lastDragCentreX !== null) {
                    const deltaX = nextDragCentreX - lastDragCentreX;

                    if (deltaX > 0.5) {
                      dragDirectionRef.current = 1;
                    } else if (deltaX < -0.5) {
                      dragDirectionRef.current = -1;
                    }
                  }

                  lastDragCentreXRef.current = nextDragCentreX;
                }

                maybeAutoScrollDuringDrag(point, rect);
                updatePreviewIndex(getProjectedDropIndex(point, rect));
              }}
              onCardDragStart={onCardDragStart}
              onCardDrop={onCardDrop}
              reserve={renderedDeckState.reserve}
              revealTop={awaitingFirstCard}
              visible={deckShown}
            />
          ) : null}
          {/* The prior for the card about to be placed, right under it. */}
          {showPanel && !revealed && state.next ? (
            <PriorInput
              awaitingFirstCard={awaitingFirstCard}
              nudge={priorNudge}
              onConfirmFirstCard={() => {
                if (state.next && currentPrior)
                  setOpeningConfirmedId(state.next.id);
                else setPriorNudge((value) => value + 1);
              }}
              onSigmaTextChange={setPriorSigmaText}
              onYearTextChange={setPriorYearText}
              sigmaText={priorSigmaText}
              yearText={priorYearText}
            />
          ) : null}
        </div>
        {/* The timeline chart sits between the deck (or the game review)
            and the card row. */}
        {showPanel ? (
          <BayesPanel
            awaitingFirstCard={awaitingFirstCard}
            board={hidden?.board ?? null}
            bounds={bounds}
            canReveal={
              !revealed && !isPlacementSettling && state.played.length > 0
            }
            dragGap={isDragging ? previewIndex : null}
            focusedIndex={
              focusedIndex !== null && focusedIndex >= 0 ? focusedIndex : null
            }
            focusedHistory={focusedHistory}
            focusedPrior={focusedCard?.played.prior ?? null}
            focusedTitle={focusedCard?.title ?? null}
            priorFocused={nextFocused}
            latestIndex={latestIndex}
            onReveal={handleReveal}
            onSigmaTextChange={setPriorSigmaText}
            onYearTextChange={setPriorYearText}
            previous={previous}
            revealed={revealed}
            sigmaText={priorSigmaText}
            trueYears={revealed ? state.played.map((card) => card.year) : null}
            yearText={priorYearText}
          />
        ) : null}
        {/* A placed card's panel: between the timeline chart and the row. */}
        {rowTarget ? (
          <ReviewPanel
            card={rowTarget.card}
            detail={rowTarget.detail}
            onClose={() => setFocusedId(null)}
            placement="between"
          />
        ) : null}
        {traceCard?.played.placedBetween ? (
          <MoveTrace
            cardId={traceCard.id}
            key={`${traceCard.id}-behind`}
            layer="behind"
            placedBetween={traceCard.played.placedBetween}
            rootRef={boardRef}
          />
        ) : null}
        <motion.div
          id="bottom"
          ref={bottomRef}
          layoutScroll={timelineLayoutAnimationsEnabled}
          className={classNames(styles.bottom, {
            [styles.bottomWithOdds]: gapOddsExpanded,
            // The row keeps its full height when the board scrolls.
            [styles.bottomRevealed]:
              (revealed && showGameOverSummary) || rowPanelOpen,
          })}
        >
          <PlayedItemList
            hiddenCardId={hiddenPlayedCardId}
            isDragging={isDragging}
            items={state.played}
            layoutAnimationsEnabled={timelineLayoutAnimationsEnabled}
            onOpeningAnchorChange={handleOpeningAnchorChange}
            openingAnchorRef={openingAnchorRef}
            previewIndex={previewIndex}
          />
        </motion.div>
        {traceCard?.played.placedBetween ? (
          <MoveTrace
            cardId={traceCard.id}
            key={traceCard.id}
            layer="front"
            placedBetween={traceCard.played.placedBetween}
            rootRef={boardRef}
          />
        ) : null}
        {openingDeal?.card ? (
          <DealAnimationLayer
            card={openingDeal.card}
            from={openingDeal.from}
            to={openingDeal.to}
          />
        ) : null}
        {placementAnimation ? (
          <PlacementAnimationLayer
            boardRef={boardRef}
            flight={placementAnimation}
            onComplete={() => {
              if (pendingResolvedState) {
                if (pendingResolvedState.lives <= 0) {
                  setFrozenDeckState({
                    deckState,
                    next: pendingResolvedState.next,
                    reserve: pendingResolvedState.nextButOne,
                  });
                  setGameOverPhase("linger");
                }
                setState(pendingResolvedState);
                setPendingResolvedState(null);
              }
              setHiddenPlayedCardId(null);
              setPlacementAnimation(null);
            }}
            scrollContainerRef={bottomRef}
          />
        ) : null}
      </div>
    </HiddenDatesContext.Provider>
  );
}
