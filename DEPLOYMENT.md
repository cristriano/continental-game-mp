# Deployment Guide

This is a monorepo with three parts:

```
client/   React + Vite frontend (deployed to Vercel)
server/   Node + Socket.IO backend (deployed to Render)
shared/   Game constants and rules imported by BOTH sides
```

Because `shared/` lives at the repo root, both providers must be configured
to include files outside the service root directory. **Without these settings
the builds fail with "module not found" on the shared imports.**

## Frontend: Vercel

1. Push this project to GitHub.
2. Go to Vercel and import the repo.
3. Set **Root Directory** to `client`.
4. In **Project Settings → Build & Deployment**, enable:
   **"Include source files outside of the Root Directory in the Build Step"**
   (required so the build can read `../shared/`).
5. Add environment variable:

```txt
VITE_SERVER_URL=https://YOUR-RENDER-SERVER.onrender.com
```

6. Deploy. Build command is `npm run build` (runs inside `client/`).

## Backend: Render

1. Go to Render → New Web Service → select the GitHub repo.
2. Leave **Root Directory** EMPTY (the repo root — do NOT use `server`).
   The whole repo must be cloned so `shared/` is available.
3. Build command:

```bash
cd server && npm install
```

4. Start command:

```bash
cd server && npm start
```

5. Add environment variables:

```txt
NODE_ENV=production
CLIENT_ORIGIN=https://YOUR-VERCEL-APP.vercel.app
```

`CLIENT_ORIGIN` is the CORS allowlist. With it set, only your frontend origin
can connect. **Current code:** requests without `Origin` are allowed; development
uses the localhost/LAN regex; production without `CLIENT_ORIGIN` logs a warning
and allows the origin (the deliberate degrade-don't-break fallback).

**Validated final security scope, not yet active:** B9 makes CORS fail-closed in
Phase 9 only. Q18 B records `https://continental-game-mp.vercel.app` as the
single presumed origin, assumes there is no custom domain, and requires final
confirmation before deploy; it does not confirm the actual Render values.
Confirm `NODE_ENV=production` and the exact `CLIENT_ORIGIN` in Render during
the env-first preflight. Activate B9 in the same release window and keep health
checks without an `Origin` header allowed. Change the production missing-env
fallback and add HTTP, polling and WebSocket tests; setting the variable alone
does not close that code path. Socket.IO's `cors` option does not guarantee
WebSocket handshake validation, so Q19 A requires evaluating `allowRequest`
and, if necessary, `io.use` with the same allowlist. Q20 A approves a clean 403,
extracting `corsOrigin` into a testable module and adding `cors.test.js`.
The current wrong-origin probe returned 500; the clean 403 is approved scope,
not an implemented change. Do not enable fail-closed CORS in Phase 1.

Read-only production probe on 2026-12-31: `/health` with Origin
`https://continental-game-mp.vercel.app` returned 200 with the matching CORS
header; `https://example.invalid` returned 500. This suggests an HTTP allowlist
is already configured, but it does not prove the Render env value or the
Socket.IO behavior; confirm both before the B9 deploy.

6. Deploy.

## Local development

```bash
# Terminal 1 — backend (port 3001)
cd server && npm install && npm run dev

# Terminal 2 — frontend (Vite, usually :5173)
cd client && npm install && npm run dev

# Engine tests (302 tests after the approved Fase 8 cleanup; node:test)
cd server && npm test

# Client production build
cd client && npm run build
```

The baseline before Fase 8 was **306 passed / 0 failed** (2026-12-31). After
the four approved popup-only test removals and the C7 test-process split, the
Fase 8 suite is **302 passed / 0 failed** (78 suites). `F6_SOAK_GAMES=100
node --test tests/simulation.test.js` passed **7/7** before and after the
cleanup: 100 games, 700 rounds, 110,046 steps, 12 cycle-guard endings and 0
stalls. The client build passed with 78 modules. The current `pwa-test.cjs`
has **20/20 checks**; the older 18-check handoff count was stale.

The latest post-hotfix verification also passed **302/302**, the 78-module
build, flows, home, flip gate and PWA 20/20. Production read-only checks passed:
Render `/health` 200, `/api/rooms` 200 with no rooms created, Socket.IO connected
without page errors, and production PWA 20/20. Update these counts as suites are
added; do not present the historical soak as rerun after every hotfix.

Current production assets after the final deploy: `index-CkKVWsjA.js` and
`index-PNEeg89d.css`. The deployed CSS has the same SHA-256 as the validated
local build. A local JS hash can differ because `VITE_SERVER_URL` is applied at
build time; verify deployed content and behavior rather than expecting identical
hashes across environments. The Fase 8 deploy and the subsequent reconnect and
joker hotfixes have been made and verified.

The Vite dev server allows imports from `../shared` via `client/vite.config.js`
(`server.fs.allow`). A game requires all 4 seats filled — add bots for empty seats.

## Current PWA state

D8 was reverted in `a3ec7c7`: `client/public/offline.html` was deleted and
`sw.js` returned to cache-first only for `/assets/`, without navigation
interception. `offline.html` returns 404 in production. The current PWA test has
20 checks (verified against the final local build and again in production after
the final deploy), including guards against navigation interception and any
reference to `offline.html`; the older 18-check handoff count was stale. Do not reintroduce offline fallback or SW
versioning without a new explicit decision.

## Important note

Render free tier sleeps after inactivity. The first request after sleeping may
take 30-60 seconds, and in-memory rooms are lost when the instance sleeps.

## Implementation handoff and final release sequence

See `IMPLEMENTATION_PLAN.md` for the approved 10-phase plan. Phases 0–8 are
completed and pushed; HEAD is `29a9177`, including the reconnect and joker
hotfixes. `NEXT_SESSION_PROMPT.md` is now marked as the historical Phase 8
prompt. Phase 9 scope was validated on 2027-01-01, but implementation has not
started or been authorized; its final prompt requires a separate explicit instruction.

`window.__socket` is currently exposed unconditionally in
`client/src/socket.js:29`. B7 makes it development-only in Phase 9, but only
after the user validates the script matrix and the required migrations are
completed. The read-only inventory for this review found **146 `.cjs` scripts,
42 containing `window.__socket`** in `D:/Pessoal/tools/browser`. Repeat the
inventory in Phase 9 before changing B7; Q16 A does not authorize migration yet.

The review also found 19 scripts using `.onevent` state injection, 16 using
direct `.emit`, and 15 using `.on` listeners (file/substring counts; categories
overlap). Three scripts reference production URLs explicitly. The perimeter is
top-level `.cjs` only: four `.mjs` files have no hits and backup/artefact
directories are outside the count. Four scripts use a socket alias and need
manual review. Q17 A keeps state injection explicitly in `vite dev`; production
tests must use UI/DOM or their own Socket.IO client, never another production
global. Q16 A requires a matrix for the 42 scripts and a proposed disposition
for each of the 27 historical scripts, validated by the user before any
migration; it does not authorize migration yet.

Final release order (scope validated on 2027-01-01; implementation and deploy
still require separate explicit authorization):

1. Recount and classify every `window.__socket` E2E script and present the
   matrix plus the proposed disposition of the 27 historical scripts. Migrate
   only after the user validates that matrix; verify every migrated or explicitly
   excluded script without weakening assertions.
2. Activate B7 development-only and verify both development and production
   bundles; the public bundle must not contain the debug handle. `DEV` is false
   in `vite preview`, so handle-dependent local scripts must use `vite dev` or
   be migrated. Prove the gate with `dist/assets` grep, runtime `undefined` in
   production and a positive `vite dev` control.
3. During the env-first preflight, confirm `NODE_ENV=production` and the exact
   `CLIENT_ORIGIN` in Render. Q18 B records only the Vercel origin as presumed,
   assumes no custom domain, and requires final user confirmation before deploy;
   do not treat those values as confirmed yet.
4. Activate B9 fail-closed CORS with code and env active in the same release
   window, including the missing-env code path and a clean 403; allow health
   checks without `Origin` and test HTTP, polling and WebSocket handshakes.
5. Run full simulation, server tests, client build, applicable E2E smoke, PWA,
   room-list and home checks locally. Q13 A limits production verification to
   read-only assets, health, CORS, PWA and Socket.IO connection checks; do not
   create rooms in production without a new explicit authorization at that step.
6. Verify the Vercel asset hash and record frontend/backend/env rollback steps.
   Reverting only B9 code while keeping the env does not reopen origins; a
   legitimately blocked origin is fixed by editing the Render env, not only by
   reverting. Do not tightly poll Vercel because anti-bot challenges may return
   403, and remember that Render restarts lose in-memory rooms.
