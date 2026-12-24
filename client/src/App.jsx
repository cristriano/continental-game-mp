import { useEffect, useMemo, useRef, useState } from "react";
import { socket } from "./socket";
import { ROUNDS, TURN_ORDER, VALUE_RANK, SUIT_ORDER, TURN_TIMEOUT_MS } from "../../shared/constants.js";
import { contraNeedsPenalty } from "../../shared/rules.js";
import { displayName } from "./cardUtils.js";
import { PlayingCard } from "./ui/PlayingCard.jsx";
import { PlayerSeat } from "./ui/PlayerSeat.jsx";
import { CenterPiles } from "./ui/CenterPiles.jsx";
import { Hand } from "./ui/Hand.jsx";
import { Melds } from "./ui/Melds.jsx";
import { NewLobby } from "./ui/NewLobby.jsx";
import { ContraModal, RoundEndModalNew, ScoreboardModal, LogPanel } from "./ui/GameModals.jsx";
import { Timer } from "./ui/Timer.jsx";
import "./styles/theme.css";
import "./styles/ui.css";
import "./styles/table.css";
import "./styles/game.css";

// App — the Continental multiplayer client: game logic (socket, state,
// reconnect, drag, actions, card-flight animations) with the rebuild
// presentation (Torofun-dark "Azul Petróleo"). Replaced the old green UI;
// the old frontend lives on in git history and the backup-frontend-atual branch.

function getSeatStorage() {
  // Seat identity must be per-tab/window. localStorage is shared between tabs,
  // which made two browser windows reconnect as the same player and allowed
  // one click to satisfy readiness. sessionStorage survives refresh but is
  // isolated per tab, which is exactly what we need.
  if (typeof window === "undefined") {
    return { getItem: () => null, setItem: () => {}, removeItem: () => {} };
  }
  return window.sessionStorage;
}

function getGlobalStorage() {
  if (typeof window === "undefined") {
    return { getItem: () => null, setItem: () => {}, removeItem: () => {} };
  }
  return window.localStorage;
}
const seatStore = getSeatStorage();
const globalStore = getGlobalStorage();

export default function App() {
  const [name, setName] = useState(globalStore.getItem("continental_name") || "");
  const initialRoomCode = (() => {
    if (typeof window === "undefined") return globalStore.getItem("continental_roomCode") || "";
    const params = new URLSearchParams(window.location.search);
    const fromQuery = (params.get("room") || params.get("code") || "").toUpperCase();
    const savedCode = (globalStore.getItem("continental_roomCode") || "").toUpperCase();

    // Invite links are allowed to point to a different room than the last
    // saved session on this device. In that case we must NOT try to reconnect
    // with the old seat token, otherwise the server correctly returns
    // "Reconnect failed" before the user can join the invited room.
    if (fromQuery && savedCode && fromQuery !== savedCode) {
      seatStore.removeItem("continental_seatId");
      seatStore.removeItem("continental_seatToken");
      globalStore.setItem("continental_roomCode", fromQuery);
    }

    return (fromQuery || savedCode || "").toUpperCase();
  })();
  const [code, setCode] = useState(initialRoomCode);
  const [seatId, setSeatId] = useState(seatStore.getItem("continental_seatId") || null);
  const [seatToken, setSeatToken] = useState(seatStore.getItem("continental_seatToken") || null);
  const [game, setGame] = useState(null);
  const [showBoard, setShowBoard] = useState(false);
  const [showLog, setShowLog] = useState(false);
  const [error, setError] = useState("");
  const [connected, setConnected] = useState(socket.connected);
  const [selected, setSelected] = useState(new Set());
  const [peekedCardId, setPeekedCardId] = useState(null);
  const dragRef = useRef({ ids: [], source: null });
  const [dragOverIdx, setDragOverIdx] = useState(null);
  const [dropTarget, setDropTarget] = useState(null);
  const touchDragRef = useRef({ active:false, ready:false, dragging:false, ids:[], startX:0, startY:0, x:0, y:0, timer:null });
  // Ghost content is set ONCE when a drag starts; its position is then updated
  // directly on the DOM (via ghostRef) inside requestAnimationFrame. This avoids
  // a full React re-render on every pointermove, which made dragging feel laggy
  // on phones. Highlights (dragOverIdx/dropTarget) only re-render on change.
  const [ghost, setGhost] = useState(null);
  const ghostRef = useRef(null);
  const ghostRafRef = useRef(0);
  // Torofun-style live reorder while touch-dragging: which cards are hidden
  // (the dragged ones) and where the gap sits. Mirrored in a ref so the
  // pointer handlers always read the latest value without re-binding.
  const [dragInfo, setDragInfo] = useState(null);
  const dragInfoRef = useRef(null);
  // Set on a drag-to-discard drop: suppresses the generic hand->pile flight
  // for that discard (the drop already flies the card from the drop point).
  const discardDropRef = useRef(null);
  function updateDragInfo(next) {
    dragInfoRef.current = next;
    setDragInfo(next);
  }
  // bumped when a drop is confirmed: remounts the hand so the new order
  // renders without transitions (no slide-back artifact)
  const [handEpoch, setHandEpoch] = useState(0);
  const suppressNextClickRef = useRef(false);
  const [pendingAction, setPendingAction] = useState(false);
  const reconnectAttemptedRef = useRef(false);
  const deckPileRef = useRef(null);
  const discardPileRef = useRef(null);
  const handPanelRef = useRef(null);
  const previousGameRef = useRef(null);
  const flightTimerRef = useRef(null);
  const flightQueueTimersRef = useRef([]);
  const [cardFlight, setCardFlight] = useState(null);
  // Turn timer: the server broadcasts turnEndsAt (server clock). The offset
  // between server and local clocks is re-estimated on every game_state so the
  // countdown stays correct even on devices with a wrong clock.
  const clockOffsetRef = useRef(0);
  const [nowTick, setNowTick] = useState(Date.now());

  useEffect(() => { globalStore.setItem("continental_name", name || ""); }, [name]);
  useEffect(() => { if (code) globalStore.setItem("continental_roomCode", code); }, [code]);
  useEffect(() => { if (seatId) seatStore.setItem("continental_seatId", seatId); }, [seatId]);
  useEffect(() => { if (seatToken) seatStore.setItem("continental_seatToken", seatToken); }, [seatToken]);
  useEffect(() => {
    const tryReconnect = () => {
      const savedCode = (globalStore.getItem("continental_roomCode") || "").toUpperCase();
      const savedSeatId = seatStore.getItem("continental_seatId");
      const savedToken = seatStore.getItem("continental_seatToken");
      if (!savedCode || !savedSeatId || !savedToken || reconnectAttemptedRef.current) return;
      reconnectAttemptedRef.current = true;
      setCode(savedCode);
      setPendingAction(true);
      socket.emit("reconnect_room", { code: savedCode, seatId: savedSeatId, seatToken: savedToken, name: globalStore.getItem("continental_name") || name }, ackHandler);
    };

    const onConnect = () => {
      setConnected(true);
      setError("");
      tryReconnect();
    };
    const onDisconnect = () => setConnected(false);
    const onConnectError = (err) => { setConnected(false); setError(`Cannot connect to server: ${err.message}`); };
    const onGame = (state) => {
      if (state.serverNow) clockOffsetRef.current = state.serverNow - Date.now();
      setNowTick(Date.now());
      // A pending drop is confirmed by the game state that includes the new
      // order. Clear the live-gap overlay in the SAME batch as setGame so the
      // hand renders once, directly in the new order — the dragged card never
      // reappears at its old slot (the "return to initial" artifact).
      const pend = dragInfoRef.current;
      if (pend?.pendingDrop) {
        const st = state.players?.find((p) => p.id === state.viewerSeatId);
        const ids = st?.cards?.map((c) => c.id) || [];
        const exp = pend.expectedIds;
        const match = !exp || (ids.length === exp.length && ids.every((id, i) => id === exp[i]));
        if (match) {
          dragInfoRef.current = null;
          setDragInfo(null);
          setHandEpoch((e) => e + 1);
        }
      }
      setGame(state);
    };
    socket.on("connect", onConnect);
    socket.on("disconnect", onDisconnect);
    socket.on("connect_error", onConnectError);
    socket.on("game_state", onGame);

    // Important: Vite/React can mount after Socket.IO has already connected,
    // so the "connect" event may not fire again. Try once immediately too.
    if (socket.connected) onConnect();

    return () => {
      socket.off("connect", onConnect);
      socket.off("disconnect", onDisconnect);
      socket.off("connect_error", onConnectError);
      socket.off("game_state", onGame);
    };
  }, []);

  useEffect(() => {
    setSelected(new Set());
    setPeekedCardId(null);
  }, [game?.roundIndex, game?.phase === "round_end", game?.phase === "game_end"]);

  // Tick once per second while a turn timer is running so the countdown ring
  // and text update without waiting for the next game_state broadcast.
  useEffect(() => {
    if (!game?.turnEndsAt) return;
    const id = setInterval(() => setNowTick(Date.now()), 1000);
    return () => clearInterval(id);
  }, [game?.turnEndsAt]);

  function saveSession(nextCode, nextSeatId, nextSeatToken) {
    if (nextCode) globalStore.setItem("continental_roomCode", String(nextCode).toUpperCase());
    if (nextSeatId) seatStore.setItem("continental_seatId", String(nextSeatId));
    if (nextSeatToken) seatStore.setItem("continental_seatToken", String(nextSeatToken));
  }

  function ackHandler(res) {
    setPendingAction(false);
    if (!res?.ok) {
      const msg = res?.error || "Unknown error";
      setError(msg);
      const lowerMsg = String(msg).toLowerCase();
      if (lowerMsg.includes("reconnect") || lowerMsg.includes("seat already connected")) {
        seatStore.removeItem("continental_seatId");
        seatStore.removeItem("continental_seatToken");
        setSeatId(null);
        setSeatToken(null);
        reconnectAttemptedRef.current = false;
      }
      return;
    }
    setError("");

    // Persist immediately inside the ack. Relying only on useEffect/state can lose
    // the seat token if the user refreshes right after creating/joining a room.
    if (res.code || res.seatId || res.seatToken) {
      const nextCode = res.code || code;
      const nextSeatId = res.seatId || seatId;
      const nextSeatToken = res.seatToken || seatToken;
      saveSession(nextCode, nextSeatId, nextSeatToken);
      if (nextCode) setCode(nextCode);
      if (nextSeatId) setSeatId(nextSeatId);
      if (nextSeatToken) setSeatToken(nextSeatToken);
      if (nextCode && typeof window !== "undefined") {
        const url = new URL(window.location.href);
        url.searchParams.set("room", String(nextCode).toUpperCase());
        window.history.replaceState({}, "", url.toString());
      }
    }
  }
  const emit = (event, payload) => {
    setPendingAction(true);
    socket.emit(event, payload, ackHandler);
  };

  const joinOrReconnect = () => {
    const wantedCode = (code || "").toUpperCase();
    // The Join button must mean "join as a new player". Auto-reconnect is
    // already attempted on page load for refreshes. Reusing a saved seat token
    // here caused two tabs/windows in the same browser to reconnect as the
    // same seat, so the room had only one human and Start Game did not wait.
    seatStore.removeItem("continental_seatId");
    seatStore.removeItem("continental_seatToken");
    setSeatId(null);
    setSeatToken(null);
    reconnectAttemptedRef.current = false;
    emit("join_room", { code: wantedCode, name });
  };
  const action = (type, payload = {}) => {
    if (pendingAction && type !== "reorderHand") return;
    setPendingAction(true);
    socket.emit("action", { code, type, payload }, ackHandler);
  };

  function leaveLocalRoom() {
    globalStore.removeItem("continental_roomCode");
    seatStore.removeItem("continental_seatId");
    seatStore.removeItem("continental_seatToken");
    setCode("");
    setSeatId(null);
    setSeatToken(null);
    setGame(null);
    setSelected(new Set());
    reconnectAttemptedRef.current = false;
    if (typeof window !== "undefined") window.history.replaceState({}, "", window.location.pathname);
  }

  function inviteLink(roomCode = game?.roomCode || code) {
    if (typeof window === "undefined" || !roomCode) return "";
    const url = new URL(window.location.href);
    url.searchParams.set("room", String(roomCode).toUpperCase());
    return url.toString();
  }

  async function copyInviteLink() {
    const link = inviteLink();
    if (!link) return;
    try {
      await navigator.clipboard?.writeText(link);
      setError("Link da sala copiado.");
      setTimeout(()=>setError(""), 1800);
    } catch {
      setError(link);
    }
  }


  function sendReorder(cards) {
    action("reorderHand", { cardIds: cards.map(c => c.id) });
  }

  function onCardDragStart(e, card, idx) {
    const ids = selected.has(card.id) ? [...selected] : [card.id];
    dragRef.current = { ids, source: "hand" };
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/plain", ids.join(","));
  }

  function onCardDragOver(e, idx) {
    e.preventDefault();
    setDragOverIdx(idx);
  }

  function onCardDrop(e, targetIdx) {
    e.preventDefault();
    e.stopPropagation();
    setDragOverIdx(null);
    const ids = dragRef.current.ids || [];
    if (!me?.cards?.length || !ids.length) return;

    const moving = me.cards.filter(c => ids.includes(c.id));
    const remaining = me.cards.filter(c => !ids.includes(c.id));
    const beforeTarget = me.cards.findIndex(c => c.id === me.cards[targetIdx]?.id);
    let insertAt = targetIdx;
    const removedBefore = me.cards.slice(0, beforeTarget).filter(c => ids.includes(c.id)).length;
    insertAt = Math.max(0, Math.min(remaining.length, targetIdx - removedBefore));
    const reordered = [...remaining.slice(0, insertAt), ...moving, ...remaining.slice(insertAt)];
    sendReorder(reordered);
  }

  function onDragEnd() {
    dragRef.current = { ids: [], source: null };
    setDragOverIdx(null);
    setDropTarget(null);
  }

  // Shared by touch and HTML5 discard drops. Without this the dropped card
  // reappeared in the hand while the server roundtrip was in flight and then
  // played a second hand->pile animation ("card goes back, then flies again").
  // Now the card stays hidden in its slot until the server confirms (same
  // pendingDrop mechanism as reorder drops) and flies once, from the drop
  // point straight into the pile.
  function beginDiscardDrop(cardId, fromEl) {
    const cards = me?.cards || [];
    const card = cards.find(c => c.id === cardId) || null;
    const originalIdx = Math.max(0, cards.findIndex(c => c.id === cardId));
    const pending = {
      hiddenIds: [cardId],
      // original index in "remaining" coordinates keeps every other card at
      // dx=0: the gap stays exactly at the card's slot, nothing slides
      insertIdx: originalIdx,
      count: 1,
      slotW: 0,
      pendingDrop: true,
      kind: "discard",
      expectedIds: cards.filter(c => c.id !== cardId).map(c => c.id),
    };
    dragInfoRef.current = pending;
    setDragInfo(pending);
    discardDropRef.current = { cardId, ts: Date.now() };
    startCardFlight({ card, back: false, fromEl, toEl: pileCardEl(discardPileRef), direction: "discard" });
    action("discard", { cardId });
    // safety net: a rejected/lost action restores the hand
    setTimeout(() => {
      if (dragInfoRef.current?.pendingDrop && dragInfoRef.current?.kind === "discard") {
        dragInfoRef.current = null;
        setDragInfo(null);
        setHandEpoch((e) => e + 1);
        discardDropRef.current = null;
      }
    }, 1500);
  }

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
    action("meld", { cardIds: ids });
  }

  function onGroupDrop(e, targetPlayerId, groupIndex) {
    e.preventDefault();
    e.stopPropagation();
    setDropTarget(null);
    const ids = dragRef.current.ids || [];
    if (!canDiscard || !me?.hasDropped || ids.length !== 1) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const horizontal = rect.width >= rect.height;
    const side = horizontal
      ? (e.clientX < rect.left + rect.width / 2 ? "left" : "right")
      : (e.clientY < rect.top + rect.height / 2 ? "left" : "right");
    action("addToMeld", { cardId: ids[0], targetPlayerId, groupIndex, side });
  }

  const viewerSeatId = game?.viewerSeatId || seatId;
  const me = game?.players?.find(p => p.id === viewerSeatId);
  const round = ROUNDS[game?.roundIndex || 0];
  const topDiscard = game?.discardPile?.[0];
  const isMyTurn = game?.turn === viewerSeatId;
  // Turn timer countdown (server-authoritative deadline, local clock corrected
  // by the offset estimated from serverNow on each game_state). Broadcast for
  // every player's window — seats show the ring on the active player.
  const turnTotalMs = game?.turnTimeoutMs || TURN_TIMEOUT_MS;
  const turnSeconds = game?.turnEndsAt
    ? Math.max(0, Math.ceil((game.turnEndsAt - (nowTick + clockOffsetRef.current)) / 1000))
    : 0;
  const canDraw = isMyTurn && game?.phase === "draw";
  const canDiscard = isMyTurn && game?.phase === "discard";
  const canContra = isMyTurn && game?.phase === "contra" && game?.contra?.cardId;
  const contraCard = game?.discardPile?.find(c => c.id === game?.contra?.cardId);
  const roomFull = (game?.players || []).filter(p => p.type !== "empty").length >= 4;
  const actionBlocked = pendingAction && game?.phase !== "lobby";
  const humanSeats = (game?.players || []).filter(p => p.type === "human");
  const startReady = game?.ready?.start || {};
  const startReadyCount = humanSeats.filter(p => startReady[p.id]).length;
  const startReadyNeeded = Math.max(1, humanSeats.length);
  const meStartReady = !!startReady[viewerSeatId];
  const startButtonLabel = game?.phase === "lobby"
    ? (meStartReady ? `Pronto (${startReadyCount}/${startReadyNeeded})` : `Start Game (${startReadyCount}/${startReadyNeeded})`)
    : "Start Game";
  const inLobby = game?.phase === "lobby";
  const neededCards = round ? round.trios * 3 + round.seqs * 4 : 0;

  const positions = useMemo(() => {
    if (!game) return {};
    const myIdxRaw = TURN_ORDER.indexOf(viewerSeatId || "seat1");
    const myIdx = myIdxRaw >= 0 ? myIdxRaw : 0;
    const relative = (offset) => TURN_ORDER[(myIdx + offset + TURN_ORDER.length) % TURN_ORDER.length];
    return {
      bottom: game.players.find(p => p.id === relative(0)),
      // Counter-clockwise table: from your bottom seat, the next player is on the right,
      // then top, then left. This keeps the local player always at bottom while preserving
      // the server authoritative order: seat1 → seat4 → seat3 → seat2.
      right: game.players.find(p => p.id === relative(1)),
      top: game.players.find(p => p.id === relative(2)),
      left: game.players.find(p => p.id === relative(3)),
    };
  }, [game, viewerSeatId]);

  function getPlayerTargetEl(playerId) {
    if (!playerId) return null;
    if (playerId === viewerSeatId) return handPanelRef.current;
    return document.querySelector(`[data-player-seat="${playerId}"]`);
  }

  // Flight animations must aim at the pile's CARD, not the pile button —
  // the button rect includes the label below the card, so aiming at the
  // button center made cards land ~10px off and look stuck in mid-air.
  function pileCardEl(ref) {
    return ref.current?.querySelector?.(".pile-card-wrap") || ref.current;
  }

  function startCardFlight({ card, back=false, fromEl, toEl, direction="draw" }) {
    if (!fromEl || !toEl || typeof window === "undefined") return;
    const from = fromEl.getBoundingClientRect();
    const to = toEl.getBoundingClientRect();
    const startX = from.left + from.width / 2;
    const startY = from.top + from.height / 2;
    const endX = to.left + to.width / 2;
    const endY = to.top + to.height / 2;
    clearTimeout(flightTimerRef.current);
    setCardFlight({
      card,
      back,
      direction,
      style: {
        "--flight-x": `${startX}px`,
        "--flight-y": `${startY}px`,
        "--flight-dx": `${endX - startX}px`,
        "--flight-dy": `${endY - startY}px`,
      },
    });
    flightTimerRef.current = setTimeout(() => setCardFlight(null), direction === "discard" ? 400 : 620);
  }

  function queueCardFlight(args, delay = 0) {
    const timer = setTimeout(() => startCardFlight(args), delay);
    flightQueueTimersRef.current.push(timer);
    flightQueueTimersRef.current = flightQueueTimersRef.current.slice(-8);
  }

  function playerFromLogEntry(entry) {
    if (!entry || !game?.players?.length) return null;
    return game.players
      .filter(p => p.type !== "empty")
      .sort((a,b) => (b.name || "").length - (a.name || "").length)
      .find(p => entry.startsWith(p.name || p.id));
  }

  function animateBotLogEntries(current, previous) {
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
      if (entry.includes(" comprou ")) {
        const fromEl = entry.includes(" do descarte") ? pileCardEl(discardPileRef) : pileCardEl(deckPileRef);
        queueCardFlight({ back:true, fromEl, toEl:getPlayerTargetEl(player.id), direction:"draw" }, delay);
        queued = true;
      } else if (entry.includes(" descartou ")) {
        queueCardFlight({ card: current.discardTop, back:false, fromEl:getPlayerTargetEl(player.id), toEl:pileCardEl(discardPileRef), direction:"discard" }, delay);
        queued = true;
      }
    });
    return queued;
  }

  useEffect(() => {
    if (!game?.players?.length) return;
    const current = {
      drawCount: game.drawCount ?? 0,
      discardTopId: game.discardPile?.[0]?.id || null,
      discardTop: game.discardPile?.[0] || null,
      players: Object.fromEntries((game.players || []).map(p => [p.id, {
        id: p.id,
        type: p.type,
        count: p.cardCount ?? p.cards?.length ?? 0,
        cards: p.cards || [],
      }])),
      log: game.log || [],
    };
    const previous = previousGameRef.current;
    previousGameRef.current = current;
    if (!previous || game.phase === "lobby") return;
    const botLogAnimated = animateBotLogEntries(current, previous);

    for (const player of game.players || []) {
      const before = previous.players[player.id];
      const after = current.players[player.id];
      if (!before || !after) continue;
      const delta = after.count - before.count;
      if (delta === 1 && !(botLogAnimated && player.type === "bot")) {
        const beforeIds = new Set(before.cards.map(c => c.id));
        const addedCard = after.cards.find(c => !beforeIds.has(c.id));
        const sourceEl = current.discardTopId !== previous.discardTopId && previous.discardTopId
          ? pileCardEl(discardPileRef)
          : pileCardEl(deckPileRef);
        startCardFlight({
          card: player.id === viewerSeatId ? addedCard : null,
          back: player.id !== viewerSeatId || !addedCard,
          fromEl: sourceEl,
          toEl: getPlayerTargetEl(player.id),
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
    action("discard", { cardId });
  }
  function meldSelected() {
    if (selected.size < 3) return;
    const cardIds = [...selected];
    setSelected(new Set());
    setPeekedCardId(null);
    action("meld", { cardIds });
  }

  function sortBySequence() {
    if (!me?.cards?.length) return;
    const sorted = [...me.cards].sort((a,b)=>{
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
    if (!me?.cards?.length) return;
    const counts = new Map();
    for (const c of me.cards) if (!c.isJoker) counts.set(c.value, (counts.get(c.value) || 0) + 1);
    const sorted = [...me.cards].sort((a,b)=>{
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

  function startTouchCard(e, card) {
    if (e.pointerType === "mouse") return;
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
    touchDragRef.current = { active:true, ready:true, dragging:false, ids, startX:e.clientX, startY:e.clientY, x:e.clientX, y:e.clientY, offsetX, offsetY, timer:null };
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
      touchDragRef.current = { active:false, ready:false, dragging:false, ids:[], startX:0, startY:0, x:0, y:0, offsetX:0, offsetY:0, timer:null };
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
        setGhost({ cards: (me?.cards || []).filter(c => d.ids.includes(c.id)).slice(0,3), count: d.ids.length });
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

      // live-reorder gap (Torofun-style): only while the finger is over the
      // hand band; outside it the hand closes the gap and re-forms the fan
      const panel = handPanelRef.current;
      if (panel) {
        const rect = panel.getBoundingClientRect();
        const inBand = e.clientY > rect.top - 40 && e.clientY < rect.bottom + 30;
        if (inBand) {
          const fx = e.clientX - rect.left;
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
      // While the live-reorder gap is open, the chevron already marks the
      // slot — skip the old dashed outline on hand cards (visual noise).
      const el = document.elementFromPoint(e.clientX, e.clientY);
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
    }

    function onPointerUp(e) {
      const d = touchDragRef.current;
      if (!d.active) return;
      if (!d.dragging) { cleanupTouchDrag(); return; }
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
      const tableEl = el?.closest?.("[data-table-drop]");

      if (discardEl && canDiscard && ids.length === 1) {
        setSelected(new Set());
        setPeekedCardId(null);
        // fly from the ghost's current visual position (under the finger)
        beginDiscardDrop(ids[0], ghostRef.current || {
          getBoundingClientRect: () => ({ left: dropX - 26, top: dropY - 70, width: 52, height: 76, right: dropX + 26, bottom: dropY + 6 }),
        });
      } else if (meldEl && canDiscard && me?.hasDropped && ids.length === 1) {
        const rect = meldEl.getBoundingClientRect();
        const horizontal = rect.width >= rect.height;
        const side = horizontal
          ? (dropX < rect.left + rect.width / 2 ? "left" : "right")
          : (dropY < rect.top + rect.height / 2 ? "left" : "right");
        action("addToMeld", { cardId: ids[0], targetPlayerId: meldEl.dataset.meldPlayerId, groupIndex: Number(meldEl.dataset.meldGroupIndex), side });
      } else if ((handEl || dragInfoRef.current) && me?.cards?.length && ids.length) {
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
          setTimeout(() => {
            if (dragInfoRef.current?.pendingDrop) {
              dragInfoRef.current = null;
              setDragInfo(null);
              setHandEpoch((e) => e + 1);
            }
          }, 1500);
        }
        sendReorder(reordered);
      } else if (tableEl && canDiscard && !me?.hasDropped && ids.length >= 3) {
        setSelected(new Set());
        setPeekedCardId(null);
        action("meld", { cardIds: ids });
      }
      cleanupTouchDrag();
    }

    window.addEventListener("pointermove", onPointerMove, { passive:false });
    window.addEventListener("pointerup", onPointerUp, { passive:false });
    window.addEventListener("pointercancel", cleanupTouchDrag);
    return () => {
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", cleanupTouchDrag);
    };
  }, [me, canDiscard, selected, code, pendingAction]);

  // ---------- presentation ----------

  function renderSeat(player, orientation) {
    if (!player || player.type === "empty") {
      return (
        <div className={`seat seat-${orientation} empty-seat`}>
          <div className="seat-avatar">+</div>
          <div className="seat-plate"><span className="seat-name">Livre</span></div>
        </div>
      );
    }
    return (
      <PlayerSeat
        player={player}
        orientation={orientation}
        active={game.turn === player.id}
        timerSeconds={game.turn === player.id && turnSeconds > 0 ? turnSeconds : null}
        timerTotal={Math.round(turnTotalMs / 1000)}
      />
    );
  }

  if (!game && pendingAction && reconnectAttemptedRef.current) {
    return (
      <div className="lobby-screen">
        <h1 className="lobby-title">CONTINENTAL</h1>
        <p className={connected ? "lobby-status ok" : "lobby-status bad"}>{connected ? "● online" : "● offline"}</p>
        <div className="lobby-panel">
          <div className="modal-title">A reconectar...</div>
          <p className="lobby-hint">A tentar voltar à sala {code || globalStore.getItem("continental_roomCode") || ""}.</p>
          <button className="btn full" onClick={leaveLocalRoom}>Cancelar / sair da sala</button>
        </div>
      </div>
    );
  }

  if (!game) {
    return (
      <NewLobby
        connected={connected}
        error={error}
        name={name}
        setName={setName}
        code={code}
        setCode={setCode}
        createRoom={() => emit("create_room", { name })}
        joinRoom={joinOrReconnect}
      />
    );
  }

  const anyOpptMelds = [positions.top, positions.left, positions.right]
    .some((p) => p?.hasDropped && p?.meldedGroups?.length);

  const hint = canContra
    ? "Decide se queres comprar contra"
    : canDraw
      ? "Compre uma carta para continuar"
      : canDiscard
        ? "Descarte ou abata"
        : `A aguardar ${displayName(game.players.find(p => p.id === game.turn), viewerSeatId)}...`;

  return (
    <div className="game-root">
      <div className="top-bar">
        <span className="title">CONTINENTAL</span>
        <span className="round-info">{inLobby ? `Sala ${game.roomCode}` : `${round.label} · ${round.goalPT} · ${round.cards} cartas`}</span>
        <div className="actions">
          <span className="net-status"><span className={connected ? "net-dot ok" : "net-dot bad"} />{connected ? "online" : "offline"}</span>
          {!inLobby && <button className="btn" onClick={() => setShowBoard(v => !v)}>Placar</button>}
          {!inLobby && <button className="btn" onClick={() => setShowLog(v => !v)}>Log</button>}
          <button className="btn" onClick={copyInviteLink}>Link</button>
          {inLobby && <button className="btn" disabled={roomFull || pendingAction} onClick={() => emit("add_bot", { code })}>Add Bot</button>}
          {inLobby && <button className="btn accent" disabled={pendingAction || meStartReady} onClick={() => emit("start_game", { code })}>{startButtonLabel}</button>}
          <button className="btn ghost" onClick={leaveLocalRoom}>Sair</button>
        </div>
      </div>

      {error && <div className="toast-error">{error}</div>}

      <div
        className="table-felt"
        data-table-drop="true"
        onDragOver={e => canDiscard && !me?.hasDropped && e.preventDefault()}
        onDrop={onMeldZoneDrop}
      >
        <div className="table-wood-frame">
          <div className={`table-inner ${anyOpptMelds ? "has-oppt-melds" : ""}`}>
            {!inLobby && renderSeat(positions.top, "top")}
            {!inLobby && renderSeat(positions.left, "left")}
            {!inLobby && renderSeat(positions.right, "right")}

            {/* portrait (+desktop): all opponents' melds in one wrapped zone */}
            {!inLobby && anyOpptMelds && (
              <div className="oppt-melds-zone">
                <Melds player={positions.top} owner={displayName(positions.top, viewerSeatId)} onGroupDrop={onGroupDrop} dropTarget={dropTarget} />
                <Melds player={positions.left} owner={displayName(positions.left, viewerSeatId)} onGroupDrop={onGroupDrop} dropTarget={dropTarget} />
                <Melds player={positions.right} owner={displayName(positions.right, viewerSeatId)} onGroupDrop={onGroupDrop} dropTarget={dropTarget} />
              </div>
            )}
            {/* landscape phones: four meld columns across the top band (CSS toggles which set shows) */}
            {!inLobby && (
              <>
                <Melds player={positions.left} className="melds-col-bl" owner={displayName(positions.left, viewerSeatId)} onGroupDrop={onGroupDrop} dropTarget={dropTarget} />
                <Melds player={positions.top} className="melds-col-tl" owner={displayName(positions.top, viewerSeatId)} onGroupDrop={onGroupDrop} dropTarget={dropTarget} />
                <Melds player={me} className="melds-col-me" owner="Você" onGroupDrop={onGroupDrop} dropTarget={dropTarget} />
                <Melds player={positions.right} className="melds-col-tr" owner={displayName(positions.right, viewerSeatId)} onGroupDrop={onGroupDrop} dropTarget={dropTarget} />
                <Melds player={me} className="melds-mine-felt" owner="Você" onGroupDrop={onGroupDrop} dropTarget={dropTarget} />
              </>
            )}

            {inLobby ? (
              <div className="lobby-center">
                <div className="modal-sub">CÓDIGO DA SALA</div>
                <div className="lobby-room-code">{game.roomCode}</div>
                <div className="lobby-seats">
                  {(game.players || []).map(p => (
                    <div key={p.id} className={p.type === "empty" ? "lobby-seat empty" : "lobby-seat"}>
                      <span>{p.type === "empty" ? "Livre" : displayName(p, viewerSeatId)}</span>
                      <span className={startReady[p.id] ? "seat-state ready" : "seat-state"}>
                        {p.type === "empty" ? "à espera" : p.type === "bot" ? "bot" : startReady[p.id] ? "pronto ✓" : "a preparar..."}
                      </span>
                    </div>
                  ))}
                </div>
                <p className="lobby-hint">{roomFull ? "Sala cheia — já podes iniciar o jogo!" : "Partilha o link ou adiciona bots para preencher a sala."}</p>
                <button className="btn" onClick={copyInviteLink}>Copiar link de convite</button>
              </div>
            ) : (
              <CenterPiles
                drawCount={game.drawCount ?? 0}
                topDiscard={topDiscard}
                // visual state follows the phase only; gating it on
                // actionBlocked made the piles flash dim while an action
                // (e.g. a reorder) was in flight. Clicks are guarded below.
                canDraw={canDraw}
                highlight={canDraw}
                hint={hint}
                onDrawDeck={() => !actionBlocked && action("drawDeck")}
                onDrawDiscard={() => !actionBlocked && action("drawDiscard")}
                deckRef={deckPileRef}
                discardRef={discardPileRef}
                onDiscardDragOver={e => canDiscard && e.preventDefault()}
                onDiscardDrop={onDiscardDrop}
              />
            )}
          </div>
        </div>
      </div>

      {!inLobby && (
        <div className="table-bottom">
          <div className="hand-actions">
            <span className="hand-count">{me?.cardCount ?? me?.cards?.length ?? 0} cartas</span>
            {isMyTurn && turnSeconds > 0 && (
              <span className="hand-timer" title="O teu tempo de turno">
                <Timer seconds={turnSeconds} total={Math.round(turnTotalMs / 1000)} active urgentAt={10} />
              </span>
            )}
            {selected.size > 0 && (me?.hasDropped
              ? <span className="sel-badge warn">Já abateste</span>
              : <span className={selected.size >= neededCards ? "sel-badge" : "sel-badge warn"}>{selected.size} sel. / mín. {neededCards}</span>)}
            <button className="btn" onClick={sortBySequence}>Sequência</button>
            <button className="btn" onClick={sortByGroups}>Pares/Trios</button>
            <button className="btn" disabled={!canDiscard || selected.size !== 1} onClick={discardSelected}>Descartar</button>
            <button className="btn accent" disabled={!canDiscard || selected.size < 3 || me?.hasDropped} onClick={meldSelected}>Abater</button>
          </div>
          <div ref={handPanelRef} className="hand-panel" data-player-seat={viewerSeatId}>
            <Hand
              cards={me?.cards || []}
              selected={selected}
              peekedId={peekedCardId}
              dragOverIdx={dragOverIdx}
              dragInfo={dragInfo}
              handEpoch={handEpoch}
              onPointerDownCard={startTouchCard}
              onClickCard={(card) => {
                if (suppressNextClickRef.current) { suppressNextClickRef.current = false; return; }
                toggleCard(card.id);
              }}
              onDoubleClickCard={(card) => canDiscard && !actionBlocked && action("discard", { cardId: card.id })}
              draggable
              onDragStartCard={onCardDragStart}
              onDragOverCard={onCardDragOver}
              onDropCard={onCardDrop}
              onDragEndCard={onDragEnd}
            />
          </div>
        </div>
      )}

      {ghost && (
        <div ref={ghostRef} className="drag-ghost" style={{ transform: "translate3d(-9999px,-9999px,0) translate(-50%,-115%)" }}>
          <div className="drag-ghost-cards">
            {(ghost.cards || []).map((c, i) => <PlayingCard key={c.id || i} card={c} size="md" />)}
            {ghost.count > 1 && <span className="drag-ghost-count">{ghost.count}</span>}
          </div>
        </div>
      )}

      {cardFlight && (
        <div className={`card-flight ${cardFlight.direction}`} style={cardFlight.style}>
          <PlayingCard card={cardFlight.card} back={cardFlight.back} size="md" />
        </div>
      )}

      {canContra && (
        <ContraModal
          card={contraCard}
          needsPenalty={contraNeedsPenalty(viewerSeatId, game?.contra?.discardedBy)}
          blocked={actionBlocked}
          onBuy={() => action("buyContra")}
          onPass={() => action("passContra")}
        />
      )}
      <RoundEndModalNew game={game} meId={viewerSeatId} onNextRound={() => action("nextRound")} />
      {showBoard && <ScoreboardModal game={game} meId={viewerSeatId} onClose={() => setShowBoard(false)} />}
      {showLog && <LogPanel log={game.log || []} onClose={() => setShowLog(false)} />}
    </div>
  );
}
