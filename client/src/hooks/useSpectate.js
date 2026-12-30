import { useEffect, useRef, useState } from "react";
import { socket } from "../socket.js";
import { seatStore, globalStore } from "../storage.js";
import { PHASE } from "../../../shared/constants.js";

/**
 * useSpectate — modo espectador: entrar/sair de spectate, claim de lugar de
 * bot, e o modal de seat-takeover (AFK) com reclaim/observe.
 * Extracted from App.jsx (Fase 6, E1, extracao 3 "spectate") — comportamento
 * inalterado. Recebe a sessao (useSession) e o estado de jogo do App.
 *
 * Spectators must NEVER fall back to a stale seatId from storage — that
 * made the client believe it had a seat while only spectating, which
 * caused phantom "Voltar a entrar" buttons and wrong Sair behavior.
 */
export function useSpectate({ session, game, setGame, setSelected }) {
  const {
    code, setCode, name, seatId, seatToken,
    setSeatId, setSeatToken, setSavedRoomCode,
    setError, setPendingAction, armPendingWatchdog, ackHandler,
    activeRoomRef, voluntaryLeaveRef,
  } = session;

  const [seatTakenOver, setSeatTakenOver] = useState(null);
  // Persist the spectate password so claimSeat can forward it — without this,
  // claiming a bot seat in a password-protected room always fails with
  // "Sala protegida por password" and there is no password prompt in-game.
  const spectatePasswordRef = useRef("");

  // seat_taken_over: only react to the room this client is actually in.
  useEffect(() => {
    const onSeatTakenOver = ({ code: evCode, reason } = {}) => {
      if (String(evCode || "").toUpperCase() !== (activeRoomRef.current || "")) return;
      setSeatTakenOver({ reason: reason || null });
    };
    socket.on("seat_taken_over", onSeatTakenOver);
    return () => socket.off("seat_taken_over", onSeatTakenOver);
  }, []);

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

  return {
    spectateRoom,
    unspectateRoom,
    claimSeat,
    seatTakenOver,
    showSeatTakenOver,
    reclaimSeat,
    observeAsSpectator,
  };
}
