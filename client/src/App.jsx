import { useEffect, useMemo, useRef, useState } from "react";
import { socket } from "./socket";
import "./style.css";
import { ROUNDS, TURN_ORDER, VALUE_RANK, SUIT_ORDER } from "../../shared/constants.js";
import { contraNeedsPenalty } from "../../shared/rules.js";
import { cardLabel, displayName } from "./components/cardUtils.js";
import { PlayingCard } from "./components/PlayingCard.jsx";
import { MiniMelds } from "./components/MiniMelds.jsx";
import { BotPlayer } from "./components/BotPlayer.jsx";
import { RoundBanner } from "./components/RoundBanner.jsx";
import { Lobby } from "./components/Lobby.jsx";
import { RoundEndModal } from "./components/RoundEndModal.jsx";
import { Scoreboard } from "./components/Scoreboard.jsx";
import { ContractStatus } from "./components/ContractStatus.jsx";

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

  useEffect(() => {
    const setViewportVars = () => {
      const width = window.visualViewport?.width || window.innerWidth;
      const height = window.visualViewport?.height || window.innerHeight;
      document.documentElement.style.setProperty("--app-height", `${height}px`);
      document.documentElement.style.setProperty("--app-width", `${width}px`);

      // Real iPhone landscape has a very small visual viewport because of the browser UI.
      // Scale the whole board only in short landscape screens so it fits without scrolling.
      const isLandscape = width > height;
      const isShort = height <= 520;
      if (isLandscape && isShort) {
        const baseW = 820;
        const baseH = 390;
        const scale = Math.min(width / baseW, height / baseH, 1);
        document.documentElement.style.setProperty("--landscape-scale", `${scale}`);
        document.documentElement.style.setProperty("--landscape-base-width", `${baseW}px`);
        document.documentElement.style.setProperty("--landscape-base-height", `${baseH}px`);
      } else {
        document.documentElement.style.removeProperty("--landscape-scale");
        document.documentElement.style.removeProperty("--landscape-base-width");
        document.documentElement.style.removeProperty("--landscape-base-height");
      }
    };
    setViewportVars();
    window.addEventListener("resize", setViewportVars);
    window.addEventListener("orientationchange", setViewportVars);
    window.visualViewport?.addEventListener("resize", setViewportVars);
    window.visualViewport?.addEventListener("scroll", setViewportVars);
    return () => {
      window.removeEventListener("resize", setViewportVars);
      window.removeEventListener("orientationchange", setViewportVars);
      window.visualViewport?.removeEventListener("resize", setViewportVars);
      window.visualViewport?.removeEventListener("scroll", setViewportVars);
    };
  }, []);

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
    const onGame = (state) => setGame(state);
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

  function onDiscardDrop(e) {
    e.preventDefault();
    e.stopPropagation();
    const ids = dragRef.current.ids || [];
    if (!canDiscard || ids.length !== 1) return;
    setSelected(new Set());
    action("discard", { cardId: ids[0] });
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
    flightTimerRef.current = setTimeout(() => setCardFlight(null), 620);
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
        const fromEl = entry.includes(" do descarte") ? discardPileRef.current : deckPileRef.current;
        queueCardFlight({ back:true, fromEl, toEl:getPlayerTargetEl(player.id), direction:"draw" }, delay);
        queued = true;
      } else if (entry.includes(" descartou ")) {
        queueCardFlight({ card: current.discardTop, back:false, fromEl:getPlayerTargetEl(player.id), toEl:discardPileRef.current, direction:"discard" }, delay);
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
          ? discardPileRef.current
          : deckPileRef.current;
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
        startCardFlight({
          card: current.discardTop,
          back: false,
          fromEl: getPlayerTargetEl(player.id),
          toEl: discardPileRef.current,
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
    function cleanupTouchDrag() {
      clearTimeout(touchDragRef.current.timer);
      if (ghostRafRef.current) cancelAnimationFrame(ghostRafRef.current);
      touchDragRef.current = { active:false, ready:false, dragging:false, ids:[], startX:0, startY:0, x:0, y:0, offsetX:0, offsetY:0, timer:null };
      dragRef.current = { ids: [], source: null };
      setGhost(null);
      setDragOverIdx(null);
      setDropTarget(null);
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
      if (ghostRafRef.current) cancelAnimationFrame(ghostRafRef.current);
      ghostRafRef.current = requestAnimationFrame(() => {
        if (ghostRef.current) {
          ghostRef.current.style.transform = `translate3d(${gx}px, ${gy}px, 0) translate(-50%, -115%)`;
        }
      });

      // Highlights only re-render when the drop target actually changes.
      const el = document.elementFromPoint(e.clientX, e.clientY);
      const handEl = el?.closest?.("[data-hand-idx]");
      const meldEl = el?.closest?.("[data-meld-player-id][data-meld-group-index]");
      const newDragIdx = handEl ? Number(handEl.dataset.handIdx) : null;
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
        action("discard", { cardId: ids[0] });
      } else if (meldEl && canDiscard && me?.hasDropped && ids.length === 1) {
        const rect = meldEl.getBoundingClientRect();
        const horizontal = rect.width >= rect.height;
        const side = horizontal
          ? (dropX < rect.left + rect.width / 2 ? "left" : "right")
          : (dropY < rect.top + rect.height / 2 ? "left" : "right");
        action("addToMeld", { cardId: ids[0], targetPlayerId: meldEl.dataset.meldPlayerId, groupIndex: Number(meldEl.dataset.meldGroupIndex), side });
      } else if (handEl && me?.cards?.length && ids.length) {
        const targetIdx = Number(handEl.dataset.handIdx);
        const moving = me.cards.filter(c => ids.includes(c.id));
        const remaining = me.cards.filter(c => !ids.includes(c.id));
        const beforeTarget = me.cards.findIndex(c => c.id === me.cards[targetIdx]?.id);
        const removedBefore = me.cards.slice(0, beforeTarget).filter(c => ids.includes(c.id)).length;
        const insertAt = Math.max(0, Math.min(remaining.length, targetIdx - removedBefore));
        sendReorder([...remaining.slice(0, insertAt), ...moving, ...remaining.slice(insertAt)]);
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

  if (!game && pendingAction && reconnectAttemptedRef.current) {
    return (
      <div className="lobby">
        <h1>CONTINENTAL MULTIPLAYER</h1>
        <p className={connected ? "ok" : "bad"}>Server: {connected ? "connected" : "disconnected"}</p>
        <div className="lobbyBox">
          <h2 style={{color:'#ffd700', margin:0}}>A reconectar...</h2>
          <p style={{color:'rgba(255,255,255,.7)'}}>A tentar voltar à sala {code || globalStore.getItem("continental_roomCode") || ""}.</p>
          <button className="blue" onClick={leaveLocalRoom}>Cancelar / sair da sala</button>
        </div>
      </div>
    );
  }

  if (!game) return <Lobby connected={connected} error={error} name={name} setName={setName} code={code} setCode={setCode} createRoom={()=>emit("create_room", { name })} joinRoom={joinOrReconnect} />;

  return (
    <div className="appShell">
      <aside className="roundLog">
        <div className="logHeader"><strong>LOG DA RODADA</strong><span>{game.log?.length || 0}</span></div>
        <div className="logList">{game.log?.map((l,i)=><div key={`${i}-${l}`} className={`logItem ${i===0 ? "latest" : ""}`}>{l}</div>)}</div>
      </aside>

      <main className={`gameArea phase-${game.phase || "unknown"}`}>
        <RoundBanner round={round} />
        <div className="topBar">
          <h1>CONTINENTAL</h1>
          <span className={isMyTurn ? "status my" : "status"}>{isMyTurn ? "SUA VEZ" : `VEZ: ${displayName(game.players.find(p=>p.id===game.turn), viewerSeatId).toUpperCase()}`}</span>
          <div className="roomActions">
            <span className={connected ? "netStatus ok" : "netStatus bad"}>{connected ? "online" : "offline"}</span><button className="blue" onClick={()=>setShowBoard(v=>!v)}>📊 Placar</button><button className="blue" onClick={copyInviteLink}>Link: {game.roomCode}</button>
            <button className="blue" disabled={roomFull || game.phase !== "lobby" || pendingAction} onClick={()=>emit("add_bot", { code })}>Add Bot</button>
            <button className="gold" disabled={game.phase !== "lobby" || pendingAction || meStartReady} onClick={()=>emit("start_game", { code })}>{startButtonLabel}</button><button className="blue" onClick={leaveLocalRoom}>Sair</button>
          </div>
        </div>

        {error && <div className="toastError">{error}</div>}
        {canContra && (
          <div className="contraModal">
            <div className="contraTitle">⚡ Comprar contra?</div>
            <div className="contraText">{cardLabel(contraCard)} foi descartado</div>
            <div className={contraNeedsPenalty(viewerSeatId, game?.contra?.discardedBy) ? "contraPenalty penalty" : "contraPenalty free"}>
              {contraNeedsPenalty(viewerSeatId, game?.contra?.discardedBy) ? "+ pena" : "sem pena — depois tens de descartar"}
            </div>
            <div className="contraActions">
              <button className="gold" disabled={actionBlocked} onClick={()=>action("buyContra")}>Comprar</button>
              <button className="blue" disabled={actionBlocked} onClick={()=>action("passContra")}>Passar</button>
            </div>
          </div>
        )}
        <RoundEndModal game={game} meId={viewerSeatId} onNextRound={()=>action("nextRound")} />
        {showBoard && <Scoreboard game={game} meId={viewerSeatId} onClose={()=>setShowBoard(false)} />}

        <section className="table" data-table-drop="true" onDragOver={e=>canDiscard && !me?.hasDropped && e.preventDefault()} onDrop={onMeldZoneDrop}>
          <BotPlayer player={positions.top} pos="top" active={game.turn === positions.top?.id} meId={viewerSeatId} onGroupDrop={onGroupDrop} dropTarget={dropTarget} />
          <BotPlayer player={positions.left} pos="left" active={game.turn === positions.left?.id} meId={viewerSeatId} onGroupDrop={onGroupDrop} dropTarget={dropTarget} />
          <BotPlayer player={positions.right} pos="right" active={game.turn === positions.right?.id} meId={viewerSeatId} onGroupDrop={onGroupDrop} dropTarget={dropTarget} />

          <div className="centerPiles">
            <div className={canDraw ? "phaseHint draw" : canDiscard ? "phaseHint discard" : "phaseHint"}>
              {canContra ? "Decide se queres comprar contra" : canDraw ? "Compre uma carta para continuar" : canDiscard ? "Descarte ou abata" : `Aguardando ${displayName(game.players.find(p=>p.id===game.turn), viewerSeatId)}...`}
            </div>
            <small>{game.drawCount ?? 0} cartas no baralho</small>
            <div className="piles">
              <div ref={deckPileRef} className={canDraw ? "pile clickable" : "pile"} onClick={()=>canDraw && !actionBlocked && action("drawDeck")}>
                <div className="deckWithCount"><PlayingCard back clickable={canDraw} /><span>{game.drawCount > 99 ? "99+" : game.drawCount}</span></div>
                <strong>COMPRAR</strong>
              </div>
              <div ref={discardPileRef} className={canDraw ? "pile clickable" : "pile"} data-discard-drop="true" onClick={()=>canDraw && !actionBlocked && action("drawDiscard")} onDragOver={e=>canDiscard && e.preventDefault()} onDrop={onDiscardDrop}>
                <PlayingCard card={topDiscard} clickable={canDraw} />
                <strong>DESCARTE</strong>
              </div>
            </div>
          </div>
        </section>

        <div className={`playerMeldRow ${me?.hasDropped && me?.meldedGroups?.length ? "hasMelds" : ""}`}><MiniMelds player={me} orientation="horizontal" meId={viewerSeatId} onGroupDrop={onGroupDrop} dropTarget={dropTarget} /></div>

        <section ref={handPanelRef} className="handPanel" data-player-seat={viewerSeatId}>
          <div className="handHeader">
            <div><span className="greenDot" /> SUA MÃO {isMyTurn && <span className="turnBadge inline">▶ ATIVO</span>}</div>
            <div className="handActions">
              <span>{me?.cardCount ?? me?.cards?.length ?? 0} cartas</span>
              {selected.size > 0 && <ContractStatus selectedCount={selected.size} me={me} round={round} />}
              <button className="blue" onClick={sortBySequence}>Sequência</button><button className="blue" onClick={sortByGroups}>Pares/Trios</button><button className="blue" disabled={!canDiscard || selected.size !== 1 || actionBlocked} onClick={discardSelected}>Descartar</button>
              <button className="gold" disabled={!canDiscard || selected.size < 3 || me?.hasDropped || actionBlocked} onClick={meldSelected}>Abater</button>
            </div>
          </div>
          <div className="handCards" style={{
            "--hand-count": me?.cards?.length || 1,
            "--mobile-card-width": `${Math.max(40, Math.min(58, 34 + 220 / Math.max(me?.cards?.length || 1, 1)))}px`,
            "--mobile-card-height": `${Math.max(62, Math.min(86, 52 + 360 / Math.max(me?.cards?.length || 1, 1)))}px`,
            "--mobile-landscape-card-width": `${Math.max(34, Math.min(50, 28 + 240 / Math.max(me?.cards?.length || 1, 1)))}px`,
            "--mobile-landscape-card-height": `${Math.max(52, Math.min(76, 46 + 320 / Math.max(me?.cards?.length || 1, 1)))}px`,
          }}>
            {me?.cards?.map((card, idx) => {
              const handCount = me?.cards?.length || 1;
              const handSpread = handCount <= 1 ? 50 : 10 + (idx / (handCount - 1)) * 80;
              const handFan = handCount <= 1 ? 0 : ((idx / (handCount - 1)) - 0.5) * 18;
              return (
                <div key={card.id} className={`touchCardWrap ${selected.has(card.id) ? "isSelected" : ""} ${peekedCardId === card.id ? "isPeeked" : ""} ${dragOverIdx===idx ? "isDragOver" : ""}`} style={{"--hand-index": idx, "--hand-left": `${handSpread}%`, "--hand-rotation": `${handFan}deg`}} data-hand-idx={idx} onPointerDown={e=>startTouchCard(e, card)}>
                  <PlayingCard card={card} selected={selected.has(card.id)} clickable draggable onClick={()=>{ if (suppressNextClickRef.current) { suppressNextClickRef.current=false; return; } toggleCard(card.id); }} onDoubleClick={()=>canDiscard && !actionBlocked && action("discard", { cardId: card.id })} onDragStart={e=>onCardDragStart(e, card, idx)} onDragOver={e=>onCardDragOver(e, idx)} onDrop={e=>onCardDrop(e, idx)} onDragEnd={onDragEnd} dragOver={dragOverIdx===idx} />
                </div>
              );
            })}
          </div>
          {ghost && <div ref={ghostRef} className="touchGhost touchGhostCards" style={{transform:"translate3d(-9999px,-9999px,0) translate(-50%,-115%)"}}>{ghost.cards?.length ? ghost.cards.map((c, i) => <div className="touchGhostCard" style={{"--ghost-index": i}} key={c.id || i}><PlayingCard card={c} /></div>) : (ghost.count > 1 ? `${ghost.count} cartas` : "1 carta")}</div>}
          </section>
          {cardFlight && <div className={`cardFlight ${cardFlight.direction}`} style={cardFlight.style}><PlayingCard card={cardFlight.card} back={cardFlight.back} /></div>}
      </main>
    </div>
  );
}
