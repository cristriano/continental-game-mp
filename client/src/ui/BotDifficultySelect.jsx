import { BOT_DIFFICULTIES, BOT_DIFFICULTY_DEFAULT, BOT_DIFFICULTY_LABELS } from "../../../shared/constants.js";

// G3 (Phase 5, user-approved design): lobby selector for the room's bot
// difficulty. ONE level for all bots of the room; the server persists it on
// the room state (game.botDifficulty) and broadcasts it in the DTO, so every
// client shows the same value. Rendered only in the lobby, in the top-bar
// actions next to «Adicionar bot»; emits set_bot_difficulty via onChange.
// E2E hook: data-bot-difficulty on the wrapper carries the current level.
export function BotDifficultySelect({ value, onChange, disabled = false }) {
  const current = BOT_DIFFICULTIES.includes(value) ? value : BOT_DIFFICULTY_DEFAULT;
  return (
    <label className="bot-difficulty" data-bot-difficulty={current}>
      <span className="bot-difficulty-label">Bots</span>
      <select
        className="bot-difficulty-select"
        value={current}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        aria-label="Dificuldade dos bots"
      >
        {BOT_DIFFICULTIES.map((level) => (
          <option key={level} value={level}>{BOT_DIFFICULTY_LABELS[level]}</option>
        ))}
      </select>
    </label>
  );
}
