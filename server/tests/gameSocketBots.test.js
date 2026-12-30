// C8 (Phase 2) — runBotsIfNeeded must revalidate the room/turn/phase/seat
// after every BOT_DELAY_MS await: a concurrent human action (seat claim) or a
// room reap/swap may have changed the state while the loop waited. These
// tests run in their own process with a long bot delay so the concurrent
// action reliably lands inside the await. Env vars must be set BEFORE
// importing gameSocket.

process.env.BOT_DELAY_MS = "150";
process.env.TURN_TIMEOUT_MS = "600000";
process.env.RECONNECT_GRACE_MS = "600000";

import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { makeFakeIo, makeFakeSocket, emitEvent, sleep, waitFor } from "./helpers/mockIo.js";

const { registerGameSocket, setFlipGateForTests } = await import("../src/socket/gameSocket.js");
// A5 flip gate (Phase 4 bug fix): legacy test — the gate is covered by flipGate.test.js.
setFlipGateForTests(false);
const { getRoom, sweepInactiveRooms, __setRoomCodeGeneratorForTests } = await import("../src/rooms/roomManager.js");
const { PHASE, CONTRA_MODE } = await import("../../shared/constants.js");
const { setContraMode, convertHumanToBot, normalizeActiveSeatPhase, createEmptyGame, addHuman, addBot } = await import("../src/engine/gameEngine.js");
const { rigStarterToSeat1 } = await import("./helpers/dealRig.js");

// A5: the round-0 starter is now decided by the King-of-Hearts flip (random
// per deal). These tests assume the host (seat1) starts, so rig the deal
// shuffle to make the first flipped card a K♥ dealt to seat1.
rigStarterToSeat1();

let sockCounter = 0;
function setup() {
  const io = makeFakeIo();
  registerGameSocket(io);
  const newSocket = () => makeFakeSocket(io, `bots-sock-${++sockCounter}`);
  return { io, newSocket };
}

async function startedRoom(newSocket) {
  const host = newSocket();
  const created = await emitEvent(host, "create_room", { name: "Alice" });
  assert.equal(created.ok, true, `create_room failed: ${created.error}`);
  for (let i = 0; i < 3; i++) {
    const r = await emitEvent(host, "add_bot", { code: created.code });
    assert.equal(r.ok, true, `add_bot failed: ${r.error}`);
  }
  const started = await emitEvent(host, "start_game", { code: created.code });
  assert.equal(started.ok, true, `start_game failed: ${started.error}`);
  const game = getRoom(created.code);
  game.initialDiscardOfferPending = false;
  return { host, code: created.code, seatId: created.seatId, seatToken: created.seatToken, game };
}

// Draws and discards for the host so the turn passes to the bots. Resolves
// after the first BOT_DELAY_MS await has started, returning the pending
// emitEvent promise (which only resolves when the bot loop finishes) wrapped
// in an object so callers do not accidentally await the whole loop.
async function passTurnToBots(host, code, seatId) {
  const drew = await emitEvent(host, "action", { code, type: "drawDeck" });
  assert.equal(drew.ok, true, `drawDeck failed: ${drew.error}`);
  const game = getRoom(code);
  const cardId = game.players.find(p => p.id === seatId).cards[0].id;
  // Not awaited on purpose: the action handler acks before awaiting
  // runBotsIfNeeded, so the bot loop is running while we act concurrently.
  const pending = emitEvent(host, "action", { code, type: "discard", payload: { cardId } });
  await sleep(60); // inside the first 150ms bot delay
  return { pending };
}

describe("C8 — bot loop revalidates state after awaits", () => {
  test("a concurrent seat claim during the bot delay stops the loop without a stale move or emit", async () => {
    const { io, newSocket } = setup();
    const { host, code, seatId } = await startedRoom(newSocket);
    const { pending } = await passTurnToBots(host, code, seatId);
    const game = getRoom(code);
    // The discard opened a contra queue led by seat4 (bot): the loop is
    // waiting to play seat4's decision.
    assert.equal(game.turn, "seat4");
    assert.equal(game.phase, PHASE.CONTRA);

    // Concurrent human action: a new player claims the very seat the loop is
    // about to play.
    const claimer = newSocket();
    const join = await emitEvent(claimer, "join_room", { code, name: "Carol", preferSeatId: "seat4" });
    assert.equal(join.ok, true, `claim failed: ${join.error}`);
    assert.equal(game.players.find(p => p.id === "seat4").type, "human");
    const emitsToHostAtClaim = io._emitted.filter(e => e.socketId === host.id && e.event === "game_state").length;

    await pending;
    await sleep(250); // let any stray loop iteration finish

    assert.equal(game.players.find(p => p.id === "seat4").type, "human", "claimed seat stays human");
    assert.equal(game.botRunning, false, "bot loop terminated");
    // C8: the loop broke at the revalidation instead of playing the stale
    // move and emitting again. Without the revalidation the loop would wake
    // from the await, no-op the move (engine type guard) and still emit one
    // more game_state to the room.
    const emitsToHostAfter = io._emitted.filter(e => e.socketId === host.id && e.event === "game_state").length;
    assert.equal(emitsToHostAfter, emitsToHostAtClaim, "no stale emit from the bot loop after the claim");
  }, { timeout: 15000 });

  test("a room reap+respawn under the same code during the bot delay stops the loop (no dead-game emit)", async () => {
    const { io, newSocket } = setup();
    const { host, code, seatId, game: oldGame } = await startedRoom(newSocket);
    const { pending } = await passTurnToBots(host, code, seatId);

    // Reap the room mid-await (idle beyond the 3h TTL) and recreate a fresh
    // room under the SAME code, like the sweeper + a new create_room would.
    oldGame.lastActivity = Date.now() - (3 * 60 * 60 * 1000 + 60000);
    sweepInactiveRooms();
    assert.equal(getRoom(code), undefined, "room was reaped");
    // Real socket.io removes disconnected sockets from rooms; the mock does
    // not, so drop the old host explicitly to mirror production semantics.
    io._rooms.get(code)?.delete(host.id);
    __setRoomCodeGeneratorForTests(() => code);
    const newcomer = newSocket();
    const created = await emitEvent(newcomer, "create_room", { name: "Dave" });
    __setRoomCodeGeneratorForTests(null);
    assert.equal(created.ok, true, `recreate failed: ${created.error}`);
    assert.equal(created.code, code, "same room code reused");

    await pending;
    await sleep(250);

    const newGame = getRoom(code);
    assert.equal(newGame.phase, PHASE.LOBBY, "the new room was never touched by the dead loop");
    assert.equal(oldGame.botRunning, false, "old loop terminated");
    // C8: the loop noticed getRoom(code) !== captured game and broke before
    // playing or emitting. Without it, the loop would emit the DEAD game's
    // state (phase contra) to the sockets of the new room.
    const leaked = io._emitted.filter(e => e.socketId === newcomer.id && e.event === "game_state" && e.payload.phase !== PHASE.LOBBY);
    assert.equal(leaked.length, 0, "no dead-game state emitted to the new room");
  }, { timeout: 15000 });

  test("a turn/phase change during the bot delay makes the loop re-evaluate instead of playing the stale window", async () => {
    const { io, newSocket } = setup();
    const { host, code, seatId } = await startedRoom(newSocket);
    const { pending } = await passTurnToBots(host, code, seatId);
    const game = getRoom(code);
    assert.equal(game.turn, "seat4");
    assert.equal(game.phase, PHASE.CONTRA);
    const emitsToHostBefore = io._emitted.filter(e => e.socketId === host.id && e.event === "game_state").length;

    // Simulate a concurrent state change that moved the game on. No real
    // handler changes the turn mid-bot-window today (human actions are
    // turn-checked), so this mutates the state directly to exercise the C8
    // re-evaluation branch: the turn passes to the human host.
    game.turn = seatId;
    game.phase = PHASE.DRAW;
    game.contra = null;

    await pending;
    await sleep(250);

    assert.equal(game.turn, seatId, "the loop did not move the turn back");
    assert.equal(game.phase, PHASE.DRAW, "the loop did not change the phase");
    assert.equal(game.botRunning, false, "bot loop terminated");
    // C8: the loop re-evaluated and broke at the top check. Without the
    // revalidation it would no-op the stale contra decision and still emit
    // one more game_state to the room.
    const emitsToHostAfter = io._emitted.filter(e => e.socketId === host.id && e.event === "game_state").length;
    assert.equal(emitsToHostAfter, emitsToHostBefore, "no stale emit from the bot loop after the state change");
  }, { timeout: 15000 });
});

// Phase 3 (user decision recorded in Phase 2) — deadlock phase=BOT when a
// human claims/reclaims the seat whose turn is in progress. In popup mode
// continueAfterContra sets phase=BOT for a bot next player; if a human takes
// that seat mid-window, assertTurn would reject every action and
// syncTurnTimer arms no auto-play for PHASE.BOT — a dead table. The fix
// (normalizeActiveSeatPhase, called from join_room/reconnect_room) normalizes
// BOT -> DRAW so the human gets a fresh draw window. Note: in the current tap
// mode PHASE.BOT is unreachable (continueAfterContra auto-draws), so these
// tests exercise the popup path plus direct state injection.
describe("Phase 3 deadlock — phase=BOT on claim/reclaim of the active seat", () => {
  const SCATTER_VALUES = ["2", "4", "6", "8", "10", "J", "Q"];
  const SCATTER_SUITS = ["♠", "♥", "♦", "♣", "♠", "♥", "♦"];
  const scatteredHand = (prefix) => SCATTER_VALUES.map((v, i) => ({ id: `${prefix}-${i}`, value: v, suit: SCATTER_SUITS[i], isJoker: false }));

  test("engine unit: normalizeActiveSeatPhase only normalizes BOT windows held by humans", () => {
    const game = createEmptyGame("DLUNIT");
    const a = addHuman(game, "sa", "Alice");
    addBot(game); addBot(game); addBot(game);
    game.turn = a.id; game.phase = PHASE.BOT;
    normalizeActiveSeatPhase(game);
    assert.equal(game.phase, PHASE.DRAW, "human-held BOT window normalizes to DRAW");
    game.turn = "seat2"; game.phase = PHASE.BOT;
    normalizeActiveSeatPhase(game);
    assert.equal(game.phase, PHASE.BOT, "bot-held BOT window untouched");
    game.turn = a.id; game.phase = PHASE.DRAW;
    normalizeActiveSeatPhase(game);
    assert.equal(game.phase, PHASE.DRAW, "DRAW window untouched");
  });

  test("claim of the active bot seat during a popup BOT window normalizes to a fresh DRAW window", async () => {
    const { newSocket } = setup();
    const { host, code, seatId } = await startedRoom(newSocket);
    const game = getRoom(code);
    setContraMode("popup");
    process.env.BOT_DELAY_MS = "1000"; // read per loop iteration — wide claim window
    try {
      // Scattered bot hands + a known no-affinity host discard so every queued
      // bot passes and the flow reaches the popup BOT window for seat4.
      for (const p of game.players) if (p.type === "bot") p.cards = scatteredHand(p.id);
      const drew = await emitEvent(host, "action", { code, type: "drawDeck" });
      assert.equal(drew.ok, true, `draw failed: ${drew.error}`);
      const hostSeat = game.players.find(p => p.id === seatId);
      hostSeat.cards = [{ id: "dl-x", value: "3", suit: "♣", isJoker: false }, ...hostSeat.cards.slice(1)];
      const pending = emitEvent(host, "action", { code, type: "discard", payload: { cardId: "dl-x" } });

      const botWindow = await waitFor(() => (game.phase === PHASE.BOT && game.turn === "seat4") ? true : null, { timeoutMs: 10000 });
      assert.ok(botWindow, "reached the popup-mode BOT window for seat4");

      // Claim the active seat mid-window.
      const claimer = newSocket();
      const join = await emitEvent(claimer, "join_room", { code, name: "Carol", preferSeatId: "seat4" });
      assert.equal(join.ok, true, `claim failed: ${join.error}`);
      assert.equal(game.players.find(p => p.id === "seat4").type, "human");
      assert.equal(game.phase, PHASE.DRAW, "BOT -> DRAW normalization (without it the table deadlocks)");
      assert.equal(game.turn, "seat4");
      assert.ok(game.turnEndsAt > Date.now(), "a fresh human window was armed");

      await pending; // C8 stops the bot loop without a stale move

      // The human now acts in the fresh window.
      const drewCard = await emitEvent(claimer, "action", { code, type: "drawDeck" });
      assert.equal(drewCard.ok, true, `human draw after claim failed: ${drewCard.error}`);
      assert.equal(game.phase, PHASE.DISCARD);
    } finally {
      setContraMode(CONTRA_MODE);
      process.env.BOT_DELAY_MS = "150";
    }
  }, { timeout: 30000 });

  test("reconnect reclaim of a bot-converted seat during its BOT window normalizes the phase", async () => {
    const { newSocket } = setup();
    const { code, seatId, seatToken } = await startedRoom(newSocket);
    const game = getRoom(code);
    setContraMode("popup");
    try {
      // Simulate the grace-period conversion of the host seat, then put the
      // game in that bot's BOT window.
      assert.ok(convertHumanToBot(game, seatId, { reason: "reconnect_grace" }));
      game.turn = seatId;
      game.phase = PHASE.BOT;

      const returning = newSocket();
      const back = await emitEvent(returning, "reconnect_room", { code, seatId, seatToken });
      assert.equal(back.ok, true, `reclaim failed: ${back.error}`);
      assert.equal(game.players.find(p => p.id === seatId).type, "human");
      assert.equal(game.phase, PHASE.DRAW, "BOT -> DRAW normalization on reclaim");
      assert.equal(game.turn, seatId);

      const drew = await emitEvent(returning, "action", { code, type: "drawDeck" });
      assert.equal(drew.ok, true, `human draw after reclaim failed: ${drew.error}`);
      assert.equal(game.phase, PHASE.DISCARD);
    } finally {
      setContraMode(CONTRA_MODE);
    }
  }, { timeout: 30000 });
});
