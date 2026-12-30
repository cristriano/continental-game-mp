// A8 (Phase 4, approved report) — tests for the shared contract-search engine
// (server/src/engine/contractSearch.js) and its integration: NO card cap,
// wall-clock deadline that is LOUD when exhausted (never a silent invalid),
// BigInt bitmask beyond 32 cards, and the bot behavior corrections approved
// by the user (decision 4).
import { test, describe } from "node:test";
import assert from "node:assert/strict";

import { solveContract, setContractSearchDeadlineForTests, getContractSearchDeadlineMs, setContractSearchWorkBudgetForTests, getContractSearchWorkBudget } from "../src/engine/contractSearch.js";
import { validateContract, isValidSequence } from "../src/engine/validation.js";
import { findContractMelds } from "../src/engine/botAI.js";
import { createEmptyGame, addHuman, addBot, requestStartGame, meldCards } from "../src/engine/gameEngine.js";
import { GameError, ERR } from "../src/errors.js";
import { PHASE, ROUNDS } from "../../shared/constants.js";

const card = (value, suit, id) => ({ id: id || `${value}${suit}-${Math.random()}`, value, suit, isJoker: false });
const joker = (id = "J1") => ({ id, value: "JKR", suit: "★", isJoker: true });
const seq = (suit, values, tag) => values.map((v, i) => card(v, suit, `${tag}${i}`));
const SUITS4 = ["♠", "♥", "♦", "♣"];
const VALUES13 = ["A","2","3","4","5","6","7","8","9","10","J","Q","K"];

// 30 cards all of hearts (ranks 0-12 + 17 duplicates): pathological for the
// exact search — with the default deadline it aborts LOUD at ~100 ms.
function thirtyHearts() {
  const cards = [];
  for (let r = 0; r < 13; r++) cards.push(card(VALUES13[r], "♥", `h${r}`));
  for (let r = 0; r < 17; r++) cards.push(card(VALUES13[r % 13], "♥", `h2-${r}`));
  return cards;
}

// 12 fives + 12 nines, round 4 (2 trios + 1 sequence): no solution and a huge
// candidate space — the old bot search froze the event loop 5-6 s here.
function noSolutionTrios() {
  const cards = [];
  for (const [v, tag] of [["5", "f"], ["9", "n"]]) {
    for (let i = 0; i < 12; i++) cards.push(card(v, SUITS4[i % 4], `${tag}${i}`));
  }
  return cards;
}

describe("A8 — engine exact mode (human meld semantics, no card cap)", () => {
  test("partitions a valid contract with jokers and reports melds", () => {
    // Correctness test (not timing): raise the deadline so parallel test-file
    // load cannot flake it; timing behavior lives in the loud-deadline tests.
    setContractSearchDeadlineForTests(2000);
    try {
      const cards = [
        ...seq("♥", ["A","2","3","4","5","6"], "h1"),
        ...seq("♥", ["7","8","9","10","J","Q"], "h2"),
        ...seq("♠", ["10","J","Q","K"], "s3"),
        joker("j1"), joker("j2"),
      ];
      const res = solveContract(cards, ROUNDS[6], { mode: "exact" });
      assert.equal(res.valid, true);
      assert.equal(res.exhausted, false);
      // Any valid partition is acceptable (the engine may find 6+6+6 or 4+10+4):
      // 3 sequence groups, each a valid sequence, covering all 18 cards once.
      assert.equal(res.melds.length, 3);
      assert.ok(res.melds.every(m => m.type === "seq" && m.cards.length >= 4 && isValidSequence(m.cards)));
      const covered = res.melds.flatMap(m => m.cards.map(c => c.id)).sort();
      assert.deepEqual(covered, cards.map(c => c.id).sort());
    } finally {
      setContractSearchDeadlineForTests(null);
    }
  });

  test("genuine invalid is distinct from exhaustion", () => {
    const cards = [...seq("♥", ["A","2","3","4","5","6"], "h1"), card("K", "♦", "x")];
    const res = solveContract(cards, ROUNDS[6], { mode: "exact" });
    assert.equal(res.valid, false);
    assert.equal(res.exhausted, false);
  });

  test("NO card cap: a valid 24-card contract (3 sequences of 8) is accepted", () => {
    const cards = [
      ...seq("♥", ["A","2","3","4","5","6","7","8"], "h"),
      ...seq("♠", ["A","2","3","4","5","6","7","8"], "s"),
      ...seq("♦", ["5","6","7","8","9","10","J","Q"], "d"),
    ];
    const res = solveContract(cards, ROUNDS[6], { mode: "exact" });
    assert.equal(res.valid, true);
    assert.equal(res.exhausted, false);
    assert.deepEqual(res.melds.map(m => m.cards.length), [8, 8, 8]);
  });

  test("BigInt bitmask beyond 32 cards: a valid 33-card contract (3 sequences of 11)", () => {
    const eleven = ["A","2","3","4","5","6","7","8","9","10","J"];
    const cards = [...seq("♥", eleven, "h"), ...seq("♠", eleven, "s"), ...seq("♦", eleven, "d")];
    assert.equal(cards.length, 33);
    const res = solveContract(cards, ROUNDS[6], { mode: "exact" });
    assert.equal(res.valid, true);
    assert.deepEqual(res.melds.map(m => m.cards.length), [11, 11, 11]);
  });

  test("regression: the proven Phase-4 false negative (12+3+3 trios) is now found", () => {
    // 12 fives + 3 nines + 3 kings, round 3 (3 trios): the old NODE_BUDGET
    // search exhausted SILENTLY and returned invalid (proven in the Phase-4
    // report); the engine finds the 12+3+3 partition. This test checks
    // CORRECTNESS, not timing, so it raises the deadline: under parallel test
    // files the ~40 ms search could otherwise exceed the 100 ms default and
    // flake (timing behavior is covered by the dedicated loud-deadline tests).
    setContractSearchDeadlineForTests(2000);
    try {
      const cards = [];
      for (const [v, n, tag] of [["5", 12, "f"], ["9", 3, "n"], ["K", 3, "k"]]) {
        for (let i = 0; i < n; i++) cards.push(card(v, SUITS4[i % 4], `${tag}${i}`));
      }
      const res = solveContract(cards, ROUNDS[3], { mode: "exact" });
      assert.equal(res.valid, true);
      assert.equal(res.exhausted, false);
      assert.deepEqual(res.melds.map(m => m.cards.length), [12, 3, 3]);
    } finally {
      setContractSearchDeadlineForTests(null);
    }
  });

  test("insufficient cards are reported before any search", () => {
    const res = solveContract([card("5","♠","a")], ROUNDS[0], { mode: "exact" });
    assert.equal(res.valid, false);
    assert.equal(res.insufficient, true);
  });
});

describe("A8 — engine subset mode (bot semantics)", () => {
  test("finds a contract subset preferring smaller groups, deterministically", () => {
    const cards = [
      card("5","♠","a"), card("5","♥","b"), card("5","♦","c"),
      card("9","♠","d"), card("9","♥","e"), card("9","♦","f"),
      card("2","♣","g"),
    ];
    const a = findContractMelds(cards, ROUNDS[0]);
    const b = findContractMelds(cards, ROUNDS[0]);
    assert.equal(a.valid, true);
    assert.deepEqual(a.melds.map(m => m.cards.map(c => c.id)), b.melds.map(m => m.cards.map(c => c.id)));
    assert.ok(a.melds.every(m => m.cards.length === 3));
  });

  test("BigInt bitmask beyond 32 cards in subset mode (36 cards)", () => {
    const cards = [];
    for (const [v, tag] of [["5", "f"], ["9", "n"], ["K", "k"]]) {
      for (let i = 0; i < 12; i++) cards.push(card(v, SUITS4[i % 4], `${tag}${i}`));
    }
    assert.equal(cards.length, 36);
    const res = solveContract(cards, ROUNDS[3], { mode: "subset" });
    assert.equal(res.valid, true);
    assert.equal(res.melds.length, 3);
  });

  test("approved correction: two groups each needing one joker (old bot missed this)", () => {
    // Demo A from the Phase-4 report: trio 5♠5♥+joker and sequence 7♦8♦9♦+joker.
    const cards = [
      card("5","♠","a"), card("5","♥","b"),
      card("7","♦","c"), card("8","♦","d"), card("9","♦","e"),
      joker("j1"), joker("j2"),
    ];
    const res = findContractMelds(cards, ROUNDS[1]); // 1 trio + 1 sequence
    assert.equal(res.valid, true);
    assert.equal(res.melds.length, 2);
  });

  test("approved correction: second copies of a rank+suit (old bot missed this)", () => {
    // Demo B from the Phase-4 report: two copies of each rank A-4 of hearts.
    const cards = [];
    for (const v of ["A","2","3","4"]) {
      cards.push(card(v, "♥", `${v}-c1`));
      cards.push(card(v, "♥", `${v}-c2`));
    }
    const res = findContractMelds(cards, ROUNDS[2]); // 2 sequences
    assert.equal(res.valid, true);
    assert.equal(res.melds.length, 2);
  });
});

describe("A8 — wall-clock deadline is LOUD (never a silent invalid)", () => {
  test("default deadline (100 ms) aborts a pathological exact search LOUD", () => {
    assert.equal(getContractSearchDeadlineMs(), 100);
    const res = solveContract(thirtyHearts(), ROUNDS[6], { mode: "exact" });
    assert.equal(res.exhausted, true);
    assert.equal(res.valid, false);
    assert.ok(res.stats.elapsedMs >= 90, `expected ~100 ms block, got ${res.stats.elapsedMs}`);
    assert.ok(res.stats.elapsedMs < 500, `deadline must bound the block, got ${res.stats.elapsedMs}`);
  });

  test("default deadline aborts a pathological subset search LOUD and caps the memo", () => {
    const res = solveContract(noSolutionTrios(), ROUNDS[4], { mode: "subset" });
    assert.equal(res.exhausted, true);
    assert.equal(res.valid, false);
    assert.ok(res.stats.memoSize <= 50000, `memo cap respected, got ${res.stats.memoSize}`);
  });

  test("engine returns exhausted=true with stats when a 1 ms deadline hits", () => {
    setContractSearchDeadlineForTests(1);
    try {
      const res = solveContract(thirtyHearts(), ROUNDS[6], { mode: "exact" });
      assert.equal(res.exhausted, true);
      assert.equal(res.valid, false);
      assert.ok(res.stats.nodes > 0);
    } finally {
      setContractSearchDeadlineForTests(null);
    }
  });

  test("validateContract surfaces exhaustion with a distinct reason and flag", () => {
    setContractSearchDeadlineForTests(1);
    try {
      const res = validateContract(thirtyHearts(), ROUNDS[6]);
      assert.equal(res.valid, false);
      assert.equal(res.exhausted, true);
      assert.match(res.reason, /tempo limite/);
    } finally {
      setContractSearchDeadlineForTests(null);
    }
  });

  test("meldCards throws ERR.CONTRACT_SEARCH_EXHAUSTED, logs telemetry and does not mutate", () => {
    setContractSearchDeadlineForTests(1);
    try {
      const game = createEmptyGame("A8TEST");
      const a = addHuman(game, "socket-a", "Alice");
      const b = addHuman(game, "socket-b", "Bob");
      addBot(game); addBot(game);
      requestStartGame(game, a.id);
      requestStartGame(game, b.id);
      game.initialDiscardOfferPending = false;
      const me = game.players.find(p => p.id === a.id);
      me.cards = thirtyHearts();
      game.turn = a.id;
      game.phase = PHASE.DISCARD;
      game.roundIndex = 6;
      const ids = me.cards.map(c => c.id);
      assert.throws(
        () => meldCards(game, a.id, ids),
        (e) => e instanceof GameError && e.code === ERR.CONTRACT_SEARCH_EXHAUSTED
      );
      assert.ok(game.events.some(ev => ev.type === "contract_search_exhausted" && ev.mode === "human"));
      assert.equal(me.cards.length, 30, "hand intact — no mutation on exhaustion");
      assert.equal(me.hasDropped, false);
    } finally {
      setContractSearchDeadlineForTests(null);
    }
  });

  test("findContractMelds flags exhaustion for bot telemetry", () => {
    setContractSearchDeadlineForTests(1);
    try {
      const res = findContractMelds(noSolutionTrios(), ROUNDS[4]);
      assert.equal(res.valid, false);
      assert.equal(res.exhausted, true);
    } finally {
      setContractSearchDeadlineForTests(null);
    }
  });

  test("deadline test hook restores the default afterwards", () => {
    setContractSearchDeadlineForTests(5);
    assert.equal(getContractSearchDeadlineMs(), 5);
    setContractSearchDeadlineForTests(null);
    assert.equal(getContractSearchDeadlineMs(), 100);
  });

  test("realistic hands solve well within the default deadline", () => {
    const cards = [
      ...seq("♥", ["A","2","3","4","5","6","7","8"], "h"),
      ...seq("♠", ["A","2","3","4","5","6","7","8"], "s"),
      ...seq("♦", ["5","6","7","8","9","10","J","Q"], "d"),
    ];
    const res = solveContract(cards, ROUNDS[6], { mode: "exact" });
    assert.equal(res.valid, true);
    assert.equal(res.exhausted, false);
    assert.ok(res.stats.elapsedMs < 50, `realistic hand must be fast, got ${res.stats.elapsedMs} ms`);
  });

  // Gate follow-up (Fase 6, user-approved): deterministic work-budget mode.
  // Same input must give the same outcome regardless of machine load — the
  // wall-clock deadline could fire at different points between two runs.
  const stripTiming = (r) => ({
    valid: r.valid, exhausted: r.exhausted, insufficient: !!r.insufficient,
    melds: r.melds, nodes: r.stats.nodes, work: r.stats.work, memoSize: r.stats.memoSize,
  });

  test("work-budget mode is deterministic: same input, same outcome", () => {
    const cards = thirtyHearts(); // pathological: forces deep exploration
    try {
      setContractSearchWorkBudgetForTests(200000);
      const a = solveContract(cards, ROUNDS[6], { mode: "exact" });
      const b = solveContract(cards, ROUNDS[6], { mode: "exact" });
      assert.deepEqual(stripTiming(a), stripTiming(b));
      // a tiny budget always exhausts, at exactly budget+1 work units
      setContractSearchWorkBudgetForTests(10);
      const c = solveContract(cards, ROUNDS[6], { mode: "exact" });
      const d = solveContract(cards, ROUNDS[6], { mode: "exact" });
      assert.deepEqual(stripTiming(c), stripTiming(d));
      assert.equal(c.exhausted, true);
      assert.equal(c.stats.work, 11);
    } finally {
      setContractSearchWorkBudgetForTests(null);
    }
  });

  test("work-budget hook restores wall-clock mode afterwards", () => {
    setContractSearchWorkBudgetForTests(1000);
    assert.equal(getContractSearchWorkBudget(), 1000);
    setContractSearchWorkBudgetForTests(null);
    assert.equal(getContractSearchWorkBudget(), null);
  });
});
