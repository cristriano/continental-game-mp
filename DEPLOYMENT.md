# Deployment Guide

> **T11 state — Q15 A correction, 2027-01-01 (supersedes the snapshots below):**
> the user confirmed `NODE_ENV=production` on Render and
> `VITE_SERVER_URL=https://continental-game-mp.onrender.com` on Vercel, while
> preserving `CLIENT_ORIGIN=https://continental-game-mp.vercel.app,https://localhost,capacitor://localhost`.
> In this local state, `origin/main..HEAD` contains **six commits**: `f08dff5`
> (earlier documentation), `6079883` (B7), `535582b` (B9), `fc62fa9` (matrix),
> `940252e` (documentation) and the Q15 A correction commit containing this note.
> **No push/deploy has occurred**; the latest read-only probe still showed
> pre-B7/B9 production and an empty `/api/rooms`. T11 awaits explicit push/deploy
> authorization, followed by read-only validation, rollback if needed and the
> manual checklist. Run `git rev-list --count origin/main..HEAD` immediately
> before pushing. References below to HEAD `f08dff5`, uncommitted changes,
> missing `NODE_ENV`, unconfirmed `VITE_SERVER_URL`, an unvalidated matrix, no
> commits, or the Phase 8 prompt as current are historical snapshots.

This is a monorepo with three parts:

```
client/   React + Vite frontend (deployed to Vercel)
server/   Node + Socket.IO backend (deployed to Render)
shared/   Game constants and rules imported by BOTH sides
```

Because `shared/` lives at the repo root, both providers must be configured
to include files outside the service root directory. **Without these settings
the builds fail with "module not found" on the shared imports.**

## Current Phase 9 status (2027-01-01)

- Local T01–T10 are complete: 20 migrated E2E scripts, 19 Dev scripts, B7 and
  B9 are implemented and proven. Final local checks: **327/327 tests**, 78
  client modules, soak 7/7 (100 games/700 rounds/110,046 steps/0 stalls), PWA
  20/20 and two complete four-client games through `GAME_END`.
- Application changes are committed locally: B7 `6079883`, B9 `535582b`;
  matrix `fc62fa9`, documentation `940252e` and the Q15 A correction in this
  commit. `f08dff5` is the earlier documentation commit included in the same
  publication interval. No push/deploy has occurred; see the top note for the
  exact six-commit interval and read-only production state.
- **Production is still pre-B7/B9**: Vercel serves `index-CkKVWsjA.js` with
  `window.__socket` present; Render returns the old 500 for a denied origin.
  The local post-B7 bundle is `index-CVTXtH6G.js` and has zero `__socket` hits.
- T11 is a mandatory stop for explicit push/deploy authorization and rollback.
  Env and local commits are recorded in the top note; read-only production checks
  found `/api/rooms` empty; Render restart/sleep still loses in-memory rooms.
- Evidence and residual decisions Q11 A/Q12 A are in `FASE9_E2E_MATRIX.md`,
  Lots 14–16. The sections below preserve setup instructions and historical
  scope; this block and the final release block below describe current state.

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

**Confirmed environment (user confirmation, 2027-01-01):** Render has
`NODE_ENV=production`. Its `CLIENT_ORIGIN` is the comma-separated list
`https://continental-game-mp.vercel.app,https://localhost,capacitor://localhost`.
Vercel has `VITE_SERVER_URL` as a write-only Secret for Production and Preview;
the user confirmed its value as `https://continental-game-mp.onrender.com`
without exposing the secret in logs. No further env change is required for this
release; preserve the three-origin `CLIENT_ORIGIN` list and activate code and
env in the same release window.

`CLIENT_ORIGIN` is the CORS allowlist. With it set, only your frontend origin
can connect. **Local Fase 9 B9 code (committed in 535582b, not yet deployed):** requests
without `Origin` and health checks remain allowed; development uses the
localhost/LAN regex; a strict allowlist is keyed on `CLIENT_ORIGIN` presence and
production without it fails closed. Denied HTTP origins receive a clean JSON
403, and Socket.IO `allowRequest` covers both polling and WebSocket upgrades.
The previous production degrade-and-allow fallback is replaced only in this
local committed code; production still exhibits the old behavior until an authorized push.

**B9 local proof (Lots 15–16):** new pure `server/src/cors.js`, wiring in
`server/src/server.js` and 25 tests in `server/tests/cors.test.js`. Real spawned
servers cover HTTP, OPTIONS preflight, polling and WebSocket upgrade handshakes
in four env scenarios. Old → new local behavior: denied HTTP 500 → clean JSON
403; denied polling 400 → 403; denied WebSocket upgrade is refused (400
`Forbidden` from the `ws` abort path). Allowed origins and requests without
`Origin` are unchanged. Q10 A deliberately reverses the 12/2026
degrade-and-allow incident response to strict fail-closed. The complete suite is
327/327. These changes are committed locally in 535582b and the Q15 A correction;
do not assume they are active in production before an authorized push.

Read-only production baseline repeated on 2027-01-01: `/health` with Origin
`https://continental-game-mp.vercel.app` returned 200 with the matching CORS
header; `https://example.invalid` returned 500, confirming that production is
still running the old code. Render env values are now confirmed as above;
`VITE_SERVER_URL` was confirmed by the user as `https://continental-game-mp.onrender.com` for the release document.

6. Deploy.

## Local development

```bash
# Terminal 1 — backend (port 3001)
cd server && npm install && npm run dev

# Terminal 2 — frontend (Vite, usually :5173)
cd client && npm install && npm run dev

# Engine tests (327 tests after Fase 9 B9; node:test)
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

The historical post-hotfix verification passed **302/302**. The current local
Fase 9 T10 verification passed **327/327**, the 78-module build, zero
`__socket` bundle hits, soak 7/7 (100 games, 700 rounds, 110,046 steps, 12
cycle-guard endings and 0 stalls), applicable E2E, PWA 20/20 and two complete
four-client games. Production read-only checks still show the old pre-B7/B9
behavior: Render `/health` 200, `/api/rooms` 200 with `{"rooms":[]}`, old
wrong-origin 500, Socket.IO WebSocket connected and production PWA 20/20.
No rooms were created. See matrix Lots 15–16 for commands and evidence.

Current production assets after the final deploy: `index-CkKVWsjA.js` and
`index-PNEeg89d.css`. The deployed CSS has the same SHA-256 as the validated
local build. A local JS hash can differ because `VITE_SERVER_URL` is applied at
build time; verify deployed content and behavior rather than expecting identical
hashes across environments. The Fase 8 deploy and the subsequent reconnect and
joker hotfixes have been made and verified. The local post-B7 build is
`index-CVTXtH6G.js` with zero `__socket` hits; it is **not yet deployed**.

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

## Implementation handoff and final release sequence — current T11 stop

Local T01–T10 are complete and the application changes are committed locally.
**No push, deploy or external env change is authorized by this document.** T11
requires an explicit user decision at each step:

1. **Exact publication interval:** the top note lists the six commits in
   `origin/main..HEAD`, including the earlier `f08dff5` documentation commit and
   the Q15 A correction commit. Application files are `client/src/socket.js`,
   `server/src/server.js`, `server/src/cors.js` and `server/tests/cors.test.js`;
   docs include `FASE9_E2E_MATRIX.md`, `TODO.md`, `README.md`, `DEPLOYMENT.md`,
   `AGENTS.md`, `IMPLEMENTATION_PLAN.md` and `NEXT_SESSION_PROMPT.md`. Before
   pushing, verify `git rev-list --count origin/main..HEAD` and
   `git log --oneline origin/main..HEAD`. External E2E scripts stay outside Git.
   Never add the three PDFs or `Zone.Identifier` files; use explicit `git add`
   paths and inspect the staged list.
2. **Env and owner:** the user confirmed `NODE_ENV=production` on Render and
   `VITE_SERVER_URL=https://continental-game-mp.onrender.com` on Vercel. No
   further env change is required; preserve
   `CLIENT_ORIGIN=https://continental-game-mp.vercel.app,https://localhost,capacitor://localhost`.
   Code and env must become active in the same release window.
3. **Local gate:** 327/327 tests, 78 modules, zero `__socket` in the local
   bundle, soak 7/7, PWA 20/20, applicable E2E and two four-client games are
   recorded in matrix Lots 14–16. Q11 A/Q12 A and earlier Q3/Q6/Q7 decisions
   document the accepted residual limitations; no guard was removed.
4. **Active-game check:** the final read-only `/api/rooms` returned
   `{"rooms":[]}`. Repeat it immediately before any push. Render restart or
   sleep loses all in-memory rooms; do not release during an active game.
5. **Rollback:** frontend = previous Vercel deployment; backend = previous
   Render deployment **and previous env vars**. Validate rollback with read-only
   assets/health/CORS/PWA probes and a real Socket.IO connection. Reverting B9
   code alone does not reopen origins while the allowlist env remains; fix a
   legitimately blocked origin in Render env instead.
6. **Authorization and deploy:** each push to `main` auto-deploys Vercel and
   Render. Push only after the user explicitly authorizes that exact step.
   Afterwards use sparse read-only checks: deployed assets, runtime
   `typeof window.__socket === "undefined"` while the app works, health, allowed
   and denied HTTP/polling/WebSocket origins, PWA 20/20 and the manual checklist.
   Do not create rooms, bots or games in production without new authorization.

## Historical Phase 9 planning scope (superseded by T01–T10)

See `IMPLEMENTATION_PLAN.md` for the approved 10-phase plan. Phases 0–8 are
completed and pushed; HEAD is `29a9177`, including the reconnect and joker
hotfixes. In that historical snapshot, `NEXT_SESSION_PROMPT.md` was marked as the
historical Phase 8 prompt; the current HEAD version is the Fase 9 prompt.
Phase 9 scope was validated on 2027-01-01, but implementation had not started
or been authorized at that time; its final prompt required a separate explicit
instruction.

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
