// C1: payload schemas for socket events. Validates shape and types BEFORE the
// engine touches state, so malformed payloads fail with a structured
// INVALID_PAYLOAD error instead of confusing engine errors or crashes.
// Game-rule limits (contract sizes, hand membership, group ranges) stay in the
// engine — schemas here only guard transport shape, not game rules.

import { GameError, ERR } from "./errors.js";
import { CHAT_LIMITS } from "../../shared/constants.js";

function fail(message) {
  throw new GameError(ERR.INVALID_PAYLOAD, message);
}

const isStr = (v) => typeof v === "string";
const isStrArray = (v) => Array.isArray(v) && v.every(isStr);
// Transport bound only (abuse protection), NOT a game rule: contract sizes are
// bounded by the search engine's wall-clock deadline (contractSearch.js) —
// the A8 card cap was removed in Phase 4 with the approved report.
const MAX_CARDS_IN_PAYLOAD = 64;

export function validateActionPayload(type, payload = {}) {
  switch (type) {
    case "drawDeck":
    case "drawDiscard":
    case "buyContra":
    case "passContra":
    case "nextRound":
      return; // no payload needed
    case "discard":
      if (!isStr(payload.cardId) || !payload.cardId) fail("Payload de descarte inválido");
      return;
    case "meld":
      if (!isStrArray(payload.cardIds) || !payload.cardIds.length || payload.cardIds.length > MAX_CARDS_IN_PAYLOAD) {
        fail("Payload de abertura inválido");
      }
      return;
    case "addToMeld":
      if (!isStr(payload.cardId) || !payload.cardId) fail("Payload de encaixe inválido");
      if (!isStr(payload.targetPlayerId) || !payload.targetPlayerId) fail("Payload de encaixe inválido");
      if (payload.side !== undefined && payload.side !== null && payload.side !== "left" && payload.side !== "right") {
        fail("Lado de joker inválido");
      }
      return; // groupIndex type/range/keys are validated in the engine (B6)
    case "addToMeldMany":
      if (!isStrArray(payload.cardIds) || !payload.cardIds.length || payload.cardIds.length > MAX_CARDS_IN_PAYLOAD) {
        fail("Payload de encaixe múltiple inválido");
      }
      if (!isStr(payload.targetPlayerId) || !payload.targetPlayerId) fail("Payload de encaixe múltiple inválido");
      return; // groupIndex validated in the engine (B6)
    case "reorderHand":
      if (!isStrArray(payload.cardIds)) fail("Payload de reordenação inválido");
      return; // length/membership are validated in the engine
    default:
      throw new GameError(ERR.UNKNOWN_ACTION, "Ação desconhecida");
  }
}

// Room-event payloads (create/join/reconnect/spectate/rotate): basic shape
// checks with generous bounds — game rules stay in the engine/roomManager.
export function validateName(name) {
  if (name !== undefined && name !== null && !isStr(name)) fail("Nome inválido");
  if (isStr(name) && name.length > 24) fail("Nome demasiado longo (máx. 24 caracteres)");
}

export function validateRoomCode(code) {
  if (!isStr(code) || !code.trim()) fail("Código de sala inválido");
  if (code.trim().length > 12) fail("Código de sala inválido");
}

export function validatePassword(password) {
  if (password !== undefined && password !== null && !isStr(password)) fail("Password inválida");
  if (isStr(password) && password.length > 64) fail("Password demasiado longa (máx. 64 caracteres)");
}

export function validateToken(token, label = "Token") {
  if (token !== undefined && token !== null && !isStr(token)) fail(`${label} inválido`);
  if (isStr(token) && token.length > 64) fail(`${label} inválido`);
}

// F10.11 (Fase 10, approved design): chat text — string, trimmed, 1..MAX_LEN
// characters. Content is stored and rendered as PLAIN TEXT on both sides (no
// HTML/Markdown processing anywhere); Unicode is accepted.
export function validateChatText(text) {
  if (!isStr(text)) fail("Mensagem inválida");
  const trimmed = text.trim();
  if (!trimmed) fail("Mensagem vazia");
  if (trimmed.length > CHAT_LIMITS.MAX_LEN) fail(`Mensagem demasiado longa (máx. ${CHAT_LIMITS.MAX_LEN} caracteres)`);
  return trimmed;
}
