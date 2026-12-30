import { useEffect, useRef, useState } from "react";
import { BOT_DIFFICULTIES, BOT_DIFFICULTY_DEFAULT, BOT_DIFFICULTY_LABELS } from "../../../shared/constants.js";

// G3 (Phase 5, user-approved design): lobby selector for the room's bot
// difficulty. ONE level for all bots of the room; the server persists it on
// the room state (game.botDifficulty) and broadcasts it in the DTO, so every
// client shows the same value. Rendered only in the lobby, in the top-bar
// actions next to «Adicionar bot»; emits set_bot_difficulty via onChange.
//
// Custom dropdown (user feedback on the published preview): the native
// <select> popup rendered in the OS light theme with inherited light text and
// was unreadable on the dark table. This version is themed like .btn
// (wood + metal frame) and its menu is plain DOM, so it follows the game
// theme everywhere. defaultOpen exists only for the visual preview gallery.
//
// E2E hooks: data-bot-difficulty on the wrapper carries the current level;
// .bot-difficulty-trigger is the button; .bot-difficulty-option carries
// data-level on each option.
export function BotDifficultySelect({ value, onChange, disabled = false, defaultOpen = false }) {
  const current = BOT_DIFFICULTIES.includes(value) ? value : BOT_DIFFICULTY_DEFAULT;
  const [open, setOpen] = useState(defaultOpen);
  const rootRef = useRef(null);

  // Close on outside click / Escape while open.
  useEffect(() => {
    if (!open) return;
    const onDown = (e) => {
      if (rootRef.current && !rootRef.current.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  // Never stay open while disabled (pendingAction).
  useEffect(() => {
    if (disabled) setOpen(false);
  }, [disabled]);

  const pick = (level) => {
    setOpen(false);
    if (level !== current) onChange(level);
  };

  return (
    <div className="bot-difficulty" data-bot-difficulty={current} ref={rootRef}>
      <span className="bot-difficulty-label">Bots</span>
      <button
        type="button"
        className="bot-difficulty-trigger"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label="Dificuldade dos bots"
        onClick={() => setOpen((v) => !v)}
      >
        <span className="bot-difficulty-value">{BOT_DIFFICULTY_LABELS[current]}</span>
        <span className="bot-difficulty-chevron" aria-hidden="true" />
      </button>
      {open && (
        <ul className="bot-difficulty-menu" role="listbox" aria-label="Dificuldade dos bots">
          {BOT_DIFFICULTIES.map((level) => (
            <li key={level}>
              <button
                type="button"
                role="option"
                aria-selected={level === current}
                className={"bot-difficulty-option" + (level === current ? " selected" : "")}
                data-level={level}
                onClick={() => pick(level)}
              >
                {BOT_DIFFICULTY_LABELS[level]}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
