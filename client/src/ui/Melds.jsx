import { PlayingCard } from "./PlayingCard.jsx";

/**
 * Melds — a dropped player's melded groups, in the rebuild style.
 * Drop targets for "addToMeld": each group carries data-meld-player-id /
 * data-meld-group-index, which the drag logic uses (HTML5 drop and
 * touch elementFromPoint) exactly like the old MiniMelds.
 *
 * props:
 *  player       player object (renders nothing unless they hasDropped)
 *  orientation  "horizontal" | "vertical" (layout of the groups)
 *  className    positioning class (melds-top / melds-left / melds-right / melds-mine)
 *  onGroupDrop  (e, playerId, groupIndex) — HTML5 drop handler
 *  dropTarget   { playerId, groupIndex } currently highlighted
 */
export function Melds({ player, orientation = "horizontal", className = "", onGroupDrop, dropTarget }) {
  if (!player?.hasDropped || !player?.meldedGroups?.length) return null;
  return (
    <div className={`melds ${orientation} ${className}`}>
      {player.meldedGroups.map((group, gi) => (
        <div
          key={`${player.id}-${gi}`}
          className={`meld-group ${dropTarget?.playerId === player.id && dropTarget?.groupIndex === gi ? "drag-over" : ""}`}
          data-meld-player-id={player.id}
          data-meld-group-index={gi}
          onDragOver={(e) => { if (onGroupDrop) e.preventDefault(); }}
          onDrop={(e) => onGroupDrop?.(e, player.id, gi)}
        >
          <span className="meld-label">{group.type === "trio" ? "Trio" : "Seq"}</span>
          <div className="meld-cards">
            {(group.cards || []).map((c, ci) => (
              <PlayingCard key={c.id || ci} card={c} size="sm" />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
