import React, { useLayoutEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { Hand } from "./ui/Hand.jsx";
import { PlayingCard } from "./ui/PlayingCard.jsx";
import "./styles/theme.css";
import "./styles/ui.css";
import "./styles/table.css";
import "./styles/game.css";
import "./styles/preview-d1.css";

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
    description: "Estado inicial real da 7.ª mão. Os três 5 e os dois 8 têm o mesmo número com naipes diferentes; os 10 também ficam sem naipe visível no leque atual.",
    cards: INITIAL_13,
  },
  groups: {
    label: "14 · Pares/Trios",
    title: "Mão 7 — 14 cartas depois de Pares/Trios",
    description: "Exemplo real com a ordenação por grupos. Os 7♥ e 7♦ ficam lado a lado, tal como os 9♥ e 9♦: no estado atual, os dois pares vermelhos são indistinguíveis.",
    cards: makeHand([
      ["7", "♠"], ["7", "♥"], ["7", "♦"], ["4", "♦"], ["4", "♣"], ["9", "♥"], ["9", "♦"],
      ["K", "♠"], ["K", "♥"], ["3", "♠"], ["5", "♣"], ["J", "♠"], ["Q", "♥"], ["A", "♦"],
    ]),
  },
  sequence: {
    label: "14 · Sequência",
    title: "Mão 7 — 14 cartas depois de Sequência",
    description: "A 7.ª mão exige 3 sequências. Os blocos ♥ e ♦ são ambos vermelhos e ficam adjacentes; sem o naipe, a fronteira entre sequências desaparece visualmente.",
    cards: makeHand([
      ["2", "♠"], ["J", "♠"], ["Q", "♠"], ["K", "♠"], ["4", "♥"], ["5", "♥"], ["6", "♥"],
      ["7", "♥"], ["4", "♦"], ["8", "♦"], ["9", "♦"], ["10", "♦"], ["4", "♣"], ["JKR", "★"],
    ]),
  },
  contra: {
    label: "16 · Contras",
    title: "Mão 7 — 16 cartas depois de contras e compra",
    description: "As 13 cartas iniciais receberam 6♠ e 9♥ em contras e depois 7♦ numa compra. Compras com multa acrescem duas cartas sem descarte, por isso mãos desta dimensão são possíveis.",
    cards: makeHand([
      ["A", "♠"], ["2", "♠"], ["3", "♠"], ["5", "♥"], ["5", "♦"], ["5", "♣"], ["8", "♥"],
      ["8", "♦"], ["10", "♠"], ["10", "♥"], ["J", "♦"], ["Q", "♣"], ["K", "♦"],
      ["6", "♠"], ["9", "♥"], ["7", "♦"],
    ]),
  },
};

const VIEWS = [
  { id: "phone360", label: "Telemóvel 360", width: 360 },
  { id: "phone390", label: "Telemóvel 390", width: 390 },
  { id: "landscape", label: "Landscape 740", width: 740 },
  { id: "ipad", label: "iPad 1180", width: 1180 },
  { id: "desktop", label: "Desktop 1280+", width: 1280 },
];

const PROPOSALS = {
  A: {
    title: "Proposta A — Índice de naipe no canto",
    description: "Acrescenta o naipe debaixo do número nos dois cantos, mantendo os tamanhos atuais. É a anatomia tradicional das cartas e uma alteração mínima.",
    tradeoff: "Resolve a identificação na maioria dos casos. Numa faixa extrema de 14 px, o próprio número 10 ainda pode ficar cortado; por isso a B acrescenta um reforço.",
  },
  B: {
    title: "Proposta B — Canto + reforço na faixa visível",
    description: "Inclui tudo da proposta A. Quando a faixa medida é menor que 24 px, o naipe central passa também para a borda esquerda, a meio da carta, sem alterar a geometria do leque.",
    tradeoff: "É a opção mais legível em telemóveis apertados. O naipe a meio da borda é menos tradicional, mas só aparece quando é necessário.",
  },
  C: {
    title: "Proposta C — Pré-visualização da carta selecionada",
    description: "Mantém os cantos atuais e mostra uma carta alargada acima do leque quando selecionas uma carta. Não desloca vizinhas nem altera as contas de arrasto.",
    tradeoff: "Evita reduzir os cantos e não causa problemas de toque, mas só revela uma carta de cada vez; não resolve a leitura de toda a mão de uma vez.",
  },
};

function defaultView() {
  if (window.innerWidth <= 380) return "phone360";
  if (window.innerWidth <= 500) return "phone390";
  if (window.innerWidth <= 900) return "landscape";
  if (window.innerWidth <= 1400) return "ipad";
  return "desktop";
}

function PreviewHand({ cards, mode, selectedId, onSelect, viewId }) {
  const rootRef = useRef(null);
  const [strip, setStrip] = useState(null);

  useLayoutEffect(() => {
    let raf = 0;
    let settleTimer = 0;
    const measureNow = () => {
      const root = rootRef.current;
      if (!root) return;
      const wrappers = [...root.querySelectorAll(".hand-card")];
      wrappers.forEach((wrapper, index) => {
        const suit = cards[index]?.suit || "";
        const face = wrapper.querySelector(".card.face");
        if (face) face.dataset.suit = suit;
        wrapper.querySelectorAll(".corner").forEach((corner) => { corner.dataset.suit = suit; });
      });
      if (wrappers.length > 1) {
        setStrip(Math.round((wrappers[1].offsetLeft - wrappers[0].offsetLeft) * 10) / 10);
      } else {
        setStrip(null);
      }
    };
    const measure = () => {
      cancelAnimationFrame(raf);
      clearTimeout(settleTimer);
      raf = requestAnimationFrame(() => { settleTimer = setTimeout(measureNow, 220); });
    };
    measure();
    const observer = new ResizeObserver(measure);
    if (rootRef.current) observer.observe(rootRef.current);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(settleTimer);
      observer.disconnect();
    };
  }, [cards, mode, viewId]);

  const compact = mode === "B" && strip !== null && strip < 24;
  return (
    <div ref={rootRef} className={`d1-hand-wrap mode-${mode}${compact ? " compact" : ""}`}>
      <div className="d1-strip" data-testid={`strip-${mode}`}>
        Faixa visível medida: {strip === null ? "a medir..." : `${strip} px`}
        {mode === "B" ? (compact ? " · reforço ativo" : " · reforço inativo") : ""}
      </div>
      <Hand
        cards={cards}
        selected={new Set([selectedId])}
        peekedId={selectedId}
        onClickCard={(card) => onSelect(card.id)}
        canInteract={true}
      />
    </div>
  );
}

function D1Preview() {
  const [caseId, setCaseId] = useState("initial");
  const [viewId, setViewId] = useState(defaultView);
  const [proposal, setProposal] = useState("A");
  const [selectedId, setSelectedId] = useState(INITIAL_13[4].id);
  const currentCase = CASES[caseId];
  const view = VIEWS.find((item) => item.id === viewId) || VIEWS[0];
  const selectedCard = currentCase.cards.find((card) => card.id === selectedId) || currentCase.cards[0];
  const proposalInfo = PROPOSALS[proposal];

  const chooseCase = (id) => {
    setCaseId(id);
    setSelectedId(CASES[id].cards[0].id);
  };

  return (
    <main className="d1-preview" data-view={viewId}>
      <header className="d1-header">
        <h1>D1 — Naipe nas cartas</h1>
        <p>Comparação do estado atual com três correções possíveis, usando o <strong>Hand</strong> e o <strong>PlayingCard</strong> reais.</p>
      </header>

      <div className="d1-note">
        <strong>Problema real:</strong> os cantos mostram apenas o número e o naipe só existe no centro. O leque cobre o centro e o canto inferior; em telemóvel, a faixa visível pode descer até 14 px. A cor distingue vermelho de preto, mas não ♥ de ♦ nem ♠ de ♣.
      </div>

      <section className="d1-controls" aria-label="Casos reais">
        <span className="d1-control-label">Caso</span>
        {Object.entries(CASES).map(([id, item]) => (
          <button key={id} type="button" className={caseId === id ? "active" : ""} onClick={() => chooseCase(id)}>{item.label}</button>
        ))}
      </section>
      <section className="d1-controls" aria-label="Tamanho do ecrã">
        <span className="d1-control-label">Ecrã</span>
        {VIEWS.map((item) => (
          <button key={item.id} type="button" className={viewId === item.id ? "active" : ""} onClick={() => setViewId(item.id)}>{item.label}</button>
        ))}
      </section>
      <section className="d1-controls" aria-label="Proposta">
        <span className="d1-control-label">Proposta</span>
        {Object.keys(PROPOSALS).map((id) => (
          <button key={id} type="button" className={proposal === id ? "active" : ""} onClick={() => setProposal(id)}>{id}</button>
        ))}
      </section>

      <div className="d1-case-description">
        <strong>{currentCase.title}</strong>
        <p>{currentCase.description}</p>
        <span>Toca numa carta para sincronizar a seleção nas duas mãos. Na proposta C, a carta selecionada aparece ampliada.</span>
      </div>

      <div className="d1-frame-scroll">
        <div className="d1-frame" style={{ width: view.width }}>
          <section className="d1-panel">
            <h2>Atual — apenas o número no canto</h2>
            <p>O naipe central fica coberto pelas cartas seguintes. A seleção apenas levanta a carta na vertical.</p>
            <PreviewHand cards={currentCase.cards} mode="current" selectedId={selectedCard.id} onSelect={setSelectedId} viewId={viewId} />
          </section>
          <section className="d1-panel d1-proposed">
            <h2>{proposalInfo.title}</h2>
            <p>{proposalInfo.description}</p>
            {proposal === "C" && (
              <div className="d1-peek">
                <PlayingCard card={selectedCard} size="lg" />
                <div><strong>Carta selecionada</strong><span>{selectedCard.isJoker ? "Joker" : `${selectedCard.value} ${selectedCard.suit}`}</span></div>
              </div>
            )}
            <PreviewHand cards={currentCase.cards} mode={proposal} selectedId={selectedCard.id} onSelect={setSelectedId} viewId={viewId} />
            <p className="d1-tradeoff"><strong>Limitação:</strong> {proposalInfo.tradeoff}</p>
          </section>
        </div>
      </div>

      <section className="d1-proposal-grid">
        {Object.entries(PROPOSALS).map(([id, item]) => (
          <article key={id} className={proposal === id ? "active" : ""}>
            <h3>{item.title}</h3>
            <p>{item.description}</p>
            <p><strong>Compromisso:</strong> {item.tradeoff}</p>
          </article>
        ))}
      </section>

      <section className="d1-recommendation">
        <strong>Recomendação:</strong> usar A como base para todas as cartas. Se quiseres o máximo de legibilidade em telemóvel, a escolha é B. C pode ser um complemento, mas não substitui A ou B porque só mostra uma carta de cada vez.
      </section>
      <p className="d1-footer">Preview temporária: as propostas são aplicadas apenas nesta página. O jogo principal e os componentes de produção não foram alterados.</p>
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
