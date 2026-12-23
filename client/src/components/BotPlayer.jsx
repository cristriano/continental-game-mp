import { MiniMelds } from "./MiniMelds.jsx";
import { CardBackStack } from "./PlayingCard.jsx";
import { displayName } from "./cardUtils.js";

export function BotPlayer({ player, pos, active, meId, onGroupDrop, dropTarget }) {
  if (!player) return null;
  const vertical = pos === "left" || pos === "right";
  return (
    <div className={`botArea ${pos}`} data-player-seat={player.id}>
      {pos === "right" && <MiniMelds player={player} orientation="vertical" meId={meId} onGroupDrop={onGroupDrop} dropTarget={dropTarget} />}
      <div className={`botPlayer ${vertical ? "vertical" : "horizontal"} ${active ? "active" : ""}`}>
        <div className="botName">{displayName(player, meId)}</div>
        {active && <div className="turnBadge">▶ VEZ</div>}
        {player.hasDropped && <div className="dropBadge">✓ ABATEU</div>}
        <CardBackStack count={player.cardCount ?? 0} vertical={vertical} />
        <div className="cardCount">{player.cardCount ?? 0} cartas</div>
      </div>
      {pos === "left" && <MiniMelds player={player} orientation="vertical" meId={meId} onGroupDrop={onGroupDrop} dropTarget={dropTarget} />}
      {pos === "top" && <MiniMelds player={player} orientation="horizontal" meId={meId} onGroupDrop={onGroupDrop} dropTarget={dropTarget} />}
    </div>
  );
}
