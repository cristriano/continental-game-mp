// E7 (Fase 6) — handlers domain: registerHandlers(io, ctx) with all socket
// event handlers. Rate limiting / room-leaving helpers come from shared.js
// (no cycles); timers and bots functions come through the shared context
// object built by the entry (gameSocket.js). Imports have no side effects.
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
  requestStartGame,
  drawDeck,
  drawDiscard,
  discardCard,
  meldCards,
  addToMeld,
  reorderHand,
  nextRound,
  buyContra,
  passContra,
  addToMeldMany,
  removePlayer,
  normalizeActiveSeatPhase,
  clearOpeningFlipPending,
  setBotDifficulty,
  logEvent,
} from "../engine/gameEngine.js";

import { PHASE } from "../../../shared/constants.js";
import { GameError, ERR, ackError } from "../errors.js";
import {
  validateActionPayload,
  validateName,
  validateRoomCode,
  validatePassword,
  validateToken,
} from "../payloads.js";
import {
  clientIp,
  rateLimit,
  leaveOtherRooms,
  RL_CREATE,
  RL_JOIN,
  RL_RECONNECT,
  RL_BOT,
  RL_SPECTATE,
  RL_INVITE,
} from "./shared.js";

// Emit the changed games of the rooms a socket left (see leaveOtherRooms),
// rescheduling takeover timers and resuming bots there.
function emitDepartedRooms(io, changed, ctx) {
  for (const { game, seatId } of changed) {
    ctx.emitRoomSynced(io, game.roomCode, game);
    if (seatId) ctx.scheduleBotTakeover(io, game.roomCode, game, seatId);
    ctx.runBotsIfNeeded(io, game.roomCode).catch(() => {});
  }
}

export function registerHandlers(io, ctx) {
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
        ctx.emitRoomSynced(io, code, game);
        emitDepartedRooms(io, departed, ctx);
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
        ctx.cancelBotTakeover(game.roomCode, seat.id);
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
        ctx.emitRoomSynced(io, game.roomCode, game);
        emitDepartedRooms(io, departed, ctx);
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
        ctx.cancelBotTakeover(game.roomCode, seat.id);
        // C7: a successful reconnect shows the player is present — fresh
        // timeout-failure count for that seat.
        if (game.turnTimeoutStrikes) delete game.turnTimeoutStrikes[seat.id];
        // Phase 3 deadlock fix: reclaiming the seat whose turn is in progress
        // during a PHASE.BOT window (same normalization as join_room).
        normalizeActiveSeatPhase(game);
        const departed = leaveOtherRooms(socket, game.roomCode);
        socket.join(game.roomCode);
        ack?.({ ok:true, code: game.roomCode, seatId: seat.id, seatToken: seat.seatToken });
        ctx.emitRoomSynced(io, game.roomCode, game);
        emitDepartedRooms(io, departed, ctx);
        ctx.runBotsIfNeeded(io, game.roomCode).catch(() => {});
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
            ctx.emitRoomSynced(io, game.roomCode, game);
            if (seat) ctx.scheduleBotTakeover(io, game.roomCode, game, seat.id);
            ctx.runBotsIfNeeded(io, game.roomCode).catch(() => {});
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
        ctx.emitRoomSynced(io, game.roomCode, game);
        emitDepartedRooms(io, departed, ctx);
      } catch (e) {
        ack?.(ackError(e));
      }
    });

    socket.on("unspectate_room", ({ code } = {}, ack) => {
      try {
        const game = unspectateRoom(code, socket.id);
        if (game) {
          socket.leave(game.roomCode);
          ctx.emitRoomSynced(io, game.roomCode, game);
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
        ctx.emitRoomSynced(io, game.roomCode, game);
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
        ctx.emitRoomSynced(io, game.roomCode, game);
      } catch (e) {
        ack?.(ackError(e));
      }
    });

    // B5: invite token rotation. Seated humans only; the old token stops
    // working immediately and the new one is returned in the ack (and pushed
    // to seated players via the state emit).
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
        ctx.emitRoomSynced(io, game.roomCode, game);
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
        ctx.emitRoomSynced(io, code, game);
        await ctx.runBotsIfNeeded(io, code);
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
        if (!ctx.isFlipPending(game)) throw new GameError(ERR.INVALID_PHASE, "O flip inicial já terminou");
        if (game.openingFlip?.id !== flipId) throw new GameError(ERR.INVALID_CARDS, "Flip inválido");
        game.flipAcks[player.id] = true;
        const connectedHumans = game.players.filter(p => p.type === "human" && p.connected);
        const allAcked = connectedHumans.length > 0 && connectedHumans.every(p => game.flipAcks[p.id]);
        ack?.({ ok: true, pending: !allAcked });
        if (allAcked) {
          ctx.clearFlipFallback(game.roomCode);
          clearOpeningFlipPending(game);
          logEvent(game, "Flip inicial concluído — o jogo começa.", { type: "opening_flip_done" });
          ctx.emitRoomSynced(io, game.roomCode, game);
          await ctx.runBotsIfNeeded(io, game.roomCode);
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
        if (ctx.isFlipPending(game)) throw new GameError(ERR.FLIP_PENDING, "A aguardar o flip inicial — o jogo começa já.");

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
        ctx.emitRoomSynced(io, code, game);
      } catch (e) {
        ack?.(ackError(e));
        return;
      }
      // Bot turns run only after the human action fully completed, and never
      // block other players' handlers.
      await ctx.runBotsIfNeeded(io, code);
    });

    socket.on("disconnect", () => {
      const changed = handleDisconnect(socket.id);
      for (const { game, seatId } of changed) {
        ctx.emitRoomSynced(io, game.roomCode, game);
        if (seatId) ctx.scheduleBotTakeover(io, game.roomCode, game, seatId);
      }
    });
  });
}
