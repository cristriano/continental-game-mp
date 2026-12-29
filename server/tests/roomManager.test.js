// F4 — roomManager characterization and regression tests.
// Covers creation, entry, passwords, codes, reconnect, bots and spectate.
// Records current behavior for later security work (B1-B6/B8 are Phase 1 and
// are NOT implemented here) — e.g. passwords are currently stored in
// plaintext (B3 baseline) and room codes are generated without a collision
// check (B8 baseline).

import { test, describe } from "node:test";
import assert from "node:assert/strict";

import {
  createRoom, joinRoom, reconnectRoom, getRoom, touchRoomByCode,
  spectateRoom, unspectateRoom, addBotToRoom, handleDisconnect, listRooms,
} from "../src/rooms/roomManager.js";
import { PHASE, ROUNDS } from "../../shared/constants.js";

let counter = 0;
const sock = () => `rm-sock-${++counter}`;

describe("F4 — roomManager: creation and codes", () => {
  test("createRoom returns a 6-char code, seat and seatToken; game starts in lobby", () => {
    const s = sock();
    const { code, game, seat, seatToken } = createRoom(s, "Alice");
    assert.match(code, /^[ABCDEFGHJKMNPQRSTUVWXYZ23456789]{6}$/);
    assert.equal(game.roomCode, code);
    assert.equal(game.phase, PHASE.LOBBY);
    assert.equal(seat.type, "human");
    assert.equal(seat.socketId, s);
    assert.ok(seatToken);
    assert.equal(game.inviteToken.length, 12);
    assert.equal(typeof game.lastActivity, "number");
  });

  test("B3 baseline (characterization): password is currently stored in plaintext", () => {
    // Records current behavior only — B3 (hashing) is Phase 1 work.
    const { game } = createRoom(sock(), "Alice", "secret");
    assert.equal(game.password, "secret");
  });

  test("createRoom without password stores an empty password", () => {
    const { game } = createRoom(sock(), "Alice");
    assert.equal(game.password, "");
  });
});

describe("F4 — roomManager: join, passwords, invite tokens", () => {
  test("joinRoom: unknown code rejected; code is case-insensitive", () => {
    assert.throws(() => joinRoom("ZZZZZZ", sock(), "X"), /Sala não encontrada/);
    const { code } = createRoom(sock(), "Host");
    const joined = joinRoom(code.toLowerCase(), sock(), "Bob");
    assert.equal(joined.code, code);
    assert.equal(joined.seat.type, "human");
  });

  test("joinRoom password gate: missing, wrong, correct, invite token", () => {
    const { code, game } = createRoom(sock(), "Host", "pw123");
    assert.throws(() => joinRoom(code, sock(), "A"), /protegida por password/);
    assert.throws(() => joinRoom(code, sock(), "B", { password: "wrong" }), /Password errada/);
    const ok = joinRoom(code, sock(), "C", { password: "pw123" });
    assert.equal(ok.seat.name, "C");
    const byToken = joinRoom(code, sock(), "D", { inviteToken: game.inviteToken });
    assert.equal(byToken.seat.name, "D");
    assert.throws(() => joinRoom(code, sock(), "E", { inviteToken: "bad" }), /protegida por password/);
  });

  test("joinRoom fills seats and rejects a full lobby", () => {
    const { code } = createRoom(sock(), "H");
    joinRoom(code, sock(), "A");
    joinRoom(code, sock(), "B");
    addBotToRoom(code);
    assert.throws(() => joinRoom(code, sock(), "E"), /cheia/);
  });

  test("joinRoom touches lastActivity", () => {
    const { code, game } = createRoom(sock(), "H");
    game.lastActivity = 12345;
    joinRoom(code, sock(), "A");
    assert.ok(game.lastActivity > 12345);
  });
});

describe("F4 — roomManager: reconnect", () => {
  test("reconnectRoom: unknown room, wrong token, correct token", () => {
    assert.throws(() => reconnectRoom("ZZZZZZ", "seat1", "t", sock()), /Sala não encontrada/);
    const s = sock();
    const { code, seat, seatToken } = createRoom(s, "Alice");
    const game = getRoom(code);
    game.players.find(p => p.id === seat.id).connected = false;
    assert.throws(() => reconnectRoom(code, seat.id, "wrong", sock()), /Falha na reconexão/);
    const newSock = sock();
    const back = reconnectRoom(code, seat.id, seatToken, newSock);
    assert.equal(back.seat.socketId, newSock);
    assert.equal(back.seat.connected, true);
  });
});

describe("F4 — roomManager: bots", () => {
  test("addBotToRoom fills empty seats and rejects unknown rooms", () => {
    assert.throws(() => addBotToRoom("ZZZZZZ"), /Sala não encontrada/);
    const { code, game } = createRoom(sock(), "H");
    const bot = addBotToRoom(code);
    assert.equal(bot.type, "bot");
    assert.equal(game.players.filter(p => p.type === "bot").length, 1);
  });
});

describe("F4 — roomManager: spectate", () => {
  test("spectateRoom: unknown room, password gate, seat-holder rejected", () => {
    assert.throws(() => spectateRoom("ZZZZZZ", sock()), /Sala não encontrada/);
    const hostSock = sock();
    const { code, game } = createRoom(hostSock, "Host", "pw");
    assert.throws(() => spectateRoom(code, sock()), /protegida por password/);
    assert.throws(() => spectateRoom(code, sock(), { password: "bad" }), /Password errada/);
    const specSock = sock();
    const res = spectateRoom(code, specSock, { password: "pw" });
    assert.equal(res.code, code);
    assert.ok(game.spectators.has(specSock));
    assert.throws(() => spectateRoom(code, hostSock, { password: "pw" }), /Já estás a jogar/);
  });

  test("unspectateRoom removes the spectator", () => {
    const { code, game } = createRoom(sock(), "Host");
    const specSock = sock();
    spectateRoom(code, specSock);
    assert.ok(game.spectators.has(specSock));
    unspectateRoom(code, specSock);
    assert.ok(!game.spectators.has(specSock));
  });

  test("spectating does not create a seat", () => {
    const { code, game } = createRoom(sock(), "Host");
    const before = game.players.map(p => p.type).join(",");
    spectateRoom(code, sock());
    assert.equal(game.players.map(p => p.type).join(","), before);
  });
});

describe("F4 — roomManager: disconnect, getRoom, listRooms", () => {
  test("handleDisconnect marks the human disconnected and removes spectators", () => {
    const hostSock = sock();
    const { code, game, seat } = createRoom(hostSock, "Host");
    const specSock = sock();
    spectateRoom(code, specSock);

    const changedSpec = handleDisconnect(specSock);
    assert.ok(!game.spectators.has(specSock));
    assert.equal(changedSpec.length, 1);
    assert.equal(changedSpec[0].seatId, null, "spectator has no seat");

    const changedHost = handleDisconnect(hostSock);
    assert.equal(game.players.find(p => p.id === seat.id).connected, false);
    assert.equal(changedHost[0].seatId, seat.id);
  });

  test("handleDisconnect ignores unknown sockets", () => {
    assert.deepEqual(handleDisconnect("no-such-socket"), []);
  });

  test("getRoom: touch opt-out keeps lastActivity; touchRoomByCode updates it", () => {
    const { code, game } = createRoom(sock(), "H");
    game.lastActivity = 12345;
    getRoom(code, { touch: false });
    assert.equal(game.lastActivity, 12345, "touch:false does not update");
    getRoom(code);
    assert.ok(game.lastActivity > 12345, "default touch updates");
    game.lastActivity = 12345;
    touchRoomByCode(code);
    assert.ok(game.lastActivity > 12345);
    assert.equal(getRoom("ZZZZZZ"), undefined);
    assert.equal(getRoom(code.toLowerCase()), game, "case-insensitive");
  });

  test("listRooms: lobby rooms need a connected human; in-game rooms stay listed; no secrets leak", () => {
    // Lobby room with a connected human -> listed.
    const liveSock = sock();
    const live = createRoom(liveSock, "LiveHost", "pw");
    // Lobby room whose only human disconnected -> hidden.
    const goneSock = sock();
    const gone = createRoom(goneSock, "GoneHost");
    handleDisconnect(goneSock);
    // In-game room with a disconnected human -> still listed (rejoin path).
    const gameSock = sock();
    const inGame = createRoom(gameSock, "GameHost");
    addBotToRoom(inGame.code);
    addBotToRoom(inGame.code);
    addBotToRoom(inGame.code);
    const g = getRoom(inGame.code);
    // start the game directly through the engine path used by the socket layer
    g.phase = PHASE.DRAW;
    g.roundIndex = 2;
    handleDisconnect(gameSock);

    const rooms = listRooms();
    const codes = rooms.map(r => r.code);
    assert.ok(codes.includes(live.code), "live lobby listed");
    assert.ok(!codes.includes(gone.code), "empty lobby hidden");
    assert.ok(codes.includes(inGame.code), "in-game room listed even with disconnected human");

    const liveEntry = rooms.find(r => r.code === live.code);
    assert.equal(liveEntry.host, "LiveHost");
    assert.equal(liveEntry.hasPassword, true);
    assert.equal(liveEntry.phase, PHASE.LOBBY);
    assert.equal(liveEntry.roundLabel, null);
    assert.equal(liveEntry.maxPlayers, 4);

    const inGameEntry = rooms.find(r => r.code === inGame.code);
    assert.equal(inGameEntry.phase, PHASE.DRAW);
    assert.equal(inGameEntry.roundLabel, ROUNDS[2].shortPT);
    assert.equal(inGameEntry.botCount, 3);

    // No secrets in the public list: field-level checks (robust) plus a
    // distinctive-token substring check for the invite token.
    const serialized = JSON.stringify(rooms);
    assert.ok(!serialized.includes(live.game.inviteToken), "invite token never serialized");
    for (const r of rooms) {
      assert.ok(!("password" in r));
      assert.ok(!("inviteToken" in r));
      assert.equal(typeof r.hasPassword, "boolean", "only the hasPassword flag is exposed");
    }
  });

  test("listRooms hides bot-only rooms", () => {
    const { code } = createRoom(sock(), "H");
    const g = getRoom(code);
    // Convert the only human seat to a bot and disconnect the socket.
    const human = g.players.find(p => p.type === "human");
    human.type = "bot";
    human.socketId = null;
    const rooms = listRooms();
    assert.ok(!rooms.map(r => r.code).includes(code), "bot-only room is noise and stays hidden");
  });
});
