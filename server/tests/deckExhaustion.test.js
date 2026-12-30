// A3/C6 (Phase 2) — deck exhaustion through the single drawFromDeck path.
// Every way a card leaves the deck must either reshuffle the discard pile
// (keeping the top discard) or end the round scored — never throw
// "Monte vazio" and never silently skip (the old buyContra penalty omit).

import { test, describe } from "node:test";
import assert from "node:assert/strict";

import { ROUNDS, PHASE } from "../../shared/constants.js";
import {
  createEmptyGame, addHuman, addBot, requestStartGame, dealRound,
  drawDeck, drawFromDeck, playBotTurn, buyContra, autoPlayTurn,
} from "../src/engine/gameEngine.js";
import { rigStarterToSeat1 } from "./helpers/dealRig.js";

// A5: the round-0 starter is now decided by the King-of-Hearts flip (random
// per deal). These tests assume seat1 (Alice) starts, so rig the deal shuffle
// to make the first flipped card a K♥ dealt to seat1.
rigStarterToSeat1();

const card = (id, value, suit) => ({ id, value, suit, isJoker: false });

function countAllCards(game) {
  let total = game.drawPile.length + game.discardPile.length;
  for (const p of game.players) {
    total += p.cards.length;
    for (const g of p.meldedGroups || []) total += (g.cards || []).length;
  }
  return total;
}

// One human (seat1) + one human (seat2) + two bots, game started, opening
// offer disabled so drawDeck maps to a plain deck draw.
function startedGame() {
  const game = createEmptyGame("DECK01");
  const a = addHuman(game, "socket-a", "Alice");
  const b = addHuman(game, "socket-b", "Bob");
  addBot(game); addBot(game);
  requestStartGame(game, a.id);
  requestStartGame(game, b.id);
  game.initialDiscardOfferPending = false;
  return { game, a, b };
}

// Four bots with a dealt round (no humans needed for dealRound/playBotTurn).
function botGame() {
  const game = createEmptyGame("DECK02");
  addBot(game); addBot(game); addBot(game); addBot(game);
  dealRound(game, 0);
  game.initialDiscardOfferPending = false;
  return game;
}

describe("A3/C6 — drawFromDeck single path", () => {
  test("draws normally when the deck has cards (no reshuffle)", () => {
    const { game, a } = startedGame();
    const before = countAllCards(game);
    const deckBefore = game.drawPile.length;
    const drawn = drawFromDeck(game, a.id);
    assert.ok(drawn, "a card was drawn");
    assert.equal(game.drawPile.length, deckBefore - 1);
    assert.ok(a.cards.some(c => c.id === drawn.id));
    assert.equal(countAllCards(game), before, "card conservation holds");
    assert.ok(!game.log.some(m => m.includes("Baralho esgotado")), "no reshuffle logged");
  });

  test("empty deck reshuffles the discard keeping the top card", () => {
    const { game, a } = startedGame();
    const top = game.discardPile[0];
    const c1 = card("X1", "2", "♠");
    const c2 = card("X2", "3", "♠");
    game.drawPile = [];
    game.discardPile = [top, c1, c2];
    const before = countAllCards(game);

    const drawn = drawFromDeck(game, a.id);

    assert.ok(drawn, "a card was drawn after the reshuffle");
    assert.ok([c1.id, c2.id].includes(drawn.id), "the drawn card comes from the recycled discard");
    assert.equal(game.discardPile.length, 1, "only the top discard remains on the pile");
    assert.equal(game.discardPile[0].id, top.id, "top discard preserved");
    assert.equal(game.drawPile.length, 1, "the other recycled card stays in the deck");
    assert.equal(countAllCards(game), before, "card conservation holds across the reshuffle");
    assert.ok(game.log.some(m => m.includes("Baralho esgotado")), "reshuffle logged");
    assert.ok((game.events || []).some(e => e.type === "reshuffle"), "structured reshuffle event emitted");
  });

  test("total exhaustion ends the round scored; lowest hand points wins", () => {
    const { game, a } = startedGame();
    // Craft hands with known points: seat1 = 5, seat2 = 14, seat3 = 20, seat4 = 10.
    const seat = id => game.players.find(p => p.id === id);
    seat("seat1").cards = [card("h1", "2", "♠"), card("h2", "3", "♠")]; // 5
    seat("seat2").cards = [card("h3", "7", "♣"), card("h4", "7", "♥")]; // 14
    seat("seat3").cards = [card("h5", "A", "♦")];                        // 20
    seat("seat4").cards = [card("h6", "K", "♥")];                        // 10
    game.drawPile = [];
    game.discardPile = [card("top1", "9", "♣")];
    game.turn = a.id;
    game.phase = PHASE.DRAW;

    const drawn = drawFromDeck(game, a.id);

    assert.equal(drawn, null, "no card could be drawn");
    assert.equal(game.phase, PHASE.ROUND_END, "the round ended");
    assert.deepEqual(game.scores[0], [0, 14, 20, 10], "winner (fewest points) scores 0, others score their hands");
    assert.ok(game.log.some(m => m.includes("Baralho esgotado sem cartas suficientes")), "exhaustion logged");
    assert.ok(game.log.some(m => m.includes("Alice venceu a mão")), "round winner logged");
    assert.equal(game.discardPile[0].id, "top1", "top discard untouched");
  });

  test("total exhaustion tie breaks by turn order (not by players array order)", () => {
    const { game, a } = startedGame();
    const seat = id => game.players.find(p => p.id === id);
    seat("seat1").cards = [card("t1", "K", "♠")];                         // 10
    seat("seat2").cards = [card("t2", "2", "♠"), card("t3", "3", "♠")]; // 5 (tie with seat4)
    seat("seat3").cards = [card("t4", "A", "♦")];                         // 20
    seat("seat4").cards = [card("t5", "5", "♥")];                         // 5 (tie with seat2)
    game.drawPile = [];
    game.discardPile = [card("top2", "9", "♣")];
    game.turn = a.id;
    game.phase = PHASE.DRAW;

    drawFromDeck(game, a.id);

    // TURN_ORDER = seat1 -> seat4 -> seat3 -> seat2: seat4 comes BEFORE seat2,
    // although seat2 comes first in the players array. A tie-break iterating
    // game.players would wrongly pick seat2 — this assertion makes the test bite.
    assert.deepEqual(game.scores[0], [10, 5, 20, 0], "seat4 wins the tie by turn order");
  });
});

describe("A3/C6 — every draw path is exhaustion-safe", () => {
  test("human drawDeck with an empty deck reshuffles transparently (no error)", () => {
    const { game, a } = startedGame();
    const top = game.discardPile[0];
    game.drawPile = [];
    game.discardPile = [top, card("Y1", "4", "♠"), card("Y2", "5", "♠")];
    const handBefore = a.cards.length;

    drawDeck(game, a.id); // must not throw "Monte vazio"

    assert.equal(game.phase, PHASE.DISCARD);
    assert.equal(game.turn, a.id);
    assert.equal(a.cards.length, handBefore + 1);
    assert.equal(game.discardPile[0].id, top.id, "top discard preserved");
    assert.ok(game.log.some(m => m.includes("Baralho esgotado")));
  });

  test("bot playBotTurn with an empty deck reshuffles and draws", () => {
    const game = botGame();
    const bot = game.players.find(p => p.id === "seat1");
    // Hand with no pair/sequence affinity to the discard top so the bot
    // chooses the deck (chooseDrawSource utility < 14).
    bot.cards = [card("b1", "3", "♥"), card("b2", "4", "♥"), card("b3", "5", "♥"), card("b4", "6", "♥")];
    const top = card("btop", "2", "♣");
    game.discardPile = [top, card("b5", "9", "♠"), card("b6", "10", "♠")];
    game.drawPile = [];
    game.turn = bot.id;
    game.phase = PHASE.DRAW;
    const before = countAllCards(game);

    playBotTurn(game, bot.id);

    assert.ok(game.log.some(m => m.includes("Baralho esgotado")), "reshuffle logged");
    assert.ok(game.log.some(m => m.includes("pegou do baralho")), "bot drew from the (new) deck");
    assert.equal(countAllCards(game), before, "card conservation holds");
    assert.notEqual(game.phase, PHASE.ROUND_END, "the round continues");
  });

  test("bot playBotTurn with total exhaustion ends the round scored", () => {
    const game = botGame();
    const bot = game.players.find(p => p.id === "seat1");
    bot.cards = [card("c1", "3", "♥"), card("c2", "4", "♥")];
    game.discardPile = [card("ctop", "2", "♣")]; // single card: nothing to reshuffle
    game.drawPile = [];
    game.turn = bot.id;
    game.phase = PHASE.DRAW;

    playBotTurn(game, bot.id);

    assert.equal(game.phase, PHASE.ROUND_END, "the round ended scored");
    assert.ok(Array.isArray(game.scores[0]), "the round was scored");
    assert.ok(game.log.some(m => m.includes("Baralho esgotado sem cartas suficientes")));
    assert.ok(!game.log.some(m => m.includes("descartou") && m.includes("Bot 1")), "no discard happened after the round ended");
  });

  test("buyContra penalty draws through the reshuffle (no silent omit)", () => {
    const { game, a, b } = startedGame();
    const bot = game.players.find(p => p.type === "bot"); // seat3
    const contraCard = game.discardPile[0];
    const x1 = card("p1", "4", "♦");
    const x2 = card("p2", "5", "♦");
    const x3 = card("p3", "6", "♦");
    game.drawPile = [];
    game.discardPile = [contraCard, x1, x2, x3];
    game.phase = PHASE.CONTRA;
    game.turn = a.id;
    // Alice (seat1) buys the bot's (seat3) discard: FREE_DISCARD_FROM[seat1]
    // is seat2, so this costs a penalty card.
    game.contra = { cardId: contraCard.id, discardedBy: bot.id, pendingTurn: b.id, queue: [a.id] };
    const aliceBefore = a.cards.length;
    const bobBefore = b.cards.length;
    const before = countAllCards(game);

    buyContra(game, a.id);

    assert.equal(a.cards.length, aliceBefore + 2, "buyer got the card + penalty");
    assert.ok(a.cards.some(c => c.id === contraCard.id), "buyer got the contra card");
    assert.ok(game.log.some(m => m.includes("fora de vez + multa")), "penalty was applied and logged");
    assert.equal(game.discardPile[0].id, x1.id, "top discard preserved by the reshuffle");
    assert.equal(b.cards.length, bobBefore + 1, "pending player auto-drew (tap mode)");
    assert.equal(game.phase, PHASE.DISCARD);
    assert.equal(countAllCards(game), before, "card conservation holds");
  });

  test("buyContra with total exhaustion ends the round instead of omitting the penalty", () => {
    const { game, a, b } = startedGame();
    const bot = game.players.find(p => p.type === "bot");
    const contraCard = game.discardPile[0];
    game.drawPile = [];
    game.discardPile = [contraCard]; // the only card: nothing left to reshuffle
    game.phase = PHASE.CONTRA;
    game.turn = a.id;
    game.contra = { cardId: contraCard.id, discardedBy: bot.id, pendingTurn: b.id, queue: [a.id] };

    buyContra(game, a.id);

    assert.equal(game.phase, PHASE.ROUND_END, "the round ended scored");
    assert.ok(Array.isArray(game.scores[0]), "the round was scored");
    assert.ok(a.cards.some(c => c.id === contraCard.id), "the bought card still went to the buyer");
    assert.ok(game.log.some(m => m.includes("baralho esgotou — a mão termina")), "exhaustion logged on the contra path");
    assert.ok(!game.log.some(m => m.includes("fora de vez + multa")), "penalty was NOT silently omitted as a normal buy");
    assert.equal(game.contra, null, "contra state cleared by the round end");
  });

  test("autoPlayTurn draw window with total exhaustion ends the round scored", () => {
    const { game, a } = startedGame();
    game.drawPile = [];
    game.discardPile = [game.discardPile[0]]; // single card: nothing to reshuffle
    game.turn = a.id;
    game.phase = PHASE.DRAW;

    assert.ok(autoPlayTurn(game));

    assert.equal(game.phase, PHASE.ROUND_END, "the round ended scored");
    assert.ok(Array.isArray(game.scores[0]), "the round was scored");
    assert.ok(game.log.some(m => m.includes("Baralho esgotado sem cartas suficientes")));
  });

  test("initial discard offer auto-draw with an empty deck reshuffles", () => {
    const { game, a } = startedGame();
    // Re-enable the opening offer and make every other seat ineligible for
    // the contra queue (hasDropped + penalty always applies vs "initial"),
    // so the offer resolves straight into the pending player's deck draw.
    game.initialDiscardOfferPending = true;
    for (const p of game.players) if (p.id !== a.id) p.hasDropped = true;
    const opening = game.discardPile[0];
    game.drawPile = [];
    game.discardPile = [opening, card("o1", "8", "♠"), card("o2", "9", "♠")];
    game.turn = a.id;
    game.phase = PHASE.DRAW;
    const handBefore = a.cards.length;

    drawDeck(game, a.id);

    assert.equal(game.phase, PHASE.DISCARD);
    assert.equal(a.cards.length, handBefore + 1, "pending player drew from the reshuffled deck");
    assert.equal(game.discardPile[0].id, opening.id, "opening discard preserved as top");
    assert.ok(game.log.some(m => m.includes("Baralho esgotado")));
  });

  test("dealRound fails loud with INVALID_ROUND when the deck cannot cover the deal", () => {
    const game = createEmptyGame("DECK03");
    addBot(game); addBot(game); addBot(game); addBot(game);
    // Inflate the turn order so the C4 bounds check exceeds the 158-card
    // deck — the deal must fail loud, never deal short silently.
    game.turnOrder = Array.from({ length: 30 }, (_, i) => `fake${i}`);
    assert.throws(() => dealRound(game, 0), (e) => e.code === "INVALID_ROUND");
  });
});
