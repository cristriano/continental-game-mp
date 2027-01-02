import { customAlphabet } from "nanoid";
import { randomInt } from "node:crypto";
import { createEmptyGame, addHuman, addBot, removePlayer, reconnectHuman } from "../engine/gameEngine.js";
import { registerCleanupTask } from "../cleanup.js";
import { GameError, ERR } from "../errors.js";
import { hashPassword, verifyPassword, safeEqual } from "../security.js";
import { ROUNDS, PHASE } from "../../../shared/constants.js";

const rooms = new Map();

// Room codes: 6 chars from an unambiguous alphabet (no O/0, I/1) — easy to
// dictate over the phone, ~1 billion combinations, backed by rate limiting.
const makeRoomCode = customAlphabet("ABCDEFGHJKMNPQRSTUVWXYZ23456789", 6);

// B8: code generation must verify collisions — rooms.set(code, game) used to
// overwrite an existing room silently. The generator is injectable so tests
// can force collisions deterministically.
let codeGenerator = makeRoomCode;
const MAX_CODE_ATTEMPTS = 25;

export function __setRoomCodeGeneratorForTests(gen) {
  codeGenerator = typeof gen === "function" ? gen : makeRoomCode;
}

function generateUniqueRoomCode() {
  for (let i = 0; i < MAX_CODE_ATTEMPTS; i++) {
    const code = codeGenerator();
    if (!rooms.has(code)) return code;
  }
  throw new Error("Não foi possível gerar um código de sala livre — tenta novamente");
}

// Invite tokens: secret, generated per room at creation. The invite link
// carries code + token; joining with a valid token bypasses the room
// password. The token is never exposed in the public room list.
const makeInviteToken = customAlphabet("ABCDEFGHJKMNPQRSTUVWXYZ23456789abcdefghjkmnpqrstuvwxyz", 12);

// Room lifecycle: rooms are expensive (game state + history) and the process is
// long-lived, so inactive rooms must be reaped or the Map grows forever.
const ROOM_TTL_MS = 3 * 60 * 60 * 1000;       // 3h without any activity
const EMPTY_ROOM_TTL_MS = 30 * 60 * 1000;     // 30min with no connected humans
const CLEANUP_INTERVAL_MS = 15 * 60 * 1000;   // sweep every 15min

function touchRoom(game) {
  game.lastActivity = Date.now();
}

function hasConnectedHumans(game) {
  return game.players.some(p => p.type === "human" && p.connected);
}

// Periodic sweep of stale rooms. Registered with the centralized startup
// cleanup registry (E10) instead of a module-level setInterval; server.js
// calls startCleanup() once at startup. unref()'d by the registry so it never
// keeps the process alive. Exported so tests can invoke the sweep directly.
// F10.2 (Fase 10, approved): single reap hook with replace semantics —
// production has exactly one io; tests re-register per fake io. Registered by
// registerGameSocket(io) in the socket layer (roomManager must NOT import the
// socket layer — that would create an import cycle).
let reapHook = null;
export function setOnRoomReaped(fn) {
  reapHook = typeof fn === "function" ? fn : null;
}

export function sweepInactiveRooms() {
  const now = Date.now();
  for (const [code, game] of rooms) {
    const idle = now - (game.lastActivity || 0);
    const empty = !hasConnectedHumans(game);
    if (idle > ROOM_TTL_MS || (empty && idle > EMPTY_ROOM_TTL_MS)) {
      // F10.2: notify the reap hook BEFORE deleting, so the socket layer can
      // clear the room's timer maps and make stale sockets leave the adapter
      // room (they would otherwise keep receiving a future same-code room).
      if (reapHook) reapHook(code);
      rooms.delete(code);
      console.log(`[rooms] reaped inactive room ${code} (idle ${Math.round(idle / 60000)}min, empty=${empty})`);
    }
  }
}

// F10.2 (E7 gate): the room-sweep registration moved OUT of import time into
// this explicit init, called by server.js before startCleanup(). Idempotent:
// registerCleanupTask dedupes by name and arms immediately if already started.
export function initRoomManagerModules() {
  registerCleanupTask("room-sweep", sweepInactiveRooms, CLEANUP_INTERVAL_MS);
}

export function createRoom(socketId, name, password = "") {
  const code = generateUniqueRoomCode();
  const game = createEmptyGame(code);
  // B3: passwords are stored only as a scrypt salt:hash — never plaintext.
  game.passwordHash = password ? hashPassword(String(password)) : "";
  game.inviteToken = makeInviteToken();
  // A14 (Phase 5): every room gets a crypto-random bot seed so production bot
  // trajectories are unpredictable across rooms; tests/simulations set
  // game.botSeed directly for full reproducibility. Server-side only (DTO
  // whitelist never exposes it).
  game.botSeed = randomInt(0, 2 ** 31);
  touchRoom(game);
  rooms.set(code, game);
  const seat = addHuman(game, socketId, name);
  return { code, game, seat, seatToken: seat.seatToken };
}

export function joinRoom(code, socketId, name, { password = "", inviteToken = "", preferSeatId = null } = {}) {
  const game = rooms.get(code?.toUpperCase());
  if (!game) throw new GameError(ERR.ROOM_NOT_FOUND, "Sala não encontrada");
  // Password gate: a room with a password admits someone only with the correct
  // password or a valid invite token (the invite link). The room code alone
  // never suffices — codes are public in the room list, so a code-only bypass
  // would make the password meaningless. B3: verify against the stored
  // salt:hash in constant time; B4: invite token compared in constant time.
  if (game.passwordHash) {
    const tokenOk = !!inviteToken && safeEqual(inviteToken, game.inviteToken);
    const passwordOk = !!password && verifyPassword(password, game.passwordHash);
    if (!tokenOk && !passwordOk) {
      throw new GameError(password ? ERR.WRONG_PASSWORD : ERR.PASSWORD_REQUIRED, password ? "Password errada" : "Sala protegida por password");
    }
  }
  touchRoom(game);
  const seat = addHuman(game, socketId, name, preferSeatId);
  return { code: game.roomCode, game, seat, seatToken: seat.seatToken };
}

export function reconnectRoom(code, seatId, seatToken, socketId) {
  const game = rooms.get(code?.toUpperCase());
  if (!game) throw new GameError(ERR.ROOM_NOT_FOUND, "Sala não encontrada");
  touchRoom(game);
  const seat = reconnectHuman(game, seatId, seatToken, socketId);
  return { code: game.roomCode, game, seat, seatToken: seat.seatToken };
}

export function getRoom(code, { touch = true } = {}) {
  const game = rooms.get(code?.toUpperCase());
  // PERFORMANCE/SECURITY: touch is optional. The action handler calls
  // getRoom BEFORE membership validation — with touch:true (default), anyone
  // who knows a room code could keep it alive forever by spamming invalid
  // actions (keep-alive abuse defeating the room sweeper). Callers that
  // validate first should pass { touch: false } and touch explicitly after.
  if (game && touch) touchRoom(game);
  return game;
}

// Exported so handlers can touch after validation instead of on read.
export function touchRoomByCode(code) {
  const game = rooms.get(code?.toUpperCase());
  if (game) touchRoom(game);
  return game;
}

export function spectateRoom(code, socketId, { password = "" } = {}) {
  const game = rooms.get(code?.toUpperCase());
  if (!game) throw new GameError(ERR.ROOM_NOT_FOUND, "Sala não encontrada");
  if (game.passwordHash && !(password && verifyPassword(password, game.passwordHash))) {
    throw new GameError(password ? ERR.WRONG_PASSWORD : ERR.PASSWORD_REQUIRED, password ? "Password errada" : "Sala protegida por password");
  }
  // A socket that already has a seat cannot spectate the same room.
  const hasSeat = game.players.some(p => p.socketId === socketId);
  if (hasSeat) throw new GameError(ERR.ALREADY_IN_ROOM, "Já estás a jogar nesta sala");
  touchRoom(game);
  if (!game.spectators) game.spectators = new Set();
  game.spectators.add(socketId);
  return { code: game.roomCode, game };
}

export function unspectateRoom(code, socketId) {
  const game = rooms.get(code?.toUpperCase());
  if (game?.spectators) {
    game.spectators.delete(socketId);
    touchRoom(game);
  }
  return game;
}

export function addBotToRoom(code) {
  const game = getRoom(code);
  if (!game) throw new GameError(ERR.ROOM_NOT_FOUND, "Sala não encontrada");
  return addBot(game);
}

// B5: invite token rotation. The old token stops working immediately and the
// new one is returned to the caller. The socket layer restricts this to seated
// humans of the room; tests cover new-token acceptance and old-token rejection.
export function rotateInviteToken(code) {
  const game = rooms.get(code?.toUpperCase());
  if (!game) throw new GameError(ERR.ROOM_NOT_FOUND, "Sala não encontrada");
  game.inviteToken = makeInviteToken();
  touchRoom(game);
  return game.inviteToken;
}

export function handleDisconnect(socketId) {
  const changed = [];
  for (const game of rooms.values()) {
    const seat = game.players.find(p => p.socketId === socketId && p.type === "human");
    const wasSpectating = game.spectators?.has(socketId);
    if (wasSpectating) game.spectators.delete(socketId);
    if (removePlayer(game, socketId) || wasSpectating) {
      touchRoom(game);
      changed.push({ game, seatId: seat?.id || null });
    }
  }
  return changed;
}

export function listRooms() {
  // Public list for the homepage. Two kinds of rooms are listed:
  // - Lobby rooms with at least one CONNECTED human (open for new joiners).
  // - In-game rooms with at least one human seat (connected or disconnected)
  //   so absent players can find their room to rejoin, and new players can
  //   see rooms where a bot seat can be replaced. Rooms where every seat is
  //   empty or bot-only are noise and stay hidden.
  // Never exposes the password or the invite token.
  return [...rooms.values()]
    .filter(g => {
      const hasHuman = g.players.some(p => p.type === "human");
      if (!hasHuman) return false;
      if (g.phase === PHASE.LOBBY) return hasConnectedHumans(g);
      return true;
    })
    .map(g => ({
      code: g.roomCode,
      host: (g.players.find(p => p.type === "human") || {}).name || "",
      players: g.players.filter(p => p.type !== "empty").length,
      maxPlayers: g.players.length,
      hasPassword: !!g.passwordHash,
      phase: g.phase,
      botCount: g.players.filter(p => p.type === "bot").length,
      humanCount: g.players.filter(p => p.type === "human").length,
      roundLabel: g.phase !== PHASE.LOBBY ? (ROUNDS[g.roundIndex]?.shortPT || null) : null,
      spectatorCount: g.spectators?.size || 0,
    }));
}
