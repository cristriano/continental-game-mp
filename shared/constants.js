// Shared game constants — single source of truth for BOTH server and client.
// Imported by the server via relative path (Node resolves freely) and by the
// client via Vite (see client/vite.config.js fs.allow).
// Do NOT duplicate these values on either side.

export const ROUNDS = [
  { index:0, label:"Mão 1", code:"TT",  goalPT:"2 Trios",               shortPT:"2 Trios",       cards:7,  trios:2, seqs:0 },
  { index:1, label:"Mão 2", code:"TS",  goalPT:"1 Trio + 1 Sequência",  shortPT:"1 Trio 1 Seq",  cards:8,  trios:1, seqs:1 },
  { index:2, label:"Mão 3", code:"SS",  goalPT:"2 Sequências",           shortPT:"2 Seq",         cards:9,  trios:0, seqs:2 },
  { index:3, label:"Mão 4", code:"TTT", goalPT:"3 Trios",               shortPT:"3 Trios",       cards:10, trios:3, seqs:0 },
  { index:4, label:"Mão 5", code:"TTS", goalPT:"2 Trios + 1 Sequência", shortPT:"2 Trios 1 Seq", cards:11, trios:2, seqs:1 },
  { index:5, label:"Mão 6", code:"TSS", goalPT:"1 Trio + 2 Sequências", shortPT:"2 Seq 1 Trio",  cards:12, trios:1, seqs:2 },
  { index:6, label:"Mão 7", code:"SSS", goalPT:"3 Sequências",           shortPT:"3 Seq",         cards:13, trios:0, seqs:3 },
];

export const SUITS = ["♠","♥","♦","♣"];
export const VALUES = ["A","2","3","4","5","6","7","8","9","10","J","Q","K"];
export const VALUE_RANK = Object.fromEntries(VALUES.map((v,i)=>[v,i]));

// Counter-clockwise table order: seat1 → seat4 → seat3 → seat2.
export const TURN_ORDER = ["seat1","seat4","seat3","seat2"];

export const PHASE = {
  LOBBY:"lobby",
  DRAW:"draw",
  DISCARD:"discard",
  BOT:"bot",
  CONTRA:"contra",
  ROUND_END:"round_end",
  GAME_END:"game_end",
};

// Turn timer: each human decision window (draw, discard, and each contra
// decision) gets up to this many milliseconds before the server auto-plays
// that action. The server honors the TURN_TIMEOUT_MS env override for tests.
export const TURN_TIMEOUT_MS = 90_000;

// Contra decision UI mode. "popup" = the classic «Queres a carta?» modal;
// "tap" = no modal: each decider taps the discard pile card to buy (with
// multa when applicable) or the deck / «Passo» button to pass. Single flag,
// so the pop-up can be re-enabled with a one-line change.
export const CONTRA_MODE = "tap";

// Tap mode only: window for each contra decision (the rest of the turn keeps
// TURN_TIMEOUT_MS). On expiry the server auto-passes, as it already does.
export const CONTRA_DECISION_MS = 10_000;

// A5 opening flip (round 0) animation pacing — single source of truth for BOTH
// sides: the client overlay (OpeningFlipOverlay.jsx) animates with these values
// and the server uses them to compute the flip-pending fallback timeout
// (gameSocket.js), so the two can never drift apart.
export const FLIP_TIMING = {
  LEAD_MS: 80,     // layout settle before the first flight
  STEP_MS: 420,    // pacing per flipped card
  FLIGHT_MS: 380,  // matches the .card-flight.flip CSS animation duration
  FINAL_MS: 2600,  // pause on the King of Hearts before fading
  FADE_MS: 600,    // fade-out of the landed cards
};

// Presentation-only helpers (used by the client UI).
export const RED_SUITS = new Set(["♥","♦"]);
export const SUIT_ORDER = {"♠":0,"♥":1,"♦":2,"♣":3};

// G3 (Phase 5, user-approved design): bot difficulty levels. The room stores
// one level for all its bots (game.botDifficulty, default MEDIUM); the lobby
// selector emits set_bot_difficulty. Labels are PT-PT and shared so client and
// server never drift.
export const BOT_DIFFICULTIES = ["easy", "medium", "hard"];
export const BOT_DIFFICULTY_DEFAULT = "medium";
export const BOT_DIFFICULTY_LABELS = { easy: "Fácil", medium: "Médio", hard: "Difícil" };
