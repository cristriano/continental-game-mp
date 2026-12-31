import { useEffect, useMemo, useRef, useState } from "react";
import { socket } from "./socket";
import { ROUNDS, TURN_ORDER, TURN_TIMEOUT_MS, CONTRA_MODE, PHASE, BOT_DIFFICULTY_DEFAULT } from "../../shared/constants.js";
import { contraNeedsPenalty } from "../../shared/rules.js";
import { displayName } from "./cardUtils.js";
import { PlayingCard } from "./ui/PlayingCard.jsx";
import { PlayerSeat } from "./ui/PlayerSeat.jsx";
import { HandTimer } from "./ui/HandTimer.jsx";
import { CenterPiles } from "./ui/CenterPiles.jsx";
import { Hand } from "./ui/Hand.jsx";
import { Melds } from "./ui/Melds.jsx";
import { NewLobby } from "./ui/NewLobby.jsx";
import { ContraModal, RoundEndModalNew, ScoreboardModal, LogPanel, RulesModal, ConfirmLeaveModal } from "./ui/GameModals.jsx";
import { OpeningFlipOverlay } from "./ui/OpeningFlipOverlay.jsx";
import { SeatTakenOverModal } from "./ui/SeatTakenOverModal.jsx";
import { BotDifficultySelect } from "./ui/BotDifficultySelect.jsx";
import { useTimeouts } from "./hooks/useTimeouts.js";
import { useSession } from "./hooks/useSession.js";
import { useRoomList } from "./hooks/useRoomList.js";
import { useSpectate } from "./hooks/useSpectate.js";
import { useFlights } from "./hooks/useFlights.js";
import { useAnimations } from "./hooks/useAnimations.js";
import { useSelectors } from "./hooks/useSelectors.js";
import { useDrag } from "./hooks/useDrag.js";
import "./styles/theme.css";
import "./styles/ui.css";
import "./styles/table.css";
import "./styles/game.css";

// App — the Continental multiplayer client: game logic (socket, state,
// reconnect, drag, actions, card-flight animations) with the rebuild
// presentation (Torofun-dark "Azul Petróleo"). Replaced the old green UI;
// the old frontend lives on in git history and the backup-frontend-atual branch.
//
// E1 (Fase 6): a sessao/ligacao/acoes de sala vive em hooks/useSession.js e os
// timeouts rastreados em hooks/useTimeouts.js; os restantes dominios (room
// list, spectate, flights, animations, selectors, drag) saem em extracoes
// seguintes, pela ordem aprovada.

export default function App() {
  // E1 extracao 1 (session): identidade, ligacao socket e acoes de sala.
  const session = useSession();
  const {
    name, setName, code, setCode, savedRoomCode, setSavedRoomCode,
    seatId, setSeatId, seatToken, setSeatToken,
    connected, error, setError, pendingAction, setPendingAction,
    joinPwFor, setJoinPwFor, activeRoomRef, reconnectAttemptedRef, voluntaryLeaveRef,
    ackHandler, emit, action, armPendingWatchdog,
    joinOrReconnect, joinRoomFromList, reconnectToRoom, createRoomWithPassword,
  } = session;
  const { trackedTimeout } = useTimeouts();

  const [game, setGame] = useState(null);
  // E1 extracao 2 (room list): lista publica de salas em hooks/useRoomList.js.
  const { rooms, roomsLoading } = useRoomList(game);
  const [showBoard, setShowBoard] = useState(false);
  const [showLog, setShowLog] = useState(false);
  const [showRules, setShowRules] = useState(false);
  // D13 (Fase 7): confirmação antes de sair a meio do jogo (no lobby e como
  // espetador o «Sair» sai diretamente, sem modal).
  const [confirmLeave, setConfirmLeave] = useState(false);
  const [linkToast, setLinkToast] = useState("");
  // Fase 7: botão de ecrã inteiro (⛶) na barra superior — em Android Chrome
  // esconde as barras do browser e liberta ~110px de altura em landscape,
  // que é o que faz a mesa caber com cartas legíveis em ecrãs baixos.
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [fsToast, setFsToast] = useState("");
  // Fase 7 bugfix: em PWA standalone no Android document.fullscreenEnabled
  // pode ser false embora a API exista — o botão ⛶ desaparecia no mobile
  // (user report). Gate pela existência da API; se o sistema recusar o
  // pedido, avisa por toast em vez de falhar em silêncio.
  const fsSupported = typeof document !== "undefined" && typeof document.documentElement?.requestFullscreen === "function";
  useEffect(() => {
    const onChange = () => setIsFullscreen(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);
  useEffect(() => {
    if (!fsToast) return;
    const t = setTimeout(() => setFsToast(""), 5000);
    return () => clearTimeout(t);
  }, [fsToast]);
  function toggleFullscreen() {
    if (document.fullscreenElement) { document.exitFullscreen().catch(() => {}); return; }
    const p = document.documentElement.requestFullscreen?.();
    if (p && typeof p.catch === "function") {
      p.catch(() => setFsToast("Ecrã inteiro indisponível neste modo — no telemóvel, abre no browser."));
    }
  }
  // Fase 7 — modo browser-chrome (scroll estilo Torofun em landscape mobile):
  // publica a altura da top-bar em --topbar-h (a felt compensa-a para começar
  // abaixo da top-bar sticky) e repõe o scroll ao mudar de ecrã/sala.
  useEffect(() => {
    const el = document.querySelector(".top-bar");
    if (!el || typeof ResizeObserver === "undefined") return undefined;
    const ro = new ResizeObserver(() => {
      document.documentElement.style.setProperty("--topbar-h", el.offsetHeight + "px");
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [game ? game.roomCode : "lobby"]);
  // Em landscape, a safe area inferior desloca as ações e a faixa de melds
  // para cima. Publica esse fator no html para o CSS só compactar a coluna
  // central quando também existirem melds próprias.
  useEffect(() => {
    const root = document.documentElement;
    const updateSafeArea = () => {
      const el = document.querySelector(".game-root");
      const bottom = el ? parseFloat(getComputedStyle(el).paddingBottom) || 0 : 0;
      root.classList.toggle("safe-area-bottom", bottom > 0);
    };
    updateSafeArea();
    window.addEventListener("resize", updateSafeArea);
    window.addEventListener("orientationchange", updateSafeArea);
    return () => {
      window.removeEventListener("resize", updateSafeArea);
      window.removeEventListener("orientationchange", updateSafeArea);
      root.classList.remove("safe-area-bottom");
    };
  }, [game ? game.roomCode : "lobby"]);
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [game ? game.roomCode : "lobby"]);
  // Fase 7 v3 — quando as barras do browser recolhem/expandem (visualViewport
  // muda de altura), repõe o scroll no topo: a mesa fica exatamente enquadrada
  // (100dvh = viewport), sem offset que desalinhasse os botões nem scroll de
  // foco ao tocar neles (feedback do utilizador: tocar num botão fazia as
  // barras voltarem; as cartas são divs e não focam, por isso nelas não).
  // Scroll programático não reexpande as barras (confirmado pelo utilizador).
  // Não mexe quando um input está focado (teclado aberto). Só no modo
  // browser-chrome landscape.
  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return undefined;
    let t = 0;
    const onResize = () => {
      clearTimeout(t);
      t = setTimeout(() => {
        const ae = document.activeElement;
        if (ae && (ae.tagName === "INPUT" || ae.tagName === "TEXTAREA" || ae.tagName === "SELECT")) return;
        const mq = window.matchMedia("(orientation: landscape) and (pointer: coarse) and (max-height: 500px)");
        if (mq.matches && document.documentElement.classList.contains("browser-chrome") && window.scrollY > 0) {
          window.scrollTo(0, 0);
        }
      }, 250);
    };
    vv.addEventListener("resize", onResize);
    return () => { clearTimeout(t); vv.removeEventListener("resize", onResize); };
  }, []);
  // Fase 7 v3 — seguro extra: se o foco de um botão mesmo assim provocar
  // scroll (scroll-into-view nativo do browser), repõe a posição anterior.
  useEffect(() => {
    const onFocusIn = () => {
      const mq = window.matchMedia("(orientation: landscape) and (pointer: coarse) and (max-height: 500px)");
      if (!mq.matches || !document.documentElement.classList.contains("browser-chrome")) return;
      const ae = document.activeElement;
      if (ae && (ae.tagName === "INPUT" || ae.tagName === "TEXTAREA")) return;
      const y = window.scrollY;
      requestAnimationFrame(() => requestAnimationFrame(() => {
        if (window.scrollY !== y) window.scrollTo(0, y);
      }));
    };
    document.addEventListener("focusin", onFocusIn);
    return () => document.removeEventListener("focusin", onFocusIn);
  }, []);
  // E1 extracao 4 (flights): mecanica de voos de cartas em useFlights.
  // getMe/getViewerSeatId sao lazy (avaliados so em handlers/efeitos, depois
  // do render) porque me/viewerSeatId sao derivados mais abaixo.
  const flights = useFlights({ trackedTimeout, action, getMe: () => me, getViewerSeatId: () => viewerSeatId });
  const {
    deckPileRef, discardPileRef, handPanelRef, discardDropRef,
    cardFlights, hiddenCardIds, setHiddenCardIds, hideCards, unhideCards,
    startCardFlight, queueCardFlight, pileCardEl, getPlayerTargetEl, myMeldsEl,
    beginDiscardDrop, flyCardsToZone,
  } = flights;
  // E1 extracao 6 (selectors): selecao de cartas, acoes de selecao e
  // ordenacao da mao em hooks/useSelectors.js.
  const selectors = useSelectors({ game, action, flights, getMe: () => me });
  const {
    selected, setSelected, peekedCardId, setPeekedCardId,
    toggleCard, discardSelected, meldSelected, sortBySequence, sortByGroups, sendReorder,
  } = selectors;
  // E1 extracao 3 (spectate): spectate/claim/seat-takeover em useSpectate.
  const {
    spectateRoom, unspectateRoom, claimSeat,
    seatTakenOver, showSeatTakenOver, reclaimSeat, observeAsSpectator,
  } = useSpectate({ session, game, setGame, setSelected });
  // E1 extracao 7 (drag, por ultimo): todo o estado e handlers de drag vivem
  // em hooks/useDrag.js (chamada mais abaixo, depois dos derivados).
  // Turn timer: the server broadcasts turnEndsAt (server clock). The offset
  // between server and local clocks is re-estimated on every game_state so the
  // countdown stays correct even on devices with a wrong clock.
  const clockOffsetRef = useRef(0);
  // PERFORMANCE: nowTick state removed — it caused a full-tree re-render every
  // 1s and on every game_state broadcast. Countdown now lives in useCountdown
  // hook, used only by Timer consumers (PlayerSeat, hand timer).

  // E1 extracao 1 (session): storage sync, invite-mismatch cleanup e
  // connect/disconnect/connect_error + tryReconnect vivem em useSession.
  // Aqui ficam apenas os handlers de estado de jogo.
  useEffect(() => {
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
    socket.on("game_state", onGame);
    return () => {
      socket.off("game_state", onGame);
    };
  }, []);

  // E1 extracao 2 (room list): o polling de /api/rooms vive em useRoomList.

  // E1 extracao 6 (selectors): o reset de selecao por ronda/fase vive em useSelectors.

  // PERFORMANCE: 1s interval removed — countdown ticks are local to each
  // Timer consumer via useCountdown hook. The App root no longer re-renders
  // every second.

  // E1 extracao 1 (session): saveSession/ackHandler/emit/emitJoin/prepareJoin/
  // joinOrReconnect/joinRoomFromList/reconnectToRoom/createRoomWithPassword/
  // action vivem agora em hooks/useSession.js.

  // E1 extracao 3 (spectate): spectateRoom/unspectateRoom/claimSeat e
  // spectatePasswordRef vivem agora em hooks/useSpectate.js.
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


  // E1 extracao 6 (selectors): sendReorder vive em hooks/useSelectors.js.

  // E1 extracao 4 (flights): beginDiscardDrop/myMeldsEl/flyCardsToZone vivem
  // agora em hooks/useFlights.js.

  // E1 extracao 7 (drag): onDiscardDrop/onMeldZoneDrop/onGroupClick/onGroupDrop
  // vivem agora em hooks/useDrag.js.

  // Spectators must NEVER fall back to a stale seatId from storage — that
  // made the client believe it had a seat while only spectating, which
  // caused phantom "Voltar a entrar" buttons and wrong Sair behavior.
  const viewerSeatId = game?.spectator ? null : (game?.viewerSeatId || seatId);
  const me = game?.players?.find(p => p.id === viewerSeatId);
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

  // E1 extracao 6 (selectors): o efeito que limpa selecoes de cartas que
  // sairam da mao vive em useSelectors.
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

  // E1 extracao 4 (flights): getPlayerTargetEl/pileCardEl/startCardFlight/
  // queueCardFlight vivem agora em hooks/useFlights.js.

  // E1 extracao 5 (animations): playerFromLogEntry/animateBot*/efeito de diff
  // de estados vivem agora em hooks/useAnimations.js.
  useAnimations({ game, viewerSeatId, flights });

  // E1 extracao 6 (selectors): toggleCard/discardSelected/meldSelected/
  // sortBySequence/sortByGroups vivem agora em hooks/useSelectors.js.

  // E1 extracao 7 (drag, por ultimo): pipeline de drag unificado por pointer
  // events, ghost, live-reorder gap e drops vivem em hooks/useDrag.js.
  // onGame (acima) le dragInfoRef/setDragInfo/setHandEpoch daqui — as ligacoes
  // sao inicializadas antes de qualquer efeito/handler correr (pos-render).
  const {
    dragOverIdx, dropTarget, ghost, ghostRef, dragInfo, dragInfoRef, setDragInfo,
    handEpoch, setHandEpoch, suppressNextClickRef,
    startTouchCard, onDiscardDrop, onMeldZoneDrop, onGroupClick, onGroupDrop,
  } = useDrag({ me, canDiscard, actionBlocked, session, selectors, flights, trackedTimeout });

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
    <div className={`game-root${me?.meldedGroups?.length ? " has-my-melds" : ""}`} data-phase={game?.phase || ""} data-contra-decider={inContraWindow && contraIsDecider ? "true" : "false"} data-contra-role={inContraWindow && contraIsDecider ? (contraIsPending ? "pending" : "other") : ""}>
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
          {fsSupported && (
            <button
              className="btn ghost fs-btn"
              onClick={toggleFullscreen}
              aria-label={isFullscreen ? "Sair de ecrã inteiro" : "Ecrã inteiro"}
              aria-pressed={isFullscreen}
              title={isFullscreen ? "Sair de ecrã inteiro" : "Ecrã inteiro"}
            >
              <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true" focusable="false">
                {isFullscreen ? (
                  <path d="M5 1v4H1 M9 1v4h4 M13 9H9v4 M5 13V9H1" fill="none" stroke="currentColor" strokeWidth="1.6" />
                ) : (
                  <path d="M1 5V1h4 M9 1h4v4 M13 9v4h-4 M5 13H1V9" fill="none" stroke="currentColor" strokeWidth="1.6" />
                )}
              </svg>
            </button>
          )}
          {inLobby && !game?.spectator && <BotDifficultySelect value={game?.botDifficulty || BOT_DIFFICULTY_DEFAULT} disabled={pendingAction} onChange={(level) => emit("set_bot_difficulty", { code, level })} />}
          {inLobby && <button className="btn" disabled={roomFull || pendingAction} onClick={() => emit("add_bot", { code })}>Adicionar bot</button>}
          {inLobby && <button className="btn accent" disabled={pendingAction || meStartReady} onClick={() => emit("start_game", { code })}>{startButtonLabel}</button>}
          <button className="btn ghost" onClick={game?.spectator ? unspectateRoom : inLobby ? leaveLocalRoom : () => setConfirmLeave(true)}>Sair</button>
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
      {fsToast && (
        <div className="toast-link" role="status">
          <span>{fsToast}</span>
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
      {confirmLeave && (
        <ConfirmLeaveModal
          onCancel={() => setConfirmLeave(false)}
          onConfirm={() => { setConfirmLeave(false); leaveLocalRoom(); }}
        />
      )}
    </div>
  );
}
