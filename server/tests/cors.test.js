// B9 (Fase 9, 2027-01-01) — CORS policy tests.
// Unit tests for the pure module (src/cors.js) + integration tests that spawn
// the real server (node src/server.js) with a controlled env and probe:
//   - Express HTTP (allowed → 200 + ACAO; denied → clean 403, not 500)
//   - OPTIONS preflight
//   - Socket.IO polling handshake (allowed → 200 + sid; denied → 403)
//   - WebSocket upgrade handshake (allowed → 101; denied → handshake REFUSED:
//     the ws library aborts the upgrade with 400 "Forbidden" — engine.io/ws
//     behavior; the security property is that the connection is never established)
// Scenarios use distinct ports so `node --test` can run files in parallel.
// WS probes close gracefully (socket.end()) — an abrupt TCP reset crashes the
// engine.io process (pre-existing engine.io/ws behavior, verified on HEAD too).
//
// Run: node --test tests/cors.test.js   (full suite: npm test)

import { test, describe, before, after } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import { spawn } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { parseConfiguredOrigins, createOriginChecker } from "../src/cors.js";

const SERVER_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const REAL_ORIGINS = "https://continental-game-mp.vercel.app,https://localhost,capacitor://localhost";
const ALLOWED = "https://continental-game-mp.vercel.app";
const EVIL = "https://evil.example";

// ---------- unit tests (pure module) ----------

describe("parseConfiguredOrigins", () => {
  test("unset/empty → null", () => {
    assert.equal(parseConfiguredOrigins(undefined), null);
    assert.equal(parseConfiguredOrigins(""), null);
    assert.equal(parseConfiguredOrigins("   "), null);
    assert.equal(parseConfiguredOrigins(",,,"), null);
  });

  test("single origin", () => {
    assert.deepEqual(parseConfiguredOrigins("https://a.example"), ["https://a.example"]);
  });

  test("comma-separated list with spaces (the real Render value)", () => {
    assert.deepEqual(parseConfiguredOrigins(REAL_ORIGINS), [
      "https://continental-game-mp.vercel.app",
      "https://localhost",
      "capacitor://localhost",
    ]);
  });
});

describe("createOriginChecker.isAllowed", () => {
  const allowlist = parseConfiguredOrigins(REAL_ORIGINS);

  test("no Origin header is always allowed (curl, health, server-to-server)", () => {
    for (const ctx of [
      { configuredOrigins: allowlist, isProduction: true },
      { configuredOrigins: null, isProduction: true },
      { configuredOrigins: null, isProduction: false },
    ]) {
      const c = createOriginChecker(ctx);
      assert.equal(c.isAllowed(undefined), true);
      assert.equal(c.isAllowed(""), true);
    }
  });

  test("allowlist wins regardless of NODE_ENV (Q9 B)", () => {
    for (const isProduction of [true, false]) {
      const c = createOriginChecker({ configuredOrigins: allowlist, isProduction });
      assert.equal(c.isAllowed("https://continental-game-mp.vercel.app"), true);
      assert.equal(c.isAllowed("https://localhost"), true);
      assert.equal(c.isAllowed("capacitor://localhost"), true);
      assert.equal(c.isAllowed(EVIL), false);
      assert.equal(c.isAllowed("http://localhost:5173"), false); // not in the list
      assert.equal(c.isAllowed("https://continental-game-mp.vercel.app.evil.example"), false);
    }
  });

  test("dev without CLIENT_ORIGIN: localhost/LAN only", () => {
    const c = createOriginChecker({ configuredOrigins: null, isProduction: false });
    assert.equal(c.isAllowed("http://localhost:5173"), true);
    assert.equal(c.isAllowed("http://127.0.0.1:5173"), true);
    assert.equal(c.isAllowed("http://192.168.1.20:5173"), true);
    assert.equal(c.isAllowed("http://10.0.0.5:3001"), true);
    assert.equal(c.isAllowed("http://172.16.0.9:5173"), true);
    assert.equal(c.isAllowed(EVIL), false);
    assert.equal(c.isAllowed("capacitor://localhost"), false); // not http(s)
    assert.equal(c.isAllowed("http://172.15.0.1:5173"), false); // outside 172.16–31
  });

  test("production WITHOUT CLIENT_ORIGIN is fail-closed (Q10 A)", () => {
    const c = createOriginChecker({ configuredOrigins: null, isProduction: true });
    assert.equal(c.isAllowed(ALLOWED), false);
    assert.equal(c.isAllowed("http://localhost:5173"), false);
    assert.equal(c.isAllowed(EVIL), false);
    assert.equal(c.isAllowed(undefined), true); // non-browser still allowed
  });
});

// ---------- integration helpers (real server, real handshakes) ----------

function startServer({ port, NODE_ENV = "", CLIENT_ORIGIN = "" }) {
  const child = spawn(process.execPath, ["src/server.js"], {
    cwd: SERVER_DIR,
    // Explicitly override both keys so the runner's env cannot leak in.
    env: { ...process.env, PORT: String(port), NODE_ENV, CLIENT_ORIGIN },
    stdio: ["ignore", "pipe", "pipe"],
  });
  let logs = "";
  child.stdout.on("data", (d) => { logs += d; });
  child.stderr.on("data", (d) => { logs += d; });
  const ready = new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("server start timeout. logs: " + logs)), 15000);
    timer.unref?.();
    child.stdout.on("data", (d) => {
      if (String(d).includes("server running on")) { clearTimeout(timer); resolve(); }
    });
    child.on("exit", (code) => { clearTimeout(timer); reject(new Error("server exited early: " + code + " logs: " + logs)); });
  });
  return { child, ready, getLogs: () => logs, port };
}

function stopServer(child) {
  return new Promise((resolve) => {
    if (child.exitCode !== null || child.signalCode) return resolve();
    const timer = setTimeout(() => { try { child.kill("SIGKILL"); } catch {} resolve(); }, 3000);
    timer.unref?.();
    child.once("exit", () => { clearTimeout(timer); resolve(); });
    child.kill("SIGTERM");
  });
}

function httpRequest(port, { method = "GET", path: p = "/api/rooms", origin, extraHeaders = {} }) {
  return new Promise((resolve, reject) => {
    const req = http.request(
      { host: "127.0.0.1", port, path: p, method, headers: { ...(origin ? { Origin: origin } : {}), ...extraHeaders } },
      (res) => {
        let body = "";
        res.on("data", (d) => { body += d; });
        res.on("end", () => { clearTimeout(timer); resolve({ status: res.statusCode, headers: res.headers, body }); });
      }
    );
    const timer = setTimeout(() => { req.destroy(); reject(new Error("http timeout")); }, 8000);
    timer.unref?.();
    req.on("error", (e) => { clearTimeout(timer); reject(e); });
    req.end();
  });
}

// Returns { status: 101 } when the upgrade succeeds; for a refused upgrade the
// ws library answers a normal HTTP response (400 "Forbidden" post-B9).
// The socket is closed GRACEFULLY (socket.end()) — an abrupt destroy() sends a
// TCP reset that crashes the engine.io process (pre-existing, see header).
function wsHandshake(port, origin) {
  return new Promise((resolve) => {
    let settled = false;
    let upgraded = false;
    const done = (v) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      if (upgraded) {
        try { req.socket.end(); } catch {}
        const t = setTimeout(() => { try { req.destroy(); } catch {} }, 200);
        t.unref?.();
      } else {
        try { req.destroy(); } catch {}
      }
      resolve(v);
    };
    const req = http.request({
      host: "127.0.0.1", port,
      path: "/socket.io/?EIO=4&transport=websocket",
      headers: {
        Connection: "Upgrade", Upgrade: "websocket",
        "Sec-WebSocket-Key": "dGhlIHNhbXBsZSBub25jZQ==", "Sec-WebSocket-Version": "13",
        ...(origin ? { Origin: origin } : {}),
      },
    });
    const timer = setTimeout(() => done({ status: "timeout" }), 8000);
    timer.unref?.();
    req.on("upgrade", () => {
      upgraded = true;
      // Late resets during teardown are expected (the server may RST a FIN
      // that carries no WS close frame) — swallow them so they cannot escape
      // as uncaughtException after the test ends.
      try { req.socket.on("error", () => {}); } catch {}
      try { req.socket.end(); } catch {}
      done({ status: 101 });
    });
    req.on("response", (res) => {
      let body = "";
      res.on("data", (d) => { body += d; });
      res.on("end", () => done({ status: res.statusCode, body }));
    });
    req.on("error", (e) => done({ error: e.message }));
    req.end();
  });
}

function pollingHandshake(port, origin) {
  return httpRequest(port, { path: "/socket.io/?EIO=4&transport=polling", origin });
}

// ---------- integration: production with the real CLIENT_ORIGIN allowlist ----------

describe("integration: production with the real CLIENT_ORIGIN allowlist", () => {
  const PORT = 4311;
  let s;
  before(async () => { s = startServer({ port: PORT, NODE_ENV: "production", CLIENT_ORIGIN: REAL_ORIGINS }); await s.ready; });
  after(() => stopServer(s.child));

  test("health without Origin → 200", async () => {
    const r = await httpRequest(PORT, { path: "/health" });
    assert.equal(r.status, 200);
    assert.deepEqual(JSON.parse(r.body), { ok: true });
  });

  test("allowed origin → 200 + Access-Control-Allow-Origin echoes the origin", async () => {
    const r = await httpRequest(PORT, { origin: ALLOWED });
    assert.equal(r.status, 200);
    assert.equal(r.headers["access-control-allow-origin"], ALLOWED);
  });

  test("each allowlist entry is accepted (vercel, https://localhost, capacitor)", async () => {
    for (const o of ["https://continental-game-mp.vercel.app", "https://localhost", "capacitor://localhost"]) {
      const r = await httpRequest(PORT, { origin: o });
      assert.equal(r.status, 200, `origin ${o} should be allowed`);
    }
  });

  test("denied origin → clean 403 JSON (not 500)", async () => {
    const r = await httpRequest(PORT, { origin: EVIL });
    assert.equal(r.status, 403);
    const body = JSON.parse(r.body);
    assert.equal(body.ok, false);
    assert.equal(body.error, "CORS blocked origin");
    assert.equal(r.headers["access-control-allow-origin"], undefined);
  });

  test("origin not in the list (http://localhost:5173) → 403 in production", async () => {
    const r = await httpRequest(PORT, { origin: "http://localhost:5173" });
    assert.equal(r.status, 403);
  });

  test("OPTIONS preflight: allowed → 2xx with ACAO; denied → 403", async () => {
    const ok = await httpRequest(PORT, { method: "OPTIONS", origin: ALLOWED, extraHeaders: { "Access-Control-Request-Method": "GET" } });
    assert.ok(ok.status === 200 || ok.status === 204, `preflight allowed status ${ok.status}`);
    assert.equal(ok.headers["access-control-allow-origin"], ALLOWED);
    const bad = await httpRequest(PORT, { method: "OPTIONS", origin: EVIL, extraHeaders: { "Access-Control-Request-Method": "GET" } });
    assert.equal(bad.status, 403);
  });

  test("Socket.IO polling handshake: allowed → 200 + sid; denied → 403", async () => {
    const ok = await pollingHandshake(PORT, ALLOWED);
    assert.equal(ok.status, 200);
    assert.match(ok.body, /"sid"/);
    const bad = await pollingHandshake(PORT, EVIL);
    assert.equal(bad.status, 403);
    assert.match(bad.body, /forbidden/i);
  });

  test("WebSocket upgrade: allowed → 101; denied → handshake refused (400 Forbidden, ws library)", async () => {
    const ok = await wsHandshake(PORT, ALLOWED);
    assert.equal(ok.status, 101);
    const bad = await wsHandshake(PORT, EVIL);
    // The ws library aborts a denied upgrade with 400 "Forbidden" (engine.io
    // maps allowRequest denial to FORBIDDEN for polling but the ws upgrade
    // abort path uses 400). The security property: no connection is established.
    assert.equal(bad.status, 400);
    assert.match(bad.body || "", /forbidden/i);
  });

  test("WebSocket upgrade without Origin (non-browser) → allowed", async () => {
    const r = await wsHandshake(PORT, undefined);
    assert.equal(r.status, 101);
  });
});

// ---------- integration: production WITHOUT CLIENT_ORIGIN → fail-closed ----------

describe("integration: production WITHOUT CLIENT_ORIGIN is fail-closed (Q10 A)", () => {
  const PORT = 4312;
  let s;
  before(async () => { s = startServer({ port: PORT, NODE_ENV: "production", CLIENT_ORIGIN: "" }); await s.ready; });
  after(() => stopServer(s.child));

  test("startup logs the fail-closed warning", () => {
    assert.match(s.getLogs(), /fail-closed/i);
  });

  test("browser origin (even the real frontend) → 403", async () => {
    const r = await httpRequest(PORT, { origin: ALLOWED });
    assert.equal(r.status, 403);
  });

  test("no Origin → 200 (health/checks keep working)", async () => {
    const r = await httpRequest(PORT, { path: "/health" });
    assert.equal(r.status, 200);
  });

  test("polling → 403 and WebSocket upgrade refused when Origin is present", async () => {
    assert.equal((await pollingHandshake(PORT, ALLOWED)).status, 403);
    const ws = await wsHandshake(PORT, ALLOWED);
    assert.equal(ws.status, 400);
    assert.match(ws.body || "", /forbidden/i);
  });
});

// ---------- integration: dev without CLIENT_ORIGIN ----------

describe("integration: dev without CLIENT_ORIGIN (localhost/LAN only)", () => {
  const PORT = 4313;
  let s;
  before(async () => { s = startServer({ port: PORT, NODE_ENV: "", CLIENT_ORIGIN: "" }); await s.ready; });
  after(() => stopServer(s.child));

  test("localhost origin → 200 + ACAO", async () => {
    const r = await httpRequest(PORT, { origin: "http://localhost:5173" });
    assert.equal(r.status, 200);
    assert.equal(r.headers["access-control-allow-origin"], "http://localhost:5173");
  });

  test("LAN origin → 200", async () => {
    const r = await httpRequest(PORT, { origin: "http://192.168.1.20:5173" });
    assert.equal(r.status, 200);
  });

  test("evil origin → clean 403 (was 500 before B9)", async () => {
    const r = await httpRequest(PORT, { origin: EVIL });
    assert.equal(r.status, 403);
  });

  test("polling + WS: localhost allowed, evil refused", async () => {
    assert.equal((await pollingHandshake(PORT, "http://localhost:5173")).status, 200);
    assert.equal((await wsHandshake(PORT, "http://localhost:5173")).status, 101);
    assert.equal((await pollingHandshake(PORT, EVIL)).status, 403);
    const ws = await wsHandshake(PORT, EVIL);
    assert.equal(ws.status, 400);
    assert.match(ws.body || "", /forbidden/i);
  });
});

// ---------- integration: allowlist set + NODE_ENV unset (real Render config today) ----------

describe("integration: allowlist set + NODE_ENV unset (the real Render config today, Q9 B)", () => {
  const PORT = 4314;
  let s;
  before(async () => { s = startServer({ port: PORT, NODE_ENV: "", CLIENT_ORIGIN: REAL_ORIGINS }); await s.ready; });
  after(() => stopServer(s.child));

  test("strict allowlist still enforced without NODE_ENV (HTTP + polling + WS)", async () => {
    assert.equal((await httpRequest(PORT, { origin: ALLOWED })).status, 200);
    assert.equal((await httpRequest(PORT, { origin: EVIL })).status, 403);
    assert.equal((await pollingHandshake(PORT, EVIL)).status, 403);
    const bad = await wsHandshake(PORT, EVIL);
    assert.equal(bad.status, 400);
    assert.match(bad.body || "", /forbidden/i);
    assert.equal((await wsHandshake(PORT, ALLOWED)).status, 101);
  });
});
