import { PlayerSeat } from "./PlayerSeat.jsx";
import { CenterPiles } from "./CenterPiles.jsx";
import { Timer } from "./Timer.jsx";

/**
 * GameTable — the felt table with opponents seated around it.
 * Responsive by orientation:
 *  - portrait:  opponents on top / left / right, hand at the bottom
 *  - landscape: opponents on the left / top / right edges (uses the width)
 * The actual seating arrangement is computed by the parent (positions prop)
 * and passed in; this component only lays them out and hosts the center piles.
 *
 * props:
 *  seats      { top, left, right } -> player objects (or null)
 *  center     props for CenterPiles
 *  timer      { seconds, total, active } | null
 *  children   rendered at the bottom (the local player's hand area)
 *  topBar     rendered above the table
 */
export function GameTable({ seats = {}, center = {}, timer = null, topBar = null, children }) {
  const { top, left, right } = seats;
  return (
    <div className="game-root">
      {topBar}
      <div className="table-felt">
        <div className="table-wood-frame">
          <div className="table-inner">
            {top && <PlayerSeat player={top} orientation="top" active={top.active} compact />}
            {left && <PlayerSeat player={left} orientation="left" active={left.active} />}
            {right && <PlayerSeat player={right} orientation="right" active={right.active} />}

            <CenterPiles {...center} />

            {timer && (
              <div className="table-timer">
                <Timer seconds={timer.seconds} total={timer.total} active={timer.active} />
              </div>
            )}
          </div>
        </div>
      </div>
      <div className="table-bottom">{children}</div>
    </div>
  );
}
