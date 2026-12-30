// A14/A11 (Phase 5, user-approved design): seeded RNG for ALL bot randomness
// and per-level bot timing.
//
// Reproducibility contract (approved): the same game seed always produces the
// same bot trajectory. The RNG state lives ON the game object as plain numbers
// (game.botRngState / game.botTimingRngState, derived from game.botSeed), so
// it survives in-memory room storage, never leaks through the DTO whitelist
// and stays inspectable in tests. Production seeds each room with crypto
// randomness at creation (roomManager.createRoom); simulations and tests set
// game.botSeed directly before the deal.
//
// Two independent streams so timing jitter never perturbs decision
// reproducibility: decisions draw from nextBotRandom, socket-layer delays from
// nextBotTimingRandom.
//
// Algorithm: mulberry32 (same PRNG the F6 simulations already use for decks).

import { PHASE, BOT_DIFFICULTIES, BOT_DIFFICULTY_DEFAULT } from "../../../shared/constants.js";

const DEFAULT_SEED = 0x9e3779b9;
const TIMING_STREAM_XOR = 0x5f356495;

// mulberry32 step. `state` is the post-increment `a`; returns [nextState, float in [0,1)).
function mulberry32Step(state) {
  let a = (state + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return [a, ((t ^ (t >>> 14)) >>> 0) / 4294967296];
}

function ensureStream(game, stateKey, seedKey) {
  if (game[seedKey] == null) game[seedKey] = DEFAULT_SEED;
  if (game[stateKey] == null) game[stateKey] = game[seedKey] >>> 0;
}

// Ensures the game carries a bot seed and both RNG streams are initialized.
// Idempotent; called lazily on first bot decision so legacy/test games that
// never set botSeed still work deterministically.
export function ensureBotRng(game) {
  ensureStream(game, "botRngState", "botSeed");
  if (game.botTimingRngState == null) {
    game.botTimingRngState = ((game.botSeed >>> 0) ^ TIMING_STREAM_XOR) >>> 0;
  }
  return game;
}

// Next float in [0,1) from the DECISION stream. All random bot decisions
// (Easy action choice, Medium/Hard tie-breaks) must come from here.
export function nextBotRandom(game) {
  ensureBotRng(game);
  const [next, value] = mulberry32Step(game.botRngState);
  game.botRngState = next;
  return value;
}

// Next float in [0,1) from the TIMING stream (socket-layer delays only).
export function nextBotTimingRandom(game) {
  ensureBotRng(game);
  const [next, value] = mulberry32Step(game.botTimingRngState);
  game.botTimingRngState = next;
  return value;
}

// Convenience: an rng() closure bound to the game's decision stream, for
// passing into botAI helpers that accept an injected rng function.
export function makeBotRng(game) {
  return () => nextBotRandom(game);
}

export function getBotLevel(game, bot) {
  const level = bot?.botDifficulty || game.botDifficulty || BOT_DIFFICULTY_DEFAULT;
  return BOT_DIFFICULTIES.includes(level) ? level : BOT_DIFFICULTY_DEFAULT;
}

// A11 (approved): per-level delay ranges in ms for bot steps in production.
// BOT_DELAY_MS env overrides everything in tests (see gameSocket.runBotsIfNeeded).
export const BOT_DELAY_RANGES = {
  easy: [300, 700],
  medium: [500, 1000],
  hard: [700, 1400],
};

// Delay for one bot step. The window in which the bot may OPEN a contract
// (it has not dropped yet and is in a turn phase) sits at the TOP of the
// level's range (approved: "a decisao de abertura de contrato no topo da
// gama"); every other step jitters uniformly inside the range. The jitter
// draws from the timing stream so decision trajectories stay reproducible.
export function botStepDelayMs(game, bot, phase) {
  const level = getBotLevel(game, bot);
  const [min, max] = BOT_DELAY_RANGES[level] || BOT_DELAY_RANGES[BOT_DIFFICULTY_DEFAULT];
  const inTurnPhase = phase === PHASE.BOT || phase === PHASE.DRAW || phase === PHASE.DISCARD || phase === PHASE.CONTRA;
  const mayOpen = inTurnPhase && !bot?.hasDropped && phase !== PHASE.CONTRA;
  if (mayOpen) return max;
  return Math.round(min + nextBotTimingRandom(game) * (max - min));
}
