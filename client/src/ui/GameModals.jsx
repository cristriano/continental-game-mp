import { useRef } from "react";
import { ROUNDS, PHASE } from "../../../shared/constants.js";
import { displayName, totalsByPlayer, rankingForGame } from "../cardUtils.js";
import { useDialogA11y } from "../hooks/useDialogA11y.js";

/**
 * Game modals in the rebuild style: round/game end, scoreboard, log panel
 * and confirmations. Logic mirrors the old components; only the
 * presentation (class names) is new.
 */

export function RoundEndModalNew({ game, meId, onNextRound }) {
  // D5: hooks antes do early return (regras de hooks); modal de voto forçado
  // (sem onClose) — focus trap ativo, Escape não fecha.
  const panelRef = useRef(null);
  const open = !!game && [PHASE.ROUND_END, PHASE.GAME_END].includes(game.phase);
  useDialogA11y(panelRef, undefined, open);
  if (!open) return null;
  const roundScores = game.scores?.[game.roundIndex] || [];
  const totals = totalsByPlayer(game);
  const isGameEnd = game.phase === PHASE.GAME_END || game.roundIndex >= ROUNDS.length - 1;
  const winnerMsg = game.log?.[0] || "Mão encerrada.";
  const humanSeats = (game.players || []).filter((p) => p.type === "human");

  // A6 (Phase 3): the next round needs the unanimous vote of every human seat
  // (bots are auto-ready); GAME_END keeps the new-game vote. Both ballots come
  // from game.ready — an older server sends no nextRound ballot, which simply
  // reads as zero votes (backward compatible).
  const ballot = isGameEnd ? (game.ready?.newGame || {}) : (game.ready?.nextRound || {});
  const readyCount = humanSeats.filter((p) => ballot[p.id]).length;
  const readyNeeded = Math.max(1, humanSeats.length);
  const meReady = !!ballot[meId];

  // C2 (Phase 3): at GAME_END prefer the server-authoritative finalRanking
  // (mixed tie-break cascade + shared victory); fall back to the local
  // computation when the server does not send one (older server).
  const serverRanking = Array.isArray(game.finalRanking) && game.finalRanking.length ? game.finalRanking : null;
  const rankingRows = serverRanking
    ? serverRanking.map((r) => ({ key: r.playerId, player: { id: r.playerId, name: r.name }, total: r.total, position: r.position, tied: !!r.tied }))
    : rankingForGame(game).map((r) => ({ key: r.player.id, player: r.player, total: r.total, position: r.position, tied: r.tied }));
  const champions = rankingRows.filter((r) => r.position === 1);
  const title = isGameEnd
    ? (champions.length > 1
        ? `🏆 Vitória partilhada entre ${champions.map((r) => displayName(r.player, meId)).join(" e ")}!`
        : `🏆 ${displayName(champions[0]?.player, meId)} venceu o jogo!`)
    : winnerMsg;

  return (
    <div className="modal-overlay">
      <div className="modal-panel" ref={panelRef} role="dialog" aria-modal="true" aria-label={isGameEnd ? "Jogo encerrado" : "Mão encerrada"}>
        <div className="modal-sub">{isGameEnd ? "JOGO ENCERRADO" : `${ROUNDS[game.roundIndex]?.label} ENCERRADA`}</div>
        <div className="modal-title">{title}</div>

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
            {rankingRows.map((r) => (
              <div className={`score-row ${r.position === 1 ? "champion" : ""}`} key={r.key}>
                <span>{r.position === 1 ? "🏆" : `${r.position}.`} {displayName(r.player, meId)}{r.tied ? " (empate)" : ""}</span>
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

        <div className="modal-ready">
          {isGameEnd ? "Prontos para novo jogo" : "Prontos para a próxima mão"}: <b>{readyCount}/{readyNeeded}</b>
        </div>
        <button className="btn accent full" disabled={meReady} onClick={onNextRound}>
          {meReady ? "A aguardar jogadores..." : (isGameEnd ? "Novo Jogo" : "→ Próxima Mão")}
        </button>
      </div>
    </div>
  );
}

export function ScoreboardModal({ game, meId, onClose }) {
  // D5: hooks antes do early return; Escape fecha e devolve o foco.
  const panelRef = useRef(null);
  const open = !!game;
  useDialogA11y(panelRef, onClose, open);
  if (!open) return null;
  const activeRounds = game.scores || [];
  const players = (game.players || []).filter((p) => p.type !== "empty");
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-panel" ref={panelRef} role="dialog" aria-modal="true" aria-label="Pontuações" onClick={(e) => e.stopPropagation()}>
        <div className="modal-sub">PONTOS</div>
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
  // D5: Escape fecha, focus trap, foco devolvido a quem abriu.
  const panelRef = useRef(null);
  useDialogA11y(panelRef, onClose);
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-panel" ref={panelRef} role="dialog" aria-modal="true" aria-label="Log da rodada" onClick={(e) => e.stopPropagation()}>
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

export function ConfirmLeaveModal({ onCancel, onConfirm }) {
  // D13 (Fase 7): confirmação ao sair a meio do jogo. «Ficar» é a ação
  // primária (foco inicial em pointer:fine; Escape e clique no overlay =
  // cancelar — sempre a direção segura). Só aparece a meio do jogo; no
  // lobby e como espetador o «Sair» sai diretamente.
  const panelRef = useRef(null);
  useDialogA11y(panelRef, onCancel);
  return (
    <div className="modal-overlay" onClick={onCancel}>
      <div
        className="modal-panel"
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label="Sair da sala"
        data-testid="confirm-leave-modal"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-title">Sair da sala?</div>
        <p className="confirm-leave-text">
          Vais sair a meio do jogo. O teu lugar fica reservado durante algum tempo — podes voltar a entrar pelo link da sala ou no botão «Voltar a entrar». Se não voltares, um bot assume o lugar e continua a jogar por ti.
        </p>
        <button className="btn accent full" onClick={onCancel}>Ficar</button>
        <button className="btn ghost full confirm-leave-confirm" onClick={onConfirm}>Sair da sala</button>
      </div>
    </div>
  );
}
