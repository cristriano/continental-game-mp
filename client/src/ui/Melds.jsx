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
 *  onGroupDrop  (e, playerId, groupIndex) — HTML5 drop handler
 *  onGroupClick (playerId, groupIndex, groupEl) — tap with cards selected
 *  tappable     highlight groups as tap targets while a selection exists
 *  dropTarget   { playerId, groupIndex } currently highlighted
 *
 * Layout is controlled entirely by the zone CSS; this block is just
 * caption + wrapped groups.
 */
const needsScroll = (group) => (group.cards || []).length > (group.type === "seq" ? 5 : 3);

export function Melds({ player, owner, className = "", onGroupDrop, onGroupClick, tappable = false, dropTarget }) {
  if (!player?.hasDropped || !player?.meldedGroups?.length) return null;
  return (
    <div className={`melds ${className}`}>
      {owner && <span className="meld-owner">{owner}</span>}
      <div className="melds-groups">
        {player.meldedGroups.map((group, gi) => (
          <div
            key={`${player.id}-${gi}`}
            className={`meld-group ${dropTarget?.playerId === player.id && dropTarget?.groupIndex === gi ? "drag-over" : ""} ${tappable && onGroupClick ? "tappable" : ""}`}
            data-meld-player-id={player.id}
            data-meld-group-index={gi}
            data-meld-type={group.type}
            data-meld-scroll={needsScroll(group) ? "true" : undefined}
            onDragOver={(e) => { if (onGroupDrop) e.preventDefault(); }}
            onDrop={(e) => onGroupDrop?.(e, player.id, gi)}
            onClick={tappable && onGroupClick ? (e) => { e.stopPropagation(); onGroupClick(player.id, gi, e.currentTarget); } : undefined}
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
