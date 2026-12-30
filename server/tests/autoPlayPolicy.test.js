// A1 (Phase 3) — auto-play with the approved shared policy, executed in full
// within ONE timeout window (user decision, Phase 3): on a DISCARD-window
// timeout the engine opens a valid contract, places cards on public melds,
// goes out if the hand empties, and otherwise discards the least useful
// card — reusing the botAI helpers (findContractMelds / tryAutoPlaceOnMelds /
// chooseBestDiscard) instead of duplicating logic. DRAW windows still draw
// and CONTRA windows still pass.

import { test, describe } from "node:test";
import assert from "node:assert/strict";

import {
  createEmptyGame, addHuman, addBot, requestStartGame, autoPlayTurn,
} from "../src/engine/gameEngine.js";
import { ROUNDS, PHASE } from "../../shared/constants.js";
import { rigStarterToSeat1 } from "./helpers/dealRig.js";

rigStarterToSeat1();

const card = (id, value, suit) => ({ id, value, suit, isJoker: false });

// One human (seat1) + three bots, game started, opening offer disabled.
function startedGame(code = "A1GAME") {
  const game = createEmptyGame(code);
  const a = addHuman(game, "socket-a", "Alice");
  addBot(game); addBot(game); addBot(game);
  requestStartGame(game, a.id);
  game.initialDiscardOfferPending = false;
  return { game, a };
}

describe("A1 — auto-play discard window runs the full approved policy", () => {
  test("opens a valid contract, then discards the least useful card — all in one window", () => {
    const { game, a } = startedGame();
    const me = game.players.find(p => p.id === a.id);
    // Round 0 contract = 2 trios. Hand: 3 fives + 3 nines + 2 loose cards.
    me.cards = [
      card("f1", "5", "♠"), card("f2", "5", "♥"), card("f3", "5", "♦"),
      card("n1", "9", "♠"), card("n2", "9", "♥"), card("n3", "9", "♦"),
      card("x1", "2", "♣"), card("x2", "3", "♦"),
    ];
    game.turn = a.id;
    game.phase = PHASE.DISCARD;

    assert.ok(autoPlayTurn(game), "auto-play acted");

    assert.equal(me.hasDropped, true, "contract opened on timeout");
    assert.equal(me.meldedGroups.length, 2, "two trios opened");
    assert.equal(me.cards.length, 1, "opened 6 cards, discarded 1 of the 2 loose cards");
    assert.ok(game.log.some(m => m.includes("abre o contrato automaticamente")), "opening logged");
    assert.ok(game.log.some(m => m.includes("descarta") && m.includes("automaticamente")), "discard logged");
    assert.notEqual(game.turn, a.id, "turn passed on after the discard");
    assert.notEqual(game.phase, PHASE.ROUND_END, "hand not empty -> round continues");
  });

  test("opening with the whole hand ends the round immediately (no discard needed)", () => {
    const { game, a } = startedGame("A1GAME2");
    const me = game.players.find(p => p.id === a.id);
    me.cards = [
      card("f1", "5", "♠"), card("f2", "5", "♥"), card("f3", "5", "♦"),
      card("n1", "9", "♠"), card("n2", "9", "♥"), card("n3", "9", "♦"),
    ];
    game.turn = a.id;
    game.phase = PHASE.DISCARD;

    assert.ok(autoPlayTurn(game));

    assert.equal(me.cards.length, 0);
    assert.equal(game.phase, PHASE.ROUND_END, "round ends on the opening — A4 exit with no final discard");
    assert.equal(game.scores[0][0], 0, "winner scores 0");
  });

  test("already open: places cards on public melds and goes out with no discard", () => {
    const { game, a } = startedGame("A1GAME3");
    const me = game.players.find(p => p.id === a.id);
    const bot = game.players.find(p => p.type === "bot");
    // Public trio of fives on a bot; Alice (already open) holds the 4th five.
    bot.hasDropped = true;
    bot.meldedGroups = [{ type: "trio", cards: [card("t1", "5", "♠"), card("t2", "5", "♥"), card("t3", "5", "♦")] }];
    me.hasDropped = true;
    me.meldedGroups = [{ type: "trio", cards: [card("m1", "9", "♠"), card("m2", "9", "♥"), card("m3", "9", "♦")] }];
    me.cards = [card("x1", "5", "♣")];
    game.turn = a.id;
    game.phase = PHASE.DISCARD;

    assert.ok(autoPlayTurn(game));

    assert.equal(me.cards.length, 0, "the five was placed on the public trio");
    assert.equal(bot.meldedGroups[0].cards.length, 4, "public meld grew");
    assert.equal(game.phase, PHASE.ROUND_END, "hand emptied by placing -> round won with no discard (A4)");
    assert.ok(game.log.some(m => m.includes("ficou sem cartas")), "going out logged");
  });

  test("already open with no fitting card: just discards the least useful", () => {
    const { game, a } = startedGame("A1GAME4");
    const me = game.players.find(p => p.id === a.id);
    me.hasDropped = true;
    me.meldedGroups = [{ type: "trio", cards: [card("m1", "9", "♠"), card("m2", "9", "♥"), card("m3", "9", "♦")] }];
    me.cards = [card("x1", "2", "♣"), card("x2", "K", "♦")];
    game.turn = a.id;
    game.phase = PHASE.DISCARD;
    const pileBefore = game.discardPile.length;

    assert.ok(autoPlayTurn(game));

    assert.equal(me.cards.length, 1, "one card discarded");
    assert.equal(game.discardPile.length, pileBefore + 1);
    assert.equal(me.hasDropped, true, "no re-opening attempt");
    assert.ok(!game.log.some(m => m.includes("abre o contrato")), "no opening when already open");
  });

  test("no valid contract and not open: discards the least useful card without opening", () => {
    const { game, a } = startedGame("A1GAME5");
    const me = game.players.find(p => p.id === a.id);
    // Scattered low cards — no trio, no sequence (round 0 needs 2 trios).
    me.cards = [
      card("x1", "2", "♠"), card("x2", "4", "♥"), card("x3", "6", "♦"),
      card("x4", "8", "♣"), card("x5", "10", "♠"), card("x6", "3", "♥"),
      card("x7", "5", "♦"), card("x8", "7", "♣"),
    ];
    game.turn = a.id;
    game.phase = PHASE.DISCARD;

    assert.ok(autoPlayTurn(game));

    assert.equal(me.hasDropped, false, "nothing to open");
    assert.equal(me.cards.length, 7, "exactly one card discarded");
    assert.ok(game.log.some(m => m.includes("descarta") && m.includes("automaticamente")));
  });
});

describe("A1 — draw and contra windows keep their semantics", () => {
  test("DRAW window still draws from the deck", () => {
    const { game, a } = startedGame("A1GAME6");
    const me = game.players.find(p => p.id === a.id);
    const before = me.cards.length;
    game.turn = a.id;
    game.phase = PHASE.DRAW;

    assert.ok(autoPlayTurn(game));

    assert.equal(me.cards.length, before + 1, "drew one card");
    assert.equal(game.phase, PHASE.DISCARD);
    assert.equal(game.turn, a.id);
  });

  test("CONTRA window still passes", () => {
    const { game, a } = startedGame("A1GAME7");
    const bot = game.players.find(p => p.type === "bot");
    game.phase = PHASE.CONTRA;
    game.turn = a.id;
    game.contra = { cardId: game.discardPile[0].id, discardedBy: bot.id, pendingTurn: bot.id, queue: [a.id] };

    assert.ok(autoPlayTurn(game));

    assert.ok(game.log.some(m => m.includes("passa automaticamente")), "pass logged");
    assert.notEqual(game.phase, PHASE.CONTRA, "contra window resolved");
  });
});
