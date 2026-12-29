import { PlayingCard } from "./PlayingCard.jsx";

/**
 * CenterPiles — draw pile + discard pile with direction arrows (Torofun).
 * `onDrawDeck` / `onDrawDiscard` fire when the local player may draw.
 * `highlight` adds the "it's your turn" glow on the discard.
 * No counter or text labels under the piles — players know which is which.
 *
 * `contraTap` (CONTRA_MODE "tap" only): during a contra window the decider
 * taps the pile card to buy or the deck / «Passo» button to pass. The note
 * and the button are absolutely positioned inside .discard-col so the piles
 * never shift layout. The pending player (free pickup) passes by tapping the
 * deck; the other deciders get the «Passo» button below the pile.
 */
export function CenterPiles({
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
  contraTap = null,
}) {
  const deckContraPass = !!contraTap?.isDecider && !!contraTap.isPendingTurn;
  const pileContraBuy = !!contraTap?.isDecider;
  const deckActive = canDraw || deckContraPass;
  const pileActive = canDraw || canTapDiscard || pileContraBuy;
  const deckClick = canDraw ? onDrawDeck : (deckContraPass ? contraTap.onPass : undefined);
  const pileClick = canDraw ? onDrawDiscard : canTapDiscard ? onDiscardTap : (pileContraBuy ? contraTap.onBuy : undefined);

  return (
    <div className="center-piles">
      {/* Always rendered: an empty hint keeps its box (visibility:hidden) so
          the piles never shift when a phase has no hint text. */}
      <div className={hint ? "table-hint" : "table-hint hint-empty"}>{hint || "\u00A0"}</div>
      <div className="piles-row">
        <button
          type="button"
          ref={deckRef}
          className={`pile draw-pile ${deckActive ? "clickable" : ""}`}
          onClick={deckClick}
          disabled={!deckActive}
          aria-label="Pegar do monte"
        >
          <div className="pile-card-wrap">
            <PlayingCard back size="md" />
          </div>
        </button>

        <div className="discard-col">
          {contraTap?.note && <div className="contra-note">{contraTap.note}</div>}
          <button
            type="button"
            ref={discardRef}
            className={`pile discard-pile ${pileActive ? "clickable" : ""} ${highlight ? "highlight" : ""}`}
            onClick={pileClick}
            disabled={!pileActive}
            aria-label="Pegar do descarte"
            data-discard-drop="true"
            onDragOver={onDiscardDragOver}
            onDrop={onDiscardDrop}
          >
            <div className="pile-card-wrap">
              {topDiscard ? <PlayingCard card={topDiscard} size="md" /> : <PlayingCard size="md" />}
            </div>
          </button>
          {contraTap?.isDecider && !contraTap.isPendingTurn && (
            <button type="button" className="btn contra-pass-btn" onClick={contraTap.onPass}>Passo</button>
          )}
        </div>
      </div>
    </div>
  );
}
