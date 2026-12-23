import { GameTable } from "./GameTable.jsx";
import { Hand } from "./Hand.jsx";
import { PlayingCard } from "./PlayingCard.jsx";
import "../styles/theme.css";
import "../styles/ui.css";
import "../styles/table.css";

// Fake data so the new visual style can be validated in isolation,
// without touching the real game logic.
const bot = (name, count, active = false, dropped = false) => ({
  id: name, name, type: "bot", cardCount: count, cards: [], active, hasDropped: dropped, connected: true,
});

const hand = [
  { id: "c1", value: "A", suit: "♠", isJoker: false },
  { id: "c2", value: "A", suit: "♥", isJoker: false },
  { id: "c3", value: "8", suit: "♠", isJoker: false },
  { id: "c4", value: "8", suit: "♦", isJoker: false },
  { id: "c5", value: "7", suit: "♦", isJoker: false },
  { id: "c6", value: "9", suit: "♥", isJoker: false },
  { id: "c7", value: "Q", suit: "♣", isJoker: false },
];

export function TablePreview() {
  const seats = {
    top: bot("Bot 3", 7),
    left: bot("Bot 2", 7),
    right: { ...bot("Bot 4", 5), active: true },
  };
  return (
    <GameTable
      seats={seats}
      timer={{ seconds: 11, total: 15, active: true }}
      topBar={
        <div className="top-bar">
          <span className="title">CONTINENTAL</span>
          <span className="round-info">Mão 1 · 2 Trios · 7 cartas</span>
          <div className="actions">
            <button className="btn">Placar</button>
            <button className="btn">Link</button>
            <button className="btn accent">Abater</button>
          </div>
        </div>
      }
      center={{
        drawCount: 129,
        topDiscard: { id: "d1", value: "9", suit: "♦", isJoker: false },
        canDraw: true,
        highlight: true,
        hint: "Descarte ou abata",
        onDrawDeck: () => {},
        onDrawDiscard: () => {},
      }}
    >
      <div style={{ padding: "0 8px 4px", display: "flex", gap: 6, justifyContent: "center", flexWrap: "wrap" }}>
        <button className="btn">Sequência</button>
        <button className="btn">Pares/Trios</button>
        <button className="btn">Descartar</button>
        <button className="btn accent">Abater</button>
      </div>
      <Hand cards={hand} selected={new Set(["c2"])} canInteract={false} />
      <div className="preview-sizes" style={{ display: "flex", gap: 10, justifyContent: "center", padding: "4px 0 10px", alignItems: "center" }}>
        <span style={{ fontSize: 10, color: "var(--text-2)" }}>Tamanhos de carta:</span>
        <PlayingCard card={hand[0]} size="xs" />
        <PlayingCard card={hand[1]} size="sm" />
        <PlayingCard card={hand[2]} size="md" />
        <PlayingCard card={hand[3]} size="lg" />
        <PlayingCard back size="md" />
        <PlayingCard card={{ id: "j", isJoker: true, value: "JKR", suit: "★" }} size="md" />
      </div>
    </GameTable>
  );
}
