import { ROUNDS } from "../../../shared/constants.js";
import { displayName } from "./cardUtils.js";

export function Scoreboard({ game, meId, onClose }) {
  if (!game) return null;
  const activeRounds = game.scores || [];
  return (
    <div className="scoreboardPanel">
      <div className="scoreboardHeader">
        <strong>PLACAR GERAL</strong>
        <button className="miniBtn" onClick={onClose}>Ã— fechar</button>
      </div>
      <div className="scoreboardTableWrap">
        <table className="scoreboardTable">
          <thead>
            <tr>
              <th>Mão</th>
              {game.players?.filter(p=>p.type!=="empty").map(p => <th key={p.id}>{displayName(p, meId)}</th>)}
            </tr>
          </thead>
          <tbody>
            {ROUNDS.map((r, ri) => (
              <tr key={r.index} className={ri === game.roundIndex ? "current" : ""}>
                <td>{r.code}</td>
                {game.players?.filter(p=>p.type!=="empty").map(p => {
                  const originalIndex = game.players.findIndex(x=>x.id===p.id);
                  const v = activeRounds?.[ri]?.[originalIndex];
                  return <td key={p.id}>{v == null ? "·" : v}</td>;
                })}
              </tr>
            ))}
            <tr className="totalRow">
              <td>Total</td>
              {game.players?.filter(p=>p.type!=="empty").map(p => {
                const originalIndex = game.players.findIndex(x=>x.id===p.id);
                const total = activeRounds.reduce((sum,row)=>sum + (row?.[originalIndex] ?? 0), 0);
                const has = activeRounds.some(row=>row?.[originalIndex] != null);
                return <td key={p.id}>{has ? total : "·"}</td>;
              })}
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}
