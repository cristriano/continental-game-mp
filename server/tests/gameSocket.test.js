// F3 — gameSocket handler tests (logic) with a fake Socket.IO harness.
// Timers are given huge windows here so they never fire during logic tests;
// timer behavior itself is covered in gameSocketTimers.test.js (separate
// process, small windows). Env vars must be set BEFORE importing gameSocket.

process.env.TURN_TIMEOUT_MS = "600000";
process.env.RECONNECT_GRACE_MS = "600000";
process.env.BOT_DELAY_MS = "1";

import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { makeFakeIo, makeFakeSocket, emitEvent, fireEvent } from "./helpers/mockIo.js";

const { registerGameSocket, setFlipGateForTests } = await import("../src/socket/gameSocket.js");
// A5 flip gate (Phase 4 bug fix): these legacy tests drive actions immediately
// after start_game; the gate itself is covered by flipGate.test.js.
setFlipGateForTests(false);
const { getRoom } = await import("../src/rooms/roomManager.js");
const { PHASE } = await import("../../shared/constants.js");
const { rigStarterToSeat1 } = await import("./helpers/dealRig.js");

// A5: the round-0 starter is now decided by the King-of-Hearts flip (random
// per deal). These tests assume the host (seat1) starts, so rig the deal
// shuffle to make the first flipped card a K♥ dealt to seat1.
rigStarterToSeat1();

let sockCounter = 0;
function setup() {
  const io = makeFakeIo();
  registerGameSocket(io);
  const newSocket = () => makeFakeSocket(io, `sock-${++sockCounter}`);
  return { io, newSocket };
}

// Creates a room with one human and fills the rest with bots, then starts.
async function startedRoom(newSocket, { name = "Alice", password = "" } = {}) {
  const host = newSocket();
  const created = await emitEvent(host, "create_room", { name, password });
  assert.equal(created.ok, true, `create_room failed: ${created.error}`);
  for (let i = 0; i < 3; i++) {
    const r = await emitEvent(host, "add_bot", { code: created.code });
    assert.equal(r.ok, true, `add_bot failed: ${r.error}`);
  }
  const started = await emitEvent(host, "start_game", { code: created.code });
  assert.equal(started.ok, true, `start_game failed: ${started.error}`);
  return { host, code: created.code, seatId: created.seatId, seatToken: created.seatToken };
}

describe("F3 — gameSocket: room lifecycle", () => {
  test("create_room returns code/seatId/seatToken, joins the socket and emits state", async () => {
    const { io, newSocket } = setup();
    const s = newSocket();
    const res = await emitEvent(s, "create_room", { name: "Alice" });
    assert.equal(res.ok, true);
    assert.match(res.code, /^[ABCDEFGHJKMNPQRSTUVWXYZ23456789]{6}$/);
    assert.ok(res.seatId);
    assert.ok(res.seatToken);
    const game = getRoom(res.code);
    assert.equal(game.phase, PHASE.LOBBY);
    assert.equal(game.players.find(p => p.id === res.seatId).name, "Alice");
    assert.ok(io._rooms.get(res.code).has(s.id), "socket joined the socket.io room");
    assert.ok(io._emitted.some(e => e.socketId === s.id && e.event === "game_state"), "game_state emitted");
  });

  test("create_room is rate limited (5 per minute per socket)", async () => {
    const { newSocket } = setup();
    const s = newSocket();
    for (let i = 0; i < 5; i++) {
      const res = await emitEvent(s, "create_room", { name: "A" });
      assert.equal(res.ok, true, `create #${i + 1} should pass`);
    }
    const sixth = await emitEvent(s, "create_room", { name: "A" });
    assert.equal(sixth.ok, false);
    assert.match(sixth.error, /Demasiadas salas/);
  });

  test("join_room: unknown code, case-insensitive code, full room", async () => {
    const { newSocket } = setup();
    const host = newSocket();
    const created = await emitEvent(host, "create_room", { name: "Host" });
    const stranger = newSocket();
    const bad = await emitEvent(stranger, "join_room", { code: "ZZZZZZ", name: "X" });
    assert.equal(bad.ok, false);
    assert.match(bad.error, /Sala não encontrada/);

    const joiner = newSocket();
    const low = await emitEvent(joiner, "join_room", { code: created.code.toLowerCase(), name: "Bob" });
    assert.equal(low.ok, true, "lowercase code works");
    assert.equal(getRoom(created.code).players.filter(p => p.type === "human").length, 2);

    // Fill the room and try a 5th seat.
    await emitEvent(host, "add_bot", { code: created.code });
    await emitEvent(host, "add_bot", { code: created.code });
    const fifth = newSocket();
    const full = await emitEvent(fifth, "join_room", { code: created.code, name: "E" });
    assert.equal(full.ok, false);
    assert.match(full.error, /cheia/);
  });

  test("join_room password gate: missing, wrong, correct and invite token", async () => {
    const { newSocket } = setup();
    const host = newSocket();
    const created = await emitEvent(host, "create_room", { name: "Host", password: "secret" });
    const game = getRoom(created.code);

    const s1 = newSocket();
    const none = await emitEvent(s1, "join_room", { code: created.code, name: "A" });
    assert.equal(none.ok, false);
    assert.match(none.error, /protegida por password/);

    const s2 = newSocket();
    const wrong = await emitEvent(s2, "join_room", { code: created.code, name: "B", password: "nope" });
    assert.equal(wrong.ok, false);
    assert.match(wrong.error, /Password errada/);

    const s3 = newSocket();
    const ok = await emitEvent(s3, "join_room", { code: created.code, name: "C", password: "secret" });
    assert.equal(ok.ok, true);

    const s4 = newSocket();
    const token = await emitEvent(s4, "join_room", { code: created.code, name: "D", inviteToken: game.inviteToken });
    assert.equal(token.ok, true, "valid invite token bypasses the password");

    const s5 = newSocket();
    const badToken = await emitEvent(s5, "join_room", { code: created.code, name: "E", inviteToken: "wrong-token" });
    assert.equal(badToken.ok, false);
  });

  test("start_game requires 4 occupied seats and membership", async () => {
    const { newSocket } = setup();
    const host = newSocket();
    const created = await emitEvent(host, "create_room", { name: "Host" });
    const early = await emitEvent(host, "start_game", { code: created.code });
    assert.equal(early.ok, false);
    assert.match(early.error, /Preenche os 4 lugares/);

    const stranger = newSocket();
    const notMember = await emitEvent(stranger, "start_game", { code: created.code });
    assert.equal(notMember.ok, false);
    assert.match(notMember.error, /não está na sala/);

    for (let i = 0; i < 3; i++) await emitEvent(host, "add_bot", { code: created.code });
    const started = await emitEvent(host, "start_game", { code: created.code });
    assert.equal(started.ok, true);
    assert.equal(getRoom(created.code).phase, PHASE.DRAW);
  });

  test("add_bot: lobby only, membership required, rate limited", async () => {
    const { newSocket } = setup();
    const host = newSocket();
    const created = await emitEvent(host, "create_room", { name: "Host" });

    const stranger = newSocket();
    const notMember = await emitEvent(stranger, "add_bot", { code: created.code });
    assert.equal(notMember.ok, false);
    assert.match(notMember.error, /não está na sala/);

    for (let i = 0; i < 3; i++) {
      const r = await emitEvent(host, "add_bot", { code: created.code });
      assert.equal(r.ok, true);
    }
    assert.equal(getRoom(created.code).players.filter(p => p.type === "bot").length, 3);

    // In-game rejection.
    await emitEvent(host, "start_game", { code: created.code });
    const late = await emitEvent(host, "add_bot", { code: created.code });
    assert.equal(late.ok, false);
    assert.match(late.error, /antes de o jogo começar/);

    // Rate limit: 10 per minute (3 already used on this socket).
    const host2 = newSocket();
    const c2 = await emitEvent(host2, "create_room", { name: "H2" });
    for (let i = 0; i < 10; i++) await emitEvent(host2, "add_bot", { code: c2.code });
    const eleventh = await emitEvent(host2, "add_bot", { code: c2.code });
    assert.equal(eleventh.ok, false);
    assert.match(eleventh.error, /Demasiados bots/);
  });

  test("leave_room frees the seat in the lobby", async () => {
    const { newSocket } = setup();
    const host = newSocket();
    const created = await emitEvent(host, "create_room", { name: "Host" });
    const leaver = newSocket();
    const joined = await emitEvent(leaver, "join_room", { code: created.code, name: "Bob" });
    assert.equal(joined.ok, true);
    const left = await emitEvent(leaver, "leave_room", { code: created.code });
    assert.equal(left.ok, true);
    const game = getRoom(created.code);
    const seat = game.players.find(p => p.id === joined.seatId);
    assert.equal(seat.type, "empty", "lobby leave frees the seat");
    assert.ok(!io_hasSocket(game, leaver.id));
  });
});

function io_hasSocket(game, socketId) {
  return game.players.some(p => p.socketId === socketId);
}

describe("F3 — gameSocket: actions and turns", () => {
  test("drawDeck/discard flow through the socket", async () => {
    const { newSocket } = setup();
    const { host, code, seatId } = await startedRoom(newSocket);
    const game = getRoom(code);
    // Take control of the state: skip the opening-offer detour.
    game.initialDiscardOfferPending = false;
    game.turn = seatId;
    game.phase = PHASE.DRAW;
    const me = game.players.find(p => p.id === seatId);
    const handBefore = me.cards.length;

    const draw = await emitEvent(host, "action", { code, type: "drawDeck", payload: {} });
    assert.equal(draw.ok, true, `drawDeck failed: ${draw.error}`);
    // After a draw the turn is still the human's (discard phase), so no bot
    // runs interfere with these assertions.
    assert.equal(game.phase, PHASE.DISCARD);
    assert.equal(game.turn, seatId);
    assert.equal(me.cards.length, handBefore + 1);

    const cardId = me.cards[0].id;
    const discard = await emitEvent(host, "action", { code, type: "discard", payload: { cardId } });
    assert.equal(discard.ok, true, `discard failed: ${discard.error}`);
    assert.ok(!me.cards.some(c => c.id === cardId), "discarded card left the hand");
    assert.ok(game.log.some(m => m.includes("descartou")), "discard was logged");
  });

  test("out-of-turn, unknown action and bad card errors", async () => {
    const { newSocket } = setup();
    // Two humans + two bots so out-of-turn can be tested deterministically.
    const hostA = newSocket();
    const created = await emitEvent(hostA, "create_room", { name: "A" });
    const hostB = newSocket();
    const joined = await emitEvent(hostB, "join_room", { code: created.code, name: "B" });
    assert.equal(joined.ok, true);
    await emitEvent(hostA, "add_bot", { code: created.code });
    await emitEvent(hostA, "add_bot", { code: created.code });
    await emitEvent(hostA, "start_game", { code: created.code });
    const readyB = await emitEvent(hostB, "start_game", { code: created.code });
    assert.equal(readyB.ok, true);
    const game = getRoom(created.code);
    assert.equal(game.phase, PHASE.DRAW);
    assert.equal(game.turn, created.seatId, "seat1 (host A) starts");

    const outOfTurn = await emitEvent(hostB, "action", { code: created.code, type: "drawDeck", payload: {} });
    assert.equal(outOfTurn.ok, false);
    assert.match(outOfTurn.error, /Não é a tua vez/i);

    const unknown = await emitEvent(hostB, "action", { code: created.code, type: "teleport", payload: {} });
    assert.equal(unknown.ok, false);
    assert.match(unknown.error, /Ação desconhecida/);

    // Bad card id on a discard in the correct turn/phase.
    game.initialDiscardOfferPending = false;
    game.turn = created.seatId;
    game.phase = PHASE.DISCARD;
    const badCard = await emitEvent(hostA, "action", { code: created.code, type: "discard", payload: { cardId: "nonexistent" } });
    assert.equal(badCard.ok, false);
    assert.match(badCard.error, /Carta não está na mão/);
  });

  test("action from a socket without a seat is blocked (spectator and stranger)", async () => {
    const { newSocket } = setup();
    const { code } = await startedRoom(newSocket);

    const spectator = newSocket();
    const spec = await emitEvent(spectator, "spectate_room", { code });
    assert.equal(spec.ok, true);
    const blocked = await emitEvent(spectator, "action", { code, type: "drawDeck", payload: {} });
    assert.equal(blocked.ok, false);
    assert.match(blocked.error, /Spectadores não podem jogar/);

    const stranger = newSocket();
    const strangerBlocked = await emitEvent(stranger, "action", { code, type: "drawDeck", payload: {} });
    assert.equal(strangerBlocked.ok, false);
    assert.match(strangerBlocked.error, /não está na sala/);

    const noRoom = await emitEvent(stranger, "action", { code: "ZZZZZZ", type: "drawDeck", payload: {} });
    assert.equal(noRoom.ok, false);
    assert.match(noRoom.error, /Sala não encontrada/);
  });

  test("reorderHand and meld actions validate through the socket", async () => {
    const { newSocket } = setup();
    const { host, code, seatId } = await startedRoom(newSocket);
    const game = getRoom(code);
    const me = game.players.find(p => p.id === seatId);
    // Craft a known hand: two trios for round 0 plus one extra card.
    me.cards = [
      { id: "c1", value: "5", suit: "♠", isJoker: false },
      { id: "c2", value: "5", suit: "♥", isJoker: false },
      { id: "c3", value: "5", suit: "♦", isJoker: false },
      { id: "c4", value: "9", suit: "♠", isJoker: false },
      { id: "c5", value: "9", suit: "♥", isJoker: false },
      { id: "c6", value: "9", suit: "♦", isJoker: false },
      { id: "c7", value: "2", suit: "♣", isJoker: false },
    ];
    game.initialDiscardOfferPending = false;
    game.turn = seatId;
    game.phase = PHASE.DISCARD;
    game.roundIndex = 0;

    const reorder = await emitEvent(host, "action", { code, type: "reorderHand", payload: { cardIds: ["c7", "c6", "c5", "c4", "c3", "c2", "c1"] } });
    assert.equal(reorder.ok, true, `reorder failed: ${reorder.error}`);
    assert.equal(me.cards[0].id, "c7");

    const badReorder = await emitEvent(host, "action", { code, type: "reorderHand", payload: { cardIds: ["c1", "c1", "c2"] } });
    assert.equal(badReorder.ok, false);

    const meld = await emitEvent(host, "action", { code, type: "meld", payload: { cardIds: ["c1", "c2", "c3", "c4", "c5", "c6"] } });
    assert.equal(meld.ok, true, `meld failed: ${meld.error}`);
    assert.equal(me.hasDropped, true);
    assert.equal(me.meldedGroups.length, 2);
    assert.equal(me.cards.length, 1);
  });
});

describe("F3 — gameSocket: reconnect, spectate, disconnect", () => {
  test("reconnect_room: wrong token fails, correct token works, double-connect blocked", async () => {
    const { newSocket } = setup();
    const host = newSocket();
    const created = await emitEvent(host, "create_room", { name: "Alice" });
    const game = getRoom(created.code);

    const bad = await emitEvent(newSocket(), "reconnect_room", { code: created.code, seatId: created.seatId, seatToken: "wrong" });
    assert.equal(bad.ok, false);
    assert.match(bad.error, /Falha na reconexão/);

    // While the original socket is still connected, a second connect is refused.
    const second = newSocket();
    const double = await emitEvent(second, "reconnect_room", { code: created.code, seatId: created.seatId, seatToken: created.seatToken });
    assert.equal(double.ok, false);
    assert.match(double.error, /já ligado noutro separador/);

    // Disconnect the original, then reconnect with the token.
    await fireEvent(host, "disconnect");
    assert.equal(game.players.find(p => p.id === created.seatId).connected, false);
    const third = newSocket();
    const back = await emitEvent(third, "reconnect_room", { code: created.code, seatId: created.seatId, seatToken: created.seatToken });
    assert.equal(back.ok, true, `reconnect failed: ${back.error}`);
    const seat = game.players.find(p => p.id === created.seatId);
    assert.equal(seat.connected, true);
    assert.equal(seat.socketId, third.id);
  });

  test("spectate_room: password gate, seat-holder rejected, unspectate works", async () => {
    const { newSocket } = setup();
    const host = newSocket();
    const created = await emitEvent(host, "create_room", { name: "Host", password: "pw" });

    const s1 = newSocket();
    const noPw = await emitEvent(s1, "spectate_room", { code: created.code });
    assert.equal(noPw.ok, false);
    assert.match(noPw.error, /protegida por password/);

    const s2 = newSocket();
    const ok = await emitEvent(s2, "spectate_room", { code: created.code, password: "pw" });
    assert.equal(ok.ok, true);
    const game = getRoom(created.code);
    assert.ok(game.spectators.has(s2.id));

    const seatHolder = await emitEvent(host, "spectate_room", { code: created.code, password: "pw" });
    assert.equal(seatHolder.ok, false);
    assert.match(seatHolder.error, /Já estás a jogar/);

    const un = await emitEvent(s2, "unspectate_room", { code: created.code });
    assert.equal(un.ok, true);
    assert.ok(!game.spectators.has(s2.id));
  });

  test("disconnect removes spectators and marks human seats disconnected", async () => {
    const { newSocket } = setup();
    const { host, code, seatId } = await startedRoom(newSocket);
    const game = getRoom(code);
    const spectator = newSocket();
    await emitEvent(spectator, "spectate_room", { code });
    assert.ok(game.spectators.has(spectator.id));

    await fireEvent(spectator, "disconnect");
    assert.ok(!game.spectators.has(spectator.id), "spectator removed on disconnect");

    await fireEvent(host, "disconnect");
    const seat = game.players.find(p => p.id === seatId);
    assert.equal(seat.connected, false, "human seat marked disconnected");
    assert.equal(seat.type, "human", "seat kept for reconnect (grace period)");
  });

  test("a socket belongs to at most one room: joining another leaves the first", async () => {
    const { newSocket } = setup();
    const s = newSocket();
    const a = await emitEvent(s, "create_room", { name: "A" });
    const b = await emitEvent(s, "create_room", { name: "A2" });
    assert.equal(b.ok, true);
    const gameA = getRoom(a.code);
    const seatA = gameA.players.find(p => p.id === a.seatId);
    assert.equal(seatA.connected, false, "old room seat marked disconnected after switching");
    assert.ok(!s.rooms.has(a.code), "socket left the old socket.io room");
    assert.ok(s.rooms.has(b.code));
  });
});

describe("Phase 1 — B1/B2/C1/E3/B5 (socket level)", () => {
  test("B1: rate limit is per client IP, shared across sockets with the same IP", async () => {
    const { io } = setup();
    const a = makeFakeSocket(io, "ip-a", { ip: "203.0.113.7" });
    const b = makeFakeSocket(io, "ip-b", { ip: "203.0.113.7" }); // same IP, new socket id
    for (let i = 0; i < 5; i++) {
      const res = await emitEvent(a, "create_room", { name: "A" });
      assert.equal(res.ok, true, `create #${i + 1} from socket A should pass`);
    }
    // The 6th create comes from a DIFFERENT socket but the SAME IP: blocked.
    const sixth = await emitEvent(b, "create_room", { name: "B" });
    assert.equal(sixth.ok, false);
    assert.equal(sixth.code, "RATE_LIMITED");
    // A socket with a different IP is independent.
    const c = makeFakeSocket(io, "ip-c", { ip: "198.51.100.9" });
    const other = await emitEvent(c, "create_room", { name: "C" });
    assert.equal(other.ok, true, "different IP has its own bucket");
  });

  test("B2: reconnect_room is rate limited per IP with code RATE_LIMITED", async () => {
    const { io, newSocket } = setup();
    const host = newSocket();
    const created = await emitEvent(host, "create_room", { name: "A" });
    const attacker = makeFakeSocket(io, "attacker", { ip: "192.0.2.55" });
    for (let i = 0; i < 10; i++) {
      const res = await emitEvent(attacker, "reconnect_room", { code: created.code, seatId: created.seatId, seatToken: "wrong" });
      assert.equal(res.ok, false);
      assert.equal(res.code, "RECONNECT_FAILED", `attempt #${i + 1} reaches the token check`);
    }
    const eleventh = await emitEvent(attacker, "reconnect_room", { code: created.code, seatId: created.seatId, seatToken: "wrong" });
    assert.equal(eleventh.ok, false);
    assert.equal(eleventh.code, "RATE_LIMITED", "11th attempt is blocked by the reconnect rate limit");
  });

  test("C1: malformed action payloads are rejected with INVALID_PAYLOAD before the engine", async () => {
    const { newSocket } = setup();
    const { host, code, seatId } = await startedRoom(newSocket);
    const game = getRoom(code);
    game.initialDiscardOfferPending = false;
    game.turn = seatId;
    game.phase = PHASE.DISCARD;

    const badCardId = await emitEvent(host, "action", { code, type: "discard", payload: { cardId: 123 } });
    assert.equal(badCardId.ok, false);
    assert.equal(badCardId.code, "INVALID_PAYLOAD");

    const badMeld = await emitEvent(host, "action", { code, type: "meld", payload: { cardIds: "not-an-array" } });
    assert.equal(badMeld.ok, false);
    assert.equal(badMeld.code, "INVALID_PAYLOAD");

    const badSide = await emitEvent(host, "action", { code, type: "addToMeld", payload: { cardId: "x", targetPlayerId: "seat2", groupIndex: 0, side: "middle" } });
    assert.equal(badSide.ok, false);
    assert.equal(badSide.code, "INVALID_PAYLOAD");

    const unknown = await emitEvent(host, "action", { code, type: "teleport", payload: {} });
    assert.equal(unknown.ok, false);
    assert.equal(unknown.code, "UNKNOWN_ACTION");

    // State untouched by the rejected payloads.
    assert.equal(game.phase, PHASE.DISCARD);
    assert.equal(game.turn, seatId);
  });

  test("C1: room-event payloads are shape-checked (name/password/code)", async () => {
    const { newSocket } = setup();
    const s = newSocket();
    const longName = await emitEvent(s, "create_room", { name: "x".repeat(25) });
    assert.equal(longName.ok, false);
    assert.equal(longName.code, "INVALID_PAYLOAD");
    const badPassword = await emitEvent(s, "create_room", { name: "A", password: 42 });
    assert.equal(badPassword.ok, false);
    assert.equal(badPassword.code, "INVALID_PAYLOAD");
    const badCode = await emitEvent(s, "join_room", { code: 123, name: "A" });
    assert.equal(badCode.ok, false);
    assert.equal(badCode.code, "INVALID_PAYLOAD");
  });

  test("E3: error acks carry both the PT message and a stable code", async () => {
    const { newSocket } = setup();
    const host = newSocket();
    const created = await emitEvent(host, "create_room", { name: "Host", password: "pw" });
    const joiner = newSocket();
    const wrongPw = await emitEvent(joiner, "join_room", { code: created.code, name: "A", password: "nope" });
    assert.equal(wrongPw.ok, false);
    assert.equal(wrongPw.code, "WRONG_PASSWORD");
    assert.equal(wrongPw.error, "Password errada");

    const noPw = await emitEvent(newSocket(), "join_room", { code: created.code, name: "B" });
    assert.equal(noPw.code, "PASSWORD_REQUIRED");
    assert.equal(noPw.error, "Sala protegida por password");

    const noRoom = await emitEvent(newSocket(), "join_room", { code: "WWWWWW", name: "C" });
    assert.equal(noRoom.code, "ROOM_NOT_FOUND");
  });

  test("B5: rotate_invite socket event — seated human rotates, old token dies, stranger blocked", async () => {
    const { newSocket } = setup();
    const host = newSocket();
    const created = await emitEvent(host, "create_room", { name: "Host", password: "pw" });
    const game = getRoom(created.code);
    const oldToken = game.inviteToken;

    const stranger = await emitEvent(newSocket(), "rotate_invite", { code: created.code });
    assert.equal(stranger.ok, false);
    assert.equal(stranger.code, "NOT_IN_ROOM");

    const rotated = await emitEvent(host, "rotate_invite", { code: created.code });
    assert.equal(rotated.ok, true);
    assert.ok(rotated.inviteToken);
    assert.notEqual(rotated.inviteToken, oldToken);

    // Old token no longer bypasses the password; new token does.
    const oldJoin = await emitEvent(newSocket(), "join_room", { code: created.code, name: "A", inviteToken: oldToken });
    assert.equal(oldJoin.ok, false);
    assert.equal(oldJoin.code, "PASSWORD_REQUIRED");
    const newJoin = await emitEvent(newSocket(), "join_room", { code: created.code, name: "B", inviteToken: rotated.inviteToken });
    assert.equal(newJoin.ok, true);
  });
});

describe("C7 — consecutive timeout counter resets", () => {
  test("a successful human action resets the counter", async () => {
    const { newSocket } = setup();
    const { host, code, seatId } = await startedRoom(newSocket);
    const game = getRoom(code);
    game.initialDiscardOfferPending = false;
    game.turnTimeoutStrikes[seatId] = 2;

    const drew = await emitEvent(host, "action", { code, type: "drawDeck" });
    assert.equal(drew.ok, true, `drawDeck failed: ${drew.error}`);
    assert.equal(game.turnTimeoutStrikes[seatId], undefined, "counter reset by the successful action");
  });

  test("a rejected action does not reset the counter", async () => {
    const { newSocket } = setup();
    const { host, code, seatId } = await startedRoom(newSocket);
    const game = getRoom(code);
    game.initialDiscardOfferPending = false;
    game.turnTimeoutStrikes[seatId] = 2;

    const bad = await emitEvent(host, "action", { code, type: "discard", payload: { cardId: "not-a-card" } });
    assert.equal(bad.ok, false);
    assert.equal(game.turnTimeoutStrikes[seatId], 2, "counter kept after a rejected action");
  });

  test("a successful reconnect resets the counter", async () => {
    const { newSocket } = setup();
    const { host, code, seatId, seatToken } = await startedRoom(newSocket);
    const game = getRoom(code);
    game.turnTimeoutStrikes[seatId] = 2;

    await fireEvent(host, "disconnect");
    const returning = newSocket();
    const back = await emitEvent(returning, "reconnect_room", { code, seatId, seatToken });
    assert.equal(back.ok, true, `reconnect failed: ${back.error}`);
    assert.equal(game.turnTimeoutStrikes[seatId], undefined, "counter reset by the reconnect");
  });

  test("claiming a seat via join_room resets the counter for that seat", async () => {
    const { newSocket } = setup();
    const { code } = await startedRoom(newSocket);
    const game = getRoom(code);
    // seat4 is a bot; give it strikes and have a new human claim it mid-game.
    game.turnTimeoutStrikes["seat4"] = 2;

    const claimer = newSocket();
    const join = await emitEvent(claimer, "join_room", { code, name: "Carol", preferSeatId: "seat4" });
    assert.equal(join.ok, true, `claim failed: ${join.error}`);
    assert.equal(game.players.find(p => p.id === "seat4").type, "human");
    assert.equal(game.turnTimeoutStrikes["seat4"], undefined, "counter reset for the claimed seat");
  });
});
