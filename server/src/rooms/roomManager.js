import { customAlphabet } from "nanoid";
import { createEmptyGame, addHuman, addBot, removePlayer, reconnectHuman } from "../engine/gameEngine.js";
import { registerCleanupTask } from "../cleanup.js";
import { ROUNDS } from "../../../shared/constants.js";

const rooms = new Map();

// Room codes: 6 chars from an unambiguous alphabet (no O/0, I/1) — easy to
// dictate over the phone, ~1 billion combinations, backed by rate limiting.
const makeRoomCode = customAlphabet("ABCDEFGHJKMNPQRSTUVWXYZ23456789", 6);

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
export function sweepInactiveRooms() {
  const now = Date.now();
  for (const [code, game] of rooms) {
    const idle = now - (game.lastActivity || 0);
    const empty = !hasConnectedHumans(game);
    if (idle > ROOM_TTL_MS || (empty && idle > EMPTY_ROOM_TTL_MS)) {
      rooms.delete(code);
      console.log(`[rooms] reaped inactive room ${code} (idle ${Math.round(idle / 60000)}min, empty=${empty})`);
    }
  }
}
registerCleanupTask("room-sweep", sweepInactiveRooms, CLEANUP_INTERVAL_MS);

export function createRoom(socketId, name, password = "") {
  const code = makeRoomCode();
  const game = createEmptyGame(code);
  game.password = String(password || "");
  game.inviteToken = makeInviteToken();
  touchRoom(game);
  rooms.set(code, game);
  const seat = addHuman(game, socketId, name);
  return { code, game, seat, seatToken: seat.seatToken };
}

export function joinRoom(code, socketId, name, { password = "", inviteToken = "", preferSeatId = null } = {}) {
  const game = rooms.get(code?.toUpperCase());
  if (!game) throw new Error("Sala não encontrada");
  // Password gate: a room with a password admits someone only with the correct
  // password or a valid invite token (the invite link). The room code alone
  // never suffices — codes are public in the room list, so a code-only bypass
  // would make the password meaningless.
  if (game.password) {
    const tokenOk = !!inviteToken && inviteToken === game.inviteToken;
    const passwordOk = !!password && password === game.password;
    if (!tokenOk && !passwordOk) {
      throw new Error(password ? "Password errada" : "Sala protegida por password");
    }
  }
  touchRoom(game);
  const seat = addHuman(game, socketId, name, preferSeatId);
  return { code: game.roomCode, game, seat, seatToken: seat.seatToken };
}

export function reconnectRoom(code, seatId, seatToken, socketId) {
  const game = rooms.get(code?.toUpperCase());
  if (!game) throw new Error("Sala não encontrada");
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
  if (!game) throw new Error("Sala não encontrada");
  if (game.password && password !== game.password) {
    throw new Error(password ? "Password errada" : "Sala protegida por password");
  }
  // A socket that already has a seat cannot spectate the same room.
  const hasSeat = game.players.some(p => p.socketId === socketId);
  if (hasSeat) throw new Error("Já estás a jogar nesta sala");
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
  if (!game) throw new Error("Sala não encontrada");
  return addBot(game);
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
      if (g.phase === "lobby") return hasConnectedHumans(g);
      return true;
    })
    .map(g => ({
      code: g.roomCode,
      host: (g.players.find(p => p.type === "human") || {}).name || "",
      players: g.players.filter(p => p.type !== "empty").length,
      maxPlayers: g.players.length,
      hasPassword: !!g.password,
      phase: g.phase,
      botCount: g.players.filter(p => p.type === "bot").length,
      humanCount: g.players.filter(p => p.type === "human").length,
      roundLabel: g.phase !== "lobby" ? (ROUNDS[g.roundIndex]?.shortPT || null) : null,
      spectatorCount: g.spectators?.size || 0,
    }));
}
