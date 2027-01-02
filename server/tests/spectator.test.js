// F5 — spectator visibility tests.
// Verifies the public state a spectator receives (no private cards, no
// invite token, no seat tokens/socket ids), that spectating creates no seat,
// and that action blocking for seat-less sockets is enforced at the socket
// layer (covered in gameSocket.test.js: "action from a socket without a seat
// is blocked"). The D12 "Ver jogo" lobby entry regression is covered by the
// Phase 0 E2E baseline script (D:\Pessoal\tools\browser\fase0-baseline-shots.cjs)
// because it is client UI; it is not reimplemented here.

import { test, describe } from "node:test";
import assert from "node:assert/strict";

import {
  createEmptyGame, addHuman, addBot, requestStartGame, publicGameStateFor,
  clearOpeningFlipPending,
} from "../src/engine/gameEngine.js";
import { createRoom, spectateRoom, unspectateRoom, getRoom } from "../src/rooms/roomManager.js";
import { PHASE } from "../../shared/constants.js";

const card = (value, suit, id) => ({ id: id || `${value}${suit}-${Math.random()}`, value, suit, isJoker: false });

function inProgressGame() {
  const game = createEmptyGame("SPEC1");
  const a = addHuman(game, "socket-a", "Alice");
  const b = addHuman(game, "socket-b", "Bob");
  addBot(game); addBot(game);
  requestStartGame(game, a.id);
  requestStartGame(game, b.id);
  // A5 flip gate: an "in progress" game is post-flip — clear the round-0
  // pending state (in real games the gate clears before play starts).
  clearOpeningFlipPending(game);
  game.inviteToken = "super-secret-token";
  game.password = "pw";
  // Give Bob an open meld so public meld visibility can be checked.
  const bob = game.players.find(p => p.id === b.id);
  bob.hasDropped = true;
  bob.meldedGroups = [{ type: "trio", cards: [card("5", "♠", "m1"), card("5", "♥", "m2"), card("5", "♦", "m3")] }];
  return { game, a, b };
}

describe("F5 — spectator public state", () => {
  test("spectator sees no hand cards, no invite token, no seat credentials", () => {
    const { game } = inProgressGame();
    const pub = publicGameStateFor(game, "spec-socket", { spectator: true });

    assert.equal(pub.spectator, true);
    assert.equal(pub.viewerSeatId, null);
    assert.equal(pub.inviteToken, undefined, "invite token never goes to spectators");
    for (const p of pub.players) {
      assert.equal(p.cards.length, 0, `${p.id} hand cards hidden from spectator`);
      assert.ok(p.cardCount >= 0, "card count stays visible");
      assert.ok(!("seatToken" in p), "seatToken stripped");
      assert.ok(!("socketId" in p), "socketId stripped");
    }
    assert.equal(pub.drawPile.length, 0, "draw pile contents hidden");
    assert.ok(pub.drawCount > 0, "draw count visible");

    // Full serialization must not contain any secret field. Field-level checks
    // below are the robust guard; the substring checks use distinctive tokens only.
    const serialized = JSON.stringify(pub);
    assert.ok(!serialized.includes("super-secret-token"));
    assert.ok(!serialized.includes("seatToken"));
    assert.ok(!serialized.includes("socketId"));
    assert.ok(!("password" in pub), "no password field in the public DTO");
    for (const p of pub.players) assert.ok(!("password" in p));
  });

  test("spectator sees public melds, discard top and counts", () => {
    const { game, b } = inProgressGame();
    const pub = publicGameStateFor(game, "spec-socket", { spectator: true });
    const bobView = pub.players.find(p => p.id === b.id);
    assert.equal(bobView.hasDropped, true);
    assert.equal(bobView.meldedGroups.length, 1, "public melds are visible");
    assert.equal(bobView.meldedGroups[0].cards.length, 3);
    assert.equal(pub.discardTop, game.discardPile[0] || null);
    assert.equal(pub.discardCount, game.discardPile.length);
    assert.ok(!("discardPile" in pub), "full discard pile is not sent (only top + count)");
    assert.ok(pub.log.length <= 30, "log capped for public state");
  });

  test("seated player sees own cards, others hidden, and receives the invite token", () => {
    const { game, a, b } = inProgressGame();
    const pub = publicGameStateFor(game, "socket-a");
    assert.equal(pub.spectator, false);
    assert.equal(pub.viewerSeatId, a.id);
    assert.equal(pub.inviteToken, "super-secret-token", "seated players get the invite token");
    const aliceView = pub.players.find(p => p.id === a.id);
    const bobView = pub.players.find(p => p.id === b.id);
    assert.ok(aliceView.cards.length > 0, "own cards visible");
    assert.equal(bobView.cards.length, 0, "other hands hidden");
    assert.ok(bobView.cardCount > 0, "other card counts visible");
  });

  // F10.1-a (Fase 10, approved): a socket that lost its seat (C7 timeout
  // conversion or reconnect-grace takeover clears seat.socketId) stays in the
  // Socket.IO room and keeps receiving game_state with spectator=false. The
  // invite token must NOT reach such seat-less sockets — it bypasses the room
  // password on join_room, and invite rotation must be able to evict them.
  test("seat-less non-spectator socket (post-takeover limbo) receives no invite token", () => {
    const { game, a } = inProgressGame();
    // Simulate convertHumanToBot: seat becomes a bot and clears socketId,
    // while the socket remains connected and inside the room (limbo).
    const seat = game.players.find(p => p.id === a.id);
    seat.type = "bot";
    seat.socketId = null;
    const pub = publicGameStateFor(game, "socket-a", { spectator: false });
    assert.equal(pub.viewerSeatId, null, "limbo socket has no viewer seat");
    assert.equal(pub.spectator, false, "limbo socket is not flagged as spectator");
    assert.equal(pub.inviteToken, undefined, "seat-less sockets never receive the invite token");
    const serialized = JSON.stringify(pub);
    assert.ok(!serialized.includes("super-secret-token"), "token absent from the serialized DTO");
  });

  test("spectator count is exposed and tracks the spectators set", () => {
    const { code, game } = createRoom("spec-host-sock", "Host");
    game.phase = PHASE.DRAW; // in-game so spectate is meaningful
    const s1 = "spec-1", s2 = "spec-2";
    spectateRoom(code, s1);
    spectateRoom(code, s2);
    let pub = publicGameStateFor(game, s1, { spectator: true });
    assert.equal(pub.spectatorCount, 2);
    unspectateRoom(code, s1);
    pub = publicGameStateFor(game, s2, { spectator: true });
    assert.equal(pub.spectatorCount, 1);
    assert.ok(getRoom(code).spectators.has(s2));
  });

  test("contra state shared with spectators includes the card but no hands", () => {
    const { game } = inProgressGame();
    game.phase = PHASE.CONTRA;
    game.turn = "seat3";
    game.contra = { cardId: game.discardPile[0].id, discardedBy: "seat1", pendingTurn: "seat4", queue: ["seat3"] };
    const pub = publicGameStateFor(game, "spec-socket", { spectator: true });
    assert.ok(pub.contra, "contra window visible");
    assert.equal(pub.contra.card.id, game.discardPile[0].id, "contra card included");
    for (const p of pub.players) assert.equal(p.cards.length, 0);
  });
});
