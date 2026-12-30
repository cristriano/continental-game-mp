// A5 flip gate (Phase 4 bug fix, user-approved option A) — socket-level tests.
// The gate is ENABLED here (default): while the round-0 flip animation is
// pending, no bots play, no turn timers arm and game actions are rejected;
// the game starts when every connected human acks opening_flip_done, or when
// the fallback timeout fires. Legacy socket tests disable the gate via
// setFlipGateForTests(false); this file keeps it enabled.
//
// Env vars must be set BEFORE importing gameSocket.
process.env.TURN_TIMEOUT_MS = "600000";
process.env.RECONNECT_GRACE_MS = "600000";
process.env.BOT_DELAY_MS = "1";
process.env.FLIP_FALLBACK_MARGIN_MS = "100"; // fast fallback for the timeout test

import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { makeFakeIo, makeFakeSocket, emitEvent, sleep, waitFor } from "./helpers/mockIo.js";

const { registerGameSocket } = await import("../src/socket/gameSocket.js");
const { getRoom } = await import("../src/rooms/roomManager.js");
const { PHASE } = await import("../../shared/constants.js");
const {
  createEmptyGame, addHuman, addBot, dealRound, publicGameStateFor,
  setDealShuffleForTests, clearOpeningFlipPending,
} = await import("../src/engine/gameEngine.js");

let sockCounter = 0;
function setup() {
  const io = makeFakeIo();
  registerGameSocket(io);
  const newSocket = () => makeFakeSocket(io, `flip-sock-${++sockCounter}`);
  return { io, newSocket };
}

// Rig the deal so the King of Hearts is the flip card at `index` (0 = first
// card → starter is turnOrder[0] = seat1; 1 → turnOrder[1] = seat4).
function rigKingAtIndex(index) {
  setDealShuffleForTests((cards) => {
    const out = [...cards];
    const idx = out.findIndex(c => c.value === "K" && c.suit === "♥");
    if (idx > 0) {
      const [king] = out.splice(idx, 1);
      out.splice(Math.min(index, out.length), 0, king);
    }
    return out;
  });
}

async function startedRoom(newSocket, { humans = 1, bots = 3, kingIndex = 0 } = {}) {
  rigKingAtIndex(kingIndex);
  const host = newSocket();
  const created = await emitEvent(host, "create_room", { name: "Host" });
  assert.equal(created.ok, true, `create_room failed: ${created.error}`);
  const humansSockets = [host];
  for (let i = 1; i < humans; i++) {
    const s = newSocket();
    const j = await emitEvent(s, "join_room", { code: created.code, name: `H${i}` });
    assert.equal(j.ok, true, `join_room failed: ${j.error}`);
    humansSockets.push(s);
  }
  for (let i = 0; i < bots; i++) {
    const r = await emitEvent(host, "add_bot", { code: created.code });
    assert.equal(r.ok, true, `add_bot failed: ${r.error}`);
  }
  for (const s of humansSockets) {
    const st = await emitEvent(s, "start_game", { code: created.code });
    assert.equal(st.ok, true, `start_game failed: ${st.error}`);
  }
  return { host, humansSockets, code: created.code };
}

describe("A5 flip gate — engine state", () => {
  test("round-0 deal with humans sets openingFlipPending; bot-only rooms never pend", () => {
    rigKingAtIndex(0);
    const g = createEmptyGame("FLIPENG");
    addHuman(g, "sock-h", "Human");
    addBot(g); addBot(g); addBot(g);
    dealRound(g, 0);
    assert.equal(g.openingFlipPending, true);
    assert.ok(g.openingFlip?.id, "flip sequence recorded");
    const pub = publicGameStateFor(g, "sock-h");
    assert.equal(pub.openingFlipPending, true, "pending is exposed in the public DTO");
    // User decision "B": the opening discard is not published while the flip
    // is pending — only after the King of Hearts decision.
    assert.equal(pub.discardTop, null, "opening discard hidden while the flip is pending");
    assert.equal(pub.discardCount, 1, "discard count stays public (no card identity leaked)");
    // User decision (follow-up to "B"): no hand cards are published while the
    // flip is pending — not even the viewer's own (players only "receive"
    // their hands when the gate opens).
    assert.ok(pub.players.every(p => p.cardCount === 0 && p.cards.length === 0),
      "no hand cards published while the flip is pending");
    // Once the gate clears, hands are published in the next broadcast.
    clearOpeningFlipPending(g);
    const pubAfter = publicGameStateFor(g, "sock-h");
    assert.equal(pubAfter.openingFlipPending, false);
    assert.ok(pubAfter.players.every(p => p.cardCount === 7), "card counts published once the gate clears");
    assert.equal(pubAfter.players.find(p => p.id === pubAfter.viewerSeatId).cards.length, 7,
      "viewer hand published once the gate clears");
    // Later rounds never pend.
    dealRound(g, 1);
    assert.equal(g.openingFlipPending, false);
    assert.ok(publicGameStateFor(g, "sock-h").discardTop, "discard top published again once not pending");
    // Bot-only room (simulations): never pends.
    const b = createEmptyGame("FLIPBOT");
    addBot(b); addBot(b); addBot(b); addBot(b);
    dealRound(b, 0);
    assert.equal(b.openingFlipPending, false);
  });
});

describe("A5 flip gate — socket enforcement", () => {
  test("actions are rejected with FLIP_PENDING and no timer arms while pending", async () => {
    const { newSocket } = setup();
    const { host, code } = await startedRoom(newSocket, { kingIndex: 0 });
    const game = getRoom(code);
    assert.equal(game.openingFlipPending, true);
    assert.equal(game.turnEndsAt, null, "no turn timer armed during the flip");
    const res = await emitEvent(host, "action", { code, type: "drawDeck", payload: {} });
    assert.equal(res.ok, false);
    assert.equal(res.code, "FLIP_PENDING");
    assert.match(res.error, /flip inicial/);
    // State untouched: still DRAW, host hand untouched (7 cards on round 0).
    assert.equal(game.phase, PHASE.DRAW);
    assert.equal(game.players.find(p => p.id === game.turn).cards.length, 7);
  });

  test("bots do not play while pending; the game starts when the human acks", async () => {
    const { newSocket } = setup();
    // King at index 1 → starter is turnOrder[1] = seat4, a BOT in this room.
    const { host, code } = await startedRoom(newSocket, { kingIndex: 1 });
    const game = getRoom(code);
    assert.equal(game.openingFlipPending, true);
    assert.equal(game.players.find(p => p.id === game.turn).type, "bot", "starter is a bot");
    // Give ungated bots plenty of time to play (BOT_DELAY_MS=1): nothing moves.
    await sleep(120);
    assert.equal(game.discardPile.length, 1, "no bot discard during the flip");
    assert.ok(game.players.filter(p => p.type === "bot").every(p => p.cards.length === 7), "bot hands untouched");
    // Wrong flipId is rejected and the gate stays closed.
    const bad = await emitEvent(host, "opening_flip_done", { code, flipId: "flip-wrong" });
    assert.equal(bad.ok, false);
    assert.equal(game.openingFlipPending, true);
    // Correct ack from the only connected human starts the game.
    const flipId = game.openingFlip.id;
    const ok = await emitEvent(host, "opening_flip_done", { code, flipId });
    assert.equal(ok.ok, true);
    assert.equal(ok.pending, false);
    assert.equal(game.openingFlipPending, false);
    assert.ok(game.events.some(e => e.type === "opening_flip_done"), "telemetry event recorded");
    // The bot starter now plays.
    const moved = await waitFor(() => game.discardPile.length > 1 || game.phase !== PHASE.DRAW, { timeoutMs: 3000 });
    assert.ok(moved, "bot starter plays once the gate clears");
  });

  test("every connected human must ack before the game starts", async () => {
    const { newSocket } = setup();
    const { humansSockets, code } = await startedRoom(newSocket, { humans: 2, bots: 2, kingIndex: 0 });
    const game = getRoom(code);
    assert.equal(game.openingFlipPending, true);
    const flipId = game.openingFlip.id;
    const first = await emitEvent(humansSockets[0], "opening_flip_done", { code, flipId });
    assert.equal(first.ok, true);
    assert.equal(first.pending, true, "one human still missing");
    assert.equal(game.openingFlipPending, true, "gate still closed");
    const second = await emitEvent(humansSockets[1], "opening_flip_done", { code, flipId });
    assert.equal(second.ok, true);
    assert.equal(second.pending, false);
    assert.equal(game.openingFlipPending, false, "gate clears when all connected humans acked");
  });

  test("a late duplicate ack after the gate cleared is rejected", async () => {
    const { newSocket } = setup();
    const { host, code } = await startedRoom(newSocket, { kingIndex: 0 });
    const game = getRoom(code);
    const flipId = game.openingFlip.id;
    const first = await emitEvent(host, "opening_flip_done", { code, flipId });
    assert.equal(first.ok, true);
    const dup = await emitEvent(host, "opening_flip_done", { code, flipId });
    assert.equal(dup.ok, false);
    assert.equal(dup.code, "INVALID_PHASE");
  });

  test("a spectator cannot ack the flip", async () => {
    const { newSocket } = setup();
    const { code } = await startedRoom(newSocket, { kingIndex: 0 });
    const game = getRoom(code);
    const flipId = game.openingFlip.id;
    const spec = newSocket();
    const sp = await emitEvent(spec, "spectate_room", { code });
    assert.equal(sp.ok, true);
    const res = await emitEvent(spec, "opening_flip_done", { code, flipId });
    assert.equal(res.ok, false);
    assert.equal(res.code, "NOT_IN_ROOM");
    assert.equal(game.openingFlipPending, true, "gate untouched");
  });

  test("fallback timeout starts the game loud when nobody acks", async () => {
    const { newSocket } = setup();
    // 1-card flip (rigged): animation ≈ 80+420+2600+600 = 3700 ms + 100 ms margin.
    const { code } = await startedRoom(newSocket, { kingIndex: 0 });
    const game = getRoom(code);
    assert.equal(game.openingFlipPending, true);
    const cleared = await waitFor(() => !getRoom(code).openingFlipPending, { timeoutMs: 8000, intervalMs: 50 });
    assert.ok(cleared, "fallback cleared the gate");
    assert.ok(game.events.some(e => e.type === "opening_flip_timeout"), "loud telemetry on fallback");
    assert.ok(game.turnEndsAt != null || game.phase !== PHASE.DRAW || game.discardPile.length > 1,
      "game progressed after the fallback");
  });
});
