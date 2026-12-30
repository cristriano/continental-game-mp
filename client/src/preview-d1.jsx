import React, { useLayoutEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { Hand } from "./ui/Hand.jsx";
import { PlayingCard } from "./ui/PlayingCard.jsx";
import "./styles/theme.css";
import "./styles/ui.css";
import "./styles/table.css";
import "./styles/game.css";
import "./styles/preview-d1.css";

// Preview temporária D1 (Fase 7) — variantes mobile V1/V2/V3 com seletor.
// NÃO é código de produção: as regras de variante vivem em preview-d1.css,
// scopadas a .d1-preview, e usam as MESMAS media queries dos tiers de
// telemóvel da produção (portrait <=480px / landscape altura <=500px).
// Fora desses tiers vê-se a proposta A aprovada (rank + naipe nos dois
// cantos + pip central). O PlayingCard/Hand reais são usados sem alterações.

const makeHand = (entries) => entries.map(([value, suit], index) => ({
  id: `${value}${suit}-${index}`,
  value,
  suit,
  isJoker: value === "JKR",
}));

const INITIAL_13 = makeHand([
  ["A", "♠"], ["2", "♠"], ["3", "♠"], ["5", "♥"], ["5", "♦"], ["5", "♣"],
  ["8", "♥"], ["8", "♦"], ["10", "♠"], ["10", "♥"], ["J", "♦"], ["Q", "♣"], ["K", "♦"],
]);

const CASES = {
  initial: {
    label: "13 · distribuição",
    title: "Mão 7 — 13 cartas na distribuição inicial",
    cards: INITIAL_13,
  },
  groups: {
    label: "14 · Pares/Trios",
    title: "Mão 7 — 14 cartas depois de Pares/Trios",
    cards: makeHand([
      ["7", "♠"], ["7", "♥"], ["7", "♦"], ["4", "♦"], ["4", "♣"], ["9", "♥"], ["9", "♦"],
      ["K", "♠"], ["K", "♥"], ["3", "♠"], ["5", "♣"], ["J", "♠"], ["Q", "♥"], ["A", "♦"],
    ]),
  },
  sequence: {
    label: "14 · Sequência",
    title: "Mão 7 — 14 cartas depois de Sequência",
    cards: makeHand([
      ["2", "♠"], ["J", "♠"], ["Q", "♠"], ["K", "♠"], ["4", "♥"], ["5", "♥"], ["6", "♥"],
      ["7", "♥"], ["4", "♦"], ["8", "♦"], ["9", "♦"], ["10", "♦"], ["4", "♣"], ["JKR", "★"],
    ]),
  },
  contra: {
    label: "16 · Contras",
    title: "Mão 7 — 16 cartas depois de contras e compra",
    cards: makeHand([
      ["A", "♠"], ["2", "♠"], ["3", "♠"], ["5", "♥"], ["5", "♦"], ["5", "♣"], ["8", "♥"],
      ["8", "♦"], ["10", "♠"], ["10", "♥"], ["J", "♦"], ["Q", "♣"], ["K", "♦"],
      ["6", "♠"], ["9", "♥"], ["7", "♦"],
    ]),
  },
};

const RANK10 = { id: "10♥-rank10", value: "10", suit: "♥", isJoker: false };

const MODES = {
  atual: {
    label: "Atual",
    title: "Atual — só o número no canto",
    description: "A face de produção hoje: o canto mostra apenas o rank e o naipe só existe no pip central, que o leque cobre. Serve de comparação.",
  },
  V1: {
    label: "V1",
    title: "V1 — índice no canto superior (com pip central mantido)",
    description: "No telemóvel: rank + naipe empilhados no canto superior esquerdo, canto inferior só com o rank e pip central MANTIDO, como no desktop big. No leque o pip fica coberto pelas cartas seguintes — exatamente um indicador de naipe por faixa visível.",
  },
  V2: {
    label: "V2",
    title: "V2 — rail de 14 px na borda esquerda",
    description: "No telemóvel: sem naipe nos cantos (o rank mantém-se no canto, na posição normal); uma faixa vertical de 14 px na borda esquerda, com um tom da cor do naipe, leva o naipe a meio da altura. Pip central escondido.",
  },
  V3: {
    label: "V3",
    title: "V3 — índice no canto inferior esquerdo",
    description: "No telemóvel: rank + naipe no canto inferior esquerdo; o canto superior fica só com o rank e o pip central é escondido. Com a rotação do leque, o canto inferior mantém-se visível quando o superior é coberto pela carta vizinha.",
  },
};

function tierLabel() {
  // Espelha EXATAMENTE as media queries das variantes em preview-d1.css.
  if (window.matchMedia("(orientation: portrait) and (max-width: 480px)").matches) return "telemóvel portrait (variante ativa)";
  if (window.matchMedia("(orientation: landscape) and (max-height: 500px)").matches) return "telemóvel landscape (variante ativa)";
  const w = window.innerWidth;
  const h = window.innerHeight;
  const portrait = h >= w;
  if (w >= 1400) return "desktop big — proposta A";
  if (w >= 1000) return "tablet/desktop — proposta A";
  if (portrait && w >= 601 && w <= 999) return "tablet portrait D9 — proposta A";
  return "fora dos tiers de telemóvel — proposta A em todos os modos";
}

// Isolated card whose face/corners get data-suit for the preview CSS
// (production PlayingCard does not render the suit in the corners; the
// real implementation will render real elements — this is preview-only).
function SuitedCard({ card }) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const face = el.querySelector(".card.face");
    if (face) {
      face.dataset.suit = card.suit;
      face.querySelectorAll(".corner").forEach((c) => { c.dataset.suit = card.suit; });
    }
  }, [card]);
  return (
    <span ref={ref} style={{ display: "inline-flex" }}>
      <PlayingCard card={card} size="md" />
    </span>
  );
}

function D1Preview() {
  const [mode, setMode] = useState("V1");
  const [caseId, setCaseId] = useState("initial");
  const [selectedId, setSelectedId] = useState(null);
  const [forceMobile, setForceMobile] = useState(false);
  const [info, setInfo] = useState({ w: 0, h: 0, tier: "", strip: null });
  const handZoneRef = useRef(null);
  const currentCase = CASES[caseId];
  const cards = currentCase.cards;

  // Set data-suit on the real Hand DOM + measure the visible fan strip and
  // the active tier. Re-runs on case/mode change and on resize/rotation
  // (settled, like Hand.jsx does, so iOS intermediate sizes don't mislead).
  useLayoutEffect(() => {
    let raf = 0;
    let settleTimer = 0;
    const measureNow = () => {
      const root = handZoneRef.current;
      if (root) {
        const wrappers = [...root.querySelectorAll(".hand-card")];
        wrappers.forEach((wrapper, index) => {
          const suit = cards[index]?.suit || "";
          const face = wrapper.querySelector(".card.face");
          if (face) face.dataset.suit = suit;
          wrapper.querySelectorAll(".corner").forEach((corner) => { corner.dataset.suit = suit; });
        });
        const strip = wrappers.length > 1
          ? Math.round((wrappers[1].offsetLeft - wrappers[0].offsetLeft) * 10) / 10
          : null;
        setInfo((prev) => ({
          w: window.innerWidth,
          h: window.innerHeight,
          tier: tierLabel(),
          strip: strip === null ? prev.strip : strip,
        }));
      } else {
        setInfo((prev) => ({ ...prev, w: window.innerWidth, h: window.innerHeight, tier: tierLabel() }));
      }
    };
    const measure = () => {
      cancelAnimationFrame(raf);
      clearTimeout(settleTimer);
      raf = requestAnimationFrame(() => { settleTimer = setTimeout(measureNow, 220); });
    };
    measure();
    const observer = new ResizeObserver(measure);
    if (handZoneRef.current) observer.observe(handZoneRef.current);
    window.addEventListener("resize", measure);
    window.addEventListener("orientationchange", measure);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(settleTimer);
      observer.disconnect();
      window.removeEventListener("resize", measure);
      window.removeEventListener("orientationchange", measure);
    };
  }, [cards, mode, caseId, forceMobile]);

  const mid = cards[Math.floor(cards.length / 2)];

  return (
    <main className={`d1-preview mode-${mode}${forceMobile ? " force-mobile" : ""}`}>
      <header className="d1-header">
        <h1>D1 — Naipe nas cartas: variantes mobile V1/V2/V3</h1>
        <p>
          Escolhe a variante e o caso real, e toca nas cartas do leque.
          Nos tiers de telemóvel (portrait até 480 px, landscape até 500 px de altura)
          aplica-se a variante; em tablet/desktop vê-se a proposta A aprobada
          (rank + naipe nos dois cantos + pip central) — nesse caso os modos
          V1/V2/V3 ficam iguais entre si. Se o teu ecrã estiver fora desses
          tiers, ativa «Forçar variante mobile» para veres as variantes.
          Exatamente um indicador de naipe por faixa visível.
        </p>
      </header>

      <section className="d1-controls" aria-label="Variante">
        <span className="d1-control-label">Variante</span>
        {Object.entries(MODES).map(([id, m]) => (
          <button key={id} type="button" className={mode === id ? "active" : ""} onClick={() => setMode(id)}>{m.label}</button>
        ))}
      </section>
      <section className="d1-controls" aria-label="Caso real">
        <span className="d1-control-label">Caso</span>
        {Object.entries(CASES).map(([id, c]) => (
          <button key={id} type="button" className={caseId === id ? "active" : ""} onClick={() => { setCaseId(id); setSelectedId(null); }}>{c.label}</button>
        ))}
      </section>
      <label className="d1-force">
        <input type="checkbox" checked={forceMobile} onChange={(e) => setForceMobile(e.target.checked)} />
        Forçar variante mobile neste ecrã (preview apenas; a produção usa sempre as media queries)
      </label>

      <p className="d1-readout">
        Ecrã {info.w}×{info.h} · {info.tier}{forceMobile ? " · VARIANTE FORÇADA" : ""} · faixa visível medida: {info.strip === null ? "a medir…" : `${info.strip} px`}
      </p>

      <section className="d1-panel">
        <h2>{MODES[mode].title}</h2>
        <p>{MODES[mode].description}</p>
        <p className="d1-case-title">{currentCase.title}</p>
        <div className="d1-hand-zone" ref={handZoneRef}>
          <Hand
            cards={cards}
            selected={new Set(selectedId ? [selectedId] : [])}
            peekedId={null}
            onClickCard={(card) => setSelectedId(selectedId === card.id ? null : card.id)}
            canInteract={true}
          />
        </div>
        <p className="d1-hint">Toca numa carta para a selecionar (levanta-a). Roda o telemóvel ou redimensiona a janela para testar a rotação e o threshold entre tiers.</p>
      </section>

      <section className="d1-panel">
        <h2>Cartas isoladas — primeira, do meio, última e rank 10</h2>
        <p>A face completa da variante, sem o leque por cima.</p>
        <div className="d1-isolated">
          <figure><SuitedCard card={cards[0]} /><figcaption>primeira</figcaption></figure>
          <figure><SuitedCard card={mid} /><figcaption>do meio</figcaption></figure>
          <figure><SuitedCard card={cards[cards.length - 1]} /><figcaption>última</figcaption></figure>
          <figure><SuitedCard card={RANK10} /><figcaption>rank 10 (10♥)</figcaption></figure>
        </div>
      </section>

      <p className="d1-footer">Preview temporária — as variantes existem só nesta página; o jogo em produção não foi alterado.</p>
    </main>
  );
}

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }
  static getDerivedStateFromError(error) {
    return { error };
  }
  componentDidCatch(error, info) {
    console.error("Preview error:", error, info);
  }
  render() {
    if (this.state.error) {
      return <pre className="d1-error">{String(this.state.error?.stack || this.state.error)}</pre>;
    }
    return this.props.children;
  }
}

createRoot(document.getElementById("root")).render(
  <ErrorBoundary>
    <D1Preview />
  </ErrorBoundary>
);
