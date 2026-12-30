// A7 (Phase 3) — verification only, no rule change: the deck must keep
// 158 cards = 3 full 52-card decks + exactly 2 jokers, with 3 copies of
// every value+suit combination. The approved rule is "dois jokers"; the
// current deck already complies, so this test only pins it.

import { test, describe } from "node:test";
import assert from "node:assert/strict";

import { buildDeck } from "../src/engine/deck.js";
import { SUITS, VALUES } from "../../shared/constants.js";

describe("A7 — deck composition verification (no change)", () => {
  test("158 cards: 3 copies of every value+suit plus exactly 2 jokers", () => {
    const deck = buildDeck();
    assert.equal(deck.length, 158, "3 x 52 + 2 jokers");

    const jokers = deck.filter(c => c.isJoker);
    assert.equal(jokers.length, 2, "exactly two jokers (A7)");

    const real = deck.filter(c => !c.isJoker);
    assert.equal(real.length, 156, "3 full 52-card decks");
    for (const suit of SUITS) {
      for (const value of VALUES) {
        const copies = real.filter(c => c.value === value && c.suit === suit);
        assert.equal(copies.length, 3, `expected 3 copies of ${value}${suit}`);
      }
    }
    assert.equal(new Set(deck.map(c => c.id)).size, deck.length, "ids unique");
  });
});
