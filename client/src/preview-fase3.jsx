import React, { useState } from "react";
import { createRoot } from "react-dom/client";
import { RoundEndModalNew } from "./ui/GameModals.jsx";
import { OpeningFlipOverlay } from "./ui/OpeningFlipOverlay.jsx";
import { PlayingCard } from "./ui/PlayingCard.jsx";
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
  // 9 cards cycling through all four seats (seat1 gets 3 -> demonstrates the
  // stacking), King of Hearts last, landing on seat1's pile.
  const seq = [
    ["5", "♠", "seat1"], ["9", "♥", "seat4"], ["2", "♦", "seat3"],
    ["J", "♣", "seat2"], ["7", "♠", "seat1"], ["4", "♥", "seat4"],
    ["10", "♦", "seat3"], ["3", "♣", "seat2"], ["K", "♥", "seat1"],
  ];
  return {
    phase: PHASE.DRAW,
    roundIndex: 0,
    players: PLAYERS,
    openingFlip: {
      id: `flip-demo-${n}`,
      starterSeatId: "seat1",
      cards: seq.map(([v, s, seat], i) => ({ card: card(`f${i}`, v, s), seatId: seat })),
    },
  };
}

// Mock table for the flip demo: a deck pile (.draw-pile > .pile-card-wrap) and
// four seat targets ([data-player-seat]) arranged like the real table
// (viewer seat1 at the bottom, then seat4 right, seat3 top, seat2 left).
function MockTable() {
  const seatStyle = (left, top) => ({
    position: "absolute", left, top, transform: "translate(-50%, -50%)",
    padding: "6px 10px", borderRadius: 8, border: "1px solid #2c4a50",
    background: "#0c2228", fontSize: 12, fontWeight: 700, color: "#e8f1f2",
  });
  return (
    <div style={{ position: "relative", height: 420, border: "1px dashed #24454c", borderRadius: 12, overflow: "hidden" }}>
      <div className="pile draw-pile" style={{ position: "absolute", left: "50%", top: "50%", transform: "translate(-50%, -50%)" }}>
        <div className="pile-card-wrap">
          <PlayingCard back size="md" />
        </div>
      </div>
      <div data-player-seat="seat1" style={seatStyle("50%", "88%")}>Tu (seat1)</div>
      <div data-player-seat="seat4" style={seatStyle("86%", "50%")}>Bot 4 (seat4)</div>
      <div data-player-seat="seat3" style={seatStyle("50%", "12%")}>Bot 3 (seat3)</div>
      <div data-player-seat="seat2" style={seatStyle("14%", "50%")}>Bob (seat2)</div>
    </div>
  );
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
            Animação do flip v2: cada carta sai do baralho, voa para a zona do jogador que a recebeu,
            pousa à frente dele e empilha; o Rei de Copas fica destacado. Não bloqueia cliques e desaparece sozinha.
          </div>
          <MockTable />
          <OpeningFlipOverlay game={makeFlipGame(flipN)} meId="seat1" />
          <button className="pv-btn" onClick={() => setFlipN(flipN + 1)} style={{ marginTop: 10 }}>Repetir animação</button>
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
