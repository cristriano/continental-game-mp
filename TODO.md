# To-do / ideias futuras

## Plano de implementação — APROVADO

O utilizador aprovou o plano de 10 fases. Este ficheiro é o índice operacional;
`IMPLEMENTATION_PLAN.md` contém o backlog completo A1–G8, decisões rejeitadas,
dependências, riscos, referências de código e gates detalhados.

- **Estado:** Fase 0 executada em 2026-12-29 (ver "Fase 0 — execução real" abaixo);
  fases 1–9 por iniciar, à espera do gate e de instrução explícita do utilizador.
- **Documentação:** deixada localmente sem commit/deploy; na nova sessão não a
  misturar com commits da Fase 0 e perguntar se deve ter commit separado.
- **Primeira sessão de implementação:** executou apenas a Fase 0 e apresentou o
  respetivo gate; não avançar para a Fase 1 sem nova instrução explícita.
- **Prompt autónomo:** `NEXT_SESSION_PROMPT.md`.
- **Plano detalhado:** `IMPLEMENTATION_PLAN.md`.
- **Estimativa total:** 35–58 dias de esforço, excluindo aprovações externas;
  reestimar depois da Fase 0.

### Fases e gates

| Fase | Esforço | Scope principal | Gate de saída |
|---|---:|---|---|
| 0 — Fundação | 3–5 dias | F1–F6, caracterização de meld/reorder/addToMeld, E10/E12, baselines e medições | Testes/build/simulações verdes; baseline visual; inventário E2E; 18 checks PWA locais; decisões separadas; reestimativa |
| 1 — Contratos e segurança de base | 5–8 dias | E2/E3/E9, B1–B6/B8, C1/C4, E8 | Testes de payload/reconnect/password verdes; dual-format sem regressões |
| 2 — Deck e turno | 2–4 dias | A3, C6–C8; drawFromDeck único | Exhaustion forçado em todos os caminhos; soak sem loops/deadlocks |
| 3 — Regras centrais | 4–6 dias | A1/A2/A4/A5/A6, C2; A7 só verificação | Teste por regra; simulações, contra e reconnect verdes |
| 4 — Sem cap de 18 | 3–5 dias spike + 3–5 condicionais | A8, validador partilhado, benchmarks e worker thread | Relatório técnico aprovado antes de remover o cap |
| 5 — Bot AI | 3–5 dias | A9–A14, G3, F1 expandido | Matriz Easy/Medium/Hard aprovada; zero jogadas ilegais |
| 6 — Refactoring e CSS | 4–6 dias | E1/E4/E5/E7, D9/D10; drag por último | Drag e pixel diffs controlados; imports sem side effects |
| 7 — D1, UX e spectate | 4–7 dias + aprovações | Nova preview D1; depois D2–D8/D11/D13–D15; D12 só regressão | Variante D1 aprovada; axe/WCAG, spectate, PWA, drag/contra |
| 8 — Memoização e limpeza | 2–3 dias | E11/E6; cleanup de previews | Profiler e regressões verdes; remoções explicitamente aprovadas |
| 9 — Segurança final e release | 2–4 dias | Migrar 12 E2E; depois B7/B9; release completo | Sem `window.__socket` em prod; CORS errado rejeitado; suite verde |

### Fase 0 — execução real (2026-12-29; tudo por commitar, sem deploy)

- Baseline confirmada antes de editar: 56/56 testes do servidor, build do cliente OK.
- Suite final: **168 testes, 168 passed, 0 failed** (56 originais + 112 novos em
  `server/tests/`: F1 botAI, F2 round/scoring/GAME_END, F3 gameSocket + timers,
  F4 roomManager, F5 spectator, F6 simulação/soak com seeds, caracterização de
  meldCards/reorderHand/addToMeld/addToMeldMany/groupIndex, E10 cleanup).
  Build do cliente verde após E12.
- **E10 implementado:** `server/src/cleanup.js` (registo centralizado com
  `startCleanup` idempotente, sem timers duplicados); intervalos module-level de
  `roomManager` (room-sweep) e `gameSocket` (rate-bucket-cleanup) centralizados;
  `server.js` chama `startCleanup()`. Mapas `turnTimers`/`disconnectTimers` por
  sala NÃO tocados (achado separado).
- **E12 implementado:** `client/src/ErrorBoundary.jsx` partilhado, integrado em
  `client/src/main.jsx` (fallback de produção em PT com ação Recarregar; detalhes
  de erro só em DEV; estilos inline). Previews D1/chat não tocadas.
- **PWA: 18/18 checks** contra `vite preview` local (`127.0.0.1:4173`) depois do
  build E12, sem deploy; preview e servidor parado no fim.
- **Baseline visual:** 5 views (360, 390, 740 landscape, 1180, 1280) em
  `D:\Pessoal\tools\browser\shots\fase0-baseline\` via `fase0-baseline-shots.cjs`;
  regressão **D12 `Ver jogo`** verificada E2E (botão na sala em jogo, badge
  "Modo espectador", 0 cartas na mão do espetador).
- **Inventário E2E confirmado:** 72 scripts `.cjs` em `D:\Pessoal\tools\browser`,
  12 com `window.__socket`.
- **Medições registadas:** CSS (game.css 33 292 B/593 linhas; asset build 30,82 kB),
  `sw.js` (1 270 B; cache fixa `continental-static-v1`), mapas de timers (medidos
  com async_hooks: timers armados persistem após reap até disparar e auto-limpam;
  entradas de janelas de bot com `timer=null` persistem indefinidamente — achado
  estático, sem correção).
- **Achado F6-L1 (decisão TOMADA em 2026-12-29):** soak alargado (`F6_SOAK_GAMES=100`) detetou
  **5 livelocks determinísticos em 100 jogos** (~0,7% das rondas): 4 com baralho
  não vazio (ciclos de decisão dos bots, ex. compra grátis de contra seguida de
  descarte da mesma carta em ping-pong) e 1 com baralho esgotado (mãos até 43
  cartas; `buyContra` omite a multa silenciosamente com o baralho vazio).
  Registados como caracterização em `server/tests/simulation.test.js`
  (`KNOWN_LIVELOCK_SEEDS`). **Decisão do utilizador:** registar e tratar nas
  fases planeadas — A3 (Fase 2) para a exaustão do baralho e A11/A14 (Fase 5)
  para o determinismo dos bots, com F6-L1 como evidência e critério de aceite;
  sem antecipação de guarda anti-progresso nem alteração de scope agora.
- Simulações baseline por omissão (12 jogos): 0 deadlocks, conservação de 158
  cartas verificada a cada passo, zero jogadas ilegais.
- Nada foi commitado nem teve deploy durante a execução; a documentação do handoff
  foi preservada e atualizada com este estado real. **Gate aprovado pelo utilizador
  em 2026-12-29** (com F6-L1 registado para as fases planeadas); commits separados
  autorizados (documentação + Fase 0), sem push; Fase 1 na próxima sessão, só com
  instrução explícita.

### Fase 1 — execução real (2026-12-29; gate aprovado, commit `b75ccbf` pushed)

- **E9 implementado:** constantes `PHASE` partilhadas usadas no servidor
  (`gameSocket.js`, `roomManager.js`) e no cliente (`App.jsx`, `NewLobby.jsx`,
  `GameModals.jsx`); zero literais de fase remanescentes; o hook E2E
  `data-phase` mantém o valor cru.
- **B1 implementado:** rate limiting por IP (primeira entrada de
  `X-Forwarded-For`, fallback a `handshake.address`; assunção documentada de
  que a Render sobrescreve o header). **B2 implementado:** limite de
  reconnect por IP (10/min). Thresholds overrideáveis por env
  (`RATE_LIMIT_*_PER_MIN`) para workflows E2E locais — defaults de produção
  inalterados.
- **B3 implementado:** passwords guardados apenas como scrypt `salt:hash`
  (`server/src/security.js`, node:crypto); verificação em tempo constante.
- **B4 implementado:** `seatToken` e `inviteToken` comparados com
  `timingSafeEqual` (`safeEqual`).
- **B5 implementado (servidor + UI):** `rotateInviteToken` + evento socket
  `rotate_invite` (só humanos sentados; token antigo morre imediatamente).
  Trigger na UI na variante **V2 aprovada** (ação «Gerar novo link» no toast
  «Link da sala copiado», com cópia automática do link novo) — ver
  IMPLEMENTATION_PLAN.md 2.8.
- **B6 implementado:** `groupIndex` validado (inteiro >= 0 e < length) ANTES do
  acesso à propriedade, rejeição uniforme "Grupo de destino inválido";
  testes de caracterização da Fase 0 atualizados deliberadamente.
- **B8 implementado:** geração de código de sala com verificação de colisão
  (25 tentativas, erro claro; gerador injetável para testes).
- **C1 implementado:** `server/src/payloads.js` — schemas de shape para ações
  e eventos de sala (regras de jogo continuam no motor).
- **C4 implementado:** bounds em `dealRound` (roundIndex inteiro 0–6; deck
  suficiente), erro `INVALID_ROUND`.
- **E2 implementado (dual-format):** motor emite eventos estruturados com
  `seq` monotónico (`game.events`, cap 50) alongside do log PT intacto;
  `publicGameStateFor` envia `events`; cliente anima por eventos com fallback
  para o parsing legacy do log PT.
- **E3 implementado (dual-format):** `server/src/errors.js` (`GameError` com
  `code`); acks incluem `error` (PT, inalterado) + `code`; cliente usa o code
  com fallback de string legada (reconnect e password).
- **E8 implementado:** IIFE `initialRoomCode` (que escrevia storage em todo
  render) substituída por initializer lazy só-leitura + effect de limpeza
  declarado antes do effect do socket; leituras de storage no JSX
  substituídas por estado (`savedRoomCode`, `seatId`); initializers lazy.
- **Verificação:** suite **188/188** verde; build do cliente OK;
  `flows-test.cjs` OK sem erros; `home-test.cjs` 11/11 (inclui link de
  convite e prompt de password); PWA **18/18** contra preview local; smoke
  visual 5 views + D12 OK. `room-list-test.cjs` tinha 1 check **stale**
  (esperava que salas em jogo saíssem da lista — contradizia a funcionalidade
  aprovada D12; lógica idêntica já em `aae3bcd`, ou seja, pré-existente);
  **corrigido com autorização do utilizador** (ficheiro fora do repo).
- Suite subiu de 168 para **188 testes** (20 novos na Fase 1).

### Trigger B5 V2 — execução real (2026-12-29; commit `3be43b1` pushed, validado em produção)

- Preview temporária com 3 variantes (commit `f7a5e6d`); utilizador aprovou a
  **V2**: ação «Gerar novo link» dentro do toast «Link da sala copiado».
- Cliente apenas: toast `.toast-link` próprio, ação só para humanos sentados,
  `rotate_invite` com auto-cópia do link novo (token do ack); CSS no fim de
  `game.css`; preview removida no mesmo commit.
- **Verificação:** suite 188/188; build OK; E2E `b5-rotate-v2-test.cjs` 15/15
  (token antigo rejeitado, token novo entra sem password); flows e home sem
  regressões; deploy Vercel verificado (novo asset, preview 404).
- Detalhe em `IMPLEMENTATION_PLAN.md` secção 2.8.

### Restrições que não podem ser perdidas

- **Chat G4:** adiado; não implementar. Preview visual apenas em
  https://continental-game-mp.vercel.app/preview-chat.html (commit `41655c9`).
- **D1 desktop:** proposta A, rank + naipe nos dois cantos e pip central.
- **D1 mobile:** a proposta B atual está rejeitada por ter dois naipes sobrepostos
  abaixo do rank. É obrigatório criar nova preview V1/V2/V3 com exatamente um
  indicador por faixa visível e obter aprovação antes de implementar. Preview de
  referência: https://continental-game-mp.vercel.app/preview-d1.html (`aae3bcd`).
- **A8:** não remover a rejeição de 18 cartas antes do spike e gate da Fase 4.
- **B7/B9:** ficam para a Fase 9. Migrar os 12 scripts que usam
  `window.__socket`; confirmar `CLIENT_ORIGIN`; ativar CORS fail-closed no mesmo
  deploy; health checks sem `Origin` continuam permitidos.
- **D11:** nunca permitir claim por cima de lugares humanos ligados ou desligados.
- **D12:** `Ver jogo` na lista do lobby para salas em jogo já existe, incluindo
  password; apenas regressão. Não alargar a salas em lobby sem nova decisão.
- **B6:** grupo inexistente já é rejeitado; na Fase 1 validar inteiro, gama e
  chaves inválidas de `groupIndex`, sem duplicar a verificação existente.
- **E10:** não inclui cleanup de `turnTimers`/`disconnectTimers` por sala; esse
  achado continua separado e não aprovado.
- **E6:** `ContraModal`/popup e `preview.jsx` só são removidos com confirmação
  explícita.
- **A15:** teclado fora de scope; toque e rato apenas.
- Achados não aprovados — timer-map cleanup, SW cache versioning, privacidade da
  room list, performance CSS, zoom/tipografia/`pendingAction` e CI — exigem
  decisão separada; não os adicionar silenciosamente.

### Decisões principais já tomadas

- A1: auto-play abre melds e encaixa nos adversários.
- A2: corrigir a oferta inicial para os bots não a saltarem.
- A3: reshuffle, mantendo o topo do descarte; se faltarem cartas, termina e pontua.
- A4: sair sem descarte final é permitido com melds válidos.
- A5: primeiro Rei de Copas define o inicial; rondas seguintes rodam à direita.
- A6: next round por voto unânime.
- A7: dois jokers; deck atual de 158 cartas; apenas verificar.
- C2: desempate por pontos na ronda 7, quem saiu nessa ronda e vitória partilhada.
- C3/C5: manter `scores: Array(7)` e reset do log por ronda.
- D16–D18 e G1/G2/G5–G8: rejeitados, conforme tabela completa no plano.

## Modo Spectate (observador de jogos) — HISTÓRICO IMPLEMENTADO

> Secção histórica mantida para contexto. O modo espectador base, o layout
> read-only, a proteção de cartas privadas e a entrada D12 `Ver jogo` na lista do
> lobby para salas em jogo já foram implementados; não usar o plano antigo abaixo
> como backlog. Na Fase 7, D12 é apenas regressão. Spectate de salas ainda em
> fase de lobby não está aprovado.

Pedido original do utilizador: botão para ver um jogo a decorrer sem entrar como jogador.

### Abordagem recomendada: socket separado, sem lugar

Novo evento socket `spectate_room` que faz join ao room do socket.io apenas
para receber updates, SEM atribuir lugar. O servidor envia o estado público
(mesma informação que os jogadores veem dos adversários: melds, descarte,
contagem de cartas) — NÃO as cartas na mão de cada jogador.

### O que é preciso

1. **Servidor** (~2h):
   - Evento `spectate_room` em gameSocket.js: socket.join(room) sem addHuman
   - `publicGameStateFor` com flag `spectator: true` — omite viewerSeatId,
     não expõe cartas de nenhum jogador
   - Bloquear ações de sockets sem lugar (validação extra no handler `action`)
   - Opcional: contar spectators por sala e expor na lista

2. **Cliente** (~3h):
   - Botão "Ver jogo" nos cards da lista (salas em jogo)
   - Modo read-only da mesa: mesma UI do jogo mas sem mão, sem botões de ação,
     sem drag & drop. Banner "Modo espectador" no topo.
   - Botão "Sair do spectate" para voltar ao lobby

3. **Decisões pendentes**:
   - Spectators veem as cartas na mão dos jogadores? Recomendação: NÃO —
     apenas informação pública (melds, descarte, contagens).
   - Limite de spectators por sala? Recomendação: sem limite por agora.
   - Spectate de salas com password? Recomendação: exigir password.

### Alternativas rejeitadas
- **Lugar de spectator no engine**: complica turn order, contra queue, scoring.
- **Reutilizar ligação existente**: um socket só pode estar numa sala; forçaria
  sair do jogo actual para espectar outro.

## Toggle de idioma PT-PT / EN-US — ADIADO
Motivo: por agora só há jogadores PT. Retomar quando houver jogadores EN.
O preview de avaliação foi removido; o conteúdo está no commit `37eb1e7`
(`client/public/preview-idioma.html`) e pode ser restaurado daí.

### Inventário do que precisa de tradução (esforço estimado)
- Interface do cliente (~100 textos: homepage, lobby, barra, mesa, botões,
  pop-ups, toasts): ~1–2 h
- Texto do ecrã Regras (longo, precisa de aprovação do utilizador): ~1 h
- Log e erros do servidor: as mensagens são geradas no servidor; para mudarem
  de idioma é preciso refactor — servidor passa a enviar chaves + parâmetros
  e cada cliente renderiza na sua língua: ~3–4 h
- Toggle + persistência (botão PT/EN na barra, localStorage): ~30 min

### Decisões históricas do idioma (L1–L6) — ADIADAS

Estes IDs L1–L6 pertencem apenas a esta secção histórica e não devem ser
confundidos com os IDs D1–D18 do plano aprovado.

- **L1 Âmbito do EN:** (a) só interface, log fica em PT / (b) tudo incluindo
  log e erros / (c) servidor envia PT e EN e cada cliente escolhe.
  Recomendação: **(b)** — único que fica coerente a 100%.
- **L2 Termos do jogo em EN:** Trio → Set, Sequência → Run, monte → deck,
  descarte → discard, mão → round, abrir → open, pegar → draw, multa → penalty.
  Recomendação: aceitar a proposta (ou indicar termos alternativos).
- **L3 Códigos das rondas (TT, TS, SS…):** manter T/S nos dois idiomas
  (em EN Set e Sequence começam ambos por S). Recomendação: manter T/S.
- **L4 Onde vive o toggle:** botão PT/EN na barra de topo (homepage e jogo),
  escolha guardada por dispositivo (localStorage), predefinição PT-PT.
  Recomendação: sim, assim.
- **L5 Idiomas misturados na mesma sala:** cada jogador vê o jogo na SUA
  língua (toggle por dispositivo). Recomendação: confirmar que é o comportamento
  desejado.
- **L6 Quem escreve as traduções EN:** (a) eu redijo e o utilizador aprova antes
  de publicar / (b) o utilizador fornece os textos. Recomendação: (a).

## Apps móveis (iOS / Android) — DECIDIDO (dez/2026)

Fica só a **web app em todas as plataformas** (Windows, Android e iOS via
browser + PWA instalável). A PWA está no ar e validada em produção
(`node /d/Pessoal/tools/browser/pwa-test.cjs [baseUrl]`, 18 checks):
manifest, service worker (só cacheia `/assets/`), ícones e meta tags iOS.

A app Android nativa (APK/Capacitor) foi **removida** por decisão do
utilizador. Todo o trabalho (scaffolding Capacitor, botão back, fixes de
reconexão mobile, nota de como refazer o APK) fica no histórico git:
commits `60d3a55` a `495ee20` e a remoção em `319453a`.
