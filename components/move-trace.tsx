import React from "react";
import { BENT_AXIS_GAP as AXIS_GAP } from "./timeline-leader-lines";
import * as styles from "../styles/move-trace.css";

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
  const svgRef = React.useRef<SVGSVGElement | null>(null);
  const bandRef = React.useRef<SVGRectElement | null>(null);
  const edgesRef = React.useRef<SVGPathElement | null>(null);
  const lineRef = React.useRef<SVGPathElement | null>(null);
  const headRef = React.useRef<SVGPathElement | null>(null);
  const clipRef = React.useRef<SVGRectElement | null>(null);
  const dataRef = React.useRef({ cardId, placedBetween });
  dataRef.current = { cardId, placedBetween };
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
      const { cardId: id, placedBetween: between } = dataRef.current;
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
      const f = (n: number) => n.toFixed(1);

      // From just above the bent year axis down to the bottom of the cards:
      // a soft highlight between two red edge lines.
      const axisY = top - AXIS_GAP;
      const spanTop = axisY - 8;
      band.setAttribute("x", f(left));
      band.setAttribute("width", f(Math.max(0, right - left)));
      band.setAttribute("y", f(spanTop));
      band.setAttribute("height", f(bottom - spanTop));
      edges.setAttribute(
        "d",
        `M${f(left)},${f(spanTop)}V${f(bottom)}` +
          `M${f(right)},${f(spanTop)}V${f(bottom)}`,
      );
      // An arrowed arc over the axis, from the slot to the card's tick.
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
          <rect className={styles.band} ref={bandRef} visibility="hidden" />
        ) : (
          <>
            <path className={styles.edges} ref={edgesRef} visibility="hidden" />
            <path className={styles.line} ref={lineRef} visibility="hidden" />
            <path className={styles.head} ref={headRef} visibility="hidden" />
          </>
        )}
      </g>
    </svg>
  );
}
