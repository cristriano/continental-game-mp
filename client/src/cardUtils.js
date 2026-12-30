import { buildFinalRankingRows } from "../../shared/ranking.js";

export function cardLabel(card) { return card ? (card.isJoker ? "Joker" : `${card.value}${card.suit}`) : "?"; }

export function displayName(player, meId) {
  if (!player) return "—";
  if (player.id === meId) return "Tu";
  return player.name || player.id;
}

export function totalsByPlayer(game) {
  return game.players?.map((_, playerIndex) =>
    (game.scores || []).reduce((sum, row) => sum + (row?.[playerIndex] ?? 0), 0)
  ) || [];
}

// E4: fallback uses the shared C2 cascade (shared/ranking.js) so positions
// match the server's. Level "went out last round" is inert here because
// wentOutByRound is not in the public DTO — the server stays authoritative
// via finalRanking whenever it sends one.
export function rankingForGame(game) {
  return buildFinalRankingRows({
    players: game.players || [],
    scores: game.scores || [],
    wentOutByRound: game.wentOutByRound,
  }).map((r) => ({
    player: { id: r.playerId, name: r.name, type: r.type },
    index: r.index,
    total: r.total,
    position: r.position,
    tied: r.tied,
  }));
}
