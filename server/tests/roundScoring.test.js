// F2 — round end, scoring and GAME_END characterization/regression tests.
// Phase 3 updated the C2 tie-break characterization (mixed cascade) and the
// nextRound test (A6 unanimous vote); the A4 exit-path matrix below is the
// regression coverage required by the Phase 3 gate.

import { test, describe } from "node:test";
import assert from "node:assert/strict";

import {
  createEmptyGame, addHuman, addBot, requestStartGame, requestNewGame,
  endRound, nextRound, meldCards, addToMeld, addToMeldMany, discardCard,
  dealRound,
} from "../src/engine/gameEngine.js";
import { cardPoints } from "../src/engine/scoring.js";
import { ROUNDS, PHASE } from "../../shared/constants.js";
import { rigStarterToSeat1 } from "./helpers/dealRig.js";

// A5: deterministic starter (seat1) for the tests below.
rigStarterToSeat1();

const card = (value, suit, id) => ({ id: id || `${value}${suit}-${Math.random()}`, value, suit, isJoker: false });
const joker = (id = "J1") => ({ id, value: "JKR", suit: "★", isJoker: true });

function fullGame(roundIndex = 0) {
  const game = createEmptyGame("SCORE1");
  const a = addHuman(game, "socket-a", "Alice");
  const b = addHuman(game, "socket-b", "Bob");
  addBot(game); addBot(game);
  requestStartGame(game, a.id);
  requestStartGame(game, b.id);
  if (roundIndex !== 0) dealRound(game, roundIndex);
  return { game, a, b };
}

describe("F2 — endRound scoring", () => {
  test("winner scores 0, others score the points of their remaining cards", () => {
    const { game, a, b } = fullGame(0);
    const alice = game.players.find(p => p.id === a.id);
    const bob = game.players.find(p => p.id === b.id);
    alice.cards = [card("A", "♠", "a1"), card("7", "♥", "a2")]; // 20 + 7 = 27
    bob.cards = [joker("j1"), card("K", "♦", "b1")];            // 50 + 10 = 60
    game.players[2].cards = [card("3", "♣", "c1")];             // bot: 3
    game.players[3].cards = [];                                 // bot: 0

    endRound(game, b.id);

    assert.deepEqual(game.scores[0], [27, 0, 3, 0]);
    assert.equal(game.phase, PHASE.ROUND_END, "not the last round -> round_end");
    assert.equal(game.contra, null);
    assert.equal(game.finalRanking, null);
    assert.ok(game.log.some(m => m.includes("Bob venceu a mão")));
  });

  test("cardPoints values used by scoring", () => {
    assert.equal(cardPoints(joker()), 50);
    assert.equal(cardPoints(card("A", "♠")), 20);
    assert.equal(cardPoints(card("K", "♠")), 10);
    assert.equal(cardPoints(card("10", "♠")), 10);
    assert.equal(cardPoints(card("4", "♠")), 4);
  });

  test("last round ends the game and builds the final ranking", () => {
    const { game, a, b } = fullGame(6); // round index 6 = last
    game.scores = [
      [10, 20, 30, 40],
      [5, 5, 5, 5],
      null, null, null, null, null, // endRound fills index 6 below
    ];
    game.players.forEach(p => { p.cards = [card("2", "♣")]; }); // 2 points each
    endRound(game, a.id);

    assert.equal(game.phase, PHASE.GAME_END);
    assert.ok(Array.isArray(game.finalRanking));
    assert.equal(game.finalRanking.length, 4);
    // endRound overwrites scores[6] with this round: winner 0, others 2 each.
    // Totals: seat1 = 10+5+0 = 15, seat2 = 20+5+2 = 27,
    // seat3 = 30+5+2 = 37, seat4 = 40+5+2 = 47.
    const totals = Object.fromEntries(game.finalRanking.map(r => [r.playerId, r.total]));
    assert.equal(totals[a.id], 15);
    assert.equal(totals[b.id], 27);
    // Ranking sorted ascending by total.
    const sorted = game.finalRanking.map(r => r.total);
    assert.deepEqual([...sorted].sort((x, y) => x - y), sorted);
    assert.equal(game.finalRanking[0].playerId, a.id, "lowest total wins");
    assert.ok(game.log.some(m => m.includes("venceu o jogo")));
  });

  test("C2 level 2: equal totals and equal round-7 points — who went out in round 7 ranks higher", () => {
    const { game, a, b } = fullGame(6);
    game.scores = [null, null, null, null, null, null, null];
    // Equal totals for Alice (seat1) and Bob (seat2): both 0 points, and equal
    // round-7 points (everyone holds an empty hand -> 0). Alice goes out
    // (endRound winner), Bob does not — the C2 cascade ranks Alice first.
    game.players.forEach(p => { p.cards = []; });
    endRound(game, a.id);
    assert.equal(game.phase, PHASE.GAME_END);
    const ids = game.finalRanking.map(r => r.playerId);
    assert.ok(ids.indexOf(a.id) < ids.indexOf(b.id), "who went out in round 7 wins the tie");
    const alice = game.finalRanking.find(r => r.playerId === a.id);
    const bob = game.finalRanking.find(r => r.playerId === b.id);
    assert.equal(alice.wentOutLastRound, true);
    assert.equal(bob.wentOutLastRound, false);
    assert.equal(alice.position, 1);
    assert.ok(bob.position > 1);
  });

  test("final ranking excludes empty seats", () => {
    const game = createEmptyGame("SCORE2");
    const a = addHuman(game, "socket-a", "Alice");
    addBot(game);
    // seats 3 and 4 stay empty
    game.roundIndex = 6;
    game.phase = PHASE.DISCARD;
    game.players.forEach(p => { p.cards = []; });
    endRound(game, a.id);
    assert.equal(game.finalRanking.length, 2, "only occupied seats are ranked");
  });
});

describe("F2 — nextRound and new-game vote", () => {
  test("A6: nextRound from ROUND_END requires the unanimous vote of every human", () => {
    const { game, a, b } = fullGame(0);
    game.players.forEach(p => { p.cards = []; });
    endRound(game, a.id);
    assert.equal(game.phase, PHASE.ROUND_END);

    // No voter and humans present -> no-op (nobody may skip the vote).
    nextRound(game);
    assert.equal(game.roundIndex, 0, "no vote registered -> round does not advance");
    assert.equal(game.phase, PHASE.ROUND_END);

    // First human votes — not unanimous yet (Bob has not voted).
    nextRound(game, a.id);
    assert.equal(game.roundIndex, 0);
    assert.equal(game.phase, PHASE.ROUND_END);
    assert.ok(game.log.some(m => m.includes("pronto para a próxima mão (1/2)")));

    // Second human votes — unanimous -> the next round is dealt.
    nextRound(game, b.id);
    assert.equal(game.roundIndex, 1);
    assert.equal(game.phase, PHASE.DRAW);
    assert.equal(game.players[0].cards.length, ROUNDS[1].cards);
    assert.ok(game.scores[0], "previous round scores kept");
    assert.deepEqual(game.ready.nextRound, {}, "votes reset for the new round");
  });

  test("A6: bots are auto-ready — one human plus bots advances on a single vote", () => {
    const game = createEmptyGame("SCORE3");
    const a = addHuman(game, "socket-a", "Alice");
    addBot(game); addBot(game); addBot(game);
    requestStartGame(game, a.id);
    game.players.forEach(p => { p.cards = []; });
    endRound(game, a.id);
    assert.equal(game.phase, PHASE.ROUND_END);

    nextRound(game, a.id);
    assert.equal(game.roundIndex, 1, "the only human voted; bots are auto-ready");
    assert.equal(game.phase, PHASE.DRAW);
  });

  test("A6: bot-only rooms advance without voters; bots cannot vote", () => {
    const game = createEmptyGame("SCORE4");
    addBot(game); addBot(game); addBot(game); addBot(game);
    dealRound(game, 0);
    game.players.forEach(p => { p.cards = []; });
    endRound(game, "seat1");
    assert.equal(game.phase, PHASE.ROUND_END);

    nextRound(game); // no humans at all -> nothing to wait for
    assert.equal(game.roundIndex, 1);
    assert.equal(game.phase, PHASE.DRAW);

    game.players.forEach(p => { p.cards = []; });
    endRound(game, "seat1");
    const bot = game.players.find(p => p.type === "bot");
    assert.throws(() => nextRound(game, bot.id), /Só os humanos/);
  });

  test("nextRound mid-round is rejected", () => {
    const { game, a } = fullGame(0);
    assert.throws(() => nextRound(game, a.id), /a mão ainda está em jogo/i);
  });

  test("GAME_END new game requires every human to vote; bots never block", () => {
    const { game, a, b } = fullGame(6);
    game.players.forEach(p => { p.cards = []; });
    endRound(game, a.id);
    assert.equal(game.phase, PHASE.GAME_END);

    // nextRound without a player is a no-op at GAME_END.
    nextRound(game);
    assert.equal(game.phase, PHASE.GAME_END);

    requestNewGame(game, a.id);
    assert.equal(game.phase, PHASE.GAME_END, "one of two humans is not enough");
    requestNewGame(game, b.id);
    assert.equal(game.phase, PHASE.DRAW, "all humans ready -> new game starts");
    assert.equal(game.roundIndex, 0);
    assert.deepEqual(game.scores, Array(7).fill(null), "scores reset");
  });

  test("requestNewGame rejects non-humans and wrong phase", () => {
    const { game, a } = fullGame(0);
    assert.throws(() => requestNewGame(game, a.id), /ainda não terminou/i);
    game.phase = PHASE.GAME_END;
    const bot = game.players.find(p => p.type === "bot");
    assert.throws(() => requestNewGame(game, bot.id), /Só os humanos/);
  });
});

describe("F2 — round exit paths (A4 characterization: exits without a final discard)", () => {
  function craftedGame() {
    const { game, a, b } = fullGame(0);
    game.initialDiscardOfferPending = false;
    return { game, a, b };
  }

  test("meldCards using all remaining cards ends the round with no discard", () => {
    const { game, a } = craftedGame();
    const me = game.players.find(p => p.id === a.id);
    me.cards = [
      card("5", "♠", "a"), card("5", "♥", "b"), card("5", "♦", "c"),
      card("9", "♠", "d"), card("9", "♥", "e"), card("9", "♦", "f"),
    ];
    game.turn = a.id;
    game.phase = PHASE.DISCARD;
    meldCards(game, a.id, ["a", "b", "c", "d", "e", "f"]);
    assert.equal(me.cards.length, 0);
    assert.equal(game.phase, PHASE.ROUND_END, "round ends immediately, no discard needed");
    assert.equal(game.scores[0][0], 0, "winner scores 0");
  });

  test("addToMeld placing the last card ends the round with no discard", () => {
    const { game, a, b } = craftedGame();
    const me = game.players.find(p => p.id === a.id);
    const target = game.players.find(p => p.id === b.id);
    target.hasDropped = true;
    target.meldedGroups = [{ type: "trio", cards: [card("5", "♠", "t1"), card("5", "♥", "t2"), card("5", "♦", "t3")] }];
    me.hasDropped = true;
    me.cards = [card("5", "♣", "x1")];
    game.turn = a.id;
    game.phase = PHASE.DISCARD;
    addToMeld(game, a.id, "x1", b.id, 0);
    assert.equal(me.cards.length, 0);
    assert.equal(game.phase, PHASE.ROUND_END);
  });

  test("addToMeldMany placing the last cards ends the round with no discard", () => {
    const { game, a, b } = craftedGame();
    const me = game.players.find(p => p.id === a.id);
    const target = game.players.find(p => p.id === b.id);
    target.hasDropped = true;
    target.meldedGroups = [{ type: "trio", cards: [card("5", "♠", "t1"), card("5", "♥", "t2"), card("5", "♦", "t3")] }];
    me.hasDropped = true;
    me.cards = [card("5", "♣", "x1"), card("5", "♠", "x2")];
    game.turn = a.id;
    game.phase = PHASE.DISCARD;
    addToMeldMany(game, a.id, ["x1", "x2"], b.id, 0);
    assert.equal(me.cards.length, 0);
    assert.equal(game.phase, PHASE.ROUND_END);
  });

  test("discardCard with the last card after opening also ends the round (exit WITH discard)", () => {
    const { game, a } = craftedGame();
    const me = game.players.find(p => p.id === a.id);
    me.hasDropped = true;
    me.meldedGroups = [{ type: "trio", cards: [card("5", "♠", "t1"), card("5", "♥", "t2"), card("5", "♦", "t3")] }];
    me.cards = [card("2", "♣", "x1")];
    game.turn = a.id;
    game.phase = PHASE.DISCARD;
    discardCard(game, a.id, "x1");
    assert.equal(game.discardPile[0].id, "x1", "the last card was discarded");
    assert.equal(game.phase, PHASE.ROUND_END);
  });

  test("opening with cards left over does NOT end the round", () => {
    const { game, a } = craftedGame();
    const me = game.players.find(p => p.id === a.id);
    me.cards = [
      card("5", "♠", "a"), card("5", "♥", "b"), card("5", "♦", "c"),
      card("9", "♠", "d"), card("9", "♥", "e"), card("9", "♦", "f"),
      card("2", "♣", "g"),
    ];
    game.turn = a.id;
    game.phase = PHASE.DISCARD;
    meldCards(game, a.id, ["a", "b", "c", "d", "e", "f"]);
    assert.equal(me.cards.length, 1);
    assert.notEqual(game.phase, PHASE.ROUND_END, "still holding a card -> round continues");
    assert.equal(me.hasDropped, true);
  });
});

describe("E2 — structured events dual-format (Phase 1)", () => {
  test("public state carries both the PT log and structured events", async () => {
    const { createEmptyGame, addHuman, addBot, requestStartGame, drawDeck, discardCard, publicGameStateFor } = await import("../src/engine/gameEngine.js");
    const game = createEmptyGame("E2TEST");
    const a = addHuman(game, "sa", "Alice");
    const b = addHuman(game, "sb", "Bob");
    addBot(game); addBot(game);
    requestStartGame(game, a.id); requestStartGame(game, b.id);
    game.initialDiscardOfferPending = false;
    game.turn = a.id; game.phase = PHASE.DRAW;
    drawDeck(game, a.id);
    const cardId = game.players.find(p => p.id === a.id).cards[0].id;
    discardCard(game, a.id, cardId);
    const pub = publicGameStateFor(game, "sa");
    assert.ok(Array.isArray(pub.events) && pub.events.length >= 2, "structured events present");
    assert.ok(pub.log.length >= 2, "PT log still present (dual-format)");
    const types = pub.events.map(e => e.type);
    assert.ok(types.includes("draw") && types.includes("discard"));
    const draw = pub.events.find(e => e.type === "draw");
    assert.equal(draw.source, "deck");
    assert.equal(draw.playerId, a.id);
    const discard = pub.events.find(e => e.type === "discard");
    assert.equal(discard.cardId, cardId);
  });

  test("contra passes record a structured event without adding a PT log line", async () => {
    const { createEmptyGame, addHuman, addBot, requestStartGame, passContra, publicGameStateFor } = await import("../src/engine/gameEngine.js");
    const game = createEmptyGame("E2PASS");
    const a = addHuman(game, "sa", "Alice");
    const b = addHuman(game, "sb", "Bob");
    addBot(game); addBot(game);
    requestStartGame(game, a.id); requestStartGame(game, b.id);
    game.phase = PHASE.CONTRA;
    game.turn = b.id;
    // Queue with 2 deciders: Bob's pass only advances the queue (the window
    // does not resolve), so no auto-draw log line is produced either.
    game.contra = { cardId: game.discardPile[0].id, discardedBy: a.id, pendingTurn: a.id, queue: [b.id, a.id] };
    const logBefore = game.log.length;
    passContra(game, b.id);
    assert.equal(game.log.length, logBefore, "no PT log line added for the pass");
    assert.equal(game.phase, PHASE.CONTRA);
    assert.equal(game.turn, a.id);
    const pub = publicGameStateFor(game, "sa");
    assert.ok(pub.events.some(e => e.type === "contra_pass" && e.playerId === b.id));
  });
});
