// E7 (Fase 6) — timers domain: turn timers, the A5 flip gate (+fallback),
// C7 timeout strikes and the reconnect-grace bot takeover. Factory function:
// runBotsIfNeeded is injected by the entry (gameSocket.js) to avoid an import
// cycle with bots.js. Imports have NO side effects: the engine flip-gate sync
// happens in initFlipGate(), called by initGameSocketModules().
import { getRoom } from "../rooms/roomManager.js";
import { PHASE, TURN_TIMEOUT_MS, CONTRA_DECISION_MS, FLIP_TIMING } from "../../../shared/constants.js";
import {
  autoPlayTurn, convertHumanToBot, clearOpeningFlipPending,
  setOpeningFlipGateEnabled, logEvent,
} from "../engine/gameEngine.js";
import { emitRoom } from "./shared.js";

// Turn timer. Each decision window (draw, discard, and each contra decision)
// gets up to TURN_TIMEOUT ms and is broadcast as turnEndsAt so every client
// can show a countdown ring on the active player's seat. On expiry of a human
// window the engine auto-plays that action so an idle or disconnected player
// never deadlocks the table; on the 3rd CONSECUTIVE expiry of the same human
// the seat is converted to a bot instead (C7 — see onTurnTimeout).
// TURN_TIMEOUT_MS env overrides the default for tests.
export const TURN_TIMEOUT = Number(process.env.TURN_TIMEOUT_MS) || TURN_TIMEOUT_MS;
// Test override for the contra decision window; production keeps the shared default.
export const CONTRA_DECISION_TIMEOUT = Number(process.env.CONTRA_DECISION_MS) || CONTRA_DECISION_MS;

// A5 flip gate (Phase 4 bug fix, user-approved option A): while the round-0
// King-of-Hearts flip animation is pending on the clients, the game must NOT
// progress — no turn timers, no bot runs, no game actions. The gate clears
// when every connected human seat acknowledges the animation finish
// (opening_flip_done) or when the fallback timeout fires (disconnected or
// backgrounded clients must never deadlock the room).
// FLIP_GATE_ENABLED=0 disables the gate (local E2E workflows); production
// default is enabled. setFlipGateForTests scopes the flag per test process.
export const FLIP_GATE_ENABLED = process.env.FLIP_GATE_ENABLED !== "0";

// Fallback timeout for the flip gate. The delay mirrors the client animation
// pacing (shared FLIP_TIMING — single source of truth) plus a margin; env
// FLIP_FALLBACK_MARGIN_MS overrides the margin for tests.
export const FLIP_FALLBACK_MARGIN_MS = Number(process.env.FLIP_FALLBACK_MARGIN_MS) || 15000;

// Reconnect grace period: when a human disconnects or leaves mid-game, their
// seat is held for RECONNECT_GRACE_MS. If they don't return in time, the seat
// is converted to a bot so the game can continue. The original player can
// still reclaim the seat later via reconnectHuman (the seatToken is kept on
// the bot-converted seat). RECONNECT_GRACE_MS env overrides for tests.
export const RECONNECT_GRACE_MS = Number(process.env.RECONNECT_GRACE_MS) || 2 * 60 * 1000;

export function createTimers({ runBotsIfNeeded }) {
  const turnTimers = new Map(); // roomCode -> { turn, phase, deadline, timer }
  const flipFallbackTimers = new Map(); // roomCode -> timeout
  const disconnectTimers = new Map(); // roomCode -> Map(seatId -> timeout)
  let flipGateForTests = true;

  function clearTurnTimer(roomCode) {
    const entry = turnTimers.get(roomCode);
    if (entry?.timer) clearTimeout(entry.timer);
    turnTimers.delete(roomCode);
  }

  function setFlipGateForTests(enabled) {
    flipGateForTests = !!enabled;
    setOpeningFlipGateEnabled(FLIP_GATE_ENABLED && flipGateForTests);
  }
  const isFlipPending = (game) => FLIP_GATE_ENABLED && flipGateForTests && !!game.openingFlipPending;

  // Explicit init (E7 gate: no side effects at import time). Idempotent and
  // consistent with the current flipGateForTests flag.
  function initFlipGate() {
    setOpeningFlipGateEnabled(FLIP_GATE_ENABLED && flipGateForTests);
  }

  function clearFlipFallback(roomCode) {
    const timer = flipFallbackTimers.get(roomCode);
    if (timer) clearTimeout(timer);
    flipFallbackTimers.delete(roomCode);
  }

  // Reconciled on every state sync (from syncTurnTimer): arms the fallback once
  // per pending flip and clears it as soon as the gate clears. The timer fires
  // once and self-deletes; a reaped room is a no-op (getRoom returns undefined),
  // consistent with the existing per-room timer maps.
  function syncFlipFallback(io, roomCode, game) {
    if (!isFlipPending(game)) { clearFlipFallback(roomCode); return; }
    if (flipFallbackTimers.has(roomCode)) return; // already armed for this flip
    const total = game.openingFlip?.cards?.length || 0;
    const animMs = FLIP_TIMING.LEAD_MS + total * FLIP_TIMING.STEP_MS + FLIP_TIMING.FINAL_MS + FLIP_TIMING.FADE_MS;
    const timer = setTimeout(() => {
      flipFallbackTimers.delete(roomCode);
      const g = getRoom(roomCode);
      if (!g || !isFlipPending(g)) return;
      clearFlipFallback(roomCode);
      clearOpeningFlipPending(g);
      logEvent(g, "Flip inicial concluído por timeout — o jogo começa.", { type: "opening_flip_timeout" });
      syncTurnTimer(io, roomCode, g);
      emitRoom(io, roomCode, g);
      runBotsIfNeeded(io, roomCode).catch(() => {});
    }, animMs + FLIP_FALLBACK_MARGIN_MS);
    timer.unref?.();
    flipFallbackTimers.set(roomCode, timer);
  }

  // Reconciles the running timer with the current game state. Mutates
  // game.turnEndsAt / game.turnTimeoutMs (broadcast to clients via the state
  // spread) and (re)arms the timeout. Callers emit the state afterwards.
  // Every player's turn window is broadcast (so clients can show the countdown
  // ring on that player's seat, bots included); only human windows are armed
  // with an auto-play timeout, since bots act on their own within a second.
  function syncTurnTimer(io, roomCode, game) {
    // A5 flip gate: reconcile the fallback timeout on every sync, and while the
    // flip is pending no turn timer arms (the countdown ring stays hidden).
    syncFlipFallback(io, roomCode, game);
    if (isFlipPending(game)) {
      const prevPending = turnTimers.get(roomCode);
      if (prevPending) clearTurnTimer(roomCode);
      game.turnEndsAt = null;
      game.turnTimeoutMs = null;
      return;
    }
    const current = game.players.find(p => p.id === game.turn);
    const inTurnPhase = !!current && current.type !== "empty" &&
      (game.phase === PHASE.DRAW || game.phase === PHASE.DISCARD ||
       game.phase === PHASE.CONTRA);
    const armAutoPlay = current?.type === "human" &&
      (game.phase === PHASE.DRAW || game.phase === PHASE.DISCARD || game.phase === PHASE.CONTRA);
    const prev = turnTimers.get(roomCode);

    // Contra decision windows use CONTRA_DECISION_MS; every other window
    // (draw, discard) keeps TURN_TIMEOUT.
    const windowMs = game.phase === PHASE.CONTRA ? CONTRA_DECISION_TIMEOUT : TURN_TIMEOUT;

    if (!inTurnPhase) {
      if (prev) clearTurnTimer(roomCode);
      game.turnEndsAt = null;
      game.turnTimeoutMs = null;
      return;
    }

    // Re-sync of the same window (same player, same step): keep the running
    // deadline. Any new decision (new turn or new step, e.g. draw->discard)
    // gets a fresh budget.
    const sameWindow = prev && prev.turn === game.turn && prev.phase === game.phase;
    if (sameWindow) {
      game.turnEndsAt = prev.deadline;
      game.turnTimeoutMs = windowMs;
      return;
    }

    if (prev) clearTurnTimer(roomCode);
    const deadline = Date.now() + windowMs;
    game.turnEndsAt = deadline;
    game.turnTimeoutMs = windowMs;
    let timer = null;
    if (armAutoPlay) {
      timer = setTimeout(() => { onTurnTimeout(io, roomCode, game.turn); }, windowMs);
      timer.unref?.();
    }
    turnTimers.set(roomCode, { turn: game.turn, phase: game.phase, deadline, timer });
  }

  async function onTurnTimeout(io, roomCode, expectedTurn) {
    const entry = turnTimers.get(roomCode);
    if (entry && entry.turn === expectedTurn) turnTimers.delete(roomCode);
    const game = getRoom(roomCode);
    if (!game) return; // room was reaped
    // Stale timer (the turn already moved on): just reconcile and stop.
    if (game.turn !== expectedTurn) { syncTurnTimer(io, roomCode, game); emitRoom(io, roomCode, game); return; }
    const current = game.players.find(p => p.id === expectedTurn);
    if (current?.type !== "human") { syncTurnTimer(io, roomCode, game); emitRoom(io, roomCode, game); return; }
    // C7: count consecutive timeout failures of the SAME human (the counter
    // resets when that human successfully acts — see the action handler — and
    // on reconnect). On the 3rd consecutive failure the seat is converted to a
    // bot instead of rearming forever. No auto-play on that window: the bot
    // plays the pending window, continuing exactly where the human left off
    // (same semantics as the reconnect-grace conversion; seatToken kept so the
    // original player can still reclaim via reconnect_room).
    const strikes = (game.turnTimeoutStrikes?.[expectedTurn] || 0) + 1;
    if (!game.turnTimeoutStrikes) game.turnTimeoutStrikes = {};
    game.turnTimeoutStrikes[expectedTurn] = strikes;
    // Capture before convertHumanToBot clears seat.socketId.
    const takenOverSocketId = current?.socketId || null;
    if (strikes >= 3 && convertHumanToBot(game, expectedTurn, { reason: "timeout_strikes" })) {
      delete game.turnTimeoutStrikes[expectedTurn];
      // User-reported bug (AFK hand vanished silently): notify the still-connected
      // socket whose seat was taken over so the client shows a reclaim/observe
      // modal instead of rendering an empty hand with no explanation.
      if (takenOverSocketId) {
        io.to(takenOverSocketId).emit("seat_taken_over", { code: roomCode, seatId: expectedTurn, reason: "timeout_strikes" });
      }
      syncTurnTimer(io, roomCode, game);
      emitRoom(io, roomCode, game);
      await runBotsIfNeeded(io, roomCode);
      return;
    }
    try {
      autoPlayTurn(game);
    } catch (e) {
      console.log(`[timer] auto-play failed in room ${roomCode}: ${e.message}`);
    }
    syncTurnTimer(io, roomCode, game);
    emitRoom(io, roomCode, game);
    await runBotsIfNeeded(io, roomCode);
  }

  // F10.2 (Fase 10, approved): clear EVERY per-room timer entry when the room
  // is reaped, so no timer or map entry outlives the room (bot-window entries
  // with timer=null used to persist indefinitely). Only this room's entries
  // are touched — other rooms keep their timers.
  function cleanupRoomTimers(roomCode) {
    clearTurnTimer(roomCode);
    clearFlipFallback(roomCode);
    const roomTimers = disconnectTimers.get(roomCode);
    if (roomTimers) {
      for (const timer of roomTimers.values()) clearTimeout(timer);
      disconnectTimers.delete(roomCode);
    }
  }

  function cancelBotTakeover(roomCode, seatId) {
    const roomTimers = disconnectTimers.get(roomCode);
    const timer = roomTimers?.get(seatId);
    if (timer) {
      clearTimeout(timer);
      roomTimers.delete(seatId);
      if (roomTimers.size === 0) disconnectTimers.delete(roomCode);
    }
  }

  function scheduleBotTakeover(io, roomCode, game, seatId) {
    // Only for in-game human seats. Lobby leaves free the seat immediately.
    if (game.phase === PHASE.LOBBY) return;
    const seat = game.players.find(p => p.id === seatId && p.type === "human");
    if (!seat) return;

    cancelBotTakeover(roomCode, seatId);
    const timer = setTimeout(() => {
      const roomTimers = disconnectTimers.get(roomCode);
      if (roomTimers) {
        roomTimers.delete(seatId);
        if (roomTimers.size === 0) disconnectTimers.delete(roomCode);
      }
      const g = getRoom(roomCode);
      // GAME_END is allowed: a disconnected human in GAME_END blocks the
      // new-game vote forever (allHumansReady requires every human). Converting
      // to bot removes them from humanSeats, unblocking the vote. Bots are
      // auto-ready so they never block.
      if (!g || g.phase === PHASE.LOBBY) return;
      const s = g.players.find(p => p.id === seatId);
      // Only convert if still human and still disconnected.
      if (!s || s.type !== "human" || s.connected) return;
      const takenOverSocketId = s.socketId || null; // capture before conversion clears it
      if (convertHumanToBot(g, seatId)) {
        // Normally a no-op here (this path follows a disconnect), but kept for
        // completeness so every conversion notifies the affected socket.
        if (takenOverSocketId) {
          io.to(takenOverSocketId).emit("seat_taken_over", { code: roomCode, seatId, reason: "reconnect_grace" });
        }
        syncTurnTimer(io, roomCode, g);
        emitRoom(io, roomCode, g);
        runBotsIfNeeded(io, roomCode).catch(() => {});
      }
    }, RECONNECT_GRACE_MS);
    timer.unref?.();

    let roomTimers = disconnectTimers.get(roomCode);
    if (!roomTimers) { roomTimers = new Map(); disconnectTimers.set(roomCode, roomTimers); }
    roomTimers.set(seatId, timer);
  }

  // Emit with the turn timer reconciled first, so clients always receive the
  // current turnEndsAt together with the state that caused it.
  function emitRoomSynced(io, roomCode, game) {
    syncTurnTimer(io, roomCode, game);
    emitRoom(io, roomCode, game);
  }

  return {
    turnTimers,
    flipFallbackTimers,
    disconnectTimers,
    isFlipPending,
    setFlipGateForTests,
    initFlipGate,
    clearTurnTimer,
    clearFlipFallback,
    cleanupRoomTimers,
    syncFlipFallback,
    syncTurnTimer,
    onTurnTimeout,
    cancelBotTakeover,
    scheduleBotTakeover,
    emitRoomSynced,
  };
}
