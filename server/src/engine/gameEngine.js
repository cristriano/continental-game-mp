import { nanoid } from "nanoid";
import { ROUNDS, PHASE, TURN_ORDER, CONTRA_MODE, BOT_DIFFICULTIES, BOT_DIFFICULTY_DEFAULT, BOT_DIFFICULTY_LABELS } from "../../../shared/constants.js";
import { contraNeedsPenalty } from "../../../shared/rules.js";
import { buildDeck, shuffle } from "./deck.js";
import { validateContract, canAddCardToMeld, normalizeMeldGroup } from "./validation.js";
import { cardPoints } from "./scoring.js";
import { chooseDrawSource, chooseBestDiscard, shouldBotBuyContra, tryAutoPlaceOnMelds, findContractMelds, buildOpponentModel } from "./botAI.js";
import { getBotLevel, makeBotRng, nextBotRandom } from "./botRng.js";
import { GameError, ERR } from "../errors.js";
import { safeEqual } from "../security.js";

const MAX_LOG_ENTRIES = 200;
const MAX_EVENT_ENTRIES = 50;

// F6-L1 cycle guard (Phase 5, user-approved mechanism after measurement):
// bot decision cycles repeat the same count-level state signature forever
// (cards rotate through the discard with frozen counts), while NORMAL rounds
// — even long churn — keep changing signatures (measured: normal no-progress
// streaks reach 140+ turns, so a turn counter false-positives; signature
// repeats had ZERO false positives across thousands of normal rounds in the
// F6 harness since Phase 0). After each bot turn the wrapper below counts
// repetitions of the current signature within the round; at
// BOT_CYCLE_REPEAT_LIMIT repetitions (default 30) the round ends SCORED with
// the same rule as deck exhaustion (fewest hand points, turn-order tie-break
// from the starter, nobody went out). Env override + test hook mirroring
// setContractSearchDeadlineForTests.
const ENV_CYCLE_REPEAT_LIMIT = Number(process.env.BOT_CYCLE_REPEAT_LIMIT);
const envCycleRepeatLimit = Number.isFinite(ENV_CYCLE_REPEAT_LIMIT) && ENV_CYCLE_REPEAT_LIMIT > 0 ? ENV_CYCLE_REPEAT_LIMIT : 30;
let cycleRepeatLimit = envCycleRepeatLimit;
export function setBotCycleRepeatLimitForTests(n) {
  cycleRepeatLimit = Number.isFinite(n) && n > 0 ? n : envCycleRepeatLimit;
}
export function getBotCycleRepeatLimit() { return cycleRepeatLimit; }

// Bound the per-round signature map so a very long round cannot grow memory
// without limit. When full, only already-seen signatures keep counting (a
// cycle's signature is seen early and often, so detection is unaffected).
const SIG_MAP_CAP = 8192;

// Count-level state signature — the same formula the F6 simulation harness
// has used since Phase 0 (phase, turn, hand counts + dropped flag + meld
// sizes per seat, pile lengths, contra queue). Card identities are
// deliberately excluded: a cycle at the count level is a livelock regardless
// of which physical cards rotate.
function botStateSignature(game) {
  return [
    game.phase, game.turn,
    game.players.map(p => `${p.cards.length}:${p.hasDropped ? 1 : 0}:${(p.meldedGroups || []).map(g => g.cards.length).join(".")}`).join("|"),
    game.drawPile.length, game.discardPile.length,
    game.contra ? game.contra.queue.join(".") : "-",
  ].join("#");
}

// Contra UI mode lives in a single flag (shared/constants.js) so the pop-up
// can be re-enabled with a one-line change. The engine keeps both behaviours;
// tests swap the mode through setContraMode.
let contraMode = CONTRA_MODE;
export function getContraMode() { return contraMode; }
export function setContraMode(mode) { contraMode = mode; }

// E2 dual-format: every log entry keeps its PT message (display + legacy
// animation parsing) and may carry a structured event (stable type + ids) for
// consumers that migrate. `message` may be null to record an event without a
// log line (e.g. contra passes, which were historically silent).
export function logEvent(game, message, event = null) {
  if (message) {
    game.log.unshift(message);
    if (game.log.length > MAX_LOG_ENTRIES) game.log.length = MAX_LOG_ENTRIES;
  }
  if (event) {
    if (!game.events) game.events = [];
    // Monotonic seq so consumers can diff event streams robustly (objects
    // cannot be compared by reference across states).
    game.eventSeq = (game.eventSeq || 0) + 1;
    game.events.unshift({ seq: game.eventSeq, ...event });
    if (game.events.length > MAX_EVENT_ENTRIES) game.events.length = MAX_EVENT_ENTRIES;
  }
}

function contraBuyersAfterDiscard(game, discardedBy) {
  const buyers = [];
  let cur = nextTurn(game, discardedBy);
  while (cur !== discardedBy) { buyers.push(cur); cur = nextTurn(game, cur); }
  return buyers;
}

function canBuyContra(game, buyerId, discardedBy) {
  const player = getPlayer(game, buyerId);
  if (player.type === "empty") return false; // empty seats never enter the contra queue
  const free = !contraNeedsPenalty(buyerId, discardedBy);
  return free || !player.hasDropped;
}

export function createEmptyGame(roomCode) {
  return {
    roomCode,
    phase: PHASE.LOBBY,
    roundIndex: 0,
    turn: "seat1",
    turnOrder: [...TURN_ORDER],
    starterSeatId: null, // A5: who starts the current round (K♥ flip on round 0, rotation after)
    openingFlip: null, // A5: round-0 flip sequence (public info) for the client animation
    openingFlipPending: false, // A5 flip gate (Phase 4 bug fix, approved option A): round 0 does not progress until clients finish the flip animation
    flipAcks: {}, // seatId -> true; server-side only (never broadcast)
    wentOutByRound: {}, // C2: roundIndex -> seatId that went out (null when the round ended by exhaustion)
    drawPile: [],
    discardPile: [],
    log: [],
    events: [], // E2: structured events (dual-format with the PT log)
    eventSeq: 0,
    scores: Array(7).fill(null),
    contra: null,
    initialDiscardOfferPending: false,
    finalRanking: null,
    ready: freshReady(),
    turnTimeoutStrikes: {}, // C7: consecutive turn-timeout failures per human seat (reset when the human acts)
    // G3 (Phase 5, approved): one difficulty level for all bots of the room,
    // chosen in the lobby (set_bot_difficulty), default Medium. botSeed seeds
    // the A14 RNG streams (crypto-random per room in production; fixed in
    // tests/simulations). The RNG states are plain numbers on the game object
    // and never leave the server (DTO whitelist).
    botDifficulty: BOT_DIFFICULTY_DEFAULT,
    botSeed: null,
    botRngState: null,
    botTimingRngState: null,
    // F6-L1 cycle guard (Phase 5): per-round map of state-signature
    // repetition counts (see botStateSignature) and its entry count.
    botSigCounts: {},
    botSigCount: 0,
    players: [makeSeat("seat1"), makeSeat("seat2"), makeSeat("seat3"), makeSeat("seat4")],
    spectators: new Set(), // socketIds of non-playing observers
  };
}

function makeSeat(id) {
  return { id, name:id, type:"empty", socketId:null, seatToken:null, cards:[], meldedGroups:[], hasDropped:false, connected:false };
}

export function publicGameStateFor(game, socketId, { spectator = false } = {}) {
  const viewer = spectator ? null : game.players.find(p => p.socketId === socketId);
  // SECURITY: whitelist DTO instead of blacklist spread. The old code used
  // `const { password, ...publicGame } = game` which leaked inviteToken (to
  // spectators too — they could mint invite links bypassing the room password),
  // botRunning, lastActivity, and the spectators Set. Also leaked player
  // socketIds. Now only explicit fields are sent.
  // inviteToken goes ONLY to seated players (needed for the Link button),
  // never to spectators.
  // PERFORMANCE: send discardTop + discardCount instead of the full discardPile
  // (which grows all round and was re-serialized per socket per action). The
  // client only ever read discardPile[0]. The contra card object is included
  // in the contra object so the client doesn't need to search the pile.
  // Log is capped to the last 30 entries (was 200) — the client only needs
  // recent entries for flight animations and the Log panel.
  const LOG_PUBLIC_CAP = 30;
  // A5 flip gate (user decisions "B" + follow-up): while the round-0 flip is
  // pending, clients must not see the round's cards yet — neither the opening
  // discard nor any hand (not even their own, not even via devtools). All of
  // it is published in the first broadcast once the gate clears.
  const flipPending = !!game.openingFlipPending;
  const contraWithCard = game.contra ? {
    ...game.contra,
    card: game.discardPile.find(c => c.id === game.contra.cardId) || null,
  } : null;
  return {
    roomCode: game.roomCode,
    phase: game.phase,
    roundIndex: game.roundIndex,
    turn: game.turn,
    turnOrder: game.turnOrder,
    starterSeatId: game.starterSeatId ?? null, // A5
    openingFlip: game.openingFlip ?? null, // A5: public flip sequence for the client animation
    openingFlipPending: flipPending, // A5 flip gate: true while the game waits for the flip animation to finish on clients
    // A5 flip gate follow-up (user decision "B"): the opening discard is NOT
    // published while the round-0 flip is pending — it is only revealed after
    // the King of Hearts decision (the first broadcast once the gate clears).
    discardTop: flipPending ? null : (game.discardPile[0] || null),
    discardCount: game.discardPile.length,
    log: game.log.slice(0, LOG_PUBLIC_CAP),
    events: (game.events || []).slice(0, LOG_PUBLIC_CAP), // E2 dual-format
    scores: game.scores,
    contra: contraWithCard,
    initialDiscardOfferPending: game.initialDiscardOfferPending,
    finalRanking: game.finalRanking,
    ready: game.ready,
    turnEndsAt: game.turnEndsAt ?? null,
    turnTimeoutMs: game.turnTimeoutMs ?? null,
    botDifficulty: game.botDifficulty || BOT_DIFFICULTY_DEFAULT, // G3: lobby selector state
    inviteToken: spectator ? undefined : game.inviteToken,
    serverNow: Date.now(),
    viewerSeatId: viewer?.id || null,
    spectator,
    spectatorCount: game.spectators?.size || 0,
    players: game.players.map(p => ({
      id: p.id,
      name: p.name,
      type: p.type,
      connected: p.connected,
      meldedGroups: p.meldedGroups,
      hasDropped: p.hasDropped,
      // User decision (follow-up to "B"): no hand cards are published while
      // the flip is pending — hands are only "dealt" to clients when the gate
      // opens (same broadcast that reveals the opening discard).
      cards: !flipPending && !spectator && p.socketId === socketId ? p.cards : [],
      cardCount: flipPending ? 0 : p.cards.length,
    })),
    drawPile: [],
    drawCount: game.drawPile.length,
  };
}

export function addHuman(game, socketId, name, preferSeatId = null) {
  const existing = game.players.find(p => p.socketId === socketId);
  if (existing) { existing.connected = true; return existing; }

  // Same player joining from a second device (e.g. PC + mobile) must not
  // occupy two seats. Without this, leaving from one device freed only that
  // device's seat while the other stayed occupied, and rejoining failed with
  // "Sala cheia".
  // SECURITY: takeover is ONLY allowed when the existing seat is DISCONNECTED.
  // Allowing takeover of a connected seat = trivial seat hijacking — anyone
  // who knows a player's display name (visible to all, including spectators)
  // could steal their seat mid-game, see their cards, and play their turns.
  // For device switching while connected, the proper flow is reconnect_room
  // with the seatToken (stored in sessionStorage on the original device).
  const normalizedName = (name || "").trim();
  if (normalizedName) {
    const sameName = game.players.find(p => p.type === "human" && p.name === normalizedName);
    if (sameName) {
      if (sameName.connected) {
        throw new GameError(ERR.NAME_TAKEN, "Esse nome já está em jogo. Se és tu, usa o link de convite ou reconeta no dispositivo original.");
      }
      sameName.socketId = socketId;
      sameName.seatToken = nanoid(18);
      sameName.connected = true;
      return sameName;
    }
  }

  // In-game join: a new real player can replace a bot seat and continue the
  // game. The human inherits the bot's cards, melds and hasDropped state —
  // only type/socketId/seatToken/name change. This lets rooms with fewer
  // than 4 real players accept reinforcements mid-game.
  // preferSeatId lets a spectator choose WHICH bot seat to claim (e.g. by
  // clicking on that bot's seat in the table). Falls back to the first bot.
  if (game.phase !== PHASE.LOBBY) {
    const botSeat = preferSeatId
      ? game.players.find(p => p.id === preferSeatId && p.type === "bot")
      : game.players.find(p => p.type === "bot");
    if (botSeat) {
      botSeat.type = "human";
      botSeat.socketId = socketId;
      botSeat.seatToken = nanoid(18);
      if (normalizedName) botSeat.name = normalizedName;
      botSeat.connected = true;
      return botSeat;
    }
    if (preferSeatId) throw new GameError(ERR.SEAT_UNAVAILABLE, "Esse lugar não está disponível");
    throw new GameError(ERR.ROOM_FULL, "Sala cheia");
  }

  const seat = game.players.find(p => p.type === "empty");
  if (!seat) throw new GameError(ERR.ROOM_FULL, "Sala cheia");
  seat.type = "human"; seat.socketId = socketId; seat.seatToken = nanoid(18); seat.name = name || `Jogador ${seat.id.replace("seat", "")}`; seat.connected = true;
  return seat;
}

export function addBot(game) {
  const seat = game.players.find(p => p.type === "empty");
  if (!seat) throw new GameError(ERR.ROOM_FULL, "Sala cheia");
  seat.type = "bot"; seat.name = `Bot ${seat.id.replace("seat","")}`; seat.connected = true;
  return seat;
}

// G3 (Phase 5, approved): the lobby selector sets ONE difficulty for all bots
// of the room. Lobby only, seated humans only, one of the shared levels.
// Persisted on the room state and exposed in the DTO (botDifficulty).
export function setBotDifficulty(game, playerId, level) {
  if (game.phase !== PHASE.LOBBY) throw new GameError(ERR.INVALID_PHASE, "A dificuldade só pode ser mudada antes de o jogo começar");
  const player = getPlayer(game, playerId);
  if (player.type !== "human") throw new GameError(ERR.HUMANS_ONLY, "Só os humanos podem mudar a dificuldade");
  if (!BOT_DIFFICULTIES.includes(level)) throw new GameError(ERR.INVALID_PAYLOAD, "Nível de dificuldade inválido");
  game.botDifficulty = level;
  logEvent(game, `${player.name} definiu a dificuldade dos bots para ${BOT_DIFFICULTY_LABELS[level]}.`, { type: "bot_difficulty", level });
  return game;
}

export function removePlayer(game, socketId, { freeSeat = false } = {}) {
  const p = game.players.find(x => x.socketId === socketId);
  if (!p) return false;
  p.connected = false;
  // An explicit leave (Sair / switching rooms) in the lobby frees the seat so
  // the room shows a vacancy again in the public room list. Disconnects keep
  // the seat for reconnects, and in-game leaves never free a seat.
  if (freeSeat && game.phase === PHASE.LOBBY) {
    Object.assign(p, makeSeat(p.id));
    if (game.ready?.start) delete game.ready.start[p.id];
    if (game.ready?.newGame) delete game.ready.newGame[p.id];
  }
  return true;
}

export function reconnectHuman(game, seatId, seatToken, socketId) {
  // Find by seatId + seatToken. The seat may be a human (normal reconnect)
  // or a bot that was converted from a disconnected human (bot takeover
  // after the reconnect grace period). Bot-converted seats keep their
  // original seatToken so the absent player can reclaim within or after
  // the grace window.
  const seat = game.players.find(p => p.id === seatId && (p.type === "human" || p.seatToken));
  // B4: constant-time seatToken comparison.
  if (seat && seatToken && safeEqual(seat.seatToken, seatToken)) {
    // If the same saved seat token is opened in another tab/window while the
    // original seat is still connected, do NOT steal that seat. This was the
    // reason two browser windows could appear to be two players but actually
    // counted as one human seat, allowing one Start click to begin the game.
    // A real page refresh normally disconnects the old socket first, so the
    // seat will be marked disconnected and can reconnect normally.
    if (seat.connected && seat.socketId && seat.socketId !== socketId) {
      throw new GameError(ERR.SEAT_CONNECTED_ELSEWHERE, "Lugar já ligado noutro separador");
    }
    // Reclaiming a bot-converted seat: convert back to human.
    if (seat.type === "bot") seat.type = "human";
    seat.socketId = socketId;
    seat.connected = true;
    return seat;
  }

  throw new GameError(ERR.RECONNECT_FAILED, "Falha na reconexão");
}

// Convert a disconnected human seat to a bot after the reconnect grace
// period expires (reason "reconnect_grace"), or after three consecutive
// turn-timeout failures (reason "timeout_strikes", C7). The seat KEEPS its
// seatToken so the original player can still reclaim it later via
// reconnectHuman (which converts bot->human). Cards, melds and hasDropped
// are preserved — the bot continues exactly where the human left off.
export function convertHumanToBot(game, seatId, { reason = "reconnect_grace" } = {}) {
  const seat = game.players.find(p => p.id === seatId && p.type === "human");
  if (!seat) return false;
  seat.type = "bot";
  seat.socketId = null;
  seat.connected = true; // bots are always "connected"
  logEvent(game, reason === "timeout_strikes"
    ? `${seat.name} foi substituído por um bot (3 tempos esgotados consecutivos).`
    : `${seat.name} foi substituído por um bot (ausência prolongado).`);
  return true;
}

// A5 flip gate (Phase 4 bug fix): clears the round-0 flip-pending state.
// Called by the socket layer when every connected human acknowledged the flip
// animation (opening_flip_done) or when the fallback timeout fires. Exported
// for tests.
export function clearOpeningFlipPending(game) {
  game.openingFlipPending = false;
  game.flipAcks = {};
  return game;
}

// A5 flip gate follow-up: the engine only RECORDS a pending flip when the
// gate is enabled. The socket layer disables this when FLIP_GATE_ENABLED=0
// (local E2E workflows) — otherwise the DTO would advertise a pending flip
// that nothing ever clears and clients would suppress turn UI all round.
let openingFlipGateEnabled = true;
export function setOpeningFlipGateEnabled(enabled) { openingFlipGateEnabled = !!enabled; }

// Phase 3 deadlock fix (user decision recorded in Phase 2): when a human
// claims or reclaims the seat whose turn is in progress while phase=BOT (the
// popup-mode bot window set by continueAfterContra), the game would deadlock —
// assertTurn rejects every human action in PHASE.BOT and syncTurnTimer arms
// no auto-play for it. Normalize BOT -> DRAW so the human gets a fresh draw
// window. No-op in tap mode (PHASE.BOT is unreachable there) and whenever the
// current seat is not a human. Called from the join_room/reconnect_room
// handlers before the state emit (which re-syncs the turn timer).
export function normalizeActiveSeatPhase(game) {
  const current = game.players.find(p => p.id === game.turn);
  if (current && current.type === "human" && game.phase === PHASE.BOT) {
    game.phase = PHASE.DRAW;
    logEvent(game, `${current.name} assumiu o lugar a meio da vez — janela de compra reaberta.`, { type: "phase_normalized", playerId: current.id });
  }
  return game;
}

// A6: ready votes exist for start, new game and next round. freshReady()
// builds a clean ballot; ensureReady() upgrades legacy/partial shapes.
function freshReady() {
  return { start: {}, newGame: {}, nextRound: {} };
}

function ensureReady(game) {
  if (!game.ready) game.ready = freshReady();
  if (!game.ready.start) game.ready.start = {};
  if (!game.ready.newGame) game.ready.newGame = {};
  if (!game.ready.nextRound) game.ready.nextRound = {};
  return game.ready;
}

function humanSeats(game) {
  // Count occupied human seats, not socket connections. A disconnected/refreshing
  // human seat is still a player and must not be ignored for Start/New Game votes.
  return game.players.filter(p => p.type === "human");
}

function readyCount(game, mode) {
  const ready = ensureReady(game)[mode] || {};
  return humanSeats(game).filter(p => ready[p.id]).length;
}

function readyNeeded(game) {
  return Math.max(1, humanSeats(game).length);
}

function allHumansReady(game, mode) {
  const humans = humanSeats(game);
  if (!humans.length) return false;
  const ready = ensureReady(game)[mode] || {};
  return humans.every(p => ready[p.id]);
}

export function startGame(game) {
  game.roundIndex = 0;
  game.scores = Array(7).fill(null);
  game.finalRanking = null;
  game.starterSeatId = null;
  game.openingFlip = null;
  game.wentOutByRound = {};
  game.ready = freshReady();
  return dealRound(game, 0);
}

export function requestStartGame(game, playerId) {
  if (game.phase !== PHASE.LOBBY) throw new GameError(ERR.GAME_STARTED, "O jogo já começou");
  // The engine deals and rotates through all 4 seats unconditionally, so a
  // game must never start with empty seats — otherwise turns and the contra
  // queue land on seats nobody controls and the game deadlocks. Fill empty
  // seats with bots before starting.
  const emptySeats = game.players.filter(p => p.type === "empty").length;
  if (emptySeats > 0) throw new GameError(ERR.SEATS_EMPTY, `Preenche os 4 lugares antes de começar (faltam ${emptySeats} ${emptySeats === 1 ? "lugar livre" : "lugares livres"} — adiciona bots)`);
  const player = getPlayer(game, playerId);
  if (player.type !== "human") throw new GameError(ERR.HUMANS_ONLY, "Só os humanos podem ficar prontos");
  const ready = ensureReady(game);
  const wasReady = !!ready.start[playerId];
  ready.start[playerId] = true;
  if (!wasReady) logEvent(game, `${player.name} está pronto para começar (${readyCount(game, "start")}/${readyNeeded(game)}).`);
  if (allHumansReady(game, "start")) return startGame(game);
  return game;
}

export function requestNewGame(game, playerId) {
  if (game.phase !== PHASE.GAME_END) throw new GameError(ERR.GAME_NOT_ENDED, "O jogo ainda não terminou");
  const player = getPlayer(game, playerId);
  if (player.type !== "human") throw new GameError(ERR.HUMANS_ONLY, "Só os humanos podem ficar prontos");
  const ready = ensureReady(game);
  const wasReady = !!ready.newGame[playerId];
  ready.newGame[playerId] = true;
  if (!wasReady) logEvent(game, `${player.name} está pronto para novo jogo (${readyCount(game, "newGame")}/${readyNeeded(game)}).`);
  if (allHumansReady(game, "newGame")) return startGame(game);
  return game;
}

// A5: the opening deal shuffle is injectable for the same reason as the
// reshuffle shuffle — seeded simulations stay reproducible and tests that
// need a deterministic starter can rig the deck (tests/helpers/dealRig.js).
let dealShuffle = shuffle;
export function setDealShuffleForTests(fn) {
  dealShuffle = typeof fn === "function" ? fn : shuffle;
}

// A5 (round 0): flip cards from the top of the deck, one per player cycling
// through turn order, until a King of Hearts appears. The player who receives
// it starts the round; every flipped card returns to the deck (reshuffled, so
// no positional information survives into the deal). The full sequence is
// recorded in game.openingFlip — public information in the real game — so the
// client can animate it (approved visual) and everyone sees the same cards.
function flipForKingOfHearts(game) {
  const order = game.turnOrder;
  const flipped = [];
  let starter = order[0];
  let found = false;
  let i = 0;
  while (game.drawPile.length > 0 && i < 1000) {
    const card = game.drawPile.shift();
    const seatId = order[i % order.length];
    flipped.push({ card, seatId });
    i++;
    if (card.value === "K" && card.suit === "♥") { starter = seatId; found = true; break; }
  }
  game.drawPile = dealShuffle([...game.drawPile, ...flipped.map(f => f.card)]);
  game.flipSeq = (game.flipSeq || 0) + 1;
  game.openingFlip = { id: `flip-${game.flipSeq}`, cards: flipped, starterSeatId: starter };
  const starterName = getPlayer(game, starter).name;
  logEvent(game, found
    ? `A virar cartas para definir o inicial: Rei de Copas na ${flipped.length}.ª carta — ${starterName} começa a mão.`
    : `A virar cartas para definir o inicial: nenhum Rei de Copas saiu — ${starterName} começa por omissão.`,
  { type: "opening_flip", starterSeatId: starter, flips: flipped.length });
  return starter;
}

// Turn order of a round derived from its starting player (A5) — used where
// the old code assumed a fixed seat1 (e.g. the exhaustion tie-break).
function rotatedOrder(game, starterId) {
  const idx = game.turnOrder.indexOf(starterId);
  if (idx < 0) return game.turnOrder;
  return [...game.turnOrder.slice(idx), ...game.turnOrder.slice(0, idx)];
}

export function dealRound(game, roundIndex) {
  // C4: bounds check — roundIndex must be an integer within ROUNDS and the
  // deck must hold enough cards for the deal (4 hands + opening discard).
  if (!Number.isInteger(roundIndex) || roundIndex < 0 || roundIndex >= ROUNDS.length) {
    throw new GameError(ERR.INVALID_ROUND, "Ronda inválida");
  }
  game.roundIndex = roundIndex;
  const round = ROUNDS[roundIndex];
  // Log/events reset up front so the A5 flip lines survive into the new round
  // log (the round header is unshifted on top at the end, newest first).
  game.log = [];
  game.events = [];
  game.eventSeq = 0;
  // A3/C6: the deal also draws from game.drawPile through the same
  // reshuffle-aware primitive as every other draw path. The C4 bounds check
  // below guarantees enough cards, so the null guards are defense-in-depth
  // and always fail loud (never a silent short deal).
  game.drawPile = dealShuffle(buildDeck());
  const needed = round.cards * game.turnOrder.length + 1;
  if (game.drawPile.length < needed) {
    throw new GameError(ERR.INVALID_ROUND, "Baralho insuficiente para distribuir a ronda");
  }
  // A5: starting player, derived from state instead of a fixed seat1.
  // Round 0 — flip until a King of Hearts appears (flipForKingOfHearts).
  // Later rounds — the starter rotates to the right: the next seat in
  // TURN_ORDER, the same direction play runs (the client maps "next in turn
  // order" to the physically right neighbour), without inverting play.
  game.openingFlip = null;
  game.openingFlipPending = false;
  game.flipAcks = {};
  game.botSigCounts = {}; // F6-L1 cycle guard: per-round signature counts
  game.botSigCount = 0;
  const starter = roundIndex === 0
    ? flipForKingOfHearts(game)
    : (game.starterSeatId ? nextTurn(game, game.starterSeatId) : game.turnOrder[0]);
  game.starterSeatId = starter;
  // A5 flip gate (Phase 4 bug fix, user-approved option A): while the round-0
  // flip animation plays on the clients, the game must NOT progress (no bots,
  // no turn timers, no actions). The socket layer enforces the gate; the engine
  // only records the pending state. Bot-only rooms (simulations) never pend.
  if (roundIndex === 0 && openingFlipGateEnabled && game.openingFlip && game.players.some(p => p.type === "human")) {
    game.openingFlipPending = true;
    game.flipAcks = {};
  }
  game.players.forEach(p => { p.cards = []; p.meldedGroups = []; p.hasDropped = false; });
  game.discardPile = [];
  const dealOne = () => {
    const card = takeFromDeck(game);
    if (!card) throw new GameError(ERR.INVALID_ROUND, "Baralho insuficiente para distribuir a ronda");
    return card;
  };
  for (let c = 0; c < round.cards; c++) {
    for (const seatId of game.turnOrder) getPlayer(game, seatId).cards.push(dealOne());
  }
  game.discardPile = [dealOne()];
  game.turn = starter;
  game.phase = PHASE.DRAW;
  game.contra = null;
  game.finalRanking = null;
  game.ready = freshReady();
  game.initialDiscardOfferPending = true;
  game.log.unshift(`${round.label} — ${round.cards} cartas. ${label(game.discardPile[0])} abre o descarte. ${getPlayer(game, starter).name} começa.`);
  return game;
}

// A3/C6 — single deck-draw path. Every way a card leaves the deck (human
// draw, bot draw, contra penalty, auto-play, initial-offer auto-draw and the
// opening deal) goes through takeFromDeck/drawFromDeck. An empty deck never
// throws and never silently skips: it reshuffles the discard pile (keeping
// the top discard) or, if there are not enough cards even after that, ends
// the round scored. Test hook: simulations inject a seeded shuffle so
// reshuffles stay reproducible per seed (mirrors setContraMode).
let reshuffleShuffle = shuffle;
export function setReshuffleShuffleForTests(fn) {
  reshuffleShuffle = typeof fn === "function" ? fn : shuffle;
}

function reshuffleDiscardIntoDeck(game) {
  // A3: the top discard stays visible; the rest of the pile becomes the new
  // deck. Returns how many cards were recycled (0 when there is nothing to
  // reshuffle).
  if (game.discardPile.length <= 1) return 0;
  const top = game.discardPile[0];
  const rest = game.discardPile.slice(1);
  game.discardPile = [top];
  game.drawPile = reshuffleShuffle(rest);
  logEvent(game, `Baralho esgotado: ${rest.length} cartas do descarte baralhadas formam um novo monte (topo do descarte mantido).`, { type: "reshuffle", count: rest.length });
  return rest.length;
}

// Takes one card off the deck, reshuffling first when the deck is empty.
// Returns null when there are no cards left even after the reshuffle —
// callers must treat null as "the round is over", never as a silent skip.
function takeFromDeck(game) {
  if (game.drawPile.length === 0) reshuffleDiscardIntoDeck(game);
  return game.drawPile.shift() ?? null;
}

// A3/C6: the one gameplay draw path. Draws a card into the player's hand; on
// total exhaustion ends the round scored (see endRoundByExhaustion) and
// returns null. Never throws "Monte vazio".
export function drawFromDeck(game, playerId) {
  const card = takeFromDeck(game);
  if (!card) {
    endRoundByExhaustion(game);
    return null;
  }
  getPlayer(game, playerId).cards.push(card);
  return card;
}

// A3: total deck exhaustion (even after the reshuffle) ends the round and it
// is scored. Per the approved decision, the hand is won by the player with
// the fewest points in hand (ties broken by turn order) — nobody went out,
// so this mirrors the usual rummy rule for an exhausted stock.
// Shared scored ending for rounds that end WITHOUT anybody going out (deck
// exhaustion A3, no-progress guard F6-L1): the hand is won by the player with
// the fewest points in hand, ties broken by turn order from the round starter
// (A5); nobody went out, so wentOut is recorded as null for the C2 tie-break.
function endRoundByFewestPoints(game, message, event) {
  let winnerId = null;
  let bestPoints = Infinity;
  const order = game.starterSeatId ? rotatedOrder(game, game.starterSeatId) : game.turnOrder;
  for (const seatId of order) {
    const p = getPlayer(game, seatId);
    if (p.type === "empty") continue;
    const points = p.cards.reduce((sum, c) => sum + cardPoints(c), 0);
    if (points < bestPoints) { bestPoints = points; winnerId = p.id; }
  }
  logEvent(game, message, event);
  if (winnerId) return endRound(game, winnerId, { wentOut: false });
  return game;
}

function endRoundByExhaustion(game) {
  return endRoundByFewestPoints(game,
    "Baralho esgotado sem cartas suficientes — a mão termina e é pontuada.",
    { type: "deck_exhaustion" });
}

function drawDeckDirect(game, playerId) {
  const player = getPlayer(game, playerId);
  // A3/C6: single draw path. On total exhaustion the round already ended
  // scored inside drawFromDeck — nothing left to set up here.
  const card = drawFromDeck(game, playerId);
  if (!card) return game;
  game.turn = playerId;
  game.phase = PHASE.DISCARD;
  logEvent(game, `${player.name} pegou uma carta do baralho.`, { type: "draw", source: "deck", playerId });
  return game;
}

export function drawDeck(game, playerId) {
  assertTurn(game, playerId, PHASE.DRAW);

  // Special start-of-round rule: when the opening discard is still untouched and
  // the first player chooses the deck instead, the other players get a contra
  // chance for that opening discard first. After that queue resolves, this same
  // player automatically draws from the deck and goes to discard phase.
  if (game.initialDiscardOfferPending && game.discardPile[0]) {
    game.initialDiscardOfferPending = false;
    return startInitialDiscardOffers(game, game.discardPile[0], playerId, "drawDeck");
  }

  return drawDeckDirect(game, playerId);
}

export function drawDiscard(game, playerId) {
  assertTurn(game, playerId, PHASE.DRAW);
  game.initialDiscardOfferPending = false;
  const player = getPlayer(game, playerId);
  const card = game.discardPile.shift();
  if (!card) throw new GameError(ERR.DISCARD_EMPTY, "Descarte vazio");
  player.cards.push(card);
  game.phase = PHASE.DISCARD;
  logEvent(game, `${player.name} pegou ${label(card)} do descarte.`, { type: "draw", source: "discard", playerId, cardId: card.id });
  return game;
}

export function discardCard(game, playerId, cardId) {
  assertTurn(game, playerId, PHASE.DISCARD);
  const player = getPlayer(game, playerId);
  const idx = player.cards.findIndex(c => c.id === cardId);
  if (idx < 0) throw new GameError(ERR.CARD_NOT_IN_HAND, "Carta não está na mão");
  const [card] = player.cards.splice(idx, 1);
  game.discardPile.unshift(card);
  game.initialDiscardOfferPending = false;
  logEvent(game, `${player.name} descartou ${label(card)}.`, { type: "discard", playerId, cardId: card.id });
  if (player.hasDropped && player.cards.length === 0) return endRound(game, playerId);
  return startContraOffers(game, card, playerId);
}

function startContraOffers(game, card, discardedBy) {
  const normalNext = nextTurn(game, discardedBy);
  const queue = contraBuyersAfterDiscard(game, discardedBy).filter(id => canBuyContra(game, id, discardedBy));
  if (!card || queue.length === 0) return continueAfterContra(game, normalNext, false, null);
  game.contra = { cardId: card.id, discardedBy, pendingTurn: normalNext, queue };
  game.turn = queue[0];
  game.phase = PHASE.CONTRA;
  return game;
}

function startInitialDiscardOffers(game, card, pendingPlayerId, afterAction) {
  // Opening discard has no real discarder, so everyone after the first player
  // gets a contra chance in normal turn order. Because it is not from their
  // immediate previous player, any buyer takes a penalty card.
  const queue = [];
  let cur = nextTurn(game, pendingPlayerId);
  while (cur !== pendingPlayerId) {
    if (canBuyContra(game, cur, "initial")) queue.push(cur);
    cur = nextTurn(game, cur);
  }

  if (!card || queue.length === 0) {
    return afterAction === "drawDeck" ? drawDeckDirect(game, pendingPlayerId) : continueAfterContra(game, pendingPlayerId, false, null);
  }

  logEvent(game, `Carta inicial ${label(card)} disponível antes de ${getPlayer(game, pendingPlayerId).name} pegar do baralho.`);
  game.contra = { cardId: card.id, discardedBy:"initial", pendingTurn: pendingPlayerId, queue, afterAction };
  game.turn = queue[0];
  game.phase = PHASE.CONTRA;
  return game;
}

export function buyContra(game, playerId) {
  if (game.phase !== PHASE.CONTRA || game.turn !== playerId || game.contra?.queue?.[0] !== playerId) throw new GameError(ERR.NOT_YOUR_DECISION, "Não é a tua decisão");
  const cardId = game.contra.cardId;
  const cardIdx = game.discardPile.findIndex(c => c.id === cardId);
  if (cardIdx < 0) return continueAfterContra(game, game.contra.pendingTurn, false, null);
  const [card] = game.discardPile.splice(cardIdx, 1);
  const player = getPlayer(game, playerId);
  player.cards.push(card);
  const needsPenalty = contraNeedsPenalty(playerId, game.contra.discardedBy);
  // A3/C6: the penalty card goes through the single draw path — reshuffle
  // when the deck is empty; if there are no cards left even after that, the
  // round ends scored right here (the penalty is never silently omitted).
  const penalty = needsPenalty ? drawFromDeck(game, playerId) : null;
  if (needsPenalty && !penalty) {
    logEvent(game, `${player.name} pegou ${label(card)} do descarte fora de vez, mas o baralho esgotou — a mão termina.`,
      { type: "contra_buy", playerId, cardId: card.id, penalty: false });
    return game;
  }
  logEvent(game, needsPenalty ? `${player.name} pegou ${label(card)} do descarte fora de vez + multa.` : `${player.name} pegou ${label(card)} do descarte fora de vez sem multa.`,
    { type: "contra_buy", playerId, cardId: card.id, penalty: needsPenalty && !!penalty });
  const wasNormalNext = playerId === game.contra.pendingTurn && !needsPenalty;
  return continueAfterContra(game, game.contra.pendingTurn, wasNormalNext);
}

export function passContra(game, playerId) {
  if (game.phase !== PHASE.CONTRA || game.turn !== playerId || game.contra?.queue?.[0] !== playerId) throw new GameError(ERR.NOT_YOUR_DECISION, "Não é a tua decisão");
  const [, ...rest] = game.contra.queue;
  // E2: passes were historically silent in the PT log; record the structured
  // event without adding a log line (message = null).
  logEvent(game, null, { type: "contra_pass", playerId });
  if (rest.length === 0) return continueAfterContra(game, game.contra.pendingTurn, false);
  game.contra.queue = rest;
  game.turn = rest[0];
  return game;
}

function continueAfterContra(game, nextPlayerId, mustDiscard) {
  const afterAction = game.contra?.afterAction || null;
  game.contra = null;

  if (afterAction === "drawDeck") {
    return drawDeckDirect(game, nextPlayerId);
  }

  // Tap mode: the next player already chose the deck by tapping it to pass,
  // so when the window resolves the deck card is dealt automatically — no
  // DRAW-phase choice, and the discarded card stays on the pile. Popup mode
  // keeps the classic DRAW-phase choice.
  if (getContraMode() === "tap" && !mustDiscard) {
    // A3/C6: drawDeckDirect no longer throws on an empty deck — the single
    // draw path reshuffles or ends the round scored — so no fallback is
    // needed here.
    return drawDeckDirect(game, nextPlayerId);
  }

  game.turn = nextPlayerId;
  const next = getPlayer(game, nextPlayerId);
  game.phase = mustDiscard ? PHASE.DISCARD : (next.type === "bot" ? PHASE.BOT : PHASE.DRAW);
  return game;
}

export function meldCards(game, playerId, cardIds) {
  assertTurn(game, playerId, PHASE.DISCARD);
  const player = getPlayer(game, playerId);
  if (player.hasDropped) throw new GameError(ERR.ALREADY_OPENED, "Já abriste nesta mão.");
  // SECURITY: reject duplicate cardIds — without this, a malicious client can
  // send ["A","A","A","B","B","B"] with only 2 real cards and fabricate a valid
  // 6-card contract (phantom cards). PoC-confirmed exploit.
  if (!Array.isArray(cardIds) || new Set(cardIds).size !== cardIds.length) {
    throw new GameError(ERR.INVALID_CARDS, "Cartas selecionadas inválidas");
  }
  const selected = cardIds.map(id => player.cards.find(c => c.id === id));
  if (selected.some(c => !c)) throw new GameError(ERR.INVALID_CARDS, "Cartas selecionadas inválidas");
  const result = validateContract(selected, ROUNDS[game.roundIndex]);
  if (result.exhausted) {
    // A8 (approved report): deadline exhaustion is LOUD — explicit error code
    // + telemetry, never a silent "invalid contract".
    logEvent(game, `${player.name} tentou abrir um contrato grande demais — a validação excedeu o tempo limite.`, { type: "contract_search_exhausted", playerId: player.id, mode: "human" });
    throw new GameError(ERR.CONTRACT_SEARCH_EXHAUSTED, result.reason);
  }
  if (!result.valid) throw new GameError(ERR.INVALID_CONTRACT, result.reason);
  const idSet = new Set(cardIds);
  player.cards = player.cards.filter(c => !idSet.has(c.id));
  player.meldedGroups = result.melds.map(normalizeMeldGroup);
  player.hasDropped = true;
  logEvent(game, `${player.name} abriu ${result.melds.length} grupo(s).`, { type: "meld", playerId, groups: result.melds.length });
  if (player.cards.length === 0) return endRound(game, playerId);
  return game;
}

export function reorderHand(game, playerId, cardIds) {
  const player = getPlayer(game, playerId);
  if (!Array.isArray(cardIds)) throw new GameError(ERR.INVALID_ORDER, "Ordem de cartas inválida");
  // SECURITY: reject duplicate cardIds — without this, ["A","A","B"] for a
  // 3-card hand [A,B,C] passes length+membership checks and results in
  // [A,A,B]: card C destroyed, card A duplicated (can be discarded twice).
  if (new Set(cardIds).size !== cardIds.length) throw new GameError(ERR.INVALID_ORDER, "Ordem de cartas inválida");
  const currentIds = new Set(player.cards.map(c => c.id));
  if (cardIds.length !== player.cards.length || cardIds.some(id => !currentIds.has(id))) throw new GameError(ERR.INVALID_ORDER, "Ordem de cartas inválida");
  const byId = new Map(player.cards.map(c => [c.id, c]));
  player.cards = cardIds.map(id => byId.get(id));
  return game;
}

export function addToMeld(game, playerId, cardId, targetPlayerId, groupIndex, side = null) {
  assertTurn(game, playerId, PHASE.DISCARD);
  const player = getPlayer(game, playerId);
  if (!player.hasDropped) throw new GameError(ERR.MUST_OPEN_FIRST, "Só podes acrescentar cartas depois de abrir.");
  const cardIdx = player.cards.findIndex(c => c.id === cardId);
  if (cardIdx < 0) throw new GameError(ERR.CARD_NOT_IN_HAND, "Carta não está na mão");
  const target = getPlayer(game, targetPlayerId);
  const group = validGroupIndex(target, groupIndex) ? target.meldedGroups[groupIndex] : null;
  if (!target.hasDropped || !group) throw new GameError(ERR.INVALID_GROUP, "Grupo de destino inválido");
  const rawCard = player.cards[cardIdx];
  const card = rawCard.isJoker && side ? { ...rawCard, __seqSide: side } : rawCard;
  if (!canAddCardToMeld(group, card)) throw new GameError(ERR.CARD_DOES_NOT_FIT, "Essa carta não encaixa nesse grupo.");
  player.cards.splice(cardIdx, 1);
  group.cards.push(card);
  target.meldedGroups[groupIndex] = normalizeMeldGroup(group);
  logEvent(game, `${player.name} acrescentou ${label(rawCard)} às cartas abertas de ${target.name}.`, { type: "add_to_meld", playerId, targetPlayerId });
  if (player.hasDropped && player.cards.length === 0) return endRound(game, playerId);
  return game;
}

// Add several cards to one open meld group in a single atomic action.
// Validates every card against the group as it grows (so extending a
// sequence step by step works); if any card does not fit, nothing changes.
// Jokers try both sequence sides automatically.
export function addToMeldMany(game, playerId, cardIds, targetPlayerId, groupIndex) {
  assertTurn(game, playerId, PHASE.DISCARD);
  const player = getPlayer(game, playerId);
  if (!player.hasDropped) throw new GameError(ERR.MUST_OPEN_FIRST, "Só podes acrescentar cartas depois de abrir.");
  if (!Array.isArray(cardIds) || !cardIds.length) throw new GameError(ERR.INVALID_CARDS, "Cartas inválidas");
  const target = getPlayer(game, targetPlayerId);
  const original = validGroupIndex(target, groupIndex) ? target.meldedGroups[groupIndex] : null;
  if (!target.hasDropped || !original) throw new GameError(ERR.INVALID_GROUP, "Grupo de destino inválido");

  let group = original;
  const remaining = [...player.cards];
  const placed = [];
  for (const id of cardIds) {
    const idx = remaining.findIndex(c => c.id === id);
    if (idx < 0) throw new GameError(ERR.CARD_NOT_IN_HAND, "Carta não está na mão");
    const rawCard = remaining[idx];
    const candidates = rawCard.isJoker
      ? [rawCard, { ...rawCard, __seqSide: "left" }, { ...rawCard, __seqSide: "right" }]
      : [rawCard];
    const fit = candidates.find(c => canAddCardToMeld(group, c));
    if (!fit) throw new GameError(ERR.CARD_DOES_NOT_FIT, `${label(rawCard)} não encaixa nesse grupo.`);
    group = normalizeMeldGroup({ ...group, cards: [...group.cards, fit] });
    remaining.splice(idx, 1);
    placed.push(rawCard);
  }

  const ids = new Set(cardIds);
  player.cards = player.cards.filter(c => !ids.has(c.id));
  target.meldedGroups[groupIndex] = group;
  logEvent(game, `${player.name} acrescentou ${placed.map(label).join(", ")} às cartas abertas de ${target.name}.`, { type: "add_to_meld", playerId, targetPlayerId, count: placed.length });
  if (player.cards.length === 0) return endRound(game, playerId);
  return game;
}

function cardFitsAnyPublicMeld(game, card) {
  if (!card) return false;
  for (const target of game.players) {
    if (!target.hasDropped || !target.meldedGroups?.length) continue;
    for (const group of target.meldedGroups) {
      if (canAddCardToMeld(group, card)) return true;
    }
  }
  return false;
}

// F1 expanded (Phase 5): would a penalty card be available for a contra buy
// right now? The penalty is drawn AFTER the contra card leaves the discard
// pile, so availability = deck non-empty OR the A3 reshuffle can still provide
// a card (more than one card would remain in the pile after the buy; the
// reshuffle keeps the top and recycles the rest). Bots never buy with a
// penalty when this is false — the buy would only end the round scored via
// exhaustion (the A3 rule itself stays intact for every draw path).
export function penaltyCardAvailable(game) {
  if (game.drawPile.length > 0) return true;
  const remainingAfterBuy = game.discardPile.length - 1; // the contra card leaves the pile
  return remainingAfterBuy > 1;
}

export function playBotContraDecision(game, botId) {
  const bot = getPlayer(game, botId);
  if (game.phase !== PHASE.CONTRA || game.turn !== botId || bot.type !== "bot") return game;
  const seqBefore = game.eventSeq || 0;
  const result = playBotContraDecisionInner(game, botId);
  if ((game.eventSeq || 0) !== seqBefore) sampleCycleSignature(game);
  return result;
}

function playBotContraDecisionInner(game, botId) {
  const bot = getPlayer(game, botId);
  if (game.phase !== PHASE.CONTRA || game.turn !== botId || bot.type !== "bot") return game;

  const level = getBotLevel(game, bot);
  const card = game.discardPile.find(c => c.id === game.contra?.cardId);
  const discardedBy = game.contra?.discardedBy;
  const needsPenalty = contraNeedsPenalty(botId, discardedBy);
  const canBuy = canBuyContra(game, botId, discardedBy);

  // Legality guard (all levels): never buy with a penalty when no penalty card
  // is available even after the A3 reshuffle. Free pickups are always allowed.
  if (canBuy && needsPenalty && !penaltyCardAvailable(game)) return passContra(game, botId);

  if (level === "easy") {
    // G3 Easy (approved): random legal decision — buy or pass with equal
    // probability, drawn from the game's seeded RNG stream (A14).
    if (canBuy && nextBotRandom(game) < 0.5) return buyContra(game, botId);
    return passContra(game, botId);
  }

  // Important rule for bots that already opened/melded:
  // they cannot buy contra with pena, but they SHOULD take the normal previous
  // player's discard without pena when that card can immediately be placed on
  // any public meld. Example: Bot 3 discards 3, Bot 4 already has a trio of 3s;
  // Bot 4 should take the 3 without pena, place it on that trio, then discard.
  const isFreePickup = !needsPenalty;
  const immediatelyFitsMeld = isFreePickup && bot.hasDropped && cardFitsAnyPublicMeld(game, card);

  if (canBuy && (immediatelyFitsMeld || shouldBotBuyContra(bot.cards, card, ROUNDS[game.roundIndex], needsPenalty, () => {
    logEvent(game, `${bot.name} excedeu o tempo limite a avaliar a compra de contra — decide pela heurística.`, { type: "contract_search_exhausted", playerId: bot.id, mode: "contra" });
  }))) {
    return buyContra(game, botId);
  }

  return passContra(game, botId);
}

// G3 Easy (approved): a uniformly random LEGAL plan per turn, drawn from the
// game's seeded RNG stream (A14). Legality is by construction — plans and
// cards are enumerated from the bot's real hand and the current table state,
// so an Easy bot can never play a card it does not hold, never open an invalid
// contract and never buy a contra it cannot legally pay for. The A2 opening
// offer flow is preserved exactly (take the initial card or draw from the deck
// and open the contra queue).
function playBotTurnEasy(game, bot) {
  const round = ROUNDS[game.roundIndex];
  const rng = makeBotRng(game);
  const botId = bot.id;
  if (game.phase === PHASE.BOT || game.phase === PHASE.DRAW) {
    const takeDiscard = game.discardPile.length > 0 && rng() < 0.5;
    if (game.initialDiscardOfferPending && game.discardPile[0]) {
      if (takeDiscard) {
        game.initialDiscardOfferPending = false;
        const card = game.discardPile.shift();
        bot.cards.push(card);
        logEvent(game, `${bot.name} pegou ${label(card)} do descarte.`, { type: "draw", source: "discard", playerId: botId, cardId: card.id });
      } else {
        game.initialDiscardOfferPending = false;
        return startInitialDiscardOffers(game, game.discardPile[0], botId, "drawDeck");
      }
    } else if (takeDiscard) {
      const card = game.discardPile.shift();
      bot.cards.push(card);
      logEvent(game, `${bot.name} pegou ${label(card)} do descarte.`, { type: "draw", source: "discard", playerId: botId, cardId: card.id });
    } else {
      // A3/C6: single draw path — reshuffle on an empty deck; total exhaustion
      // ends the round scored (no silent skip).
      const card = drawFromDeck(game, botId);
      if (!card) return game;
      logEvent(game, `${bot.name} pegou do baralho.`, { type: "draw", source: "deck", playerId: botId, cardId: card.id });
    }
  }
  // Discard window: enumerate the legal plans and pick one uniformly.
  const plans = [];
  if (!bot.hasDropped) {
    const result = findContractMelds(bot.cards, round);
    if (result.valid) plans.push({ open: result.melds });
  }
  if (bot.hasDropped && bot.cards.some(c => cardFitsAnyPublicMeld(game, c))) plans.push({ placeAll: true });
  plans.push({}); // plain discard is always legal
  const plan = plans[Math.floor(rng() * plans.length)];
  if (plan.open) {
    const used = new Set(plan.open.flatMap(g => g.cards.map(c => c.id)));
    bot.cards = bot.cards.filter(c => !used.has(c.id));
    bot.meldedGroups = plan.open.map(normalizeMeldGroup);
    bot.hasDropped = true;
    logEvent(game, `${bot.name} abriu.`, { type: "meld", playerId: botId, groups: plan.open.length });
    if (bot.cards.length === 0) return endRound(game, botId); // A4: out without final discard
  }
  if (plan.placeAll) {
    game = tryAutoPlaceOnMelds(game, botId);
    if (bot.hasDropped && bot.cards.length === 0) return endRound(game, botId);
  }
  if (bot.cards.length === 0) return game; // defensive; unreachable after the checks above
  const discard = bot.cards[Math.floor(rng() * bot.cards.length)];
  bot.cards = bot.cards.filter(c => c.id !== discard.id);
  game.discardPile.unshift(discard);
  logEvent(game, `${bot.name} descartou ${label(discard)}.`, { type: "discard", playerId: botId, cardId: discard.id });
  if (bot.hasDropped && bot.cards.length === 0) return endRound(game, botId);
  return startContraOffers(game, discard, botId);
}

// F6-L1 cycle guard wrapper (Phase 5, user-approved mechanism): after each bot
// ACTION (full turn or contra decision — cycles can repeat in CONTRA phase, so
// both are sampled), count repetitions of the current count-level state
// signature within the round. At the approved limit the round ends SCORED with
// the same rule as deck exhaustion (fewest hand points, turn-order tie-break
// from the starter, nobody went out) — bot decision cycles can no longer run
// forever. Only actions that actually changed the game are sampled (no-op
// calls never feed the counter), and the map resets every deal.
// Returns the (possibly mutated) game; ends the round when the limit hits.
function sampleCycleSignature(game) {
  if (game.phase === PHASE.ROUND_END || game.phase === PHASE.GAME_END) return game;
  const sig = botStateSignature(game);
  const counts = game.botSigCounts || (game.botSigCounts = {});
  let seen = counts[sig];
  if (seen === undefined) {
    if ((game.botSigCount || 0) >= SIG_MAP_CAP) return game; // map full: only known signatures keep counting
    seen = 0;
    game.botSigCount = (game.botSigCount || 0) + 1;
  }
  seen += 1;
  counts[sig] = seen;
  if (seen >= cycleRepeatLimit) {
    return endRoundByFewestPoints(game,
      `Ronda terminada por ciclo de decisões de bots: a mesma situação repetiu-se ${seen} vezes sem progresso — a mão é pontuada.`,
      { type: "cycle_end", repeats: seen });
  }
  return game;
}

export function playBotTurn(game, botId) {
  const bot = getPlayer(game, botId);
  if (bot.type !== "bot") return game;
  const seqBefore = game.eventSeq || 0;
  const result = playBotTurnInner(game, botId);
  if ((game.eventSeq || 0) !== seqBefore) sampleCycleSignature(game);
  return result;
}

function playBotTurnInner(game, botId) {
  const bot = getPlayer(game, botId);
  if (bot.type !== "bot") return game;
  const level = getBotLevel(game, bot);
  if (level === "easy") return playBotTurnEasy(game, bot);
  const round = ROUNDS[game.roundIndex];
  // A14: every random decision draws from the game's seeded RNG stream.
  const rng = makeBotRng(game);
  // A12 (Hard only): opponent model built from public information.
  const model = level === "hard" ? buildOpponentModel(game, botId) : null;
  // A14 (approved): Medium breaks ties randomly with p=0.15, Hard with p=0.05.
  const tieProbability = level === "hard" ? 0.05 : 0.15;
  if (game.phase === PHASE.BOT || game.phase === PHASE.DRAW) {
    const source = chooseDrawSource(bot.cards, game.discardPile[0], round);
    if (game.initialDiscardOfferPending && game.discardPile[0]) {
      // A2: bots follow the same opening-discard flow as humans instead of
      // silently skipping the offer — they take the initial card directly
      // when their draw heuristic wants it, or draw from the deck, which
      // opens the contra queue for the other players (startInitialDiscardOffers,
      // afterAction "drawDeck" — the bot auto-draws once the queue resolves).
      if (source === "discard") {
        game.initialDiscardOfferPending = false;
        const card = game.discardPile.shift();
        bot.cards.push(card);
        logEvent(game, `${bot.name} pegou ${label(card)} do descarte.`, { type: "draw", source: "discard", playerId: bot.id, cardId: card.id });
      } else {
        // Mirror drawDeck: the offer is consumed once the queue opens.
        game.initialDiscardOfferPending = false;
        return startInitialDiscardOffers(game, game.discardPile[0], bot.id, "drawDeck");
      }
    } else if (source === "discard" && game.discardPile.length) {
      const card = game.discardPile.shift();
      bot.cards.push(card);
      logEvent(game, `${bot.name} pegou ${label(card)} do descarte.`, { type: "draw", source: "discard", playerId: bot.id, cardId: card.id });
    } else {
      // A3/C6: bot deck draws go through the single path — reshuffle on an
      // empty deck; total exhaustion ends the round scored (no silent skip).
      const card = drawFromDeck(game, bot.id);
      if (!card) return game;
      logEvent(game, `${bot.name} pegou do baralho.`, { type: "draw", source: "deck", playerId: bot.id, cardId: card.id });
    }
  }
  if (!bot.hasDropped) {
    // A9/A10 (approved): open the contract that moves the most points out of
    // the hand — highest-value melds first, jokers spent when they reduce the
    // points left in hand (descriptor order "points" in the shared engine,
    // same 100 ms deadline and loud exhaustion as every other path).
    const result = findContractMelds(bot.cards, round, { order: "points" });
    if (result.exhausted) {
      logEvent(game, `${bot.name} excedeu o tempo limite a procurar contrato — não abre nesta volta.`, { type: "contract_search_exhausted", playerId: bot.id, mode: "bot" });
    }
    if (result.valid) {
      const used = new Set(result.melds.flatMap(g => g.cards.map(c => c.id)));
      bot.cards = bot.cards.filter(c => !used.has(c.id));
      bot.meldedGroups = result.melds.map(normalizeMeldGroup);
      bot.hasDropped = true;
      logEvent(game, `${bot.name} abriu.`, { type: "meld", playerId: bot.id, groups: result.melds.length });
    }
  }
  game = tryAutoPlaceOnMelds(game, botId);
  if (bot.hasDropped && bot.cards.length === 0) return endRound(game, botId);
  const discard = chooseBestDiscard(bot.cards, round, { rng, tieProbability, model });
  if (!discard) return game;
  bot.cards = bot.cards.filter(c => c.id !== discard.id);
  game.discardPile.unshift(discard);
  logEvent(game, `${bot.name} descartou ${label(discard)}.`, { type: "discard", playerId: bot.id, cardId: discard.id });
  if (bot.hasDropped && bot.cards.length === 0) return endRound(game, botId);
  return startContraOffers(game, discard, botId);
}

// Turn timer: when a human runs out of time on a decision window (draw,
// discard or contra), play that window automatically so an idle or
// disconnected player never deadlocks the table. Draw -> draw from the deck
// (the single draw path reshuffles the discard when the deck is empty, or
// ends the round scored on total exhaustion); contra -> pass; discard -> the
// A1 approved shared policy, executed in full within this one timeout window
// (user decision, Phase 3): open a valid contract, place cards on public
// melds, go out if the hand empties, otherwise discard the least useful card.
// Returns true if a move was made.
export function autoPlayTurn(game) {
  const player = getPlayer(game, game.turn);
  if (player.type !== "human") return false;
  if (game.phase === PHASE.DRAW) {
    logEvent(game, `Tempo esgotado: ${player.name} pega automaticamente.`);
    // A3/C6: drawDeck never throws "Monte vazio" anymore — the single draw
    // path reshuffles or ends the round scored.
    drawDeck(game, player.id);
    return true;
  }
  if (game.phase === PHASE.DISCARD) {
    const round = ROUNDS[game.roundIndex];
    if (!player.hasDropped) {
      // A1: reuse the botAI contract search instead of duplicating logic.
      const result = findContractMelds(player.cards, round);
      if (result.exhausted) {
        logEvent(game, `Tempo esgotado: a procura de contrato de ${player.name} excedeu o tempo limite — segue para encaixe/descarte.`, { type: "contract_search_exhausted", playerId: player.id, mode: "autoplay" });
      }
      const contractIds = result.valid ? result.melds.flatMap(g => g.cards.map(c => c.id)) : [];
      // A8 (approved report): NO card cap — any contract the engine finds
      // within the deadline can be opened by auto-play, exactly like a human.
      if (result.valid) {
        logEvent(game, `Tempo esgotado: ${player.name} abre o contrato automaticamente.`);
        try {
          meldCards(game, player.id, contractIds);
        } catch (e) {
          // The exact re-validation inside meldCards hit the deadline: loud
          // telemetry, then fall through to place/discard (no mutation happened).
          if (e?.code !== ERR.CONTRACT_SEARCH_EXHAUSTED) throw e;
          logEvent(game, `Tempo esgotado: a abertura automática de ${player.name} excedeu o tempo limite — segue para encaixe/descarte.`, { type: "contract_search_exhausted", playerId: player.id, mode: "autoplay" });
        }
        if (game.phase !== PHASE.DISCARD) return true; // hand emptied — round ended
      }
    }
    game = tryAutoPlaceOnMelds(game, player.id);
    if (player.hasDropped && player.cards.length === 0) {
      logEvent(game, `Tempo esgotado: ${player.name} ficou sem cartas e vence a mão.`);
      endRound(game, player.id);
      return true;
    }
    const card = chooseBestDiscard(player.cards, round);
    if (!card) return false;
    logEvent(game, `Tempo esgotado: ${player.name} descarta ${label(card)} automaticamente.`);
    discardCard(game, player.id, card.id);
    return true;
  }
  if (game.phase === PHASE.CONTRA) {
    logEvent(game, `Tempo esgotado: ${player.name} passa automaticamente.`);
    passContra(game, player.id);
    return true;
  }
  return false;
}

function scoreTotals(game) {
  return game.players.map((_, playerIndex) =>
    (game.scores || []).reduce((sum, row) => sum + (row?.[playerIndex] ?? 0), 0)
  );
}

// C2: final ranking with the approved mixed tie-break cascade — (1) fewer
// points in the last round (round 7); (2) if still tied, the player who went
// out in that round ranks higher; (3) if still tied, shared victory (same
// position, flagged tied). Exported for tests (mirrors the setContraMode
// test-hook pattern); endRound is the production caller.
export function buildFinalRanking(game) {
  const totals = scoreTotals(game);
  const lastIdx = ROUNDS.length - 1;
  const lastScores = game.scores?.[lastIdx] || [];
  const wentOutLast = game.wentOutByRound?.[lastIdx] ?? null;
  const entries = game.players
    .map((p, index) => ({
      playerId: p.id,
      name: p.name,
      type: p.type,
      total: totals[index] ?? 0,
      index,
      lastRoundPoints: lastScores[index] ?? 0,
      wentOutLastRound: p.id === wentOutLast,
    }))
    .filter(p => p.type !== "empty")
    .sort((a, b) =>
      (a.total - b.total) ||
      (a.lastRoundPoints - b.lastRoundPoints) ||
      ((b.wentOutLastRound ? 1 : 0) - (a.wentOutLastRound ? 1 : 0)));
  // Assign positions; a full tie across all three levels shares the position.
  let position = 1;
  const positioned = entries.map((e, i) => {
    if (i > 0) {
      const prev = entries[i - 1];
      const fullTie = e.total === prev.total &&
        e.lastRoundPoints === prev.lastRoundPoints &&
        e.wentOutLastRound === prev.wentOutLastRound;
      if (!fullTie) position = i + 1;
    }
    return { ...e, position };
  });
  const perPosition = {};
  for (const e of positioned) perPosition[e.position] = (perPosition[e.position] || 0) + 1;
  return positioned.map(e => ({ ...e, tied: perPosition[e.position] > 1 }));
}

export function endRound(game, winnerId, { wentOut = true } = {}) {
  const winnerIdx = game.players.findIndex(p => p.id === winnerId);
  const roundScores = game.players.map((p, i) => i === winnerIdx ? 0 : p.cards.reduce((sum,c)=>sum+cardPoints(c),0));
  game.scores[game.roundIndex] = roundScores;
  // C2: record who went out in this round (null when it ended by deck
  // exhaustion — nobody went out) for the final tie-break.
  if (!game.wentOutByRound) game.wentOutByRound = {};
  game.wentOutByRound[game.roundIndex] = wentOut ? winnerId : null;
  const isLastRound = game.roundIndex >= ROUNDS.length - 1;
  game.phase = isLastRound ? PHASE.GAME_END : PHASE.ROUND_END;
  game.contra = null;
  game.finalRanking = isLastRound ? buildFinalRanking(game) : null;
  const roundWinner = getPlayer(game,winnerId).name;
  if (isLastRound) {
    const champions = (game.finalRanking || []).filter(e => e.position === 1);
    if (champions.length > 1) {
      logEvent(game, `${roundWinner} venceu a mão. Vitória partilhada entre ${champions.map(c => c.name).join(" e ")}!`, { type: "game_end", winnerId, shared: true });
    } else {
      const champion = champions[0]?.name || roundWinner;
      logEvent(game, `${roundWinner} venceu a mão. ${champion} venceu o jogo!`, { type: "game_end", winnerId });
    }
  } else {
    logEvent(game, `${roundWinner} venceu a mão.`, { type: "round_end", winnerId });
  }
  return game;
}

export function nextRound(game, playerId = null) {
  // On final game end, Novo Jogo is a ready vote: all connected humans must click.
  // Bots are automatically ready; empty seats do not block the new game.
  if (game.phase === PHASE.GAME_END || game.roundIndex >= ROUNDS.length - 1) {
    if (!playerId) return game;
    return requestNewGame(game, playerId);
  }
  if (game.phase !== PHASE.ROUND_END) throw new GameError(ERR.ROUND_IN_PROGRESS, "A mão ainda está em jogo");
  // A6: the next round requires a unanimous vote of every human seat — bots
  // are auto-ready, mirroring the new-game vote (user decision, Phase 3).
  // A room with no humans at all (bot-only simulations) has nobody to wait
  // for and advances immediately. A disconnected human seat blocks the vote
  // until the reconnect grace converts it to a bot (same as the new-game vote).
  if (!playerId) {
    return humanSeats(game).length === 0 ? dealRound(game, game.roundIndex + 1) : game;
  }
  const player = getPlayer(game, playerId);
  if (player.type !== "human") throw new GameError(ERR.HUMANS_ONLY, "Só os humanos podem ficar prontos");
  const ready = ensureReady(game);
  const wasReady = !!ready.nextRound[playerId];
  ready.nextRound[playerId] = true;
  if (!wasReady) logEvent(game, `${player.name} está pronto para a próxima mão (${readyCount(game, "nextRound")}/${readyNeeded(game)}).`);
  if (allHumansReady(game, "nextRound")) return dealRound(game, game.roundIndex + 1);
  return game;
}

function getPlayer(game, playerId) {
  const p = game.players.find(x => x.id === playerId);
  if (!p) throw new GameError(ERR.PLAYER_NOT_FOUND, "Jogador não encontrado");
  return p;
}

// B6: validate groupIndex BEFORE any property access — it must be a
// non-negative integer within meldedGroups.length. This uniformly rejects
// strings ("0"), floats, -1, NaN and inherited keys (__proto__, constructor),
// while keeping the existing rejection of nonexistent groups (the existence
// check below is NOT duplicated — this only guards type/range/keys).
function validGroupIndex(target, groupIndex) {
  return typeof groupIndex === "number" && Number.isInteger(groupIndex) &&
    groupIndex >= 0 && groupIndex < (target.meldedGroups?.length ?? 0);
}
function assertTurn(game, playerId, expectedPhase) {
  if (game.turn !== playerId) throw new GameError(ERR.NOT_YOUR_TURN, "Não é a tua vez");
  if (game.phase !== expectedPhase) throw new GameError(ERR.INVALID_PHASE, "Fase inválida");
}
function nextTurn(game, current) { const idx = game.turnOrder.indexOf(current); return game.turnOrder[(idx + 1) % game.turnOrder.length]; }
function label(c) { return c ? (c.isJoker ? "Joker" : `${c.value}${c.suit}`) : "?"; }
