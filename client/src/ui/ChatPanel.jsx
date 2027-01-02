import { useEffect, useRef, useState } from "react";
import { CHAT_LIMITS } from "../../../shared/constants.js";
import { useDialogA11y } from "../hooks/useDialogA11y.js";

// F10.11 (Fase 10, approved design, variant A) — painel de chat da sala.
// Desktop largo: painel lateral de 310px que encolhe a mesa; restante:
// gaveta inferior de ~58% (CSS no fim de game.css). Fecha com Escape/Fechar
// e o foco volta a quem abriu (useDialogA11y). aria-live="polite" APENAS na
// lista de mensagens (excecao aprovada ao D4). Mensagens sao texto simples:
// React escapa o conteudo — sem HTML/Markdown (payload <img onerror> renderiza
// como texto). Enter envia (excecao A15 apenas neste input).

function formatTime(at) {
  try {
    return new Date(at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  } catch {
    return "";
  }
}

export function ChatPanel({ onClose, messages, seatId, onSend, sendError, openerRef }) {
  const panelRef = useRef(null);
  const inputRef = useRef(null);
  const listRef = useRef(null);
  const [text, setText] = useState("");

  // D5: Escape fecha, focus trap, foco devolvido a quem abriu.
  useDialogA11y(panelRef, onClose, true, openerRef);

  // Em pointer: fine o hook foca o primeiro focavel (o botao Fechar); o chat
  // quer o foco no input. Declarado DEPOIS do hook para correr depois.
  // Em pointer: coarse NAO focar — evita reabrir o teclado mobile (D5).
  useEffect(() => {
    if (typeof window.matchMedia === "function" && window.matchMedia("(pointer: fine)").matches) {
      inputRef.current?.focus();
    }
  }, []);

  // Scroll para a mensagem mais recente.
  useEffect(() => {
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages]);

  const submit = (e) => {
    e.preventDefault();
    const clean = text.trim();
    if (!clean) return;
    onSend(clean);
    setText("");
  };

  return (
    <aside className="chat-panel" id="chat-panel" ref={panelRef} role="dialog" aria-label="Chat da sala">
      <div className="chat-head">
        <span className="chat-title">Chat da sala</span>
        <button type="button" className="btn ghost chat-close" onClick={onClose} aria-label="Fechar chat">
          Fechar
        </button>
      </div>
      <div className="chat-messages" ref={listRef} aria-live="polite">
        {!messages.length && <div className="chat-empty">Sem mensagens ainda. Diz olá!</div>}
        {messages.map((m) => (
          <div key={m.seq} data-seq={m.seq} className={`chat-msg${m.authorSeatId === seatId ? " own" : ""}`}>
            <span className="chat-msg-author">{m.authorName}</span>
            <span className="chat-msg-text">{m.text}</span>
            <span className="chat-msg-time">{formatTime(m.at)}</span>
          </div>
        ))}
      </div>
      {sendError && (
        <div className="chat-error" role="alert">
          {sendError}
        </div>
      )}
      <form className="chat-form" onSubmit={submit}>
        <input
          ref={inputRef}
          className="chat-input"
          type="text"
          value={text}
          maxLength={CHAT_LIMITS.MAX_LEN}
          onChange={(e) => setText(e.target.value)}
          placeholder="Mensagem…"
          aria-label="Mensagem de chat"
        />
        <button type="submit" className="btn accent chat-send" disabled={!text.trim()}>
          Enviar
        </button>
      </form>
      <div className="chat-counter">
        {text.length}/{CHAT_LIMITS.MAX_LEN}
      </div>
    </aside>
  );
}
