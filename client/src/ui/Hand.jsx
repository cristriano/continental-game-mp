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
}) {
  const n = cards.length || 1;
  return (
    <div className="hand" style={{ "--hand-count": n }}>
      {cards.map((card, idx) => {
        // fan geometry: spread + slight rotation, tighter as the hand grows
        const mid = (n - 1) / 2;
        const offset = idx - mid;
        const rotate = n > 1 ? offset * Math.min(4, 26 / n) : 0;
        const translateY = n > 1 ? Math.abs(offset) * Math.min(2.2, 10 / n) : 0;
        const isSel = selected?.has(card.id);
        return (
          <div
            key={card.id}
            className={[
              "hand-card",
              isSel ? "selected" : "",
              peekedId === card.id ? "peeked" : "",
              dragOverIdx === idx ? "drag-over" : "",
            ].join(" ")}
            style={{
              "--i": idx,
              "--n": n,
              "--rot": `${rotate}deg`,
              "--lift": `${translateY}px`,
              zIndex: isSel ? 40 : idx,
            }}
            data-hand-idx={idx}
            onPointerDown={canInteract ? (e) => onPointerDownCard?.(e, card) : undefined}
            onClick={canInteract ? () => onClickCard?.(card) : undefined}
            onDoubleClick={canInteract ? () => onDoubleClickCard?.(card) : undefined}
          >
            <PlayingCard card={card} size="md" selected={isSel} />
          </div>
        );
      })}
    </div>
  );
}
