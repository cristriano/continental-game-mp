# Deployment Guide

> **Current state — Fase 10 proposal, 2027-01-01 (supersedes the snapshots
> below):** Phase 9 is closed and published at
> `cb790e5d056f2664edc6269f9316e92be581f5b3`. Local planning added
> `FASE10_PLAN.md` and replaced `NEXT_SESSION_PROMPT.md` with the Fase 10
> prompt. F10.0 is triage/baseline only; F10.1–F10.11 require explicit per-lot
> approval. **No implementation, commit, push, deploy or environment change was
> performed for this planning task.** At the start, HEAD and `origin/main` were
> `cb790e5`, with ahead = 0; these documents are locally modified until separate
> authorization, so always confirm the current Git state. Records below are
> historical.

> **Historical T11 state — code release published and validated, 2027-01-01
> (historical record; superseded by the Fase 10 note above):** Q16 A authorized pushing the six commits
> `f08dff5`, `6079883` (B7), `535582b` (B9), `fc62fa9`, `940252e` and `edad235`;
> `29a9177..edad235` succeeded for that code release. Production serves
> `index-CjwTsvy-.js` + `index-PNEeg89d.css`, with zero `__socket` occurrences;
> runtime confirmed `typeof window.__socket === "undefined"` while the app stayed
> online, with a real Socket.IO connection, PWA 20/20 and green HTTP/polling/
> WebSocket CORS checks (`POST_PUSH_CORS: ALL OK`). At 2027-01-01T21:35:28Z,
> `/health` returned 200 and `/api/rooms` returned `{"rooms":[]}`; the agent
> created no rooms, bots or games in production. The user completed manual
> checklist points 1–4, including `window.__socket === undefined` returning
> `true` and confirmation that the app still works. **Documentation decisions:**
> Q17 A created `53233ac` locally; Q18 B initially closed T11 without push; Q19 A
> later authorized a corrective commit and publication of `53233ac` together with
> this commit. Before the corrective commit, HEAD was
> `53233ac88dc0789aa8f3d20916fedd7530924831` and `origin/main` was
> `edad235e981999ee42c0a5ae4857f7cadd9b2b3a`, with ahead = 1. The interval
> authorized by Q19 A contains two commits: `53233ac` and this corrective commit;
> before the push, ahead = 2; afterwards, it must be 0, confirmed with Git. The
> push authorized by Q19 A requires fresh Git/remote and `/api/rooms` preflight;
> the final hash and post-deploy evidence must be verified and recorded in the
> session/Paseo rather than assumed in this text. Phase 9 remains closed, with no
> new code scope.
> Code evidence is in matrix Lot 17 and documentation decisions in Lot 18;
> accepted limitations and deferred items remain out of scope. Historical records
> below preserve the state at their respective dates.

> **Historical snapshot — Q15 A correction, 2027-01-01 (pre-push; superseded by
> the current note above):** the user confirmed `NODE_ENV=production` on Render and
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

## Historical Phase 9 status (2027-01-01)

- Local T01–T10 are complete: 20 migrated E2E scripts, 19 Dev scripts, B7 and
  B9 are implemented and proven. Final local checks: **327/327 tests**, 78
  client modules, soak 7/7 (100 games/700 rounds/110,046 steps/0 stalls), PWA
  20/20 and two complete four-client games through `GAME_END`.
- Q16 A authorized the push of `f08dff5`, B7 `6079883`, B9 `535582b`, matrix
  `fc62fa9`, documentation `940252e` and Q15 A correction `edad235`. The code push
  `29a9177..edad235` succeeded; `origin/main` was at
  `edad235e981999ee42c0a5ae4857f7cadd9b2b3a` for that code release.
- **Production is post-B7/B9**: Vercel serves `index-CjwTsvy-.js` with zero
  `__socket` occurrences and `index-PNEeg89d.css`. Runtime is `undefined` while
  the app stays online. Render returns clean 403 for denied HTTP/polling and 400
  `Forbidden` for a denied WebSocket; allowed real connections pass.
- Automated post-deploy checks and manual checklist points 1–4 are complete,
  including PWA 20/20 and production console proof. At 2027-01-01T21:35:28Z,
  `/health` returned 200 and `/api/rooms` returned `{"rooms":[]}`; the agent
  created no rooms, bots or games. This is timestamped evidence, not a current
  guarantee; repeat the rooms check before any new push.
- Documentation decisions: Q17 A created `53233ac` locally and Q18 B initially
  closed T11 without push. Q19 A later authorized a corrective commit and
  publication of both, subject to fresh Git/remote and `/api/rooms` preflight.
  No rollback was executed. Render restart/sleep still loses in-memory rooms.
- Evidence and residual decisions Q11 A/Q12 A are in `FASE9_E2E_MATRIX.md`,
  Lots 14–18. The sections below preserve setup instructions and historical
  scope except where a current block explicitly says otherwise.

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

`CLIENT_ORIGIN` is the CORS allowlist. With it set, only configured frontend
origins can connect. **Fase 9 B9 code (committed in 535582b and deployed):** requests
without `Origin` and health checks remain allowed; development uses the
localhost/LAN regex; a strict allowlist is keyed on `CLIENT_ORIGIN` presence and
production without it fails closed. Denied HTTP origins receive a clean JSON
403, and Socket.IO `allowRequest` covers both polling and WebSocket upgrades.
The previous production degrade-and-allow fallback is replaced in the published
code; post-deploy probes confirmed the new behavior.

**B9 proof (Lots 15–17):** new pure `server/src/cors.js`, wiring in
`server/src/server.js` and 25 tests in `server/tests/cors.test.js`. Real spawned
servers cover HTTP, OPTIONS preflight, polling and WebSocket upgrade handshakes
in four env scenarios. Old-to-new local behavior: denied HTTP 500 to clean JSON
403; denied polling 400 to 403; denied WebSocket upgrade is refused (400
`Forbidden` from the `ws` abort path). Allowed origins and requests without
`Origin` are unchanged. Q10 A deliberately reverses the 12/2026
degrade-and-allow incident response to strict fail-closed. The complete suite is
327/327. The changes were published in 535582b and the Q15 A correction `edad235`;
Lot 17 records the post-deploy proof.

Read-only production validation after the authorized push: `/health` with Origin
`https://continental-game-mp.vercel.app` returned 200 with the matching CORS
header; `https://example.invalid` returned 403 with the clean JSON error; a
request without `Origin` returned 200. Denied polling returned 403 and denied
WebSocket returned 400 `Forbidden`; allowed real polling and WebSocket clients
both connected. Render env values are confirmed as above; `VITE_SERVER_URL` was
confirmed by the user as `https://continental-game-mp.onrender.com`.

6. Deploy.

## Local development

```bash
# Terminal 1 — backend (port 3001)
export PATH="$PATH:/c/Program Files/nodejs"
cd /d/Pessoal/projects/continental-game-mp/server && npm.cmd install
cd /d/Pessoal/projects/continental-game-mp/server && npm.cmd run dev

# Terminal 2 — frontend (Vite, usually :5173)
export PATH="$PATH:/c/Program Files/nodejs"
cd /d/Pessoal/projects/continental-game-mp/client && npm.cmd install
cd /d/Pessoal/projects/continental-game-mp/client && npm.cmd run dev

# Verification — fresh Git Bash
export PATH="$PATH:/c/Program Files/nodejs"
cd /d/Pessoal/projects/continental-game-mp/server && npm.cmd test
cd /d/Pessoal/projects/continental-game-mp/client && npm.cmd run build
```

The baseline before Fase 8 was **306 passed / 0 failed** (2026-12-31). After
the four approved popup-only test removals and the C7 test-process split, the
Fase 8 suite is **302 passed / 0 failed** (78 suites). `F6_SOAK_GAMES=100
node --test tests/simulation.test.js` passed **7/7** before and after the
cleanup: 100 games, 700 rounds, 110,046 steps, 12 cycle-guard endings and 0
stalls. The client build passed with 78 modules. The current `pwa-test.cjs`
has **20/20 checks**; the older 18-check handoff count was stale.

The historical post-hotfix verification passed **302/302**. The local Fase 9
T10 verification passed **327/327**, the 78-module build, zero `__socket`
bundle hits, soak 7/7 (100 games, 700 rounds, 110,046 steps, 12 cycle-guard
endings and 0 stalls), applicable E2E, PWA 20/20 and two complete four-client
games. Production post-deploy checks show the new B7/B9 behavior: Render
`/health` 200, clean wrong-origin 403, allowed Socket.IO WebSocket connected and
production PWA 20/20. At 2027-01-01T21:35:28Z, `/api/rooms` returned
`{"rooms":[]}` and the agent had created no rooms. See matrix Lots 15–17 for
commands and evidence.

Current production assets after the Fase 9 deploy: `index-CjwTsvy-.js` and
`index-PNEeg89d.css`. The deployed CSS has the same SHA-256 as the validated
local build. A local JS hash can differ because `VITE_SERVER_URL` is applied at
build time; verify deployed content and behavior rather than expecting identical
hashes across environments. The local post-B7 build is `index-CVTXtH6G.js` and
the deployed JS is `index-CjwTsvy-.js`; both have zero `__socket` hits.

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

## Release execution and future publication/rollback rules

The Q16 A code release has been executed and validated; see matrix Lot 17. Q18 B
initially closed T11 without push; Q19 A later authorized a corrective commit and
the push of `53233ac` with it. **Any later push, deploy or external env change
requires a new explicit user decision at that step.** Fase 10 exists only as a
local proposal in `FASE10_PLAN.md` and `NEXT_SESSION_PROMPT.md`; it authorizes no
implementation or publication. F10.0 is triage/baseline and every later lot
requires separate approval.

1. **Git state for Q19 A:** before the corrective commit, the code release was at
   `edad235` and documentation `53233ac` was local with ahead = 1. Q19 A
   authorizes pushing both after a fresh preflight. The authorized interval has
   two commits; before the push, ahead = 2, and afterwards it must be 0, verified
   with Git. Verify
   `git rev-list --count origin/main..HEAD`,
   `git log --oneline origin/main..HEAD` and the exact staged files. These
   documentation commits contain only the seven Markdown files listed in their
   staged diffs. After pushing, verify HEAD/`origin/main` and record the evidence
   rather than assuming it from this document. External E2E scripts stay outside
   Git. Never add the three PDFs or `Zone.Identifier` files; use explicit `git add`
   paths and inspect the list.
2. **Env and owner:** the user confirmed `NODE_ENV=production` on Render and
   `VITE_SERVER_URL=https://continental-game-mp.onrender.com` on Vercel. No env
   change is part of Q19 A; preserve
   `CLIENT_ORIGIN=https://continental-game-mp.vercel.app,https://localhost,capacitor://localhost`.
   Any future code release must coordinate code and env in the same window.
3. **Completed gates:** local 327/327 tests, 78 modules, zero `__socket`, soak
   7/7, PWA 20/20, applicable E2E and two four-client games are recorded in Lots
   14–16. Post-deploy assets/runtime/CORS/PWA/Socket.IO and manual checklist 1–4
   are recorded in Lot 17; Q18 B/Q19 A and the documentation publication gate are
   in Lot 18. Q11 A/Q12 A and earlier Q3/Q6/Q7 decisions document the accepted
   residual limitations; no guard was removed.
4. **Active-game check:** `/api/rooms` returned `{"rooms":[]}` at
   2027-01-01T21:35:28Z, but later manual tests may have created rooms. Repeat
   it immediately before any push and stop if rooms are active or the remote
   changed. Render restart or sleep loses all in-memory rooms.
5. **Rollback:** no rollback was executed. If separately authorized, frontend =
   previous Vercel deployment; backend = previous Render deployment **and
   previous env vars**. Validate with read-only assets/health/CORS/PWA probes and
   a real Socket.IO connection. Reverting B9 code alone does not reopen origins
   while the allowlist env remains; fix a legitimately blocked origin in Render
   env instead.
6. **Authorization and deploy:** each push to `main` auto-deploys Vercel and
   Render. Push only after the user explicitly authorizes that exact step.
   Afterwards use sparse read-only checks: deployed assets, runtime
   `typeof window.__socket === "undefined"` while the app works, health, allowed
   and denied HTTP/polling/WebSocket origins and PWA 20/20. Do not create rooms,
   bots or games in production without new authorization.

## Historical Phase 9 planning scope (superseded by T01–T11)

> **Current-state warning:** everything below is a pre-Fase 9 snapshot. B7/B9 and
> the migrations are complete and published; references below to "current",
> "repeat" or "not authorized" are historical and must not be executed.

See `IMPLEMENTATION_PLAN.md` for the approved original plan. In that historical
snapshot, phases 0–8 were completed and pushed, with HEAD at `29a9177`, including
the reconnect and joker hotfixes. `NEXT_SESSION_PROMPT.md` then contained the
Fase 9 prompt; the current local file has since been replaced by the Fase 10
proposal, as described in the top note and `FASE10_PLAN.md`.
Phase 9 scope was validated on 2027-01-01, but implementation had not started
or been authorized at that time; its final prompt required a separate explicit
instruction.

In that snapshot, `window.__socket` was exposed unconditionally in
`client/src/socket.js:29`. B7 later made it development-only after the validated
matrix and required migrations. The read-only inventory at that time found
**146 `.cjs` scripts, 42 containing `window.__socket`** in
`D:/Pessoal/tools/browser`. The Fase 9 inventory and migrations were later
executed as recorded in the matrix; do not repeat them as new work.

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
