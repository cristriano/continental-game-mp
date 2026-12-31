// F1 — botAI characterization and regression tests.
// Records current deterministic behavior (legal moves, contracts, melds,
// jokers, errors). A9-A14/G3 (smarter/randomized bots) are Phase 5 work and
// are NOT implemented here; these tests pin the current behavior so later
// changes are deliberate.

import { test, describe } from "node:test";
import assert from "node:assert/strict";

import {
  evaluateCardUtility, chooseDrawSource, chooseBestDiscard,
  findContractMelds, shouldBotBuyContra, tryAutoPlaceOnMelds,
  buildOpponentModel,
} from "../src/engine/botAI.js";
import {
  createEmptyGame, addBot, playBotTurn, playBotContraDecision, dealRound,
} from "../src/engine/gameEngine.js";
import { ROUNDS, PHASE } from "../../shared/constants.js";
import { rigStarterToSeat1 } from "./helpers/dealRig.js";

// A5: deterministic starter (seat1) — the round-0 King-of-Hearts flip is
// otherwise random per deal.
rigStarterToSeat1();

const card = (value, suit, id) => ({ id: id || `${value}${suit}-${Math.random()}`, value, suit, isJoker: false });
const joker = (id = "J1") => ({ id, value: "JKR", suit: "★", isJoker: true });

describe("F1 — botAI: card utility and draw/discard choices", () => {
  test("evaluateCardUtility: joker is maximally valuable, null is -Infinity", () => {
    assert.equal(evaluateCardUtility(joker(), [], ROUNDS[0]), 1000);
    assert.equal(evaluateCardUtility(null, [], ROUNDS[0]), -Infinity);
  });

  test("evaluateCardUtility rewards pairs and sequence neighbors, penalizes points", () => {
    const round = ROUNDS[0]; // 2 trios
    const hand = [card("5", "♠", "a"), card("5", "♥", "b"), card("2", "♣", "c")];
    const fiveUtility = evaluateCardUtility(hand[0], hand, round);
    const twoUtility = evaluateCardUtility(hand[2], hand, round);
    assert.ok(fiveUtility > twoUtility, "paired 5 ranks above isolated 2");
    // Deterministic: same inputs, same output.
    assert.equal(evaluateCardUtility(hand[0], hand, round), fiveUtility);
  });

  test("chooseDrawSource: no discard -> deck; joker on pile -> discard", () => {
    const hand = [card("5", "♠"), card("9", "♥")];
    assert.equal(chooseDrawSource(hand, null, ROUNDS[0]), "deck");
    assert.equal(chooseDrawSource(hand, joker("J9"), ROUNDS[0]), "discard");
  });

  test("chooseDrawSource: takes a clearly useful discard, declines a useless one", () => {
    const round = ROUNDS[0]; // trios matter
    const hand = [card("5", "♠", "a"), card("5", "♥", "b"), card("K", "♦", "c"), card("A", "♣", "d")];
    // A third 5 completes a trio: high utility -> take the discard.
    assert.equal(chooseDrawSource(hand, card("5", "♦", "e"), round), "discard");
    // An unrelated low card: low utility -> draw from the deck.
    const weakHand = [card("7", "♥", "a"), card("9", "♦", "b"), card("K", "♣", "c"), card("A", "♠", "d")];
    assert.equal(chooseDrawSource(weakHand, card("2", "♣", "e"), round), "deck");
  });

  test("chooseDrawSource is deterministic across repeated calls", () => {
    const hand = [card("5", "♠", "a"), card("5", "♥", "b"), card("9", "♦", "c")];
    const top = card("5", "♣", "d");
    const results = new Set(Array.from({ length: 5 }, () => chooseDrawSource(hand, top, ROUNDS[0])));
    assert.equal(results.size, 1);
  });

  test("chooseBestDiscard picks the least useful card; empty hand -> undefined", () => {
    const round = ROUNDS[0];
    const hand = [card("5", "♠", "a"), card("5", "♥", "b"), card("5", "♦", "c"), card("2", "♣", "d")];
    const worst = chooseBestDiscard(hand, round);
    assert.equal(worst.id, "d", "the isolated 2 is discarded before the trio cards");
    assert.equal(chooseBestDiscard([], round), undefined);
    // Deterministic.
    assert.equal(chooseBestDiscard(hand, round).id, "d");
  });
});

describe("F1 — botAI: contract finding (findContractMelds)", () => {
  test("finds two trios for round 0", () => {
    const cards = [
      card("5", "♠", "a"), card("5", "♥", "b"), card("5", "♦", "c"),
      card("9", "♠", "d"), card("9", "♥", "e"), card("9", "♦", "f"),
    ];
    const result = findContractMelds(cards, ROUNDS[0]);
    assert.equal(result.valid, true);
    assert.equal(result.melds.length, 2);
    assert.ok(result.melds.every(m => m.type === "trio"));
  });

  test("uses jokers to complete trios and sequences", () => {
    const trioCards = [card("5", "♠", "a"), card("5", "♥", "b"), joker("J1"), card("9", "♠", "d"), card("9", "♥", "e"), card("9", "♦", "f")];
    const trioResult = findContractMelds(trioCards, ROUNDS[0]);
    assert.equal(trioResult.valid, true, "joker completes the trio of 5s");

    const seqCards = [
      card("4", "♥", "a"), card("5", "♥", "b"), joker("J1"), card("7", "♥", "d"),
      card("9", "♣", "e"), card("10", "♣", "f"), card("J", "♣", "g"), card("Q", "♣", "h"),
    ];
    const seqResult = findContractMelds(seqCards, ROUNDS[2]); // 2 sequences
    assert.equal(seqResult.valid, true, "joker fills the sequence gap");
    assert.equal(seqResult.melds.length, 2);
  });

  test("rejects insufficient cards and impossible contracts", () => {
    const few = [card("5", "♠"), card("5", "♥"), card("5", "♦"), card("9", "♠"), card("9", "♥")];
    const insufficient = findContractMelds(few, ROUNDS[0]); // needs 6
    assert.equal(insufficient.valid, false);
    assert.equal(insufficient.reason, "");

    const impossible = [
      card("4", "♥", "a"), card("5", "♥", "b"), card("6", "♥", "c"), card("7", "♥", "d"),
      card("9", "♣", "e"), card("10", "♣", "f"),
    ];
    assert.equal(findContractMelds(impossible, ROUNDS[0]).valid, false, "no trios available");
  });

  test("is deterministic: same hand, same melds", () => {
    const cards = [
      card("5", "♠", "a"), card("5", "♥", "b"), card("5", "♦", "c"),
      card("9", "♠", "d"), card("9", "♥", "e"), card("9", "♦", "f"),
      card("2", "♣", "g"),
    ];
    const a = findContractMelds(cards, ROUNDS[0]);
    const b = findContractMelds(cards, ROUNDS[0]);
    assert.deepEqual(a.melds.map(m => m.cards.map(c => c.id)), b.melds.map(m => m.cards.map(c => c.id)));
  });
});

describe("F1 — botAI: contra decisions (shouldBotBuyContra)", () => {
  test("never buys nothing; always buys a joker", () => {
    assert.equal(shouldBotBuyContra([card("5", "♠")], null, ROUNDS[0]), false);
    assert.equal(shouldBotBuyContra([card("5", "♠")], joker("J9"), ROUNDS[0], true), true);
  });

  test("buys a card that completes the contract", () => {
    const hand = [
      card("5", "♠", "a"), card("5", "♥", "b"), card("5", "♦", "c"),
      card("9", "♠", "d"), card("9", "♥", "e"),
    ];
    // The 9♦ completes the second trio -> contract becomes valid.
    assert.equal(shouldBotBuyContra(hand, card("9", "♦", "f"), ROUNDS[0], true), true);
  });

  test("penalty changes the threshold: same card, free vs paid", () => {
    const round = ROUNDS[1]; // 1 trio + 1 sequence
    const hand = [card("7", "♥", "a"), card("8", "♥", "b")];
    const top = card("9", "♥", "c");
    // Utility ~15.8: the near-sequence branch decides (free >= 10, paid >= 18);
    // the fallback thresholds (free >= 14, paid >= 26) are not reached either way.
    assert.equal(shouldBotBuyContra(hand, top, round, false), true, "free pickup via the near-sequence branch (utility >= 10)");
    assert.equal(shouldBotBuyContra(hand, top, round, true), false, "paid pickup rejected: near branch needs >= 18, fallback >= 26");
  });

  test("declines an unrelated card even when free", () => {
    const hand = [card("2", "♣", "a"), card("3", "♦", "b"), card("4", "♥", "c")];
    assert.equal(shouldBotBuyContra(hand, card("7", "♠", "d"), ROUNDS[0], false), false);
  });
});

describe("F1 — botAI: auto-placement on public melds", () => {
  function gameWithPublicTrio() {
    const game = createEmptyGame("BOTAI1");
    addBot(game); addBot(game); addBot(game); addBot(game);
    const target = game.players[1];
    target.hasDropped = true;
    target.meldedGroups = [{ type: "trio", cards: [card("5", "♠", "t1"), card("5", "♥", "t2"), card("5", "♦", "t3")] }];
    return { game, target };
  }

  test("places every fitting card and keeps the rest", () => {
    const { game, target } = gameWithPublicTrio();
    const bot = game.players[0];
    bot.hasDropped = true;
    bot.cards = [card("5", "♣", "x1"), card("5", "♠", "x2"), card("9", "♣", "x3")];
    tryAutoPlaceOnMelds(game, bot.id);
    assert.equal(bot.cards.length, 1, "only the non-fitting 9 remains");
    assert.equal(bot.cards[0].id, "x3");
    assert.equal(target.meldedGroups[0].cards.length, 5, "both 5s were placed on the public trio");
  });

  test("does nothing for a player who has not opened", () => {
    const { game, target } = gameWithPublicTrio();
    const bot = game.players[0];
    bot.hasDropped = false;
    bot.cards = [card("5", "♣", "x1")];
    tryAutoPlaceOnMelds(game, bot.id);
    assert.equal(bot.cards.length, 1);
    assert.equal(target.meldedGroups[0].cards.length, 3);
  });
});

describe("F1 — botAI: full bot turns through the engine", () => {
  function fullBotGame(roundIndex = 0) {
    const game = createEmptyGame("BOTTurn");
    addBot(game); addBot(game); addBot(game); addBot(game);
    dealRound(game, roundIndex);
    return game;
  }

  function countAllCards(game) {
    let total = game.drawPile.length + game.discardPile.length;
    for (const p of game.players) {
      total += p.cards.length;
      for (const g of p.meldedGroups || []) total += g.cards.length;
    }
    return total;
  }

  test("playBotTurn conserves cards and advances the game", () => {
    const game = fullBotGame(0);
    game.initialDiscardOfferPending = false;
    const bot = game.players.find(p => p.id === game.turn);
    const handBefore = bot.cards.length;
    playBotTurn(game, bot.id);
    assert.equal(countAllCards(game), 158, "card conservation holds after a bot turn");
    assert.ok(game.log.length > 0, "bot actions are logged");
    assert.notEqual(game.phase, PHASE.DRAW, "the turn moved past the draw phase");
    assert.ok(handBefore >= 1);
  });

  test("playBotTurn opens a ready contract", () => {
    const game = fullBotGame(0);
    const bot = game.players.find(p => p.id === game.turn);
    bot.cards = [
      card("5", "♠", "a"), card("5", "♥", "b"), card("5", "♦", "c"),
      card("9", "♠", "d"), card("9", "♥", "e"), card("9", "♦", "f"),
      card("2", "♣", "g"),
    ];
    game.initialDiscardOfferPending = false;
    game.phase = PHASE.DRAW;
    playBotTurn(game, bot.id);
    assert.equal(bot.hasDropped, true, "bot opened the contract");
    assert.equal(bot.meldedGroups.length, 2);
  });

  test("playBotTurn is a no-op on a human seat", () => {
    const game = fullBotGame(0);
    const human = game.players[0];
    human.type = "human";
    const logBefore = game.log.length;
    const phaseBefore = game.phase;
    playBotTurn(game, human.id);
    assert.equal(game.log.length, logBefore);
    assert.equal(game.phase, phaseBefore);
  });

  test("playBotContraDecision buys a joker and passes a useless card", () => {
    const game = fullBotGame(0);
    const bot = game.players[0];
    const other = game.players[1];
    // Contra window: bot is the decider, joker on the pile.
    game.discardPile.unshift(joker("J77"));
    game.phase = PHASE.CONTRA;
    game.turn = bot.id;
    game.contra = { cardId: "J77", discardedBy: other.id, pendingTurn: other.id, queue: [bot.id] };
    const handBefore = bot.cards.length;
    playBotContraDecision(game, bot.id);
    assert.ok(bot.cards.length > handBefore, "bot bought the joker");
    assert.ok(bot.cards.some(c => c.id === "J77"));

    // Useless card with penalty: bot passes.
    const game2 = fullBotGame(0);
    const bot2 = game2.players[0];
    const other2 = game2.players[1];
    game2.discardPile.unshift(card("2", "♣", "low1"));
    bot2.cards = [card("7", "♥", "h1"), card("9", "♦", "h2"), card("K", "♠", "h3")];
    game2.phase = PHASE.CONTRA;
    game2.turn = bot2.id;
    game2.contra = { cardId: "low1", discardedBy: other2.id, pendingTurn: other2.id, queue: [bot2.id] };
    const handBefore2 = bot2.cards.length;
    playBotContraDecision(game2, bot2.id);
    assert.equal(bot2.cards.length, handBefore2, "bot passed (no card taken)");
    assert.ok(!bot2.cards.some(c => c.id === "low1"));
  });

  test("playBotContraDecision is a no-op when it is not the bot's decision", () => {
    const game = fullBotGame(0);
    const bot = game.players[0];
    game.phase = PHASE.CONTRA;
    game.turn = game.players[1].id; // someone else's decision
    game.contra = { cardId: game.discardPile[0].id, discardedBy: game.players[1].id, pendingTurn: game.players[1].id, queue: [game.players[1].id] };
    const logBefore = game.log.length;
    playBotContraDecision(game, bot.id);
    assert.equal(game.log.length, logBefore);
    assert.equal(game.turn, game.players[1].id);
  });
});

// ---------------------------------------------------------------------------
// F1 expanded (Phase 5) — A9/A10 opening policy, A14 tie-break randomness,
// A12 opponent model, A13 joker priority. All with fixed seeds (reproducible).
// ---------------------------------------------------------------------------

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const handPoints = (cards) => cards.reduce((s, c) => s + (c.isJoker ? 50 : (({ A: 20, K: 10, Q: 10, J: 10 }[c.value] ?? parseInt(c.value, 10)) || 0)), 0);

describe("F1 expanded — A9/A10: opening minimizes the points left in hand", () => {
  const hand = [
    card("K", "♠", "k1"), card("K", "♥", "k2"), card("K", "♦", "k3"),
    card("2", "♣", "t1"), card("2", "♦", "t2"), card("2", "♥", "t3"),
    card("9", "♠", "n1"), card("9", "♥", "n2"), card("9", "♦", "n3"),
    joker("J1"), card("5", "♣", "x1"),
  ];

  test("points order moves at least as many hand points as the default order", () => {
    const pts = findContractMelds(hand, ROUNDS[0], { order: "points" });
    const def = findContractMelds(hand, ROUNDS[0], { order: "default" });
    assert.equal(pts.valid, true);
    assert.equal(def.valid, true);
    const movedPts = pts.melds.flatMap(g => g.cards);
    const movedDef = def.melds.flatMap(g => g.cards);
    const remainingPts = handPoints(hand.filter(c => !movedPts.some(m => m.id === c.id)));
    const remainingDef = handPoints(hand.filter(c => !movedDef.some(m => m.id === c.id)));
    assert.ok(remainingPts <= remainingDef,
      `points order leaves ${remainingPts} pts vs default ${remainingDef} pts`);
  });

  test("A10: points order spends the joker when it reduces hand points", () => {
    const pts = findContractMelds(hand, ROUNDS[0], { order: "points" });
    const usedIds = new Set(pts.melds.flatMap(g => g.cards.map(c => c.id)));
    assert.ok(usedIds.has("J1"), "the joker (50 pts in hand) is spent in the contract");
  });

  test("default order keeps the pre-Phase-5 semantics (smaller/cheaper first)", () => {
    const def = findContractMelds(hand, ROUNDS[0], { order: "default" });
    const first = def.melds[0];
    const firstPts = handPoints(first.cards);
    assert.ok(firstPts <= 30, `default order opens the cheaper trio first (got ${firstPts} pts)`);
  });

  test("both orders stay deterministic (performance is covered in botDifficulty.test.js)", () => {
    for (const order of ["default", "points"]) {
      const a = findContractMelds(hand, ROUNDS[0], { order });
      const b = findContractMelds(hand, ROUNDS[0], { order });
      assert.deepEqual(a.melds.map(m => m.cards.map(c => c.id)), b.melds.map(m => m.cards.map(c => c.id)));
    }
  });
});

describe("F1 expanded — A14: tie-break randomness is seeded and reproducible", () => {
  test("with p=1 the discard choice varies across seeds; with p=0 it is deterministic", () => {
    // Three 2s of different suits have IDENTICAL utility in round 0 (same
    // value bonus, same point penalty) — a real tie at the minimum.
    const hand = [card("2", "♣", "a"), card("2", "♦", "b"), card("2", "♥", "c")];
    const round = ROUNDS[0];
    const utilities = hand.map(c => evaluateCardUtility(c, hand, round));
    assert.equal(new Set(utilities).size, 1, "test hand must be a true utility tie");
    const deterministic = new Set();
    for (let seed = 1; seed <= 10; seed++) {
      deterministic.add(chooseBestDiscard(hand, round, { rng: mulberry32(seed), tieProbability: 0 }).id);
    }
    assert.equal(deterministic.size, 1, "p=0 -> always the same card regardless of seed");
    const randomised = new Set();
    for (let seed = 1; seed <= 40; seed++) {
      randomised.add(chooseBestDiscard(hand, round, { rng: mulberry32(seed), tieProbability: 1 }).id);
    }
    assert.ok(randomised.size > 1, "p=1 -> ties broken differently across seeds");
  });

  test("same seed -> same tie-break decision (reproducibility)", () => {
    const hand = [card("2", "♣", "a"), card("2", "♦", "b"), card("2", "♥", "c")];
    const round = ROUNDS[0];
    const pick = (seed) => chooseBestDiscard(hand, round, { rng: mulberry32(seed), tieProbability: 1 }).id;
    assert.equal(pick(77), pick(77));
  });

  test("no rng and no model keeps the exact pre-Phase-5 behavior", () => {
    const hand = [card("5", "♠", "a"), card("5", "♥", "b"), card("5", "♦", "c"), card("2", "♣", "d")];
    assert.equal(chooseBestDiscard(hand, ROUNDS[0]).id, "d");
    assert.equal(chooseBestDiscard(hand, ROUNDS[0], {}).id, "d");
  });
});

describe("F1 expanded — A12: opponent model from public information only", () => {
  function gameWithEvents() {
    const game = createEmptyGame("MODEL1");
    addBot(game); addBot(game); addBot(game); addBot(game);
    const [p1, p2, p3, p4] = game.players;
    p2.hasDropped = true;
    p2.meldedGroups = [{ type: "trio", cards: [card("5", "♠", "m1"), card("5", "♥", "m2"), card("5", "♦", "m3")] }];
    p2.cards = [card("9", "♣", "h1"), card("K", "♦", "h2")]; // 2 cards, dropped -> close to out
    p3.cards = [card("A", "♠", "h3")];
    // Structured events: p3 picked the 7♥ from the discard, p4 discarded the 7♥.
    game.events = [
      { seq: 2, type: "draw", source: "discard", playerId: p3.id, cardId: "c7h" },
      { seq: 1, type: "discard", playerId: p4.id, cardId: "c7h" },
    ];
    game.discardPile = [card("7", "♥", "c7h")];
    return { game, p1, p2, p3, p4 };
  }

  test("model captures dropped state, card counts, melds and recent pickups", () => {
    const { game, p1, p2, p3 } = gameWithEvents();
    const model = buildOpponentModel(game, p1.id);
    assert.equal(model.length, 3, "only opponents, never the bot itself");
    const m2 = model.find(m => m.seatId === p2.id);
    assert.equal(m2.hasDropped, true);
    assert.equal(m2.cardCount, 2);
    assert.ok(m2.meldValues.has("5"));
    const m3 = model.find(m => m.seatId === p3.id);
    assert.ok(m3.pickupValues.has("7"), "recent discard pickup recorded by value");
    assert.ok(m3.pickupSuits.has("♥"));
  });

  test("Hard discard avoidance: cards opponents collect rank as worse discards", () => {
    const { game, p1 } = gameWithEvents();
    const model = buildOpponentModel(game, p1.id);
    // Bot hand: a 7 (opponent just picked up 7♥) vs an unrelated 2.
    const hand = [card("7", "♠", "w1"), card("2", "♣", "w2"), card("9", "♦", "w3")];
    const round = ROUNDS[0];
    const plain = chooseBestDiscard(hand, round);
    const modeled = chooseBestDiscard(hand, round, { model, rng: mulberry32(1), tieProbability: 0 });
    assert.notEqual(modeled.id, "w1", "the 7 the opponent collects is not discarded when avoidable");
    assert.ok(plain && modeled, "both paths return a legal card from the hand");
    assert.ok(hand.some(c => c.id === modeled.id));
  });

  test("model uses no private information (only public state + events)", () => {
    const { game, p1 } = gameWithEvents();
    const model = buildOpponentModel(game, p1.id);
    for (const m of model) {
      assert.deepEqual(Object.keys(m).sort(), ["cardCount", "discardValues", "hasDropped", "meldSuits", "meldValues", "pickupSuits", "pickupValues", "seatId"].sort());
    }
  });
});

describe("F1 expanded — A13: joker priority in contra (Medium/Hard heuristic)", () => {
  test("joker is bought even with penalty; useless card with penalty is declined", () => {
    const hand = [card("5", "♠", "a"), card("9", "♦", "b")];
    assert.equal(shouldBotBuyContra(hand, joker("J9"), ROUNDS[0], true), true, "joker always, even paid");
    assert.equal(shouldBotBuyContra(hand, card("2", "♣", "low"), ROUNDS[0], true), false, "useless paid card declined");
  });

  test("a card that completes the contract is bought even with penalty", () => {
    const hand = [
      card("5", "♠", "a"), card("5", "♥", "b"), card("5", "♦", "c"),
      card("9", "♠", "d"), card("9", "♥", "e"),
    ];
    assert.equal(shouldBotBuyContra(hand, card("9", "♦", "f"), ROUNDS[0], true), true);
  });
});
