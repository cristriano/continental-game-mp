// Characterization tests for meldCards, reorderHand, addToMeld, addToMeldMany.
// These pin CURRENT behavior — including quirks that later phases will change
// deliberately (B6 groupIndex validation in Phase 1, A8 cap removal in Phase 4).
// Nothing here modifies rules.

import { test, describe } from "node:test";
import assert from "node:assert/strict";

import {
  createEmptyGame, addHuman, addBot, requestStartGame,
  meldCards, reorderHand, addToMeld, addToMeldMany,
} from "../src/engine/gameEngine.js";
import { PHASE, ROUNDS } from "../../shared/constants.js";

const card = (value, suit, id) => ({ id: id || `${value}${suit}-${Math.random()}`, value, suit, isJoker: false });
const joker = (id = "J1") => ({ id, value: "JKR", suit: "★", isJoker: true });

function craftedGame() {
  const game = createEmptyGame("CHAR01");
  const a = addHuman(game, "socket-a", "Alice");
  const b = addHuman(game, "socket-b", "Bob");
  addBot(game); addBot(game);
  requestStartGame(game, a.id);
  requestStartGame(game, b.id);
  game.initialDiscardOfferPending = false;
  return { game, a, b };
}

function openedTarget(game, b) {
  const target = game.players.find(p => p.id === b.id);
  target.hasDropped = true;
  target.meldedGroups = [{
    type: "trio",
    cards: [card("5", "♠", "t1"), card("5", "♥", "t2"), card("5", "♦", "t3")],
  }];
  return target;
}

describe("characterization — meldCards", () => {
  test("opens a valid contract: cards move to normalized melds, hasDropped set", () => {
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
    assert.equal(me.hasDropped, true);
    assert.equal(me.meldedGroups.length, 2);
    assert.deepEqual(me.cards.map(c => c.id), ["g"]);
    assert.ok(game.log.some(m => m.includes("abriu 2 grupo(s)")));
  });

  test("accepts jokers inside the contract", () => {
    const { game, a } = craftedGame();
    const me = game.players.find(p => p.id === a.id);
    me.cards = [
      card("5", "♠", "a"), card("5", "♥", "b"), joker("J1"),
      card("9", "♠", "d"), card("9", "♥", "e"), card("9", "♦", "f"),
      card("2", "♣", "g"),
    ];
    game.turn = a.id;
    game.phase = PHASE.DISCARD;
    meldCards(game, a.id, ["a", "b", "J1", "d", "e", "f"]);
    assert.equal(me.hasDropped, true);
  });

  test("rejects duplicate, unknown and non-array card ids", () => {
    const { game, a } = craftedGame();
    const me = game.players.find(p => p.id === a.id);
    me.cards = [card("5", "♠", "a"), card("5", "♥", "b"), card("5", "♦", "c")];
    game.turn = a.id;
    game.phase = PHASE.DISCARD;
    assert.throws(() => meldCards(game, a.id, ["a", "a", "a"]), /Cartas selecionadas inválidas/);
    assert.throws(() => meldCards(game, a.id, ["a", "b", "zz"]), /Cartas selecionadas inválidas/);
    assert.throws(() => meldCards(game, a.id, "not-an-array"), /Cartas selecionadas inválidas/);
    assert.throws(() => meldCards(game, a.id, null), /Cartas selecionadas inválidas/);
  });

  test("rejects a second opening, wrong phase and out of turn", () => {
    const { game, a } = craftedGame();
    const me = game.players.find(p => p.id === a.id);
    me.hasDropped = true;
    game.turn = a.id;
    game.phase = PHASE.DISCARD;
    assert.throws(() => meldCards(game, a.id, ["a"]), /Já abriste nesta mão/);

    const { game: g2, a: a2 } = craftedGame();
    g2.turn = a2.id;
    g2.phase = PHASE.DRAW;
    assert.throws(() => meldCards(g2, a2.id, ["a"]), /Fase inválida/);
    g2.phase = PHASE.DISCARD;
    g2.turn = "seat3";
    assert.throws(() => meldCards(g2, a2.id, ["a"]), /Não é a tua vez/);
  });

  test("invalid contract surfaces the validation reason", () => {
    const { game, a } = craftedGame();
    const me = game.players.find(p => p.id === a.id);
    me.cards = [card("4", "♥", "a"), card("5", "♥", "b"), card("6", "♥", "c")];
    game.turn = a.id;
    game.phase = PHASE.DISCARD;
    assert.throws(() => meldCards(game, a.id, ["a", "b", "c"]), /Cartas insuficientes|não formam o contrato/);
  });

  test("A8 (Phase 4, approved): no card cap — a 19-card selection is judged by the engine, not by a cap", () => {
    const { game, a } = craftedGame();
    const me = game.players.find(p => p.id === a.id);
    // Same 19-card hand as the old cap baseline: round 0 needs 2 trios, which
    // cannot cover 19 mixed-value cards — the engine rejects it as an invalid
    // contract, NOT with the old cap message.
    me.cards = [
      card("5", "♠", "a1"), card("5", "♥", "a2"), card("5", "♦", "a3"),
      card("9", "♠", "b1"), card("9", "♥", "b2"), card("9", "♦", "b3"),
      card("2", "♣", "c1"), card("3", "♣", "c2"), card("4", "♣", "c3"),
      card("6", "♦", "d1"), card("7", "♦", "d2"), card("8", "♦", "d3"),
      card("10", "♥", "e1"), card("J", "♥", "e2"), card("Q", "♥", "e3"),
      card("A", "♠", "f1"), card("K", "♠", "f2"), card("2", "♦", "f3"), card("3", "♦", "f4"),
    ];
    game.turn = a.id;
    game.phase = PHASE.DISCARD;
    game.roundIndex = 0;
    const ids = me.cards.map(c => c.id);
    assert.equal(ids.length, 19);
    assert.throws(() => meldCards(game, a.id, ids), /não formam o contrato/);
  });

  test("A8 (Phase 4, approved): a valid contract above 18 cards opens through meldCards", () => {
    const { game, a } = craftedGame();
    const me = game.players.find(p => p.id === a.id);
    // Round 6 (3 sequences): 24 cards in three valid sequences of 8
    // (hearts A-8, spades A-8, diamonds 5-Q) plus one extra card left in hand.
    const mk = (suit, values, tag) => values.map((v, i) => card(v, suit, `${tag}${i}`));
    const hearts = mk("♥", ["A","2","3","4","5","6","7","8"], "h");
    const spades = mk("♠", ["A","2","3","4","5","6","7","8"], "s");
    const diamonds = mk("♦", ["5","6","7","8","9","10","J","Q"], "d");
    me.cards = [...hearts, ...spades, ...diamonds, card("K", "♣", "extra")];
    game.turn = a.id;
    game.phase = PHASE.DISCARD;
    game.roundIndex = 6;
    const ids = [...hearts, ...spades, ...diamonds].map(c => c.id);
    assert.equal(ids.length, 24);
    meldCards(game, a.id, ids);
    assert.equal(me.hasDropped, true);
    assert.equal(me.meldedGroups.length, 3);
    assert.deepEqual(me.cards.map(c => c.id), ["extra"]);
    assert.equal(game.phase, PHASE.DISCARD, "hand not emptied — round continues");
  });
});

describe("characterization — reorderHand", () => {
  test("applies a valid permutation without changing the card set", () => {
    const { game, a } = craftedGame();
    const me = game.players.find(p => p.id === a.id);
    me.cards = [card("5", "♠", "a"), card("9", "♥", "b"), card("2", "♣", "c")];
    reorderHand(game, a.id, ["c", "a", "b"]);
    assert.deepEqual(me.cards.map(c => c.id), ["c", "a", "b"]);
    assert.deepEqual([...me.cards.map(c => c.id)].sort(), ["a", "b", "c"]);
  });

  test("rejects duplicates, wrong length, unknown ids and non-arrays", () => {
    const { game, a } = craftedGame();
    const me = game.players.find(p => p.id === a.id);
    me.cards = [card("5", "♠", "a"), card("9", "♥", "b"), card("2", "♣", "c")];
    assert.throws(() => reorderHand(game, a.id, ["a", "a", "b"]), /Ordem de cartas inválida/);
    assert.throws(() => reorderHand(game, a.id, ["a", "b"]), /Ordem de cartas inválida/);
    assert.throws(() => reorderHand(game, a.id, ["a", "b", "zz"]), /Ordem de cartas inválida/);
    assert.throws(() => reorderHand(game, a.id, "abc"), /Ordem de cartas inválida/);
    assert.throws(() => reorderHand(game, a.id, null), /Ordem de cartas inválida/);
  });

  test("quirk (recorded): reorderHand has no turn/phase check — works out of turn", () => {
    const { game, a } = craftedGame();
    const me = game.players.find(p => p.id === a.id);
    me.cards = [card("5", "♠", "a"), card("9", "♥", "b")];
    game.turn = "seat3"; // someone else's turn
    game.phase = PHASE.DRAW;
    reorderHand(game, a.id, ["b", "a"]);
    assert.deepEqual(me.cards.map(c => c.id), ["b", "a"], "current behavior: no assertTurn in reorderHand");
  });
});

describe("characterization — addToMeld", () => {
  function ready() {
    const { game, a, b } = craftedGame();
    const me = game.players.find(p => p.id === a.id);
    me.hasDropped = true;
    me.cards = [card("5", "♣", "x1"), card("9", "♣", "x2")];
    const target = openedTarget(game, b);
    game.turn = a.id;
    game.phase = PHASE.DISCARD;
    return { game, a, b, me, target };
  }

  test("adds a fitting card to another player's public meld", () => {
    const { game, a, b, me, target } = ready();
    addToMeld(game, a.id, "x1", b.id, 0);
    assert.equal(target.meldedGroups[0].cards.length, 4);
    assert.deepEqual(me.cards.map(c => c.id), ["x2"]);
    assert.ok(game.log.some(m => m.includes("acrescentou")));
  });

  test("requires the player to have opened, the card in hand, and a valid target group", () => {
    const { game, a, b, me } = ready();
    me.hasDropped = false;
    assert.throws(() => addToMeld(game, a.id, "x1", b.id, 0), /Só podes acrescentar cartas depois de abrir/);
    me.hasDropped = true;
    assert.throws(() => addToMeld(game, a.id, "zz", b.id, 0), /Carta não está na mão/);
    assert.throws(() => addToMeld(game, a.id, "x1", b.id, 7), /Grupo de destino inválido/);
    const nonDropped = game.players.find(p => p.type === "bot");
    assert.throws(() => addToMeld(game, a.id, "x1", nonDropped.id, 0), /Grupo de destino inválido/);
  });

  test("rejects a card that does not fit", () => {
    const { game, a, b } = ready();
    assert.throws(() => addToMeld(game, a.id, "x2", b.id, 0), /Essa carta não encaixa nesse grupo/);
  });

  test("enforces turn and phase", () => {
    const { game, a, b } = ready();
    game.turn = "seat3";
    assert.throws(() => addToMeld(game, a.id, "x1", b.id, 0), /Não é a tua vez/);
    game.turn = a.id;
    game.phase = PHASE.DRAW;
    assert.throws(() => addToMeld(game, a.id, "x1", b.id, 0), /Fase inválida/);
  });

  test("joker can be added to a sequence with an explicit side", () => {
    const { game, a, b } = craftedGame();
    const me = game.players.find(p => p.id === a.id);
    me.hasDropped = true;
    me.cards = [joker("J1")];
    const target = game.players.find(p => p.id === b.id);
    target.hasDropped = true;
    target.meldedGroups = [{
      type: "seq",
      cards: [card("4", "♥", "s1"), card("5", "♥", "s2"), card("6", "♥", "s3"), card("7", "♥", "s4")],
    }];
    game.turn = a.id;
    game.phase = PHASE.DISCARD;
    addToMeld(game, a.id, "J1", b.id, 0, "right");
    assert.equal(target.meldedGroups[0].cards.length, 5);
    assert.equal(me.cards.length, 0);
  });
});

describe("characterization — addToMeldMany", () => {
  function ready() {
    const { game, a, b } = craftedGame();
    const me = game.players.find(p => p.id === a.id);
    me.hasDropped = true;
    me.cards = [card("5", "♣", "x1"), card("5", "♠", "x2"), card("9", "♣", "x3")];
    const target = openedTarget(game, b);
    game.turn = a.id;
    game.phase = PHASE.DISCARD;
    return { game, a, b, me, target };
  }

  test("adds several fitting cards atomically", () => {
    const { game, a, b, me, target } = ready();
    addToMeldMany(game, a.id, ["x1", "x2"], b.id, 0);
    assert.equal(target.meldedGroups[0].cards.length, 5);
    assert.deepEqual(me.cards.map(c => c.id), ["x3"]);
  });

  test("rejects empty/non-array input and unknown cards", () => {
    const { game, a, b } = ready();
    assert.throws(() => addToMeldMany(game, a.id, [], b.id, 0), /Cartas inválidas/);
    assert.throws(() => addToMeldMany(game, a.id, "x1", b.id, 0), /Cartas inválidas/);
    assert.throws(() => addToMeldMany(game, a.id, ["zz"], b.id, 0), /Carta não está na mão/);
  });

  test("is atomic: one non-fitting card rejects the whole action", () => {
    const { game, a, b, me, target } = ready();
    assert.throws(() => addToMeldMany(game, a.id, ["x1", "x3"], b.id, 0), /não encaixa/);
    assert.equal(target.meldedGroups[0].cards.length, 3, "nothing added");
    assert.equal(me.cards.length, 3, "hand untouched");
  });

  test("jokers try both sequence sides automatically", () => {
    const { game, a, b } = craftedGame();
    const me = game.players.find(p => p.id === a.id);
    me.hasDropped = true;
    me.cards = [joker("J1")];
    const target = game.players.find(p => p.id === b.id);
    target.hasDropped = true;
    target.meldedGroups = [{
      type: "seq",
      cards: [card("4", "♥", "s1"), card("5", "♥", "s2"), card("6", "♥", "s3"), card("7", "♥", "s4")],
    }];
    game.turn = a.id;
    game.phase = PHASE.DISCARD;
    addToMeldMany(game, a.id, ["J1"], b.id, 0);
    assert.equal(target.meldedGroups[0].cards.length, 5, "joker placed on one of the sides");
  });
});

describe("B6 — groupIndex validation (implemented in Phase 1; replaces the Phase 0 baseline)", () => {
  // Phase 0 recorded the OLD behavior (string "0" accepted; inherited keys
  // failed with the card error). B6 now validates type/range/keys BEFORE
  // property access, with a uniform "Grupo de destino inválido" rejection.
  // This block is the deliberate update of that characterization baseline.
  function ready() {
    const { game, a, b } = craftedGame();
    const me = game.players.find(p => p.id === a.id);
    me.hasDropped = true;
    me.cards = [card("5", "♣", "x1"), card("5", "♠", "x2")];
    const target = openedTarget(game, b);
    game.turn = a.id;
    game.phase = PHASE.DISCARD;
    return { game, a, b, me, target };
  }

  test("addToMeld: valid integer index works", () => {
    const { game, a, b, target } = ready();
    addToMeld(game, a.id, "x1", b.id, 0);
    assert.equal(target.meldedGroups[0].cards.length, 4);
  });

  test("addToMeld: strings, floats, negatives, out-of-range, null/undefined and inherited keys are ALL rejected uniformly", () => {
    for (const gi of ["0", "00", "__proto__", "constructor", "toString", -1, 1.5, 99, NaN, null, undefined, true, {}]) {
      const { game, a, b } = ready();
      assert.throws(() => addToMeld(game, a.id, "x1", b.id, gi), /Grupo de destino inválido/, `groupIndex=${JSON.stringify(gi)}`);
    }
  });

  test("addToMeld: rejected groupIndex leaves hand and melds untouched", () => {
    const { game, a, b, me, target } = ready();
    assert.throws(() => addToMeld(game, a.id, "x1", b.id, "__proto__"), /Grupo de destino inválido/);
    assert.equal(me.cards.length, 2);
    assert.equal(target.meldedGroups[0].cards.length, 3);
  });

  test("addToMeld: no prototype pollution with inherited keys", () => {
    const { game, a, b, target } = ready();
    try { addToMeld(game, a.id, "x1", b.id, "__proto__"); } catch { /* expected */ }
    assert.equal({}.polluted, undefined);
    assert.equal(Array.prototype.cards, undefined);
    assert.equal(Object.getPrototypeOf(target.meldedGroups), Array.prototype);
  });

  test("addToMeldMany: valid integer index works", () => {
    const ok = ready();
    addToMeldMany(ok.game, ok.a.id, ["x1"], ok.b.id, 0);
    assert.equal(ok.target.meldedGroups[0].cards.length, 4);
  });

  test("addToMeldMany: strings, floats, negatives, out-of-range, null and inherited keys are ALL rejected uniformly", () => {
    for (const gi of ["0", "__proto__", "constructor", -1, 1.5, 99, NaN, null, undefined]) {
      const { game, a, b } = ready();
      assert.throws(() => addToMeldMany(game, a.id, ["x1"], b.id, gi), /Grupo de destino inválido/, `groupIndex=${JSON.stringify(gi)}`);
    }
  });

  test("addToMeldMany: rejected groupIndex is atomic (nothing changes)", () => {
    const { game, a, b, me, target } = ready();
    assert.throws(() => addToMeldMany(game, a.id, ["x1"], b.id, "constructor"), /Grupo de destino inválido/);
    assert.equal(me.cards.length, 2);
    assert.equal(target.meldedGroups[0].cards.length, 3);
  });

  test("addToMeldMany: no prototype pollution with inherited keys", () => {
    const { game, a, b, target } = ready();
    try { addToMeldMany(game, a.id, ["x1"], b.id, "__proto__"); } catch { /* expected */ }
    assert.equal({}.polluted, undefined);
    assert.equal(Array.prototype.cards, undefined);
    assert.equal(Object.getPrototypeOf(target.meldedGroups), Array.prototype);
  });
});
