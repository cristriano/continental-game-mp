// E7 (Fase 6) — entry point of the socket layer. gameSocket.js used to hold
// all ~727 lines (timers, flip gate, rate limiting, bots, handlers); it is now
// split by domain (approved cut, 5 modules + shared context):
//   socket/shared.js    — clientIp, rate limiting, emitRoom, leaveOtherRooms
//   socket/timers.js    — turn timers, flip gate + fallback, C7, takeover
//   socket/bots.js      — runBotsIfNeeded
//   socket/handlers.js  — registerHandlers(io, ctx) with all socket handlers
//   socket/gameSocket.js— this entry: builds the shared context and registers
// GATE (approved): imports have NO side effects. The two former module-level
// side effects — setOpeningFlipGateEnabled(FLIP_GATE_ENABLED) and
// registerCleanupTask("rate-bucket-cleanup") — now run in
// initGameSocketModules(), called by registerGameSocket() (server.js) or
// directly by tests that need them (cleanup.test.js).
import { registerCleanupTask } from "../cleanup.js";
import { setOnRoomReaped } from "../rooms/roomManager.js";
import {
  emitRoom,
  leaveOtherRooms,
  clientIp,
  rateLimit,
  cleanupRateBuckets,
  RL_CREATE,
  RL_JOIN,
  RL_RECONNECT,
  RL_BOT,
  RL_SPECTATE,
  RL_INVITE,
} from "./shared.js";
import { createTimers } from "./timers.js";
import { createBots } from "./bots.js";
import { registerHandlers } from "./handlers.js";

let ctx = null;

function buildContext() {
  let bots = null;
  const timers = createTimers({
    // Lazy wrapper: bots is assigned right after, and the wrapper is only
    // invoked at runtime (never during buildContext).
    runBotsIfNeeded: (io, roomCode) => bots.runBotsIfNeeded(io, roomCode),
  });
  bots = createBots({
    isFlipPending: timers.isFlipPending,
    syncTurnTimer: timers.syncTurnTimer,
  });
  ctx = {
    emitRoom,
    leaveOtherRooms,
    clientIp,
    rateLimit,
    cleanupRateBuckets,
    RL_CREATE,
    RL_JOIN,
    RL_RECONNECT,
    RL_BOT,
    RL_SPECTATE,
    RL_INVITE,
    ...timers,
    runBotsIfNeeded: bots.runBotsIfNeeded,
  };
  return ctx;
}

// Explicit one-time init of the former import side effects. Idempotent:
// registerCleanupTask dedupes by name and initFlipGate is a plain setter.
export function initGameSocketModules() {
  if (!ctx) buildContext();
  ctx.initFlipGate(); // setOpeningFlipGateEnabled(FLIP_GATE_ENABLED && flipGateForTests)
  registerCleanupTask("rate-bucket-cleanup", cleanupRateBuckets, 60 * 1000);
}

export function registerGameSocket(io) {
  initGameSocketModules();
  // F10.2 (Fase 10, approved): when a room is reaped, clear its timer maps and
  // make stale sockets leave the adapter room BEFORE the room is deleted —
  // otherwise they would keep receiving a future room reusing the same code.
  setOnRoomReaped((code) => {
    ctx.cleanupRoomTimers(code);
    io.in(code).socketsLeave(code);
  });
  registerHandlers(io, ctx);
}

// Test hook (F10.2): exposes the shared context so reap-cleanup tests can
// inspect the per-room timer maps. Builds the context lazily, like
// setFlipGateForTests.
export function __getCtxForTests() {
  if (!ctx) buildContext();
  return ctx;
}

// Test hook (kept exported from the entry, as before E7). Builds the context
// lazily so legacy tests can call it before registerGameSocket.
export function setFlipGateForTests(enabled) {
  if (!ctx) buildContext();
  ctx.setFlipGateForTests(enabled);
}
