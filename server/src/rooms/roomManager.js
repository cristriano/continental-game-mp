import { customAlphabet } from "nanoid";
import { createEmptyGame, addHuman, addBot, removePlayer, reconnectHuman } from "../engine/gameEngine.js";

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

// Periodic sweep of stale rooms. unref() so it never keeps the process alive.
setInterval(() => {
  const now = Date.now();
  for (const [code, game] of rooms) {
    const idle = now - (game.lastActivity || 0);
    const empty = !hasConnectedHumans(game);
    if (idle > ROOM_TTL_MS || (empty && idle > EMPTY_ROOM_TTL_MS)) {
      rooms.delete(code);
      console.log(`[rooms] reaped inactive room ${code} (idle ${Math.round(idle / 60000)}min, empty=${empty})`);
    }
  }
}, CLEANUP_INTERVAL_MS).unref();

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

export function joinRoom(code, socketId, name, { password = "", inviteToken = "" } = {}) {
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
  const seat = addHuman(game, socketId, name);
  return { code: game.roomCode, game, seat, seatToken: seat.seatToken };
}

export function reconnectRoom(code, seatId, seatToken, socketId) {
  const game = rooms.get(code?.toUpperCase());
  if (!game) throw new Error("Sala não encontrada");
  touchRoom(game);
  const seat = reconnectHuman(game, seatId, seatToken, socketId);
  return { code: game.roomCode, game, seat, seatToken: seat.seatToken };
}

export function getRoom(code) {
  const game = rooms.get(code?.toUpperCase());
  if (game) touchRoom(game);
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
    if (removePlayer(game, socketId)) {
      touchRoom(game);
      changed.push(game);
    }
  }
  return changed;
}

export function listRooms() {
  // Public list for the homepage: lobby rooms with at least one CONNECTED
  // human (a room whose everyone disconnected — e.g. a test client or a
  // closed browser — is noise in the list; it stays in memory for reconnects
  // and is reaped by the sweeper). Full rooms are included so the UI can show
  // them as "cheia". Never exposes the password or the invite token.
  return [...rooms.values()]
    .filter(g => g.phase === "lobby" && hasConnectedHumans(g))
    .map(g => ({
      code: g.roomCode,
      host: (g.players.find(p => p.type === "human") || {}).name || "",
      players: g.players.filter(p => p.type !== "empty").length,
      maxPlayers: g.players.length,
      hasPassword: !!g.password,
    }));
}
