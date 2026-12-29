// F6 — Full-game simulation and soak tests with seeds.
// Drives complete bot-only games through the real engine functions and checks
// invariants at every step: card conservation (158 cards), valid phases, no
// exceptions (illegal moves surface as thrown errors), and termination
// (deadlock detection via a step budget and repeated-state detection).
//
// Decks are shuffled with a seeded PRNG (mulberry32) so every game is
// reproducible: the same seed always produces the same deck and the same game.
// This is a characterization baseline — it records current behavior, it does
// not change any rule.

import { test, describe } from "node:test";
import assert from "node:assert/strict";

import { buildDeck } from "../src/engine/deck.js";
import {
  createEmptyGame, addBot, playBotTurn, playBotContraDecision,
  nextRound, publicGameStateFor, setReshuffleShuffleForTests,
} from "../src/engine/gameEngine.js";
import { ROUNDS, PHASE } from "../../shared/constants.js";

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

// Mirrors dealRound but with a seeded deck, so simulations are reproducible.
function dealSeeded(game, roundIndex, rng) {
  game.roundIndex = roundIndex;
  const round = ROUNDS[roundIndex];
  const deck = seededShuffle(buildDeck(), rng);
  game.players.forEach(p => { p.cards = []; p.meldedGroups = []; p.hasDropped = false; });
  let i = 0;
  for (let c = 0; c < round.cards; c++) {
    for (const seatId of game.turnOrder) {
      game.players.find(p => p.id === seatId).cards.push(deck[i++]);
    }
  }
  game.discardPile = [deck[i++]];
  game.drawPile = deck.slice(i);
  game.turn = "seat1";
  game.phase = PHASE.DRAW;
  game.contra = null;
  game.finalRanking = null;
  game.ready = { start: {}, newGame: {} };
  game.initialDiscardOfferPending = true;
  game.log = [];
  return game;
}

function newBotGame(roomCode) {
  const game = createEmptyGame(roomCode);
  addBot(game); addBot(game); addBot(game); addBot(game);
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

// Plays one round to completion. Returns { result, steps, ... }.
// result: "round_end" | "game_end" | "stall"
function playRound(game, { maxSteps = 5000, stallRepeatLimit = 25 } = {}) {
  let steps = 0;
  const seen = new Map();
  while (game.phase !== PHASE.ROUND_END && game.phase !== PHASE.GAME_END) {
    if (++steps > maxSteps) {
      return { result: "stall", steps, reason: `step budget ${maxSteps} exceeded`, phase: game.phase, turn: game.turn };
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
  return { result: game.phase === PHASE.GAME_END ? "game_end" : "round_end", steps };
}

// Plays a full 7-round game with one seed. Returns per-round results.
function playFullGame(seed) {
  const rng = mulberry32(seed);
  // A3: reshuffles must stay reproducible per seed — inject the same seeded
  // RNG stream used for the deal (production uses the crypto shuffle).
  setReshuffleShuffleForTests((cards) => seededShuffle(cards, rng));
  const game = newBotGame(`SIM${String(seed).slice(-4)}`);
  const rounds = [];
  for (let r = 0; r < ROUNDS.length; r++) {
    dealSeeded(game, r, rng);
    const res = playRound(game);
    rounds.push({ round: r, ...res });
    if (res.result === "stall") break;
  }
  return { seed, rounds, finalPhase: game.phase, finalRanking: game.finalRanking, game };
}

// FINDING F6-L1 (recorded in Phase 0; A3 deck reshuffle landed in Phase 2).
// An extended soak (F6_SOAK_GAMES=100) found deterministic livelocks in
// bot-only games. All are no-progress cycles in bot play; none is an
// exhaustion stall anymore after A3.
//
// Phase 2 (A3) resolution, verified 2026-12-29 with the seeded reshuffle
// hook above: the original exhaustion seed (126704) now plays all 7 rounds
// to GAME_END (reshuffles recycle the discard pile; the silent penalty omit
// is gone) — see A3_RESOLVED_EXHAUSTION_SEEDS below.
//
// Bot-decision-cycle seeds (Phase 5 scope — A11/A14 bot determinism and
// randomness; do NOT fix here). Mechanism, traced on 459302: every bot has
// already opened; the next player buys the discard for free (contra sem
// multa) and discards the same card back, in a ping-pong, while the rest
// churn draw/discard. The post-A3 soak also surfaced 4 NEW cycle seeds
// (443464, 459302, 538492, 586006): A3 intentionally changes deck dynamics,
// so games that used to bleed hands out via deck exhaustion now keep
// cycling — the root cause is still bot decision quality, not the deck.
const KNOWN_LIVELOCK_SEEDS = [
  // Original Phase 0 seeds (unchanged trajectories — zero reshuffles):
  { seed: 253408, round: 6, phase: PHASE.DISCARD, turn: "seat2", drawPile: 58, discardPile: 3 },
  { seed: 522654, round: 2, phase: PHASE.CONTRA, turn: "seat3", drawPile: 71, discardPile: 21 },
  { seed: 570168, round: 5, phase: PHASE.DISCARD, turn: "seat2", drawPile: 70, discardPile: 1 },
  { seed: 712710, round: 5, phase: PHASE.CONTRA, turn: "seat3", drawPile: 60, discardPile: 6 },
  // New post-A3 soak seeds (bot decision cycles, Phase 5 scope):
  { seed: 443464, round: 6, phase: PHASE.DISCARD, turn: "seat1", drawPile: 74, discardPile: 9 },
  { seed: 459302, round: 6, phase: PHASE.DISCARD, turn: "seat1", drawPile: 7, discardPile: 4 },
  { seed: 538492, round: 6, phase: PHASE.DISCARD, turn: "seat3", drawPile: 3, discardPile: 12 },
  { seed: 586006, round: 5, phase: PHASE.DISCARD, turn: "seat3", drawPile: 3, discardPile: 6 },
];
// F6-L1 seeds resolved by A3 in Phase 2 — kept as regression proof that deck
// exhaustion no longer stalls the game. Original record for 126704:
// stalled in round 6, PHASE.CONTRA, turn seat4, drawPile 0, discardPile 26.
const A3_RESOLVED_EXHAUSTION_SEEDS = [126704];
const KNOWN_LIVELOCK_SEED_SET = new Set(KNOWN_LIVELOCK_SEEDS.map(k => k.seed));

describe("F6 — seeded full-game simulations", () => {
  test("a seeded game is reproducible: same seed, same result", () => {
    const a = playFullGame(12345);
    const b = playFullGame(12345);
    assert.deepEqual(a.rounds.map(r => r.result), b.rounds.map(r => r.result));
    assert.deepEqual(a.rounds.map(r => r.steps), b.rounds.map(r => r.steps));
  });

  test("nextRound transitions from ROUND_END to the next deal", () => {
    const rng = mulberry32(777);
    const game = newBotGame("SIMNext");
    dealSeeded(game, 0, rng);
    const res = playRound(game);
    assert.notEqual(res.result, "stall", "round 0 must complete to exercise nextRound");
    assert.equal(game.phase, PHASE.ROUND_END);
    nextRound(game);
    assert.equal(game.roundIndex, 1, "nextRound advances the round index");
    assert.equal(game.phase, PHASE.DRAW, "next round starts in the draw phase");
    assert.equal(game.players[0].cards.length, ROUNDS[1].cards, "next round deals the right card count");
    assert.equal(countAllCards(game), TOTAL_CARDS, "conservation holds after nextRound");
  });

  test("soak: seeded full games — invariants hold, results recorded", () => {
    // Default 12 games keeps the suite fast; F6_SOAK_GAMES overrides for a
    // deeper baseline run (e.g. F6_SOAK_GAMES=100 node --test tests/simulation.test.js).
    const soakGames = Number(process.env.F6_SOAK_GAMES) || 12;
    const summary = { completed: 0, stalls: [], totalSteps: 0, gameEnds: 0, skippedKnown: 0 };
    for (let seed = 1; seed <= soakGames; seed++) {
      const gameSeed = seed * 7919;
      if (KNOWN_LIVELOCK_SEED_SET.has(gameSeed)) { summary.skippedKnown++; continue; } // covered by the F6-L1 characterization test below
      const g = playFullGame(gameSeed);
      for (const r of g.rounds) {
        summary.totalSteps += r.steps;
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
    console.log(`[F6 soak] rounds completed: ${summary.completed}, game_ends: ${summary.gameEnds}, total steps: ${summary.totalSteps}, stalls: ${summary.stalls.length}, skipped known-livelock seeds: ${summary.skippedKnown}`);
    for (const s of summary.stalls) console.log(`[F6 soak] STALL seed=${s.seed} round=${s.round} phase=${s.phase} turn=${s.turn} draw=${s.drawPile} discard=${s.discardPile} hands=${JSON.stringify(s.hands)} reason=${s.reason}`);
    // Baseline assertion: no illegal moves (exceptions) and card conservation
    // held at every step of every game (asserted inside playRound).
    assert.equal(summary.stalls.length, 0, `baseline must be deadlock-free; found ${summary.stalls.length} stall(s) — see log above`);
  });

  // Characterization baseline for finding F6-L1 (see KNOWN_LIVELOCK_SEEDS above).
  // These assertions record CURRENT behavior; they must be deliberately updated
  // when the livelock is fixed (A11-A14 Phase 5 or a new decision). The A3
  // exhaustion seed moved to A3_RESOLVED_EXHAUSTION_SEEDS below.
  test("characterization F6-L1: known livelock seeds still stall as recorded", () => {
    for (const k of KNOWN_LIVELOCK_SEEDS) {
      const g = playFullGame(k.seed);
      const stall = g.rounds.find(r => r.result === "stall");
      assert.ok(stall, `seed ${k.seed} expected to stall (finding F6-L1)`);
      assert.equal(stall.round, k.round, `seed ${k.seed} stalls in round ${k.round}`);
      assert.equal(stall.phase, k.phase, `seed ${k.seed} stall phase`);
      assert.equal(stall.turn, k.turn, `seed ${k.seed} stall turn`);
      assert.equal(stall.drawPile, k.drawPile, `seed ${k.seed} stall drawPile`);
      assert.equal(stall.discardPile, k.discardPile, `seed ${k.seed} stall discardPile`);
    }
  });

  // A3 regression proof (Phase 2): the F6-L1 deck-exhaustion seed no longer
  // stalls — the reshuffle recycles the discard pile and the game runs to
  // GAME_END. If this ever stalls again, A3 regressed.
  test("A3 regression: former exhaustion livelock seeds now complete the game", () => {
    for (const seed of A3_RESOLVED_EXHAUSTION_SEEDS) {
      const g = playFullGame(seed);
      const stall = g.rounds.find(r => r.result === "stall");
      assert.ok(!stall, `seed ${seed} must not stall anymore (A3 reshuffle)`);
      assert.equal(g.rounds.length, ROUNDS.length, `seed ${seed} plays all ${ROUNDS.length} rounds`);
      assert.equal(g.finalPhase, PHASE.GAME_END, `seed ${seed} reaches GAME_END`);
    }
  });

  test("spectator public state during simulation never leaks private cards", () => {
    const rng = mulberry32(999);
    const game = newBotGame("SIMPub");
    game.inviteToken = "secret-token";
    dealSeeded(game, 0, rng);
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
    }
  });
});
