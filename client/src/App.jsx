import { useEffect, useMemo, useRef, useState } from "react";
import { socket, SOCKET_URL } from "./socket";
import { ROUNDS, TURN_ORDER, VALUE_RANK, SUIT_ORDER, TURN_TIMEOUT_MS, CONTRA_MODE, PHASE, BOT_DIFFICULTY_DEFAULT } from "../../shared/constants.js";
import { contraNeedsPenalty } from "../../shared/rules.js";
import { displayName } from "./cardUtils.js";
import { PlayingCard } from "./ui/PlayingCard.jsx";
import { PlayerSeat } from "./ui/PlayerSeat.jsx";
import { HandTimer } from "./ui/HandTimer.jsx";
import { CenterPiles } from "./ui/CenterPiles.jsx";
import { Hand } from "./ui/Hand.jsx";
import { Melds } from "./ui/Melds.jsx";
import { NewLobby } from "./ui/NewLobby.jsx";
import { ContraModal, RoundEndModalNew, ScoreboardModal, LogPanel, RulesModal } from "./ui/GameModals.jsx";
import { OpeningFlipOverlay } from "./ui/OpeningFlipOverlay.jsx";
import { SeatTakenOverModal } from "./ui/SeatTakenOverModal.jsx";
import { BotDifficultySelect } from "./ui/BotDifficultySelect.jsx";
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
  // E8: storage reads happen in lazy initializers (once on mount), never in
  // the render body. The invite-link mismatch cleanup (storage WRITES) lives
  // in a mount effect declared below, before the socket effect.
  const [name, setName] = useState(() => globalStore.getItem("continental_name") || "");
  const [code, setCode] = useState(() => {
    if (typeof window === "undefined") return globalStore.getItem("continental_roomCode") || "";
    const params = new URLSearchParams(window.location.search);
    const fromQuery = (params.get("room") || params.get("code") || "").toUpperCase();
    const savedCode = (globalStore.getItem("continental_roomCode") || "").toUpperCase();
    return (fromQuery || savedCode || "").toUpperCase();
  });
  // Mirror of the saved room code for the lobby "Voltar a entrar" affordance:
  // unlike `code`, it survives leaving a room (storage kept the old value).
  const [savedRoomCode, setSavedRoomCode] = useState(() => (globalStore.getItem("continental_roomCode") || "").toUpperCase());
  // Invite token from the URL (?convite=...): joining with it bypasses the
  // room password. Cleared after a successful join.
  const [inviteToken, setInviteToken] = useState(() => {
    if (typeof window === "undefined") return "";
    return new URLSearchParams(window.location.search).get("convite") || "";
  });
  // Public room list for the homepage (polled while no game is active).
  const [rooms, setRooms] = useState([]);
  const [roomsLoading, setRoomsLoading] = useState(true);
  // Code of a join rejected for missing/wrong password — the homepage opens a
  // password prompt for exactly this room.
  const [joinPwFor, setJoinPwFor] = useState("");
  // Guards against cross-room game_state: only the active room's states are
  // accepted (the server also enforces one room per socket, but a stale
  // broadcast must never repaint this client with another room's game — that
  // caused "Invalid phase"/"Invalid card order" action rejections).
  const activeRoomRef = useRef((code || "").toUpperCase());
  useEffect(() => { activeRoomRef.current = (code || "").toUpperCase(); }, [code]);
  const [seatId, setSeatId] = useState(() => seatStore.getItem("continental_seatId") || null);
  const [seatToken, setSeatToken] = useState(() => seatStore.getItem("continental_seatToken") || null);
  // User-approved UX for the AFK seat-takeover bug: set when the server emits
  // "seat_taken_over" (seat converted to bot while this client was connected).
  const [seatTakenOver, setSeatTakenOver] = useState(null);
  // E8: invite-link mismatch cleanup (storage writes) moved out of the render
  // body into this mount effect, declared BEFORE the socket effect below so
  // tryReconnect (which reads storage) still sees the cleaned state in the
  // same commit. Invite links may point to a different room than the last
  // saved session on this device; in that case we must NOT try to reconnect
  // with the old seat token, otherwise the server correctly returns
  // "Reconnect failed" before the user can join the invited room.
  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const fromQuery = (params.get("room") || params.get("code") || "").toUpperCase();
    const savedCode = (globalStore.getItem("continental_roomCode") || "").toUpperCase();
    if (fromQuery && savedCode && fromQuery !== savedCode) {
      seatStore.removeItem("continental_seatId");
      seatStore.removeItem("continental_seatToken");
      globalStore.setItem("continental_roomCode", fromQuery);
      setSeatId(null);
      setSeatToken(null);
      setSavedRoomCode(fromQuery);
    }
  }, []);
  const [game, setGame] = useState(null);
  const [showBoard, setShowBoard] = useState(false);
  const [showLog, setShowLog] = useState(false);
  const [showRules, setShowRules] = useState(false);
  const [error, setError] = useState("");
  const [linkToast, setLinkToast] = useState("");
  const [connected, setConnected] = useState(() => socket.connected);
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
  const moveRafRef = useRef(null); // rAF throttle for expensive pointermove work
  // Torofun-style live reorder while touch-dragging: which cards are hidden
  // (the dragged ones) and where the gap sits. Mirrored in a ref so the
  // pointer handlers always read the latest value without re-binding.
  const [dragInfo, setDragInfo] = useState(null);
  const dragInfoRef = useRef(null);
  // Set on a drag-to-discard drop: suppresses the generic hand->pile flight
  // for that discard (the drop already flies the card from the drop point).
  const discardDropRef = useRef(null);
  // Cards hidden in the hand while a flight animation carries them to their
  // destination (discard pile, open melds, or their own slot after a draw).
  // Cleared when the card leaves the hand (onGame), when a draw flight ends,
  // or by a safety timeout if the action fails.
  const [hiddenCardIds, setHiddenCardIds] = useState([]);
  const hideCards = (ids) => setHiddenCardIds(prev => [...new Set([...prev, ...ids])]);
  const unhideCards = (ids) => setHiddenCardIds(prev => prev.filter(id => !ids.includes(id)));
  function updateDragInfo(next) {
    dragInfoRef.current = next;
    setDragInfo(next);
  }
  // bumped when a drop is confirmed: remounts the hand so the new order
  // renders without transitions (no slide-back artifact)
  const [handEpoch, setHandEpoch] = useState(0);
  const suppressNextClickRef = useRef(false);
  const [pendingAction, setPendingAction] = useState(false);
  // Watchdog: if an ack is lost (e.g. the socket hiccups during a screen
  // rotation), pendingAction would stay true forever and brick every action
  // button. Auto-clear it after 10s so the UI never locks up.
  const pendingWatchdogRef = useRef(null);
  const armPendingWatchdog = () => {
    clearTimeout(pendingWatchdogRef.current);
    pendingWatchdogRef.current = setTimeout(() => setPendingAction(false), 10000);
  };
  useEffect(() => () => clearTimeout(pendingWatchdogRef.current), []);
  // Clear ALL tracked timeouts on unmount (flight timers, copy-link, drops, etc.)
  useEffect(() => () => {
    for (const id of allTimeoutsRef.current) clearTimeout(id);
    allTimeoutsRef.current.clear();
    for (const id of flightQueueTimersRef.current) clearTimeout(id);
    flightQueueTimersRef.current = [];
  }, []);
  const reconnectAttemptedRef = useRef(false);
  const voluntaryLeaveRef = useRef(false);
  const deckPileRef = useRef(null);
  const discardPileRef = useRef(null);
  const handPanelRef = useRef(null);
  const previousGameRef = useRef(null);
  const flightQueueTimersRef = useRef([]);
  // PERFORMANCE/ROBUSTNESS: track ALL setTimeout IDs so they can be cleared
  // on unmount. Previously 6 timers were untracked — setState-after-unmount
  // risk and timers leaking across component lifecycles.
  const allTimeoutsRef = useRef(new Set());
  const trackedTimeout = (fn, ms) => {
    const id = setTimeout(() => { allTimeoutsRef.current.delete(id); fn(); }, ms);
    allTimeoutsRef.current.add(id);
    return id;
  };
  // Concurrent card flights (one element each) so simultaneous plays by
  // different players never cancel each other mid-air.
  const [cardFlights, setCardFlights] = useState([]);
  // Turn timer: the server broadcasts turnEndsAt (server clock). The offset
  // between server and local clocks is re-estimated on every game_state so the
  // countdown stays correct even on devices with a wrong clock.
  const clockOffsetRef = useRef(0);
  // PERFORMANCE: nowTick state removed — it caused a full-tree re-render every
  // 1s and on every game_state broadcast. Countdown now lives in useCountdown
  // hook, used only by Timer consumers (PlayerSeat, hand timer).

  useEffect(() => { globalStore.setItem("continental_name", name || ""); }, [name]);
  useEffect(() => {
    if (code) {
      globalStore.setItem("continental_roomCode", code);
      setSavedRoomCode(String(code).toUpperCase());
    }
  }, [code]);
  useEffect(() => { if (seatId) seatStore.setItem("continental_seatId", seatId); }, [seatId]);
  useEffect(() => { if (seatToken) seatStore.setItem("continental_seatToken", seatToken); }, [seatToken]);
  useEffect(() => {
    const tryReconnect = () => {
      if (voluntaryLeaveRef.current) return; // explicit Sair — don't auto-rejoin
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
      if (state.roomCode && String(state.roomCode).toUpperCase() !== (activeRoomRef.current || "")) return;
      if (state.serverNow) clockOffsetRef.current = state.serverNow - Date.now();
      // setNowTick removed — countdown is local to Timer consumers now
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
      // Unhide cards that left the hand (discarded / opened / added to a
      // meld); cards still in hand stay hidden until their flight ends.
      setHiddenCardIds(prev => {
        if (!prev.length) return prev;
        const handIds = new Set((state.players?.find(p => p.id === state.viewerSeatId)?.cards || []).map(c => c.id));
        const next = prev.filter(id => handIds.has(id));
        return next.length === prev.length ? prev : next;
      });
      setGame(state);
    };
    const onSeatTakenOver = ({ code: evCode, reason } = {}) => {
      // Only react to the room this client is actually in.
      if (String(evCode || "").toUpperCase() !== (activeRoomRef.current || "")) return;
      setSeatTakenOver({ reason: reason || null });
    };
    socket.on("connect", onConnect);
    socket.on("disconnect", onDisconnect);
    socket.on("connect_error", onConnectError);
    socket.on("game_state", onGame);
    socket.on("seat_taken_over", onSeatTakenOver);

    // Important: Vite/React can mount after Socket.IO has already connected,
    // so the "connect" event may not fire again. Try once immediately too.
    if (socket.connected) onConnect();

    return () => {
      socket.off("connect", onConnect);
      socket.off("disconnect", onDisconnect);
      socket.off("connect_error", onConnectError);
      socket.off("game_state", onGame);
      socket.off("seat_taken_over", onSeatTakenOver);
    };
  }, []);

  // Public room list for the homepage: poll the server while no game is active.
  useEffect(() => {
    if (game) return;
    let cancelled = false;
    const load = async () => {
      try {
        const res = await fetch(`${SOCKET_URL}/api/rooms`);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        if (!cancelled) {
          setRooms(Array.isArray(data.rooms) ? data.rooms : []);
          setRoomsLoading(false);
        }
      } catch {
        if (!cancelled) setRoomsLoading(false);
      }
    };
    setRoomsLoading(true);
    load();
    const id = setInterval(load, 4000);
    return () => { cancelled = true; clearInterval(id); };
  }, [game]);

  useEffect(() => {
    setSelected(new Set());
    setPeekedCardId(null);
  }, [game?.roundIndex, game?.phase === PHASE.ROUND_END, game?.phase === PHASE.GAME_END]);

  // PERFORMANCE: 1s interval removed — countdown ticks are local to each
  // Timer consumer via useCountdown hook. The App root no longer re-renders
  // every second.

  function saveSession(nextCode, nextSeatId, nextSeatToken) {
    if (nextCode) {
      globalStore.setItem("continental_roomCode", String(nextCode).toUpperCase());
      setSavedRoomCode(String(nextCode).toUpperCase());
    }
    if (nextSeatId) seatStore.setItem("continental_seatId", String(nextSeatId));
    if (nextSeatToken) seatStore.setItem("continental_seatToken", String(nextSeatToken));
  }

  function ackHandler(res) {
    clearTimeout(pendingWatchdogRef.current);
    setPendingAction(false);
    if (!res?.ok) {
      const msg = res?.error || "Unknown error";
      setError(msg);
      const lowerMsg = String(msg).toLowerCase();
      // E3 dual-format: prefer the structured error code; keep the legacy
      // EN+PT string match as fallback while frontend and backend deploy
      // independently (either wording can arrive during the transition).
      const errCode = res?.code || "";
      const isReconnectFailure = errCode === "RECONNECT_FAILED" || errCode === "SEAT_CONNECTED_ELSEWHERE" ||
        (!errCode && (lowerMsg.includes("reconnect") || lowerMsg.includes("reconex") ||
          lowerMsg.includes("seat already") || lowerMsg.includes("já ligado")));
      if (isReconnectFailure) {
        seatStore.removeItem("continental_seatId");
        seatStore.removeItem("continental_seatToken");
        setSeatId(null);
        setSeatToken(null);
        reconnectAttemptedRef.current = false;
      }
      return;
    }
    setError("");
    voluntaryLeaveRef.current = false; // successful join/reconnect clears the flag

    // Persist immediately inside the ack. Relying only on useEffect/state can lose
    // the seat token if the user refreshes right after creating/joining a room.
    if (res.code || res.seatId || res.seatToken) {
      const nextCode = res.code || code;
      if (nextCode) activeRoomRef.current = String(nextCode).toUpperCase();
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
    armPendingWatchdog();
    socket.emit(event, payload, ackHandler);
  };

  // Join emits carry the attempted code so a password rejection can open the
  // password prompt for exactly that room; a success clears the invite token.
  const emitJoin = (payload, attemptedCode) => {
    setPendingAction(true);
    armPendingWatchdog();
    socket.emit("join_room", payload, (res) => {
      ackHandler(res);
      // E3 dual-format: structured code first, legacy string match as fallback.
      const pwCode = res?.code === "WRONG_PASSWORD" || res?.code === "PASSWORD_REQUIRED";
      if (!res?.ok && (pwCode || (!res?.code && /password/i.test(res?.error || "")))) setJoinPwFor(attemptedCode);
      if (res?.ok) {
        setJoinPwFor("");
        setInviteToken("");
        if (typeof window !== "undefined") {
          const url = new URL(window.location.href);
          url.searchParams.delete("convite");
          window.history.replaceState({}, "", url.toString());
        }
      }
    });
  };

  const prepareJoin = () => {
    // The Join button must mean "join as a new player". Auto-reconnect is
    // already attempted on page load for refreshes. Reusing a saved seat token
    // here caused two tabs/windows in the same browser to reconnect as the
    // same seat, so the room had only one human and Start Game did not wait.
    seatStore.removeItem("continental_seatId");
    seatStore.removeItem("continental_seatToken");
    setSeatId(null);
    setSeatToken(null);
    reconnectAttemptedRef.current = false;
  };

  const joinOrReconnect = (password = "") => {
    const wantedCode = (code || "").toUpperCase();
    if (!wantedCode) { setError("Escreve o código da sala."); return; }
    if (!name.trim()) { setError("Escreve o teu nome primeiro."); return; }
    prepareJoin();
    emitJoin({ code: wantedCode, name, password, inviteToken }, wantedCode);
  };

  const joinRoomFromList = (roomCode, password = "") => {
    if (!name.trim()) { setError("Escreve o teu nome primeiro."); return; }
    const wanted = String(roomCode || "").toUpperCase();
    prepareJoin();
    setCode(wanted);
    activeRoomRef.current = wanted;
    emitJoin({ code: wanted, name, password }, wanted);
  };

  // Rejoin a room the user previously left (within the reconnect grace
  // period, or reclaiming a bot-converted seat). Uses the saved seat
  // credentials instead of creating a fresh join.
  const reconnectToRoom = (roomCode) => {
    const savedCode = (globalStore.getItem("continental_roomCode") || "").toUpperCase();
    const savedSeatId = seatStore.getItem("continental_seatId");
    const savedToken = seatStore.getItem("continental_seatToken");
    const wanted = String(roomCode || "").toUpperCase();
    if (!savedSeatId || !savedToken || savedCode !== wanted) {
      setError("Sem credenciais guardadas para esta sala.");
      return;
    }
    voluntaryLeaveRef.current = false;
    reconnectAttemptedRef.current = true;
    setCode(wanted);
    activeRoomRef.current = wanted;
    setPendingAction(true);
    armPendingWatchdog();
    socket.emit("reconnect_room", {
      code: wanted,
      seatId: savedSeatId,
      seatToken: savedToken,
      name: globalStore.getItem("continental_name") || name,
    }, ackHandler);
  };

  const createRoomWithPassword = (password = "") => {
    if (!name.trim()) { setError("Escreve o teu nome primeiro."); return; }
    emit("create_room", { name, password });
  };
  const action = (type, payload = {}) => {
    if (pendingAction && type !== "reorderHand") return;
    setPendingAction(true);
    armPendingWatchdog();
    socket.emit("action", { code, type, payload }, ackHandler);
  };

  // Spectate: join a room as a read-only observer (no seat, no hand cards).
  // Persist the spectate password so claimSeat can forward it — without this,
  // claiming a bot seat in a password-protected room always fails with
  // "Sala protegida por password" and there is no password prompt in-game.
  const spectatePasswordRef = useRef("");

  const spectateRoom = (roomCode, password = "") => {
    const wanted = String(roomCode || "").toUpperCase();
    if (!wanted) { setError("Código da sala em falta."); return; }
    voluntaryLeaveRef.current = true; // prevent auto-reconnect to old room
    // Clear any stale seat credentials — spectating must not inherit a
    // previous game's seat, otherwise the lobby shows "Voltar a entrar"
    // for a seat the user does not hold.
    seatStore.removeItem("continental_seatId");
    seatStore.removeItem("continental_seatToken");
    globalStore.removeItem("continental_roomCode");
    setSeatId(null);
    setSeatToken(null);
    setSavedRoomCode("");
    spectatePasswordRef.current = password;
    setPendingAction(true);
    armPendingWatchdog();
    socket.emit("spectate_room", { code: wanted, password }, (res) => {
      ackHandler(res);
      if (res?.ok) {
        activeRoomRef.current = wanted;
        setCode(wanted);
        if (typeof window !== "undefined") {
          const url = new URL(window.location.href);
          url.searchParams.set("room", wanted);
          window.history.replaceState({}, "", url);
        }
      } else {
        spectatePasswordRef.current = "";
      }
    });
  };

  const unspectateRoom = () => {
    const leavingCode = (game?.roomCode || code || "").toUpperCase();
    if (leavingCode) socket.emit("unspectate_room", { code: leavingCode }, () => {});
    activeRoomRef.current = "";
    setCode("");
    setGame(null);
    setSelected(new Set());
    if (typeof window !== "undefined") window.history.replaceState({}, "", window.location.pathname);
  };

  // Claim a bot seat while spectating. Emits join_room with preferSeatId —
  // the server replaces that specific bot and cleans up spectator status.
  // Forwards the spectate password for password-protected rooms.
  const claimSeat = (seatId) => {
    const roomCode = (game?.roomCode || code || "").toUpperCase();
    if (!roomCode) return;
    if (!name.trim()) { setError("Escreve o teu nome primeiro."); return; }
    setPendingAction(true);
    armPendingWatchdog();
    socket.emit("join_room", {
      code: roomCode,
      name,
      password: spectatePasswordRef.current,
      preferSeatId: seatId,
    }, ackHandler);
  };

  function leaveLocalRoom() {
    // Tell the server to drop this socket from the room (marks the seat
    // disconnected there) — without it the socket kept receiving the old
    // room's game_state after joining another room.
    // NOTE: seat info (seatId/seatToken/roomCode) is intentionally KEPT in
    // storage so the lobby can offer "Voltar a entrar" for this room within
    // the reconnect grace period. A voluntaryLeaveRef flag prevents the
    // auto-reconnect-on-load from firing after an explicit Sair.
    const leavingCode = (game?.roomCode || code || "").toUpperCase();
    if (leavingCode) socket.emit("leave_room", { code: leavingCode }, () => {});
    voluntaryLeaveRef.current = true;
    activeRoomRef.current = "";
    setCode("");
    setGame(null);
    setSelected(new Set());
    reconnectAttemptedRef.current = false;
    if (typeof window !== "undefined") window.history.replaceState({}, "", window.location.pathname);
  }

  function inviteLink(roomCode = game?.roomCode || code, token = game?.inviteToken) {
    if (typeof window === "undefined" || !roomCode) return "";
    const url = new URL(window.location.href);
    url.searchParams.set("room", String(roomCode).toUpperCase());
    // The invite token lets the recipient join without the room password.
    if (token) url.searchParams.set("convite", token);
    return url.toString();
  }

  async function copyInviteLink() {
    const link = inviteLink();
    if (!link) return;
    try {
      await navigator.clipboard?.writeText(link);
      // B5 V2 (approved preview): the copied toast carries the rotate action.
      setLinkToast("copied");
      trackedTimeout(()=>setLinkToast(""), 6000);
    } catch {
      setError(link);
    }
  }

  async function rotateInvite() {
    const roomCode = (game?.roomCode || code || "").toUpperCase();
    if (!roomCode || !canRotateInvite) return;
    socket.emit("rotate_invite", { code: roomCode }, async (res) => {
      if (!res?.ok) {
        setLinkToast("");
        setError(res?.error || "Não foi possível gerar um novo link.");
        trackedTimeout(()=>setError(""), 2600);
        return;
      }
      const link = inviteLink(res.code || roomCode, res.inviteToken);
      try {
        await navigator.clipboard?.writeText(link);
        setLinkToast("rotated");
        trackedTimeout(()=>setLinkToast(""), 3500);
      } catch {
        setLinkToast("");
        setError(link);
      }
    });
  }


  function sendReorder(cards) {
    action("reorderHand", { cardIds: cards.map(c => c.id) });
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

  // Visible "my open melds" zone element (portrait felt zone or landscape
  // overlay strip — CSS shows exactly one per orientation).
  function myMeldsEl() {
    const els = document.querySelectorAll("[data-my-melds]");
    for (const el of els) if (el.offsetParent !== null) return el;
    return els[0] || handPanelRef.current;
  }

  // Hide the given hand cards and fly each one to a zone element (my open
  // melds area or another player's group). Rects are snapshotted eagerly so
  // delayed flights still start from the right place after elements unmount.
  // The caller sends the game action.
  function flyCardsToZone(cardIds, toEl, fromEl = null) {
    const cards = me?.cards || [];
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

  // Spectators must NEVER fall back to a stale seatId from storage — that
  // made the client believe it had a seat while only spectating, which
  // caused phantom "Voltar a entrar" buttons and wrong Sair behavior.
  const viewerSeatId = game?.spectator ? null : (game?.viewerSeatId || seatId);
  const me = game?.players?.find(p => p.id === viewerSeatId);
  // AFK seat-takeover fallback (user-approved modal): the server clears
  // seat.socketId on conversion, so a still-connected ex-seated client receives
  // viewer-less state (viewerSeatId null). If we hold a stored seatId for this
  // room and are not spectating, show the same reclaim/observe modal even if
  // the "seat_taken_over" event was missed. Lobby is excluded (no seat loss
  // can happen there) and spectators never fall back to a stored seatId.
  const seatLostFallback = !!game && !game.spectator && !game.viewerSeatId && !!seatId && game.phase !== PHASE.LOBBY;
  const showSeatTakenOver = !!seatTakenOver || seatLostFallback;
  // Reclaim via the stored seatToken (the server keeps it exactly so the
  // original player can reclaim; reconnectHuman converts bot->human).
  const reclaimSeat = () => new Promise((resolve) => {
    const savedCode = (globalStore.getItem("continental_roomCode") || code || "").toUpperCase();
    const savedSeatId = seatStore.getItem("continental_seatId") || seatId;
    const savedToken = seatStore.getItem("continental_seatToken") || seatToken;
    if (!savedCode || !savedSeatId || !savedToken) { resolve("Sem credenciais de lugar guardadas — usa F5 para voltar a entrar."); return; }
    socket.emit("reconnect_room", { code: savedCode, seatId: savedSeatId, seatToken: savedToken, name: globalStore.getItem("continental_name") || name }, (res) => {
      ackHandler(res);
      if (res?.ok) { setSeatTakenOver(null); resolve(null); }
      else resolve(res?.error || "Falha ao reclamar o lugar.");
    });
  });
  const observeAsSpectator = () => new Promise((resolve) => {
    const savedCode = (globalStore.getItem("continental_roomCode") || code || "").toUpperCase();
    if (!savedCode) { resolve("Sem sala ativa."); return; }
    socket.emit("spectate_room", { code: savedCode }, (res) => {
      if (res?.ok) { setSeatTakenOver(null); resolve(null); }
      else resolve(res?.error || "Falha ao entrar como espetador.");
    });
  });
  // B5 V2: only seated humans may rotate the invite token (the server enforces this too).
  const canRotateInvite = !!me && me.type === "human" && !game?.spectator;
  const round = ROUNDS[game?.roundIndex || 0];
  const topDiscard = game?.discardTop;
  const isMyTurn = game?.turn === viewerSeatId;
  // A5 flip gate (Phase 4 bug fix, follow-up): while the round-0 flip
  // animation is pending, NO turn UI shows — the starter is not known yet
  // and the server rejects every action (ERR.FLIP_PENDING). Hint, active-seat
  // highlight and action enablement stay suppressed until the flip finishes.
  const flipPending = !!game?.openingFlipPending;
  // Turn timer: countdown is computed locally by useCountdown hook inside
  // PlayerSeat and HandTimer — no root-level tick state (performance fix).
  const turnTotalMs = game?.turnTimeoutMs || TURN_TIMEOUT_MS;

  // Drop selections for cards that left the hand (discarded, opened, added
  // to a meld) — a stale id otherwise keeps the badge and buttons confused.
  useEffect(() => {
    setSelected(prev => {
      if (!prev.size) return prev;
      const handIds = new Set((me?.cards || []).map(c => c.id));
      const next = new Set([...prev].filter(id => handIds.has(id)));
      return next.size === prev.size ? prev : next;
    });
  }, [game]);
  const canDraw = isMyTurn && !flipPending && !showSeatTakenOver && game?.phase === PHASE.DRAW;
  const canDiscard = isMyTurn && !flipPending && !showSeatTakenOver && game?.phase === PHASE.DISCARD;
  const canContra = isMyTurn && !flipPending && !showSeatTakenOver && game?.phase === PHASE.CONTRA && game?.contra?.cardId;
  const contraCard = game?.contra?.card;
  // Tap-mode contra (CONTRA_MODE "tap"): no modal — the decider taps the pile
  // card to buy or the deck / «Passo» button to pass. The «+ multa» note shows
  // only for queued viewers who would pay a penalty (never for the pending
  // player, whose pickup is free).
  const contraTapMode = CONTRA_MODE === "tap";
  const inContraWindow = !!game?.contra?.cardId && game?.phase === PHASE.CONTRA;
  const contraIsDecider = inContraWindow && game.turn === viewerSeatId;
  const contraIsPending = inContraWindow && game?.contra?.pendingTurn === viewerSeatId;
  const contraInQueue = inContraWindow && (game?.contra?.queue || []).includes(viewerSeatId);
  const contraNote = contraIsDecider && contraInQueue && contraNeedsPenalty(viewerSeatId, game?.contra?.discardedBy) ? "+ multa" : null;
  const roomFull = (game?.players || []).filter(p => p.type !== "empty").length >= 4;
  const actionBlocked = pendingAction && game?.phase !== PHASE.LOBBY;
  const humanSeats = (game?.players || []).filter(p => p.type === "human");
  const startReady = game?.ready?.start || {};
  const startReadyCount = humanSeats.filter(p => startReady[p.id]).length;
  const startReadyNeeded = Math.max(1, humanSeats.length);
  const meStartReady = !!startReady[viewerSeatId];
  const startButtonLabel = game?.phase === PHASE.LOBBY
    ? (meStartReady ? `Pronto (${startReadyCount}/${startReadyNeeded})` : `Começar jogo (${startReadyCount}/${startReadyNeeded})`)
    : "Começar jogo";
  const inLobby = game?.phase === PHASE.LOBBY;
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

  function startCardFlight({ card, cardId = null, back=false, fromEl, toEl, direction="draw" }) {
    if (!fromEl || !toEl || typeof window === "undefined") return;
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

  function playerFromLogEntry(entry) {
    if (!entry || !game?.players?.length) return null;
    return game.players
      .filter(p => p.type !== "empty")
      .sort((a,b) => (b.name || "").length - (a.name || "").length)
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
        queueCardFlight({ back:true, fromEl, toEl:getPlayerTargetEl(player.id), direction:"draw" }, delay);
        queued = true;
      } else if (entry.includes(" descartou ")) {
        queueCardFlight({ card: current.discardTop, back:false, fromEl:getPlayerTargetEl(player.id), toEl:pileCardEl(discardPileRef), direction:"discard" }, delay);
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
        queueCardFlight({ back:true, fromEl, toEl:getPlayerTargetEl(player.id), direction:"draw" }, delay);
        queued = true;
      } else if (event.type === "discard") {
        queueCardFlight({ card: current.discardTop, back:false, fromEl:getPlayerTargetEl(player.id), toEl:pileCardEl(discardPileRef), direction:"discard" }, delay);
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
      if (moveRafRef.current) { cancelAnimationFrame(moveRafRef.current); moveRafRef.current = null; }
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

    window.addEventListener("pointermove", onPointerMove, { passive:false });
    window.addEventListener("pointerup", onPointerUp, { passive:false });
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
    // In spectate mode, bot seats are clickable to claim them.
    const claimable = game?.spectator && player.type === "bot";
    return (
      <PlayerSeat
        player={player}
        orientation={orientation}
        active={!flipPending && game.turn === player.id}
        turnEndsAt={game.turnEndsAt}
        turnTimeoutMs={turnTotalMs}
        clockOffsetRef={clockOffsetRef}
        onClaim={claimable ? claimSeat : null}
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
          <p className="lobby-hint">A tentar voltar à sala {code || savedRoomCode || ""}.</p>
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
        setCode={(v) => { setCode(v); if (joinPwFor) setJoinPwFor(""); }}
        rooms={rooms}
        roomsLoading={roomsLoading}
        joinPwFor={joinPwFor}
        cancelJoinPw={() => setJoinPwFor("")}
        createRoom={createRoomWithPassword}
        joinRoom={joinOrReconnect}
        joinRoomFromList={joinRoomFromList}
        myRoomCode={savedRoomCode}
        hasSavedSeat={!!seatId}
        onReconnect={reconnectToRoom}
        onSpectate={spectateRoom}
      />
    );
  }

  // Phase hints: «Descarte ou abre» and the contra «Toca na carta…» messages
  // were removed at the user's request (the table is self-explanatory). The
  // pill keeps its box (visibility:hidden when empty) so the piles never shift.
  // «Pega numa carta» and «A aguardar …» are kept. Test hooks live on
  // .game-root (data-phase / data-contra-decider / data-contra-role).
  // During the round-0 flip (flipPending) the hint is empty: no turn UI
  // before the starter is known (user-requested follow-up to the A5 gate).
  const waitHint = `A aguardar ${displayName(game.players.find(p => p.id === game.turn), viewerSeatId)}...`;
  const hint = flipPending
    ? ""
    : inContraWindow && contraTapMode
    ? (contraIsDecider ? "" : waitHint)
    : canContra
    ? "Decide se pegas na carta"
    : canDraw
      ? "Pega numa carta"
      : canDiscard
        ? ""
        : waitHint;

  return (
    <div className="game-root" data-phase={game?.phase || ""} data-contra-decider={inContraWindow && contraIsDecider ? "true" : "false"} data-contra-role={inContraWindow && contraIsDecider ? (contraIsPending ? "pending" : "other") : ""}>
      <div className="top-bar">
        <span className="title">CONTINENTAL</span>
        <span className="round-info">{inLobby ? `Sala ${game.roomCode}` : `${round.label} · ${round.goalPT} · ${round.cards} cartas`}</span>
        {game?.spectator && <span className="spectator-badge">Modo espectador</span>}
        {game?.spectatorCount > 0 && <span className="spectator-count" title="Spectadores">👁 {game.spectatorCount}</span>}
        <div className="actions">
          <span className="net-status"><span className={connected ? "net-dot ok" : "net-dot bad"} />{connected ? "online" : "offline"}</span>
          {!inLobby && <button className="btn" onClick={() => setShowBoard(v => !v)}>Pontos</button>}
          {!inLobby && <button className="btn" onClick={() => setShowLog(v => !v)}>Log</button>}
          {!inLobby && <button className="btn" onClick={() => setShowRules(v => !v)}>Regras</button>}
          <button className="btn" onClick={copyInviteLink}>Link</button>
          {inLobby && !game?.spectator && <BotDifficultySelect value={game?.botDifficulty || BOT_DIFFICULTY_DEFAULT} disabled={pendingAction} onChange={(level) => emit("set_bot_difficulty", { code, level })} />}
          {inLobby && <button className="btn" disabled={roomFull || pendingAction} onClick={() => emit("add_bot", { code })}>Adicionar bot</button>}
          {inLobby && <button className="btn accent" disabled={pendingAction || meStartReady} onClick={() => emit("start_game", { code })}>{startButtonLabel}</button>}
          <button className="btn ghost" onClick={game?.spectator ? unspectateRoom : leaveLocalRoom}>Sair</button>
        </div>
      </div>

      {error && <div className="toast-error">{error}</div>}
      {linkToast && (
        <div className="toast-link" role="status">
          <span>{linkToast === "copied" ? "Link da sala copiado." : "Novo link gerado e copiado. O anterior deixou de funcionar."}</span>
          {linkToast === "copied" && canRotateInvite && (
            <button type="button" className="toast-action" onClick={rotateInvite}>Gerar novo link</button>
          )}
        </div>
      )}

      <div
        className="table-felt"
        data-table-drop="true"
        onDragOver={e => canDiscard && !me?.hasDropped && e.preventDefault()}
        onDrop={onMeldZoneDrop}
      >
        <div className="table-wood-frame">
          <div className="table-inner">
            {!inLobby && renderSeat(positions.top, "top")}
            {!inLobby && renderSeat(positions.left, "left")}
            {!inLobby && renderSeat(positions.right, "right")}
            {!inLobby && game?.spectator && renderSeat(positions.bottom, "bottom")}

            {/* portrait (+desktop): all opponents' melds in one wrapped zone */}
            {/* Open melds: each player's cards in front of them. Zones are
                always rendered at fixed positions (empty = invisible) so the
                table never shifts when someone opens. CSS shows the felt "me"
                zone in portrait and the overlay strip in landscape. */}
            {!inLobby && (
              <>
                <div className="melds-zone melds-zone-top">
                  <Melds player={positions.top} owner={displayName(positions.top, viewerSeatId)} onGroupDrop={onGroupDrop} onGroupClick={onGroupClick} tappable={canDiscard && !!me?.hasDropped && selected.size > 0} dropTarget={dropTarget} />
                </div>
                <div className="melds-zone melds-zone-left">
                  <Melds player={positions.left} owner={displayName(positions.left, viewerSeatId)} onGroupDrop={onGroupDrop} onGroupClick={onGroupClick} tappable={canDiscard && !!me?.hasDropped && selected.size > 0} dropTarget={dropTarget} />
                </div>
                <div className="melds-zone melds-zone-right">
                  <Melds player={positions.right} owner={displayName(positions.right, viewerSeatId)} onGroupDrop={onGroupDrop} onGroupClick={onGroupClick} tappable={canDiscard && !!me?.hasDropped && selected.size > 0} dropTarget={dropTarget} />
                </div>
                {!game?.spectator && (
                  <div
                    className="melds-zone melds-zone-me"
                    data-my-melds="true"
                    onDragOver={(e) => { if (canDiscard && !me?.hasDropped) e.preventDefault(); }}
                    onDrop={onMeldZoneDrop}
                  >
                    <Melds player={me} owner="Tu" onGroupDrop={onGroupDrop} onGroupClick={onGroupClick} tappable={canDiscard && !!me?.hasDropped && selected.size > 0} dropTarget={dropTarget} />
                  </div>
                )}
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
                topDiscard={topDiscard}
                // visual state follows the phase only; gating it on
                // actionBlocked made the piles flash dim while an action
                // (e.g. a reorder) was in flight. Clicks are guarded below.
                canDraw={canDraw}
                // during my discard phase, tapping the pile with exactly one
                // card selected discards it (flown from its slot), as if dragged
                canTapDiscard={canDiscard && selected.size === 1 && !actionBlocked}
                onDiscardTap={() => {
                  const [cardId] = [...selected];
                  setSelected(new Set());
                  setPeekedCardId(null);
                  beginDiscardDrop(cardId, document.querySelector(`[data-card-id="${cardId}"]`));
                }}
                highlight={canDraw}
                hint={hint}
                onDrawDeck={() => !actionBlocked && action("drawDeck")}
                onDrawDiscard={() => !actionBlocked && action("drawDiscard")}
                deckRef={deckPileRef}
                discardRef={discardPileRef}
                onDiscardDragOver={e => canDiscard && e.preventDefault()}
                onDiscardDrop={onDiscardDrop}
                contraTap={contraTapMode && inContraWindow ? {
                  isDecider: contraIsDecider,
                  isPendingTurn: contraIsPending,
                  note: contraNote,
                  onBuy: () => !actionBlocked && action("buyContra"),
                  onPass: () => !actionBlocked && action("passContra"),
                } : null}
              />
            )}
          </div>
        </div>
      </div>

      {!inLobby && !game?.spectator && (
        <div className="table-bottom">
          {/* landscape: my open melds sit in this overlay strip, directly in
              front of my hand (portrait uses the felt zone above) */}
          <div
            className="melds-zone melds-zone-me-overlay"
            data-my-melds="true"
            onDragOver={(e) => { if (canDiscard && !me?.hasDropped) e.preventDefault(); }}
            onDrop={onMeldZoneDrop}
          >
            <Melds player={me} owner="Tu" onGroupDrop={onGroupDrop} onGroupClick={onGroupClick} tappable={canDiscard && !!me?.hasDropped && selected.size > 0} dropTarget={dropTarget} />
          </div>
          <div className="hand-actions">
            <div className="hand-count-timer">
              <span className="hand-count">{me?.cardCount ?? me?.cards?.length ?? 0} cartas</span>
              <HandTimer
                turnEndsAt={game?.turnEndsAt}
                turnTimeoutMs={turnTotalMs}
                clockOffsetRef={clockOffsetRef}
                isMyTurn={isMyTurn}
              />
              {selected.size > 0 && (me?.hasDropped
                ? <span className="sel-badge warn">Já abriste</span>
                : <span className={selected.size >= neededCards ? "sel-badge" : "sel-badge warn"}>{selected.size} sel. / mín. {neededCards}</span>)}
            </div>
            <button className="btn" onClick={sortBySequence}>Sequência</button>
            <button className="btn" onClick={sortByGroups}>Pares/Trios</button>
            <button className="btn" disabled={!canDiscard || selected.size !== 1} onClick={discardSelected}>Descartar</button>
            <button className="btn accent" disabled={!canDiscard || selected.size < 3 || me?.hasDropped} onClick={meldSelected}>Abrir</button>
          </div>
          <div ref={handPanelRef} className="hand-panel" data-player-seat={viewerSeatId}>
            <Hand
              cards={me?.cards || []}
              selected={selected}
              peekedId={peekedCardId}
              dragOverIdx={dragOverIdx}
              dragInfo={dragInfo}
              handEpoch={handEpoch}
              flightHiddenIds={hiddenCardIds}
              onPointerDownCard={startTouchCard}
              onClickCard={(card) => {
                if (suppressNextClickRef.current) { suppressNextClickRef.current = false; return; }
                toggleCard(card.id);
              }}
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

      {cardFlights.map((f) => (
        <div key={f.id} className={`card-flight ${f.direction}`} style={f.style}>
          <PlayingCard card={f.card} back={f.back} size="md" />
        </div>
      ))}

      {canContra && !contraTapMode && (
        <ContraModal
          card={contraCard}
          needsPenalty={contraNeedsPenalty(viewerSeatId, game?.contra?.discardedBy)}
          blocked={actionBlocked}
          onBuy={() => action("buyContra")}
          onPass={() => action("passContra")}
        />
      )}
      <OpeningFlipOverlay
        game={game}
        meId={viewerSeatId}
        onDone={(flipId) => {
          // A5 flip gate (Phase 4 bug fix): the animation finished — tell the
          // server so the game can start. Seated humans only (spectators never
          // ack; the server validates anyway). Fire-and-forget: no ack UI.
          if (viewerSeatId && code) socket.emit("opening_flip_done", { code, flipId }, () => {});
        }}
      />
      {showSeatTakenOver && (
        <SeatTakenOverModal
          reason={seatTakenOver?.reason || null}
          onReclaim={reclaimSeat}
          onObserve={observeAsSpectator}
        />
      )}
      <RoundEndModalNew game={game} meId={viewerSeatId} onNextRound={() => action("nextRound")} />
      {showBoard && <ScoreboardModal game={game} meId={viewerSeatId} onClose={() => setShowBoard(false)} />}
      {showLog && <LogPanel log={game.log || []} onClose={() => setShowLog(false)} />}
      {showRules && <RulesModal onClose={() => setShowRules(false)} />}
    </div>
  );
}
