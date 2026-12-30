// F6 — Full-game simulation and soak tests with seeds.
// Drives complete bot-only games through the real engine functions and checks
// invariants at every step: card conservation (158 cards), valid phases, no
// exceptions (illegal moves surface as thrown errors), and termination.
//
// Decks are shuffled with a seeded PRNG (mulberry32) so every game is
// reproducible: the same seed always produces the same deck and the same game.
// Phase 5 (A14): the bot decision RNG is seeded from the same game seed
// (game.botSeed), so the same seed + difficulty level reproduces the full
// trajectory including every random bot decision.
//
// Phase 5 (F6-L1, user-approved cycle guard): bot decision cycles are bounded
// in the ENGINE (playBotTurn wrapper counts repetitions of the count-level
// state signature within the round; at BOT_CYCLE_REPEAT_LIMIT — default 30 —
// the round ends scored like deck exhaustion, event "cycle_end"). This harness
// keeps its own signature-repeat detector as a SECONDARY net at a higher limit
// (40 > 30, so the engine guard always fires first) plus a step budget.

import { test, describe } from "node:test";
import assert from "node:assert/strict";

import {
  createEmptyGame, addBot, playBotTurn, playBotContraDecision,
  nextRound, publicGameStateFor, setReshuffleShuffleForTests,
  dealRound, setDealShuffleForTests, setBotCycleRepeatLimitForTests,
} from "../src/engine/gameEngine.js";
import { ROUNDS, PHASE, BOT_DIFFICULTIES } from "../../shared/constants.js";
import { setContractSearchWorkBudgetForTests } from "../src/engine/contractSearch.js";

// Gate follow-up (Fase 6, user-approved): run ALL simulations with the
// contract search in DETERMINISTIC work-budget mode instead of the wall-clock
// deadline. The wall-clock deadline made the same seed produce different
// trajectories under different CPU load (intermittent reproducibility flake).
// Budget calibrated on 6300 synthetic solves across all rounds/modes: max
// observed work was ~1.6k units with 0 exhaustions, so 200k units never fires
// in normal play (~128x headroom) while bounding pathological searches
// deterministically (approximates the old 100 ms wall-clock capacity).
setContractSearchWorkBudgetForTests(200000);

const TOTAL_CARDS = 158; // 3 decks of 52 + 2 jokers

// --- Seeded RNG (mulberry32) -------------------------------------------------
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function seededShuffle(cards, rng) {
  const a = [...cards];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Seeds the module-level deal/reshuffle shuffles with the game's RNG stream so
// the REAL dealRound (A5 flip + rotation included) stays reproducible per seed.
function seedShuffles(rng) {
  setDealShuffleForTests((cards) => seededShuffle(cards, rng));
  setReshuffleShuffleForTests((cards) => seededShuffle(cards, rng));
}

function newBotGame(roomCode, { level = "medium", seatLevels = null } = {}) {
  const game = createEmptyGame(roomCode);
  addBot(game); addBot(game); addBot(game); addBot(game);
  game.botDifficulty = level;
  if (seatLevels) game.players.forEach((p, i) => { p.botDifficulty = seatLevels[i]; });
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

function stateSignature(game) {
  return [
    game.phase, game.turn,
    game.players.map(p => `${p.cards.length}:${p.hasDropped ? 1 : 0}:${(p.meldedGroups || []).map(g => g.cards.length).join(".")}`).join("|"),
    game.drawPile.length, game.discardPile.length,
    game.contra ? game.contra.queue.join(".") : "-",
  ].join("#");
}

const VALID_PHASES = new Set([PHASE.DRAW, PHASE.DISCARD, PHASE.BOT, PHASE.CONTRA, PHASE.ROUND_END, PHASE.GAME_END]);

// Plays one round to completion. Returns { result, steps, cycleEnd, ... }.
// result: "round_end" | "game_end" | "stall". cycleEnd: true when the round
// was ended by the engine cycle guard (event "cycle_end") — a legitimate,
// approved termination, NOT a stall.
// The repeat detector is the secondary net: its limit (40) sits ABOVE the
// engine guard limit (30) so the guard always fires first on real cycles.
function playRound(game, { maxSteps = 20000, stallRepeatLimit = 40 } = {}) {
  let steps = 0;
  const seen = new Map();
  while (game.phase !== PHASE.ROUND_END && game.phase !== PHASE.GAME_END) {
    if (++steps > maxSteps) {
      return { result: "stall", steps, reason: `step budget ${maxSteps} exceeded`, phase: game.phase, turn: game.turn,
        drawPile: game.drawPile.length, discardPile: game.discardPile.length,
        hands: game.players.map(p => `${p.id}:${p.cards.length}:${p.hasDropped ? "dropped" : "open"}`) };
    }
    assert.ok(VALID_PHASES.has(game.phase), `invalid phase ${game.phase} at step ${steps}`);
    assert.equal(countAllCards(game), TOTAL_CARDS, `card conservation violated at step ${steps} (round ${game.roundIndex})`);

    const sig = stateSignature(game);
    const count = (seen.get(sig) || 0) + 1;
    seen.set(sig, count);
    if (count > stallRepeatLimit) {
      return {
        result: "stall", steps, reason: `state repeated ${count}x (no progress)`,
        phase: game.phase, turn: game.turn,
        drawPile: game.drawPile.length, discardPile: game.discardPile.length,
        hands: game.players.map(p => `${p.id}:${p.cards.length}:${p.hasDropped ? "dropped" : "open"}`),
      };
    }

    const current = game.players.find(p => p.id === game.turn);
    assert.ok(current, `turn points to missing player ${game.turn}`);
    assert.equal(current.type, "bot", `non-bot seat ${current.id} reached in bot-only simulation`);

    if (game.phase === PHASE.CONTRA) playBotContraDecision(game, current.id);
    else playBotTurn(game, current.id);
  }
  const cycleEnd = (game.events || []).some(e => e.type === "cycle_end");
  return { result: game.phase === PHASE.GAME_END ? "game_end" : "round_end", steps, cycleEnd };
}

// Plays a full 7-round game with one seed at one difficulty level (or with
// per-seat levels for tournaments). The bot RNG is seeded from the same seed
// (A14 reproducibility: same seed + level -> same trajectory).
function playFullGame(seed, { level = "medium", seatLevels = null } = {}) {
  const rng = mulberry32(seed);
  // A3/A5: reshuffles and the opening deal (including the King-of-Hearts flip)
  // must stay reproducible per seed — inject the same seeded RNG stream used
  // for the deal (production uses the crypto shuffle).
  seedShuffles(rng);
  const game = newBotGame(`SIM${String(seed).slice(-4)}`, { level, seatLevels });
  game.botSeed = seed; // A14: bot decisions draw from this seed's stream
  const rounds = [];
  for (let r = 0; r < ROUNDS.length; r++) {
    dealRound(game, r);
    const res = playRound(game);
    rounds.push({ round: r, ...res });
    if (res.result === "stall") break;
  }
  return { seed, level, rounds, finalPhase: game.phase, finalRanking: game.finalRanking, game };
}

// F6-L1 history (Phases 0-4): deterministic bot decision cycles found by the
// extended soak. Post-A8 records (all with NON-EMPTY draw piles — zero
// exhaustion stalls): 134623 (round 1, CONTRA, seat1, draw 70, discard 6),
// 174218 (round 5, DISCARD, seat4, draw 92, discard 1), 475140 (round 5,
// DISCARD, seat3, draw 49, discard 16). 126704 was the Phase-0 exhaustion seed
// (resolved by A3 in Phase 2; in Phase 5 trajectories it reappeared as a
// decision cycle). Phase 5 measurement showed these cycles are structural
// (rounds where nobody can complete the contract), which is why the
// user-approved engine cycle guard exists. These seeds are now regression
// evidence: they must COMPLETE (naturally or via the guard), never stall.
const HISTORICAL_CYCLE_SEEDS = [134623, 174218, 475140, 126704];

describe("F6 — seeded full-game simulations", () => {
  test("a seeded game is reproducible: same seed + level, same result", () => {
    for (const level of BOT_DIFFICULTIES) {
      const a = playFullGame(12345, { level });
      const b = playFullGame(12345, { level });
      assert.deepEqual(a.rounds.map(r => r.result), b.rounds.map(r => r.result), `${level}: same results`);
      assert.deepEqual(a.rounds.map(r => r.steps), b.rounds.map(r => r.steps), `${level}: same steps`);
    }
  });

  test("nextRound transitions from ROUND_END to the next deal (bot-only room: no humans to vote)", () => {
    const rng = mulberry32(777);
    seedShuffles(rng);
    const game = newBotGame("SIMNext");
    game.botSeed = 777;
    dealRound(game, 0);
    const res = playRound(game);
    assert.notEqual(res.result, "stall", "round 0 must complete to exercise nextRound");
    assert.equal(game.phase, PHASE.ROUND_END);
    // A6: a bot-only room has no human voters, so it advances immediately.
    nextRound(game);
    assert.equal(game.roundIndex, 1, "nextRound advances the round index");
    assert.equal(game.phase, PHASE.DRAW, "next round starts in the draw phase");
    assert.equal(game.players[0].cards.length, ROUNDS[1].cards, "next round deals the right card count");
    assert.equal(countAllCards(game), TOTAL_CARDS, "conservation holds after nextRound");
  });

  test("soak: seeded full games — invariants hold, results recorded", () => {
    // Default 12 games keeps the suite fast; F6_SOAK_GAMES overrides for a
    // deeper run (e.g. F6_SOAK_GAMES=100 node --test tests/simulation.test.js).
    // F6_SOAK_LEVEL picks the difficulty level (default medium).
    const soakGames = Number(process.env.F6_SOAK_GAMES) || 12;
    const level = process.env.F6_SOAK_LEVEL || "medium";
    assert.ok(BOT_DIFFICULTIES.includes(level), `unknown F6_SOAK_LEVEL ${level}`);
    const summary = { completed: 0, stalls: [], totalSteps: 0, gameEnds: 0, cycleEnds: 0 };
    for (let seed = 1; seed <= soakGames; seed++) {
      const gameSeed = seed * 7919;
      const g = playFullGame(gameSeed, { level });
      for (const r of g.rounds) {
        summary.totalSteps += r.steps;
        if (r.cycleEnd) summary.cycleEnds++;
        if (r.result === "stall") {
          summary.stalls.push({ seed: gameSeed, round: r.round, reason: r.reason, phase: r.phase, turn: r.turn, drawPile: r.drawPile, discardPile: r.discardPile, hands: r.hands });
        } else {
          summary.completed++;
        }
        if (r.result === "game_end") summary.gameEnds++;
      }
      if (g.finalPhase === PHASE.GAME_END) {
        assert.ok(Array.isArray(g.finalRanking) && g.finalRanking.length === 4, "final ranking lists the 4 players");
        const totals = g.finalRanking.map(p => p.total);
        assert.deepEqual([...totals].sort((x, y) => x - y), totals, "ranking sorted by total points ascending");
      }
    }
    console.log(`[F6 soak ${level}] rounds completed: ${summary.completed}, game_ends: ${summary.gameEnds}, total steps: ${summary.totalSteps}, cycle-guard ends: ${summary.cycleEnds}, stalls: ${summary.stalls.length}`);
    for (const s of summary.stalls) console.log(`[F6 soak ${level}] STALL seed=${s.seed} round=${s.round} phase=${s.phase} turn=${s.turn} draw=${s.drawPile} discard=${s.discardPile} hands=${JSON.stringify(s.hands)} reason=${s.reason}`);
    // Baseline assertion: no illegal moves (exceptions) and card conservation
    // held at every step of every game (asserted inside playRound); the
    // engine cycle guard bounds every decision cycle, so no stall is expected.
    assert.equal(summary.stalls.length, 0, `soak must be deadlock-free; found ${summary.stalls.length} stall(s) — see log above`);
  });

  test("F6-L1 regression: historical cycle seeds now COMPLETE (naturally or via the guard)", () => {
    for (const seed of HISTORICAL_CYCLE_SEEDS) {
      const g = playFullGame(seed, { level: "medium" });
      const stall = g.rounds.find(r => r.result === "stall");
      assert.ok(!stall, `seed ${seed} must not stall anymore (cycle guard)`);
      assert.equal(g.rounds.length, ROUNDS.length, `seed ${seed} plays all ${ROUNDS.length} rounds`);
      assert.equal(g.finalPhase, PHASE.GAME_END, `seed ${seed} reaches GAME_END`);
      const guardEnds = g.rounds.filter(r => r.cycleEnd).length;
      console.log(`[F6-L1] seed ${seed}: completed, ${guardEnds} round(s) ended by the cycle guard`);
    }
  });

  test("F6-L1 guard integration: the known cycle seed 174218 is caught by the engine guard", () => {
    // Seed 174218 (medium) cycled in round 5 pre-guard (DISCARD, seat4,
    // draw 92, discard 1). With the guard at its production default (30
    // signature repetitions), round 5 must end via a cycle_end event and the
    // game must continue to GAME_END. Rounds 0-4 are normal and must NOT
    // trigger the guard (no false positives at the default limit).
    const g = playFullGame(174218, { level: "medium" });
    assert.equal(g.finalPhase, PHASE.GAME_END, "game completes");
    const cycleRounds = g.rounds.filter(r => r.cycleEnd).map(r => r.round);
    assert.ok(cycleRounds.length >= 1, "the guard fired at least once");
    assert.ok(cycleRounds.includes(5), `the known cycle round 5 was caught by the guard (got rounds ${JSON.stringify(cycleRounds)})`);
    for (const r of g.rounds) {
      assert.notEqual(r.result, "stall", `round ${r.round} must not stall`);
      if (r.round < 5) assert.equal(r.cycleEnd, false, `normal round ${r.round} must not false-positive`);
    }
  });

  test("A3 regression: former exhaustion livelock seed completes the game", () => {
    // 126704 stalled pre-A3 with an empty deck (drawPile 0). A3 made
    // exhaustion resolve; in Phase 5 trajectories it reappeared as a decision
    // cycle, now bounded by the cycle guard. Either way it must complete.
    const g = playFullGame(126704, { level: "medium" });
    const stall = g.rounds.find(r => r.result === "stall");
    assert.ok(!stall, "seed 126704 must not stall anymore");
    assert.equal(g.rounds.length, ROUNDS.length, `seed 126704 plays all ${ROUNDS.length} rounds`);
    assert.equal(g.finalPhase, PHASE.GAME_END, "seed 126704 reaches GAME_END");
  });

  test("spectator public state during simulation never leaks private cards", () => {
    const rng = mulberry32(999);
    seedShuffles(rng);
    const game = newBotGame("SIMPub");
    game.botSeed = 999;
    game.inviteToken = "secret-token";
    dealRound(game, 0);
    for (let i = 0; i < 40 && game.phase !== PHASE.ROUND_END && game.phase !== PHASE.GAME_END; i++) {
      const current = game.players.find(p => p.id === game.turn);
      if (game.phase === PHASE.CONTRA) playBotContraDecision(game, current.id);
      else playBotTurn(game, current.id);
      const pub = publicGameStateFor(game, "spec-socket", { spectator: true });
      assert.equal(pub.spectator, true);
      assert.equal(pub.viewerSeatId, null);
      assert.equal(pub.inviteToken, undefined, "spectators never receive the invite token");
      for (const p of pub.players) {
        assert.equal(p.cards.length, 0, "spectator state never includes hand cards");
        assert.ok(!("seatToken" in p), "seatToken never exposed");
        assert.ok(!("socketId" in p), "socketId never exposed");
      }
      assert.equal(pub.drawPile.length, 0, "draw pile contents hidden");
      assert.ok(pub.drawCount >= 0);
      // Phase 5: the cycle-guard state never leaks either.
      assert.equal(pub.botSigCounts, undefined);
      assert.equal(pub.botSeed, undefined);
    }
  });
});
