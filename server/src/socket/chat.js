// F10.11 (Fase 10, approved design) — chat domain module (E7 pattern).
// Imports have NO side effects. State lives on the game object (chatSeq +
// chatMessages, capped at CHAT_LIMITS.CAP) so it dies with the room reap —
// no timers, no separate maps. Participants: seated humans only (approved
// decision); spectators and seat-less sockets never send or receive chat.

import { getRoom } from "../rooms/roomManager.js";
import { CHAT_LIMITS } from "../../../shared/constants.js";
import { GameError, ERR, ackError } from "../errors.js";
import { validateRoomCode, validateChatText } from "../payloads.js";
import { clientIp, rateLimit } from "./shared.js";

// Rate limit: 10 messages per 10 s per client IP (approved design value).
// Env-overridable like the other RL_* constants (local E2E shares 127.0.0.1).
export const RL_CHAT = Number(process.env.RATE_LIMIT_CHAT_PER_10S) || 10;
const CHAT_WINDOW_MS = 10_000;

// Append a message to the room state: monotonic seq, server timestamp, cap.
// Returns the stored message (already trimmed/validated by the caller).
export function appendChatMessage(game, seat, text) {
  const seq = (game.chatSeq || 0) + 1;
  game.chatSeq = seq;
  if (!Array.isArray(game.chatMessages)) game.chatMessages = [];
  const message = { seq, authorSeatId: seat.id, authorName: seat.name, text, at: Date.now() };
  game.chatMessages.push(message);
  if (game.chatMessages.length > CHAT_LIMITS.CAP) {
    game.chatMessages.splice(0, game.chatMessages.length - CHAT_LIMITS.CAP);
  }
  return message;
}

// Emit a chat message ONLY to the seated humans of this room — never to
// spectators or seat-less sockets (approved participants decision), and never
// across rooms (isolation).
export function emitChatMessage(io, game, message) {
  for (const p of game.players) {
    if (p.type === "human" && p.socketId) {
      io.to(p.socketId).emit("chat_message", message);
    }
  }
}

// Registers the chat_send handler on one connected socket. Called from
// registerHandlers (handlers.js) inside the single connection listener.
export function registerChatSocket(socket, io) {
  socket.on("chat_send", ({ code, text } = {}, ack) => {
    try {
      if (!rateLimit(`chat:${clientIp(socket)}`, RL_CHAT, CHAT_WINDOW_MS)) {
        throw new GameError(ERR.RATE_LIMITED, "Demasiadas mensagens — abranda um pouco");
      }
      validateRoomCode(code);
      const game = getRoom(code, { touch: false });
      if (!game) throw new GameError(ERR.ROOM_NOT_FOUND, "Sala não encontrada");
      const seat = game.players.find((p) => p.socketId === socket.id && p.type === "human");
      if (!seat) {
        if (game.spectators?.has(socket.id)) {
          throw new GameError(ERR.SPECTATOR_BLOCKED, "Spectadores não podem enviar mensagens");
        }
        throw new GameError(ERR.NOT_IN_ROOM, "Jogador não está na sala");
      }
      const clean = validateChatText(text);
      const message = appendChatMessage(game, seat, clean);
      ack?.({ ok: true, seq: message.seq });
      emitChatMessage(io, game, message);
    } catch (e) {
      ack?.(ackError(e));
    }
  });
}
