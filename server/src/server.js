import express from "express";
import http from "http";
import cors from "cors";
import { Server } from "socket.io";
import { registerGameSocket } from "./socket/gameSocket.js";
import { listRooms } from "./rooms/roomManager.js";
import { startCleanup } from "./cleanup.js";

const app = express();
const configuredOrigins = process.env.CLIENT_ORIGIN
  ? process.env.CLIENT_ORIGIN.split(",").map(x => x.trim()).filter(Boolean)
  : null;
const isProduction = process.env.NODE_ENV === "production";
const DEV_ORIGIN_RE = /^https?:\/\/(localhost|127\.0\.0\.1|192\.168\.\d{1,3}\.\d{1,3}|10\.\d{1,3}\.\d{1,3}\.\d{1,3}|172\.(1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3})(:\d+)?$/;

const corsOrigin = (origin, callback) => {
  // Non-browser requests (curl, health checks, server-to-server) send no Origin.
  if (!origin) return callback(null, true);
  // Explicit allowlist always wins (recommended for production).
  if (configuredOrigins) {
    if (configuredOrigins.includes(origin)) return callback(null, true);
    return callback(new Error(`CORS blocked origin: ${origin}`));
  }
  // No CLIENT_ORIGIN configured.
  if (!isProduction) {
    // Dev: allow localhost/LAN so phones/tablets on the same Wi-Fi can connect.
    if (DEV_ORIGIN_RE.test(origin)) return callback(null, true);
    return callback(new Error(`CORS blocked origin: ${origin}`));
  }
  // Production without CLIENT_ORIGIN: degrade instead of break. Log loudly and
  // allow, so a forgotten env var never takes the game down (12/2026 incident).
  // Set CLIENT_ORIGIN to restore strict allowlist enforcement.
  console.warn(`[CORS] CLIENT_ORIGIN not set — allowing origin: ${origin}`);
  return callback(null, true);
};

app.use(cors({ origin: corsOrigin }));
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
  cors: {
    origin: corsOrigin,
    methods: ["GET","POST"],
  },
});

registerGameSocket(io);

// E10: start the centralized cleanup intervals (room sweep, rate-bucket
// cleanup) exactly once. All modules have been imported by now, so every task
// is registered; startCleanup is idempotent and never duplicates timers.
startCleanup();

const PORT = process.env.PORT || 3001;
server.listen(PORT, "0.0.0.0", () => {
  console.log(`Continental multiplayer server running on ${PORT}`);
  console.log("LAN/mobile mode enabled: open the Vite Network URL on your phone.");
});
