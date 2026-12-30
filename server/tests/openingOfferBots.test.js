// A2 (Phase 3) — bots no longer skip the opening discard offer. When the
// round starter is a bot, playBotTurn now mirrors the human flow: it takes
// the initial card directly when its draw heuristic wants it, or draws from
// the deck, which opens the contra queue for the other players
// (startInitialDiscardOffers, afterAction "drawDeck" — the starter auto-draws
// once the queue resolves). Queued bots decide through playBotContraDecision
// exactly like humans decide through the tap UI.

process.env.BOT_DELAY_MS = "150";
process.env.TURN_TIMEOUT_MS = "600000";
process.env.RECONNECT_GRACE_MS = "600000";

import { test, describe } from "node:test";
import assert from "node:assert/strict";

import {
  createEmptyGame, addBot, addHuman, requestStartGame, dealRound, drawDeck,
  playBotTurn, playBotContraDecision, setDealShuffleForTests,
} from "../src/engine/gameEngine.js";
import { PHASE } from "../../shared/constants.js";
import { makeFakeIo, makeFakeSocket, emitEvent, sleep } from "./helpers/mockIo.js";

const card = (id, value, suit) => ({ id, value, suit, isJoker: false });

function botGame(code = "A2GAME") {
  const game = createEmptyGame(code);
  addBot(game); addBot(game); addBot(game); addBot(game);
  return game;
}

// Scattered hand: all distinct values, no suit neighbors — chooseDrawSource
// picks the deck and shouldBotBuyContra passes for any non-joker top card.
const SCATTER_VALUES = ["2", "4", "6", "8", "10", "J", "Q"];
const scattered = (prefix, suits) => suits.map((s, i) => card(`${prefix}-${i}`, SCATTER_VALUES[i], s));
const SCATTER_SUITS = ["♠", "♥", "♦", "♣", "♠", "♥", "♦"];

describe("A2 — engine: bot starter enters the opening offer flow", () => {
  test("bot starter that wants the deck opens the contra queue instead of skipping the offer", () => {
    const game = botGame();
    dealRound(game, 0);
    game.turn = "seat1";
    game.phase = PHASE.DRAW;
    game.initialDiscardOfferPending = true;
    const starter = game.players.find(p => p.id === "seat1");
    starter.cards = scattered("s1", SCATTER_SUITS);
    game.discardPile = [card("top", "3", "♣")];
    game.drawPile = [card("d1", "5", "♠")];

    playBotTurn(game, "seat1");

    assert.equal(game.phase, PHASE.CONTRA, "the offer opened a contra queue");
    assert.ok(game.contra, "contra state exists");
    assert.equal(game.contra.discardedBy, "initial");
    assert.equal(game.contra.pendingTurn, "seat1", "the starter is the pending player");
    assert.equal(game.contra.afterAction, "drawDeck", "starter auto-draws after the queue");
    assert.deepEqual(game.contra.queue, ["seat4", "seat3", "seat2"], "all other seats entered the queue like humans");
    assert.equal(game.turn, "seat4", "queue starts with the next seat in turn order");
    assert.equal(game.initialDiscardOfferPending, false, "offer consumed");
    assert.ok(game.log.some(m => m.includes("Carta inicial")), "offer logged (pre-A2 this never happened for bots)");
    assert.equal(starter.cards.length, 7, "starter has not drawn yet");
  });

  test("queued bots decide like humans; when all pass the starter auto-draws and continues", () => {
    const game = botGame("A2GAME2");
    dealRound(game, 0);
    game.turn = "seat1";
    game.phase = PHASE.DRAW;
    game.initialDiscardOfferPending = true;
    for (const p of game.players) p.cards = scattered(p.id, SCATTER_SUITS);
    game.discardPile = [card("top", "3", "♣")];
    game.drawPile = [card("d1", "5", "♠"), card("d2", "7", "♥")];

    playBotTurn(game, "seat1"); // opens the queue
    assert.equal(game.phase, PHASE.CONTRA);

    // Each queued bot passes (scattered hands -> shouldBotBuyContra false).
    for (const seatId of ["seat4", "seat3", "seat2"]) {
      assert.equal(game.turn, seatId);
      playBotContraDecision(game, seatId);
    }

    // Queue resolved -> afterAction drawDeck -> the starter auto-drew.
    assert.equal(game.phase, PHASE.DISCARD, "starter auto-drew and must discard");
    assert.equal(game.turn, "seat1");
    const starter = game.players.find(p => p.id === "seat1");
    assert.equal(starter.cards.length, 8, "starter drew one card after the queue");
    assert.ok(game.log.some(m => m.includes("Bot 1 pegou uma carta do baralho")), "auto-draw logged");

    // The starter's turn continues normally (discard part of playBotTurn).
    playBotTurn(game, "seat1");
    assert.notEqual(game.turn, "seat1", "turn passed on after the starter discarded");
  });

  test("bot starter whose heuristic wants the card takes it directly (no offer queue)", () => {
    const game = botGame("A2GAME3");
    dealRound(game, 0);
    game.turn = "seat1";
    game.phase = PHASE.DRAW;
    game.initialDiscardOfferPending = true;
    const starter = game.players.find(p => p.id === "seat1");
    starter.cards = scattered("s1", SCATTER_SUITS);
    // A joker on top is always taken (chooseDrawSource -> "discard").
    game.discardPile = [{ id: "jtop", value: "JKR", suit: "★", isJoker: true }];
    game.drawPile = [card("d1", "5", "♠")];

    playBotTurn(game, "seat1");

    assert.equal(game.initialDiscardOfferPending, false);
    assert.ok(starter.cards.some(c => c.id === "jtop"), "starter took the joker directly");
    assert.ok(!game.log.some(m => m.includes("Carta inicial")), "no offer queue when the starter takes the card");
    assert.ok(game.log.some(m => m.includes("pegou Joker do descarte")), "direct take logged");
    // The turn continues normally: the bot discards and any contra queue that
    // opens now is a NORMAL discard contra (discardedBy = the bot), not the
    // initial offer.
    if (game.contra) assert.equal(game.contra.discardedBy, "seat1");
  });

  test("human starter drawing the deck opens the queue and bots decide in it", () => {
    const game = createEmptyGame("A2GAME4");
    const a = addHuman(game, "socket-a", "Alice");
    addBot(game); addBot(game); addBot(game);
    requestStartGame(game, a.id);
    game.turn = a.id;
    game.phase = PHASE.DRAW;
    game.initialDiscardOfferPending = true;
    for (const p of game.players) if (p.type === "bot") p.cards = scattered(p.id, SCATTER_SUITS);
    game.discardPile = [card("top", "3", "♣")];
    game.drawPile = [card("d1", "5", "♠"), card("d2", "7", "♥"), card("d3", "9", "♦")];

    // Human chooses the deck -> queue opens (human flow, pre-existing).
    drawDeck(game, a.id);
    assert.equal(game.phase, PHASE.CONTRA);
    assert.deepEqual(game.contra.queue, ["seat4", "seat3", "seat2"], "bots are in the queue");

    // Bots decide through playBotContraDecision exactly like in the bot-starter flow.
    playBotContraDecision(game, "seat4");
    assert.equal(game.turn, "seat3", "bot passed and the queue advanced");
  });
});

describe("A2 — socket: a bot starter opens the offer to the whole table", () => {
  test("bot starter opens the queue, the human is in it, and the bot auto-draws after everyone passes", async () => {
    const { registerGameSocket, setFlipGateForTests } = await import("../src/socket/gameSocket.js");
    // A5 flip gate (Phase 4 bug fix): legacy test — the gate is covered by flipGate.test.js.
    setFlipGateForTests(false);
    const { getRoom } = await import("../src/rooms/roomManager.js");
    const io = makeFakeIo();
    registerGameSocket(io);
    let n = 0;
    const newSocket = () => makeFakeSocket(io, `a2-sock-${++n}`);

    // Rig the K♥ flip so the starter is turnOrder[1] = seat4 (a bot).
    setDealShuffleForTests((cards) => {
      const out = [...cards];
      const kIdx = out.findIndex(c => c.value === "K" && c.suit === "♥");
      const [king] = out.splice(kIdx, 1);
      out.splice(1, 0, king);
      return out;
    });

    try {
      const host = newSocket();
      const created = await emitEvent(host, "create_room", { name: "Alice" });
      assert.equal(created.ok, true, `create_room failed: ${created.error}`);
      for (let i = 0; i < 3; i++) {
        const r = await emitEvent(host, "add_bot", { code: created.code });
        assert.equal(r.ok, true, `add_bot failed: ${r.error}`);
      }
      const code = created.code;

      // Do not await start_game yet: the bot loop runs inside the handler and
      // we need to craft hands during its first BOT_DELAY_MS await.
      const pending = emitEvent(host, "start_game", { code });
      await sleep(60); // inside the first 150ms bot delay
      const game = getRoom(code);
      assert.equal(game.turn, "seat4", "rigged flip made the bot seat4 the starter");
      assert.equal(game.phase, PHASE.DRAW);

      // Craft scattered hands for the bots and a no-affinity offer card so
      // the starter chooses the deck and every queued bot passes.
      for (const p of game.players) {
        if (p.type === "bot") p.cards = scattered(p.id, SCATTER_SUITS);
      }
      const origTop = game.discardPile[0];
      game.discardPile[0] = card("a2top", "3", "♣");
      game.drawPile.push(origTop);

      await pending; // bot loop runs until the human window starts

      assert.equal(game.phase, PHASE.CONTRA, "the bot starter opened the offer queue (A2)");
      assert.equal(game.turn, "seat1", "the queue reached the human host");
      assert.deepEqual(game.contra.queue, ["seat1"]);
      assert.equal(game.contra.pendingTurn, "seat4");
      assert.ok(game.log.some(m => m.includes("Carta inicial")), "offer logged — pre-A2 bots skipped it silently");

      // The human passes; the queue resolves and the bot starter auto-draws
      // and continues its turn (draw + discard).
      const passed = await emitEvent(host, "action", { code, type: "passContra" });
      assert.equal(passed.ok, true, `passContra failed: ${passed.error}`);
      assert.ok(game.log.some(m => m.includes("Bot 4 pegou uma carta do baralho")), "starter auto-drew after the queue (afterAction drawDeck)");
      assert.ok(game.log.some(m => m.includes("Bot 4 descartou")), "starter completed its turn after the auto-draw");
    } finally {
      setDealShuffleForTests(null);
    }
  }, { timeout: 20000 });
});
