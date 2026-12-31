import { useEffect, useRef, useState } from "react";
import { prefersReducedMotion } from "../motionUtils.js";

/**
 * useFlights — card-flight animation mechanics: the flight queue, hidden
 * hand cards while a flight carries them, drop-point discards and flights
 * to zones (melds/piles). Extracted from App.jsx (Fase 6, E1, extracao 4
 * "flights") — comportamento inalterado.
 *
 * getMe/getViewerSeatId are lazy getters (evaluated only inside handlers and
 * effects, after render) because me/viewerSeatId are derived in the App.
 * trackedTimeout comes from the App-level useTimeouts instance so every
 * flight timer is cleared on unmount; flightQueueTimersRef has its own
 * unmount cleanup here.
 */
export function useFlights({ trackedTimeout, action, getMe, getViewerSeatId }) {
  const deckPileRef = useRef(null);
  const discardPileRef = useRef(null);
  const handPanelRef = useRef(null);
  // Set on a drag-to-discard drop: suppresses the generic hand->pile flight
  // for that discard (the drop already flies the card from the drop point).
  const discardDropRef = useRef(null);
  const flightQueueTimersRef = useRef([]);
  // Cards hidden in the hand while a flight animation carries them to their
  // destination (discard pile, open melds, or their own slot after a draw).
  // Cleared when the card leaves the hand (onGame), when a draw flight ends,
  // or by a safety timeout if the action fails.
  const [hiddenCardIds, setHiddenCardIds] = useState([]);
  // Concurrent card flights (one element each) so simultaneous plays by
  // different players never cancel each other mid-air.
  const [cardFlights, setCardFlights] = useState([]);

  useEffect(() => () => {
    for (const id of flightQueueTimersRef.current) clearTimeout(id);
    flightQueueTimersRef.current = [];
  }, []);

  const hideCards = (ids) => setHiddenCardIds(prev => [...new Set([...prev, ...ids])]);
  const unhideCards = (ids) => setHiddenCardIds(prev => prev.filter(id => !ids.includes(id)));

  // Flight animations must aim at the pile's CARD, not the pile button —
  // the button rect includes the label below the card, so aiming at the
  // button center made cards land ~10px off and look stuck in mid-air.
  function pileCardEl(ref) {
    return ref.current?.querySelector?.(".pile-card-wrap") || ref.current;
  }

  function getPlayerTargetEl(playerId) {
    if (!playerId) return null;
    if (playerId === getViewerSeatId()) return handPanelRef.current;
    return document.querySelector(`[data-player-seat="${playerId}"]`);
  }

  // Visible "my open melds" zone element (portrait felt zone or landscape
  // overlay strip — CSS shows exactly one per orientation).
  function myMeldsEl() {
    const els = document.querySelectorAll("[data-my-melds]");
    for (const el of els) if (el.offsetParent !== null) return el;
    return els[0] || handPanelRef.current;
  }

  function startCardFlight({ card, cardId = null, back = false, fromEl, toEl, direction = "draw" }) {
    if (!fromEl || !toEl || typeof window === "undefined") return;
    // D6: com «reduzir movimento» ativo não há voo animado — a carta aparece
    // no destino quando o estado do jogo atualiza. O unhide mantém o timing
    // normal para não deixar cartas escondidas nem reaparecerem cedo demais.
    if (prefersReducedMotion()) {
      if (cardId) trackedTimeout(() => unhideCards([cardId]), direction === "discard" ? 400 : 620);
      return;
    }
    const from = fromEl.getBoundingClientRect();
    const to = toEl.getBoundingClientRect();
    const startX = from.left + from.width / 2;
    const startY = from.top + from.height / 2;
    const endX = to.left + to.width / 2;
    const endY = to.top + to.height / 2;
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const duration = direction === "discard" ? 400 : 620;
    setCardFlights(prev => [...prev.slice(-7), {
      id,
      card,
      back,
      direction,
      style: {
        "--flight-x": `${startX}px`,
        "--flight-y": `${startY}px`,
        "--flight-dx": `${endX - startX}px`,
        "--flight-dy": `${endY - startY}px`,
      },
    }]);
    trackedTimeout(() => setCardFlights(prev => prev.filter(f => f.id !== id)), duration);
    // Draw flights hide the drawn card until they land on its slot. This
    // timer is per-card and independent of other flights, so a later flight
    // can never leave a card hidden forever.
    if (cardId) trackedTimeout(() => unhideCards([cardId]), duration);
  }

  function queueCardFlight(args, delay = 0) {
    const timer = trackedTimeout(() => startCardFlight(args), delay);
    flightQueueTimersRef.current.push(timer);
    // Clear dropped timers instead of just dropping their refs (was: silent leak)
    while (flightQueueTimersRef.current.length > 8) {
      clearTimeout(flightQueueTimersRef.current.shift());
    }
  }

  // Shared by touch and HTML5 discard drops. Without this the dropped card
  // reappeared in the hand while the server roundtrip was in flight and then
  // played a second hand->pile animation ("card goes back, then flies again").
  // Now the card stays hidden in its slot until the server confirms (same
  // pendingDrop mechanism as reorder drops) and flies once, from the drop
  // point straight into the pile.
  function beginDiscardDrop(cardId, fromEl) {
    const cards = getMe()?.cards || [];
    const card = cards.find(c => c.id === cardId) || null;
    // Hide the card in the hand until the server confirms (onGame unhides
    // cards that left the hand; the timeout restores it if the action fails)
    // and fly it once from the drop point straight into the pile.
    hideCards([cardId]);
    discardDropRef.current = { cardId, ts: Date.now() };
    startCardFlight({ card, back: false, fromEl, toEl: pileCardEl(discardPileRef), direction: "discard" });
    action("discard", { cardId });
    trackedTimeout(() => {
      unhideCards([cardId]);
      discardDropRef.current = null;
    }, 1500);
  }

  // Hide the given hand cards and fly each one to a zone element (my open
  // melds area or another player's group). Rects are snapshotted eagerly so
  // delayed flights still start from the right place after elements unmount.
  // The caller sends the game action.
  function flyCardsToZone(cardIds, toEl, fromEl = null) {
    const cards = getMe()?.cards || [];
    if (!toEl) return;
    hideCards(cardIds);
    const toRect = toEl.getBoundingClientRect();
    const to = { getBoundingClientRect: () => toRect };
    cardIds.forEach((id, i) => {
      const card = cards.find(c => c.id === id) || null;
      const el = fromEl || document.querySelector(`[data-card-id="${id}"]`);
      const r = el?.getBoundingClientRect?.();
      if (!r) return;
      queueCardFlight({ card, back: false, fromEl: { getBoundingClientRect: () => r }, toEl: to, direction: "discard" }, i * 90);
    });
    trackedTimeout(() => unhideCards(cardIds), 1500);
  }

  return {
    deckPileRef,
    discardPileRef,
    handPanelRef,
    discardDropRef,
    cardFlights,
    hiddenCardIds,
    setHiddenCardIds,
    hideCards,
    unhideCards,
    startCardFlight,
    queueCardFlight,
    pileCardEl,
    getPlayerTargetEl,
    myMeldsEl,
    beginDiscardDrop,
    flyCardsToZone,
  };
}
