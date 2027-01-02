import { useCallback, useEffect, useState } from "react";
import { socket } from "../socket.js";
import { seatStore } from "../storage.js";
import { CHAT_LIMITS } from "../../../shared/constants.js";

// F10.11 (Fase 10, approved design) — estado do chat do jogador sentado.
// As mensagens chegam por evento chat_message (tempo real — o chat_send nao
// gera game_state) e pelo DTO game_state (chatMessages/chatSeq, viewer-gated),
// que e autoritativo no reconnect/reload. Nao lidas = seq acima do lastReadSeq
// (por sala e por separador, em sessionStorage), excluindo as proprias
// mensagens. Participantes: apenas humanos sentados (decisao aprovada) —
// espetadores e sockets sem lugar nao recebe nem envia.

const LAST_READ_PREFIX = "continental_chatLastRead:";

export function useChat({ code, game, seatId, active }) {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [lastReadSeq, setLastReadSeq] = useState(0);
  const [sendError, setSendError] = useState("");

  // Mudanca de sala (ou saida): limpa o estado e carrega o lastRead da sala.
  useEffect(() => {
    setMessages([]);
    setOpen(false);
    setSendError("");
    setLastReadSeq(active && code ? Number(seatStore.getItem(LAST_READ_PREFIX + code) || 0) || 0 : 0);
  }, [code, active]);

  // DTO autoritativo (game_state): substitui a lista local (reconnect/reload).
  const dtoMessages = game?.chatMessages;
  useEffect(() => {
    if (active && Array.isArray(dtoMessages)) setMessages(dtoMessages);
  }, [active, dtoMessages]);

  // Evento de tempo real: append com dedupe por seq.
  useEffect(() => {
    if (!active) return undefined;
    const onMessage = (m) => {
      if (!m || typeof m.seq !== "number") return;
      setMessages((prev) => (prev.some((x) => x.seq === m.seq) ? prev : [...prev, m].slice(-CHAT_LIMITS.CAP)));
    };
    socket.on("chat_message", onMessage);
    return () => socket.off("chat_message", onMessage);
  }, [active]);

  // Com o painel aberto, tudo o que chega fica lido (persiste por sala/separador).
  const maxSeq = messages.reduce((acc, m) => Math.max(acc, m.seq || 0), 0);
  useEffect(() => {
    if (!open || !code || maxSeq <= lastReadSeq) return;
    setLastReadSeq(maxSeq);
    seatStore.setItem(LAST_READ_PREFIX + code, String(maxSeq));
  }, [open, code, maxSeq, lastReadSeq]);

  const unread = open ? 0 : messages.filter((m) => (m.seq || 0) > lastReadSeq && m.authorSeatId !== seatId).length;

  const send = useCallback(
    (text) => {
      setSendError("");
      const clean = String(text || "").trim();
      if (!clean || !code) return;
      socket.emit("chat_send", { code, text: clean }, (res) => {
        if (!res || !res.ok) setSendError((res && res.error) || "Erro ao enviar a mensagem");
      });
    },
    [code]
  );

  return { open, setOpen, messages, unread, send, sendError };
}
