// E10 — startCleanup registry tests.
// Verifies: registration dedupe, idempotent start (no duplicate timers),
// late registration, stop, and that the real module tasks (room sweep,
// rate-bucket cleanup) are registered with the right intervals. Also covers
// the room sweep behavior itself (exported for tests).

import { test, describe, after } from "node:test";
import assert from "node:assert/strict";

import {
  registerCleanupTask, startCleanup, stopCleanup, cleanupStatus,
} from "../src/cleanup.js";
import { createRoom, getRoom, sweepInactiveRooms, initRoomManagerModules } from "../src/rooms/roomManager.js";
// E7 (Fase 6) + F10.2 (Fase 10, approved): imports sem side effects — os
// registos de cleanup (rate-buckets e room-sweep) fazem-se por init explicita,
// nao no import do modulo.
const { initGameSocketModules } = await import("../src/socket/gameSocket.js");
initGameSocketModules();
initRoomManagerModules();

const sleep = (ms) => new Promise(r => setTimeout(r, ms));

after(() => {
  stopCleanup();
});

describe("E10 — cleanup registry", () => {
  test("modules register their tasks with the expected intervals", () => {
    const status = cleanupStatus();
    const roomSweep = status.find(t => t.name === "room-sweep");
    const rateBuckets = status.find(t => t.name === "rate-bucket-cleanup");
    assert.ok(roomSweep, "roomManager registered room-sweep");
    assert.equal(roomSweep.intervalMs, 15 * 60 * 1000);
    assert.ok(rateBuckets, "gameSocket registered rate-bucket-cleanup");
    assert.equal(rateBuckets.intervalMs, 60 * 1000);
    assert.equal(roomSweep.running, false, "not started until startCleanup is called");
  });

  test("startCleanup is idempotent: repeated calls create exactly one timer per task", () => {
    const realSetInterval = global.setInterval;
    let intervalCalls = 0;
    global.setInterval = (...args) => { intervalCalls++; return realSetInterval(...args); };
    try {
      const before = cleanupStatus().length;
      startCleanup();
      startCleanup();
      startCleanup();
      assert.equal(intervalCalls, before, "one setInterval call per registered task, no duplicates");
      const status = cleanupStatus();
      assert.ok(status.every(t => t.running), "all tasks running after start");
    } finally {
      global.setInterval = realSetInterval;
      stopCleanup();
    }
  });

  test("registered tasks actually fire on their interval and stop cleanly", async () => {
    let count = 0;
    registerCleanupTask("test-counter", () => { count++; }, 20);
    // Duplicate registration is deduped.
    registerCleanupTask("test-counter", () => { count += 100; }, 20);
    assert.equal(cleanupStatus().filter(t => t.name === "test-counter").length, 1);

    startCleanup();
    await sleep(150); // generous window for a 20ms interval, tolerant of loaded machines
    const afterStart = count;
    assert.ok(afterStart >= 2, `task fired repeatedly (count=${afterStart})`);
    assert.ok(afterStart < 30, "deduped registration did not double-fire");

    stopCleanup();
    const frozen = count;
    await sleep(80);
    assert.equal(count, frozen, "no firings after stopCleanup");
  });

  test("registering a task after start arms it immediately", async () => {
    startCleanup();
    try {
      let count = 0;
      registerCleanupTask("late-task", () => { count++; }, 20);
      const status = cleanupStatus().find(t => t.name === "late-task");
      assert.equal(status.running, true, "late task armed immediately");
      await sleep(100);
      assert.ok(count >= 1, "late task fires");
    } finally {
      stopCleanup();
    }
  });
});

describe("E10 — room sweep behavior (sweepInactiveRooms)", () => {
  const HOUR = 60 * 60 * 1000;

  test("reaps rooms idle beyond the 3h TTL even with connected humans", () => {
    const { code, game } = createRoom("sweep-sock-1", "A");
    game.lastActivity = Date.now() - 4 * HOUR;
    sweepInactiveRooms();
    assert.equal(getRoom(code), undefined, "room reaped");
  });

  test("keeps recently active rooms with connected humans", () => {
    const { code, game } = createRoom("sweep-sock-2", "A");
    game.lastActivity = Date.now() - 1 * HOUR; // idle 1h < 3h TTL
    sweepInactiveRooms();
    assert.ok(getRoom(code), "room kept");
  });

  test("reaps empty rooms (no connected humans) idle beyond 30min, keeps fresher ones", () => {
    const old = createRoom("sweep-sock-3", "A");
    // Disconnect the only human so the room counts as empty.
    old.game.players.find(p => p.type === "human").connected = false;
    old.game.lastActivity = Date.now() - 45 * 60 * 1000; // 45min idle, empty
    const fresh = createRoom("sweep-sock-4", "B");
    fresh.game.players.find(p => p.type === "human").connected = false;
    fresh.game.lastActivity = Date.now() - 10 * 60 * 1000; // 10min idle, empty

    sweepInactiveRooms();
    assert.equal(getRoom(old.code), undefined, "stale empty room reaped");
    assert.ok(getRoom(fresh.code), "fresh empty room kept");
  });
});
