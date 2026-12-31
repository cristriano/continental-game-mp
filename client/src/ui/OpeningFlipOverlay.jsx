import { useEffect, useRef, useState } from "react";
import { PlayingCard } from "./PlayingCard.jsx";
import { displayName } from "../cardUtils.js";
import { FLIP_TIMING } from "../../../shared/constants.js";
import { prefersReducedMotion } from "../motionUtils.js";

/**
 * OpeningFlipOverlay (A5, Phase 3) — animates the round-0 King-of-Hearts flip
 * that decides the starting player. The server performs the flip atomically
 * inside dealRound and publishes the full sequence as public state
 * (game.openingFlip: { id, cards: [{ card, seatId }], starterSeatId }).
 *
 * Animation (user-approved direction, Phase 3 preview v2): each flipped card
 * FLIES from the deck pile to the zone of the player who received it, lands
 * face-up on the table in front of that player and STAYS there, stacking when
 * the flip cycles through the players more than once, until the King of
 * Hearts lands (highlighted) and the starter is announced. The landed cards
 * then fade out (they returned to the deck server-side) and the round begins.
 *
 * Design constraints:
 * - Fully non-blocking visually (pointer-events: none everywhere): never
 *   intercepts table clicks, so E2E scripts and fast players are unaffected.
 * - Phase 4 bug fix (approved option A): the server GATES the game start on
 *   this animation — while the flip is pending, no bots play, no timers arm
 *   and actions are rejected. When the animation finishes, the overlay calls
 *   onDone(flipId) and App.jsx emits opening_flip_done so the game can start.
 * - Shown once per flip id (ref-guarded) AND only while the server reports
 *   the flip as pending (openingFlipPending): state broadcasts during round 0
 *   do not replay the animation, a new game deals a new flip id and replays,
 *   and a page refresh mid-game does NOT replay (user-reported bug) — a
 *   refresh DURING the flip replays once, covered by the server fallback.
 * - Backward compatible: with an older server (no openingFlip field) it
 *   renders nothing.
 * - Reuses the existing .card-flight CSS/keyframes for the flights.
 */

// Pacing constants live in shared/constants.js (FLIP_TIMING) so the server's
// flip-gate fallback timeout (gameSocket.js) can never drift from the client.
const { LEAD_MS, STEP_MS, FLIGHT_MS, FINAL_MS, FADE_MS } = FLIP_TIMING;
const STACK_CAP = 4;    // max visual offset steps per seat pile

const isKingOfHearts = (card) => card && card.value === "K" && card.suit === "♥";

function centerOf(rect) {
  return rect ? { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 } : null;
}

export function OpeningFlipOverlay({ game, meId, onDone }) {
  const flip = game?.openingFlip || null;
  const flipId = flip?.id || null;
  const [active, setActive] = useState(false);
  const [flights, setFlights] = useState([]);
  const [landed, setLanded] = useState([]);
  const [done, setDone] = useState(false);
  const [fading, setFading] = useState(false);
  const shownRef = useRef(null);
  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;
  const stackRef = useRef({});
  const timersRef = useRef([]);
  const deckRef = useRef(null);
  const resizeCleanupRef = useRef(null);

  useEffect(() => {
    // User-reported bug (F5 mid-game replayed the whole flip): the overlay must
    // exist ONLY while the flip is actually pending on the server. openingFlip
    // stays in the game state forever after round 0, so gating on the flip id
    // alone replays the animation on every remount (page refresh).
    if (!flipId || !flip || !game?.openingFlipPending || shownRef.current === flipId) return;
    shownRef.current = flipId;
    const cards = flip.cards || [];
    const total = cards.length;
    if (!total) return;

    setActive(true);
    setFlights([]);
    setLanded([]);
    setDone(false);
    setFading(false);
    stackRef.current = {};
    const timers = timersRef.current;

    const later = (fn, ms) => { timers.push(setTimeout(fn, ms)); };

    // Let the table layout settle, then resolve the deck and seat targets.
    // User-reported bug: rotating the screen mid-flip deformed the animation —
    // deck/seat targets were captured once in viewport pixels and landed cards
    // keep fixed left/top, so after a rotation everything stayed at stale
    // coordinates (cards scattered/off-screen). Now every target is computed
    // fresh at call time (window dims + live rects) and a debounced
    // resize/orientationchange listener re-lays-out in-flight and landed
    // cards with the new layout.
    later(() => {
      const deckNow = () => {
        const vw = window.innerWidth;
        const deckEl = document.querySelector(".draw-pile .pile-card-wrap") || document.querySelector(".draw-pile");
        return centerOf(deckEl?.getBoundingClientRect()) || { x: vw / 2, y: 90 };
      };

      const seatTarget = (seatId, seatIndex) => {
        const vw = window.innerWidth;
        const vh = window.innerHeight;
        const el = document.querySelector(`[data-player-seat="${seatId}"]`);
        const c = centerOf(el?.getBoundingClientRect());
        if (c) {
          // Land slightly toward the table centre so the card sits "in front
          // of" the player rather than on top of their avatar/plate.
          return { x: c.x + (vw / 2 - c.x) * 0.18, y: c.y + (vh / 2 - c.y) * 0.18 };
        }
        // Fallback (e.g. preview without a mock table): ring around centre.
        const angle = (seatIndex / 4) * Math.PI * 2 - Math.PI / 2;
        return { x: vw / 2 + Math.cos(angle) * Math.min(vw, vh) * 0.3, y: vh / 2 + Math.sin(angle) * Math.min(vw, vh) * 0.3 };
      };

      const seatIndexOf = (seatId) => {
        const idx = (game.players || []).findIndex((p) => p.id === seatId);
        return idx >= 0 ? idx : 0;
      };

      deckRef.current = deckNow();

      // Re-layout on resize/orientationchange (rotate mid-flip): recompute the
      // deck and every target with the new layout. Debounced so the rotation
      // settles first. Registrado ANTES do ramo de movimento reduzido para
      // valer nos dois modos.
      let resizeT = 0;
      const onResize = () => {
        clearTimeout(resizeT);
        resizeT = setTimeout(() => {
          deckRef.current = deckNow();
          const deck = deckRef.current;
          setFlights((f) => f.map((fl) => ({ ...fl, from: deck, to: seatTarget(fl.seatId, seatIndexOf(fl.seatId)) })));
          setLanded((l) => l.map((ld) => {
            const to = seatTarget(ld.seatId, seatIndexOf(ld.seatId));
            return { ...ld, x: to.x, y: to.y };
          }));
        }, 250);
      };
      window.addEventListener("resize", onResize);
      window.addEventListener("orientationchange", onResize);
      resizeCleanupRef.current = () => {
        clearTimeout(resizeT);
        window.removeEventListener("resize", onResize);
        window.removeEventListener("orientationchange", onResize);
      };

      // D6: com «reduzir movimento» ativo não há voos — mostrar o resultado
      // estático por instantes (com o Rei de Copas destacado, se existir) e
      // terminar, para o gate do servidor abrir. Sem movimento algum.
      if (prefersReducedMotion()) {
        const stackBySeat = {};
        setLanded(cards.map((entry, i) => {
          const to = seatTarget(entry.seatId, seatIndexOf(entry.seatId));
          const stack = Math.min(stackBySeat[entry.seatId] || 0, STACK_CAP);
          stackBySeat[entry.seatId] = (stackBySeat[entry.seatId] || 0) + 1;
          return { key: `${flipId}-${i}`, card: entry.card, seatId: entry.seatId, stack, x: to.x, y: to.y };
        }));
        stackRef.current = stackBySeat;
        if (cards.some((e) => isKingOfHearts(e.card))) setDone(true);
        later(() => setFading(true), 1500);
        later(() => {
          setActive(false);
          setFlights([]);
          setLanded([]);
          onDoneRef.current?.(flipId);
        }, 2200);
        return;
      }

      cards.forEach((entry, i) => {
        later(() => {
          const to = seatTarget(entry.seatId, seatIndexOf(entry.seatId));
          const key = `${flipId}-${i}`;
          setFlights((f) => [...f, { key, card: entry.card, seatId: entry.seatId, from: deckRef.current, to }]);
          later(() => {
            setFlights((f) => f.filter((x) => x.key !== key));
            const stack = Math.min(stackRef.current[entry.seatId] || 0, STACK_CAP);
            stackRef.current[entry.seatId] = (stackRef.current[entry.seatId] || 0) + 1;
            // Land on a FRESH target: if the screen rotated between launch and
            // landing, the launch-time `to` is stale.
            const land = seatTarget(entry.seatId, seatIndexOf(entry.seatId));
            setLanded((l) => [...l, { key, card: entry.card, seatId: entry.seatId, stack, x: land.x, y: land.y }]);
            if (isKingOfHearts(entry.card)) setDone(true);
          }, FLIGHT_MS);
        }, LEAD_MS + i * STEP_MS);
      });

      later(() => setFading(true), LEAD_MS + total * STEP_MS + FINAL_MS);
      later(() => {
        setActive(false);
        setFlights([]);
        setLanded([]);
        // A5 flip gate: notify the server the animation finished (App.jsx
        // emits opening_flip_done) so the game can start.
        onDoneRef.current?.(flipId);
      }, LEAD_MS + total * STEP_MS + FINAL_MS + FADE_MS);
    }, 60);

    return () => {
      timers.forEach(clearTimeout);
      timers.length = 0;
      resizeCleanupRef.current?.();
      resizeCleanupRef.current = null;
    };
  }, [flipId]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!flip || !active || !game?.openingFlipPending) return null;

  const starter = (game.players || []).find((p) => p.id === flip.starterSeatId);

  return (
    <>
      <div className={`flip-overlay${fading ? " fading" : ""}`} data-testid="opening-flip-overlay">
        <div className="flip-overlay-title">
          {done ? "Jogador inicial definido" : "A virar cartas para definir o jogador inicial"}
        </div>
        <div className="flip-overlay-caption">
          {done
            ? `Rei de Copas — ${displayName(starter, meId)} começa a mão!`
            // User decision "B" (decide upfront, don't show): no counter —
            // «Carta X de N» leaked the total, i.e. when the King would come.
            : "A sair do baralho, uma a uma, até ao Rei de Copas"}
        </div>
      </div>

      {flights.map((f) => (
        <div
          key={f.key}
          className="card-flight flip"
          style={{
            "--flight-x": `${f.from.x}px`,
            "--flight-y": `${f.from.y}px`,
            "--flight-dx": `${f.to.x - f.from.x}px`,
            "--flight-dy": `${f.to.y - f.from.y}px`,
          }}
        >
          <PlayingCard card={f.card} size="sm" />
        </div>
      ))}

      {landed.map((l) => (
        <div
          key={l.key}
          className={`flip-landed${fading ? " fading" : ""}${isKingOfHearts(l.card) ? " king" : ""}`}
          style={{ left: `${l.x}px`, top: `${l.y}px`, zIndex: 1020 + l.stack }}
          data-flip-seat={l.seatId}
        >
          <div className="flip-landed-inner" style={{ transform: `translate(${l.stack * 9}px, ${l.stack * -5}px)` }}>
            <PlayingCard card={l.card} size="xs" />
          </div>
        </div>
      ))}
    </>
  );
}
