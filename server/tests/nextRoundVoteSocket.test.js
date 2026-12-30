// A6 (Phase 3) — socket level: the next round advances only on the unanimous
// vote of every human seat (bots auto-ready). Engine-level coverage lives in
// roundScoring.test.js; this file proves the wiring through the action
// handler, the state emits and the per-round vote reset.

process.env.BOT_DELAY_MS = "1";
process.env.TURN_TIMEOUT_MS = "600000";
process.env.RECONNECT_GRACE_MS = "600000";

import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { makeFakeIo, makeFakeSocket, emitEvent } from "./helpers/mockIo.js";
import { rigStarterToSeat1 } from "./helpers/dealRig.js";

rigStarterToSeat1();

const { registerGameSocket, setFlipGateForTests } = await import("../src/socket/gameSocket.js");
// A5 flip gate (Phase 4 bug fix): legacy test — the gate is covered by flipGate.test.js.
setFlipGateForTests(false);
const { getRoom } = await import("../src/rooms/roomManager.js");
const { PHASE } = await import("../../shared/constants.js");

let sockCounter = 0;
function setup() {
  const io = makeFakeIo();
  registerGameSocket(io);
  const newSocket = () => makeFakeSocket(io, `a6-sock-${++sockCounter}`);
  return { io, newSocket };
}

describe("A6 — socket: unanimous next-round vote", () => {
  test("two humans must both vote; the round advances only on the second vote", async () => {
    const { newSocket } = setup();
    const host = newSocket();
    const bob = newSocket();
    const created = await emitEvent(host, "create_room", { name: "Alice" });
    assert.equal(created.ok, true);
    const joined = await emitEvent(bob, "join_room", { code: created.code, name: "Bob" });
    assert.equal(joined.ok, true, `join failed: ${joined.error}`);
    for (let i = 0; i < 2; i++) {
      const r = await emitEvent(host, "add_bot", { code: created.code });
      assert.equal(r.ok, true);
    }
    // Both humans ready up to start (start_game is itself a unanimous vote).
    const s1 = await emitEvent(host, "start_game", { code: created.code });
    assert.equal(s1.ok, true);
    const s2 = await emitEvent(bob, "start_game", { code: created.code });
    assert.equal(s2.ok, true);
    const game = getRoom(created.code);
    assert.equal(game.phase, PHASE.DRAW, "game started after both humans readied");

    // Force a round end (engine-level round play is covered elsewhere).
    game.phase = PHASE.ROUND_END;
    game.scores[0] = [0, 5, 5, 5];
    game.contra = null;

    // First human votes — not unanimous.
    const v1 = await emitEvent(host, "action", { code: created.code, type: "nextRound" });
    assert.equal(v1.ok, true, `vote failed: ${v1.error}`);
    assert.equal(game.roundIndex, 0, "one of two humans is not enough");
    assert.equal(game.phase, PHASE.ROUND_END);
    assert.ok(game.log.some(m => m.includes("pronto para a próxima mão (1/2)")), "vote progress logged");

    // Second human votes — unanimous -> next round dealt.
    const v2 = await emitEvent(bob, "action", { code: created.code, type: "nextRound" });
    assert.equal(v2.ok, true, `vote failed: ${v2.error}`);
    assert.equal(game.roundIndex, 1, "unanimous vote deals the next round");
    assert.notEqual(game.phase, PHASE.ROUND_END);
    assert.deepEqual(game.scores[0], [0, 5, 5, 5], "previous round scores kept");
    assert.deepEqual(game.ready.nextRound, {}, "votes reset for the new round");
  });

  test("a socket without a seat cannot vote (bot-vote rejection is covered engine-side in roundScoring.test.js)", async () => {
    const { newSocket } = setup();
    const host = newSocket();
    const created = await emitEvent(host, "create_room", { name: "Alice" });
    for (let i = 0; i < 3; i++) await emitEvent(host, "add_bot", { code: created.code });
    await emitEvent(host, "start_game", { code: created.code });
    const game = getRoom(created.code);
    game.phase = PHASE.ROUND_END;
    game.scores[0] = [0, 5, 5, 5];

    const stranger = newSocket();
    const res = await emitEvent(stranger, "action", { code: created.code, type: "nextRound" });
    assert.equal(res.ok, false, "a socket without a seat cannot vote");
    assert.equal(game.roundIndex, 0, "no vote registered");
    assert.equal(game.phase, PHASE.ROUND_END);
  });
});
