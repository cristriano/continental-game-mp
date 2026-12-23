import {
  createRoom,
  joinRoom,
  getRoom,
  addBotToRoom,
  handleDisconnect,
  reconnectRoom,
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
} from "../engine/gameEngine.js";

// Simple in-memory rate limiter for abusable operations (room creation,
// joining, bot adding). Game actions are intentionally not limited here.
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
// Periodic cleanup so the map does not grow forever.
setInterval(() => {
  const now = Date.now();
  for (const [key, bucket] of rateBuckets) {
    if (now - bucket.windowStart > 10 * 60 * 1000) rateBuckets.delete(key);
  }
}, 60 * 1000).unref();

function emitRoom(io, roomCode, game) {
  const sockets = io.sockets.adapter.rooms.get(roomCode) || new Set();
  for (const socketId of sockets) {
    io.to(socketId).emit("game_state", publicGameStateFor(game, socketId));
  }
}

async function runBotsIfNeeded(io, roomCode) {
  const game = getRoom(roomCode);
  if (!game || game.botRunning) return;
  game.botRunning = true;
  try {
    let safety = 0;
    while (safety++ < 30) {
      const current = game.players.find(p => p.id === game.turn);
      if (!current || current.type !== "bot") break;
      if (!["bot","draw","discard","contra"].includes(game.phase)) break;
      // BOT_DELAY_MS lets tests speed bots up; production keeps the 650ms default.
      await new Promise(resolve => setTimeout(resolve, Number(process.env.BOT_DELAY_MS) || 650));
      if (game.phase === "contra") playBotContraDecision(game, current.id);
      else playBotTurn(game, current.id);
      emitRoom(io, roomCode, game);
    }
  } finally {
    game.botRunning = false;
  }
}

export function registerGameSocket(io) {
  io.on("connection", socket => {
    socket.on("create_room", ({ name } = {}, ack) => {
      try {
        if (!rateLimit(`create:${socket.id}`, 5, 60_000)) throw new Error("Too many rooms created, please slow down");
        const { code, game, seat, seatToken } = createRoom(socket.id, name);
        socket.join(code);
        ack?.({ ok:true, code, seatId: seat.id, seatToken });
        emitRoom(io, code, game);
      } catch (e) {
        ack?.({ ok:false, error:e.message });
      }
    });

    socket.on("join_room", ({ code, name } = {}, ack) => {
      try {
        if (!rateLimit(`join:${socket.id}`, 15, 60_000)) throw new Error("Too many join attempts, please slow down");
        const { game, seat, seatToken } = joinRoom(code, socket.id, name);
        socket.join(game.roomCode);
        ack?.({ ok:true, code: game.roomCode, seatId: seat.id, seatToken });
        emitRoom(io, game.roomCode, game);
      } catch (e) {
        ack?.({ ok:false, error:e.message });
      }
    });

    socket.on("reconnect_room", ({ code, seatId, seatToken } = {}, ack) => {
      try {
        const { game, seat } = reconnectRoom(code, seatId, seatToken, socket.id);
        socket.join(game.roomCode);
        ack?.({ ok:true, code: game.roomCode, seatId: seat.id, seatToken: seat.seatToken });
        emitRoom(io, game.roomCode, game);
        runBotsIfNeeded(io, game.roomCode);
      } catch (e) {
        ack?.({ ok:false, error:e.message });
      }
    });

    socket.on("add_bot", ({ code } = {}, ack) => {
      try {
        if (!rateLimit(`bot:${socket.id}`, 10, 60_000)) throw new Error("Too many bot additions, please slow down");
        const game = getRoom(code);
        if (!game) throw new Error("Room not found");
        const player = game.players.find(p => p.socketId === socket.id);
        if (!player) throw new Error("Player not in room");
        if (game.phase !== "lobby") throw new Error("Bots can only be added in the lobby");
        addBotToRoom(code);
        ack?.({ ok:true });
        emitRoom(io, game.roomCode, game);
      } catch (e) {
        ack?.({ ok:false, error:e.message });
      }
    });

    socket.on("start_game", async ({ code } = {}, ack) => {
      try {
        const game = getRoom(code);
        if (!game) throw new Error("Room not found");
        const player = game.players.find(p => p.socketId === socket.id);
        if (!player) throw new Error("Player not in room");
        requestStartGame(game, player.id);
        ack?.({ ok:true });
        emitRoom(io, code, game);
        await runBotsIfNeeded(io, code);
      } catch (e) {
        ack?.({ ok:false, error:e.message });
      }
    });

    socket.on("action", async ({ code, type, payload } = {}, ack) => {
      let game;
      try {
        game = getRoom(code);
        if (!game) throw new Error("Room not found");
        const player = game.players.find(p => p.socketId === socket.id);
        if (!player) throw new Error("Player not in room");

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
        else if (type === "buyContra") buyContra(game, player.id);
        else if (type === "passContra") passContra(game, player.id);
        else if (type === "reorderHand") reorderHand(game, player.id, payload.cardIds);
        else if (type === "nextRound") nextRound(game, player.id);
        else throw new Error("Unknown action");

        ack?.({ ok:true });
        emitRoom(io, code, game);
      } catch (e) {
        ack?.({ ok:false, error:e.message });
        return;
      }
      // Bot turns run only after the human action fully completed, and never
      // block other players' handlers.
      await runBotsIfNeeded(io, code);
    });

    socket.on("disconnect", () => {
      const changed = handleDisconnect(socket.id);
      for (const game of changed) emitRoom(io, game.roomCode, game);
    });
  });
}
