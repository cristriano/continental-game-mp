import { PlayingCard } from "./PlayingCard.jsx";

/**
 * CenterPiles — draw pile + discard pile with direction arrows (Torofun).
 * `onDrawDeck` / `onDrawDiscard` fire when the local player may draw.
 * `highlight` adds the "it's your turn" glow on the discard.
 */
export function CenterPiles({
  drawCount = 0,
  topDiscard = null,
  canDraw = false,
  // discard phase with exactly one card selected: tapping the pile discards it
  canTapDiscard = false,
  onDiscardTap,
  highlight = false,
  onDrawDeck,
  onDrawDiscard,
  hint,
  // Optional wiring for the real game: element refs (card-flight animation)
  // and HTML5 drop handlers on the discard pile.
  deckRef,
  discardRef,
  onDiscardDragOver,
  onDiscardDrop,
}) {
  return (
    <div className="center-piles">
      {hint && <div className="table-hint">{hint}</div>}
      <div className="piles-row">
        <span className={`dir-arrow left ${canDraw ? "live" : ""}`}>◀</span>

        <button
          type="button"
          ref={deckRef}
          className={`pile draw-pile ${canDraw ? "clickable" : ""}`}
          onClick={canDraw ? onDrawDeck : undefined}
          disabled={!canDraw}
          aria-label="Comprar do monte"
        >
          <div className="pile-card-wrap">
            <PlayingCard back size="md" />
            <span className="pile-count">{drawCount > 99 ? "99+" : drawCount}</span>
          </div>
          <span className="pile-label">COMPRAR</span>
        </button>

        <button
          type="button"
          ref={discardRef}
          className={`pile discard-pile ${canDraw || canTapDiscard ? "clickable" : ""} ${highlight ? "highlight" : ""}`}
          onClick={canDraw ? onDrawDiscard : (canTapDiscard ? onDiscardTap : undefined)}
          disabled={!canDraw && !canTapDiscard}
          aria-label="Comprar do descarte"
          data-discard-drop="true"
          onDragOver={onDiscardDragOver}
          onDrop={onDiscardDrop}
        >
          <div className="pile-card-wrap">
            {topDiscard ? <PlayingCard card={topDiscard} size="md" /> : <PlayingCard size="md" />}
          </div>
          <span className="pile-label">DESCARTE</span>
        </button>

        <span className={`dir-arrow right ${canDraw ? "live" : ""}`}>▶</span>
      </div>
    </div>
  );
}
