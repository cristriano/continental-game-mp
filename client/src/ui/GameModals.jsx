import { useRef } from "react";
import { ROUNDS, CONTRA_MODE, PHASE } from "../../../shared/constants.js";
import { displayName, totalsByPlayer, rankingForGame } from "../cardUtils.js";
import { PlayingCard } from "./PlayingCard.jsx";
import { useDialogA11y } from "../hooks/useDialogA11y.js";

/**
 * Game modals in the rebuild style: contra decision, round/game end,
 * scoreboard and log panel. Logic mirrors the old components; only the
 * presentation (class names) is new.
 */

export function ContraModal({ card, needsPenalty, blocked, onBuy, onPass }) {
  // Layout: proposta 4 aprovada — título, carta em destaque, multa, botão
  // "Pegar" grande a toda a largura e "Passar" discreto por baixo.
  // D5: decisão forçada (sem onClose) — focus trap ativo, Escape não fecha.
  const panelRef = useRef(null);
  useDialogA11y(panelRef, undefined);
  return (
    <div className="modal-overlay">
      <div className="modal-panel contra-panel" ref={panelRef} role="dialog" aria-modal="true" aria-label="Queres a carta?">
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

export function RulesModal({ onClose }) {
  // D5: Escape fecha, focus trap, foco devolvido a quem abriu.
  const panelRef = useRef(null);
  useDialogA11y(panelRef, onClose);
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-panel rules-panel" ref={panelRef} role="dialog" aria-modal="true" aria-label="Regras do Jogo" onClick={(e) => e.stopPropagation()}>
        <div className="modal-title">Regras do Jogo</div>
        <div className="rules-body" tabIndex={0}>
          <section>
            <h3>Objetivo</h3>
            <p>O jogo tem <b>7 mãos</b>. No final, vence quem tiver <b>menos pontos</b> acumulados.</p>
          </section>
          <section>
            <h3>Baralho</h3>
            <p>Joga-se com <b>3 baralhos + 2 jokers</b> (158 cartas) e 4 jogadores. No início de cada mão são distribuídas as cartas da tabela; uma carta abre o descarte e as restantes ficam no monte.</p>
          </section>
          <section>
            <h3>O teu turno</h3>
            <p>1. <b>Pega</b> uma carta — do monte ou a de topo do descarte.</p>
            <p>2. Podes <b>abrir</b> o contrato da mão e/ou <b>acrescentar</b> cartas a grupos já abertos.</p>
            <p>3. No fim, <b>descarta</b> uma carta (pode ser a que acabaste de pegar) para passar a vez.</p>
            <p>A vez passa para o jogador à tua direita.</p>
          </section>
          <section>
            <h3>Contratos das 7 mãos</h3>
            <table className="rules-table">
              <thead><tr><th>Mão</th><th>Contrato</th><th>Cartas</th></tr></thead>
              <tbody>
                <tr><td>1</td><td>2 Trios</td><td>7</td></tr>
                <tr><td>2</td><td>1 Trio + 1 Sequência</td><td>8</td></tr>
                <tr><td>3</td><td>2 Sequências</td><td>9</td></tr>
                <tr><td>4</td><td>3 Trios</td><td>10</td></tr>
                <tr><td>5</td><td>2 Trios + 1 Sequência</td><td>11</td></tr>
                <tr><td>6</td><td>1 Trio + 2 Sequências</td><td>12</td></tr>
                <tr><td>7</td><td>3 Sequências</td><td>13</td></tr>
              </tbody>
            </table>
            <p><b>Trio</b> = 3 ou mais cartas do mesmo valor. <b>Sequência</b> = 4 ou mais cartas seguidas do mesmo naipe (o Ás pode ser o mais baixo — A-2-3-4 — ou o mais alto — J-Q-K-A). Podes abrir com mais cartas do que o mínimo, desde que formem grupos válidos.</p>
          </section>
          <section>
            <h3>Jokers</h3>
            <p>Os 2 jokers são curingas: substituem qualquer carta num trio ou sequência. Num trio tem de haver pelo menos 1 carta real.</p>
          </section>
          <section>
            <h3>Acrescentar cartas</h3>
            <p>Depois de abrires, no teu turno podes juntar cartas aos teus grupos e aos dos adversários: do mesmo valor num trio, ou a continuar uma sequência do mesmo naipe. Uma sequência completa (13 cartas) não pode ser estendida. Se ficares sem cartas ao abrir, ganhas a mão na hora.</p>
          </section>
          <section>
            <h3>Pegar na carta do descarte</h3>
            {CONTRA_MODE === "tap" ? (
              <>
                <p>Quando um jogador descarta, o próximo decide <b>tocando na carta do descarte</b> (leva-a <b>grátis</b> e depois descarta) ou <b>no baralho</b> (passa a decisão aos seguintes e no fim recebe uma carta do baralho).</p>
                <p>Os seguintes decidem pela ordem: tocam na carta para a levar <b>+ 1 carta de multa</b> do monte (a pilha mostra o aviso «+ multa») ou no botão <b>«Passo»</b> por baixo da pilha. Cada decisão tem <b>10 segundos</b> — quem não tocar passa automaticamente.</p>
              </>
            ) : (
              <p>Quando um jogador descarta, os outros (por ordem) podem <b>pegar essa carta</b> antes de o jogo seguir — aparece o aviso <b>«Queres a carta?»</b>. Se a carta não for do jogador imediatamente anterior a ti, levas também <b>1 carta de multa</b> do monte («+ multa»). Depois de pegares tens de descartar.</p>
            )}
            <p>Quem já abriu só pode pegar <b>sem multa</b> (a carta do jogador imediatamente anterior). No início da mão, se o primeiro jogador pegar do monte em vez do descarte inicial, os outros podem pegar essa carta — sempre com multa.</p>
          </section>
          <section>
            <h3>Pontuação</h3>
            <p>A mão acaba quando um jogador fica sem cartas: esse jogador faz <b>0 pontos</b> e os outros somam as cartas que ficaram na mão — <b>Joker 50</b>, <b>Ás 25</b>, <b>K/Q/J 10</b>, as numéricas valem o número. Joga-se as 7 mãos e vence quem tiver menos pontos no total.</p>
          </section>
          <section>
            <h3>Tempo</h3>
            <p>Cada decisão tem <b>90 segundos</b>. Se o tempo esgotar, o jogo joga por ti: pega do monte, descarta a carta menos útil ou passa sem pegar na carta.</p>
          </section>
        </div>
        <button className="btn full" onClick={onClose}>Fechar</button>
      </div>
    </div>
  );
}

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
