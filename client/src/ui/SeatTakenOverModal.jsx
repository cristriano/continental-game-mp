import { useState, useRef } from "react";
import { useDialogA11y } from "../hooks/useDialogA11y.js";

/**
 * SeatTakenOverModal — user-approved UX for the AFK seat-takeover bug.
 *
 * When a human seat is converted to a bot (3 consecutive turn timeouts, or the
 * reconnect grace expiring), the server emits "seat_taken_over" to the affected
 * socket and clears seat.socketId. Until now the still-connected client kept
 * receiving viewer-less state (viewerSeatId null, cards [] for everyone) and
 * silently rendered an empty hand with a correct count label — the user saw
 * their hand "disappear" with no explanation and no way to reclaim except F5.
 *
 * This modal explains what happened and offers the two explicit paths:
 *   - «Reclamar lugar»: reconnect_room with the stored seatToken (the server
 *     keeps it precisely so the original player can reclaim; bot->human).
 *   - «Observar»: spectate_room — watch the rest of the game as a spectator.
 * Auto-reclaim is deliberately NOT offered: it would defeat the anti-AFK
 * protection (an idle client would reclaim in a loop and stall the game).
 */
export function SeatTakenOverModal({ reason, onReclaim, onObserve }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  // D5: escolha forçada (sem onClose) — focus trap ativo, Escape não fecha.
  const panelRef = useRef(null);
  useDialogA11y(panelRef, undefined);

  const run = async (fn) => {
    setBusy(true);
    setError("");
    const message = await fn();
    setBusy(false);
    if (message) setError(message);
  };

  const reasonText = reason === "timeout_strikes"
    ? "O teu lugar foi substituído por um bot após 3 tempos de turno esgotados consecutivos."
    : reason === "reconnect_grace"
      ? "O teu lugar foi substituído por um bot após um período de ausência."
      : "O teu lugar foi substituído por um bot.";

  return (
    <div className="modal-overlay" data-testid="seat-taken-over-modal">
      <div className="modal-panel" ref={panelRef} role="dialog" aria-modal="true" aria-label="O teu lugar foi tomado por um bot">
        <div className="modal-title">O teu lugar foi tomado por um bot</div>
        <p style={{ margin: "0 0 4px" }}>{reasonText}</p>
        <p style={{ margin: "0 0 12px", opacity: 0.8 }}>
          O bot continua a jogar exatamente de onde paraste. Podes reclamar o lugar
          (voltás a jogar e a contagem de tempos reinicia) ou ficar a observar.
        </p>
        {error && <p className="contra-penalty penalty" style={{ margin: "0 0 8px" }}>{error}</p>}
        <button
          className="btn accent"
          style={{ width: "100%", marginBottom: 8 }}
          disabled={busy}
          onClick={() => run(onReclaim)}
        >
          Reclamar lugar
        </button>
        <button
          className="btn ghost"
          style={{ width: "100%" }}
          disabled={busy}
          onClick={() => run(onObserve)}
        >
          Observar como espetador
        </button>
      </div>
    </div>
  );
}
