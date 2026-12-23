import { customAlphabet } from "nanoid";
import { createEmptyGame, addHuman, addBot, removePlayer, reconnectHuman } from "../engine/gameEngine.js";

const rooms = new Map();

// Room codes: 6 chars from an unambiguous alphabet (no O/0, I/1) — easy to
// dictate over the phone, ~1 billion combinations, backed by rate limiting.
const makeRoomCode = customAlphabet("ABCDEFGHJKMNPQRSTUVWXYZ23456789", 6);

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

export function createRoom(socketId, name) {
  const code = makeRoomCode();
  const game = createEmptyGame(code);
  touchRoom(game);
  rooms.set(code, game);
  const seat = addHuman(game, socketId, name);
  return { code, game, seat, seatToken: seat.seatToken };
}

export function joinRoom(code, socketId, name) {
  const game = rooms.get(code?.toUpperCase());
  if (!game) throw new Error("Room not found");
  touchRoom(game);
  const seat = addHuman(game, socketId, name);
  return { code: game.roomCode, game, seat, seatToken: seat.seatToken };
}

export function reconnectRoom(code, seatId, seatToken, socketId) {
  const game = rooms.get(code?.toUpperCase());
  if (!game) throw new Error("Room not found");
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
  if (!game) throw new Error("Room not found");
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
  return [...rooms.values()].map(g => ({
    code: g.roomCode,
    players: g.players.filter(p => p.type !== "empty").length,
    phase: g.phase,
  }));
}
