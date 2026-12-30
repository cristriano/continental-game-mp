import React, { useState } from "react";
import { createRoot } from "react-dom/client";
import { RoundEndModalNew } from "./ui/GameModals.jsx";
import { OpeningFlipOverlay } from "./ui/OpeningFlipOverlay.jsx";
import { PHASE } from "../../shared/constants.js";
import "./styles/theme.css";
import "./styles/ui.css";
import "./styles/table.css";
import "./styles/game.css";

// Fase 3 preview — mounts the REAL shipped components with mock states so the
// reviewer sees exactly what ships: (1) the A5 King-of-Hearts flip overlay,
// (2) the A6 unanimous next-round vote UI in the round-end modal, (3) the C2
// server-authoritative final ranking with shared victory in the game-end modal.

const PLAYERS = [
  { id: "seat1", name: "Alice", type: "human", connected: true, cards: [], meldedGroups: [], hasDropped: false, cardCount: 0 },
  { id: "seat2", name: "Bob", type: "human", connected: true, cards: [], meldedGroups: [], hasDropped: false, cardCount: 0 },
  { id: "seat3", name: "Bot 3", type: "bot", connected: true, cards: [], meldedGroups: [], hasDropped: false, cardCount: 0 },
  { id: "seat4", name: "Bot 4", type: "bot", connected: true, cards: [], meldedGroups: [], hasDropped: false, cardCount: 0 },
];

const card = (id, value, suit) => ({ id, value, suit, isJoker: false });

function makeFlipGame(n) {
  return {
    phase: PHASE.DRAW,
    roundIndex: 0,
    players: PLAYERS,
    openingFlip: {
      id: `flip-demo-${n}`,
      starterSeatId: "seat4",
      cards: [
        { card: card("f1", "5", "♠"), seatId: "seat1" },
        { card: card("f2", "9", "♥"), seatId: "seat4" },
        { card: card("f3", "2", "♦"), seatId: "seat3" },
        { card: card("f4", "J", "♣"), seatId: "seat2" },
        { card: card("f5", "7", "♠"), seatId: "seat1" },
        { card: card("f6", "K", "♥"), seatId: "seat4" },
      ],
    },
  };
}

function makeRoundEndGame(meVoted) {
  return {
    phase: PHASE.ROUND_END,
    roundIndex: 0,
    scores: [[0, 14, 20, 10]],
    players: PLAYERS,
    ready: { start: {}, newGame: {}, nextRound: meVoted ? { seat1: true } : {} },
    log: ["Alice venceu a mão."],
    contra: null,
  };
}

function makeGameEndGame(shared) {
  return {
    phase: PHASE.GAME_END,
    roundIndex: 6,
    scores: [[10, 10, 20, 20], [10, 10, 20, 20], [10, 10, 20, 20], [10, 10, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [10, 10, 0, 5]],
    players: PLAYERS,
    ready: { start: {}, newGame: {}, nextRound: {} },
    log: [shared ? "Bot 3 venceu a mão. Vitória partilhada entre Alice e Bob!" : "Alice venceu a mão. Alice venceu o jogo!"],
    finalRanking: shared
      ? [
          { playerId: "seat1", name: "Alice", type: "human", total: 50, index: 0, lastRoundPoints: 10, wentOutLastRound: false, position: 1, tied: true },
          { playerId: "seat2", name: "Bob", type: "human", total: 50, index: 1, lastRoundPoints: 10, wentOutLastRound: false, position: 1, tied: true },
          { playerId: "seat3", name: "Bot 3", type: "bot", total: 60, index: 2, lastRoundPoints: 0, wentOutLastRound: true, position: 3, tied: false },
          { playerId: "seat4", name: "Bot 4", type: "bot", total: 65, index: 3, lastRoundPoints: 5, wentOutLastRound: false, position: 4, tied: false },
        ]
      : [
          { playerId: "seat1", name: "Alice", type: "human", total: 50, index: 0, lastRoundPoints: 0, wentOutLastRound: true, position: 1, tied: false },
          { playerId: "seat2", name: "Bob", type: "human", total: 50, index: 1, lastRoundPoints: 10, wentOutLastRound: false, position: 2, tied: false },
          { playerId: "seat3", name: "Bot 3", type: "bot", total: 60, index: 2, lastRoundPoints: 0, wentOutLastRound: false, position: 3, tied: false },
          { playerId: "seat4", name: "Bot 4", type: "bot", total: 65, index: 3, lastRoundPoints: 5, wentOutLastRound: false, position: 4, tied: false },
        ],
    contra: null,
  };
}

const VARIANTS = [
  { id: "flip", label: "1. Flip do Rei de Copas (A5)" },
  { id: "vote-notvoted", label: "2. Voto próxima mão — ainda não votei (A6)" },
  { id: "vote-voted", label: "3. Voto próxima mão — já votei (A6)" },
  { id: "end-shared", label: "4. Fim de jogo — vitória partilhada (C2)" },
  { id: "end-single", label: "5. Fim de jogo — campeão único (C2)" },
];

function Preview() {
  const [variant, setVariant] = useState("flip");
  const [flipN, setFlipN] = useState(0);

  return (
    <div className="pv-wrap">
      <h1 className="pv-title">Fase 3 — preview das mudanças visíveis</h1>
      <p className="pv-sub">
        Componentes reais com estados simulados. Nada aqui altera o jogo em produção.
      </p>
      <div className="pv-buttons">
        {VARIANTS.map((v) => (
          <button key={v.id} className={`pv-btn ${variant === v.id ? "active" : ""}`} onClick={() => setVariant(v.id)}>
            {v.label}
          </button>
        ))}
      </div>

      {variant === "flip" && (
        <div className="pv-stage">
          <div className="pv-stage-label">
            Animação do flip (aparece no topo, não bloqueia cliques, desaparece sozinha).
          </div>
          <OpeningFlipOverlay game={makeFlipGame(flipN)} meId="seat1" />
          <button className="pv-btn" onClick={() => setFlipN(flipN + 1)}>Repetir animação</button>
          <p className="pv-note">
            Na 1.ª mão o servidor vira cartas uma a uma (uma por jogador, pela ordem de jogo) até sair um Rei de Copas;
            quem o recebe começa. As cartas viradas voltam ao baralho antes da distribuição. Nas mãos seguintes o
            jogador inicial roda para a direita (próximo na ordem de jogo), sem inverter o sentido do jogo.
          </p>
        </div>
      )}

      {(variant === "vote-notvoted" || variant === "vote-voted") && (
        <div className="pv-stage">
          <div className="pv-stage-label">
            Modal de fim de mão com o voto unânime (A6). Botões de ação desativados nesta preview.
          </div>
          <RoundEndModalNew
            game={makeRoundEndGame(variant === "vote-voted")}
            meId="seat1"
            onNextRound={() => {}}
          />
          <p className="pv-note">
            A próxima mão só avança quando todos os lugares humanos votarem; os bots contam como prontos
            automaticamente. Depois de votares, o botão fica desativado e mostra a contagem (ex.: 1/2).
          </p>
        </div>
      )}

      {(variant === "end-shared" || variant === "end-single") && (
        <div className="pv-stage">
          <div className="pv-stage-label">
            Modal de fim de jogo com o ranking do servidor (C2). Botões de ação desativados nesta preview.
          </div>
          <RoundEndModalNew
            game={makeGameEndGame(variant === "end-shared")}
            meId="seat1"
            onNextRound={() => {}}
          />
          <p className="pv-note">
            Desempate final: menos pontos na 7.ª mão; se persistir, quem saiu nessa mão; se persistir, vitória
            partilhada (mesma posição, marcadas como empate).
          </p>
        </div>
      )}
    </div>
  );
}

createRoot(document.getElementById("root")).render(<Preview />);
