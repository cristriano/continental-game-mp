// Storage helpers — seat identity is per-tab/window (sessionStorage), global
// prefs are per-device (localStorage). Extracted from App.jsx (Fase 6, E1).
// localStorage is shared between tabs, which made two browser windows
// reconnect as the same player and allowed one click to satisfy readiness.
// sessionStorage survives refresh but is isolated per tab.
export function getSeatStorage() {
  if (typeof window === "undefined") {
    return { getItem: () => null, setItem: () => {}, removeItem: () => {} };
  }
  return window.sessionStorage;
}

export function getGlobalStorage() {
  if (typeof window === "undefined") {
    return { getItem: () => null, setItem: () => {}, removeItem: () => {} };
  }
  return window.localStorage;
}

export const seatStore = getSeatStorage();
export const globalStore = getGlobalStorage();
