// ranking.js — C2 final ranking cascade, shared by the server (authoritative)
// and the client (fallback when the server DTO carries no finalRanking).
// Pure function over minimal inputs so both sides compute identical positions.
import { ROUNDS } from "./constants.js";

// players: [{ id, name, type }]; scores: per-round arrays indexed like players;
// wentOutByRound: optional map roundIndex -> seatId (null = ended by exhaustion).
// Cascade: (1) lower total; (2) lower last-round points; (3) went out in the
// last round ranks higher; (4) full tie shares the position (flagged tied).
export function buildFinalRankingRows({ players, scores, wentOutByRound }) {
  const totals = players.map((_, playerIndex) =>
    (scores || []).reduce((sum, row) => sum + (row?.[playerIndex] ?? 0), 0));
  const lastIdx = ROUNDS.length - 1;
  const lastScores = scores?.[lastIdx] || [];
  const wentOutLast = wentOutByRound?.[lastIdx] ?? null;
  const entries = players
    .map((p, index) => ({
      playerId: p.id,
      name: p.name,
      type: p.type,
      total: totals[index] ?? 0,
      index,
      lastRoundPoints: lastScores[index] ?? 0,
      wentOutLastRound: p.id === wentOutLast,
    }))
    .filter((p) => p.type !== "empty")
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
  return positioned.map((e) => ({ ...e, tied: perPosition[e.position] > 1 }));
}
