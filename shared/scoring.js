// scoring.js — card point values, single source shared by server and client (E4).
// Ace is worth 25 (user decision, commit 33c7ed0).
export function cardPoints(card) {
  if (!card) return 0;
  if (card.isJoker) return 50;
  if (card.value === "A") return 25;
  if (["K", "Q", "J"].includes(card.value)) return 10;
  return parseInt(card.value, 10) || 0;
}
