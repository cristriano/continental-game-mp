import { ROUNDS } from "../../../shared/constants.js";
import { displayName, totalsByPlayer, rankingForGame } from "./cardUtils.js";

export function RoundEndModal({ game, meId, onNextRound }) {
  if (!game || !["round_end","game_end"].includes(game.phase)) return null;
  const roundScores = game.scores?.[game.roundIndex] || [];
  const totals = totalsByPlayer(game);
  const ranking = rankingForGame(game);
  const isGameEnd = game.phase === "game_end" || game.roundIndex >= ROUNDS.length - 1;
  const winnerMsg = game.log?.[0] || "Mão encerrada.";
  const humanSeats = (game.players || []).filter(p => p.type === "human");
  const newGameReady = game.ready?.newGame || {};
  const readyCount = humanSeats.filter(p => newGameReady[p.id]).length;
  const readyNeeded = Math.max(1, humanSeats.length);
  const meReady = !!newGameReady[meId];
  return (
    <div className="modalOverlay">
      <div className="roundModal">
        <div className="modalSub">{isGameEnd ? "JOGO ENCERRADO" : `${ROUNDS[game.roundIndex]?.label} ENCERRADA`}</div>
        <div className="modalTitle">{isGameEnd ? `🏆 ${displayName(ranking[0]?.player, meId)} venceu o jogo!` : winnerMsg}</div>

        {!isGameEnd && (
          <div className="scoreRows">
            {game.players?.map((p, i) => p.type !== "empty" && (
              <div className="scoreRow" key={p.id}>
                <span>{displayName(p, meId)}</span>
                <strong>{roundScores[i] == null ? "·" : `${roundScores[i] === 0 ? "0" : "+" + roundScores[i]} pts`}</strong>
              </div>
            ))}
          </div>
        )}

        {isGameEnd && (
          <div className="rankingRows">
            {ranking.map((r, pos) => (
              <div className={`scoreRow rank${pos === 0 ? " champion" : ""}`} key={r.player.id}>
                <span>{pos === 0 ? "🏆" : `${pos+1}.`} {displayName(r.player, meId)}</span>
                <strong>{r.total} pts</strong>
              </div>
            ))}
          </div>
        )}

        {!isGameEnd && (
          <div className="modalTotals">
            {game.players?.map((p, i) => p.type !== "empty" && (
              <span key={p.id}>{displayName(p, meId)}: <b>{totals[i] ?? 0}</b></span>
            ))}
          </div>
        )}

        {isGameEnd && (
          <div className="modalReady">Prontos para novo jogo: <b>{readyCount}/{readyNeeded}</b></div>
        )}
        <button className="gold full" disabled={isGameEnd && meReady} onClick={onNextRound}>
          {isGameEnd ? (meReady ? "Aguardando jogadores..." : "Novo Jogo") : "→ Próxima Mão"}
        </button>
      </div>
    </div>
  );
}
