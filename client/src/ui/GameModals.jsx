import { ROUNDS } from "../../../shared/constants.js";
import { displayName, totalsByPlayer, rankingForGame } from "../cardUtils.js";
import { PlayingCard } from "./PlayingCard.jsx";

/**
 * Game modals in the rebuild style: contra decision, round/game end,
 * scoreboard and log panel. Logic mirrors the old components; only the
 * presentation (class names) is new.
 */

export function ContraModal({ card, needsPenalty, blocked, onBuy, onPass }) {
  // Layout: proposta 4 aprovada — título, carta em destaque, multa, botão
  // "Pegar" grande a toda a largura e "Passar" discreto por baixo.
  return (
    <div className="modal-overlay">
      <div className="modal-panel contra-panel">
        <div className="modal-title">Queres a carta?</div>
        <div className="contra-card">
          <PlayingCard card={card} size="lg" />
        </div>
        <div className={needsPenalty ? "contra-penalty penalty" : "contra-penalty free"}>
          {needsPenalty ? "+ multa" : "sem multa — depois tens de descartar"}
        </div>
        <button className="btn accent contra-buy" disabled={blocked} onClick={onBuy}>Pegar</button>
        <button className="btn ghost contra-pass" disabled={blocked} onClick={onPass}>Passar</button>
      </div>
    </div>
  );
}

export function RoundEndModalNew({ game, meId, onNextRound }) {
  if (!game || !["round_end", "game_end"].includes(game.phase)) return null;
  const roundScores = game.scores?.[game.roundIndex] || [];
  const totals = totalsByPlayer(game);
  const ranking = rankingForGame(game);
  const isGameEnd = game.phase === "game_end" || game.roundIndex >= ROUNDS.length - 1;
  const winnerMsg = game.log?.[0] || "Mão encerrada.";
  const humanSeats = (game.players || []).filter((p) => p.type === "human");
  const newGameReady = game.ready?.newGame || {};
  const readyCount = humanSeats.filter((p) => newGameReady[p.id]).length;
  const readyNeeded = Math.max(1, humanSeats.length);
  const meReady = !!newGameReady[meId];
  return (
    <div className="modal-overlay">
      <div className="modal-panel">
        <div className="modal-sub">{isGameEnd ? "JOGO ENCERRADO" : `${ROUNDS[game.roundIndex]?.label} ENCERRADA`}</div>
        <div className="modal-title">{isGameEnd ? `🏆 ${displayName(ranking[0]?.player, meId)} venceu o jogo!` : winnerMsg}</div>

        {!isGameEnd && (
          <div className="score-rows">
            {game.players?.map((p, i) => p.type !== "empty" && (
              <div className="score-row" key={p.id}>
                <span>{displayName(p, meId)}</span>
                <strong>{roundScores[i] == null ? "·" : `${roundScores[i] === 0 ? "0" : "+" + roundScores[i]} pts`}</strong>
              </div>
            ))}
          </div>
        )}

        {isGameEnd && (
          <div className="score-rows">
            {ranking.map((r, pos) => (
              <div className={`score-row ${pos === 0 ? "champion" : ""}`} key={r.player.id}>
                <span>{pos === 0 ? "🏆" : `${pos + 1}.`} {displayName(r.player, meId)}</span>
                <strong>{r.total} pts</strong>
              </div>
            ))}
          </div>
        )}

        {!isGameEnd && (
          <div className="modal-totals">
            {game.players?.map((p, i) => p.type !== "empty" && (
              <span key={p.id}>{displayName(p, meId)}: <b>{totals[i] ?? 0}</b></span>
            ))}
          </div>
        )}

        {isGameEnd && (
          <div className="modal-ready">Prontos para novo jogo: <b>{readyCount}/{readyNeeded}</b></div>
        )}
        <button className="btn accent full" disabled={isGameEnd && meReady} onClick={onNextRound}>
          {isGameEnd ? (meReady ? "A aguardar jogadores..." : "Novo Jogo") : "→ Próxima Mão"}
        </button>
      </div>
    </div>
  );
}

export function ScoreboardModal({ game, meId, onClose }) {
  if (!game) return null;
  const activeRounds = game.scores || [];
  const players = (game.players || []).filter((p) => p.type !== "empty");
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
        <div className="modal-sub">PLACAR GERAL</div>
        <div className="score-table-wrap">
          <table className="score-table">
            <thead>
              <tr>
                <th>Mão</th>
                {players.map((p) => <th key={p.id}>{displayName(p, meId)}</th>)}
              </tr>
            </thead>
            <tbody>
              {ROUNDS.map((r, ri) => (
                <tr key={r.index} className={ri === game.roundIndex ? "current" : ""}>
                  <td>{r.code}</td>
                  {players.map((p) => {
                    const originalIndex = game.players.findIndex((x) => x.id === p.id);
                    const v = activeRounds?.[ri]?.[originalIndex];
                    return <td key={p.id}>{v == null ? "·" : v}</td>;
                  })}
                </tr>
              ))}
              <tr className="total-row">
                <td>Total</td>
                {players.map((p) => {
                  const originalIndex = game.players.findIndex((x) => x.id === p.id);
                  const total = activeRounds.reduce((sum, row) => sum + (row?.[originalIndex] ?? 0), 0);
                  const has = activeRounds.some((row) => row?.[originalIndex] != null);
                  return <td key={p.id}>{has ? total : "·"}</td>;
                })}
              </tr>
            </tbody>
          </table>
        </div>
        <button className="btn full" onClick={onClose}>Fechar</button>
      </div>
    </div>
  );
}

export function LogPanel({ log = [], onClose }) {
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
        <div className="modal-sub">LOG DA RODADA</div>
        <div className="log-list">
          {log.map((l, i) => (
            <div key={`${i}-${l}`} className={`log-item ${i === 0 ? "latest" : ""}`}>{l}</div>
          ))}
          {!log.length && <div className="log-item">Sem eventos ainda.</div>}
        </div>
        <button className="btn full" onClick={onClose}>Fechar</button>
      </div>
    </div>
  );
}
