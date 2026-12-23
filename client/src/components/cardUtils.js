export function cardLabel(card) { return card ? (card.isJoker ? "Joker" : `${card.value}${card.suit}`) : "?"; }

export function displayName(player, meId) {
  if (!player) return "—";
  if (player.id === meId) return "Você";
  return player.name || player.id;
}

export function totalsByPlayer(game) {
  return game.players?.map((_, playerIndex) =>
    (game.scores || []).reduce((sum, row) => sum + (row?.[playerIndex] ?? 0), 0)
  ) || [];
}

export function rankingForGame(game) {
  const totals = totalsByPlayer(game);
  return (game.players || [])
    .map((p, index) => ({ player: p, index, total: totals[index] ?? 0 }))
    .filter(x => x.player.type !== "empty")
    .sort((a,b) => (a.total - b.total) || (a.index - b.index));
}
