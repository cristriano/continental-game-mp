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
  rotateInviteToken, __setRoomCodeGeneratorForTests,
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

  test("B3 (implemented in Phase 1): password is stored as scrypt salt:hash, never plaintext", () => {
    // Phase 0 recorded the plaintext baseline; B3 replaced it. This is the
    // deliberate update of that characterization test.
    const { game } = createRoom(sock(), "Alice", "secret");
    assert.ok(game.passwordHash, "hash stored");
    assert.notEqual(game.passwordHash, "secret", "plaintext never stored");
    assert.match(game.passwordHash, /^[0-9a-f]{32}:[0-9a-f]{128}$/, "format salt:hash (hex)");
    assert.ok(!("password" in game) || game.password === undefined, "no plaintext password field");
    // Same password in another room gets a different hash (random salt).
    const other = createRoom(sock(), "Bob", "secret");
    assert.notEqual(other.game.passwordHash, game.passwordHash, "per-room salt");
  });

  test("createRoom without password stores an empty password hash", () => {
    const { game } = createRoom(sock(), "Alice");
    assert.equal(game.passwordHash, "");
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

describe("Phase 1 — B3/B4/B5/B8 (roomManager level)", () => {
  test("B3: join with correct password works against the hash; wrong password rejected with code", () => {
    const { code } = createRoom(sock(), "Host", "pw123");
    const ok = joinRoom(code, sock(), "A", { password: "pw123" });
    assert.equal(ok.seat.name, "A");
    try {
      joinRoom(code, sock(), "B", { password: "wrong" });
      assert.fail("should have thrown");
    } catch (e) {
      assert.equal(e.code, "WRONG_PASSWORD");
      assert.equal(e.message, "Password errada");
    }
    try {
      joinRoom(code, sock(), "C");
      assert.fail("should have thrown");
    } catch (e) {
      assert.equal(e.code, "PASSWORD_REQUIRED");
    }
  });

  test("B3: verifyPassword is robust to malformed stored values", async () => {
    const { verifyPassword, hashPassword } = await import("../src/security.js");
    assert.equal(verifyPassword("x", ""), false);
    assert.equal(verifyPassword("x", "no-colon"), false);
    assert.equal(verifyPassword("x", ":abc"), false);
    assert.equal(verifyPassword("x", "abc:"), false);
    assert.equal(verifyPassword("x", null), false);
    assert.equal(verifyPassword("x", hashPassword("x")), true);
    assert.equal(verifyPassword("y", hashPassword("x")), false);
  });

  test("B4: safeEqual compares tokens in constant time and rejects mismatches", async () => {
    const { safeEqual } = await import("../src/security.js");
    assert.equal(safeEqual("abc", "abc"), true);
    assert.equal(safeEqual("abc", "abd"), false);
    assert.equal(safeEqual("abc", "abcd"), false, "length mismatch fails");
    assert.equal(safeEqual(null, "abc"), false);
    assert.equal(safeEqual("abc", undefined), false);
    assert.equal(safeEqual("", ""), true);
  });

  test("B4: reconnect token comparison uses safeEqual (wrong token still fails with code)", () => {
    const s = sock();
    const { code, seat, seatToken } = createRoom(s, "Alice");
    const game = getRoom(code);
    game.players.find(p => p.id === seat.id).connected = false;
    try {
      reconnectRoom(code, seat.id, "wrong-token", sock());
      assert.fail("should have thrown");
    } catch (e) {
      assert.equal(e.code, "RECONNECT_FAILED");
    }
    const back = reconnectRoom(code, seat.id, seatToken, sock());
    assert.equal(back.seat.connected, true);
  });

  test("B5: rotateInviteToken invalidates the old token and accepts the new one", () => {
    const { code, game } = createRoom(sock(), "Host", "pw");
    const oldToken = game.inviteToken;
    // Old token works before rotation.
    const before = joinRoom(code, sock(), "A", { inviteToken: oldToken });
    assert.equal(before.seat.name, "A");

    const newToken = rotateInviteToken(code);
    assert.notEqual(newToken, oldToken);
    assert.equal(game.inviteToken, newToken);

    // Old token is rejected after rotation (password still required).
    try {
      joinRoom(code, sock(), "B", { inviteToken: oldToken });
      assert.fail("old token should be rejected");
    } catch (e) {
      assert.equal(e.code, "PASSWORD_REQUIRED");
    }
    // New token is accepted.
    const after = joinRoom(code, sock(), "C", { inviteToken: newToken });
    assert.equal(after.seat.name, "C");
  });

  test("B5: rotateInviteToken rejects unknown rooms with code", () => {
    try {
      rotateInviteToken("WWWWWW");
      assert.fail("should have thrown");
    } catch (e) {
      assert.equal(e.code, "ROOM_NOT_FOUND");
    }
  });

  test("B8: createRoom retries on code collision and never overwrites an existing room", () => {
    const first = createRoom(sock(), "A");
    let calls = 0;
    __setRoomCodeGeneratorForTests(() => { calls++; return calls === 1 ? first.code : "ZZZZZZ"; });
    try {
      const second = createRoom(sock(), "B");
      assert.equal(second.code, "ZZZZZZ", "retries until a free code is found");
      assert.ok(calls >= 2, "collision was detected and retried");
      const original = getRoom(first.code);
      assert.ok(original, "existing room still exists");
      assert.equal(original.players.find(p => p.type === "human").name, "A", "existing room NOT overwritten");
    } finally {
      __setRoomCodeGeneratorForTests(null);
    }
  });

  test("B8: createRoom gives up with a clear error when no free code exists", () => {
    __setRoomCodeGeneratorForTests(() => "SAME00");
    try {
      createRoom(sock(), "A"); // takes SAME00
      assert.throws(() => createRoom(sock(), "B"), /código de sala livre/);
    } finally {
      __setRoomCodeGeneratorForTests(null);
    }
  });

  test("E3: room errors carry structured codes with PT messages preserved", () => {
    try { joinRoom("WWWWWW", sock(), "X"); assert.fail(); } catch (e) {
      assert.equal(e.code, "ROOM_NOT_FOUND");
      assert.equal(e.message, "Sala não encontrada");
    }
    const { code } = createRoom(sock(), "H");
    joinRoom(code, sock(), "A"); joinRoom(code, sock(), "B");
    addBotToRoom(code); // 4 seats occupied: host + A + B + bot
    try { joinRoom(code, sock(), "E"); assert.fail(); } catch (e) {
      assert.equal(e.code, "ROOM_FULL");
      assert.match(e.message, /cheia/);
    }
  });
});

describe("Phase 1 — C4 dealRound bounds", () => {
  test("dealRound rejects invalid round indexes with code INVALID_ROUND", async () => {
    const { createEmptyGame, addBot, dealRound } = await import("../src/engine/gameEngine.js");
    for (const bad of [-1, 7, 99, 1.5, NaN, "0", null, undefined]) {
      const game = createEmptyGame("C4TEST");
      addBot(game); addBot(game); addBot(game); addBot(game);
      assert.throws(() => dealRound(game, bad), (e) => e.code === "INVALID_ROUND", `roundIndex=${JSON.stringify(bad)}`);
    }
  });

  test("dealRound accepts valid indexes 0..6", async () => {
    const { createEmptyGame, addBot, dealRound } = await import("../src/engine/gameEngine.js");
    const game = createEmptyGame("C4OK");
    addBot(game); addBot(game); addBot(game); addBot(game);
    for (let r = 0; r < 7; r++) {
      dealRound(game, r);
      assert.equal(game.roundIndex, r);
      assert.equal(game.phase, "draw");
    }
  });
});
