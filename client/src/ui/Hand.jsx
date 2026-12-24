import { useLayoutEffect, useRef, useState } from "react";
import { PlayingCard } from "./PlayingCard.jsx";

/**
 * Hand — the local player's fanned cards.
 * The fan overlap is measured in JS so EVERY card stays on screen with the
 * widest possible tappable strip, for any hand size (14+ cards included) and
 * any orientation — the old fixed CSS schedule overflowed past 13 cards.
 * Drag is handled by the parent (pointer handlers passed through).
 *
 * props:
 *  cards, selected(Set), peekedId, dragOverIdx,
 *  onPointerDownCard(e, card), onClickCard(card),
 *  canInteract
 *  draggable + onDragStartCard/onDragOverCard/onDropCard/onDragEndCard (HTML5, mouse)
 *  flightHiddenIds  cards hidden while a flight animation carries them
 *
 * dragInfo (touch drag, Torofun-style live reorder):
 *  { hiddenIds: string[], insertIdx: number, count: number, slotW: number,
 *    pendingDrop?: bool, expectedIds?: string[] } | null
 *  While set, the dragged cards are hidden and the remaining cards slide via
 *  transform (--dx) to open a gap at insertIdx; a chevron marks the drop slot.
 *  insertIdx is in "remaining" coordinates (cards without the dragged ones).
 *  pendingDrop: finger lifted, waiting for the server to confirm the order —
 *  the gap stays open but the chevron hides; onGame then clears dragInfo and
 *  bumps handEpoch so the hand remounts directly in the new order.
 *  handEpoch: remount key for the transition-free confirm render.
 */
export function Hand({
  cards = [],
  selected,
  peekedId,
  dragOverIdx,
  onPointerDownCard,
  onClickCard,
  canInteract = true,
  draggable = false,
  onDragStartCard,
  onDragOverCard,
  onDropCard,
  onDragEndCard,
  dragInfo = null,
  handEpoch = 0,
  flightHiddenIds = [],
}) {
  const n = cards.length || 1;
  const handRef = useRef(null);
  const [fanOverlap, setFanOverlap] = useState(null);

  // Widest fan that keeps every card on screen: measure the container and
  // the real card width (they differ per orientation / screen size), then
  // give each card the largest strip that fits, capped for looks and floored
  // so cards never fully cover each other.
  //
  // Measurement must happen AFTER layout settles: iOS fires resize events
  // with intermediate sizes during the rotation animation, while media
  // queries can still hold the previous orientation's card size — measuring
  // then produced a wrong overlap (e.g. portrait card width with a landscape
  // container) that collapsed the fan into a stack or shrank it to a sliver.
  // ResizeObserver fires post-layout on every container size change, and the
  // orientationchange handler re-measures once more after the rotation
  // settles, so the fan always ends up computed from final values.
  useLayoutEffect(() => {
    const el = handRef.current;
    if (!el) return;
    let raf = 0;
    let settleTimer = 0;
    const measureNow = () => {
      // Read the ref FRESH on every measure: the hand div is remounted
      // (key=handEpoch) after a confirmed reorder, and the ResizeObserver
      // bound to the previous div fires when that div is detached. Measuring
      // the captured (now detached) element read clientWidth 0 and collapsed
      // the fan into a tight stack right after every reorder.
      const live = handRef.current;
      if (!live || !live.isConnected) return;
      const cardEls = live.querySelectorAll(".hand-card .card");
      const count = cardEls.length;
      if (count < 2) { setFanOverlap(0); return; }
      const cardW = cardEls[0].offsetWidth || 52;
      const styles = getComputedStyle(live);
      const avail = live.clientWidth - parseFloat(styles.paddingLeft || 0) - parseFloat(styles.paddingRight || 0) - 24; // 24px rotation allowance
      const strip = Math.max(14, Math.min(38, (avail - cardW) / (count - 1)));
      setFanOverlap(Math.max(0, Math.round(cardW - strip)));
    };
    const measure = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(measureNow);
    };
    const onRotate = () => {
      measure();
      clearTimeout(settleTimer);
      settleTimer = setTimeout(measure, 400);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    window.addEventListener("resize", measure);
    window.addEventListener("orientationchange", onRotate);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(settleTimer);
      ro.disconnect();
      window.removeEventListener("resize", measure);
      window.removeEventListener("orientationchange", onRotate);
    };
  }, [cards.length, handEpoch]);

  const hidden = dragInfo?.hiddenIds || [];
  const remaining = dragInfo ? cards.filter((c) => !hidden.includes(c.id)) : cards;
  const m = dragInfo ? hidden.length : 0;
  // away: finger dragged out of the hand band — the dragged card stays hidden
  // and the fan closes over its slot (j = end => every remaining card slides
  // into place), with no drop chevron.
  const away = !!dragInfo?.away;
  const j = dragInfo ? (away ? remaining.length : Math.max(0, Math.min(dragInfo.insertIdx, remaining.length))) : 0;
  const slotW = dragInfo?.slotW || 0;

  // the chevron marks the gap: left edge of the first card after the gap,
  // or the right edge of the last card when dropping at the end.
  // hidden while a drop awaits server confirmation (pendingDrop) or the
  // finger is away from the hand band
  const markerId = dragInfo && !dragInfo.pendingDrop && !away && remaining.length
    ? (j < remaining.length ? remaining[j].id : remaining[remaining.length - 1].id)
    : null;
  const markerSide = j >= remaining.length ? "right" : "left";

  return (
    <div
      ref={handRef}
      className="hand"
      key={handEpoch}
      style={{ "--hand-count": n, ...(fanOverlap != null ? { "--fan-overlap": `${fanOverlap}px` } : {}) }}
    >
      {cards.map((card, idx) => {
        // fan geometry: spread + slight rotation, tighter as the hand grows.
        // Kept flat enough that the tappable strip of each card stays
        // perpendicular to the finger (steep fans caused mis-taps).
        const mid = (n - 1) / 2;
        const offset = idx - mid;
        const rotate = n > 1 ? offset * Math.min(3, 20 / n) : 0;
        const translateY = n > 1 ? Math.abs(offset) * Math.min(2, 8 / n) : 0;
        const isDragged = (!!dragInfo && hidden.includes(card.id)) || flightHiddenIds.includes(card.id);
        let dx = 0;
        if (dragInfo && !isDragged) {
          const ri = remaining.indexOf(card);
          const targetSlot = ri < j ? ri : ri + m;
          dx = (targetSlot - idx) * slotW;
        }
        const isSel = selected?.has(card.id);
        return (
          <div
            key={card.id}
            className={[
              "hand-card",
              isSel ? "selected" : "",
              peekedId === card.id ? "peeked" : "",
              dragOverIdx === idx ? "drag-over" : "",
              isDragged ? "hand-dragging" : "",
            ].join(" ")}
            style={{
              "--i": idx,
              "--n": n,
              "--rot": `${rotate}deg`,
              "--lift": `${translateY}px`,
              "--dx": `${dx}px`,
              // Natural fan order even when selected: a z-index jump made the
              // selected (lifted) card cover its right neighbor's tappable
              // strip, so tapping the neighbor deselected this card instead.
              zIndex: idx,
            }}
            data-hand-idx={idx}
            data-card-id={card.id}
            onPointerDown={canInteract && !isDragged ? (e) => onPointerDownCard?.(e, card) : undefined}
            onClick={canInteract ? () => onClickCard?.(card) : undefined}
            draggable={draggable && !isDragged}
            onDragStart={draggable && !isDragged ? (e) => onDragStartCard?.(e, card, idx) : undefined}
            onDragOver={draggable ? (e) => onDragOverCard?.(e, idx) : undefined}
            onDrop={draggable ? (e) => onDropCard?.(e, idx) : undefined}
            onDragEnd={draggable ? () => onDragEndCard?.() : undefined}
          >
            <PlayingCard card={card} size="md" selected={isSel} />
            {markerId === card.id && <span className={`gap-chevron ${markerSide}`} aria-hidden="true" />}
          </div>
        );
      })}
    </div>
  );
}
