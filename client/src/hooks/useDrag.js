import { useEffect, useRef, useState } from "react";

/**
 * useDrag — unified drag pipeline (mouse + touch + pen via pointer events),
 * ghost, Torofun-style live-reorder gap and drop resolution via
 * document.elementFromPoint. Extracted from App.jsx (Fase 6, E1, extracao 7
 * "drag", a ultima por decisao aprovada) — comportamento inalterado.
 *
 * params:
 *  me, canDiscard, actionBlocked  derivados no App (valores do render)
 *  session    objeto useSession (code, pendingAction, action)
 *  selectors  objeto useSelectors (selected, setSelected, setPeekedCardId, sendReorder)
 *  flights    objeto useFlights (handPanelRef, beginDiscardDrop, flyCardsToZone, myMeldsEl)
 *  trackedTimeout  do useTimeouts do App
 *
 * onGame (no App) le dragInfoRef/setDragInfo/setHandEpoch deste hook para
 * confirmar drops pendentes quando o novo estado chega.
 */
export function useDrag({ me, canDiscard, actionBlocked, session, selectors, flights, trackedTimeout }) {
  const { code, pendingAction, action } = session;
  const { selected, setSelected, setPeekedCardId, sendReorder } = selectors;
  const { handPanelRef, beginDiscardDrop, flyCardsToZone, myMeldsEl } = flights;

  const dragRef = useRef({ ids: [], source: null });
  const [dragOverIdx, setDragOverIdx] = useState(null);
  const [dropTarget, setDropTarget] = useState(null);
  const touchDragRef = useRef({ active: false, ready: false, dragging: false, ids: [], startX: 0, startY: 0, x: 0, y: 0, timer: null });
  // Ghost content is set ONCE when a drag starts; its position is then updated
  // directly on the DOM (via ghostRef) inside requestAnimationFrame. This avoids
  // a full React re-render on every pointermove, which made dragging feel laggy
  // on phones. Highlights (dragOverIdx/dropTarget) only re-render on change.
  const [ghost, setGhost] = useState(null);
  const ghostRef = useRef(null);
  const ghostRafRef = useRef(0);
  const moveRafRef = useRef(null); // rAF throttle for expensive pointermove work
  // Torofun-style live reorder while touch-dragging: which cards are hidden
  // (the dragged ones) and where the gap sits. Mirrored in a ref so the
  // pointer handlers always read the latest value without re-binding.
  const [dragInfo, setDragInfo] = useState(null);
  const dragInfoRef = useRef(null);
  function updateDragInfo(next) {
    dragInfoRef.current = next;
    setDragInfo(next);
  }
  // bumped when a drop is confirmed: remounts the hand so the new order
  // renders without transitions (no slide-back artifact)
  const [handEpoch, setHandEpoch] = useState(0);
  const suppressNextClickRef = useRef(false);

  function startTouchCard(e, card) {
    // ALL pointer types (touch, pen, mouse) use this same drag pipeline so
    // desktop dragging behaves exactly like mobile. Mouse: left button only.
    if (e.pointerType === "mouse" && e.button !== 0) return;
    if (!me?.cards?.some(c => c.id === card.id)) return;
    const ids = selected.has(card.id) ? [...selected] : [card.id];
    const rect = e.currentTarget.getBoundingClientRect();
    const offsetX = e.clientX - (rect.left + rect.width / 2);
    const offsetY = e.clientY - (rect.top + rect.height / 2);
    // No "peek/lift" on touch-down: at this point we don't know yet whether the
    // user will tap or drag, and lifting the card on every touch felt wrong.
    // Drag feedback is the ghost that follows the finger; tap feedback is the
    // normal selected state from toggleCard on click.
    clearTimeout(touchDragRef.current.timer);
    dragRef.current = { ids, source: "hand" };
    touchDragRef.current = { active: true, ready: true, dragging: false, ids, startX: e.clientX, startY: e.clientY, x: e.clientX, y: e.clientY, offsetX, offsetY, timer: null };
  }

  useEffect(() => {
    function measureSlotW(panel) {
      const els = [...panel.querySelectorAll(".hand-card")];
      if (els.length < 2) return els[0]?.offsetWidth || 0;
      const first = els[0];
      const last = els[els.length - 1];
      const firstC = first.offsetLeft + first.offsetWidth / 2;
      const lastC = last.offsetLeft + last.offsetWidth / 2;
      return (lastC - firstC) / (els.length - 1);
    }

    function cleanupTouchDrag() {
      clearTimeout(touchDragRef.current.timer);
      if (ghostRafRef.current) cancelAnimationFrame(ghostRafRef.current);
      if (moveRafRef.current) { cancelAnimationFrame(moveRafRef.current); moveRafRef.current = null; }
      touchDragRef.current = { active: false, ready: false, dragging: false, ids: [], startX: 0, startY: 0, x: 0, y: 0, offsetX: 0, offsetY: 0, timer: null };
      dragRef.current = { ids: [], source: null };
      setGhost(null);
      setDragOverIdx(null);
      setDropTarget(null);
      // keep the gap open while a drop is awaiting server confirmation
      // (cleared by onGame when the new order arrives, or by the timeout)
      if (!dragInfoRef.current?.pendingDrop) {
        dragInfoRef.current = null;
        setDragInfo(null);
      }
      document.body.classList.remove("touch-dragging");
    }

    function onPointerMove(e) {
      const d = touchDragRef.current;
      if (!d.active) return;
      // Mouse: if the button was released outside the window, pointerup never
      // reached us — drop the stale drag instead of dragging on hover.
      if (e.pointerType === "mouse" && e.buttons === 0) { cleanupTouchDrag(); return; }
      const dx = e.clientX - d.startX;
      const dy = e.clientY - d.startY;
      if (!d.dragging && !d.ready) {
        if (Math.hypot(dx, dy) <= 7) return;
        d.ready = true;
      }
      if (!d.dragging && Math.hypot(dx, dy) > 9) {
        d.dragging = true;
        setPeekedCardId(null);
        suppressNextClickRef.current = true;
        document.body.classList.add("touch-dragging");
        // Set ghost content ONCE at drag start (single re-render).
        setGhost({ cards: (me?.cards || []).filter(c => d.ids.includes(c.id)).slice(0, 3), count: d.ids.length });
        // open the live-reorder gap at the dragged card's original slot
        d.idSet = new Set(d.ids);
        d.rot = 0;
        const full = me?.cards || [];
        const firstFullIdx = Math.max(0, full.findIndex((c) => c.id === d.ids[0]));
        const draggedBefore = full.slice(0, firstFullIdx).filter((c) => d.idSet.has(c.id)).length;
        updateDragInfo({ hiddenIds: d.ids, insertIdx: firstFullIdx - draggedBefore, count: d.ids.length, slotW: 0, away: false });
      }
      if (!d.dragging) return;
      e.preventDefault();
      d.x = e.clientX;
      d.y = e.clientY;

      // Move the ghost via GPU-accelerated transform + rAF — no React re-render
      // per frame, and transform (not left/top) so the browser composites it on
      // the GPU for buttery-smooth following of the finger.
      const gx = e.clientX - (d.offsetX || 0);
      const gy = e.clientY - (d.offsetY || 0);
      // tilt the ghost with horizontal velocity (Torofun-style), smoothed
      const now = performance.now();
      const dt = Math.max(1, now - (d.lastT || now));
      const vx = (e.clientX - (d.lastX ?? e.clientX)) / dt;
      d.lastX = e.clientX;
      d.lastT = now;
      const targetRot = Math.max(-20, Math.min(20, vx * 90));
      d.rot = (d.rot || 0) * 0.7 + targetRot * 0.3;
      if (ghostRafRef.current) cancelAnimationFrame(ghostRafRef.current);
      ghostRafRef.current = requestAnimationFrame(() => {
        if (ghostRef.current) {
          ghostRef.current.style.transform = `translate3d(${gx}px, ${gy}px, 0) translate(-50%, -95%) rotate(${d.rot.toFixed(1)}deg)`;
        }
      });

      // PERFORMANCE: the rest of onPointerMove does forced synchronous layout
      // (getBoundingClientRect, querySelectorAll, offsetLeft/offsetWidth per
      // card, elementFromPoint). At raw pointer rate (120-240Hz) this thrashed
      // layout every event. Throttle to one rAF — store latest coords, process
      // at most once per frame.
      d.pendingMoveX = e.clientX;
      d.pendingMoveY = e.clientY;
      if (moveRafRef.current) return;
      moveRafRef.current = requestAnimationFrame(() => {
        moveRafRef.current = null;
        const mx = d.pendingMoveX;
        const my = d.pendingMoveY;
        if (mx == null || my == null || !touchDragRef.current?.active) return;

      // live-reorder gap (Torofun-style): only while the finger is over the
      // hand band; outside it the hand closes the gap and re-forms the fan
      const panel = handPanelRef.current;
      if (panel) {
        const rect = panel.getBoundingClientRect();
        const inBand = my > rect.top - 40 && my < rect.bottom + 30;
        if (inBand) {
          const fx = mx - rect.left;
          const els = [...panel.querySelectorAll(".hand-card")];
          let idx = 0;
          for (const el of els) {
            const cardId = me?.cards?.[Number(el.dataset.handIdx)]?.id;
            if (d.idSet?.has(cardId)) continue;
            if (fx > el.offsetLeft + el.offsetWidth / 2) idx++;
          }
          const cur = dragInfoRef.current;
          if (!cur || cur.insertIdx !== idx || !cur.slotW || cur.away) {
            updateDragInfo({ hiddenIds: d.ids, insertIdx: idx, count: d.ids.length, slotW: measureSlotW(panel), away: false });
          }
        } else if (dragInfoRef.current && !dragInfoRef.current.away) {
          // Finger left the hand band: keep the dragged card HIDDEN and let
          // the fan close over its slot (away=true, no chevron) instead of
          // clearing dragInfo — clearing made the card pop back into view at
          // its original slot while the ghost kept following the finger.
          updateDragInfo({ ...dragInfoRef.current, away: true });
        }
      }

      // Highlights only re-render when the drop target actually changes.
      // While the live-reorder gap is open, the gap itself marks the
      // slot — skip the old dashed outline on hand cards (visual noise).
      const el = document.elementFromPoint(mx, my);
      const handEl = el?.closest?.("[data-hand-idx]");
      const meldEl = el?.closest?.("[data-meld-player-id][data-meld-group-index]");
      const newDragIdx = handEl && !dragInfoRef.current ? Number(handEl.dataset.handIdx) : null;
      const newDrop = meldEl ? { playerId: meldEl.dataset.meldPlayerId, groupIndex: Number(meldEl.dataset.meldGroupIndex) } : null;
      setDragOverIdx(prev => (prev === newDragIdx ? prev : newDragIdx));
      setDropTarget(prev => {
        if (!prev && !newDrop) return prev;
        if (prev && newDrop && prev.playerId === newDrop.playerId && prev.groupIndex === newDrop.groupIndex) return prev;
        return newDrop;
      });
      }); // end rAF-throttled move processing
    } // end onPointerMove

    function onPointerUp(e) {
      const d = touchDragRef.current;
      if (!d.active) return;
      // try/finally: a stale active drag must never survive the pointerup —
      // it made every later tap run the drop logic and swallow the click
      // (buttons like Comprar/Passar stopped responding until a rotation
      // fired pointercancel and cleaned the state).
      try {
        if (!d.dragging) return;
        e.preventDefault();
      const ids = d.ids || [];
      // iOS Safari sometimes reports clientX/clientY as 0 on pointerup.
      // Fall back to the last coordinates tracked during pointermove.
      const dropX = e.clientX || d.x;
      const dropY = e.clientY || d.y;
      const el = document.elementFromPoint(dropX, dropY);
      const handEl = el?.closest?.("[data-hand-idx]");
      const discardEl = el?.closest?.("[data-discard-drop]");
      const meldEl = el?.closest?.("[data-meld-player-id][data-meld-group-index]");
      const pilesEl = el?.closest?.(".center-piles");
      const tableEl = el?.closest?.("[data-table-drop]");
      const myZoneEl = el?.closest?.("[data-my-melds]");

      // The whole center-piles zone (hint + deck + discard pile) counts as
      // the discard drop zone: the pile button alone was a small hitbox and
      // near-miss drops made the card fly back to the hand.
      if ((discardEl || pilesEl) && canDiscard && ids.length === 1) {
        setSelected(new Set());
        setPeekedCardId(null);
        // fly from the ghost's current visual position (under the finger)
        beginDiscardDrop(ids[0], ghostRef.current || {
          getBoundingClientRect: () => ({ left: dropX - 26, top: dropY - 70, width: 52, height: 76, right: dropX + 26, bottom: dropY + 6 }),
        });
      } else if (meldEl && canDiscard && me?.hasDropped && ids.length) {
        setSelected(new Set());
        setPeekedCardId(null);
        flyCardsToZone(ids, meldEl, ghostRef.current);
        action("addToMeldMany", { cardIds: ids, targetPlayerId: meldEl.dataset.meldPlayerId, groupIndex: Number(meldEl.dataset.meldGroupIndex) });
      } else if ((tableEl || myZoneEl) && !pilesEl && canDiscard && !me?.hasDropped && ids.length >= 3) {
        // Drop on the felt / directly in front of me: open the dragged cards,
        // exactly like the Abrir button. This branch must come BEFORE the
        // reorder branch: dragInfo is set during every drag, so the old order
        // let the reorder branch swallow felt drops and "drag to open" never
        // fired (mobile and desktop). pilesEl excludes the draw/discard piles,
        // which sit inside the felt drop area.
        setSelected(new Set());
        setPeekedCardId(null);
        flyCardsToZone(ids, myMeldsEl(), ghostRef.current);
        action("meld", { cardIds: ids });
      } else if ((handEl || (dragInfoRef.current && !dragInfoRef.current.away)) && me?.cards?.length && ids.length) {
        const moving = me.cards.filter(c => ids.includes(c.id));
        const remaining = me.cards.filter(c => !ids.includes(c.id));
        let insertAt;
        const slot = dragInfoRef.current;
        if (slot) {
          // drop into the live gap the finger opened while dragging
          insertAt = Math.max(0, Math.min(remaining.length, slot.insertIdx));
        } else {
          const targetIdx = Number(handEl.dataset.handIdx);
          const beforeTarget = me.cards.findIndex(c => c.id === me.cards[targetIdx]?.id);
          const removedBefore = me.cards.slice(0, beforeTarget).filter(c => ids.includes(c.id)).length;
          insertAt = Math.max(0, Math.min(remaining.length, targetIdx - removedBefore));
        }
        const reordered = [...remaining.slice(0, insertAt), ...moving, ...remaining.slice(insertAt)];
        if (slot) {
          // keep the gap open until the server confirms the new order (onGame);
          // the timeout is a safety net if the action is rejected or lost
          const pending = { ...slot, pendingDrop: true, expectedIds: reordered.map((c) => c.id) };
          dragInfoRef.current = pending;
          setDragInfo(pending);
          trackedTimeout(() => {
            if (dragInfoRef.current?.pendingDrop) {
              dragInfoRef.current = null;
              setDragInfo(null);
              setHandEpoch((e) => e + 1);
            }
          }, 1500);
        }
        sendReorder(reordered);
      }
      } finally {
        cleanupTouchDrag();
      }
    }

    window.addEventListener("pointermove", onPointerMove, { passive: false });
    window.addEventListener("pointerup", onPointerUp, { passive: false });
    window.addEventListener("pointercancel", cleanupTouchDrag);
    // Rotating the device mid-gesture can swallow the pointerup/pointercancel;
    // drop any in-flight drag state so the new orientation starts clean.
    window.addEventListener("orientationchange", cleanupTouchDrag);
    return () => {
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", cleanupTouchDrag);
      window.removeEventListener("orientationchange", cleanupTouchDrag);
    };
  }, [me, canDiscard, selected, code, pendingAction]);

  function onDiscardDrop(e) {
    e.preventDefault();
    e.stopPropagation();
    const ids = dragRef.current.ids || [];
    if (!canDiscard || ids.length !== 1) return;
    setSelected(new Set());
    const x = e.clientX || 0;
    const y = e.clientY || 0;
    beginDiscardDrop(ids[0], {
      getBoundingClientRect: () => ({ left: x - 26, top: y - 70, width: 52, height: 76, right: x + 26, bottom: y + 6 }),
    });
  }

  function onMeldZoneDrop(e) {
    e.preventDefault();
    const ids = dragRef.current.ids || [];
    if (!canDiscard || ids.length < 3 || me?.hasDropped) return;
    setSelected(new Set());
    setPeekedCardId(null);
    flyCardsToZone(ids, myMeldsEl());
    action("meld", { cardIds: ids });
  }

  // Tap a player's open meld group with cards selected: send them all.
  function onGroupClick(targetPlayerId, groupIndex, groupEl) {
    if (!canDiscard || !me?.hasDropped || !selected.size || actionBlocked) return;
    const ids = [...selected];
    setSelected(new Set());
    setPeekedCardId(null);
    flyCardsToZone(ids, groupEl);
    action("addToMeldMany", { cardIds: ids, targetPlayerId, groupIndex });
  }

  function onGroupDrop(e, targetPlayerId, groupIndex) {
    e.preventDefault();
    e.stopPropagation();
    setDropTarget(null);
    const ids = dragRef.current.ids || [];
    if (!canDiscard || !me?.hasDropped || !ids.length) return;
    setSelected(new Set());
    setPeekedCardId(null);
    flyCardsToZone(ids, e.currentTarget);
    action("addToMeldMany", { cardIds: ids, targetPlayerId, groupIndex });
  }

  return {
    dragOverIdx,
    dropTarget,
    ghost,
    ghostRef,
    dragInfo,
    dragInfoRef,
    setDragInfo,
    handEpoch,
    setHandEpoch,
    suppressNextClickRef,
    startTouchCard,
    onDiscardDrop,
    onMeldZoneDrop,
    onGroupClick,
    onGroupDrop,
  };
}
