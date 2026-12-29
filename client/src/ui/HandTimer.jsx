import { Timer } from "./Timer.jsx";
import { useCountdown } from "../hooks/useCountdown.js";

/**
 * HandTimer — the local player's turn countdown in the hand actions area.
 * Extracted from App.jsx so the 1s countdown tick only re-renders this
 * small component, not the entire App tree (performance fix).
 */
export function HandTimer({ turnEndsAt, turnTimeoutMs, clockOffsetRef, isMyTurn }) {
  const seconds = useCountdown(isMyTurn ? turnEndsAt : null, clockOffsetRef);
  if (!isMyTurn || seconds <= 0) return null;
  return (
    <span className="hand-timer" title="O teu tempo de turno">
      <Timer seconds={seconds} total={Math.round(turnTimeoutMs / 1000)} active urgentAt={10} />
    </span>
  );
}
