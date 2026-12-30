import { VALUE_RANK } from "../../../shared/constants.js";
import { canAddCardToMeld, normalizeMeldGroup } from "./validation.js";
import { solveContract } from "./contractSearch.js";
import { cardPoints } from "../../../shared/scoring.js";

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
  score -= Math.min(cardPoints(card), 25) * 0.25;
  return score;
}

// A12 (Phase 5, Hard only): model of the OPPONENTS built exclusively from
// public information — current state (hasDropped, card counts, public melds)
// plus the structured event stream (recent pickups from the discard and recent
// discards, each with cardId). No private information is used. Scope is
// deliberately contained: the model feeds the discard-avoidance penalty and
// the draw-source threshold; it is rebuilt per decision (events are capped at
// 50 entries, which bounds the "recent" window).
export function buildOpponentModel(game, botId) {
  const events = game.events || [];
  const cardById = new Map();
  const index = (card) => { if (card && !cardById.has(card.id)) cardById.set(card.id, card); };
  for (const p of game.players) {
    for (const c of p.cards) index(c);
    for (const g of p.meldedGroups || []) for (const c of g.cards || []) index(c);
  }
  for (const c of game.discardPile || []) index(c);
  const lookup = (id) => cardById.get(id) || null;
  return game.players
    .filter(p => p.id !== botId && p.type !== "empty")
    .map(p => {
      const pickups = events
        .filter(e => e.type === "draw" && e.source === "discard" && e.playerId === p.id)
        .map(e => lookup(e.cardId)).filter(Boolean);
      const discards = events
        .filter(e => e.type === "discard" && e.playerId === p.id)
        .map(e => lookup(e.cardId)).filter(Boolean);
      const meldCards = (p.meldedGroups || []).flatMap(g => g.cards || []).filter(c => !c.isJoker);
      return {
        seatId: p.id,
        hasDropped: !!p.hasDropped,
        cardCount: p.cards.length,
        pickupValues: new Set(pickups.filter(c => !c.isJoker).map(c => c.value)),
        pickupSuits: new Set(pickups.filter(c => !c.isJoker).map(c => c.suit)),
        discardValues: new Set(discards.filter(c => !c.isJoker).map(c => c.value)),
        meldValues: new Set(meldCards.map(c => c.value)),
        meldSuits: new Set(meldCards.map(c => c.suit)),
      };
    });
}

// How much the opponents apparently want this card (A12). Added to the
// utility score so equally-useful-to-self cards that opponents collect rank
// as worse discards. Weights are heuristic and bounded (utility scores run
// roughly 0-40).
function opponentInterest(card, model) {
  if (!model || !card || card.isJoker) return 0;
  let interest = 0;
  for (const o of model) {
    if (o.pickupValues.has(card.value)) interest += 12;
    if (o.pickupSuits.has(card.suit)) interest += 6;
    if (o.meldValues.has(card.value)) interest += 8;
  }
  return interest;
}

export function chooseDrawSource(hand, discardTop, round) {
  if (!discardTop) return "deck";
  if (discardTop.isJoker) return "discard";
  const direct = evaluateCardUtility(discardTop, [...hand, discardTop], round);
  return direct >= 14 ? "discard" : "deck";
}

// opts (all optional, backward compatible):
//   rng            — injected RNG function returning [0,1) (A14; the game's
//                    seeded stream in production, a fixed-seed PRNG in tests)
//   tieProbability — with this probability, break ties among equally-scored
//                    cards uniformly at random instead of picking the first
//                    (approved: Medium ~0.15, Hard ~0.05; auto-play keeps 0)
//   model          — opponent model (A12, Hard only): cards the opponents
//                    apparently collect rank as worse discards
export function chooseBestDiscard(hand, round, { rng = null, tieProbability = 0, model = null } = {}) {
  let worst = null;
  let worstScore = Infinity;
  const scores = [];
  for (const card of hand) {
    const score = evaluateCardUtility(card, hand, round) + opponentInterest(card, model);
    scores.push({ card, score });
    if (score < worstScore) { worst = card; worstScore = score; }
  }
  if (!worst) return hand[0];
  if (rng && tieProbability > 0 && rng() < tieProbability) {
    const ties = scores.filter(s => s.score === worstScore).map(s => s.card);
    if (ties.length > 1) return ties[Math.floor(rng() * ties.length)];
  }
  return worst;
}

// opts.order (A9/A10, Phase 5 approved): "points" makes the shared engine try
// highest hand-point-value groups first (joker counts 50, its hand value), so
// the first valid contract found moves the most points out of the hand —
// high-value melds open first and jokers are spent when they reduce the points
// left in hand. "default" keeps the pre-Phase-5 semantics (smaller/cheaper
// groups first) used by auto-play and the contra validity check.
export function findContractMelds(cards, round, { order = "default" } = {}) {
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
  const res = solveContract(cards, round, { mode: "subset", order });
  if (res.exhausted) return { valid:false, melds:[], reason:"", exhausted:true, stats:res.stats };
  if (!res.valid) return { valid:false, melds:[], reason:"" };
  return { valid:true, melds:res.melds.map(normalizeMeldGroup), reason:"" };
}

// A13 (Phase 5, approved): the joker is the most important card of the game —
// a bot buys a joker in contra whenever the purchase is legal (even with the
// penalty), and buys any card that completes its contract even with the
// penalty. The joker branch stays FIRST so no threshold can ever talk the bot
// out of the most valuable card. Easy bots ignore this heuristic entirely
// (their contra decision is random — see playBotContraDecision).
export function shouldBotBuyContra(hand, discardTop, round, costsPenalty = true, onExhausted = null) {
  if (!discardTop) return false;
  if (discardTop.isJoker) return true; // A13: joker always, when legal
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
