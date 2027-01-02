// F10.2 (Fase 10, approved) — reap cleanup tests.
// Proves: (1) cleanupRoomTimers clears all three per-room timer maps for the
// reaped room only (including bot-window entries with timer=null, which used
// to persist indefinitely); (2) the wiring registered by registerGameSocket(io)
// runs on sweepInactiveRooms — timer maps cleared AND stale sockets removed
// from the adapter room before the room is deleted; (3) no timer callback acts
// on a removed room.

import { test, describe } from "node:test";
import assert from "node:assert/strict";

import { makeFakeIo, makeFakeSocket } from "./helpers/mockIo.js";
import { createTimers } from "../src/socket/timers.js";
import { createRoom, getRoom, sweepInactiveRooms } from "../src/rooms/roomManager.js";

const { registerGameSocket, __getCtxForTests, setFlipGateForTests } = await import("../src/socket/gameSocket.js");
setFlipGateForTests(false);

describe("F10.2 — cleanupRoomTimers (unit)", () => {
  test("clears turn/flip-fallback/disconnect entries of one room only", () => {
    const timers = createTimers({ runBotsIfNeeded: async () => {} });
    const t1 = setTimeout(() => {}, 10000); t1.unref?.();
    const t2 = setTimeout(() => {}, 10000); t2.unref?.();
    const t3 = setTimeout(() => {}, 10000); t3.unref?.();
    const tOther = setTimeout(() => {}, 10000); tOther.unref?.();
    timers.turnTimers.set("ROOM1", { turn: "seat1", phase: "draw", deadline: Date.now() + 1000, timer: t1 });
    timers.flipFallbackTimers.set("ROOM1", t2);
    timers.disconnectTimers.set("ROOM1", new Map([["seat1", t3]]));
    timers.turnTimers.set("ROOM2", { turn: "seat2", phase: "draw", deadline: Date.now() + 1000, timer: tOther });

    timers.cleanupRoomTimers("ROOM1");

    assert.equal(timers.turnTimers.has("ROOM1"), false, "turn timer entry cleared");
    assert.equal(timers.flipFallbackTimers.has("ROOM1"), false, "flip fallback entry cleared");
    assert.equal(timers.disconnectTimers.has("ROOM1"), false, "disconnect timers cleared");
    assert.equal(timers.turnTimers.has("ROOM2"), true, "other room untouched");
    clearTimeout(tOther);
  });

  test("clears bot-window entries with timer=null (the indefinite-persist case)", () => {
    const timers = createTimers({ runBotsIfNeeded: async () => {} });
    timers.turnTimers.set("ROOM3", { turn: "seat2", phase: "discard", deadline: Date.now() + 1000, timer: null });
    timers.cleanupRoomTimers("ROOM3");
    assert.equal(timers.turnTimers.has("ROOM3"), false, "timer=null entry cleared");
  });
});

describe("F10.2 — reap wiring (registerGameSocket + sweepInactiveRooms)", () => {
  test("reap clears the room's timer maps and removes stale sockets from the adapter room", () => {
    const io = makeFakeIo();
    registerGameSocket(io);
    const ctx = __getCtxForTests();
    const socket = makeFakeSocket(io, "reap-sock-1");

    const { code, game } = createRoom("reap-sock-1", "Alice");
    socket.join(code); // socket sits in the adapter room
    // Arm entries in all three maps for this room, including a bot-window
    // style entry with timer=null (the case that used to persist forever).
    const t1 = setTimeout(() => {}, 10000); t1.unref?.();
    ctx.turnTimers.set(code, { turn: "seat1", phase: "draw", deadline: Date.now() + 1000, timer: null });
    ctx.flipFallbackTimers.set(code, t1);
    ctx.disconnectTimers.set(code, new Map([["seat1", t1]]));
    assert.ok(io._rooms.get(code)?.has("reap-sock-1"), "socket in adapter room before reap");

    game.lastActivity = Date.now() - 4 * 60 * 60 * 1000; // idle beyond the 3h TTL
    sweepInactiveRooms();

    assert.equal(getRoom(code), undefined, "room reaped");
    assert.equal(ctx.turnTimers.has(code), false, "turnTimers entry cleared on reap");
    assert.equal(ctx.flipFallbackTimers.has(code), false, "flipFallbackTimers entry cleared on reap");
    assert.equal(ctx.disconnectTimers.has(code), false, "disconnectTimers entry cleared on reap");
    assert.equal(io._rooms.has(code), false, "stale sockets left the adapter room on reap");
    assert.equal(socket.rooms.has(code), false, "socket no longer in the room");
  });

  test("no timer callback acts on a removed room (onTurnTimeout no-op)", async () => {
    const io = makeFakeIo();
    registerGameSocket(io);
    const ctx = __getCtxForTests();
    const { code, game } = createRoom("reap-sock-2", "Bob");
    game.lastActivity = Date.now() - 4 * 60 * 60 * 1000;
    sweepInactiveRooms();
    assert.equal(getRoom(code), undefined, "room reaped");
    const emittedBefore = io._emitted.length;
    await ctx.onTurnTimeout(io, code, "seat1");
    assert.equal(io._emitted.length, emittedBefore, "no game_state emitted for the removed room");
  });
});
