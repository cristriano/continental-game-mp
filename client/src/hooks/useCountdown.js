import { useState, useEffect } from "react";

/**
 * useCountdown — local 1s countdown for turn timers.
 *
 * Previously the App root held a `nowTick` state updated every 1s (and on
 * every game_state broadcast), causing a full-tree re-render each tick —
 * 100+ elements including 60 card backs. Now each Timer consumer manages
 * its own countdown locally; only the tiny Timer component re-renders.
 *
 * @param {number|null} endsAt - Server-clock deadline timestamp (turnEndsAt)
 * @param {object} clockOffsetRef - Ref holding { current: number } server-clock offset
 * @returns {number} seconds remaining (0 when no deadline or expired)
 */
export function useCountdown(endsAt, clockOffsetRef) {
  const compute = () => {
    if (!endsAt) return 0;
    const offset = clockOffsetRef?.current ?? 0;
    return Math.max(0, Math.ceil((endsAt - (Date.now() + offset)) / 1000));
  };

  const [seconds, setSeconds] = useState(compute);

  useEffect(() => {
    setSeconds(compute());
    if (!endsAt) return;
    const id = setInterval(() => setSeconds(compute()), 1000);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [endsAt]);

  return seconds;
}
