import { useEffect, useRef, useState } from "react";
import { PlayingCard } from "./PlayingCard.jsx";
import { displayName } from "../cardUtils.js";

/**
 * OpeningFlipOverlay (A5, Phase 3) — animates the round-0 King-of-Hearts
 * flip that decides the starting player. The server performs the flip
 * atomically inside dealRound and publishes the full sequence as public
 * state (game.openingFlip: { id, cards: [{ card, seatId }], starterSeatId });
 * this component only presents it.
 *
 * Design constraints:
 * - Non-blocking (pointer-events: none): never intercepts table clicks, so
 *   E2E scripts and fast players are unaffected.
 * - Shown once per flip id (ref-guarded): state broadcasts during round 0 do
 *   not replay the animation; a new game deals a new flip id and replays.
 * - Backward compatible: with an older server (no openingFlip field) it
 *   renders nothing.
 * - Auto-dismisses when the sequence finishes; no click handling needed.
 */

const STEP_MS = 420;
const FINAL_MS = 2600;

export function OpeningFlipOverlay({ game, meId }) {
  const flip = game?.openingFlip || null;
  const flipId = flip?.id || null;
  const [step, setStep] = useState(-1); // -1 = hidden; 0..n-1 = flipping; n = final message
  const shownRef = useRef(null);

  useEffect(() => {
    if (!flipId || !flip || shownRef.current === flipId) return;
    shownRef.current = flipId;
    setStep(0);
    const total = flip.cards.length;
    const timers = [];
    for (let i = 1; i <= total; i++) {
      timers.push(setTimeout(() => setStep(i), i * STEP_MS));
    }
    timers.push(setTimeout(() => setStep(-1), total * STEP_MS + FINAL_MS));
    return () => timers.forEach(clearTimeout);
  }, [flipId]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!flip || step < 0) return null;

  const total = flip.cards.length;
  const done = step >= total;
  const current = done ? null : flip.cards[Math.min(step, total - 1)];
  const playerOf = (seatId) => (game.players || []).find(p => p.id === seatId);
  const starter = playerOf(flip.starterSeatId);
  const isKing = current && current.card.value === "K" && current.card.suit === "♥";

  return (
    <div className="flip-overlay" data-testid="opening-flip-overlay">
      <div className="flip-overlay-title">
        {done ? "Jogador inicial definido" : "A virar cartas para definir o jogador inicial"}
      </div>
      <div className="flip-overlay-body">
        {done ? (
          <div className="flip-overlay-final">
            <PlayingCard card={{ id: "flip-king", value: "K", suit: "♥", isJoker: false }} size="md" />
            <span><b>{displayName(starter, meId)}</b> começa a mão!</span>
          </div>
        ) : (
          <>
            <PlayingCard card={current.card} size="md" className={isKing ? "flip-king" : ""} />
            <span className="flip-overlay-seat">
              {isKing ? "Rei de Copas! " : ""}→ <b>{displayName(playerOf(current.seatId), meId)}</b>
            </span>
            <span className="flip-overlay-progress">{step + 1}/{total}</span>
          </>
        )}
      </div>
    </div>
  );
}
