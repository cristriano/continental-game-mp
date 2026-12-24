import { PlayingCard } from "./PlayingCard.jsx";

/**
 * Hand — the local player's fanned cards.
 * Cards overlap more as the hand grows so the fan always fits the width.
 * Drag is handled by the parent (pointer handlers passed through).
 *
 * props:
 *  cards, selected(Set), peekedId, dragOverIdx,
 *  onPointerDownCard(e, card), onClickCard(card), onDoubleClickCard(card),
 *  canInteract
 *  draggable + onDragStartCard/onDragOverCard/onDropCard/onDragEndCard (HTML5, mouse)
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
  onDoubleClickCard,
  canInteract = true,
  draggable = false,
  onDragStartCard,
  onDragOverCard,
  onDropCard,
  onDragEndCard,
  dragInfo = null,
  handEpoch = 0,
}) {
  const n = cards.length || 1;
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
    <div className="hand" key={handEpoch} style={{ "--hand-count": n }}>
      {cards.map((card, idx) => {
        // fan geometry: spread + slight rotation, tighter as the hand grows.
        // Kept flat enough that the tappable strip of each card stays
        // perpendicular to the finger (steep fans caused mis-taps).
        const mid = (n - 1) / 2;
        const offset = idx - mid;
        const rotate = n > 1 ? offset * Math.min(3, 20 / n) : 0;
        const translateY = n > 1 ? Math.abs(offset) * Math.min(2, 8 / n) : 0;
        const isDragged = !!dragInfo && hidden.includes(card.id);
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
              zIndex: isSel ? 40 : idx,
            }}
            data-hand-idx={idx}
            data-card-id={card.id}
            onPointerDown={canInteract && !isDragged ? (e) => onPointerDownCard?.(e, card) : undefined}
            onClick={canInteract ? () => onClickCard?.(card) : undefined}
            onDoubleClick={canInteract ? () => onDoubleClickCard?.(card) : undefined}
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
