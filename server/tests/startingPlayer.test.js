// A5 (Phase 3) — starting player: round 0 flips cards one at a time (one per
// player, cycling through turn order) until a King of Hearts appears; that
// player starts and the flipped cards return to the deck before the deal.
// Later rounds rotate the starter to the right = the next seat in TURN_ORDER
// (the same direction play runs — user decision, Phase 3), without inverting
// play. Turn order and the exhaustion tie-break derive from state, not from
// a fixed seat1.

import { test, describe } from "node:test";
import assert from "node:assert/strict";

import {
  createEmptyGame, addBot, dealRound, drawFromDeck,
  setDealShuffleForTests, publicGameStateFor,
} from "../src/engine/gameEngine.js";
import { ROUNDS, PHASE, TURN_ORDER } from "../../shared/constants.js";
import { FREE_DISCARD_FROM, contraNeedsPenalty } from "../../shared/rules.js";

const card = (id, value, suit) => ({ id, value, suit, isJoker: false });

function botGame(code = "A5GAME") {
  const game = createEmptyGame(code);
  addBot(game); addBot(game); addBot(game); addBot(game);
  return game;
}

// Rigs the deal shuffle so the King of Hearts sits at a chosen flip position
// (0-based). Flip card i goes to turnOrder[i % 4].
function rigKingAtFlipIndex(index) {
  setDealShuffleForTests((cards) => {
    const out = [...cards];
    const kIdx = out.findIndex(c => c.value === "K" && c.suit === "♥");
    const [king] = out.splice(kIdx, 1);
    out.splice(index, 0, king);
    return out;
  });
}

describe("A5 — King of Hearts flip (round 0)", () => {
  test("the player who receives the King of Hearts starts; flipped cards return to the deck", () => {
    // K♥ at flip index 5 -> turnOrder[5 % 4] = turnOrder[1] = seat4 starts.
    rigKingAtFlipIndex(5);
    try {
      const game = botGame();
      dealRound(game, 0);
      assert.equal(game.starterSeatId, "seat4", "seat4 received the K♥ (flip card 6 of 1-based)");
      assert.equal(game.turn, "seat4", "the round starts on the K♥ receiver");
      assert.equal(game.phase, PHASE.DRAW);
      // Flip record is public state for the client animation.
      assert.ok(game.openingFlip, "openingFlip recorded");
      assert.equal(game.openingFlip.cards.length, 6, "6 cards flipped (indices 0..5)");
      assert.equal(game.openingFlip.starterSeatId, "seat4");
      assert.equal(game.openingFlip.cards[5].card.value, "K");
      assert.equal(game.openingFlip.cards[5].card.suit, "♥");
      assert.deepEqual(game.openingFlip.cards.map(f => f.seatId),
        [TURN_ORDER[0], TURN_ORDER[1], TURN_ORDER[2], TURN_ORDER[3], TURN_ORDER[0], TURN_ORDER[1]],
        "one card per player, cycling through turn order");
      // Card conservation: 158 cards total after flip + deal.
      const total = game.drawPile.length + game.discardPile.length +
        game.players.reduce((s, p) => s + p.cards.length, 0);
      assert.equal(total, 158, "flipped cards returned to the deck before the deal");
      // The K♥ itself is back in the deck or dealt — never duplicated/lost.
      const kings = [
        ...game.drawPile, ...game.discardPile,
        ...game.players.flatMap(p => p.cards),
      ].filter(c => c.value === "K" && c.suit === "♥");
      assert.equal(kings.length, 3, "all three K♥ copies still exist exactly once");
      // Log + public state carry the flip for the client.
      assert.ok(game.log.some(m => m.includes("Rei de Copas")), "flip logged");
      const pub = publicGameStateFor(game, "nobody", { spectator: true });
      assert.ok(pub.openingFlip && pub.openingFlip.cards.length === 6, "flip sequence is public");
      assert.equal(pub.starterSeatId, "seat4");
    } finally {
      setDealShuffleForTests(null);
    }
  });

  test("K♥ as the very first flip card makes turnOrder[0] (seat1) start", () => {
    rigKingAtFlipIndex(0);
    try {
      const game = botGame("A5GAME2");
      dealRound(game, 0);
      assert.equal(game.starterSeatId, "seat1");
      assert.equal(game.turn, "seat1");
      assert.equal(game.openingFlip.cards.length, 1);
    } finally {
      setDealShuffleForTests(null);
    }
  });
});

describe("A5 — starter rotation on later rounds", () => {
  test("rounds 1+ rotate the starter to the next seat in TURN_ORDER (to the right)", () => {
    rigKingAtFlipIndex(0); // round 0 starts at seat1
    try {
      const game = botGame("A5GAME3");
      dealRound(game, 0);
      assert.equal(game.starterSeatId, "seat1");
      const expected = ["seat1", "seat4", "seat3", "seat2", "seat1", "seat4", "seat3"];
      for (let r = 1; r < ROUNDS.length; r++) {
        dealRound(game, r);
        assert.equal(game.starterSeatId, expected[r], `round ${r} starter rotates to the right`);
        assert.equal(game.turn, expected[r], `round ${r} turn starts on the rotated starter`);
        assert.equal(game.phase, PHASE.DRAW);
        assert.equal(game.openingFlip, null, "no flip after round 0");
      }
    } finally {
      setDealShuffleForTests(null);
    }
  });

  test("play direction is NOT inverted: nextTurn still follows TURN_ORDER from any starter", () => {
    rigKingAtFlipIndex(2); // round 0 starter = turnOrder[2] = seat3
    try {
      const game = botGame("A5GAME4");
      dealRound(game, 0);
      assert.equal(game.starterSeatId, "seat3");
      dealRound(game, 1);
      // Rotation follows TURN_ORDER: seat3 -> seat2 (next in cycle), and play
      // from seat2 continues seat2 -> seat1 -> seat4 (unchanged direction).
      assert.equal(game.starterSeatId, "seat2");
      assert.equal(TURN_ORDER[(TURN_ORDER.indexOf("seat2") + 1) % 4], "seat1");
    } finally {
      setDealShuffleForTests(null);
    }
  });
});

describe("A5 — derived state instead of fixed seat1", () => {
  test("exhaustion tie-break starts from the round starter, not seat1", () => {
    rigKingAtFlipIndex(1); // round 0 starter = turnOrder[1] = seat4
    try {
      const game = botGame("A5GAME5");
      dealRound(game, 0);
      assert.equal(game.starterSeatId, "seat4");
      // Craft equal-point hands for seat1 and seat2; the tie-break must walk
      // the round order starting at seat4: seat4, seat3, seat2, seat1 — so
      // seat2 (before seat1 in that walk) wins the tie.
      const seat = id => game.players.find(p => p.id === id);
      seat("seat1").cards = [card("e1", "5", "♠")]; // 5
      seat("seat2").cards = [card("e2", "5", "♥")]; // 5 (tie)
      seat("seat3").cards = [card("e3", "A", "♦")]; // 25
      seat("seat4").cards = [card("e4", "K", "♣")]; // 10
      game.drawPile = [];
      game.discardPile = [card("eTop", "9", "♣")];
      game.turn = "seat4";
      game.phase = PHASE.DRAW;

      drawFromDeck(game, "seat4"); // total exhaustion -> endRoundByExhaustion

      assert.equal(game.phase, PHASE.ROUND_END);
      // scores array is indexed by players array order: seat1..seat4.
      assert.deepEqual(game.scores[0], [5, 0, 25, 10], "seat2 wins the tie: round order from seat4 reaches seat2 before seat1");
    } finally {
      setDealShuffleForTests(null);
    }
  });

  test("contra penalty rule is invariant under starter rotation (cycle adjacency)", () => {
    // FREE_DISCARD_FROM maps each seat to its predecessor in the TURN_ORDER
    // cycle — rotating the starter does not change cycle adjacency, so the
    // penalty rule needs no change (verified, not modified).
    for (let i = 0; i < TURN_ORDER.length; i++) {
      const seat = TURN_ORDER[i];
      const prev = TURN_ORDER[(i - 1 + TURN_ORDER.length) % TURN_ORDER.length];
      assert.equal(FREE_DISCARD_FROM[seat], prev);
      assert.ok(!contraNeedsPenalty(seat, prev), `${seat} buys ${prev} free`);
      const other = TURN_ORDER[(i + 1) % TURN_ORDER.length];
      assert.ok(contraNeedsPenalty(seat, other), `${seat} buys ${other} with penalty`);
    }
    assert.ok(contraNeedsPenalty("seat1", "initial"), "initial offer always costs a penalty");
  });

  test("a fresh game dealt directly at a later round falls back to turnOrder[0]", () => {
    // Defensive fallback: dealRound(game, r>0) with no previous starter.
    setDealShuffleForTests(null);
    const game = botGame("A5GAME6");
    dealRound(game, 3);
    assert.equal(game.starterSeatId, "seat1", "no previous starter -> turnOrder[0]");
    assert.equal(game.turn, "seat1");
  });
});
