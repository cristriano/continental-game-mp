export function Lobby({ connected, error, name, setName, code, setCode, createRoom, joinRoom }) {
  return (
    <div className="lobby">
      <h1>CONTINENTAL MULTIPLAYER</h1>
      <p className={connected ? "ok" : "bad"}>Server: {connected ? "connected" : "disconnected"}</p>
      <div className="lobbyBox">
        <input value={name} onChange={e=>setName(e.target.value)} placeholder="Your name" />
        <button onClick={createRoom} disabled={!connected} className="gold">Create Room</button>
        <div className="divider" />
        <input value={code} onChange={e=>setCode(e.target.value.toUpperCase())} placeholder="Room code" />
        <button onClick={joinRoom} disabled={!connected} className="blue">Join Room</button>
        {error && <p className="error">{error}</p>}
      </div>
    </div>
  );
}
