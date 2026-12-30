// E7 (Fase 6) — shared socket helpers: client IP, rate limiting and room
// emission. No cross-domain dependencies (timers/bots inject what they need),
// so this module has no import cycles. Imports have NO side effects: the
// rate-bucket cleanup task is registered by initGameSocketModules()
// (gameSocket.js), not at import time.
import { getRoom } from "../rooms/roomManager.js";
import { publicGameStateFor, removePlayer } from "../engine/gameEngine.js";

// B1: client IP for rate limiting. The old key was socket.id, which is
// contornável by simply reconnecting (new socket id, same abuser). Behind the
// Render proxy the original client IP arrives in X-Forwarded-For; we take the
// FIRST entry (as set by the proxy) and fall back to the socket address.
// Documented assumption: Render overwrites X-Forwarded-For with the real
// client IP. If the service is ever exposed without the proxy, clients could
// spoof the header — re-evaluate the trust model before that happens.
export function clientIp(socket) {
  const fwd = socket.handshake?.headers?.["x-forwarded-for"];
  if (typeof fwd === "string" && fwd.trim()) return fwd.split(",")[0].trim();
  return socket.handshake?.address || socket.id;
}

// Simple in-memory rate limiter for abusable operations (room creation,
// joining, bot adding, reconnects, invite rotation). Game actions are
// intentionally not limited here. B1/B2: buckets are keyed by client IP.
// Thresholds are env-overridable so local E2E workflows (where every script
// shares 127.0.0.1) can raise them without code changes; production defaults
// are unchanged. Phase 3 fix (user decision 4.1): the handlers now actually
// use these RL_* constants — they previously passed hardcoded literals, so
// the env overrides had no effect (finding registered in plan section 2.10).
export const RL_CREATE = Number(process.env.RATE_LIMIT_CREATE_PER_MIN) || 5;
export const RL_JOIN = Number(process.env.RATE_LIMIT_JOIN_PER_MIN) || 15;
export const RL_RECONNECT = Number(process.env.RATE_LIMIT_RECONNECT_PER_MIN) || 10;
export const RL_BOT = Number(process.env.RATE_LIMIT_BOT_PER_MIN) || 10;
export const RL_SPECTATE = Number(process.env.RATE_LIMIT_SPECTATE_PER_MIN) || 15;
export const RL_INVITE = Number(process.env.RATE_LIMIT_INVITE_PER_MIN) || 10;
export const rateBuckets = new Map();
export function rateLimit(key, max, windowMs) {
  const now = Date.now();
  const bucket = rateBuckets.get(key);
  if (!bucket || now - bucket.windowStart > windowMs) {
    rateBuckets.set(key, { count: 1, windowStart: now });
    return true;
  }
  bucket.count++;
  return bucket.count <= max;
}
// Periodic cleanup so the map does not grow forever. Registered with the
// centralized startup cleanup registry (E10) by initGameSocketModules()
// (E7: no side effects at import time); server.js calls startCleanup() once.
export function cleanupRateBuckets() {
  const now = Date.now();
  for (const [key, bucket] of rateBuckets) {
    if (now - bucket.windowStart > 10 * 60 * 1000) rateBuckets.delete(key);
  }
}

export function emitRoom(io, roomCode, game) {
  const sockets = io.sockets.adapter.rooms.get(roomCode) || new Set();
  const spectators = game.spectators || new Set();
  for (const socketId of sockets) {
    const isSpectator = spectators.has(socketId);
    io.to(socketId).emit("game_state", publicGameStateFor(game, socketId, { spectator: isSpectator }));
  }
}

// A socket must belong to at most ONE game room. create/join/reconnect used to
// socket.join() the new room without leaving the previous one, so a player who
// left room A (the client "Sair" is local-only) and joined room B kept
// receiving game_state from BOTH rooms; the client displayed whichever arrived
// last and then sent actions for room B against room A's state — surfacing as
// intermittent "Invalid phase" / "Invalid card order" rejections. Leaving marks
// the seat disconnected in the old room (same semantics as a disconnect) and
// returns the changed games so callers can emit + resume bots there.
export function leaveOtherRooms(socket, exceptCode) {
  const changed = [];
  for (const room of [...socket.rooms]) {
    if (room === socket.id || room === exceptCode) continue;
    socket.leave(room);
    const game = getRoom(room);
    if (game) {
      const seat = game.players.find(p => p.socketId === socket.id && p.type === "human");
      const wasSpectating = game.spectators?.has(socket.id);
      if (wasSpectating) game.spectators.delete(socket.id);
      if (removePlayer(game, socket.id, { freeSeat: true }) || wasSpectating) {
        changed.push({ game, seatId: seat?.id || null });
      }
    }
  }
  return changed;
}
