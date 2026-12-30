import { useEffect, useState } from "react";
import { VALUE_RANK, SUIT_ORDER, PHASE } from "../../../shared/constants.js";

/**
 * useSelectors — hand card selection state and selection actions (toggle,
 * discard selected, open selected, sort by sequence/groups, reorder).
 * Extracted from App.jsx (Fase 6, E1, extracao 6 "selectors") — comportamento
 * inalterado. getMe e lazy (avaliado so em handlers/efeitos, depois do render)
 * porque me e derivado no App; flights vem de useFlights.
 */
export function useSelectors({ game, action, flights, getMe }) {
  const { beginDiscardDrop, flyCardsToZone, myMeldsEl } = flights;
  const [selected, setSelected] = useState(new Set());
  const [peekedCardId, setPeekedCardId] = useState(null);

  useEffect(() => {
    setSelected(new Set());
    setPeekedCardId(null);
  }, [game?.roundIndex, game?.phase === PHASE.ROUND_END, game?.phase === PHASE.GAME_END]);

  // Drop selections for cards that left the hand (discarded, opened, added
  // to a meld) — a stale id otherwise keeps the badge and buttons confused.
  useEffect(() => {
    setSelected(prev => {
      if (!prev.size) return prev;
      const handIds = new Set((getMe()?.cards || []).map(c => c.id));
      const next = new Set([...prev].filter(id => handIds.has(id)));
      return next.size === prev.size ? prev : next;
    });
  }, [game]);

  function sendReorder(cards) {
    action("reorderHand", { cardIds: cards.map(c => c.id) });
  }

  function toggleCard(id) {
    setSelected(prev => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
        setPeekedCardId(null);
      } else {
        next.add(id);
        setPeekedCardId(id);
      }
      return next;
    });
  }

  function discardSelected() {
    if (selected.size !== 1) return;
    const [cardId] = [...selected];
    setSelected(new Set());
    setPeekedCardId(null);
    // fly from the card's own slot, as if it had been dragged to the pile
    beginDiscardDrop(cardId, document.querySelector(`[data-card-id="${cardId}"]`));
  }

  function meldSelected() {
    if (selected.size < 3) return;
    const cardIds = [...selected];
    setSelected(new Set());
    setPeekedCardId(null);
    flyCardsToZone(cardIds, myMeldsEl());
    action("meld", { cardIds });
  }

  function sortBySequence() {
    const me = getMe();
    if (!me?.cards?.length) return;
    const sorted = [...me.cards].sort((a, b) => {
      if (a.isJoker && b.isJoker) return 0;
      if (a.isJoker) return 1;
      if (b.isJoker) return -1;
      const suitDiff = (SUIT_ORDER[a.suit] ?? 9) - (SUIT_ORDER[b.suit] ?? 9);
      if (suitDiff) return suitDiff;
      return (VALUE_RANK[a.value] ?? 99) - (VALUE_RANK[b.value] ?? 99);
    });
    setSelected(new Set());
    setPeekedCardId(null);
    sendReorder(sorted);
  }

  function sortByGroups() {
    const me = getMe();
    if (!me?.cards?.length) return;
    const counts = new Map();
    for (const c of me.cards) if (!c.isJoker) counts.set(c.value, (counts.get(c.value) || 0) + 1);
    const sorted = [...me.cards].sort((a, b) => {
      if (a.isJoker && b.isJoker) return 0;
      if (a.isJoker) return 1;
      if (b.isJoker) return -1;
      const groupDiff = (counts.get(b.value) || 0) - (counts.get(a.value) || 0);
      if (groupDiff) return groupDiff;
      const rankDiff = (VALUE_RANK[a.value] ?? 99) - (VALUE_RANK[b.value] ?? 99);
      if (rankDiff) return rankDiff;
      return (SUIT_ORDER[a.suit] ?? 9) - (SUIT_ORDER[b.suit] ?? 9);
    });
    setSelected(new Set());
    setPeekedCardId(null);
    sendReorder(sorted);
  }

  return {
    selected, setSelected,
    peekedCardId, setPeekedCardId,
    toggleCard,
    discardSelected,
    meldSelected,
    sortBySequence,
    sortByGroups,
    sendReorder,
  };
}
