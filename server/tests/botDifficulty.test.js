// G3/A11/A13/F1-expanded (Phase 5) — difficulty levels end to end:
// engine rules, DTO exposure, socket event, penalty-availability guard,
// per-level behavior (Easy randomness reproducible, Medium/Hard joker-first)
// and decision performance vs the 100 ms contractSearch deadline.

process.env.BOT_DELAY_MS = "100";
process.env.TURN_TIMEOUT_MS = "600000";

import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { makeFakeIo, makeFakeSocket, emitEvent } from "./helpers/mockIo.js";

const { registerGameSocket, setFlipGateForTests } = await import("../src/socket/gameSocket.js");
setFlipGateForTests(false);
const { getRoom } = await import("../src/rooms/roomManager.js");
const {
  createEmptyGame, addHuman, addBot, setBotDifficulty, publicGameStateFor,
  playBotTurn, playBotContraDecision, penaltyCardAvailable, dealRound,
  meldCards,
} = await import("../src/engine/gameEngine.js");
const { nextBotRandom, ensureBotRng } = await import("../src/engine/botRng.js");
const { PHASE, ROUNDS, BOT_DIFFICULTIES, BOT_DIFFICULTY_DEFAULT } = await import("../../shared/constants.js");
const { rigStarterToSeat1 } = await import("./helpers/dealRig.js");

rigStarterToSeat1();

const card = (value, suit, id) => ({ id: id || `${value}${suit}-${Math.random()}`, value, suit, isJoker: false });
const joker = (id = "J1") => ({ id, value: "JKR", suit: "★", isJoker: true });

function botGame(level = BOT_DIFFICULTY_DEFAULT, seed = 12345) {
  const game = createEmptyGame("DIFF1");
  addBot(game); addBot(game); addBot(game); addBot(game);
  game.botDifficulty = level;
  game.botSeed = seed;
  return game;
}

function countAllCards(game) {
  let total = game.drawPile.length + game.discardPile.length;
  for (const p of game.players) {
    total += p.cards.length;
    for (const g of p.meldedGroups || []) total += (g.cards || []).length;
  }
  return total;
}

describe("G3 — setBotDifficulty (engine rules)", () => {
  test("default is Medium; lobby human sets any approved level; DTO exposes it", () => {
    const game = createEmptyGame("G3ENG");
    addHuman(game, "sock-host", "Alice");
    assert.equal(game.botDifficulty, BOT_DIFFICULTY_DEFAULT);
    assert.equal(publicGameStateFor(game, "sock-host").botDifficulty, "medium");
    for (const level of BOT_DIFFICULTIES) {
      setBotDifficulty(game, "seat1", level);
      assert.equal(game.botDifficulty, level);
      assert.equal(publicGameStateFor(game, "sock-host").botDifficulty, level);
    }
    assert.ok(game.events.some(e => e.type === "bot_difficulty"), "structured event recorded");
  });

  test("rejects invalid levels, non-lobby phases and non-human players", () => {
    const game = createEmptyGame("G3ENG2");
    addHuman(game, "sock-host", "Alice");
    assert.throws(() => setBotDifficulty(game, "seat1", "nightmare"), /dificuldade inválido/i);
    assert.throws(() => setBotDifficulty(game, "seat1", "nightmare"), (e) => e.code === "INVALID_PAYLOAD");
    game.phase = PHASE.DRAW;
    assert.throws(() => setBotDifficulty(game, "seat1", "hard"), (e) => e.code === "INVALID_PHASE");
    game.phase = PHASE.LOBBY;
    addBot(game); // seat2 is a bot
    assert.throws(() => setBotDifficulty(game, "seat2", "easy"), (e) => e.code === "HUMANS_ONLY");
  });

  test("botSeed and RNG states never leak through the DTO whitelist", () => {
    const game = botGame("hard", 777);
    ensureBotRng(game);
    nextBotRandom(game);
    const dto = publicGameStateFor(game, "nobody", { spectator: true });
    assert.equal(dto.botSeed, undefined);
    assert.equal(dto.botRngState, undefined);
    assert.equal(dto.botTimingRngState, undefined);
    assert.equal(dto.botDifficulty, "hard");
    assert.equal(JSON.stringify(dto).includes("botSeed"), false);
  });
});

describe("G3 — set_bot_difficulty (socket event)", () => {
  let sockCounter = 0;
  function setup() {
    const io = makeFakeIo();
    registerGameSocket(io);
    return { io, newSocket: () => makeFakeSocket(io, `diff-sock-${++sockCounter}`) };
  }

  test("seated human sets the level; ack and broadcast carry it", async () => {
    const { io, newSocket } = setup();
    const host = newSocket();
    const created = await emitEvent(host, "create_room", { name: "Alice" });
    assert.equal(created.ok, true);
    const res = await emitEvent(host, "set_bot_difficulty", { code: created.code, level: "hard" });
    assert.equal(res.ok, true, `ack failed: ${res.error}`);
    assert.equal(res.level, "hard");
    const game = getRoom(created.code);
    assert.equal(game.botDifficulty, "hard");
    const states = io._emitted.filter(e => e.event === "game_state");
    assert.ok(states.length > 0, "state broadcast after the change");
    assert.equal(states[states.length - 1].payload.botDifficulty, "hard");
  });

  test("rejects invalid level, strangers and post-lobby changes", async () => {
    const { newSocket } = setup();
    const host = newSocket();
    const created = await emitEvent(host, "create_room", { name: "Alice" });
    const bad = await emitEvent(host, "set_bot_difficulty", { code: created.code, level: "nightmare" });
    assert.equal(bad.ok, false);
    assert.equal(bad.code, "INVALID_PAYLOAD");
    const stranger = newSocket();
    const notIn = await emitEvent(stranger, "set_bot_difficulty", { code: created.code, level: "easy" });
    assert.equal(notIn.ok, false);
    assert.equal(notIn.code, "NOT_IN_ROOM");
    const game = getRoom(created.code);
    game.phase = PHASE.DRAW; // simulate a started game
    const late = await emitEvent(host, "set_bot_difficulty", { code: created.code, level: "easy" });
    assert.equal(late.ok, false);
    assert.equal(late.code, "INVALID_PHASE");
    assert.equal(game.botDifficulty, "medium", "failed attempts never mutate the room");
  });
});

describe("F1 expanded — penalty availability guard (never buy contra without a penalty card)", () => {
  test("penaltyCardAvailable accounts for the contra card leaving the pile and the A3 reshuffle", () => {
    const game = botGame();
    game.drawPile = [card("5", "♠", "d1")];
    game.discardPile = [card("9", "♥", "c1")];
    assert.equal(penaltyCardAvailable(game), true, "deck has a card");
    game.drawPile = [];
    game.discardPile = [card("9", "♥", "c1"), card("8", "♠", "c2"), card("7", "♣", "c3")];
    assert.equal(penaltyCardAvailable(game), true, "after the buy 2 remain -> reshuffle recycles 1");
    game.discardPile = [card("9", "♥", "c1"), card("8", "♠", "c2")];
    assert.equal(penaltyCardAvailable(game), false, "after the buy only the top remains -> no penalty card");
    game.discardPile = [card("9", "♥", "c1")];
    assert.equal(penaltyCardAvailable(game), false, "single-card pile");
  });

  test("a bot declines a penalty buy when no penalty card exists; free pickups still allowed", () => {
    const game = botGame("medium", 4242);
    const bot = game.players[0]; // seat1
    const other = game.players[1]; // seat2 — FREE_DISCARD_FROM[seat1] = seat2
    // Penalty scenario: discardedBy = seat4 (not the free previous seat).
    game.drawPile = [];
    game.discardPile = [card("9", "♥", "c1")]; // only the contra card
    bot.cards = [card("5", "♠", "h1")];
    game.phase = PHASE.CONTRA;
    game.turn = bot.id;
    game.contra = { cardId: "c1", discardedBy: "seat4", pendingTurn: "seat4", queue: [bot.id] };
    const before = bot.cards.length;
    playBotContraDecision(game, bot.id);
    assert.equal(bot.cards.length, before, "penalty buy declined: no penalty card available");
    assert.ok(!bot.cards.some(c => c.id === "c1"));

    // Same window but FREE pickup (discardedBy = seat2): always allowed.
    const game2 = botGame("medium", 4242);
    const bot2 = game2.players[0];
    game2.drawPile = [];
    game2.discardPile = [joker("J9")];
    bot2.cards = [card("5", "♠", "h1")];
    game2.phase = PHASE.CONTRA;
    game2.turn = bot2.id;
    game2.contra = { cardId: "J9", discardedBy: "seat2", pendingTurn: "seat2", queue: [bot2.id] };
    playBotContraDecision(game2, bot2.id);
    assert.ok(bot2.cards.some(c => c.id === "J9"), "free pickup of the joker still happens");
  });
});

describe("G3/A14 — per-level behavior", () => {
  function contraWindow(game, bot, discardedBy, cardOnPile) {
    game.discardPile = [cardOnPile];
    game.phase = PHASE.CONTRA;
    game.turn = bot.id;
    game.contra = { cardId: cardOnPile.id, discardedBy, pendingTurn: discardedBy, queue: [bot.id] };
  }

  test("A13: Medium and Hard always buy a joker when legal (even with penalty)", () => {
    for (const level of ["medium", "hard"]) {
      const game = botGame(level, 999);
      const bot = game.players[0];
      bot.cards = [card("5", "♠", "h1"), card("9", "♦", "h2")];
      game.drawPile = [card("2", "♣", "d1"), card("3", "♣", "d2")]; // penalty card available
      contraWindow(game, bot, "seat4", joker("J77")); // seat4 -> penalty for seat1
      playBotContraDecision(game, bot.id);
      assert.ok(bot.cards.some(c => c.id === "J77"), `${level} bot bought the joker with penalty`);
    }
  });

  test("A14: Easy contra decisions are random but reproducible per seed", () => {
    const runSequence = (seed) => {
      const game = botGame("easy", seed);
      const bot = game.players[0];
      const outcomes = [];
      for (let i = 0; i < 40; i++) {
        // Fresh window each time; penalty card always available; useless card.
        game.drawPile = [card("2", "♣", `d${i}`), card("3", "♣", `e${i}`)];
        bot.cards = [card("5", "♠", `h${i}`)];
        bot.hasDropped = false;
        contraWindow(game, bot, "seat4", card("K", "♦", `c${i}`));
        const handBefore = bot.cards.length;
        playBotContraDecision(game, bot.id);
        outcomes.push(bot.cards.length > handBefore ? "buy" : "pass");
        // Reset the window for the next iteration.
        game.phase = PHASE.CONTRA;
      }
      return outcomes;
    };
    const a = runSequence(2024);
    const b = runSequence(2024);
    assert.deepEqual(a, b, "same seed -> identical easy contra sequence");
    const buys = a.filter(x => x === "buy").length;
    assert.ok(buys > 4 && buys < 36, `roughly half buys over 40 windows (got ${buys})`);
    const c = runSequence(2025);
    assert.notDeepEqual(a, c, "different seed -> different sequence");
  });

  test("Easy full turns never throw and conserve cards (legality by construction)", () => {
    // Legality invariant only (F1 expanded): no exception, card conservation
    // at every step. Termination of Easy churn is measured separately in the
    // soak/tournament evidence (F6-L1) — it is NOT asserted here.
    for (const seed of [11, 22, 33]) {
      const game = botGame("easy", seed);
      dealRound(game, 0);
      let steps = 0;
      while (game.phase !== PHASE.ROUND_END && game.phase !== PHASE.GAME_END && steps < 2000) {
        steps++;
        assert.equal(countAllCards(game), 158, "card conservation holds every step");
        const current = game.players.find(p => p.id === game.turn);
        assert.equal(current.type, "bot");
        if (game.phase === PHASE.CONTRA) playBotContraDecision(game, current.id);
        else playBotTurn(game, current.id); // must never throw (illegal move)
      }
      console.log(`[easy legality] seed ${seed}: ${steps} steps, phase=${game.phase}`);
    }
  });

  test("Medium and Hard turns are reproducible per seed (same seed -> same trajectory)", () => {
    const playRound = (level, seed) => {
      const game = botGame(level, seed);
      dealRound(game, 2);
      const log = [];
      let steps = 0;
      while (game.phase !== PHASE.ROUND_END && game.phase !== PHASE.GAME_END && steps < 600) {
        steps++;
        const current = game.players.find(p => p.id === game.turn);
        if (game.phase === PHASE.CONTRA) playBotContraDecision(game, current.id);
        else playBotTurn(game, current.id);
        log.push(`${game.phase}:${game.turn}:${game.discardPile[0]?.id}`);
      }
      return { steps, log, phase: game.phase };
    };
    for (const level of ["medium", "hard"]) {
      const a = playRound(level, 5150);
      const b = playRound(level, 5150);
      assert.equal(a.steps, b.steps, `${level}: same seed -> same step count`);
      assert.deepEqual(a.log, b.log, `${level}: same seed -> same trajectory`);
    }
  });
});

describe("F1 expanded — decision performance vs the 100 ms contractSearch deadline", () => {
  test("p95 of a bot decision stays well under 100 ms per level (real dealt + inflated hands)", () => {
    const results = {};
    for (const level of BOT_DIFFICULTIES) {
      const times = [];
      for (let seed = 1; seed <= 24; seed++) {
        const game = botGame(level, seed * 131);
        dealRound(game, 6); // 13-card hands, 3 sequences contract
        game.initialDiscardOfferPending = false;
        for (const bot of game.players) {
          // Realistic hand as dealt.
          game.phase = PHASE.DISCARD;
          game.turn = bot.id;
          let t0 = performance.now();
          playBotTurn(game, bot.id);
          times.push(performance.now() - t0);
          // Inflated variant: duplicate the hand to ~26 cards (churn states).
          const inflated = botGame(level, seed * 131 + 7);
          dealRound(inflated, 6);
          inflated.initialDiscardOfferPending = false;
          const b2 = inflated.players.find(p => p.id === bot.id);
          b2.cards = [...b2.cards, ...b2.cards.map(c => ({ ...c, id: c.id + "-dup" }))];
          inflated.phase = PHASE.DISCARD;
          inflated.turn = b2.id;
          t0 = performance.now();
          playBotTurn(inflated, b2.id);
          times.push(performance.now() - t0);
        }
      }
      times.sort((a, b) => a - b);
      const p50 = times[Math.floor(times.length * 0.5)];
      const p95 = times[Math.floor(times.length * 0.95)];
      const max = times[times.length - 1];
      results[level] = { n: times.length, p50: +p50.toFixed(2), p95: +p95.toFixed(2), max: +max.toFixed(2) };
      assert.ok(p95 < 100, `${level} p95 ${p95.toFixed(2)}ms must stay under the 100 ms deadline`);
    }
    console.log("[F1 perf] decision ms per level:", JSON.stringify(results));
  });
});

// ---------------------------------------------------------------------------
// F6-L1 — cycle guard (Phase 5, user-approved mechanism: signature repeats).
// The positive detection test against a real known cycle seed lives in
// simulation.test.js (it needs the seeded-shuffle rig); here we cover the
// hook, the per-round reset, the human no-op and the no-false-positive
// behavior on a normal rigged round.
// ---------------------------------------------------------------------------

describe("F6-L1 — cycle guard (signature repeats, approved mechanism)", () => {
  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function rigDeal(seed) {
    const rng = mulberry32(seed);
    const shuffle = (cards) => {
      const a = [...cards];
      for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(rng() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
      }
      return a;
    };
    return shuffle;
  }

  test("limit hook: set, read, restore (default 30)", async () => {
    const { setBotCycleRepeatLimitForTests, getBotCycleRepeatLimit } = await import("../src/engine/gameEngine.js");
    setBotCycleRepeatLimitForTests(7);
    assert.equal(getBotCycleRepeatLimit(), 7);
    setBotCycleRepeatLimitForTests(0); // invalid -> restore env/default
    assert.equal(getBotCycleRepeatLimit(), 30);
  });

  test("dealRound resets the signature map; human seats never feed it", async () => {
    const { setDealShuffleForTests, setReshuffleShuffleForTests } = await import("../src/engine/gameEngine.js");
    setDealShuffleForTests(rigDeal(12345));
    setReshuffleShuffleForTests(rigDeal(12345));
    const game = botGame("medium", 12345);
    dealRound(game, 0);
    assert.deepEqual(game.botSigCounts, {}, "fresh round starts with an empty signature map");
    // Human seat: playBotTurn is a no-op and must not touch the map.
    const human = game.players[0];
    human.type = "human"; human.socketId = "sock-h";
    game.turn = human.id;
    playBotTurn(game, human.id);
    assert.deepEqual(game.botSigCounts, {}, "human turns never feed the cycle counter");
  });

  test("a normal rigged round completes with NO cycle_end at the default limit", async () => {
    const { setDealShuffleForTests, setReshuffleShuffleForTests } = await import("../src/engine/gameEngine.js");
    setDealShuffleForTests(rigDeal(12345));
    setReshuffleShuffleForTests(rigDeal(12345));
    const game = botGame("medium", 12345);
    dealRound(game, 0);
    let steps = 0;
    while (game.phase !== PHASE.ROUND_END && game.phase !== PHASE.GAME_END && steps < 2000) {
      steps++;
      const current = game.players.find(p => p.id === game.turn);
      if (game.phase === PHASE.CONTRA) playBotContraDecision(game, current.id);
      else playBotTurn(game, current.id);
    }
    assert.equal(game.phase, PHASE.ROUND_END, "normal round completes");
    assert.equal((game.events || []).some(e => e.type === "cycle_end"), false,
      "no false positive on a normal round at the default limit");
  });
});
