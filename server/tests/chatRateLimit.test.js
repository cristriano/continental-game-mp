// F10.11 — chat rate limit tests. Runs in its OWN process (like
// gameSocketContraTimers.test.js isolates CONTRA_DECISION_MS) because RL_CHAT
// is read from env at module import. Default value (10 per 10 s) is tested
// here by leaving the env unset; the bucket window is 10 s, so only the
// rejection and per-IP isolation are asserted (no waiting for window reset).

import { test, describe } from "node:test";
import assert from "node:assert/strict";

import { makeFakeIo, makeFakeSocket, emitEvent } from "./helpers/mockIo.js";

const { registerGameSocket, setFlipGateForTests } = await import("../src/socket/gameSocket.js");
setFlipGateForTests(false);
const { RL_CHAT } = await import("../src/socket/chat.js");
const { getRoom } = await import("../src/rooms/roomManager.js");

let sockCounter = 0;
function setup() {
  const io = makeFakeIo();
  registerGameSocket(io);
  const newSocket = (ip) => makeFakeSocket(io, `chat-rl-${++sockCounter}`, ip ? { ip } : undefined);
  return { io, newSocket };
}

describe("F10.11 — chat rate limit", () => {
  test("default is 10 messages per 10 s per IP", () => {
    assert.equal(RL_CHAT, 10, "RATE_LIMIT_CHAT_PER_10S unset → default 10");
  });

  test("11th message within the window from the same IP is rejected; other IPs unaffected", async () => {
    const { newSocket } = setup();
    const abuser = newSocket("203.0.113.10");
    const created = await emitEvent(abuser, "create_room", { name: "Ana" });
    assert.equal(created.ok, true);
    const code = created.code;

    for (let i = 1; i <= 10; i++) {
      const res = await emitEvent(abuser, "chat_send", { code, text: `msg ${i}` });
      assert.equal(res.ok, true, `message ${i} should pass: ${res.error}`);
    }
    const blocked = await emitEvent(abuser, "chat_send", { code, text: "msg 11" });
    assert.equal(blocked.ok, false, "11th message in the window is rejected");
    assert.equal(blocked.code, "RATE_LIMITED");
    assert.equal(getRoom(code).chatMessages.length, 10, "rejected message not stored");

    // A different IP (different player) is not affected by the abuser's bucket.
    const other = newSocket("203.0.113.11");
    const joined = await emitEvent(other, "join_room", { code, name: "Bruno" });
    assert.equal(joined.ok, true);
    const res = await emitEvent(other, "chat_send", { code, text: "eu consigo" });
    assert.equal(res.ok, true, "other IP has its own bucket");
  });

  test("rejected attempts do not store messages and do not emit", async () => {
    const { io, newSocket } = setup();
    const abuser = newSocket("203.0.113.20");
    const created = await emitEvent(abuser, "create_room", { name: "Ana" });
    const code = created.code;
    for (let i = 1; i <= 10; i++) await emitEvent(abuser, "chat_send", { code, text: `m${i}` });
    const emitsBefore = io._emitted.filter((e) => e.event === "chat_message").length;
    const blocked = await emitEvent(abuser, "chat_send", { code, text: "spam" });
    assert.equal(blocked.ok, false);
    const emitsAfter = io._emitted.filter((e) => e.event === "chat_message").length;
    assert.equal(emitsAfter, emitsBefore, "no chat_message emitted for the rejected send");
  });
});
