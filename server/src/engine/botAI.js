import { VALUE_RANK } from "../../../shared/constants.js";
import { canAddCardToMeld, normalizeMeldGroup } from "./validation.js";
import { solveContract } from "./contractSearch.js";
import { cardPoints } from "./scoring.js";

export function evaluateCardUtility(card, hand, round) {
  if (!card) return -Infinity;
  if (card.isJoker) return 1000;
  let score = 0;
  const real = hand.filter(c => !c.isJoker);
  const sameValue = real.filter(c => c.value === card.value && c.id !== card.id).length;
  const sameSuit = real.filter(c => c.suit === card.suit);
  score += sameValue * (round.trios > 0 ? 12 : 7);
  for (const c of sameSuit) {
    if (c.id === card.id) continue;
    const diff = Math.abs(VALUE_RANK[c.value] - VALUE_RANK[card.value]);
    if (diff === 1) score += round.seqs > 0 ? 12 : 6;
    else if (diff === 2) score += round.seqs > 0 ? 6 : 3;
    else if (diff === 3 && round.seqs > 0) score += 2;
  }
  score -= Math.min(cardPoints(card), 20) * 0.25;
  return score;
}

export function chooseDrawSource(hand, discardTop, round) {
  if (!discardTop) return "deck";
  if (discardTop.isJoker) return "discard";
  const direct = evaluateCardUtility(discardTop, [...hand, discardTop], round);
  return direct >= 14 ? "discard" : "deck";
}

export function chooseBestDiscard(hand, round) {
  let worst = null;
  let worstScore = Infinity;
  for (const card of hand) {
    const score = evaluateCardUtility(card, hand, round);
    if (score < worstScore) { worst = card; worstScore = score; }
  }
  return worst || hand[0];
}

export function findContractMelds(cards, round) {
  const { trios:tc, seqs:sc } = round;
  const minRequired = tc * 3 + sc * 4;
  if (!cards || cards.length < minRequired) return { valid:false, melds:[], reason:"" };
  // A8 (Phase 4, approved report): shared engine in subset mode — same
  // contract semantics as before (smaller/cheaper groups first, first solution
  // in contract order), but bounded by a wall-clock deadline. Exhaustion is
  // LOUD (exhausted flag + stats) so callers emit telemetry instead of
  // freezing the event loop (measured 5-6 s freezes with the old search).
  // Behavior change approved by the user: the engine is strictly more complete
  // than the old candidate generation (which missed valid contracts — e.g.
  // two groups each needing one joker, or second copies of a rank+suit).
  const res = solveContract(cards, round, { mode: "subset" });
  if (res.exhausted) return { valid:false, melds:[], reason:"", exhausted:true, stats:res.stats };
  if (!res.valid) return { valid:false, melds:[], reason:"" };
  return { valid:true, melds:res.melds.map(normalizeMeldGroup), reason:"" };
}

export function shouldBotBuyContra(hand, discardTop, round, costsPenalty = true, onExhausted = null) {
  if (!discardTop) return false;
  if (discardTop.isJoker) return true;
  const fc = findContractMelds([...hand, discardTop], round);
  if (fc.exhausted && onExhausted) onExhausted(); // loud telemetry, never silent
  if (fc.valid) return true;
  const direct = evaluateCardUtility(discardTop, [...hand, discardTop], round);
  const sameValue = hand.filter(c => !c.isJoker && c.value === discardTop.value).length;
  const near = hand.filter(c => !c.isJoker && c.suit === discardTop.suit).some(c => Math.abs(VALUE_RANK[c.value] - VALUE_RANK[discardTop.value]) <= 2);
  if (round.trios > 0 && sameValue >= 2) return true;
  if (round.seqs > 0 && near && direct >= (costsPenalty ? 18 : 10)) return true;
  return direct >= (costsPenalty ? 26 : 14);
}

export function tryAutoPlaceOnMelds(game, playerId) {
  const player = game.players.find(p => p.id === playerId);
  if (!player?.hasDropped || !player.cards.length) return game;
  let changed = true;
  while (changed) {
    changed = false;
    for (const card of [...player.cards]) {
      let placed = false;
      for (const target of game.players) {
        if (!target.hasDropped) continue;
        for (const group of target.meldedGroups) {
          if (canAddCardToMeld(group, card)) {
            group.cards.push(card);
            target.meldedGroups = target.meldedGroups.map(g => normalizeMeldGroup(g));
            player.cards = player.cards.filter(c => c.id !== card.id);
            changed = true; placed = true; break;
          }
        }
        if (placed) break;
      }
      if (placed) break;
    }
  }
  return game;
}
