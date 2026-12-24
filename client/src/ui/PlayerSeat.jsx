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
 */
export function PlayerSeat({
  player,
  orientation = "top",
  active = false,
  isYou = false,
  maxStack = 20,
  timerSeconds = null,
  timerTotal = 90,
}) {
  if (!player) return null;
  const count = player.cardCount ?? player.cards?.length ?? 0;
  const shown = Math.min(count, maxStack);
  const vertical = orientation === "left" || orientation === "right";

  return (
    <div className={`seat seat-${orientation} ${active ? "active" : ""} ${isYou ? "you" : ""}`} data-player-seat={player.id}>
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
        <span className="seat-name">{isYou ? "Você" : player.name}</span>
        <span className="seat-count">{count}</span>
      </div>
      {active && <span className="seat-turn">▶</span>}
      {shown > 0 && (
        <div className={`seat-stack ${vertical ? "v" : "h"}`} aria-hidden="true">
          {Array.from({ length: shown }).map((_, i) => (
            <PlayingCard key={i} back size="xs" />
          ))}
        </div>
      )}
      {player.hasDropped && <span className="seat-drop">✓ abateu</span>}
    </div>
  );
}
