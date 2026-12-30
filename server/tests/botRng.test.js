// A14/A11 (Phase 5) — seeded bot RNG and per-level timing.
// Reproducibility contract (approved): same game seed -> same bot trajectory.
// The RNG state lives on the game object as plain numbers derived from
// game.botSeed; two independent streams (decisions vs timing) so socket-layer
// jitter never perturbs decision reproducibility.

import { test, describe } from "node:test";
import assert from "node:assert/strict";

import {
  ensureBotRng, nextBotRandom, nextBotTimingRandom, makeBotRng,
  getBotLevel, botStepDelayMs, BOT_DELAY_RANGES,
} from "../src/engine/botRng.js";
import { createEmptyGame, addBot } from "../src/engine/gameEngine.js";
import { PHASE, BOT_DIFFICULTIES, BOT_DIFFICULTY_DEFAULT } from "../../shared/constants.js";

function gameWithSeed(seed) {
  const game = createEmptyGame("RNGTEST");
  addBot(game);
  game.botSeed = seed;
  return game;
}

describe("A14 — seeded bot RNG (mulberry32 on the game object)", () => {
  test("same seed produces the same decision stream; different seeds diverge", () => {
    const a = gameWithSeed(42);
    const b = gameWithSeed(42);
    const c = gameWithSeed(43);
    const seqA = Array.from({ length: 20 }, () => nextBotRandom(a));
    const seqB = Array.from({ length: 20 }, () => nextBotRandom(b));
    const seqC = Array.from({ length: 20 }, () => nextBotRandom(c));
    assert.deepEqual(seqA, seqB, "same seed -> identical stream");
    assert.notDeepEqual(seqA, seqC, "different seeds -> different streams");
    for (const v of seqA) assert.ok(v >= 0 && v < 1, "values in [0,1)");
  });

  test("legacy games without botSeed fall back to a deterministic default seed", () => {
    const a = createEmptyGame("RNGLEGACY");
    const b = createEmptyGame("RNGLEGACY");
    assert.equal(nextBotRandom(a), nextBotRandom(b));
  });

  test("decision and timing streams are independent", () => {
    const g1 = gameWithSeed(7);
    const g2 = gameWithSeed(7);
    // Advance only the timing stream on g1.
    for (let i = 0; i < 5; i++) nextBotTimingRandom(g1);
    assert.equal(nextBotRandom(g1), nextBotRandom(g2), "timing draws never perturb the decision stream");
  });

  test("makeBotRng binds the decision stream; state persists on the game as plain numbers", () => {
    const game = gameWithSeed(99);
    const rng = makeBotRng(game);
    rng(); rng();
    assert.equal(typeof game.botRngState, "number");
    assert.equal(typeof game.botSeed, "number");
    assert.equal(typeof game.botTimingRngState, "number");
    // No functions stored on the game object (DTO-safe, serializable state).
    for (const key of ["botRngState", "botTimingRngState", "botSeed"]) {
      assert.equal(typeof game[key], "number", `${key} is a plain number`);
    }
  });

  test("ensureBotRng is idempotent and does not reset an advanced stream", () => {
    const game = gameWithSeed(5);
    nextBotRandom(game);
    const state = game.botRngState;
    ensureBotRng(game);
    assert.equal(game.botRngState, state);
  });
});

describe("G3 — getBotLevel (room level with per-seat override for tournaments)", () => {
  test("defaults to the room level, then the shared default", () => {
    const game = createEmptyGame("LVL");
    const bot = { id: "seat1", type: "bot" };
    assert.equal(getBotLevel(game, bot), BOT_DIFFICULTY_DEFAULT);
    game.botDifficulty = "hard";
    assert.equal(getBotLevel(game, bot), "hard");
    bot.botDifficulty = "easy"; // per-seat override (tests/tournaments only)
    assert.equal(getBotLevel(game, bot), "easy");
  });

  test("invalid levels fall back to the default", () => {
    const game = createEmptyGame("LVL2");
    game.botDifficulty = "nightmare";
    assert.equal(getBotLevel(game, { id: "seat1" }), BOT_DIFFICULTY_DEFAULT);
    assert.ok(BOT_DIFFICULTIES.includes(BOT_DIFFICULTY_DEFAULT));
  });
});

describe("A11 — per-level bot step delay (jitter ranges, opening window at the top)", () => {
  test("every level stays inside its approved range across many draws", () => {
    for (const level of BOT_DIFFICULTIES) {
      const game = gameWithSeed(1234);
      game.botDifficulty = level;
      const bot = { id: "seat1", type: "bot", hasDropped: true };
      const [min, max] = BOT_DELAY_RANGES[level];
      for (let i = 0; i < 200; i++) {
        const d = botStepDelayMs(game, bot, PHASE.DISCARD);
        assert.ok(d >= min && d <= max, `${level} delay ${d} within [${min},${max}]`);
      }
    }
  });

  test("the contract-opening window sits at the TOP of the range", () => {
    for (const level of BOT_DIFFICULTIES) {
      const game = gameWithSeed(77);
      game.botDifficulty = level;
      const bot = { id: "seat1", type: "bot", hasDropped: false };
      const [, max] = BOT_DELAY_RANGES[level];
      // Not dropped + turn phase (not contra) = may open this turn.
      assert.equal(botStepDelayMs(game, bot, PHASE.DRAW), max);
      assert.equal(botStepDelayMs(game, bot, PHASE.DISCARD), max);
      // Contra decisions are not opening windows.
      const d = botStepDelayMs(game, bot, PHASE.CONTRA);
      const [min] = BOT_DELAY_RANGES[level];
      assert.ok(d >= min && d <= max);
      // Already dropped: normal jitter inside the range.
      const dropped = { id: "seat1", type: "bot", hasDropped: true };
      const d2 = botStepDelayMs(game, dropped, PHASE.DISCARD);
      assert.ok(d2 >= min && d2 <= max);
    }
  });

  test("delay draws come from the timing stream (decision stream untouched)", () => {
    const g1 = gameWithSeed(31);
    const g2 = gameWithSeed(31);
    const bot = { id: "seat1", type: "bot", hasDropped: true };
    botStepDelayMs(g1, bot, PHASE.DISCARD);
    assert.equal(nextBotRandom(g1), nextBotRandom(g2));
  });
});
