// Structured error codes (E3) with friendly PT messages preserved.
// Dual-format: socket acks carry BOTH `error` (PT message, unchanged for
// display) and `code` (stable machine-readable identifier for client logic),
// so the client can stop comparing error strings without breaking messages.

export class GameError extends Error {
  constructor(code, message) {
    super(message);
    this.name = "GameError";
    this.code = code;
  }
}

export const ERR = {
  ROOM_NOT_FOUND: "ROOM_NOT_FOUND",
  ROOM_FULL: "ROOM_FULL",
  NAME_TAKEN: "NAME_TAKEN",
  SEAT_UNAVAILABLE: "SEAT_UNAVAILABLE",
  ALREADY_IN_ROOM: "ALREADY_IN_ROOM",
  PASSWORD_REQUIRED: "PASSWORD_REQUIRED",
  WRONG_PASSWORD: "WRONG_PASSWORD",
  RECONNECT_FAILED: "RECONNECT_FAILED",
  SEAT_CONNECTED_ELSEWHERE: "SEAT_CONNECTED_ELSEWHERE",
  PLAYER_NOT_FOUND: "PLAYER_NOT_FOUND",
  NOT_IN_ROOM: "NOT_IN_ROOM",
  SPECTATOR_BLOCKED: "SPECTATOR_BLOCKED",
  NOT_YOUR_TURN: "NOT_YOUR_TURN",
  NOT_YOUR_DECISION: "NOT_YOUR_DECISION",
  INVALID_PHASE: "INVALID_PHASE",
  INVALID_GROUP: "INVALID_GROUP",
  INVALID_PAYLOAD: "INVALID_PAYLOAD",
  INVALID_ROUND: "INVALID_ROUND",
  INVALID_CARDS: "INVALID_CARDS",
  INVALID_ORDER: "INVALID_ORDER",
  INVALID_CONTRACT: "INVALID_CONTRACT",
  CONTRACT_SEARCH_EXHAUSTED: "CONTRACT_SEARCH_EXHAUSTED",
  FLIP_PENDING: "FLIP_PENDING",
  CARD_NOT_IN_HAND: "CARD_NOT_IN_HAND",
  CARD_DOES_NOT_FIT: "CARD_DOES_NOT_FIT",
  ALREADY_OPENED: "ALREADY_OPENED",
  MUST_OPEN_FIRST: "MUST_OPEN_FIRST",
  DISCARD_EMPTY: "DISCARD_EMPTY",
  ROUND_IN_PROGRESS: "ROUND_IN_PROGRESS",
  GAME_STARTED: "GAME_STARTED",
  GAME_NOT_ENDED: "GAME_NOT_ENDED",
  SEATS_EMPTY: "SEATS_EMPTY",
  HUMANS_ONLY: "HUMANS_ONLY",
  UNKNOWN_ACTION: "UNKNOWN_ACTION",
  RATE_LIMITED: "RATE_LIMITED",
  INTERNAL: "INTERNAL_ERROR",
};

// Ack shape helper (E3 dual-format): PT message for display + stable code.
export function ackError(e) {
  return {
    ok: false,
    error: e?.message || "Erro inesperado",
    code: e?.code || ERR.INTERNAL,
  };
}
