import { useEffect, useRef, useState } from "react";
import { socket } from "../socket.js";
import { seatStore, globalStore } from "../storage.js";

// F10.3 (Fase 10, approved): explicit «Sair» records the left room code in
// sessionStorage so tryReconnect can suppress the auto-rejoin after a reload
// — the in-memory voluntaryLeaveRef alone is lost on reload. Same per-tab
// scope as the seat credentials (seatStore), so a Sair in one tab never
// suppresses the legitimate auto-reconnect of another tab.
const VOLUNTARY_LEAVE_KEY = "continental_voluntaryLeave";

function reconnectErrorKind(res) {
  const code = res?.code || "";
  const msg = String(res?.error || "").toLowerCase();
  if (code === "SEAT_CONNECTED_ELSEWHERE" ||
      (!code && (msg.includes("seat already") || msg.includes("já ligado")))) {
    return "connected_elsewhere";
  }
  if (code === "RECONNECT_FAILED" ||
      (!code && (msg.includes("reconnect") || msg.includes("reconex")))) {
    return "failed";
  }
  return "";
}

/**
 * useSession — session identity, socket connection lifecycle and room
 * actions (create/join/reconnect/leave/action). Extracted from App.jsx
 * (Fase 6, E1, extracao 1 "session") — comportamento inalterado:
 *  - storage reads in lazy initializers (E8), never in the render body;
 *  - storage sync effects + invite-link mismatch cleanup (mount effect
 *    declared BEFORE the socket effect so tryReconnect sees cleaned state);
 *  - connect/disconnect/connect_error + auto-reconnect (tryReconnect);
 *  - ackHandler with E3 dual-format error codes + legacy string fallback;
 *  - pendingAction watchdog (auto-clear after 10s so a lost ack never
 *    bricks the action buttons).
 * Game-state handlers (game_state / seat_taken_over) stay in App.
 */
export function useSession() {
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
  const [error, setError] = useState("");
  const [connected, setConnected] = useState(() => socket.connected);
  const [pendingAction, setPendingAction] = useState(false);
  // Watchdog: if an ack is lost (e.g. the socket hiccups during a screen
  // rotation), pendingAction would stay true forever and brick every action
  // button. Auto-clear it after 10s so the UI never locks up.
  const pendingWatchdogRef = useRef(null);
  const reconnectAttemptedRef = useRef(false);
  const voluntaryLeaveRef = useRef(false);

  const armPendingWatchdog = () => {
    clearTimeout(pendingWatchdogRef.current);
    pendingWatchdogRef.current = setTimeout(() => setPendingAction(false), 10000);
  };
  useEffect(() => () => clearTimeout(pendingWatchdogRef.current), []);

  useEffect(() => { globalStore.setItem("continental_name", name || ""); }, [name]);
  useEffect(() => {
    if (code) {
      globalStore.setItem("continental_roomCode", code);
      setSavedRoomCode(String(code).toUpperCase());
    }
  }, [code]);
  useEffect(() => { if (seatId) seatStore.setItem("continental_seatId", seatId); }, [seatId]);
  useEffect(() => { if (seatToken) seatStore.setItem("continental_seatToken", seatToken); }, [seatToken]);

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
      // E3 dual-format: the stable code is preferred, with the legacy PT/EN
      // string fallback while frontend and backend deploy independently.
      const kind = reconnectErrorKind(res);
      if (kind) {
        reconnectAttemptedRef.current = false;
        if (kind === "failed") {
          seatStore.removeItem("continental_seatId");
          seatStore.removeItem("continental_seatToken");
          setSeatId(null);
          setSeatToken(null);
        }
        // connected_elsewhere keeps the credentials: the token is still
        // valid and only the old socket is holding the seat. The lobby can
        // offer «Voltar a entrar» once that socket has disconnected.
      }
      return;
    }
    setError("");
    voluntaryLeaveRef.current = false; // successful join/reconnect clears the flag
    seatStore.removeItem(VOLUNTARY_LEAVE_KEY); // F10.3: explicit entry clears the storage flag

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

  // Socket connection lifecycle + auto-reconnect. Game-state handlers
  // (game_state / seat_taken_over) are registered by the App.
  useEffect(() => {
    const tryReconnect = () => {
      if (voluntaryLeaveRef.current) return; // explicit Sair — don't auto-rejoin
      const savedCode = (globalStore.getItem("continental_roomCode") || "").toUpperCase();
      // F10.3: explicit Sair + reload — the storage flag suppresses the
      // auto-rejoin for exactly that room. Reload acidental (sem Sair) e
      // reconnect legítimo continuam a funcionar; «Voltar a entrar» e joins
      // explícitos limpam a flag.
      if (savedCode && seatStore.getItem(VOLUNTARY_LEAVE_KEY) === savedCode) return;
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
    socket.on("connect", onConnect);
    socket.on("disconnect", onDisconnect);
    socket.on("connect_error", onConnectError);

    // Important: Vite/React can mount after Socket.IO has already connected,
    // so the "connect" event may not fire again. Try once immediately too.
    if (socket.connected) onConnect();

    return () => {
      socket.off("connect", onConnect);
      socket.off("disconnect", onDisconnect);
      socket.off("connect_error", onConnectError);
    };
  }, []);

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
    seatStore.removeItem(VOLUNTARY_LEAVE_KEY); // F10.3: explicit join intent clears the flag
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
    seatStore.removeItem(VOLUNTARY_LEAVE_KEY); // F10.3: explicit «Voltar a entrar» clears the flag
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

  // F10.3: explicit «Sair» — set the in-memory ref (same session) and the
  // per-tab storage flag (survives reload) for the left room.
  const markVoluntaryLeave = (roomCode) => {
    voluntaryLeaveRef.current = true;
    const leftCode = String(roomCode || "").toUpperCase();
    if (leftCode) seatStore.setItem(VOLUNTARY_LEAVE_KEY, leftCode);
  };

  return {
    name, setName,
    code, setCode,
    savedRoomCode, setSavedRoomCode,
    inviteToken, setInviteToken,
    seatId, setSeatId,
    seatToken, setSeatToken,
    connected,
    error, setError,
    pendingAction, setPendingAction,
    joinPwFor, setJoinPwFor,
    activeRoomRef,
    reconnectAttemptedRef,
    voluntaryLeaveRef,
    markVoluntaryLeave,
    ackHandler,
    emit,
    action,
    armPendingWatchdog,
    joinOrReconnect,
    joinRoomFromList,
    reconnectToRoom,
    createRoomWithPassword,
  };
}
