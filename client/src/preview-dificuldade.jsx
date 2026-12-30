import { createRoot } from "react-dom/client";
import { useState } from "react";
import { BotDifficultySelect } from "./ui/BotDifficultySelect.jsx";
import { BOT_DIFFICULTY_LABELS } from "../../shared/constants.js";
import "./styles/theme.css";
import "./styles/ui.css";
import "./styles/table.css";
import "./styles/game.css";

// Temporary preview (Phase 5, G3): mounts the REAL BotDifficultySelect with
// mock state so the difficulty selector can be approved visually before the
// final commit. Removed in the final commit after approval.
function Preview() {
  const [level, setLevel] = useState("medium");
  return (
    <div style={{ padding: 24, display: "grid", gap: 18, maxWidth: 760, fontFamily: "inherit" }}>
      <h1 style={{ fontSize: "1.2rem", margin: 0 }}>Preview — seletor de dificuldade dos bots (G3, Fase 5)</h1>
      <p style={{ margin: 0, color: "var(--text-1)" }}>
        Componente real <code>BotDifficultySelect</code> com estados mock. Na app vive na top-bar do lobby,
        ao lado de «Adicionar bot», e emite <code>set_bot_difficulty</code>; o servidor persiste o nível na
        sala e difunde-o no DTO (<code>botDifficulty</code>). Predefinição: Médio.
      </p>

      <div>
        <p style={{ margin: "0 0 6px", color: "var(--text-2)" }}>1. Top-bar do lobby (interativo — muda o estado abaixo)</p>
        <div className="top-bar">
          <span className="title">CONTINENTAL</span>
          <span className="round-info">Sala ABC123</span>
          <div className="actions">
            <BotDifficultySelect value={level} onChange={setLevel} />
            <button className="btn">Adicionar bot</button>
            <button className="btn accent">Começar</button>
            <button className="btn ghost">Sair</button>
          </div>
        </div>
        <p style={{ margin: "6px 0 0", color: "var(--text-1)" }}>
          Nível selecionado: <strong style={{ color: "var(--text-gold)" }}>{BOT_DIFFICULTY_LABELS[level]}</strong>
        </p>
      </div>

      <div>
        <p style={{ margin: "0 0 6px", color: "var(--text-2)" }}>2. Três níveis lado a lado + estado desativado (pendingAction)</p>
        <div className="top-bar">
          <div className="actions">
            <BotDifficultySelect value="easy" onChange={() => {}} />
            <BotDifficultySelect value="medium" onChange={() => {}} />
            <BotDifficultySelect value="hard" onChange={() => {}} />
            <BotDifficultySelect value="hard" onChange={() => {}} disabled />
          </div>
        </div>
      </div>
    </div>
  );
}

createRoot(document.getElementById("root")).render(<Preview />);
