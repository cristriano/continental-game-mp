// CORS origin policy — pure module (no listen, no side effects) so it can be
// unit-tested and shared by Express and Socket.IO (polling AND WebSocket).
//
// B9 (Fase 9, 2027-01-01):
// - denied browser origins get a clean 403 (previously a 500 via the cors
//   package error callback);
// - production WITHOUT CLIENT_ORIGIN is FAIL-CLOSED (decision Q10 A,
//   2027-01-01), reversing the 12/2026 "degrade-and-allow" incident response
//   now that CLIENT_ORIGIN is confirmed set in Render and documented;
// - strict allowlist wins whenever CLIENT_ORIGIN is configured, regardless of
//   NODE_ENV (decision Q9 B; confirmed environment values live in DEPLOYMENT.md).

export const DEV_ORIGIN_RE = /^https?:\/\/(localhost|127\.0\.0\.1|192\.168\.\d{1,3}\.\d{1,3}|10\.\d{1,3}\.\d{1,3}\.\d{1,3}|172\.(1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3})(:\d+)?$/;

// Parses CLIENT_ORIGIN (comma-separated list, e.g. the real Render value
// "https://continental-game-mp.vercel.app,https://localhost,capacitor://localhost").
// Returns null when unset/empty (→ dev or fail-closed branch, see checker).
export function parseConfiguredOrigins(envValue) {
  if (!envValue) return null;
  const list = String(envValue).split(",").map((x) => x.trim()).filter(Boolean);
  return list.length ? list : null;
}

// createOriginChecker({ configuredOrigins, isProduction }) → { isAllowed(origin) }
// Semantics (preserved from server.js unless noted):
//   - no Origin header → allowed (curl, health checks, server-to-server);
//   - configuredOrigins set → exact-match allowlist; anything else DENIED
//     (strict, regardless of NODE_ENV — Q9 B);
//   - no CLIENT_ORIGIN + isProduction → DENIED (fail-closed, Q10 A);
//   - no CLIENT_ORIGIN + dev → localhost/LAN only (DEV_ORIGIN_RE), rest DENIED.
export function createOriginChecker({ configuredOrigins = null, isProduction = false } = {}) {
  const allowlist = Array.isArray(configuredOrigins) && configuredOrigins.length
    ? configuredOrigins
    : null;
  return {
    configuredOrigins: allowlist,
    isProduction: !!isProduction,
    isAllowed(origin) {
      if (!origin) return true;
      if (allowlist) return allowlist.includes(origin);
      if (isProduction) return false; // fail-closed (Q10 A)
      return DEV_ORIGIN_RE.test(origin);
    },
  };
}
