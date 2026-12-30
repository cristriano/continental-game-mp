import { useEffect, useState } from "react";
import { SOCKET_URL } from "../socket.js";

/**
 * useRoomList — public room list for the homepage, polled while no game is
 * active. Extracted from App.jsx (Fase 6, E1, extracao 2 "room list") —
 * comportamento inalterado (poll de 4s, cancelado quando ha jogo ativo).
 */
export function useRoomList(game) {
  const [rooms, setRooms] = useState([]);
  const [roomsLoading, setRoomsLoading] = useState(true);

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

  return { rooms, roomsLoading };
}
