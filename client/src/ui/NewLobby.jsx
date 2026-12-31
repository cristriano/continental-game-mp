import { useState, useRef, useEffect } from "react";
import { PHASE } from "../../../shared/constants.js";
import { useDialogA11y } from "../hooks/useDialogA11y.js";

/* Focus inicial apenas em pointer:fine (desktop). Em telemóvel o autoFocus
   abria o teclado automaticamente e fazia zoom na página (user report Fase 7). */
function FineFocusInput(props) {
  const ref = useRef(null);
  useEffect(() => {
    if (window.matchMedia("(pointer: fine)").matches) ref.current?.focus();
  }, []);
  return <input ref={ref} {...props} />;
}

/**
 * NewLobby — entry screen, layout D (approved): compact action rows on top
 * (name + create with optional password, join with code) and the public room
 * list as cards in a grid below. Joining a password room opens an inline
 * password prompt on that card; a code join rejected for password opens the
 * prompt row under the code input (joinPwFor, controlled by App).
 */
export function NewLobby({
  connected, error, name, setName, code, setCode,
  rooms, roomsLoading, joinPwFor, cancelJoinPw,
  createRoom, joinRoom, joinRoomFromList,
  myRoomCode, hasSavedSeat, onReconnect, onSpectate,
}) {
  const [showCreatePw, setShowCreatePw] = useState(false);
  // D5: acessibilidade do popup (focus trap, Escape, foco devolvido).
  const createPwPanelRef = useRef(null);
  const createPwOpenerRef = useRef(null);
  useDialogA11y(createPwPanelRef, () => setShowCreatePw(false), showCreatePw, createPwOpenerRef);
  const [createPwValue, setCreatePwValue] = useState("");
  const [pwRoom, setPwRoom] = useState(""); // card code with an open prompt
  const [pwValue, setPwValue] = useState("");
  const [pwMode, setPwMode] = useState("join"); // "join" | "spectate"
  const [codePw, setCodePw] = useState("");

  // Create-room password popup (user-approved design): «Criar sala» opens a
  // modal; «Continuar» with an empty field creates the room without password.
  const confirmCreateRoom = () => {
    const pw = createPwValue;
    setShowCreatePw(false);
    setCreatePwValue("");
    createRoom(pw);
  };

  const isFull = (r) => r.players >= r.maxPlayers;
  const isInGame = (r) => r.phase && r.phase !== PHASE.LOBBY;
  const isMyRoom = (r) => hasSavedSeat && myRoomCode && r.code === myRoomCode;
  const canReplaceBot = (r) => isInGame(r) && r.botCount > 0 && !isMyRoom(r);
  const canJoin = (r) => {
    if (isMyRoom(r)) return true; // always can try to rejoin own room
    if (isInGame(r)) return canReplaceBot(r);
    return !isFull(r);
  };

  const badgeFor = (r) => {
    if (isMyRoom(r)) return <span className="lobby-badge open">a tua sala</span>;
    if (isInGame(r)) {
      return canReplaceBot(r)
        ? <span className="lobby-badge open">em jogo · {r.botCount} bot{r.botCount > 1 ? "s" : ""}</span>
        : <span className="lobby-badge full">em jogo</span>;
    }
    if (isFull(r)) return <span className="lobby-badge full">cheia</span>;
    if (r.hasPassword) return <span className="lobby-badge lock">password</span>;
    return <span className="lobby-badge open">livre</span>;
  };

  const buttonLabel = (r) => {
    if (isMyRoom(r)) return "Voltar a entrar";
    if (isInGame(r)) return canReplaceBot(r) ? "Substituir bot" : "Em jogo";
    return "Entrar";
  };

  const handleButtonClick = (r) => {
    if (isMyRoom(r)) { onReconnect(r.code); return; }
    if (r.hasPassword) { setPwRoom(r.code); setPwValue(""); setPwMode("join"); }
    else joinRoomFromList(r.code, "");
  };

  const handleSpectateClick = (r) => {
    if (r.hasPassword) { setPwRoom(r.code); setPwValue(""); setPwMode("spectate"); }
    else onSpectate(r.code, "");
  };

  const handlePwSubmit = () => {
    if (pwMode === "spectate") { onSpectate(pwRoom, pwValue); setPwRoom(""); }
    else joinRoomFromList(pwRoom, pwValue);
  };

  return (
    <div className="lobby-screen">
      <h1 className="lobby-title">CONTINENTAL</h1>
      <p className={connected ? "lobby-status ok" : "lobby-status bad"}>
        {connected ? "● online" : "● offline — a ligar ao servidor"}
      </p>
      <div className="lobby-panel wide">
        <div className="lobby-toprow">
          <input
            className="input"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="O teu nome"
            maxLength={20}
          />
          <button
            className="btn accent"
            onClick={() => { createPwOpenerRef.current = document.activeElement; setCreatePwValue(""); setShowCreatePw(true); }}
            disabled={!connected}
          >
            Criar sala
          </button>
        </div>
        <div className="lobby-toprow">
          <input
            className="input"
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder="Código da sala"
            maxLength={6}
          />
          <button className="btn" onClick={() => joinRoom("")} disabled={!connected}>
            Entrar com código
          </button>
        </div>
        {joinPwFor && (
          <div className="lobby-toprow">
            <FineFocusInput
              className="input"
              type="password"
              value={codePw}
              onChange={(e) => setCodePw(e.target.value)}
              placeholder={`Password da sala ${joinPwFor}`}
              onKeyDown={(e) => { if (e.key === "Enter") joinRoom(codePw); }}
            />
            <button className="btn accent" onClick={() => joinRoom(codePw)} disabled={!connected}>
              Entrar
            </button>
            <button className="btn ghost" onClick={() => { setCodePw(""); cancelJoinPw(); }}>
              Cancelar
            </button>
          </div>
        )}
        {error && <p className="lobby-error">{error}</p>}
        <h3 className="lobby-sec">Salas abertas</h3>
        {roomsLoading ? (
          <p className="lobby-hint">A carregar salas…</p>
        ) : rooms.length === 0 ? (
          <p className="lobby-hint">Sem salas abertas de momento — cria uma e partilha o link!</p>
        ) : (
          <div className="lobby-cards">
            {rooms.map((r) => (
              <div key={r.code} className="lobby-card">
                <div className="lobby-card-top">
                  <span className="lobby-card-code">{r.code}</span>
                  {badgeFor(r)}
                </div>
                <div className="lobby-card-meta">
                  {r.host || "—"} · {r.players}/{r.maxPlayers} jogadores
                  {isInGame(r) && r.humanCount !== undefined && ` · ${r.humanCount} humano${r.humanCount !== 1 ? "s" : ""}`}
                  {r.spectatorCount > 0 && <span className="lobby-card-spectators">👁 {r.spectatorCount}</span>}
                  {r.roundLabel && <span className="lobby-card-round">{r.roundLabel}</span>}
                </div>
                <button
                  className="btn full"
                  disabled={!connected || !canJoin(r)}
                  onClick={() => handleButtonClick(r)}
                >
                  {buttonLabel(r)}
                </button>
                {isInGame(r) && !isMyRoom(r) && (
                  <button
                    className="btn ghost full"
                    disabled={!connected}
                    onClick={() => handleSpectateClick(r)}
                    style={{ marginTop: "4px" }}
                  >
                    Ver jogo
                  </button>
                )}
                {pwRoom === r.code && (
                  <div className="lobby-pwprompt">
                    <FineFocusInput
                      className="input"
                      type="password"
                      value={pwValue}
                      onChange={(e) => setPwValue(e.target.value)}
                      placeholder={pwMode === "spectate" ? "Password para ver o jogo" : "Password da sala"}
                      onKeyDown={(e) => { if (e.key === "Enter") handlePwSubmit(); }}
                    />
                    <div className="lobby-toprow">
                      <button className="btn accent" onClick={handlePwSubmit} disabled={!connected}>
                        {pwMode === "spectate" ? "Ver jogo" : "Entrar"}
                      </button>
                      <button className="btn ghost" onClick={() => setPwRoom("")}>
                        Cancelar
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {showCreatePw && (
        <div className="modal-overlay modal-fixed" onClick={() => setShowCreatePw(false)}>
          <div
            className="modal-panel"
            ref={createPwPanelRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="createPwTitle"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-title" id="createPwTitle">Password da sala</div>
            <p className="lobby-hint" style={{ margin: 0 }}>Opcional — deixa vazio para sala sem password</p>
            <FineFocusInput
              className="input"
              type="password"
              value={createPwValue}
              onChange={(e) => setCreatePwValue(e.target.value)}
              placeholder="Password (opcional)"
              maxLength={40}
              onKeyDown={(e) => {
                if (e.key === "Enter") confirmCreateRoom();
                if (e.key === "Escape") setShowCreatePw(false);
              }}
            />
            <div className="lobby-toprow" style={{ justifyContent: "center" }}>
              <button className="btn accent" onClick={confirmCreateRoom} disabled={!connected}>Continuar</button>
              <button className="btn ghost" onClick={() => setShowCreatePw(false)}>Cancelar</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
