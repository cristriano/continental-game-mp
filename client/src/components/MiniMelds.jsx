import { PlayingCard } from "./PlayingCard.jsx";
import { displayName } from "./cardUtils.js";

export function MiniMelds({ player, orientation="vertical", meId, onGroupDrop, dropTarget }) {
  if (!player?.hasDropped || !player?.meldedGroups?.length) return null;
  const horizontal = orientation === "horizontal";
  return (
    <div className={`compactMelds ${horizontal ? "horizontal" : "vertical"}`}>
      <div className="compactOwner">✓ {displayName(player, meId)}</div>
      <div className="compactGroups">
        {player.meldedGroups.map((group, gi) => (
          <div className={`compactGroup ${dropTarget?.playerId===player.id && dropTarget?.groupIndex===gi ? "groupDragOver" : ""}`} key={`${player.id}-${gi}`} data-meld-player-id={player.id} data-meld-group-index={gi} onDragOver={e=>{ if(onGroupDrop){ e.preventDefault(); } }} onDrop={e=>onGroupDrop?.(e, player.id, gi)}>
            <div className={group.type === "trio" ? "compactLabel trio" : "compactLabel seq"}>{group.type === "trio" ? "Trio" : "Seq"}</div>
            <div className={`compactCards ${horizontal ? "horizontal" : "vertical"}`}>
              {(group.cards || []).map((c, ci) => <div className="meldCardWrap" key={c.id || ci}><PlayingCard card={c} small /></div>)}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
