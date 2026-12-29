import { useLayoutEffect, useRef, useState } from "react";
import { PlayingCard } from "./PlayingCard.jsx";
import { Timer } from "./Timer.jsx";

/**
 * PlayerSeat — an opponent (or the local player) around the table.
 * Torofun-dark style: framed avatar, name plate, card-count, and a stack
 * of card-backs representing the whole hand (one back per card, up to
 * maxStack). `orientation` = "top" | "left" | "right" | "bottom".
 * Top seats lay out in a row (avatar + plate + horizontal stack).
 * During the player's own turn window, a countdown ring badges the avatar
 * (timerSeconds = remaining seconds, null hides it).
 *
 * The stack overlap is measured in JS so EVERY card back stays visible
 * inside the stack's CSS max-height/max-width: a fixed overlap with
 * overflow:hidden clipped the stack once a hand grew past ~7 cards, which
 * made players' cards look "missing".
 */
export function PlayerSeat({
  player,
  orientation = "top",
  active = false,
  isYou = false,
  maxStack = 20,
  timerSeconds = null,
  timerTotal = 90,
  onClaim = null,
}) {
  const stackRef = useRef(null);
  const [stackOverlap, setStackOverlap] = useState(null); // negative margin, px
  const count = player ? (player.cardCount ?? player.cards?.length ?? 0) : 0;
  const shown = Math.min(count, maxStack);
  const vertical = orientation === "left" || orientation === "right";

  useLayoutEffect(() => {
    const el = stackRef.current;
    if (!el || shown < 2) { setStackOverlap(null); return; }
    const measure = () => {
      const cardEl = el.querySelector(".card");
      if (!cardEl) return;
      const cs = getComputedStyle(el);
      const cardSize = vertical ? cardEl.offsetHeight : cardEl.offsetWidth;
      const limit = vertical ? parseFloat(cs.maxHeight) : parseFloat(cs.maxWidth);
      const cap = Number.isFinite(limit) && limit > 0 ? limit : cardSize * shown;
      // step = distance between consecutive card starts (= visible strip).
      // Keep the classic tight look for small hands (<=12px), tighten as the
      // hand grows so all backs fit inside the cap. The 3px floor still fits
      // the maximum rendered hand (20 backs) inside the 104px cap.
      const step = Math.max(3, Math.min(12, (cap - cardSize) / (shown - 1)));
      // floor (not round): rounding up would make each gap up to 0.5px wider
      // than planned and the accumulated total could exceed the cap, clipping
      // the last card backs.
      setStackOverlap(Math.floor(step - cardSize));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    window.addEventListener("resize", measure);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [shown, vertical]);

  if (!player) return null;

  return (
    <div
      className={`seat seat-${orientation} ${active ? "active" : ""} ${isYou ? "you" : ""} ${onClaim ? "claimable" : ""}`}
      data-player-seat={player.id}
      onClick={onClaim ? () => onClaim(player.id) : undefined}
      title={onClaim ? `Ocupar lugar de ${player.name}` : undefined}
    >
      <div className="seat-avatar-wrap">
        <div className="seat-avatar frame" aria-hidden="true">
          {isYou ? "★" : "♟"}
        </div>
        {timerSeconds != null && (
          <div className="seat-timer">
            <Timer seconds={timerSeconds} total={timerTotal} active urgentAt={10} />
          </div>
        )}
      </div>
      <div className="seat-plate wood frame">
        <span className="seat-name">{isYou ? "Tu" : player.name}</span>
        <span className="seat-count">{count}</span>
      </div>
      {active && <span className="seat-turn">▶</span>}
      {shown > 0 && (
        <div
          ref={stackRef}
          className={`seat-stack ${vertical ? "v" : "h"}`}
          aria-hidden="true"
          style={stackOverlap != null
            ? (vertical ? { "--stack-mt": `${stackOverlap}px` } : { "--stack-ml": `${stackOverlap}px` })
            : undefined}
        >
          {Array.from({ length: shown }).map((_, i) => (
            <PlayingCard key={i} back size="xs" />
          ))}
        </div>
      )}
      {player.hasDropped && <span className="seat-drop">✓ abriu</span>}
      {onClaim && <span className="seat-claim-badge">Jogar</span>}
    </div>
  );
}
