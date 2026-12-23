/**
 * NewLobby — entry screen (create/join a room) in the rebuild style.
 * Same props and behavior as the old Lobby; labels in Portuguese.
 */
export function NewLobby({ connected, error, name, setName, code, setCode, createRoom, joinRoom }) {
  return (
    <div className="lobby-screen">
      <h1 className="lobby-title">CONTINENTAL</h1>
      <p className={connected ? "lobby-status ok" : "lobby-status bad"}>
        {connected ? "● online" : "● offline — a ligar ao servidor"}
      </p>
      <div className="lobby-panel">
        <input
          className="input"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="O teu nome"
          maxLength={20}
        />
        <button className="btn accent full" onClick={createRoom} disabled={!connected}>
          Criar sala
        </button>
        <div className="lobby-divider" />
        <input
          className="input"
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
          placeholder="Código da sala"
          maxLength={6}
        />
        <button className="btn full" onClick={joinRoom} disabled={!connected}>
          Entrar na sala
        </button>
        {error && <p className="lobby-error">{error}</p>}
      </div>
    </div>
  );
}
