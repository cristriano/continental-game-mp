import express from "express";
import http from "http";
import cors from "cors";
import { Server } from "socket.io";
import { registerGameSocket } from "./socket/gameSocket.js";
import { listRooms, initRoomManagerModules } from "./rooms/roomManager.js";
import { startCleanup } from "./cleanup.js";
import { parseConfiguredOrigins, createOriginChecker } from "./cors.js";

const app = express();
// B9 (Fase 9, 2027-01-01): origin policy lives in ./cors.js (pure, testable).
const configuredOrigins = parseConfiguredOrigins(process.env.CLIENT_ORIGIN);
const isProduction = process.env.NODE_ENV === "production";
const originChecker = createOriginChecker({ configuredOrigins, isProduction });
if (isProduction && !configuredOrigins) {
  // Fail-closed (Q10 A): log loudly at startup so a missing env var is obvious.
  console.warn("[CORS] PRODUCTION without CLIENT_ORIGIN — fail-closed: all browser origins will be denied. Set CLIENT_ORIGIN to allow specific origins.");
}

// B9: clean 403 for denied browser origins (previously 500 via the cors error
// callback). Runs BEFORE the cors package; allowed origins and non-browser
// requests (no Origin header) continue normally.
app.use((req, res, next) => {
  const origin = req.headers.origin;
  if (!origin || originChecker.isAllowed(origin)) return next();
  return res.status(403).json({ ok: false, error: "CORS blocked origin", origin });
});
app.use(cors({
  origin: (origin, callback) => callback(null, !origin || originChecker.isAllowed(origin)),
}));
app.use(express.json());

app.get("/", (_req, res) => {
  res.send("Continental multiplayer server is running. Open the React client, not this page.");
});

app.get("/health", (_req, res) => {
  res.json({ ok:true });
});

// Public room list for the homepage (lobby rooms, no password/token leaks).
app.get("/api/rooms", (_req, res) => {
  res.json({ rooms: listRooms() });
});

const server = http.createServer(app);

const io = new Server(server, {
  // B9: the same allowlist guards the handshake of BOTH transports — engine.io
  // calls allowRequest for polling and for the WebSocket upgrade, so a denied
  // origin gets a 403 on the handshake itself (not just missing CORS headers).
  allowRequest: (req, callback) => {
    const origin = req.headers.origin;
    callback(null, !origin || originChecker.isAllowed(origin));
  },
  cors: {
    origin: (origin, callback) => callback(null, !origin || originChecker.isAllowed(origin)),
    methods: ["GET","POST"],
  },
});

registerGameSocket(io);

// E10: start the centralized cleanup intervals (room sweep, rate-bucket
// cleanup) exactly once. All modules have been imported by now, so every task
// is registered; startCleanup is idempotent and never duplicates timers.
// F10.2: the room-sweep registration is explicit (initRoomManagerModules),
// no longer an import side effect of roomManager.js.
initRoomManagerModules();
startCleanup();

const PORT = process.env.PORT || 3001;
server.listen(PORT, "0.0.0.0", () => {
  console.log(`Continental multiplayer server running on ${PORT}`);
  console.log("LAN/mobile mode enabled: open the Vite Network URL on your phone.");
});
