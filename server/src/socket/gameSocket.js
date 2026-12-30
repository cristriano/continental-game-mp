import {
  createRoom,
  joinRoom,
  getRoom,
  addBotToRoom,
  handleDisconnect,
  reconnectRoom,
  spectateRoom,
  unspectateRoom,
  touchRoomByCode,
  rotateInviteToken,
} from "../rooms/roomManager.js";

import {
  publicGameStateFor,
  requestStartGame,
  drawDeck,
  drawDiscard,
  discardCard,
  meldCards,
  addToMeld,
  reorderHand,
  nextRound,
  playBotTurn,
  playBotContraDecision,
  buyContra,
  passContra,
  autoPlayTurn,
  addToMeldMany,
  removePlayer,
  getContraMode,
  convertHumanToBot,
  normalizeActiveSeatPhase,
  clearOpeningFlipPending,
  setOpeningFlipGateEnabled,
  setBotDifficulty,
  logEvent,
} from "../engine/gameEngine.js";

import { botStepDelayMs } from "../engine/botRng.js";

import { PHASE, TURN_TIMEOUT_MS, CONTRA_DECISION_MS, FLIP_TIMING } from "../../../shared/constants.js";
import { registerCleanupTask } from "../cleanup.js";
import { GameError, ERR, ackError } from "../errors.js";
import {
  validateActionPayload,
  validateName,
  validateRoomCode,
  validatePassword,
  validateToken,
} from "../payloads.js";

// Turn timer. Each decision window (draw, discard, and each contra decision)
// gets up to TURN_TIMEOUT ms and is broadcast as turnEndsAt so every client
// can show a countdown ring on the active player's seat. On expiry of a human
// window the engine auto-plays that action so an idle or disconnected player
// never deadlocks the table; on the 3rd CONSECUTIVE expiry of the same human
// the seat is converted to a bot instead (C7 — see onTurnTimeout).
// TURN_TIMEOUT_MS env overrides the default for tests.
const TURN_TIMEOUT = Number(process.env.TURN_TIMEOUT_MS) || TURN_TIMEOUT_MS;
const turnTimers = new Map(); // roomCode -> { turn, phase, deadline, timer }

function clearTurnTimer(roomCode) {
  const entry = turnTimers.get(roomCode);
  if (entry?.timer) clearTimeout(entry.timer);
  turnTimers.delete(roomCode);
}

// A5 flip gate (Phase 4 bug fix, user-approved option A): while the round-0
// King-of-Hearts flip animation is pending on the clients, the game must NOT
// progress — no turn timers, no bot runs, no game actions. The gate clears
// when every connected human seat acknowledges the animation finish
// (opening_flip_done) or when the fallback timeout fires (disconnected or
// backgrounded clients must never deadlock the room).
// FLIP_GATE_ENABLED=0 disables the gate (local E2E workflows); production
// default is enabled. setFlipGateForTests scopes the flag per test process.
const FLIP_GATE_ENABLED = process.env.FLIP_GATE_ENABLED !== "0";
// Keep the engine in sync: with the gate disabled, dealRound must not record
// a pending flip (nothing would clear it and clients would suppress turn UI).
setOpeningFlipGateEnabled(FLIP_GATE_ENABLED);
let flipGateForTests = true;
export function setFlipGateForTests(enabled) {
  flipGateForTests = !!enabled;
  setOpeningFlipGateEnabled(FLIP_GATE_ENABLED && flipGateForTests);
}
const isFlipPending = (game) => FLIP_GATE_ENABLED && flipGateForTests && !!game.openingFlipPending;

// Fallback timeout for the flip gate. The delay mirrors the client animation
// pacing (shared FLIP_TIMING — single source of truth) plus a margin; env
// FLIP_FALLBACK_MARGIN_MS overrides the margin for tests.
const FLIP_FALLBACK_MARGIN_MS = Number(process.env.FLIP_FALLBACK_MARGIN_MS) || 15000;
const flipFallbackTimers = new Map(); // roomCode -> timeout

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
     game.phase === PHASE.CONTRA || game.phase === PHASE.BOT);
  const armAutoPlay = current?.type === "human" &&
    (game.phase === PHASE.DRAW || game.phase === PHASE.DISCARD || game.phase === PHASE.CONTRA);
  const prev = turnTimers.get(roomCode);

  // Tap mode shortens only the contra decision windows (CONTRA_DECISION_MS);
  // every other window (draw, discard) keeps TURN_TIMEOUT.
  const windowMs = game.phase === PHASE.CONTRA && getContraMode() === "tap"
    ? CONTRA_DECISION_MS
    : TURN_TIMEOUT;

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

// Reconnect grace period: when a human disconnects or leaves mid-game, their
// seat is held for RECONNECT_GRACE_MS. If they don't return in time, the seat
// is converted to a bot so the game can continue. The original player can
// still reclaim the seat later via reconnectHuman (the seatToken is kept on
// the bot-converted seat). RECONNECT_GRACE_MS env overrides for tests.
const RECONNECT_GRACE_MS = Number(process.env.RECONNECT_GRACE_MS) || 2 * 60 * 1000;
const disconnectTimers = new Map(); // roomCode -> Map(seatId -> timeout)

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

// B1: client IP for rate limiting. The old key was socket.id, which is
// contornável by simply reconnecting (new socket id, same abuser). Behind the
// Render proxy the original client IP arrives in X-Forwarded-For; we take the
// FIRST entry (as set by the proxy) and fall back to the socket address.
// Documented assumption: Render overwrites X-Forwarded-For with the real
// client IP. If the service is ever exposed without the proxy, clients could
// spoof the header — re-evaluate the trust model before that happens.
function clientIp(socket) {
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
const RL_CREATE = Number(process.env.RATE_LIMIT_CREATE_PER_MIN) || 5;
const RL_JOIN = Number(process.env.RATE_LIMIT_JOIN_PER_MIN) || 15;
const RL_RECONNECT = Number(process.env.RATE_LIMIT_RECONNECT_PER_MIN) || 10;
const RL_BOT = Number(process.env.RATE_LIMIT_BOT_PER_MIN) || 10;
const RL_SPECTATE = Number(process.env.RATE_LIMIT_SPECTATE_PER_MIN) || 15;
const RL_INVITE = Number(process.env.RATE_LIMIT_INVITE_PER_MIN) || 10;
const rateBuckets = new Map();
function rateLimit(key, max, windowMs) {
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
// centralized startup cleanup registry (E10) instead of a module-level
// setInterval; server.js calls startCleanup() once at startup.
function cleanupRateBuckets() {
  const now = Date.now();
  for (const [key, bucket] of rateBuckets) {
    if (now - bucket.windowStart > 10 * 60 * 1000) rateBuckets.delete(key);
  }
}
registerCleanupTask("rate-bucket-cleanup", cleanupRateBuckets, 60 * 1000);

function emitRoom(io, roomCode, game) {
  const sockets = io.sockets.adapter.rooms.get(roomCode) || new Set();
  const spectators = game.spectators || new Set();
  for (const socketId of sockets) {
    const isSpectator = spectators.has(socketId);
    io.to(socketId).emit("game_state", publicGameStateFor(game, socketId, { spectator: isSpectator }));
  }
}

// Emit with the turn timer reconciled first, so clients always receive the
// current turnEndsAt together with the state that caused it.
function emitRoomSynced(io, roomCode, game) {
  syncTurnTimer(io, roomCode, game);
  emitRoom(io, roomCode, game);
}

// A socket must belong to at most ONE game room. create/join/reconnect used to
// socket.join() the new room without leaving the previous one, so a player who
// left room A (the client "Sair" is local-only) and joined room B kept
// receiving game_state from BOTH rooms; the client displayed whichever arrived
// last and then sent actions for room B against room A's state — surfacing as
// intermittent "Invalid phase" / "Invalid card order" rejections. Leaving marks
// the seat disconnected in the old room (same semantics as a disconnect) and
// returns the changed games so callers can emit + resume bots there.
function leaveOtherRooms(socket, exceptCode) {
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

function emitDepartedRooms(io, changed) {
  for (const { game, seatId } of changed) {
    emitRoomSynced(io, game.roomCode, game);
    if (seatId) scheduleBotTakeover(io, game.roomCode, game, seatId);
    runBotsIfNeeded(io, game.roomCode).catch(() => {});
  }
}

async function runBotsIfNeeded(io, roomCode) {
  const game = getRoom(roomCode);
  if (!game || game.botRunning) return;
  if (isFlipPending(game)) return; // A5 flip gate: bots never play during the flip animation
  game.botRunning = true;
  try {
    let safety = 0;
    while (safety++ < 30) {
      const current = game.players.find(p => p.id === game.turn);
      if (!current || current.type !== "bot") break;
      if (![PHASE.BOT, PHASE.DRAW, PHASE.DISCARD, PHASE.CONTRA].includes(game.phase)) break;
      const expectedTurn = game.turn;
      const expectedPhase = game.phase;
      // A11 (Phase 5, approved): BOT_DELAY_MS env overrides everything in
      // tests; production uses the per-level jitter ranges (Easy 300-700 ms,
      // Medium 500-1000 ms, Hard 700-1400 ms, contract-opening window at the
      // top of the range) drawn from the game's seeded timing stream.
      const envDelay = Number(process.env.BOT_DELAY_MS);
      const delay = Number.isFinite(envDelay) && envDelay > 0
        ? envDelay
        : botStepDelayMs(game, current, game.phase);
      await new Promise(resolve => setTimeout(resolve, delay));
      // C8: revalidate after the await. A concurrent human action (seat
      // claim, reconnect reclaim) or a room reap/swap may have changed the
      // state while we waited — never play a stale move or emit a dead game.
      const fresh = getRoom(roomCode, { touch: false });
      if (fresh !== game) break; // room reaped or replaced under the same code
      if (isFlipPending(game)) break; // A5 flip gate: a round-0 deal may have started while we slept
      if (game.turn !== expectedTurn || game.phase !== expectedPhase) continue; // state moved on — re-evaluate
      const stillCurrent = game.players.find(p => p.id === expectedTurn);
      if (!stillCurrent || stillCurrent.type !== "bot") continue; // seat changed hands — re-evaluate
      if (game.phase === PHASE.CONTRA) playBotContraDecision(game, stillCurrent.id);
      else playBotTurn(game, stillCurrent.id);
      syncTurnTimer(io, roomCode, game);
      emitRoom(io, roomCode, game);
    }
  } catch (e) {
    // SECURITY/ROBUSTNESS: a throwing bot move must never produce an unhandled
    // promise rejection — Node >=15 defaults to process exit, dropping every
    // connected room. Log and swallow; the turn timer will auto-play or the
    // room will be reaped.
    console.error(`[bots] error in room ${roomCode}: ${e.message}`);
  } finally {
    game.botRunning = false;
  }
}

export function registerGameSocket(io) {
  io.on("connection", socket => {
    const ip = () => clientIp(socket);

    socket.on("create_room", ({ name, password } = {}, ack) => {
      try {
        if (!rateLimit(`create:${ip()}`, RL_CREATE, 60_000)) throw new GameError(ERR.RATE_LIMITED, "Demasiadas salas criadas — abranda um pouco");
        validateName(name);
        validatePassword(password);
        const { code, game, seat, seatToken } = createRoom(socket.id, name, password);
        const departed = leaveOtherRooms(socket, code);
        socket.join(code);
        ack?.({ ok:true, code, seatId: seat.id, seatToken });
        emitRoomSynced(io, code, game);
        emitDepartedRooms(io, departed);
      } catch (e) {
        ack?.(ackError(e));
      }
    });

    socket.on("join_room", ({ code, name, password, inviteToken, preferSeatId } = {}, ack) => {
      try {
        if (!rateLimit(`join:${ip()}`, RL_JOIN, 60_000)) throw new GameError(ERR.RATE_LIMITED, "Demasiadas tentativas de entrada — abranda um pouco");
        validateRoomCode(code);
        validateName(name);
        validatePassword(password);
        validateToken(inviteToken, "Token de convite");
        const { game, seat, seatToken } = joinRoom(code, socket.id, name, { password, inviteToken, preferSeatId });
        // Critical: leaveOtherRooms skips the target room (exceptCode), so a
        // spectator claiming a seat in the SAME room they are spectating would
        // stay in game.spectators forever — the server kept sending spectator
        // state and the client never transitioned to player mode. Remove the
        // socket from spectators explicitly on any successful join.
        if (game.spectators?.has(socket.id)) game.spectators.delete(socket.id);
        cancelBotTakeover(game.roomCode, seat.id);
        // C7: a human taking over a seat (bot claim or name-takeover) starts
        // with a fresh timeout-failure count for that seat.
        if (game.turnTimeoutStrikes) delete game.turnTimeoutStrikes[seat.id];
        // Phase 3 deadlock fix: claiming the seat whose turn is in progress
        // during a PHASE.BOT window normalizes the phase so the human gets a
        // fresh draw window instead of a deadlocked table.
        normalizeActiveSeatPhase(game);
        const departed = leaveOtherRooms(socket, game.roomCode);
        socket.join(game.roomCode);
        ack?.({ ok:true, code: game.roomCode, seatId: seat.id, seatToken });
        emitRoomSynced(io, game.roomCode, game);
        emitDepartedRooms(io, departed);
      } catch (e) {
        ack?.(ackError(e));
      }
    });

    socket.on("reconnect_room", ({ code, seatId, seatToken } = {}, ack) => {
      try {
        // B2: reconnect had no rate limit equivalent to join — brute-forcing
        // seatTokens was unthrottled. Now limited per client IP.
        if (!rateLimit(`reconnect:${ip()}`, RL_RECONNECT, 60_000)) throw new GameError(ERR.RATE_LIMITED, "Demasiadas tentativas de reconexão — abranda um pouco");
        validateRoomCode(code);
        validateToken(seatToken, "Token de lugar");
        const { game, seat } = reconnectRoom(code, seatId, seatToken, socket.id);
        if (game.spectators?.has(socket.id)) game.spectators.delete(socket.id);
        cancelBotTakeover(game.roomCode, seat.id);
        // C7: a successful reconnect shows the player is present — fresh
        // timeout-failure count for that seat.
        if (game.turnTimeoutStrikes) delete game.turnTimeoutStrikes[seat.id];
        // Phase 3 deadlock fix: reclaiming the seat whose turn is in progress
        // during a PHASE.BOT window (same normalization as join_room).
        normalizeActiveSeatPhase(game);
        const departed = leaveOtherRooms(socket, game.roomCode);
        socket.join(game.roomCode);
        ack?.({ ok:true, code: game.roomCode, seatId: seat.id, seatToken: seat.seatToken });
        emitRoomSynced(io, game.roomCode, game);
        emitDepartedRooms(io, departed);
        runBotsIfNeeded(io, game.roomCode).catch(() => {});
      } catch (e) {
        ack?.(ackError(e));
      }
    });

    socket.on("leave_room", ({ code } = {}, ack) => {
      try {
        const game = getRoom(code);
        if (game) {
          const seat = game.players.find(p => p.socketId === socket.id && p.type === "human");
          socket.leave(game.roomCode);
          if (removePlayer(game, socket.id, { freeSeat: true })) {
            ack?.({ ok: true });
            emitRoomSynced(io, game.roomCode, game);
            if (seat) scheduleBotTakeover(io, game.roomCode, game, seat.id);
            runBotsIfNeeded(io, game.roomCode).catch(() => {});
            return;
          }
        } else if (code) {
          socket.leave(String(code).toUpperCase());
        }
        ack?.({ ok: true });
      } catch (e) {
        ack?.(ackError(e));
      }
    });

    socket.on("spectate_room", ({ code, password } = {}, ack) => {
      try {
        if (!rateLimit(`spectate:${ip()}`, RL_SPECTATE, 60_000)) throw new GameError(ERR.RATE_LIMITED, "Demasiadas tentativas — abranda um pouco");
        validateRoomCode(code);
        validatePassword(password);
        const { game } = spectateRoom(code, socket.id, { password });
        const departed = leaveOtherRooms(socket, game.roomCode);
        socket.join(game.roomCode);
        ack?.({ ok:true, code: game.roomCode });
        emitRoomSynced(io, game.roomCode, game);
        emitDepartedRooms(io, departed);
      } catch (e) {
        ack?.(ackError(e));
      }
    });

    socket.on("unspectate_room", ({ code } = {}, ack) => {
      try {
        const game = unspectateRoom(code, socket.id);
        if (game) {
          socket.leave(game.roomCode);
          emitRoomSynced(io, game.roomCode, game);
        }
        ack?.({ ok: true });
      } catch (e) {
        ack?.(ackError(e));
      }
    });

    socket.on("add_bot", ({ code } = {}, ack) => {
      try {
        if (!rateLimit(`bot:${ip()}`, RL_BOT, 60_000)) throw new GameError(ERR.RATE_LIMITED, "Demasiados bots adicionados — abranda um pouco");
        validateRoomCode(code);
        const game = getRoom(code);
        if (!game) throw new GameError(ERR.ROOM_NOT_FOUND, "Sala não encontrada");
        const player = game.players.find(p => p.socketId === socket.id);
        if (!player) throw new GameError(ERR.NOT_IN_ROOM, "Jogador não está na sala");
        if (game.phase !== PHASE.LOBBY) throw new GameError(ERR.INVALID_PHASE, "Só podes adicionar bots antes de o jogo começar");
        addBotToRoom(code);
        ack?.({ ok:true });
        emitRoomSynced(io, game.roomCode, game);
      } catch (e) {
        ack?.(ackError(e));
      }
    });

    // G3 (Phase 5, approved): lobby selector for the room's bot difficulty.
    // One level for all bots of the room, persisted on the room state and
    // broadcast in the DTO (botDifficulty). Same rate bucket as add_bot.
    socket.on("set_bot_difficulty", ({ code, level } = {}, ack) => {
      try {
        if (!rateLimit(`bot:${ip()}`, RL_BOT, 60_000)) throw new GameError(ERR.RATE_LIMITED, "Demasiadas mudanças de dificuldade — abranda um pouco");
        validateRoomCode(code);
        const game = getRoom(code);
        if (!game) throw new GameError(ERR.ROOM_NOT_FOUND, "Sala não encontrada");
        const player = game.players.find(p => p.socketId === socket.id);
        if (!player) throw new GameError(ERR.NOT_IN_ROOM, "Jogador não está na sala");
        setBotDifficulty(game, player.id, level);
        ack?.({ ok:true, level: game.botDifficulty });
        emitRoomSynced(io, game.roomCode, game);
      } catch (e) {
        ack?.(ackError(e));
      }
    });

    // B5: invite token rotation. Seated humans only; the old token stops
    // working immediately and the new one is returned in the ack (and pushed
    // to seated players via the state emit). No client UI yet — a visual
    // trigger requires a preview and explicit approval.
    socket.on("rotate_invite", ({ code } = {}, ack) => {
      try {
        if (!rateLimit(`invite:${ip()}`, RL_INVITE, 60_000)) throw new GameError(ERR.RATE_LIMITED, "Demasiadas rotações de convite — abranda um pouco");
        validateRoomCode(code);
        const game = getRoom(code, { touch: false });
        if (!game) throw new GameError(ERR.ROOM_NOT_FOUND, "Sala não encontrada");
        const player = game.players.find(p => p.socketId === socket.id && p.type === "human");
        if (!player) throw new GameError(ERR.NOT_IN_ROOM, "Jogador não está na sala");
        const inviteToken = rotateInviteToken(game.roomCode);
        ack?.({ ok:true, code: game.roomCode, inviteToken });
        emitRoomSynced(io, game.roomCode, game);
      } catch (e) {
        ack?.(ackError(e));
      }
    });

    socket.on("start_game", async ({ code } = {}, ack) => {
      try {
        validateRoomCode(code);
        const game = getRoom(code);
        if (!game) throw new GameError(ERR.ROOM_NOT_FOUND, "Sala não encontrada");
        const player = game.players.find(p => p.socketId === socket.id);
        if (!player) throw new GameError(ERR.NOT_IN_ROOM, "Jogador não está na sala");
        requestStartGame(game, player.id);
        ack?.({ ok:true });
        emitRoomSynced(io, code, game);
        await runBotsIfNeeded(io, code);
      } catch (e) {
        ack?.(ackError(e));
      }
    });

    // A5 flip gate (Phase 4 bug fix, approved option A): the client emits this
    // when the opening-flip animation finishes. The game starts once EVERY
    // connected human seat has acknowledged; the fallback timeout in
    // syncFlipFallback covers disconnected or backgrounded clients.
    socket.on("opening_flip_done", async ({ code, flipId } = {}, ack) => {
      try {
        validateRoomCode(code);
        const game = getRoom(code);
        if (!game) throw new GameError(ERR.ROOM_NOT_FOUND, "Sala não encontrada");
        const player = game.players.find(p => p.socketId === socket.id && p.type === "human");
        if (!player) throw new GameError(ERR.NOT_IN_ROOM, "Jogador não está na sala");
        if (!isFlipPending(game)) throw new GameError(ERR.INVALID_PHASE, "O flip inicial já terminou");
        if (game.openingFlip?.id !== flipId) throw new GameError(ERR.INVALID_CARDS, "Flip inválido");
        game.flipAcks[player.id] = true;
        const connectedHumans = game.players.filter(p => p.type === "human" && p.connected);
        const allAcked = connectedHumans.length > 0 && connectedHumans.every(p => game.flipAcks[p.id]);
        ack?.({ ok: true, pending: !allAcked });
        if (allAcked) {
          clearFlipFallback(game.roomCode);
          clearOpeningFlipPending(game);
          logEvent(game, "Flip inicial concluído — o jogo começa.", { type: "opening_flip_done" });
          emitRoomSynced(io, game.roomCode, game);
          await runBotsIfNeeded(io, game.roomCode);
        }
      } catch (e) {
        ack?.(ackError(e));
      }
    });

    socket.on("action", async ({ code, type, payload } = {}, ack) => {
      let game;
      try {
        // PERFORMANCE/SECURITY: don't touch on read — touch only after the
        // player is validated. Prevents keep-alive abuse via invalid actions.
        game = getRoom(code, { touch: false });
        if (!game) throw new GameError(ERR.ROOM_NOT_FOUND, "Sala não encontrada");
        const player = game.players.find(p => p.socketId === socket.id);
        if (!player) {
          if (game.spectators?.has(socket.id)) throw new GameError(ERR.SPECTATOR_BLOCKED, "Spectadores não podem jogar");
          throw new GameError(ERR.NOT_IN_ROOM, "Jogador não está na sala");
        }
        touchRoomByCode(code);

        // A5 flip gate: no game actions while the round-0 flip animation is
        // pending — the game only starts after the flip finishes on clients.
        if (isFlipPending(game)) throw new GameError(ERR.FLIP_PENDING, "A aguardar o flip inicial — o jogo começa já.");

        // C1: validate the payload shape BEFORE the engine touches state, so
        // malformed payloads fail with a structured INVALID_PAYLOAD error.
        validateActionPayload(type, payload || {});

        // State mutations below are synchronous, so handlers never interleave
        // mid-mutation on Node's event loop. Turn/phase validation in the engine
        // (assertTurn) is the real guard against out-of-turn actions. The old
        // global `processingAction` flag was removed: it only caused spurious
        // rejections of legitimate actions while bots were playing, and its
        // reorderHand bypass was a corruption risk without real benefit.
        if (type === "drawDeck") drawDeck(game, player.id);
        else if (type === "drawDiscard") drawDiscard(game, player.id);
        else if (type === "discard") discardCard(game, player.id, payload.cardId);
        else if (type === "meld") meldCards(game, player.id, payload.cardIds);
        else if (type === "addToMeld") addToMeld(game, player.id, payload.cardId, payload.targetPlayerId, payload.groupIndex, payload.side);
        else if (type === "addToMeldMany") addToMeldMany(game, player.id, payload.cardIds, payload.targetPlayerId, payload.groupIndex);
        else if (type === "buyContra") buyContra(game, player.id);
        else if (type === "passContra") passContra(game, player.id);
        else if (type === "reorderHand") reorderHand(game, player.id, payload.cardIds);
        else if (type === "nextRound") nextRound(game, player.id);
        else throw new GameError(ERR.UNKNOWN_ACTION, "Ação desconhecida");

        // C7: a successful action by a human resets their consecutive
        // timeout-failure counter.
        if (player.type === "human" && game.turnTimeoutStrikes) delete game.turnTimeoutStrikes[player.id];

        ack?.({ ok:true });
        emitRoomSynced(io, code, game);
      } catch (e) {
        ack?.(ackError(e));
        return;
      }
      // Bot turns run only after the human action fully completed, and never
      // block other players' handlers.
      await runBotsIfNeeded(io, code);
    });

    socket.on("disconnect", () => {
      const changed = handleDisconnect(socket.id);
      for (const { game, seatId } of changed) {
        emitRoomSynced(io, game.roomCode, game);
        if (seatId) scheduleBotTakeover(io, game.roomCode, game, seatId);
      }
    });
  });
}
