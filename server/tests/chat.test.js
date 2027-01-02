// F10.11 (Fase 10, approved design) — chat functional tests.
// Rate limit is raised via env for this process (like gameSocketContraTimers
// isolates CONTRA_DECISION_MS) so the cap-50 test can send 55 messages; the
// rate-limit behavior itself is tested in chatRateLimit.test.js.

process.env.RATE_LIMIT_CHAT_PER_10S = "1000";

import { test, describe } from "node:test";
import assert from "node:assert/strict";

import { makeFakeIo, makeFakeSocket, emitEvent, fireEvent } from "./helpers/mockIo.js";

const { registerGameSocket, setFlipGateForTests } = await import("../src/socket/gameSocket.js");
setFlipGateForTests(false);
const { getRoom, sweepInactiveRooms } = await import("../src/rooms/roomManager.js");
const { publicGameStateFor } = await import("../src/engine/gameEngine.js");
const { appendChatMessage } = await import("../src/socket/chat.js");

let sockCounter = 0;
function setup() {
  const io = makeFakeIo();
  registerGameSocket(io);
  const newSocket = () => makeFakeSocket(io, `chat-sock-${++sockCounter}`);
  return { io, newSocket };
}

async function seatedRoom(newSocket, name = "Ana") {
  const host = newSocket();
  const created = await emitEvent(host, "create_room", { name });
  assert.equal(created.ok, true, `create_room failed: ${created.error}`);
  return { host, code: created.code, seatId: created.seatId };
}

describe("F10.11 — chat_send (functional)", () => {
  test("seated human sends; seated peers receive chat_message; text trimmed; seq monotonic", async () => {
    const { io, newSocket } = setup();
    const { host, code, seatId } = await seatedRoom(newSocket);
    const guest = newSocket();
    const joined = await emitEvent(guest, "join_room", { code, name: "Bruno" });
    assert.equal(joined.ok, true);

    const res = await emitEvent(host, "chat_send", { code, text: "  Olá a todos  " });
    assert.equal(res.ok, true, `chat_send failed: ${res.error}`);
    assert.equal(res.seq, 1);

    const game = getRoom(code);
    assert.equal(game.chatSeq, 1);
    assert.equal(game.chatMessages.length, 1);
    assert.equal(game.chatMessages[0].text, "Olá a todos", "text is trimmed");
    assert.equal(game.chatMessages[0].authorName, "Ana");
    assert.equal(game.chatMessages[0].authorSeatId, seatId);
    assert.equal(typeof game.chatMessages[0].at, "number", "server timestamp present");

    // Both seated humans (sender included) received the broadcast.
    const chatEmits = io._emitted.filter((e) => e.event === "chat_message");
    assert.equal(chatEmits.length, 2, "emitted to both seated humans");
    assert.deepEqual(new Set(chatEmits.map((e) => e.socketId)), new Set([host.id, guest.id]));
    assert.equal(chatEmits[0].payload.seq, 1);
    assert.equal(chatEmits[0].payload.text, "Olá a todos");

    const res2 = await emitEvent(guest, "chat_send", { code, text: "Segunda" });
    assert.equal(res2.ok, true);
    assert.equal(res2.seq, 2, "seq is monotonic per room");
    assert.equal(getRoom(code).chatMessages.length, 2);
  });

  test("spectator is blocked from sending", async () => {
    const { newSocket } = setup();
    const { code } = await seatedRoom(newSocket);
    const spec = newSocket();
    const s = await emitEvent(spec, "spectate_room", { code });
    assert.equal(s.ok, true);
    const res = await emitEvent(spec, "chat_send", { code, text: "olá" });
    assert.equal(res.ok, false);
    assert.equal(res.code, "SPECTATOR_BLOCKED");
    assert.equal(getRoom(code).chatMessages.length, 0, "nothing stored");
  });

  test("seat-less socket is blocked (never joined)", async () => {
    const { newSocket } = setup();
    const { code } = await seatedRoom(newSocket);
    const stranger = newSocket();
    const res = await emitEvent(stranger, "chat_send", { code, text: "olá" });
    assert.equal(res.ok, false);
    assert.equal(res.code, "NOT_IN_ROOM");
  });

  test("isolation: a socket seated in room A cannot send to room B; no cross-room emit", async () => {
    const { io, newSocket } = setup();
    const hostA = newSocket();
    const createdA = await emitEvent(hostA, "create_room", { name: "Ana" });
    const hostB = newSocket();
    const createdB = await emitEvent(hostB, "create_room", { name: "Bia" });
    assert.equal(createdA.ok, true);
    assert.equal(createdB.ok, true);

    const res = await emitEvent(hostA, "chat_send", { code: createdB.code, text: "intromissão" });
    assert.equal(res.ok, false);
    assert.equal(res.code, "NOT_IN_ROOM", "hostA has no seat in room B");

    const okRes = await emitEvent(hostA, "chat_send", { code: createdA.code, text: "só na sala A" });
    assert.equal(okRes.ok, true);
    const chatEmits = io._emitted.filter((e) => e.event === "chat_message");
    assert.equal(chatEmits.length, 1, "only room A's seated human received it");
    assert.equal(chatEmits[0].socketId, hostA.id);
    assert.notEqual(chatEmits[0].socketId, hostB.id, "room B's host never received room A's message");
  });

  test("validation: empty, whitespace, too long, non-string rejected; Unicode and HTML-like stored as plain text", async () => {
    const { newSocket } = setup();
    const { host, code } = await seatedRoom(newSocket);

    for (const bad of ["", "   ", 123, null, "x".repeat(201)]) {
      const res = await emitEvent(host, "chat_send", { code, text: bad });
      assert.equal(res.ok, false, `expected rejection for ${JSON.stringify(bad).slice(0, 30)}`);
      assert.equal(res.code, "INVALID_PAYLOAD");
    }
    assert.equal(getRoom(code).chatMessages.length, 0, "nothing stored from invalid payloads");

    const uni = await emitEvent(host, "chat_send", { code, text: "Açúcar, coração, ação — çãõ é" });
    assert.equal(uni.ok, true, "Unicode accepted");
    const html = await emitEvent(host, "chat_send", { code, text: "<b>negrito</b><img src=x onerror=alert(1)>" });
    assert.equal(html.ok, true, "HTML-like text accepted as plain text");
    const stored = getRoom(code).chatMessages;
    assert.equal(stored[1].text, "<b>negrito</b><img src=x onerror=alert(1)>", "stored verbatim — rendered as text client-side");
  });

  test("cap 50: oldest messages are dropped, seq keeps growing", async () => {
    const { newSocket } = setup();
    const { host, code } = await seatedRoom(newSocket);
    for (let i = 1; i <= 55; i++) {
      const res = await emitEvent(host, "chat_send", { code, text: `msg ${i}` });
      assert.equal(res.ok, true, `message ${i} failed: ${res.error}`);
      assert.equal(res.seq, i);
    }
    const game = getRoom(code);
    assert.equal(game.chatSeq, 55);
    assert.equal(game.chatMessages.length, 50, "capped at CHAT_LIMITS.CAP");
    assert.equal(game.chatMessages[0].seq, 6, "oldest five dropped");
    assert.equal(game.chatMessages[49].seq, 55);
    assert.equal(game.chatMessages[0].text, "msg 6");
  });

  test("DTO: chat fields only for seated viewers (viewer-gated like inviteToken)", async () => {
    const { newSocket } = setup();
    const { host, code, seatId } = await seatedRoom(newSocket);
    await emitEvent(host, "chat_send", { code, text: "histórico" });
    const game = getRoom(code);

    const seatedDto = publicGameStateFor(game, host.id);
    assert.equal(seatedDto.chatSeq, 1);
    assert.equal(seatedDto.chatMessages.length, 1);
    assert.equal(seatedDto.chatMessages[0].text, "histórico");

    const spectatorDto = publicGameStateFor(game, "spec-sock", { spectator: true });
    assert.equal(spectatorDto.chatSeq, undefined, "spectators never receive chat");
    assert.equal(spectatorDto.chatMessages, undefined);

    const strangerDto = publicGameStateFor(game, "stranger-sock");
    assert.equal(strangerDto.chatSeq, undefined, "seat-less sockets never receive chat");
    assert.equal(strangerDto.chatMessages, undefined);
    assert.equal(seatedDto.viewerSeatId, seatId);
  });

  test("reconnect/reload receives the ephemeral history via the DTO", async () => {
    const { newSocket } = setup();
    const { host, code, seatId } = await seatedRoom(newSocket);
    await emitEvent(host, "chat_send", { code, text: "primeira" });
    await emitEvent(host, "chat_send", { code, text: "segunda" });
    // Simulate a reload: the OLD socket disconnects first (the anti-hijack
    // guard correctly rejects a reconnect while the old socket still holds
    // the seat), then a NEW socket reconnects with the saved seatToken.
    await fireEvent(host, "disconnect");
    const game = getRoom(code);
    const seat = game.players.find((p) => p.id === seatId);
    const fresh = newSocket();
    const rec = await emitEvent(fresh, "reconnect_room", { code, seatId, seatToken: seat.seatToken });
    assert.equal(rec.ok, true, `reconnect failed: ${rec.error}`);
    const dto = publicGameStateFor(game, fresh.id);
    assert.equal(dto.chatMessages.length, 2, "history travels with the state on reconnect");
    assert.equal(dto.chatMessages[1].text, "segunda");
  });

  test("reap: chat state dies with the room (no separate cleanup needed)", async () => {
    const { newSocket } = setup();
    const { host, code } = await seatedRoom(newSocket);
    await emitEvent(host, "chat_send", { code, text: "efémera" });
    const game = getRoom(code);
    assert.equal(game.chatMessages.length, 1);
    game.lastActivity = Date.now() - 4 * 60 * 60 * 1000; // beyond the 3h TTL
    sweepInactiveRooms();
    assert.equal(getRoom(code), undefined, "room reaped — chat state gone with it");
  });

  test("appendChatMessage caps defensively even when called directly", () => {
    const game = { chatSeq: 0, chatMessages: [], players: [] };
    const seat = { id: "seat1", name: "Ana" };
    for (let i = 0; i < 60; i++) appendChatMessage(game, seat, `m${i}`);
    assert.equal(game.chatSeq, 60);
    assert.equal(game.chatMessages.length, 50);
    assert.equal(game.chatMessages[0].seq, 11);
  });
});
