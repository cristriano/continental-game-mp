// F3 — gameSocket timer tests (turn auto-play and reconnect grace / bot
// takeover). Runs in its own process with small time windows; the logic tests
// live in gameSocket.test.js with huge windows. Env vars must be set BEFORE
// importing gameSocket.

process.env.TURN_TIMEOUT_MS = "80";
process.env.RECONNECT_GRACE_MS = "80";
process.env.BOT_DELAY_MS = "1";

import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { makeFakeIo, makeFakeSocket, emitEvent, fireEvent, waitFor } from "./helpers/mockIo.js";

const { registerGameSocket, setFlipGateForTests } = await import("../src/socket/gameSocket.js");
// A5 flip gate (Phase 4 bug fix): legacy test — the gate is covered by flipGate.test.js.
setFlipGateForTests(false);
const { getRoom } = await import("../src/rooms/roomManager.js");
const { dealRound, setContraMode } = await import("../src/engine/gameEngine.js");
const { PHASE, CONTRA_MODE } = await import("../../shared/constants.js");
const { rigStarterToSeat1 } = await import("./helpers/dealRig.js");

// A5: the round-0 starter is now decided by the King-of-Hearts flip (random
// per deal). These tests assume the host (seat1) starts, so rig the deal
// shuffle to make the first flipped card a K♥ dealt to seat1.
rigStarterToSeat1();

let sockCounter = 0;
function setup() {
  const io = makeFakeIo();
  registerGameSocket(io);
  const newSocket = () => makeFakeSocket(io, `timer-sock-${++sockCounter}`);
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
  return { host, code: created.code, seatId: created.seatId, seatToken: created.seatToken };
}

describe("F3 — gameSocket timers", () => {
  test("turn timer auto-plays a human draw window, then the discard window", async () => {
    const { newSocket } = setup();
    const { code, seatId } = await startedRoom(newSocket);
    const game = getRoom(code);
    // Skip the opening-offer detour so the timeout maps to a plain deck draw.
    game.initialDiscardOfferPending = false;
    assert.equal(game.turn, seatId);
    assert.equal(game.phase, PHASE.DRAW);

    const drew = await waitFor(() => game.log.some(m => m.includes("pega automaticamente")), { timeoutMs: 4000 });
    assert.ok(drew, "auto-draw on draw-window timeout was logged");

    const discarded = await waitFor(() => game.log.some(m => m.includes("automaticamente") && m.includes("descarta")), { timeoutMs: 4000 });
    assert.ok(discarded, "auto-discard on discard-window timeout was logged");
  }, { timeout: 15000 });

  test("disconnect mid-game converts the seat to a bot after the grace period; token reclaims it", async () => {
    const { newSocket } = setup();
    const { host, code, seatId, seatToken } = await startedRoom(newSocket);
    const game = getRoom(code);

    await fireEvent(host, "disconnect");
    assert.equal(game.players.find(p => p.id === seatId).connected, false);

    const converted = await waitFor(() => game.players.find(p => p.id === seatId).type === "bot", { timeoutMs: 4000 });
    assert.ok(converted, "seat converted to bot after the reconnect grace period");
    const seat = game.players.find(p => p.id === seatId);
    assert.equal(seat.seatToken, seatToken, "seatToken kept for later reclaim");

    const returning = newSocket();
    const back = await emitEvent(returning, "reconnect_room", { code, seatId, seatToken });
    assert.equal(back.ok, true, `reclaim failed: ${back.error}`);
    assert.equal(seat.type, "human");
    assert.equal(seat.connected, true);
    assert.equal(seat.socketId, returning.id);
  }, { timeout: 15000 });

  test("reconnecting within the grace period cancels the bot takeover", async () => {
    const { newSocket } = setup();
    const { host, code, seatId, seatToken } = await startedRoom(newSocket);
    const game = getRoom(code);

    await fireEvent(host, "disconnect");
    const returning = newSocket();
    const back = await emitEvent(returning, "reconnect_room", { code, seatId, seatToken });
    assert.equal(back.ok, true, `reconnect failed: ${back.error}`);

    // Wait well past the grace period: the takeover timer must have been cancelled.
    await new Promise(r => setTimeout(r, 400));
    const seat = game.players.find(p => p.id === seatId);
    assert.equal(seat.type, "human", "seat was NOT converted to bot");
    assert.equal(seat.connected, true);
  }, { timeout: 15000 });

  test("C7: third consecutive timeout converts the seat to a bot, which plays the pending window; seatToken reclaims it", async () => {
    const { io, newSocket } = setup();
    const { host, code, seatId, seatToken } = await startedRoom(newSocket);
    const game = getRoom(code);
    // Redeal round 6 (13 cards, 3 sequences): bots are very unlikely to open
    // and go out within the test window, so the round cannot end before the
    // third strike.
    dealRound(game, 6);
    game.initialDiscardOfferPending = false;
    // A5 rotates the starter (round 6 now starts at nextTurn of the round-0
    // starter, a bot here) — this test needs the HUMAN's window armed, so put
    // the turn back on the host with a crafted no-contract hand (so the A1
    // auto-play policy just draws/discards and never opens or goes out) and
    // trigger a state emit so syncTurnTimer arms the human window (a direct
    // dealRound does not emit).
    game.turn = seatId;
    game.phase = PHASE.DRAW;
    const hostSeat = game.players.find(p => p.id === seatId);
    const scattered = [["2","♠"],["3","♥"],["4","♦"],["5","♣"],["6","♠"],["7","♥"],["8","♦"],["9","♣"],["10","♠"],["J","♥"],["Q","♦"],["K","♣"],["A","♠"]];
    hostSeat.cards = scattered.map(([v, s], i) => ({ id: `c7h-${i}`, value: v, suit: s, isJoker: false }));
    const reordered = await emitEvent(host, "action", { code, type: "reorderHand", payload: { cardIds: hostSeat.cards.map(c => c.id) } });
    assert.equal(reordered.ok, true, `reorderHand trigger failed: ${reordered.error}`);
    // Popup mode so every human window (including contra) uses the short
    // TURN_TIMEOUT_MS instead of the 10s tap-mode contra window.
    setContraMode("popup");
    try {
      const seat = () => game.players.find(p => p.id === seatId);
      const strikes = () => game.turnTimeoutStrikes?.[seatId] || 0;

      const strike1 = await waitFor(() => strikes() >= 1, { timeoutMs: 4000 });
      assert.ok(strike1, "first timeout counted");
      assert.equal(seat().type, "human", "no conversion on the 1st failure");

      const strike2 = await waitFor(() => strikes() >= 2, { timeoutMs: 4000 });
      assert.ok(strike2, "second consecutive timeout counted");
      assert.equal(seat().type, "human", "no conversion on the 2nd failure");

      const converted = await waitFor(() => seat().type === "bot", { timeoutMs: 8000 });
      assert.ok(converted, "seat converted to bot on the 3rd consecutive failure");
      assert.equal(seat().seatToken, seatToken, "seatToken kept for reclaim");
      assert.ok(game.log.some(m => m.includes("3 tempos esgotados consecutivos")), "conversion logged");
      assert.equal(strikes(), 0, "counter cleared on conversion");
      // User-approved UX for the AFK hand-disappearing bug: the still-connected
      // socket must be notified so the client can show the reclaim/observe modal.
      const notice = io._emitted.find(e => e.event === "seat_taken_over" && e.socketId === host.id);
      assert.ok(notice, "seat_taken_over emitted to the still-connected socket");
      assert.equal(notice.payload.reason, "timeout_strikes");
      assert.equal(notice.payload.seatId, seatId);
      assert.equal(notice.payload.code, code);
      // The 3rd window converted WITHOUT auto-play: only the first two windows
      // may show the auto-play log line. (Guard against log truncation so the
      // count is exact.)
      assert.ok(game.log.length < 200, "log not truncated — auto-play count is exact");
      assert.equal(game.log.filter(m => m.includes("Tempo esgotado")).length, 2, "only the first two windows were auto-played");

      // The bot plays the pending window: the game moves on without the human.
      const advanced = await waitFor(() => game.turn !== seatId || game.phase === PHASE.ROUND_END || game.phase === PHASE.GAME_END, { timeoutMs: 4000 });
      assert.ok(advanced, "the bot played the pending window and the game advanced");

      // The original player can still reclaim the seat via reconnect.
      const returning = newSocket();
      const back = await emitEvent(returning, "reconnect_room", { code, seatId, seatToken });
      assert.equal(back.ok, true, `reclaim failed: ${back.error}`);
      assert.equal(seat().type, "human");
      assert.equal(seat().connected, true);
    } finally {
      setContraMode(CONTRA_MODE);
    }
  }, { timeout: 30000 });
});
