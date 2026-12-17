import React from "react";
import * as styles from "../styles/timeline-leader-lines.css";

interface Props {
  /** Index (in ids) of the tapped card, if any. */
  focusedIndex: number | null;
  /** While a card is dragged over a slot: the two cards either side of it
   * (indices in ids), drawn like a tapped card while the rest fade. */
  slotNeighbours?: number[] | null;
  /** Card ids in timeline order. */
  ids: string[];
  latestIndex: number | null;
  /** Posterior median per card (same order as ids). */
  medians: number[];
  rootRef: React.RefObject<HTMLDivElement | null>;
  /**
   * After the reveal: each card's true year. Each card then gets two lines:
   * grey to its posterior median, sage to its true year.
   */
  trueYears?: number[] | null;
}

/**
 * Height just above the card row where the lines leave the cards; the move
 * trace's bracket starts here too (see move-trace.tsx).
 */
export const BENT_AXIS_GAP = 14;

/**
 * A line from the top of each card in the row up to its year on the Bayes
 * chart's axis (the posterior median; after the reveal also the true year),
 * following the row as it scrolls, drags and animates. The chart sits just
 * above the row, so no separate axis over the cards is needed.
 *
 * Positions change every frame, so the SVG is updated directly rather than
 * through React state.
 */
export default function TimelineLeaderLines(props: Props) {
  const { focusedIndex, ids, latestIndex, medians, rootRef, trueYears } = props;
  const neighbours = props.slotNeighbours ?? null;
  const svgRef = React.useRef<SVGSVGElement | null>(null);
  const pathRefs = React.useRef<Array<SVGPathElement | null>>([]);
  const dotRefs = React.useRef<Array<SVGCircleElement | null>>([]);
  // Reveal only: the sage true-year lines and dots.
  const truePathRefs = React.useRef<Array<SVGPathElement | null>>([]);
  const trueDotRefs = React.useRef<Array<SVGCircleElement | null>>([]);
  const dataRef = React.useRef({ ids, medians, trueYears });
  dataRef.current = { ids, medians, trueYears };

  React.useEffect(() => {
    let frameId = 0;
    const update = () => {
      frameId = window.requestAnimationFrame(update);
      const root = rootRef.current;
      const svg = svgRef.current;
      if (!root || !svg) return;
      const chartAxis = root.querySelector<HTMLElement>("[data-bayes-axis]");
      const {
        ids: currentIds,
        medians: currentMedians,
        trueYears: currentTrue,
      } = dataRef.current;
      const hideLines = () => {
        for (const list of [
          pathRefs.current,
          dotRefs.current,
          truePathRefs.current,
          trueDotRefs.current,
        ]) {
          list.forEach((el) => el?.setAttribute("visibility", "hidden"));
        }
      };
      const hideAll = hideLines;
      if (!chartAxis) {
        hideAll();
        return;
      }
      // Work in the board's content coordinates: the board scrolls on the
      // final screen, and this overlay scrolls with its content.
      const viewRect = root.getBoundingClientRect();
      const rootRect = {
        left: viewRect.left - root.scrollLeft,
        top: viewRect.top - root.scrollTop,
        width: Math.max(viewRect.width, root.scrollWidth),
        height: Math.max(viewRect.height, root.scrollHeight),
      };
      const chartRect = chartAxis.getBoundingClientRect();
      const lo = Number(chartAxis.dataset.lo);
      const hi = Number(chartAxis.dataset.hi);
      if (!(hi > lo) || chartRect.width <= 0) {
        hideAll();
        return;
      }
      svg.setAttribute("width", String(rootRect.width));
      svg.setAttribute("height", String(rootRect.height));
      const chartY = chartRect.top + chartRect.height / 2 - rootRect.top;

      // Card positions in the row.
      const cards: Array<{
        i: number;
        median: number;
        top: number;
        trueYear: number | null;
        x: number;
        year: number;
      }> = [];
      currentIds.forEach((id, i) => {
        const el = root.querySelector<HTMLElement>(
          `#bottom [data-card-id="${CSS.escape(id)}"]`,
        );
        const median = currentMedians[i];
        const trueYear = currentTrue?.[i] ?? null;
        if (!el || median === undefined) return;
        const r = el.getBoundingClientRect();
        cards.push({
          i,
          median,
          top: r.top - rootRect.top,
          trueYear,
          x: r.left + r.width / 2 - rootRect.left,
          year: trueYear ?? median,
        });
      });
      if (cards.length === 0) {
        hideAll();
        return;
      }
      // ---- Lines from each card's top up to the Bayes chart ----
      hideLines();
      const drawLine = (
        path: SVGPathElement | null | undefined,
        dot: SVGCircleElement | null | undefined,
        fromX: number,
        fromY: number,
        year: number,
        offscreen: boolean,
      ) => {
        if (!path || !dot) return;
        const t = Math.max(0, Math.min(1, (year - lo) / (hi - lo)));
        const chartX = chartRect.left + t * chartRect.width - rootRect.left;
        const midY = (fromY + chartY) / 2;
        path.setAttribute(
          "d",
          `M${fromX.toFixed(1)},${fromY.toFixed(1)}` +
            `C${fromX.toFixed(1)},${midY.toFixed(1)} ` +
            `${chartX.toFixed(1)},${midY.toFixed(1)} ` +
            `${chartX.toFixed(1)},${chartY.toFixed(1)}`,
        );
        path.setAttribute("visibility", offscreen ? "hidden" : "visible");
        dot.setAttribute("cx", chartX.toFixed(1));
        dot.setAttribute("cy", chartY.toFixed(1));
        dot.setAttribute("visibility", "visible");
      };
      for (const c of cards) {
        const offscreen = c.x < 0 || c.x > rootRect.width;
        // From just inside the card's top rule.
        const fromY = c.top + 1;
        // Grey: to the posterior median.
        drawLine(
          pathRefs.current[c.i],
          dotRefs.current[c.i],
          c.x,
          fromY,
          c.median,
          offscreen,
        );
        // Sage (reveal only): to the true year.
        if (c.trueYear !== null) {
          drawLine(
            truePathRefs.current[c.i],
            trueDotRefs.current[c.i],
            c.x,
            fromY,
            c.trueYear,
            offscreen,
          );
        }
      }
    };
    frameId = window.requestAnimationFrame(update);
    return () => window.cancelAnimationFrame(frameId);
  }, [rootRef]);

  return (
    <svg aria-hidden="true" className={styles.overlay} ref={svgRef}>
      {ids.map((id, i) => {
        const focused =
          i === focusedIndex || (neighbours?.includes(i) ?? false);
        const fading = focusedIndex !== null || neighbours !== null;
        return (
          <React.Fragment key={id}>
            <path
              className={focused ? styles.lineFocused : styles.line}
              ref={(node) => {
                pathRefs.current[i] = node;
              }}
              strokeOpacity={
                focused ? 1 : fading ? 0.2 : i === latestIndex ? 0.7 : 0.42
              }
              visibility="hidden"
            />
            <circle
              className={styles.dot}
              r={focused ? 4.5 : 3}
              ref={(node) => {
                dotRefs.current[i] = node;
              }}
              visibility="hidden"
            />
            {trueYears ? (
              <>
                <path
                  className={focused ? styles.trueLineFocused : styles.trueLine}
                  ref={(node) => {
                    truePathRefs.current[i] = node;
                  }}
                  strokeOpacity={
                    focused ? 1 : focusedIndex !== null ? 0.2 : 0.6
                  }
                  visibility="hidden"
                />
                <circle
                  className={styles.trueDot}
                  fillOpacity={focused ? 1 : focusedIndex !== null ? 0.35 : 0.8}
                  r={focused ? 4.5 : 3.5}
                  ref={(node) => {
                    trueDotRefs.current[i] = node;
                  }}
                  visibility="hidden"
                />
              </>
            ) : null}
          </React.Fragment>
        );
      })}
    </svg>
  );
}
