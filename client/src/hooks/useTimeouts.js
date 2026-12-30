import { useEffect, useRef } from "react";

/**
 * useTimeouts — tracked setTimeout registry, cleared on unmount.
 * Extracted from App.jsx (Fase 6, E1). Previously 6 timers were untracked —
 * setState-after-unmount risk and timers leaking across component lifecycles.
 * Every domain hook that schedules timeouts receives `trackedTimeout` from
 * the App-level instance so ALL of them are cleared when the App unmounts.
 */
export function useTimeouts() {
  const allTimeoutsRef = useRef(new Set());
  const trackedTimeout = (fn, ms) => {
    const id = setTimeout(() => { allTimeoutsRef.current.delete(id); fn(); }, ms);
    allTimeoutsRef.current.add(id);
    return id;
  };
  useEffect(() => () => {
    for (const id of allTimeoutsRef.current) clearTimeout(id);
    allTimeoutsRef.current.clear();
  }, []);
  return { allTimeoutsRef, trackedTimeout };
}
