// E7 (Fase 6) — bots domain: runBotsIfNeeded. Factory function: the flip-gate
// check and the turn-timer sync are injected by the entry (gameSocket.js) to
// avoid an import cycle with timers.js. Imports have no side effects.
import { getRoom } from "../rooms/roomManager.js";
import { PHASE } from "../../../shared/constants.js";
import { playBotTurn, playBotContraDecision } from "../engine/gameEngine.js";
import { botStepDelayMs } from "../engine/botRng.js";
import { emitRoom } from "./shared.js";

export function createBots({ isFlipPending, syncTurnTimer }) {
  async function runBotsIfNeeded(io, roomCode) {
    const game = getRoom(roomCode);
    if (!game || game.botRunning) return;
    if (isFlipPending(game)) return; // A5 flip gate: bots never play during the flip animation
    game.botRunning = true;
    try {
      let safety = 0;
      while (safety++ < 30) {
        const current = game.players.find(p => p.id === game.turn);
        if (!current || current.type !== "bot") break;
        if (![PHASE.BOT, PHASE.DRAW, PHASE.DISCARD, PHASE.CONTRA].includes(game.phase)) break;
        const expectedTurn = game.turn;
        const expectedPhase = game.phase;
        // A11 (Phase 5, approved): BOT_DELAY_MS env overrides everything in
        // tests; production uses the per-level jitter ranges (Easy 300-700 ms,
        // Medium 500-1000 ms, Hard 700-1400 ms, contract-opening window at the
        // top of the range) drawn from the game's seeded timing stream.
        const envDelay = Number(process.env.BOT_DELAY_MS);
        const delay = Number.isFinite(envDelay) && envDelay > 0
          ? envDelay
          : botStepDelayMs(game, current, game.phase);
        await new Promise(resolve => setTimeout(resolve, delay));
        // C8: revalidate after the await. A concurrent human action (seat
        // claim, reconnect reclaim) or a room reap/swap may have changed the
        // state while we waited — never play a stale move or emit a dead game.
        const fresh = getRoom(roomCode, { touch: false });
        if (fresh !== game) break; // room reaped or replaced under the same code
        if (isFlipPending(game)) break; // A5 flip gate: a round-0 deal may have started while we slept
        if (game.turn !== expectedTurn || game.phase !== expectedPhase) continue; // state moved on — re-evaluate
        const stillCurrent = game.players.find(p => p.id === expectedTurn);
        if (!stillCurrent || stillCurrent.type !== "bot") continue; // seat changed hands — re-evaluate
        if (game.phase === PHASE.CONTRA) playBotContraDecision(game, stillCurrent.id);
        else playBotTurn(game, stillCurrent.id);
        syncTurnTimer(io, roomCode, game);
        emitRoom(io, roomCode, game);
      }
    } catch (e) {
      // SECURITY/ROBUSTNESS: a throwing bot move must never produce an unhandled
      // promise rejection — Node >=15 defaults to process exit, dropping every
      // connected room. Log and swallow; the turn timer will auto-play or the
      // room will be reaped.
      console.error(`[bots] error in room ${roomCode}: ${e.message}`);
    } finally {
      game.botRunning = false;
    }
  }

  return { runBotsIfNeeded };
}
