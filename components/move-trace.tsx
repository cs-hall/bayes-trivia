import React from "react";
import * as styles from "../styles/move-trace.css";

/**
 * How the trace is drawn. The live game uses DEFAULT_MOVE_TRACE_STYLE;
 * `?trace=a|b|c` in the URL overrides it, to compare the options.
 *
 * - "band": a soft red band the height of the cards between two red edge
 *   lines, and a red arc over the row from the band to the card.
 * - "axis": a red strip on the year axis above the cards with short edge
 *   ticks, and an arrowed arc from the strip to the card's tick.
 * - "axisTall" (default): as "axis", but the edge lines and the soft
 *   highlight run from the axis down to the bottom of the cards.
 * - "ghost": the band and edge lines, with a dashed square elbow over the
 *   row and an arrowhead at the card.
 */
export type MoveTraceStyle = "band" | "axis" | "ghost" | "axisTall";
export const DEFAULT_MOVE_TRACE_STYLE: MoveTraceStyle = "axisTall";

const STYLE_BY_LETTER: Record<string, MoveTraceStyle> = {
  a: "band",
  b: "axis",
  c: "ghost",
  d: "axisTall",
};

function useTraceStyle(): MoveTraceStyle {
  const [traceStyle, setTraceStyle] = React.useState(DEFAULT_MOVE_TRACE_STYLE);
  React.useEffect(() => {
    const letter = new URLSearchParams(window.location.search).get("trace");
    const fromUrl = letter ? STYLE_BY_LETTER[letter.toLowerCase()] : undefined;
    if (fromUrl) setTraceStyle(fromUrl);
  }, []);
  return traceStyle;
}

interface Props {
  /** The misplaced card. */
  cardId: string;
  /** The cards either side of where it was dropped (null at an end). */
  placedBetween: { after: string | null; before: string | null };
  /**
   * "behind": the soft highlight, rendered before the card row so cards
   * that later land in the slot keep their colour. "front": the edge lines
   * and the line to the card, rendered after the row.
   */
  layer: "behind" | "front";
  rootRef: React.RefObject<HTMLDivElement | null>;
}

/** Height reserved above the card row for the bent axis (see board styles). */
const AXIS_GAP = 14;

/**
 * Shows where a misplaced card was dropped and where it ended up: red lines
 * at the inner edges of the two cards it was dropped between, a soft red
 * highlight between them, and a red line from the middle of that highlight
 * to the card. Because it follows those two cards, the slot stays clear even
 * after more cards land between them.
 *
 * Positions change every frame (scrolling, layout animations), so the SVG is
 * updated directly rather than through React state.
 */
export default function MoveTrace({
  cardId,
  layer,
  placedBetween,
  rootRef,
}: Props) {
  const traceStyle = useTraceStyle();
  const svgRef = React.useRef<SVGSVGElement | null>(null);
  const bandRef = React.useRef<SVGRectElement | null>(null);
  const edgesRef = React.useRef<SVGPathElement | null>(null);
  const lineRef = React.useRef<SVGPathElement | null>(null);
  const headRef = React.useRef<SVGPathElement | null>(null);
  const clipRef = React.useRef<SVGRectElement | null>(null);
  const dataRef = React.useRef({ cardId, placedBetween, traceStyle });
  dataRef.current = { cardId, placedBetween, traceStyle };
  const clipId = React.useId().replace(/:/g, "");

  React.useEffect(() => {
    let frameId = 0;
    const scratch = document.createElementNS(
      "http://www.w3.org/2000/svg",
      "path",
    );
    const parts = () => [
      bandRef.current,
      edgesRef.current,
      lineRef.current,
      headRef.current,
    ];
    const hide = () =>
      parts().forEach((el) => el?.setAttribute("visibility", "hidden"));
    const update = () => {
      frameId = window.requestAnimationFrame(update);
      const root = rootRef.current;
      const svg = svgRef.current;
      const clip = clipRef.current;
      if (!root || !svg || !clip) return;
      // Each layer has only some of the parts; the rest write to a scratch
      // element, so the geometry below is written once.
      const band = bandRef.current ?? scratch;
      const edges = edgesRef.current ?? scratch;
      const line = lineRef.current ?? scratch;
      const head = headRef.current ?? scratch;
      const {
        cardId: id,
        placedBetween: between,
        traceStyle: kind,
      } = dataRef.current;
      const row = root.querySelector<HTMLElement>("#bottom");
      const find = (cardKey: string | null) =>
        cardKey === null
          ? null
          : root.querySelector<HTMLElement>(
              `#bottom [data-card-id="${CSS.escape(cardKey)}"]`,
            );
      const cardEl = find(id);
      const afterEl = find(between.after);
      const beforeEl = find(between.before);
      if (!row || !cardEl || (!afterEl && !beforeEl)) {
        hide();
        return;
      }
      // The board's content coordinates (it scrolls on the final screen).
      const view = root.getBoundingClientRect();
      const ox = view.left - root.scrollLeft;
      const oy = view.top - root.scrollTop;
      const width = String(Math.max(view.width, root.scrollWidth));
      const height = String(Math.max(view.height, root.scrollHeight));
      // Clip to the card row's visible width, so nothing spills past its
      // horizontal scroll edges.
      const rowRect = row.getBoundingClientRect();
      svg.setAttribute("width", width);
      svg.setAttribute("height", height);
      clip.setAttribute("x", (rowRect.left - ox).toFixed(1));
      clip.setAttribute("width", rowRect.width.toFixed(1));
      clip.setAttribute("y", "0");
      clip.setAttribute("height", height);

      const card = cardEl.getBoundingClientRect();
      const cardW = card.width;
      const a = afterEl?.getBoundingClientRect() ?? null;
      const b = beforeEl?.getBoundingClientRect() ?? null;
      // Inner edges of the two neighbours; at an end of the row, a card's
      // width past the one neighbour.
      const left = (a ? a.right : b!.left - cardW * 0.6) - ox;
      const right = (b ? b.left : a!.right + cardW * 0.6) - ox;
      const ref = a ?? b!;
      const top = ref.top - oy;
      const bottom = ref.bottom - oy;
      const mid = (left + right) / 2;
      const cardX = card.left + card.width / 2 - ox;
      const cardTop = card.top - oy;
      const f = (n: number) => n.toFixed(1);

      if (kind === "axis" || kind === "axisTall") {
        // A strip along the bent axis, ticks at its ends.
        const axisY = top - AXIS_GAP;
        band.setAttribute("x", f(left));
        band.setAttribute("width", f(Math.max(0, right - left)));
        if (kind === "axisTall") {
          // The highlight spans the edge lines: axis to card bottom.
          band.setAttribute("y", f(axisY - 8));
          band.setAttribute("height", f(bottom - (axisY - 8)));
          band.setAttribute("rx", "0");
        } else {
          band.setAttribute("y", f(axisY - 5));
          band.setAttribute("height", "10");
          band.setAttribute("rx", "5");
        }
        // Short ticks on the axis, or lines from the axis down past the
        // cards.
        const edgeEnd = kind === "axisTall" ? bottom : axisY + 8;
        edges.setAttribute(
          "d",
          `M${f(left)},${f(axisY - 8)}V${f(edgeEnd)}` +
            `M${f(right)},${f(axisY - 8)}V${f(edgeEnd)}`,
        );
        const lift = Math.min(56, 18 + Math.abs(cardX - mid) * 0.18);
        const endY = axisY - 3;
        line.setAttribute(
          "d",
          `M${f(mid)},${f(axisY - 5)}` +
            `C${f(mid)},${f(axisY - lift)} ${f(cardX)},${f(axisY - lift)} ` +
            `${f(cardX)},${f(endY)}`,
        );
        head.setAttribute(
          "d",
          `M${f(cardX - 4.5)},${f(endY - 7)}L${f(cardX)},${f(endY)}` +
            `L${f(cardX + 4.5)},${f(endY - 7)}`,
        );
      } else {
        // A band the height of the cards, red lines at its edges.
        band.setAttribute("x", f(left));
        band.setAttribute("width", f(Math.max(0, right - left)));
        band.setAttribute("y", f(top));
        band.setAttribute("height", f(bottom - top));
        band.setAttribute("rx", "4");
        edges.setAttribute(
          "d",
          `M${f(left)},${f(top)}V${f(bottom)}M${f(right)},${f(top)}V${f(bottom)}`,
        );
        if (kind === "band") {
          // An arc over the row, from the band's top to the card's top.
          const lift = Math.min(70, 22 + Math.abs(cardX - mid) * 0.2);
          const startY = top + 6;
          const endY = cardTop + 6;
          line.setAttribute(
            "d",
            `M${f(mid)},${f(startY)}` +
              `C${f(mid)},${f(top - lift)} ${f(cardX)},${f(top - lift)} ` +
              `${f(cardX)},${f(endY)}`,
          );
          head.setAttribute(
            "d",
            `M${f(cardX - 5)},${f(endY - 8)}L${f(cardX)},${f(endY)}` +
              `L${f(cardX + 5)},${f(endY - 8)}`,
          );
        } else {
          // A dashed square elbow over the row, down into the card's top.
          const highY = top - AXIS_GAP - 16;
          const endY = cardTop + 6;
          line.setAttribute(
            "d",
            `M${f(mid)},${f(top + 6)}V${f(highY)}H${f(cardX)}V${f(endY)}`,
          );
          head.setAttribute(
            "d",
            `M${f(cardX - 5)},${f(endY - 8)}L${f(cardX)},${f(endY)}` +
              `L${f(cardX + 5)},${f(endY - 8)}`,
          );
        }
      }
      parts().forEach((el) => el?.setAttribute("visibility", "visible"));
    };
    frameId = window.requestAnimationFrame(update);
    return () => window.cancelAnimationFrame(frameId);
  }, [rootRef]);

  return (
    <svg
      aria-hidden="true"
      className={layer === "behind" ? styles.overlayBehind : styles.overlay}
      ref={svgRef}
    >
      <defs>
        <clipPath id={clipId}>
          <rect ref={clipRef} />
        </clipPath>
      </defs>
      <g clipPath={`url(#${clipId})`}>
        {layer === "behind" ? (
          <rect
            className={traceStyle === "axis" ? styles.strip : styles.band}
            ref={bandRef}
            visibility="hidden"
          />
        ) : (
          <>
            <path className={styles.edges} ref={edgesRef} visibility="hidden" />
            <path
              className={
                traceStyle === "ghost" ? styles.dashedLine : styles.line
              }
              ref={lineRef}
              visibility="hidden"
            />
            <path className={styles.head} ref={headRef} visibility="hidden" />
          </>
        )}
      </g>
    </svg>
  );
}
