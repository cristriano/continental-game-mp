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
const { PHASE } = await import("../../shared/constants.js");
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

});
