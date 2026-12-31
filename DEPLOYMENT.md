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
can connect. **Current state:** if it is missing in production the server logs a
warning and allows origins instead of blocking them (deliberate degrade-don't-break
choice).

**Approved final security change, not yet active:** B9 makes CORS fail-closed in
Phase 9 only. Before that deploy, confirm the exact `CLIENT_ORIGIN` value in
Render. Activate B9 in the same deploy and keep health checks without an
`Origin` header allowed. Do not enable fail-closed CORS in Phase 1.

6. Deploy.

## Local development

```bash
# Terminal 1 — backend (port 3001)
cd server && npm install && npm run dev

# Terminal 2 — frontend (Vite, usually :5173)
cd client && npm install && npm run dev

# Engine tests (306 tests at the last verified baseline, 2026-12-31; node:test)
cd server && npm test

# Client production build
cd client && npm run build
```

The count was **306 passed / 0 failed** at the latest verification
(2026-12-31). The handoff also ran `F6_SOAK_GAMES=100 node --test tests/simulation.test.js`:
**7/7 passed**, 100 games, 700 rounds, 110,046 steps,
12 cycle-guard endings and 0 stalls. The client build passed and the current
`pwa-test.cjs` passed **18 checks** in production after the final correction
and again after preview cleanup. Update this count as test suites are added.

Current production assets after cleanup: `App-D7dB4wAl.js`,
`game-DgzdD90g.css` and `game-bqZ4LKOT.js`. A local build can produce a
different `App`/`index` hash because `VITE_SERVER_URL` is applied at build time;
verify the deployed content and behavior rather than expecting identical hashes
across environments.

The Vite dev server allows imports from `../shared` via `client/vite.config.js`
(`server.fs.allow`). A game requires all 4 seats filled — add bots for empty seats.

## Current PWA state

D8 was reverted in `a3ec7c7`: `client/public/offline.html` was deleted and
`sw.js` returned to cache-first only for `/assets/`, without navigation
interception. `offline.html` returns 404 in production. The current PWA test has
18 checks, including guards against navigation interception and any reference
to `offline.html`. Do not reintroduce offline fallback or SW versioning without
a new explicit decision.

## Important note

Render free tier sleeps after inactivity. The first request after sleeping may
take 30-60 seconds, and in-memory rooms are lost when the instance sleeps.

## Implementation handoff and final release sequence

See `IMPLEMENTATION_PLAN.md` for the approved 10-phase plan and
`NEXT_SESSION_PROMPT.md` for the autonomous Phase 8 prompt. Phases 0–7 are
completed and pushed; Phase 8 has not been implemented and must start in a new
session with explicit instruction.

`window.__socket` is currently exposed unconditionally in
`client/src/socket.js`. B7 makes it development-only in Phase 9, but only after
migrating every E2E script that depends on it. The direct inventory on
2026-12-31 found **145 `.cjs` scripts, 41 containing `window.__socket`**. The
scripts live outside this repository, so repeat the inventory in Phase 9 before
changing B7.

Final release order:

1. Migrate all `window.__socket` E2E scripts and verify them.
2. Activate B7 development-only.
3. Confirm `CLIENT_ORIGIN` in Render.
4. Activate B9 fail-closed CORS in the same deploy; allow health checks without
   `Origin`.
5. Run full simulation, server tests, client build, E2E smoke, PWA, room-list and
   home checks.
6. Verify the Vercel asset hash and record a rollback plan. Do not tightly poll
   Vercel because anti-bot challenges may return 403.
