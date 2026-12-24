/**
 * Timer — circular turn countdown (Torofun-style pressure cue).
 * Purely presentational: receives `seconds` and `total`, draws the ring.
 */
export function Timer({ seconds, total = 15, active = false, urgentAt = 5 }) {
  const ratio = Math.max(0, Math.min(1, seconds / total));
  const R = 20;
  const C = 2 * Math.PI * R;
  const urgent = active && seconds <= urgentAt;
  return (
    <div className={`timer ${active ? "active" : ""} ${urgent ? "urgent" : ""}`} role="timer" aria-label={`${seconds} segundos`}>
      <svg viewBox="0 0 48 48" className="timer-ring">
        <circle cx="24" cy="24" r={R} className="timer-track" />
        <circle
          cx="24" cy="24" r={R}
          className="timer-bar"
          strokeDasharray={C}
          strokeDashoffset={C * (1 - ratio)}
          transform="rotate(-90 24 24)"
        />
      </svg>
      <span className="timer-text">{seconds}</span>
    </div>
  );
}
