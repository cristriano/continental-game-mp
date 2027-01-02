// Minimal fake Socket.IO harness for testing gameSocket handlers without a
// network. This is a helper module, not a test file (no tests inside).

export function makeFakeIo() {
  const rooms = new Map(); // roomCode -> Set(socketId)
  const socketsById = new Map(); // socketId -> fake socket (for socketsLeave)
  const connectionHandlers = [];
  const emitted = []; // { socketId, event, payload }
  const io = {
    sockets: { adapter: { rooms: { get: (code) => rooms.get(code) } } },
    on(event, fn) { if (event === "connection") connectionHandlers.push(fn); },
    to(socketId) {
      return { emit: (event, payload) => emitted.push({ socketId, event, payload }) };
    },
    // F10.2: minimal io.in(code).socketsLeave(code) — mirrors the real
    // Socket.IO broadcast operator used by the reap hook.
    in(code) {
      return {
        socketsLeave(c) {
          const set = rooms.get(c);
          if (!set) return;
          for (const id of [...set]) {
            const s = socketsById.get(id);
            if (s) s.leave(c);
          }
          rooms.delete(c);
        },
      };
    },
    _rooms: rooms,
    _emitted: emitted,
    _connect(socket) {
      socketsById.set(socket.id, socket);
      for (const fn of connectionHandlers) fn(socket);
    },
  };
  return io;
}

let ipCounter = 0;

export function makeFakeSocket(io, id, { ip } = {}) {
  const handlers = new Map();
  // B1/B2: rate limits are keyed by client IP. Each fake socket gets a unique
  // IP by default (so tests stay isolated); pass { ip } to share a bucket
  // deliberately (e.g. to test per-IP rate limiting across sockets).
  const socketIp = ip || `10.77.0.${++ipCounter}`;
  const socket = {
    id,
    handshake: {
      address: socketIp,
      headers: { "x-forwarded-for": socketIp },
    },
    rooms: new Set([id]),
    on(event, fn) { handlers.set(event, fn); },
    join(code) {
      socket.rooms.add(code);
      let set = io._rooms.get(code);
      if (!set) { set = new Set(); io._rooms.set(code, set); }
      set.add(id);
    },
    leave(code) {
      socket.rooms.delete(code);
      const set = io._rooms.get(code);
      if (set) set.delete(id);
    },
    _handlers: handlers,
  };
  io._connect(socket);
  return socket;
}

// Invokes an ack-style socket event handler and resolves with the ack result.
// Waits for the handler's returned promise too, so async handlers (action,
// start_game) are fully done — including bot runs — when this resolves.
export async function emitEvent(socket, event, payload = {}) {
  const fn = socket._handlers.get(event);
  if (!fn) throw new Error(`no handler registered for event ${event}`);
  let ackResult;
  let ackResolve;
  const ackPromise = new Promise((r) => { ackResolve = r; });
  // Guard against a handler that never acks: fail the test instead of hanging.
  let timer;
  const ackTimeout = new Promise((_, rej) => {
    timer = setTimeout(() => rej(new Error(`ack timeout waiting for ${event}`)), 10000);
    timer.unref?.();
  });
  const ret = fn(payload, (res) => { ackResult = res; ackResolve(res); });
  try {
    await Promise.all([Promise.resolve(ret).catch(() => {}), Promise.race([ackPromise, ackTimeout])]);
  } finally {
    clearTimeout(timer);
  }
  return ackResult;
}

// Fires a handler that takes no ack (e.g. disconnect) and awaits its promise.
export async function fireEvent(socket, event, payload = {}) {
  const fn = socket._handlers.get(event);
  if (!fn) throw new Error(`no handler registered for event ${event}`);
  await Promise.resolve(fn(payload)).catch(() => {});
}

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Polls until cond() is truthy or the timeout elapses. Returns the last value.
export async function waitFor(cond, { timeoutMs = 3000, intervalMs = 15 } = {}) {
  const start = Date.now();
  let last;
  while (Date.now() - start < timeoutMs) {
    last = cond();
    if (last) return last;
    await sleep(intervalMs);
  }
  return last;
}
