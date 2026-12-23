import { RED_SUITS } from "../../../shared/constants.js";

export function PlayingCard({ card, selected=false, small=false, back=false, empty=false, clickable=false, draggable=false, dragOver=false, onClick, onDoubleClick, onDragStart, onDragOver, onDrop, onDragEnd }) {
  if (back) {
    return (
      <div className={`playing-card back ${small ? "small" : ""} ${clickable ? "clickable" : ""}`} onClick={onClick}>
        <div className="back-inner">♦</div>
      </div>
    );
  }
  if (empty || !card) {
    return <div className={`playing-card empty ${small ? "small" : ""}`}>—</div>;
  }
  if (card.isJoker) {
    return (
      <div className={`playing-card joker ${small ? "small" : ""} ${selected ? "selected" : ""} ${clickable ? "clickable" : ""} ${dragOver ? "dragOver" : ""}`} onClick={onClick} onDoubleClick={onDoubleClick} draggable={draggable} onDragStart={onDragStart} onDragOver={onDragOver} onDrop={onDrop} onDragEnd={onDragEnd}>
        <span className="joker-icon">🃏</span>
        <span className="joker-label">JOKER</span>
      </div>
    );
  }
  const isRed = RED_SUITS.has(card.suit);
  return (
    <div className={`playing-card ${small ? "small" : ""} ${selected ? "selected" : ""} ${clickable ? "clickable" : ""} ${dragOver ? "dragOver" : ""}`} onClick={onClick} onDoubleClick={onDoubleClick} draggable={draggable} onDragStart={onDragStart} onDragOver={onDragOver} onDrop={onDrop} onDragEnd={onDragEnd}>
      <div className={isRed ? "corner red" : "corner black"}><div>{card.value}</div><div>{card.suit}</div></div>
      <div className={isRed ? "corner red rotate" : "corner black rotate"}><div>{card.value}</div><div>{card.suit}</div></div>
    </div>
  );
}

export function CardBackStack({ count, vertical=false }) {
  const shown = Math.min(Math.max(count || 0, 0), 10);
  if (!shown) return <div className="emptyBack">—</div>;
  return (
    <div className={`cardBackStack ${vertical ? "vertical" : "horizontal"}`}>
      {Array.from({ length: shown }).map((_, i) => <div key={i} className="overlap"><PlayingCard back small /></div>)}
    </div>
  );
}
