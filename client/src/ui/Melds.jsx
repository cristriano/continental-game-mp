import { PlayingCard } from "./PlayingCard.jsx";

/**
 * Melds — a dropped player's melded groups, in the rebuild style.
 * Renders nothing unless the player has dropped. Each group is a drop
 * target for "addToMeld" (data-meld-player-id / data-meld-group-index).
 *
 * props:
 *  player       player object
 *  owner        optional caption (player name) shown above the groups
 *  className    positioning class — the zone CSS positions this block
 *               (child of .oppt-melds-zone, or .melds-corner-*, .melds-mine-*)
 *  onGroupDrop  (e, playerId, groupIndex) — HTML5 drop handler
 *  dropTarget   { playerId, groupIndex } currently highlighted
 *
 * Layout is controlled entirely by the zone CSS (portrait unified zone /
 * landscape corner zones); this block is just caption + wrapped groups.
 */
export function Melds({ player, owner, className = "", onGroupDrop, dropTarget }) {
  if (!player?.hasDropped || !player?.meldedGroups?.length) return null;
  return (
    <div className={`melds ${className}`}>
      {owner && <span className="meld-owner">{owner}</span>}
      <div className="melds-groups">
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
                <PlayingCard key={c.id || ci} card={c} size="xs" />
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
