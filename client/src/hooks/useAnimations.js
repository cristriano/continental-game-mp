import { useEffect, useRef } from "react";
import { PHASE } from "../../../shared/constants.js";

/**
 * useAnimations — decides WHEN card flights fire by diffing consecutive game
 * states (draw/discard deltas + bot log/event entries, E2 dual-format with
 * legacy PT-log fallback). Extracted from App.jsx (Fase 6, E1, extracao 5
 * "animations") — comportamento inalterado. A mecanica dos voos (startCardFlight/
 * queueCardFlight/refs) vem de useFlights, passada como `flights`.
 */
export function useAnimations({ game, viewerSeatId, flights }) {
  const {
    queueCardFlight, startCardFlight, pileCardEl, getPlayerTargetEl,
    hideCards, discardDropRef, deckPileRef, discardPileRef,
  } = flights;
  const previousGameRef = useRef(null);

  function playerFromLogEntry(entry) {
    if (!entry || !game?.players?.length) return null;
    return game.players
      .filter(p => p.type !== "empty")
      .sort((a, b) => (b.name || "").length - (a.name || "").length)
      .find(p => entry.startsWith(p.name || p.id));
  }

  function animateBotLogEntriesLegacy(current, previous) {
    const previousFirst = previous.log?.[0];
    const newEntries = [];
    for (const entry of current.log || []) {
      if (entry === previousFirst) break;
      newEntries.push(entry);
    }
    if (!newEntries.length) return false;

    let queued = false;
    [...newEntries].reverse().forEach((entry, index) => {
      const player = playerFromLogEntry(entry);
      if (!player || player.type !== "bot") return;
      const delay = index * 540;
      if (entry.includes(" pegou ")) {
        const fromEl = entry.includes(" do descarte") ? pileCardEl(discardPileRef) : pileCardEl(deckPileRef);
        queueCardFlight({ back: true, fromEl, toEl: getPlayerTargetEl(player.id), direction: "draw" }, delay);
        queued = true;
      } else if (entry.includes(" descartou ")) {
        queueCardFlight({ card: current.discardTop, back: false, fromEl: getPlayerTargetEl(player.id), toEl: pileCardEl(discardPileRef), direction: "discard" }, delay);
        queued = true;
      }
    });
    return queued;
  }

  // E2 dual-format: prefer structured events (monotonic seq + stable type)
  // when the server sends them; fall back to parsing the PT log lines during
  // the migration window (legacy servers or states without events).
  function animateBotEventEntries(current, previous) {
    const previousMaxSeq = previous.events?.[0]?.seq || 0;
    const newEvents = (current.events || []).filter(e => (e.seq || 0) > previousMaxSeq);
    if (!newEvents.length) return false;

    let queued = false;
    [...newEvents].reverse().forEach((event, index) => {
      const player = current.players[event.playerId];
      if (!player || player.type !== "bot") return;
      const delay = index * 540;
      if (event.type === "draw") {
        const fromEl = event.source === "discard" ? pileCardEl(discardPileRef) : pileCardEl(deckPileRef);
        queueCardFlight({ back: true, fromEl, toEl: getPlayerTargetEl(player.id), direction: "draw" }, delay);
        queued = true;
      } else if (event.type === "discard") {
        queueCardFlight({ card: current.discardTop, back: false, fromEl: getPlayerTargetEl(player.id), toEl: pileCardEl(discardPileRef), direction: "discard" }, delay);
        queued = true;
      }
    });
    return queued;
  }

  function animateBotLogEntries(current, previous) {
    if (current.events && current.events.length) return animateBotEventEntries(current, previous);
    return animateBotLogEntriesLegacy(current, previous);
  }

  useEffect(() => {
    if (!game?.players?.length) return;
    const current = {
      drawCount: game.drawCount ?? 0,
      discardTopId: game.discardTop?.id || null,
      discardTop: game.discardTop || null,
      players: Object.fromEntries((game.players || []).map(p => [p.id, {
        id: p.id,
        type: p.type,
        count: p.cardCount ?? p.cards?.length ?? 0,
        cards: p.cards || [],
      }])),
      log: game.log || [],
      events: game.events || [], // E2 dual-format
    };
    const previous = previousGameRef.current;
    previousGameRef.current = current;
    if (!previous || game.phase === PHASE.LOBBY) return;
    const botLogAnimated = animateBotLogEntries(current, previous);

    for (const player of game.players || []) {
      const before = previous.players[player.id];
      const after = current.players[player.id];
      if (!before || !after) continue;
      const delta = after.count - before.count;
      if (delta === 1 && !(botLogAnimated && player.type === "bot")) {
        const beforeIds = new Set(before.cards.map(c => c.id));
        const addedCard = after.cards.find(c => !beforeIds.has(c.id));
        const isMe = player.id === viewerSeatId;
        // My drawn card lands on its own slot in the fan (not the panel
        // center, which made middle cards jump) and stays hidden until the
        // flight arrives, so the card never appears twice.
        const cardEl = isMe && addedCard ? document.querySelector(`[data-card-id="${addedCard.id}"]`) : null;
        if (isMe && addedCard) hideCards([addedCard.id]);
        const sourceEl = current.discardTopId !== previous.discardTopId && previous.discardTopId
          ? pileCardEl(discardPileRef)
          : pileCardEl(deckPileRef);
        startCardFlight({
          card: isMe ? addedCard : null,
          cardId: isMe && addedCard ? addedCard.id : null,
          back: !isMe || !addedCard,
          fromEl: sourceEl,
          toEl: cardEl || getPlayerTargetEl(player.id),
          direction: "draw",
        });
        break;
      }
      if (delta === -1 && !(botLogAnimated && player.type === "bot") && current.discardTopId && current.discardTopId !== previous.discardTopId) {
        // My own drag-to-discard already flew the card from the drop point;
        // don't replay a second flight out of the hand.
        if (player.id === viewerSeatId && discardDropRef.current && Date.now() - discardDropRef.current.ts < 3000) {
          discardDropRef.current = null;
          continue;
        }
        startCardFlight({
          card: current.discardTop,
          back: false,
          fromEl: getPlayerTargetEl(player.id),
          toEl: pileCardEl(discardPileRef),
          direction: "discard",
        });
        break;
      }
    }
  }, [game, viewerSeatId]);
}
