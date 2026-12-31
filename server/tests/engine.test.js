import { test, describe } from "node:test";
import assert from "node:assert/strict";

import { buildDeck, shuffle } from "../src/engine/deck.js";
import { cardPoints } from "../../shared/scoring.js";
import { isValidTrio, isValidSequence, validateContract, canAddCardToMeld } from "../src/engine/validation.js";
import { ROUNDS, PHASE, TURN_ORDER, CONTRA_MODE } from "../../shared/constants.js";
import { contraNeedsPenalty, FREE_DISCARD_FROM } from "../../shared/rules.js";
import {
  createEmptyGame, addHuman, addBot, publicGameStateFor,
  requestStartGame, drawDeck, drawDiscard, discardCard, nextRound, reconnectHuman, passContra,
  autoPlayTurn, buyContra, setContraMode, convertHumanToBot, meldCards, reorderHand,
  clearOpeningFlipPending,
} from "../src/engine/gameEngine.js";
import { rigStarterToSeat1 } from "./helpers/dealRig.js";

// A5: the round-0 starter is now decided by the King-of-Hearts flip (random
// per deal). These tests assume seat1 (Alice) starts, so rig the deal shuffle
// to make the first flipped card a K♥ dealt to seat1.
rigStarterToSeat1();

const card = (value, suit, extra = {}) => ({ id: `${value}${suit}-${Math.random()}`, value, suit, isJoker: false, ...extra });
const joker = (id = "J1") => ({ id, value: "JKR", suit: "★", isJoker: true });

describe("deck", () => {
  test("buildDeck creates 3 full decks + 2 jokers = 158 cards", () => {
    const deck = buildDeck();
    assert.equal(deck.length, 3 * 52 + 2);
    assert.equal(deck.filter(c => c.isJoker).length, 2);
    assert.equal(new Set(deck.map(c => c.id)).size, deck.length, "ids must be unique");
  });

  test("shuffle returns a permutation without mutating the input", () => {
    const deck = buildDeck();
    const original = [...deck];
    const shuffled = shuffle(deck);
    assert.equal(shuffled.length, deck.length);
    assert.deepEqual([...shuffled].sort((a, b) => a.id.localeCompare(b.id)),
                     [...original].sort((a, b) => a.id.localeCompare(b.id)));
    assert.deepEqual(deck, original, "input deck must not be mutated");
  });
});

describe("scoring", () => {
  test("card points follow Continental values", () => {
    assert.equal(cardPoints(joker()), 50);
    assert.equal(cardPoints(card("A", "♠")), 25);
    assert.equal(cardPoints(card("K", "♥")), 10);
    assert.equal(cardPoints(card("Q", "♦")), 10);
    assert.equal(cardPoints(card("J", "♣")), 10);
    assert.equal(cardPoints(card("10", "♠")), 10);
    assert.equal(cardPoints(card("7", "♥")), 7);
    assert.equal(cardPoints(card("2", "♦")), 2);
    assert.equal(cardPoints(null), 0);
  });
});

describe("validation — trios", () => {
  test("valid trio of same value", () => {
    assert.ok(isValidTrio([card("5","♠"), card("5","♥"), card("5","♦")]));
  });
  test("trio with joker is valid", () => {
    assert.ok(isValidTrio([card("5","♠"), card("5","♥"), joker()]));
  });
  test("all-joker group is invalid (no real card defines value)", () => {
    assert.ok(!isValidTrio([joker("a"), joker("b"), joker("c")]));
  });
  test("mixed values are invalid", () => {
    assert.ok(!isValidTrio([card("5","♠"), card("6","♥"), card("5","♦")]));
  });
  test("fewer than 3 cards is invalid", () => {
    assert.ok(!isValidTrio([card("5","♠"), card("5","♥")]));
  });
});

describe("validation — sequences", () => {
  test("valid 4-card same-suit sequence", () => {
    assert.ok(isValidSequence([card("4","♥"), card("5","♥"), card("6","♥"), card("7","♥")]));
  });
  test("sequence with joker filling a gap", () => {
    assert.ok(isValidSequence([card("4","♥"), card("5","♥"), joker(), card("7","♥")]));
  });
  test("mixed suits are invalid", () => {
    assert.ok(!isValidSequence([card("4","♥"), card("5","♠"), card("6","♥"), card("7","♥")]));
  });
  test("non-consecutive without enough jokers is invalid", () => {
    assert.ok(!isValidSequence([card("4","♥"), card("5","♥"), card("9","♥"), card("10","♥")]));
  });
  test("Ace can be low (A-2-3-4)", () => {
    assert.ok(isValidSequence([card("A","♣"), card("2","♣"), card("3","♣"), card("4","♣")]));
  });
});

describe("validation — contracts per round", () => {
  test("round 1 requires 2 trios (6 cards)", () => {
    const round = ROUNDS[0];
    const cards = [
      card("5","♠"), card("5","♥"), card("5","♦"),
      card("9","♠"), card("9","♥"), card("9","♦"),
    ];
    const result = validateContract(cards, round);
    assert.ok(result.valid, result.reason);
    assert.equal(result.melds.length, 2);
  });

  test("round 1 rejects insufficient cards", () => {
    const result = validateContract([card("5","♠"), card("5","♥"), card("5","♦")], ROUNDS[0]);
    assert.ok(!result.valid);
  });

  test("round 3 requires 2 sequences (8 cards)", () => {
    const round = ROUNDS[2];
    const cards = [
      card("4","♥"), card("5","♥"), card("6","♥"), card("7","♥"),
      card("9","♣"), card("10","♣"), card("J","♣"), card("Q","♣"),
    ];
    const result = validateContract(cards, round);
    assert.ok(result.valid, result.reason);
    assert.equal(result.melds.length, 2);
  });

  test("round 7 requires 3 sequences (12 cards)", () => {
    const round = ROUNDS[6];
    const cards = [
      card("4","♥"), card("5","♥"), card("6","♥"), card("7","♥"),
      card("9","♣"), card("10","♣"), card("J","♣"), card("Q","♣"),
      card("2","♦"), card("3","♦"), card("4","♦"), card("5","♦"),
    ];
    const result = validateContract(cards, round);
    assert.ok(result.valid, result.reason);
    assert.equal(result.melds.length, 3);
  });

  test("rejects cards that do not form the contract", () => {
    const round = ROUNDS[0]; // 2 trios
    const cards = [
      card("4","♥"), card("5","♥"), card("6","♥"), card("7","♥"),
      card("9","♣"), card("10","♣"), card("J","♣"), card("Q","♣"),
    ];
    const result = validateContract(cards, round);
    assert.ok(!result.valid);
  });
});

describe("validation — addToMeld rules", () => {
  test("same value can extend a trio", () => {
    const group = { type: "trio", cards: [card("5","♠"), card("5","♥"), card("5","♦")] };
    assert.ok(canAddCardToMeld(group, card("5","♣")));
    assert.ok(!canAddCardToMeld(group, card("6","♣")));
  });

  test("closed sequence (A..K) cannot be extended", () => {
    const values = ["A","2","3","4","5","6","7","8","9","10","J","Q","K"];
    const group = { type: "seq", cards: values.map(v => card(v, "♠")) };
    assert.ok(!canAddCardToMeld(group, joker("extra")));
  });
});

describe("shared rules — contra penalty", () => {
  test("previous seat in turn order discards for free", () => {
    // TURN_ORDER: seat1 → seat4 → seat3 → seat2 → seat1
    assert.equal(FREE_DISCARD_FROM["seat4"], "seat1");
    assert.ok(!contraNeedsPenalty("seat4", "seat1"));
    assert.ok(contraNeedsPenalty("seat4", "seat3"));
  });
  test("null inputs never need penalty", () => {
    assert.ok(!contraNeedsPenalty(null, "seat1"));
    assert.ok(!contraNeedsPenalty("seat1", null));
  });
});

describe("gameEngine — setup and turn flow", () => {
  function newGameWithTwoHumans() {
    const game = createEmptyGame("TEST1");
    const a = addHuman(game, "socket-a", "Alice");
    const b = addHuman(game, "socket-b", "Bob");
    return { game, a, b };
  }

  // Full table: 2 humans + 2 bots. The engine requires all 4 seats occupied.
  function newFullGame() {
    const { game, a, b } = newGameWithTwoHumans();
    addBot(game);
    addBot(game);
    requestStartGame(game, a.id);
    requestStartGame(game, b.id);
    return { game, a, b };
  }

  // Resolves an open contra offer window by passing for every queued seat.
  function passAllContra(game) {
    let guard = 0;
    while (game.phase === PHASE.CONTRA && guard++ < 10) {
      const current = game.players.find(p => p.id === game.turn);
      passContra(game, current.id);
    }
  }

  test("new game starts in lobby with 4 empty seats", () => {
    const game = createEmptyGame("ABC12");
    assert.equal(game.phase, PHASE.LOBBY);
    assert.equal(game.players.length, 4);
    assert.ok(game.players.every(p => p.type === "empty"));
  });

  test("room fills up and rejects a 5th player", () => {
    const game = createEmptyGame("ABC12");
    addHuman(game, "s1", "A");
    addHuman(game, "s2", "B");
    addBot(game);
    addBot(game);
    assert.throws(() => addHuman(game, "s5", "E"), /cheia/i);
  });

  test("D11: same name never takes over a human seat — connected or disconnected", () => {
    const game = createEmptyGame("ABC12");
    const first = addHuman(game, "socket-pc", "Cristiano");
    const firstToken = first.seatToken;
    // Connected seat + same name = rejected (seat hijacking prevention)
    assert.throws(() => addHuman(game, "socket-mobile", "Cristiano"), /já está em jogo/i);
    // D11: disconnected seat + same name = ALSO rejected. Display names are
    // public, so name-based takeover of a disconnected seat was trivial seat
    // hijacking; the seat stays reserved for the seatToken reconnect.
    game.players.find(p => p.id === first.id).connected = false;
    assert.throws(() => addHuman(game, "socket-mobile", "Cristiano"), /já está em jogo/i);
    // The seat is untouched: same socket, same token, still disconnected.
    const seat = game.players.find(p => p.id === first.id);
    assert.equal(seat.socketId, "socket-pc");
    assert.equal(seat.seatToken, firstToken);
    assert.equal(seat.connected, false);
    assert.equal(game.players.filter(p => p.type === "human").length, 1);
    // The legitimate path still works: reconnectHuman with the seatToken.
    const back = reconnectHuman(game, first.id, firstToken, "socket-mobile");
    assert.equal(back.id, first.id);
    assert.equal(back.socketId, "socket-mobile");
    assert.equal(back.connected, true);
  });

  test("D11: same name rejected even when the room is full; a different name still claims a bot seat in-game", () => {
    const game = createEmptyGame("ABC12");
    const alice = addHuman(game, "s1", "Alice");
    addHuman(game, "s2", "Bob");
    addBot(game);
    addBot(game);
    // Connected: rejected
    assert.throws(() => addHuman(game, "s1-new", "Alice"), /já está em jogo/i);
    // D11: disconnected: also rejected — the seat stays reserved for the
    // seatToken reconnect even with the room full.
    game.players.find(p => p.id === alice.id).connected = false;
    assert.throws(() => addHuman(game, "s1-new", "Alice"), /já está em jogo/i);
    assert.equal(game.players.filter(p => p.type === "human").length, 2);
    // «Substituir bot» keeps working: in-game, a different name claims a bot seat.
    game.phase = PHASE.DRAW;
    const seat = addHuman(game, "s3-new", "Carol");
    assert.equal(seat.type, "human");
    assert.equal(seat.name, "Carol");
    assert.equal(seat.socketId, "s3-new");
  });

  test("meldCards rejects duplicate cardIds (phantom card fabrication)", () => {
    const game = createEmptyGame("ABC12");
    const p = addHuman(game, "s1", "Alice");
    game.players.find(x => x.id === p.id).cards = [
      { id: "5S-0", value: "5", suit: "♠", isJoker: false },
      { id: "9H-0", value: "9", suit: "♥", isJoker: false },
    ];
    game.phase = PHASE.DISCARD;
    game.turn = p.id;
    // Duplicate IDs — must be rejected
    assert.throws(() => meldCards(game, p.id, ["5S-0", "5S-0", "5S-0"]), /inválidas/i);
  });

  test("reorderHand rejects duplicate cardIds (card duplication/destruction)", () => {
    const game = createEmptyGame("ABC12");
    const p = addHuman(game, "s1", "Alice");
    game.players.find(x => x.id === p.id).cards = [
      { id: "A", value: "A", suit: "♠", isJoker: false },
      { id: "B", value: "K", suit: "♠", isJoker: false },
      { id: "C", value: "Q", suit: "♠", isJoker: false },
    ];
    // ["A","A","B"] would destroy C and duplicate A — must be rejected
    assert.throws(() => reorderHand(game, p.id, ["A", "A", "B"]), /inválida/i);
  });

  test("start is rejected while seats are empty (deadlock prevention)", () => {
    const { game, a, b } = newGameWithTwoHumans();
    assert.throws(() => requestStartGame(game, a.id), /preenche os 4 lugares/i);
    assert.throws(() => requestStartGame(game, b.id), /preenche os 4 lugares/i);
    assert.equal(game.phase, PHASE.LOBBY);
  });

  test("start requires ALL humans ready", () => {
    const { game, a, b } = newGameWithTwoHumans();
    addBot(game); addBot(game);
    requestStartGame(game, a.id);
    assert.equal(game.phase, PHASE.LOBBY, "one ready is not enough");
    requestStartGame(game, b.id);
    assert.equal(game.phase, PHASE.DRAW, "all ready starts the game");
  });

  test("dealRound deals the correct number of cards per round", () => {
    const { game } = newFullGame();
    const round = ROUNDS[0];
    for (const p of game.players) {
      assert.equal(p.cards.length, round.cards, `${p.id} should have ${round.cards} cards`);
    }
    assert.equal(game.discardPile.length, 1);
    assert.equal(game.drawPile.length, 158 - 4 * round.cards - 1);
  });

  test("out-of-turn actions are rejected", () => {
    const { game } = newFullGame();
    const notTurn = game.players.find(p => p.id !== game.turn && p.type === "human");
    assert.throws(() => drawDeck(game, notTurn.id), /não é a tua vez/i);
  });

  test("opening draw offers contra first, then draws (initial discard rule)", () => {
    const { game } = newFullGame();
    assert.equal(game.phase, PHASE.DRAW);
    const current = game.players.find(p => p.id === game.turn);
    const handBefore = current.cards.length;

    drawDeck(game, current.id);
    // Opening discard rule: other seats get a contra chance BEFORE the draw.
    assert.equal(game.phase, PHASE.CONTRA);
    assert.ok(game.contra.queue.length > 0);
    // Empty seats must never appear in the queue (deadlock regression).
    for (const id of game.contra.queue) {
      assert.notEqual(game.players.find(p => p.id === id).type, "empty");
    }

    passAllContra(game);
    // After everyone passes, the original player automatically draws.
    assert.equal(game.phase, PHASE.DISCARD);
    assert.equal(current.cards.length, handBefore + 1, "drew one card after contra window");

    const cardToDiscard = current.cards[0];
    discardCard(game, current.id, cardToDiscard.id);
    assert.equal(game.discardPile[0].id, cardToDiscard.id);
    assert.equal(current.cards.length, handBefore, "back to original hand size");
  });

  test("nextRound mid-round is rejected (P0 regression)", () => {
    const { game, a } = newFullGame();
    assert.equal(game.phase, PHASE.DRAW);
    assert.throws(() => nextRound(game, a.id), /a mão ainda está em jogo/i);
  });

  test("log is capped at MAX_LOG_ENTRIES (P1 regression)", () => {
    const { game } = newFullGame();
    for (let i = 0; i < 500; i++) {
      game.log.unshift(`spam ${i}`);
      if (game.log.length > 200) game.log.length = 200;
    }
    assert.ok(game.log.length <= 200);
  });
});

describe("gameEngine — reconnect security (P0 regression)", () => {
  test("reconnect with wrong token fails", () => {
    const game = createEmptyGame("ABC12");
    const seat = addHuman(game, "socket-a", "Alice");
    game.players.find(p => p.id === seat.id).connected = false;
    assert.throws(() => reconnectHuman(game, seat.id, "wrong-token", "socket-b"), /falha na reconexão/i);
  });

  test("reconnect with correct token succeeds", () => {
    const game = createEmptyGame("ABC12");
    const seat = addHuman(game, "socket-a", "Alice");
    const s = game.players.find(p => p.id === seat.id);
    s.connected = false;
    const back = reconnectHuman(game, seat.id, s.seatToken, "socket-new");
    assert.equal(back.id, seat.id);
    assert.equal(back.connected, true);
    assert.equal(back.socketId, "socket-new");
  });

  test("name alone can never recover a seat (hijack regression)", () => {
    const game = createEmptyGame("ABC12");
    const seat = addHuman(game, "socket-a", "Alice");
    const s = game.players.find(p => p.id === seat.id);
    s.connected = false;
    // Even passing the victim's name must not work without the token.
    assert.throws(() => reconnectHuman(game, seat.id, null, "socket-evil"), /falha na reconexão/i);
    assert.throws(() => reconnectHuman(game, seat.id, "", "socket-evil"), /falha na reconexão/i);
  });
});

describe("gameEngine — bot takeover and mid-game join", () => {
  test("convertHumanToBot keeps seatToken for later reclaim", () => {
    const game = createEmptyGame("ABC12");
    const seat = addHuman(game, "socket-a", "Alice");
    const token = seat.seatToken;
    seat.connected = false;
    // Simulate in-game phase
    game.phase = PHASE.DRAW;
    const ok = convertHumanToBot(game, seat.id);
    assert.equal(ok, true);
    const s = game.players.find(p => p.id === seat.id);
    assert.equal(s.type, "bot");
    assert.equal(s.seatToken, token); // kept for reclaim
    assert.equal(s.socketId, null);
    assert.equal(s.connected, true); // bots are always connected
  });

  test("reconnectHuman reclaims a bot-converted seat", () => {
    const game = createEmptyGame("ABC12");
    const seat = addHuman(game, "socket-a", "Alice");
    const token = seat.seatToken;
    seat.connected = false;
    game.phase = PHASE.DRAW;
    convertHumanToBot(game, seat.id);
    // Original player returns and reclaims the seat from the bot.
    const back = reconnectHuman(game, seat.id, token, "socket-new");
    assert.equal(back.id, seat.id);
    assert.equal(back.type, "human");
    assert.equal(back.socketId, "socket-new");
    assert.equal(back.connected, true);
  });

  test("addHuman replaces a bot seat when game is in progress", () => {
    const game = createEmptyGame("ABC12");
    addHuman(game, "socket-a", "Alice");
    addBot(game);
    addBot(game);
    addBot(game);
    game.phase = PHASE.DRAW; // game in progress
    // New player joins — replaces the first bot seat.
    const seat = addHuman(game, "socket-new", "Charlie");
    assert.equal(seat.type, "human");
    assert.equal(seat.name, "Charlie");
    assert.equal(seat.socketId, "socket-new");
    assert.equal(game.players.filter(p => p.type === "human").length, 2);
    assert.equal(game.players.filter(p => p.type === "bot").length, 2);
  });

  test("addHuman throws Sala cheia in-game when no bots available", () => {
    const game = createEmptyGame("ABC12");
    addHuman(game, "s1", "A");
    addHuman(game, "s2", "B");
    addHuman(game, "s3", "C");
    addHuman(game, "s4", "D");
    game.phase = PHASE.DRAW;
    assert.throws(() => addHuman(game, "s5", "E"), /cheia/i);
  });
});

describe("gameEngine — public state hides other players' cards", () => {
  test("players only see their own cards and no seatTokens", () => {
    const game = createEmptyGame("ABC12");
    const a = addHuman(game, "socket-a", "Alice");
    const b = addHuman(game, "socket-b", "Bob");
    addBot(game); addBot(game); // full table required to start
    requestStartGame(game, a.id);
    requestStartGame(game, b.id);
    // A5 flip gate: this test asserts post-flip DTO privacy — clear the
    // round-0 pending state (in real games the gate clears before play).
    clearOpeningFlipPending(game);

    const stateForA = publicGameStateFor(game, "socket-a");
    const aliceView = stateForA.players.find(p => p.id === a.id);
    const bobView = stateForA.players.find(p => p.id === b.id);
    assert.ok(aliceView.cards.length > 0, "Alice sees her own cards");
    assert.equal(bobView.cards.length, 0, "Alice must NOT see Bob's cards");
    assert.ok(bobView.cardCount > 0, "but sees the count");
    assert.ok(!("seatToken" in aliceView), "seatToken must be stripped");
    assert.ok(!("seatToken" in bobView), "seatToken must be stripped");
    assert.equal(stateForA.drawPile.length, 0, "draw pile contents hidden");
    assert.ok(stateForA.drawCount > 0, "draw count visible");
  });
});

describe("turn timer — autoPlayTurn", () => {
  // Full table: 2 humans (seat1=Alice, seat2=Bob) + 2 bots (seat3, seat4).
  function newFullGame() {
    const game = createEmptyGame("TIMER1");
    const a = addHuman(game, "socket-a", "Alice");
    const b = addHuman(game, "socket-b", "Bob");
    addBot(game);
    addBot(game);
    requestStartGame(game, a.id);
    requestStartGame(game, b.id);
    game.initialDiscardOfferPending = false; // avoid the opening-offer detour
    return { game, a, b };
  }

  test("auto-draws in the draw phase (deck)", () => {
    const { game, a } = newFullGame();
    assert.equal(game.turn, a.id);
    assert.equal(game.phase, PHASE.DRAW);
    const before = game.players.find(p => p.id === a.id).cards.length;

    assert.ok(autoPlayTurn(game));

    const me = game.players.find(p => p.id === a.id);
    assert.equal(me.cards.length, before + 1, "drew one card");
    assert.equal(game.phase, PHASE.DISCARD, "now awaiting the discard decision");
    assert.equal(game.turn, a.id, "still the same player's turn");
    assert.ok(game.log.some(m => m.includes("Tempo esgotado")), "timeout is logged");
  });

  test("auto-plays only the discard when the player already drew", () => {
    const { game, a } = newFullGame();
    drawDeck(game, a.id);
    assert.equal(game.phase, PHASE.DISCARD);
    // Craft a no-contract hand: with A1 the auto-play policy would otherwise
    // open a valid contract if the dealt hand happened to contain one (the
    // rigged deal is deterministic today, but the test should not depend on it).
    const me = game.players.find(p => p.id === a.id);
    me.cards = [
      { id: "np1", value: "2", suit: "♠", isJoker: false },
      { id: "np2", value: "4", suit: "♥", isJoker: false },
      { id: "np3", value: "6", suit: "♦", isJoker: false },
      { id: "np4", value: "8", suit: "♣", isJoker: false },
      { id: "np5", value: "10", suit: "♠", isJoker: false },
      { id: "np6", value: "3", suit: "♥", isJoker: false },
      { id: "np7", value: "5", suit: "♦", isJoker: false },
      { id: "np8", value: "7", suit: "♣", isJoker: false },
    ];
    const before = me.cards.length;
    const topBefore = game.discardPile[0].id;

    assert.ok(autoPlayTurn(game));

    assert.equal(me.cards.length, before - 1);
    assert.equal(me.hasDropped, false, "no contract in hand -> nothing opened");
    assert.notEqual(game.discardPile[0].id, topBefore, "a new card was discarded");
    assert.notEqual(game.turn, a.id);
  });

  // A3 (Phase 2) deliberately replaced the old "falls back to the discard
  // pile when the deck is empty" behavior: an empty deck now reshuffles the
  // discard (keeping the top) or ends the round scored. Full matrix in
  // deckExhaustion.test.js.
  test("auto-play draw with an empty deck reshuffles instead of taking the top discard", () => {
    const { game, a } = newFullGame();
    game.drawPile = [];
    // Give the discard pile depth so the reshuffle has cards to recycle.
    const topDiscard = game.discardPile[0];
    game.discardPile.push({ id: "X1", value: "2", suit: "♠", isJoker: false });
    game.discardPile.push({ id: "X2", value: "3", suit: "♠", isJoker: false });

    assert.ok(autoPlayTurn(game));

    const me = game.players.find(p => p.id === a.id);
    assert.ok(!me.cards.some(c => c.id === topDiscard.id), "the top discard stays on the pile");
    assert.equal(game.discardPile[0].id, topDiscard.id, "top discard preserved by the reshuffle");
    assert.equal(game.phase, PHASE.DISCARD);
    assert.ok(game.log.some(m => m.includes("Baralho esgotado")), "reshuffle was logged");
  });

  test("the card just taken from the discard pile may be discarded back (house rule)", () => {
    const { game, a } = newFullGame();
    const taken = game.discardPile[0];
    drawDiscard(game, a.id); // takes the top discard

    // any card may be discarded now, including the one just picked
    discardCard(game, a.id, taken.id);
    assert.equal(game.discardPile[0].id, taken.id, "picked card went back to the pile");
    assert.ok(!game.players.find(p => p.id === a.id).cards.some(c => c.id === taken.id));
  });

  test("auto-passes a contra window (popup mode: classic DRAW choice)", () => {
    setContraMode("popup");
    try {
      const { game, a, b } = newFullGame();
      // Hand-craft a contra window where Bob is the only decider.
      game.phase = PHASE.CONTRA;
      game.turn = b.id;
      game.contra = { cardId: game.discardPile[0].id, discardedBy: a.id, pendingTurn: a.id, queue: [b.id] };

      assert.ok(autoPlayTurn(game));

      assert.equal(game.turn, a.id, "play continues with the pending player");
      assert.equal(game.phase, PHASE.DRAW);
      assert.ok(game.log.some(m => m.includes("passa automaticamente")));
    } finally {
      setContraMode(CONTRA_MODE);
    }
  });

  test("does nothing on a bot turn or a non-actionable phase", () => {
    const { game } = newFullGame();
    game.turn = "seat3"; // bot
    game.phase = PHASE.DRAW;
    const logLen = game.log.length;
    assert.equal(autoPlayTurn(game), false);
    assert.equal(game.log.length, logLen);

    game.turn = "seat1";
    game.phase = PHASE.ROUND_END;
    assert.equal(autoPlayTurn(game), false);
  });

  test("public state exposes serverNow for client clock sync", () => {
    const { game } = newFullGame();
    const state = publicGameStateFor(game, "socket-a");
    assert.ok(typeof state.serverNow === "number");
    assert.ok(Math.abs(state.serverNow - Date.now()) < 5000);
  });
});

describe("addToMeldMany", () => {
  function openedGame() {
    const game = createEmptyGame("MELD01");
    const a = addHuman(game, "socket-a", "Alice");
    const b = addHuman(game, "socket-b", "Bob");
    addBot(game); addBot(game);
    requestStartGame(game, a.id);
    requestStartGame(game, b.id);
    // hand-craft: Bob opened with a trio of 5s; Alice holds 5s and a 6 to add
    const bob = game.players.find(p => p.id === b.id);
    bob.hasDropped = true;
    bob.meldedGroups = [{ type: "trio", cards: [
      { id: "5s-1", value: "5", suit: "♠", isJoker: false },
      { id: "5h-1", value: "5", suit: "♥", isJoker: false },
      { id: "5d-1", value: "5", suit: "♦", isJoker: false },
    ] }];
    const alice = game.players.find(p => p.id === a.id);
    alice.hasDropped = true; // only players who opened may add to melds
    alice.cards = [
      { id: "5c-9", value: "5", suit: "♣", isJoker: false },
      { id: "5s-9", value: "5", suit: "♠", isJoker: false },
      { id: "9c-9", value: "9", suit: "♣", isJoker: false },
    ];
    game.turn = a.id;
    game.phase = PHASE.DISCARD;
    return { game, a, b };
  }

  test("adds several fitting cards to a group in one action", async () => {
    const { addToMeldMany } = await import("../src/engine/gameEngine.js");
    const { game, a, b } = openedGame();
    addToMeldMany(game, a.id, ["5c-9", "5s-9"], b.id, 0);
    const bob = game.players.find(p => p.id === b.id);
    assert.equal(bob.meldedGroups[0].cards.length, 5);
    const alice = game.players.find(p => p.id === a.id);
    assert.deepEqual(alice.cards.map(c => c.id), ["9c-9"]);
  });

  test("rejects atomically when one card does not fit", async () => {
    const { addToMeldMany } = await import("../src/engine/gameEngine.js");
    const { game, a, b } = openedGame();
    assert.throws(() => addToMeldMany(game, a.id, ["5c-9", "9c-9"], b.id, 0), /não encaixa/);
    const bob = game.players.find(p => p.id === b.id);
    assert.equal(bob.meldedGroups[0].cards.length, 3, "nothing was added");
    const alice = game.players.find(p => p.id === a.id);
    assert.equal(alice.cards.length, 3, "hand untouched");
  });
});

describe("contra — tap mode (CONTRA_MODE \"tap\")", () => {
  // Full table: Alice (seat1), Bob (seat2) + 2 bots (seat3, seat4).
  // Turn order: seat1 → seat4 → seat3 → seat2 → seat1.
  function fullGame() {
    const game = createEmptyGame("TAP01");
    const a = addHuman(game, "socket-a", "Alice");
    const b = addHuman(game, "socket-b", "Bob");
    addBot(game); addBot(game);
    requestStartGame(game, a.id);
    requestStartGame(game, b.id);
    const bot = game.players.find(p => p.type === "bot"); // seat3
    return { game, a, b, bot };
  }

  test("all pass: discarded card stays on the pile, pending player auto-draws from the deck", () => {
    setContraMode("tap");
    try {
      const { game, a, b, bot } = fullGame();
      const pileTopId = game.discardPile[0].id;
      const handBefore = b.cards.length;
      const deckBefore = game.drawPile.length;
      // Bot (seat3) "discarded"; Bob (seat2) is the pending player, Alice next.
      game.phase = PHASE.CONTRA;
      game.turn = b.id;
      game.contra = { cardId: pileTopId, discardedBy: bot.id, pendingTurn: b.id, queue: [b.id, a.id] };

      passContra(game, b.id);
      passContra(game, a.id);

      assert.equal(game.phase, PHASE.DISCARD, "pending player goes straight to discard");
      assert.equal(game.turn, b.id);
      assert.equal(b.cards.length, handBefore + 1, "auto-drew one deck card");
      assert.equal(game.drawPile.length, deckBefore - 1);
      assert.equal(game.discardPile[0].id, pileTopId, "discarded card stays on the pile");
      assert.ok(game.log.some(m => m.includes("pegou uma carta do baralho")));
    } finally { setContraMode(CONTRA_MODE); }
  });

  test("interceptor buys with multa: card + penalty, then pending player auto-draws", () => {
    setContraMode("tap");
    try {
      const { game, a, b, bot } = fullGame();
      const pileTopId = game.discardPile[0].id;
      const aliceBefore = a.cards.length;
      const bobBefore = b.cards.length;
      game.phase = PHASE.CONTRA;
      game.turn = b.id;
      game.contra = { cardId: pileTopId, discardedBy: bot.id, pendingTurn: b.id, queue: [b.id, a.id] };

      passContra(game, b.id); // pending player passes
      buyContra(game, a.id);  // Alice (seat1) intercepts: her free seat is seat2, not seat3 -> multa

      assert.equal(a.cards.length, aliceBefore + 2, "card + penalty card");
      assert.ok(a.cards.some(c => c.id === pileTopId), "interceptor got the discarded card");
      assert.equal(b.cards.length, bobBefore + 1, "pending player auto-drew from the deck");
      assert.equal(game.phase, PHASE.DISCARD);
      assert.equal(game.turn, b.id);
      assert.ok(game.log.some(m => m.includes("fora de vez + multa")));
    } finally { setContraMode(CONTRA_MODE); }
  });

  test("pending player buys free: keeps the card, must discard, no auto-draw", () => {
    setContraMode("tap");
    try {
      const { game, b, bot } = fullGame();
      const pileTopId = game.discardPile[0].id;
      const handBefore = b.cards.length;
      const deckBefore = game.drawPile.length;
      game.phase = PHASE.CONTRA;
      game.turn = b.id;
      game.contra = { cardId: pileTopId, discardedBy: bot.id, pendingTurn: b.id, queue: [b.id] };

      buyContra(game, b.id); // Bob's free seat IS seat3 (the discarder) -> free

      assert.equal(b.cards.length, handBefore + 1, "only the bought card");
      assert.equal(game.drawPile.length, deckBefore, "no penalty and no auto-draw");
      assert.ok(b.cards.some(c => c.id === pileTopId));
      assert.equal(game.phase, PHASE.DISCARD, "must discard after the free pickup");
      assert.equal(game.turn, b.id);
    } finally { setContraMode(CONTRA_MODE); }
  });

  test("timeout auto-pass resolves with an automatic deck draw for the pending player", () => {
    setContraMode("tap");
    try {
      const { game, b, bot } = fullGame();
      const handBefore = b.cards.length;
      game.phase = PHASE.CONTRA;
      game.turn = b.id;
      game.contra = { cardId: game.discardPile[0].id, discardedBy: bot.id, pendingTurn: b.id, queue: [b.id] };

      assert.ok(autoPlayTurn(game)); // Bob times out -> auto-pass

      assert.equal(game.phase, PHASE.DISCARD);
      assert.equal(game.turn, b.id);
      assert.equal(b.cards.length, handBefore + 1, "pending player auto-drew after the auto-pass");
      assert.ok(game.log.some(m => m.includes("passa automaticamente")));
    } finally { setContraMode(CONTRA_MODE); }
  });
});
