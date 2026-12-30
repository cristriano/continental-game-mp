// C2 (Phase 3) — final mixed tie-break: (1) fewer points in round 7;
// (2) if still tied, who went out in round 7 ranks higher; (3) if still
// tied, shared victory (same position, flagged tied). Level 2 is covered in
// roundScoring.test.js through the endRound flow; this file covers levels 1
// and 3 end-to-end plus the exhaustion record (nobody went out).

import { test, describe } from "node:test";
import assert from "node:assert/strict";

import {
  createEmptyGame, addHuman, addBot, requestStartGame, dealRound,
  endRound, buildFinalRanking,
} from "../src/engine/gameEngine.js";
import { PHASE } from "../../shared/constants.js";
import { rigStarterToSeat1 } from "./helpers/dealRig.js";

rigStarterToSeat1();

const card = (id, value, suit) => ({ id, value, suit, isJoker: false });

// 2 humans (seat1 Alice, seat2 Bob) + 2 bots (seat3, seat4), dealt at round 6.
function finalRoundGame(code = "C2GAME") {
  const game = createEmptyGame(code);
  const a = addHuman(game, "socket-a", "Alice");
  const b = addHuman(game, "socket-b", "Bob");
  addBot(game); addBot(game);
  requestStartGame(game, a.id);
  requestStartGame(game, b.id);
  dealRound(game, 6);
  return { game, a, b };
}

const seat = (game, id) => game.players.find(p => p.id === id);

describe("C2 — final tie-break cascade", () => {
  test("level 1: equal totals — fewer points in round 7 ranks higher", () => {
    const { game, a, b } = finalRoundGame();
    // Rounds 0-5: Alice 50, Bob 40, bots 60 each.
    game.scores = [
      [10, 10, 20, 20],
      [10, 10, 20, 20],
      [10, 10, 20, 20],
      [10, 10, 0, 0],
      [10, 0, 0, 0],
      [0, 0, 0, 0],
      null, // round 7 filled by endRound below
    ];
    // Round 7: Alice goes out (0 pts); Bob holds a K (10) -> totals tie at 50.
    seat(game, a.id).cards = [];
    seat(game, b.id).cards = [card("k1", "K", "♠")];
    seat(game, "seat3").cards = [card("c1", "2", "♣")];
    seat(game, "seat4").cards = [card("d1", "3", "♣")];

    endRound(game, a.id);

    assert.equal(game.phase, PHASE.GAME_END);
    const ranking = game.finalRanking;
    assert.equal(ranking[0].playerId, a.id, "Alice: same total, fewer round-7 points (0 vs 10)");
    assert.equal(ranking[1].playerId, b.id);
    assert.equal(ranking[0].lastRoundPoints, 0);
    assert.equal(ranking[1].lastRoundPoints, 10);
    assert.equal(ranking[0].position, 1);
    assert.equal(ranking[1].position, 2);
    assert.equal(ranking[0].tied, false);
    assert.ok(game.log.some(m => m.includes("Alice venceu o jogo")), "single champion logged");
  });

  test("level 3: full tie — shared victory (same position, tied flag, log)", () => {
    const { game, a, b } = finalRoundGame("C2GAME2");
    // Rounds 0-5: Alice 40, Bob 40, bots 60 each.
    game.scores = [
      [10, 10, 20, 20],
      [10, 10, 20, 20],
      [10, 10, 20, 20],
      [10, 10, 0, 0],
      [0, 0, 0, 0],
      [0, 0, 0, 0],
      null,
    ];
    // Round 7: bot seat3 goes out; Alice and Bob hold 10 each -> totals 50/50,
    // round-7 points 10/10, neither went out -> shared victory.
    seat(game, a.id).cards = [card("k1", "K", "♠")];
    seat(game, b.id).cards = [card("k2", "K", "♥")];
    seat(game, "seat3").cards = [];
    seat(game, "seat4").cards = [card("d1", "5", "♦")];

    endRound(game, "seat3");

    const ranking = game.finalRanking;
    assert.equal(ranking.length, 4);
    assert.equal(ranking[0].position, 1);
    assert.equal(ranking[1].position, 1, "tied players share the position");
    assert.equal(ranking[0].tied, true);
    assert.equal(ranking[1].tied, true);
    assert.deepEqual([ranking[0].playerId, ranking[1].playerId].sort(), [a.id, b.id].sort());
    assert.equal(ranking[2].position, 3, "next position skips the shared one");
    assert.equal(ranking[2].tied, false);
    assert.ok(game.log.some(m => m.includes("Vitória partilhada")), "shared victory logged");
    assert.ok(!game.log.some(m => m.includes("venceu o jogo!")), "no single-champion line");
  });

  test("exhaustion in round 7 records nobody went out (wentOut null) and cannot break ties at level 2", () => {
    const { game, a, b } = finalRoundGame("C2GAME3");
    game.scores = [
      [10, 10, 20, 20],
      [10, 10, 20, 20],
      [10, 10, 20, 20],
      [10, 10, 0, 0],
      [0, 0, 0, 0],
      [0, 0, 0, 0],
      null,
    ];
    // Round 7 ends by exhaustion: seat3 "wins" (fewest points) but nobody went
    // out. Craft hands so endRound recomputes the row we assert on.
    seat(game, a.id).cards = [card("k1", "K", "♠")]; // 10
    seat(game, b.id).cards = [card("k2", "K", "♥")]; // 10
    seat(game, "seat3").cards = [];                  // winner -> 0
    seat(game, "seat4").cards = [card("d1", "5", "♦")]; // 5
    endRound(game, "seat3", { wentOut: false });
    assert.equal(game.wentOutByRound[6], null, "exhaustion records null (nobody went out)");
    assert.deepEqual(game.scores[6], [10, 10, 0, 5]);

    const ranking = buildFinalRanking(game);
    const alice = ranking.find(r => r.playerId === a.id);
    const bob = ranking.find(r => r.playerId === b.id);
    assert.equal(alice.wentOutLastRound, false);
    assert.equal(bob.wentOutLastRound, false);
    // Totals 50/50 and round-7 points 10/10 with no go-out -> shared victory.
    assert.equal(alice.position, 1);
    assert.equal(bob.position, 1);
    assert.equal(alice.tied, true);
    assert.equal(bob.tied, true);
  });

  test("ranking entries expose the cascade inputs for the client", () => {
    const { game, a } = finalRoundGame("C2GAME4");
    game.scores = [null, null, null, null, null, null, null];
    for (const p of game.players) p.cards = [card("x1", "2", "♣")];
    seat(game, a.id).cards = [];
    endRound(game, a.id);
    const entry = game.finalRanking[0];
    for (const key of ["playerId", "name", "type", "total", "index", "lastRoundPoints", "wentOutLastRound", "position", "tied"]) {
      assert.ok(key in entry, `finalRanking entry exposes ${key}`);
    }
    assert.equal(entry.playerId, a.id);
    assert.equal(entry.wentOutLastRound, true, "round-7 winner went out");
  });
});
