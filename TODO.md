# To-do / ideias futuras

> **Estado atual — proposta da Fase 10, 2027-01-01 (prevalece sobre os
> snapshots abaixo):** a Fase 9 está encerrada e publicada em
> `cb790e5d056f2664edc6269f9316e92be581f5b3`. Foi preparada localmente a
> proposta `FASE10_PLAN.md`, com F10.0 obrigatório e F10.1–F10.11 condicionais
> a aprovação expressa por lote; `NEXT_SESSION_PROMPT.md` contém agora o prompt
> autónomo dessa proposta. **Não foi iniciada qualquer implementação e não foi
> feito commit, push, deploy ou alteração de ambiente nesta preparação.** No
> início, HEAD e `origin/main` estavam em `cb790e5`, com ahead = 0; estes
> documentos ficam localmente modificados até autorização, por isso confirmar
> sempre o estado Git atual. Os registos abaixo são históricos.

> **Snapshot histórico T11 — release de código publicada e validada, 2027-01-01
> (registo histórico; superado pela nota da Fase 10 acima):** Q16 A autorizou o push dos seis
> commits `f08dff5`, `6079883` (B7), `535582b` (B9), `fc62fa9`, `940252e` e
> `edad235`; o push `29a9177..edad235` terminou com sucesso nesse release de
> código. Produção serve
> `index-CjwTsvy-.js` + `index-PNEeg89d.css`, sem `__socket`; o runtime confirmou
> `typeof window.__socket === "undefined"` com a app online, Socket.IO real OK,
> PWA 20/20 e CORS HTTP/polling/WebSocket verde (`POST_PUSH_CORS: ALL OK`).
> Às 2027-01-01T21:35:28Z, `/health` devolveu 200 e `/api/rooms`
> `{"rooms":[]}`; o agente não criou salas, bots ou jogos em produção.
> O utilizador concluiu o checklist manual 1–4, incluindo
> `window.__socket === undefined` a devolver `true` e a confirmação de que a app
> continua funcional. **Decisões documentais:** Q17 A criou `53233ac` localmente;
> Q18 B encerrou inicialmente T11 sem push; Q19 A autorizou depois um commit
> corretor e a publicação de `53233ac` em conjunto com este commit. Antes do
> commit corretor, HEAD era `53233ac88dc0789aa8f3d20916fedd7530924831` e
> `origin/main` estava em
> `edad235e981999ee42c0a5ae4857f7cadd9b2b3a`, com ahead = 1. O intervalo
> autorizado por Q19 A contém dois commits: `53233ac` e este corretor; antes do
> push, ahead = 2; depois, deve ser 0, confirmado com Git.
> O push autorizado por Q19 A exige preflight fresco de Git/remote e `/api/rooms`;
> o hash final e as provas pós-deploy devem ser verificados e registados na
> sessão/Paseo, não presumidos neste texto. A Fase 9 permanece encerrada, sem
> novo scope de código.
> A evidência do código está no Lote 17 e as decisões documentais no Lote 18 de
> `FASE9_E2E_MATRIX.md`; as limitações aceites e os itens diferidos continuam
> fora do scope. Os registos históricos
> abaixo preservam o estado da respetiva data.

> **Snapshot histórico — correção Q15 A, 2027-01-01 (pré-push; superado pela
> nota atual acima):** o utilizador confirmou `NODE_ENV=production` na Render e
> `VITE_SERVER_URL=https://continental-game-mp.onrender.com` na Vercel,
> preservando `CLIENT_ORIGIN=https://continental-game-mp.vercel.app,https://localhost,capacitor://localhost`.
> Neste estado local, `origin/main..HEAD` contém **seis commits**: `f08dff5`
> (documentação anterior), `6079883` (B7), `535582b` (B9), `fc62fa9` (matriz),
> `940252e` (documentação) e o commit de correção Q15 A que contém esta nota.
> **Não houve push/deploy**; na última sonda read-only, produção continuava
> pré-B7/B9 e `/api/rooms` estava vazio. T11 aguarda autorização explícita para
> push/deploy, seguida de validação read-only, rollback se necessário e
> checklist manual. Confirmar com `git rev-list --count origin/main..HEAD`
> imediatamente antes do push. Referências abaixo a HEAD `f08dff5`, «por
> commitar», «sem NODE_ENV», «VITE_SERVER_URL por confirmar», «matriz por
> validar», «sem commits» ou ao prompt da Fase 8 como atual são snapshots
> históricos, não o estado deste commit.

## Plano original das fases 0–9 — APROVADO

O utilizador aprovou o plano original de 10 fases (0–9). A Fase 10 é uma proposta
separada, ainda não aprovada. Este ficheiro é o índice operacional;
`IMPLEMENTATION_PLAN.md` contém o backlog completo A1–G8, decisões rejeitadas,
dependências, riscos, referências de código e gates detalhados.

- **Estado histórico da Fase 9 (2027-01-01, pós-release):** **Fases 0–8 e código da Fase 9
  publicados** até `edad235` por Q16 A; o estado Git documental mais recente deve
  ser confirmado com Git. T01–T10, as validações automatizadas pós-deploy
  e o checklist manual 1–4 estão concluídos. Q18 B encerrou T11; Q19 A autorizou
  depois a publicação documental em tarefa separada, sem novas alterações de
  código ou env.
  Última verificação local: **327/327** testes, build de **78 módulos**, soak
  **7/7** (100 jogos/700 rondas/110 046 passos/0 stalls), PWA **20/20**, 20
  migrados + 19 Dev executados e jogo de quatro clientes **2/2** até `GAME_END`.
  Produção pós-deploy: `index-CjwTsvy-.js` sem `__socket`, runtime `undefined`
  com app online, CORS B9 verde e PWA 20/20. Às 2027-01-01T21:35:28Z, `/health`
  devolveu 200 e `/api/rooms` `{"rooms":[]}`; o agente não criou salas/bots/jogos.
- **Decisões residuais:** Q3/Q6/Q7 mantêm as limitações já registadas; **Q11 A**
  aceita o flake pré-existente do double-click e **Q12 A** aceita os diffs
  visuais documentados como nonce/limitação não bloqueante. Guards e asserções
  intactas; detalhe e logs nos Lotes 16–17 de `FASE9_E2E_MATRIX.md`.
- **Documentação:** Q15 A foi publicada em `edad235`; Q17 A criou `53233ac`
  localmente e Q18 B encerrou sem push. Q19 A autorizou um commit corretor e a
  publicação de ambos, separados do código. Não misturar documentação com
  implementação nem com os três PDFs untracked.
- **Prompt autónomo:** `NEXT_SESSION_PROMPT.md` contém agora a proposta da Fase 10,
  começando apenas por F10.0 (triagem e baseline). F10.1–F10.11 exigem aprovação
  expressa por lote depois do relatório; o prompt não autoriza implementação global,
  commit, push, deploy ou alterações de ambiente. A missão da Fase 9 fica no
  histórico Git e em `FASE9_E2E_MATRIX.md`.
- **Transição de fases (regra do utilizador, 2026-12-29):** fases SEMPRE em
  sessões diferentes; ao terminar uma fase e o utilizador mandar avançar,
  prepara-se o prompt da fase seguinte (`NEXT_SESSION_PROMPT.md`, commit de docs
  separado) em vez de implementar na mesma sessão.
- **Plano detalhado:** `FASE10_PLAN.md` para a proposta atual;
  `IMPLEMENTATION_PLAN.md`, especialmente §§2.14–2.15, 6 e 12, para o histórico
  e o resumo da Fase 10; evidência da Fase 9 nos Lotes 17–18 da matriz.
- **Estimativa:** a reestimativa **6–12 dias úteis** confirmada em Q2 A mantém-se
  como registo de planeamento, não como promessa de calendário. A execução de T11
  está concluída; Q18 B encerrou a fase e Q19 A autorizou a publicação documental em
  tarefa separada, sem nova estimativa inventada.
- **Nota de leitura:** as secções históricas preservam o estado à data de cada fase.
  Para a proposta da Fase 10 prevalecem este topo, `FASE10_PLAN.md` e
  `NEXT_SESSION_PROMPT.md`; para a Fase 9 publicada, os Lotes 14–18 de
  `FASE9_E2E_MATRIX.md`. Os IDs Q têm séries colidentes; ver o aviso na tabela
  histórica abaixo.

### Fase 9 — execução e release (histórico)

- **Matriz e migrações:** matriz validada (Q1 A), backup externo com 150/150
  hashes, 20/20 scripts migrados, 4 limpezas popup e 19 Dev revalidados. Inventário
  final: 146 `.cjs` + 4 `.mjs`; 22 handles restantes = 19 Dev + 3 A0; 146/146
  `node --check`.
- **B7 publicada:** `window.__socket` só com `import.meta.env.DEV`; build local e
  asset de produção sem `__socket`. Produção serve `index-CjwTsvy-.js`; runtime
  automatizado e consola manual confirmaram `undefined` com a app funcional.
- **B9 publicada:** `server/src/cors.js` + wiring HTTP/polling/WebSocket, 403 limpo
  e fail-closed; 25 testes novos. Suite final: **327/327, 0 fail**. Pós-deploy,
  origem negada HTTP 403, polling 403 e WebSocket 400 `Forbidden`; origins
  permitidas e ligações reais passaram.
- **Regressões:** build 78 módulos; soak 7/7; PWA 20/20 local e pós-deploy;
  flows/home/room-list/AFK/dificuldade/contra 650 ms/drag/ghost/D12/flip gate
  ativo executados. Quatro clientes Socket.IO reais completaram **2/2** jogos de
  sete rondas com `GAME_END`, ranking e zero `INVALID_ORDER`.
- **Release de código:** Q16 A publicou os seis commits até `edad235`. As provas
  e logs pós-deploy estão no Lote 17 e as decisões documentais no Lote 18 de
  `FASE9_E2E_MATRIX.md`; confirmar o HEAD e o `origin/main` atuais com Git.
- **Checklist manual:** pontos 1–4 concluídos pelo utilizador, incluindo
  desktop/PWA mobile, reconnect/rotação, quatro humanos e consola de produção;
  confirmou que a app continua funcional.
- **Decisões e limites:** Q11 A/Q12 A e as limitações Q3/Q6/Q7 ficam documentadas,
  sem guards removidas. Nenhum rollback foi executado. Q18 B encerrou T11; Q19 A
  autorizou depois a publicação documental em tarefa separada, sem novo scope de
  código.
- **Processos e produção:** servidores locais parados no fim; portas
  3001/5173/4173 sem listener. As sondas de produção foram read-only; às
  2027-01-01T21:35:28Z, `/api/rooms` estava vazio e o agente não criou salas/bots/
  jogos. Repetir a leitura antes de qualquer novo push.

### Fase 10 — proposta de tratamento de pendências (local, 2027-01-01)

> **Estado:** proposta não validada nem iniciada. O detalhe está em `FASE10_PLAN.md` e o prompt autónomo em `NEXT_SESSION_PROMPT.md`. Não há autorização de implementação global, commit, push, deploy ou alterações de ambiente.

| Lote | Trabalho proposto | Condição de avanço |
|---|---|---|
| F10.0 | Triagem, reprodução e baseline | Primeiro; investigação e testes locais sem correção de código |
| F10.1 | `inviteToken` (achado novo por confirmar), WebSocket RST e `Permissions-Policy` | Triagem e aprovação expressa por subitem |
| F10.2 | Timers, room-sweep e imports | Inventário e semântica aprovados antes de editar |
| F10.3 | Sair + reload versus reconnect | Reprodução local e decisão de produto |
| F10.4 | Scripts E2E stale, multiroom, `drag-anim` TEST 2 e double-click | Backup e alvos aprovados; multiroom depois de F10.3; A0 continua arquivado |
| F10.5 | `verify-portrait`, `hand-card×hand-timer`, `repro-melds-overlap`, rank, banner, Passo, zoom/tipografia/`pendingAction` | Reprodução e preview aprovada |
| F10.6 | Versionamento/atualização do SW | Decisão própria; não reabre D8/offline |
| F10.7 | Privacidade da room list | Decisão de produto; preserva D12/password |
| F10.8 | Performance CSS e E11 | Medição, props estáveis e profiler antes/depois |
| F10.9 | CI | Opcional e por decidir |
| F10.10 | Previews e E6 | Inventário e aprovação por alvo; 200/404 só em produção; confirmar `preview-dificuldade.html` |
| F10.11 | Chat G4 | Desenho, decisões de produto e preview aprovados antes de implementação |

Ordem recomendada: `F10.0 → F10.1/F10.2/F10.3 → F10.4 → F10.5 → F10.6–F10.11 independentes`.

Ficam fora do núcleo: flip A/A2, expansão D12, reativação dos 41 A0, toggle PT-PT/EN-US e itens rejeitados/cancelados/revertidos. O chat G4 está incluído como F10.11, lote separado e condicional. Qualquer um destes temas exige decisão e scope próprios. Sem nova estimativa de calendário antes de F10.0, do desenho de F10.11 e dos pilotos; a Fase 9 tem dois registos distintos: **6–12 dias úteis** (confirmado em Q2 A) e **8–16 dias úteis** (reestimativa pós-matriz Q22 A, pendente de confirmação nos pilotos); nenhum deles estima a Fase 10.

### Decisões de scope da Fase 9 — registo histórico de planeamento (2027-01-01)

As respostas Q7–Q24 validaram a direção do scope. **O texto e a tabela abaixo
preservam o estado de planeamento**: foram superados pela execução registada na
secção anterior e nos Lotes 1–18 da matriz. Expressões como «ainda não feita» ou
«aguarda validação» nesta tabela são históricas, não o estado atual.

**Aviso de colisão de IDs:** esta tabela é a série de planeamento (Q7 A = B7;
Q16 A = matriz; Q17 A = `.onevent`; Q18 B = origem presumida; Q19 A = B9/WebSocket).
As notas de execução/publicação usam outros significados (Q16 A = push de código;
Q17 A = commit `53233ac`; Q18 B = fecho de T11; Q19 A = publicação documental), e
Q6/Q7 também identificam limitações na matriz. Citar sempre série + Lote + data/commit;
um Qn isolado não é autorização. Na proposta da Fase 10 usar descritor + Lote.

| Resposta | Decisão registada | Estado / limite |
|---|---|---|
| Q7 A | B7 estrito com `import.meta.env.DEV`, sem opt-in ou global substituto; testes com handle em `vite dev`. | Scope validado; alteração ainda não feita. |
| Q13 A | Produção apenas read-only: assets, health, CORS, PWA e ligação Socket.IO, sem criar salas. | Testes funcionais ficam locais e manuais; nova autorização necessária para salas em produção. |
| Q16 A | Preparar a matriz dos 42 scripts e propor a disposição de cada um dos 27 históricos. | Matriz criada em `FASE9_E2E_MATRIX.md`; **aguarda validação antes de qualquer migração**. |
| Q17 A | Injeção `.onevent` apenas em `vite dev`; produção usa UI/DOM ou cliente Socket.IO próprio. | Scope validado; captures e testes ainda por migrar. |
| Q18 B | Registar apenas `https://continental-game-mp.vercel.app` como origem presumida, assumir ausência de domínio próprio e pedir confirmação final antes do deploy. | Não confirma os valores reais de `NODE_ENV`/`CLIENT_ORIGIN` na Render. |
| Q19 A | B9 cobre WebSocket: avaliar `allowRequest` e, se necessário, `io.use` com a mesma allowlist; testes HTTP, polling e WebSocket. | Scope validado; implementação e testes ainda por fazer. |
| Q20 A | Resposta 403 limpa, extração de `corsOrigin` para módulo testável e criação de `cors.test.js`. | Scope validado; refactor e testes ainda por fazer. |
| Q21 A | Abordagem A/A2 do flip fora da Fase 9, em sessão própria quando agendada. | Não incluir no prompt da Fase 9. |
| Q22 A | Release env-primeiro, rollback Vercel/Render/env documentado e reestimativa depois da matriz. | Proposta inicial de 8–16 dias úteis; confirmar nos pilotos e na validação. |
| Q23 A | Manter as exclusões expressas fora da Fase 9, salvo exceção expressa. | Chat, D4/D8/SW, room-sweep/timers, D12, privacidade, CSS, zoom/tipografia/`pendingAction` e CI fora. |
| Q24 A | Commit local separado apenas dos seis Markdown, sem PDFs, push ou deploy. | Autorização limitada ao commit `f08dff5`; alterações posteriores têm commits próprios. |

### Fases e gates

| Fase | Esforço | Scope principal | Gate de saída |
|---|---:|---|---|
| 0 — Fundação | 3–5 dias | F1–F6, caracterização de meld/reorder/addToMeld, E10/E12, baselines e medições | Testes/build/simulações verdes; baseline visual; inventário E2E; 18 checks PWA locais; decisões separadas; reestimativa |
| 1 — Contratos e segurança de base | 5–8 dias | E2/E3/E9, B1–B6/B8, C1/C4, E8 | Testes de payload/reconnect/password verdes; dual-format sem regressões |
| 2 — Deck e turno | 2–4 dias | A3, C6–C8; drawFromDeck único | Exhaustion forçado em todos os caminhos; soak sem loops/deadlocks |
| 3 — Regras centrais | 4–6 dias | A1/A2/A4/A5/A6, C2; A7 só verificação; deadlock phase=BOT no claim (decisão da Fase 2) | Teste por regra; simulações, contra e reconnect verdes |
| 4 — Sem cap de 18 | 3–5 dias spike + 3–5 condicionais | A8, validador partilhado, benchmarks e worker thread | Relatório técnico aprovado antes de remover o cap |
| 5 — Bot AI | 3–5 dias | A9–A14, G3, F1 expandido | Matriz Easy/Medium/Hard aprovada; zero jogadas ilegais |
| 6 — Refactoring e CSS | 4–6 dias | E1/E4/E5/E7, D9/D10; drag por último | Drag e pixel diffs controlados; imports sem side effects |
| 7 — D1, UX e spectate | 4–7 dias + aprovações | Nova preview D1; depois D2–D8/D11/D13–D15; D12 só regressão | Variante D1 aprovada; axe/WCAG, spectate, PWA, drag/contra |
| 8 — Memoização e limpeza | 2–3 dias | E11/E6; cleanup de previews | Profiler e regressões verdes; remoções explicitamente aprovadas |
| 9 — Segurança final e release | Reestimativa Q2 A: 6–12 dias úteis; execução T11 concluída | T01–T10, push Q16 A, pós-deploy e checklist 1–4 concluídos; Q18 B encerrou T11; Q19 A autorizou a publicação documental | Gate local e pós-deploy verde; código em `edad235`; estado Git documental a confirmar com Git |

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

### Fase 2 — execução real (2026-12-29; gate apresentado, sem commit/deploy)

- **A3/C6 implementados (motor):** caminho único de retirada do baralho —
  primitivo `takeFromDeck` + `drawFromDeck` em `gameEngine.js`. Baralho vazio →
  reshuffle do descarte **mantendo o topo**; exhaustão total → ronda termina e é
  pontuada (`endRoundByExhaustion`). Caminhos cobertos: compra de humano, bots,
  compra de contra, **penalização** (nunca mais omitida silenciosamente),
  auto-play, auto-draw da oferta inicial e **distribuição** (`dealRound` passa a
  distribuir de `game.drawPile` pelo mesmo primitivo, com guardas explícitas
  `INVALID_ROUND`; C4 inalterado). Removidos os fallbacks antigos
  (autoPlayTurn→descarte, continueAfterContra try/catch) e a constante
  `ERR.DECK_EMPTY` (órfã) — nenhum "Monte vazio" escapa em nenhum caminho.
- **Decisão do utilizador (A3):** na exhaustão total vence a mão quem tem
  **menos pontos na mão**; desempate pela ordem de turno.
- **C7 implementado (socket):** `game.turnTimeoutStrikes` conta falhas
  consecutivas de timeout do mesmo humano; repõe quando o humano age com sucesso
  (ação válida) e no reconnect; na **3.ª consecutiva** converte o lugar em bot
  (`convertHumanToBot` com reason `timeout_strikes`) **sem auto-play** — o bot
  joga a janela pendente (decisão do utilizador); `seatToken` mantida para
  reclaim via `reconnect_room`. Interpretações documentadas: o contador
  persiste entre rondas até o humano agir; é limpado também na conversão.
- **C8 implementado (socket):** `runBotsIfNeeded` revalida após cada await de
  `BOT_DELAY_MS`: sala ainda existe e é a mesma (reap/respawn com o mesmo código
  pára o loop), turno/fase inalterados e o jogador corrente continua bot; caso
  contrário re-avalia ou pára — nunca joga jogada obsoleta nem emite jogo morto.
- **Testes:** suite **188 → 209** (21 novos): `deckExhaustion.test.js` (12 —
  matriz A3/C6 de todos os caminhos), `gameSocketBots.test.js` (3 — C8; **provados
  a falhar sem a correção** por revert temporário da revalidação: 3/3 falham),
  `gameSocket.test.js` (4 — resets do contador C7: ação, reconnect e claim via
  join_room), `gameSocketTimers.test.js` (1 — escalação real na 3.ª falha com
  reclaim e asserção de sem auto-play), `simulation.test.js` (1 — regressão A3).
  O teste antigo de fallback do auto-play foi substituído deliberadamente pela
  nova semântica aprovada.
- **F6-L1 atualizado deliberadamente:** seed de exhaustão **126704 resolvida**
  (joga as 7 rondas até GAME_END, 2 reshuffles); as 4 seeds originais de ciclos
  de bots inalteradas; o soak pós-A3 revelou **4 novos ciclos de bots**
  (443464, 459302, 538492, 586006) — mecanismo traçado: ping-pong de contra
  grátis (compra o descarte sem multa e devolve a mesma carta) + churn de
  compra/descarte com todos os bots já abertos. **Scope Fase 5 (A11/A14)**;
  registados em `KNOWN_LIVELOCK_SEEDS`. Nota para a Fase 5: a taxa de
  jogos com livelock subiu de 4/100 para 8/100 porque o A3 removeu a pressão
  acidental de exhaustão que terminava alguns churn loops.
- **Verificação executada:** suite **209/209**; build do cliente OK; soak
  `F6_SOAK_GAMES=100` sem stalls não registados (92/92 jogos até GAME_END);
  E2E locais `flows-test.cjs` OK sem erros e `home-test.cjs` 11/11 ALL OK
  (preview do build na 5173 + backend `BOT_DELAY_MS=100`); processos parados.
- **Revisão independente do gate (agente read-only `explore`):** veredito
  **APROVADO COM RESERVAS, sem bloqueadores**. Findings menores corrigidos na
  sequência (teste de desempate que morde, reset de strikes no claim, asserção
  de sem auto-play na 3.ª falha, teste do ramo turno/fase de C8, docs); reservas
  maiores M1/M2 e a interpretação m3 passam a **decisões pendentes** abaixo.
- **Findings fora de scope registados:** (1) claim do lugar de bot **cuja vez
  está a decorrer** a meio do jogo pode deixar `phase=BOT` com turno de humano
  (pré-existente, confirmado na revisão independente) — **decisão do utilizador:
  tratar na Fase 3**; (2) taxa de livelocks de bots 4→8/100 pós-A3 (input para a
  priorização da Fase 5).
- **Decisões do utilizador no gate (2026-12-29):** (a) limbo do socket na
  conversão C7 **aceite como está** — o humano convertido vê o jogo sem lugar e
  as ações falham com `NOT_IN_ROOM`, sem aviso dirigido nem kick; reclaim por
  reconnect/reload funciona; (b) deadlock `phase=BOT` no claim do bot ativo fica
  registado para a **Fase 3**; (c) **strikes persistem entre rondas** até o
  humano agir — confirmado; (d) **commit da Fase 2 autorizado** (sem push/deploy).
- **Commit `88d1a2e` criado com autorização do utilizador em 2026-12-29 e
  pushed** (Vercel HTTP 200, asset inalterado por o cliente não ter mudado no
  push; Render `/health` OK em 2 verificações espaçadas). Este commit de docs
  regista o push. Fase 3 só com nova instrução explícita.

### Fase 3 — execução real (2026-12-29/30; commit final `e912bc5` pushed e produção verificada)

Detalhe completo em `IMPLEMENTATION_PLAN.md` secção 2.10. Resumo:

- **Decisões do utilizador antes de implementar:** A1 política completa numa só
  janela de timeout; A5 rotação no mesmo sentido da TURN_ORDER (vizinho da
  direita); A5 flip do K♥ **com animação no cliente**; A6 bots auto-prontos;
  mudanças de cliente autorizadas **com preview temporária em produção**.
- **Servidor:** A1 (auto-play abre contrato, encaixa em melds públicos, sai se a
  mão esvaziar, senão descarta a menos útil — tudo numa janela; helpers de
  botAI reutilizados); A2 (bots no fluxo da oferta inicial como humanos, fila de
  contra com `afterAction:"drawDeck"`); A5 (`dealRound`: flip K♥ na ronda 0 com
  cartas viradas de volta ao baralho + `game.openingFlip` público; rotação do
  starter por `nextTurn` nas rondas seguintes; `starterSeatId`; desempate de
  exhaustão a partir do starter; `setDealShuffleForTests` + `tests/helpers/dealRig.js`);
  A6 (voto unânime `ready.nextRound`, bots auto-prontos, sala só-bots avança);
  C2 (`buildFinalRanking` exportado com cascata de 3 níveis + `wentOutByRound` +
  posições partilhadas `tied`; log de vitória partilhada); deadlock phase=BOT
  (`normalizeActiveSeatPhase` em `join_room`/`reconnect_room`). A4 sem código
  novo (matriz de regressão já existia + caminhos auto-play/bot adicionados);
  A7 só verificação (`deck.test.js`).
- **Cliente (backward-compatible):** `OpeningFlipOverlay.jsx` (novo, montado em
  `App.jsx`, CSS no fim de `game.css`); `GameModals.jsx` com voto A6 no modal de
  fim de mão e ranking C2 do servidor no fim de jogo (fallback local); preview
  `preview-fase3.html` + `src/preview-fase3.jsx` + input `previewFase3`.
- **Verificação executada:** suite **240/240** (209 + 31 novos); build OK; PWA
  **18/18** local; E2E `flows-test` OK sem erros, `home-test` 11/11,
  `contra-tap-test` ALL OK (cada um contra servidor fresco); soak
  `F6_SOAK_GAMES=100` **0 stalls não registados**; smoke da preview local sem
  erros de página.
- **F6-L1 reclassificado com valores reais:** 9/100 jogos com stall, **todos
  ciclos de bots com baralho não vazio (zero exhaustão)**; 6 das 8 seeds
  antigas deixaram de estalar (trajetória, não correção), 2 persistem, 7 novas;
  `KNOWN_LIVELOCK_SEEDS` atualizado; scope continua Fase 5 (A11/A14).
- **Findings registados (fora de scope):** (1) bug pré-existente Fase 1 —
  constantes `RL_*` definidas mas handlers usavam literais fixos — **corrigido
  por decisão do utilizador (4.1), entra no commit final** (6 call sites passam
  a usar `RL_*`, defaults inalterados; verificado com E2E repetidos no mesmo
  servidor); (2) C2 nível 2 inalcançável em jogo real com a
  pontuação atual (implementado como rede de segurança); (3) PHASE.BOT
  inalcançável no modo tap (fix cobre popup + futura prova); (4) humano
  desligado bloqueia o voto até conversão em bot (mesma semântica do Novo Jogo).
- **Decisões do utilizador sobre a preview:** variantes 2–5 da v1 **aprovadas**;
  variante 1 (flip em tira) **rejeitada** — pedidas cartas a saírem do baralho,
  a voarem para a zona do jogador, pousando à frente dele e **empilhando** até
  ao K♥. Implementada como **preview v2** (voos `.card-flight` do baralho para
  `[data-player-seat]`, pilhas por seat, K♥ dourado, fade-out; tudo
  `pointer-events:none`), verificada com smoke dedicado + screenshots e
  E2E/PWA re-corridos verdes. 4.2 — duração do overlay **manter** (sem limite).
- **Revisão independente do gate (agente read-only `explore`):** veredito
  **APROVADO COM RESERVAS, sem bloqueadores**; finding m1 (flake teórico no
  teste de auto-play) corrigido na sequência (mão craftada, suite 240/240
  re-verificada); m2 (duração do overlay) resolvido por decisão do utilizador
  (4.2 manter); negativos de scope
  confirmados por `git status`/`git diff --stat`.
- **Commits:** preview v1 `d40d9a5` e preview v2 `b5f5ac2` (só cliente) pushed
  com autorização; **preview v2 aprovada pelo utilizador**. **Commit final
  criado com autorização** (servidor + testes + docs + fix RL_* + remoção da
  página de preview); push final pendente de nova autorização.

### Fase 4 — execução real (2026-12-30; spike + implementação aprovada, commitada `fb2b045` + `52500ff`, pushed e verificada em produção)

Detalhe completo em `docs/Fase4-A8-relatorio.md` e `IMPLEMENTATION_PLAN.md` secção 2.11. Resumo:

- **Decisões do utilizador (6, todas aprovadas):** relatório aprovado + implementação nesta sessão; orçamento loud wall-clock 50–100 ms + código de erro + telemetria; worker thread condicional; mudança de comportamento dos bots aceite como correção; relatório persistido em `docs/` com commit de docs separado; congelamento dos bots no scope do A8.
- **Spike (medições reais, scripts fora do repo em `D:\Pessoal\tools\fase4-spike`):** falso negativo silencioso provado em produção com o cap ativo (partição válida 12+3+3 rejeitada pelo `NODE_BUDGET`); remover o cap isoladamente rejeitaria contratos válidos de 24/30 em silêncio; congelamento de 5,6–6,4 s no caminho dos bots (sem orçamento); falsos negativos próprios do bot (demos A/B). Protótipo exact-cover+memo+BigInt validado com cross 300/300; revisão independente read-only em 2 rondas com veredito final APROVADO.
- **Implementação:** novo `server/src/engine/contractSearch.js` (modos exact/subset, BigInt, memo com cap 50 000, deadline wall-clock 100 ms com interrupção imediata e exhaustão LOUD — `ERR.CONTRACT_SEARCH_EXHAUSTED` + telemetria `contract_search_exhausted`); cap de 18 removido de `validation.js` e `gameEngine.js` (guarda do auto-play); `combinations`/`NODE_BUDGET` e as funções de candidatos do bot removidas; geração de candidatos do modo subset é lazy (corrige a explosão upfront em mãos inflacionadas same-suit).
- **Verificação executada:** suite **259/259**; build do cliente OK; soak 100 jogos **0 stalls não registados**; E2E `flows-test.cjs` verde em 2 corridas; benchmarks pós-motor: pior p95 realista 37,4 ms (< 50 ms → worker NÃO implementada, condição não atingida), contratos >18 válidos em <1,4 ms p95, patológicas abortam loud a ~100 ms (antes 5,6–6,4 s).
- **F6-L1 re-caracterizado pós-A8:** 3 seeds persistem com valores idênticos (134623, 174218, 475140), 6 deixar de estalar por trajetória (não correção), soak sem seeds novas — taxa 3/100; scope continua Fase 5 (A11/A14). `KNOWN_LIVELOCK_SEEDS` atualizado.
- **Pendências:** nenhuma na Fase 4 — commits feitos e pushed com autorização do utilizador (`fb2b045` implementação + `52500ff` docs) e deploy verificado em produção (Vercel HTTP 200, Render /health OK, E2E `pwa-test.cjs`/`home-test.cjs`/`contra-tap-test.cjs` ALL OK). Fase 5 só com instrução explícita (prompt a preparar na altura).

### Fix do flip inicial (A5) — execução real (2026-12-30; registo histórico, commits `ee7c5da`…`c53a0d6`)

> **Nota histórica:** este bloco e os três follow-ups de flip/AFK foram
> commitados e pushed no intervalo `ee7c5da`…`c53a0d6`; a Fase 5 foi commitada
> em `3b68020` + `ceb6333`, com follow-ups visuais `316ae91` e `a6af3eb`.

Bug reportado pelo utilizador com screenshot: durante a animação do flip da ronda 0 os bots já jogavam, abriam-se janelas de contra («+ multa»/«Passo») e o timer humano corria. Expectativa do utilizador: «o jogo só começa depois de se decidir quem é o primeiro».

- **Causa raiz:** o servidor faz o flip atomicamente dentro de `dealRound` e inicia o jogo de imediato (fase DRAW, turno no starter); a animação no cliente (`OpeningFlipOverlay`) dura ~14–38 s conforme o nº de cartas viradas, e durante essa janela `runBotsIfNeeded` jogava os bots, abriam-se contras e `syncTurnTimer` armava o timer.
- **Opção aprovada (A, pelo utilizador):** gate no servidor — o jogo só progride depois de **todos os humanos ligados** confirmarem `opening_flip_done` (emitido pelo cliente no fim da animação), com **fallback por timeout** (animação + 15 s, `FLIP_FALLBACK_MARGIN_MS`) para clientes desligados/em background nunca deadlockarem a sala. Opção B (só timer no servidor) rejeitada pelo utilizador.
- **Implementação:** `openingFlipPending` + `flipAcks` no motor (só ronda 0 com humanos; salas só de bots nunca pendem); `ERR.FLIP_PENDING` rejeita ações durante o pending; `runBotsIfNeeded` e `syncTurnTimer` param durante o pending (sem timer, sem bots, sem contras — a oferta inicial A2 é toda acionada por ações, fica congelada); handler `opening_flip_done` (valida sala/lugar humano/flipId, ack de todos os humanos ligados, telemetria `opening_flip_done`/`opening_flip_timeout`); `FLIP_TIMING` em `shared/constants.js` como fonte única de pacing (cliente + fallback do servidor); overlay emite o ack via `onDone`; `FLIP_GATE_ENABLED=0` desativa o gate (workflows E2E locais); revalidação anti-race dentro do loop de bots (padrão C8).
- **Verificação executada:** suite **266/266** em 3 corridas completas (7 testes novos em `server/tests/flipGate.test.js`: estado pending no motor/DTO, rejeição FLIP_PENDING sem timer, bots parados até ack, ack de todos os humanos, ack duplicado/tardio rejeitado, spectator rejeitado, fallback loud por timeout); build do cliente OK; E2E dedicado `D:\Pessoal\tools\browser\flip-gate-test.cjs` **ALL OK 2x com o gate ativo** (overlay aparece; durante o pending: sem timer, sem contra, bots com 7 cartas e pilha com 1; ação direta por socket rejeitada `FLIP_PENDING`; gate abre por **ack 1 ms após o overlay** — não pelo fallback de 15 s; jogo arranca e evento registado); regressões com `FLIP_GATE_ENABLED=0`: `flows-test.cjs` OK e `contra-tap-test.cjs` ALL OK em 3 corridas (1 flake na 1.ª corrida, não reproduzido; caminho com gate desativado verificado inerte no código).
- **Estado final:** fix e docs commitados e pushed no intervalo `ee7c5da`…`c53a0d6`; as fases seguintes foram depois concluídas. Consultar o estado atual no topo do ficheiro.

### Follow-up do flip (UI de turno durante a animação) — execução real (2026-12-30; registo histórico, depois commitado e pushed)

Reportado pelo utilizador com screenshot: durante o flip aparecia a pill «A aguardar Bot 4…» (e o lugar do starter destacado) — não faz sentido antes de se saber quem começa. Pedido: não aparecer nada durante a fase de virar carta.

- **Implementação (cliente `App.jsx` + sincronização motor):** enquanto `openingFlipPending` é true no DTO, o hint fica vazio (sem «A aguardar …»/«Pega numa carta»), nenhum lugar fica com destaque ativo (`active`) e `canDraw`/`canDiscard`/`canContra` ficam falsos (pilhas não clicáveis) — o servidor já rejeitava as ações com `FLIP_PENDING`. Supressão scoped ao pending: após o flip a UI de turno volta (verificado no E2E). Sincronização no motor: `setOpeningFlipGateEnabled` — com `FLIP_GATE_ENABLED=0` (E2E locais) o `dealRound` não regista pending (antes o DTO anunciava um pending que nada limpa e a UI ficaria suprimida a ronda inteira); `setFlipGateForTests` mantém o motor em sincronia.
- **Verificação executada:** suite **266/266**; build OK; E2E `flip-gate-test.cjs` estendido **ALL OK com gate ativo** (durante o flip: hint vazio, 0 lugares ativos, pilhas não clicáveis; após o flip: UI de turno volta — «A aguardar Bot 3…», 1 lugar ativo); regressões com gate desativado: `flows-test` OK; `contra-tap` com flake pré-existente confirmado por experiência controlada (stash → código commitado falha com a MESMA assinatura «passar como C/D: a janela fecha» 1 em 4 corridas; uma nova janela de contra com o utilizador decididor pode abrir dentro dos 20 s de espera do script sob bots rápidos) — não causado por esta alteração.

### Flip: sem counter no overlay e descarte inicial escondido (decisão B) — execução real (2026-12-30; registo histórico, depois commitado e pushed)

Dois bugs reportados pelo utilizador com screenshots: (1) a carta do descarte inicial aparecia no centro durante o flip — só deve ser revelada depois da decisão do Rei de Copas; (2) o counter «Carta 22 de 64» revelava em que carta calhava o Rei (o total = posição do Rei na sequência). Utilizador escolheu **B agora + A depois** (decidir antes mas não mostrar; a abordagem A — revelação progressiva — fica escopada em secção própria abaixo, por agendar).

- **Implementação:** `publicGameStateFor` publica `discardTop: null` enquanto `openingFlipPending` é true (a carta só aparece no broadcast após o gate abrir; `discardCount` mantém-se público); overlay sem counter — caption fixa «A sair do baralho, uma a uma, até ao Rei de Copas» (estado `step` removido por ficar inutilizado). `spectator.test.js`: helper `inProgressGame()` limpa o pending (`clearOpeningFlipPending`) — um jogo «em curso» é pós-flip.
- **Verificação executada:** suite **266/266**; build OK; E2E `flip-gate-test.cjs` reescrito com amostragem condicionada ao pending (cobre flips curtos de 1 carta) e asserções novas — **ALL OK em 4 corridas** (flips de 76/6/64/outros comprimentos): durante o pending `discardTop` null, slot do descarte vazio, caption sem counter; após o flip `discardTop` publicado e UI de turno de volta. Sonda de socket (`flip-dto-probe.cjs`) confirma o DTO nos dois modos: gate ativo → pending=true + discardTop=null + FLIP_PENDING; gate desativado → pending=false + discardTop publicado (inércia empiricamente verificada).
- **Investigação do flake do contra-tap (registo honesto):** com o código B a 100 ms houve 3 falhas em 7 corridas (assinatura «janela fecha» ×3 — confirmada pré-existente no código commitado — e «mao +3» ×1); código commitado: 1 falha em 8 (mesma assinatura «janela»); a 650 ms (pacing de produção) o código B faz 2/2 ALL OK. DTO do servidor verificado idêntico ao commitado no modo desativado (sonda) e o diff do cliente é só o texto do caption — sem evidência de regressão do produto; amostras pequenas (Fisher p≈0,28). Validação decisiva: E2E contra produção após o deploy.
- **Estado final:** commit + push/deploy realizados no intervalo `ee7c5da`…`c53a0d6`; a abordagem A continua escopada e por agendar, fora da Fase 9 sem decisão expressa.

### Três bugs do flip/AFK (mãos durante o flip, mão desaparecida após AFK, F5 repete o flip) — execução real (2026-12-30; registo histórico, depois commitado e pushed)

Reportados pelo utilizador com screenshots. Decisões tomadas via formulário: mãos escondidas no DTO até o gate abrir (padrão B); modal «Reclamar lugar / Observar» para a tomada de lugar por AFK.

- **Bug 1 — mãos visíveis durante o flip:** `publicGameStateFor` publica `cards: []` e `cardCount: 0` para TODOS enquanto `openingFlipPending` é true (nem a própria mão, nem via devtools); mãos e descarte aparecem no broadcast em que o gate abre. `engine.test.js` (privacidade do DTO) e `spectator.test.js` limpam o pending nos helpers de jogo «em curso».
- **Bug 2 — mão desaparecida após AFK (o mais grave):** mecanismo confirmado — C7 converte o lugar em bot aos 3 tempos esgotados consecutivos e limpa `seat.socketId`; o socket continuava na sala a receber DTOs sem viewer (`viewerSeatId: null`, `cards: []`, contagens reais) e o cliente caía no fallback do seatId guardado → «7 cartas» sem cartas, sem aviso. Correção (UX aprovada): servidor emite `seat_taken_over` { code, seatId, reason } ao socket afetado nos dois sites de conversão (`onTurnTimeout` timeout_strikes + `scheduleBotTakeover` reconnect_grace); cliente novo `SeatTakenOverModal` com «Reclamar lugar» (reconnect_room com o seatToken guardado — bot→humano) e «Observar como espetador» (spectate_room), mais deteção de fallback (viewerSeatId nulo + seatId guardado + não espetador + fora de lobby); `canDraw`/`canDiscard`/`canContra` gateados com o modal aberto. Auto-reclaim deliberadamente NÃO oferecida (anularia a proteção anti-AFK).
- **Bug 3 — F5 repete o flip a meio do jogo:** `openingFlip` persiste no estado e o ref-guard reinicia no remount. Correção: o overlay (efeito + render) só existe enquanto `game.openingFlipPending` é true; refresh a meio do jogo já não reanima (refresh DURANTE o flip reanima uma vez, coberto pelo fallback do servidor).
- **Verificação executada:** suite **266/266** (incl. asserções novas: mãos no DTO durante/após o pending em `flipGate.test.js`; evento `seat_taken_over` no teste C7 de `gameSocketTimers.test.js`); build OK; E2E `flip-gate-test.cjs` estendido **ALL OK** (durante o pending: cardCount 0 para todos, nem a própria mão publicada, zero `.hand-card` e zero backs nos stacks; após o flip: mão publicada e renderizada (DTO 7 = DOM 7); após F5: volta a entrar com a mão visível e o overlay NÃO reanima); NOVO E2E `afk-seat-test.cjs` **ALL OK** (cenário real: AFK → modal aos ~15 s com TURN_TIMEOUT_MS=4000 → «Reclamar lugar» → modal fecha e a mão volta, viewerSeatId restaurado); regressões: `flows-test` OK, `contra-tap` ALL OK a 650 ms.
- **Estado final:** commit + push/deploy realizados no intervalo `ee7c5da`…`c53a0d6`.

### Fase 5 — Bot AI e dificuldade (A9–A14, G3, F1 expandido, F6-L1) — execução real (2026-12-30; registo histórico, depois commitado e pushed)

Missão do `NEXT_SESSION_PROMPT.md` da Fase 5, executada após baseline (266 testes + build + soak `F6_SOAK_GAMES=100`: 679 rondas, 97 game_ends, 93151 passos, 0 stalls não registados, 3 seeds conhecidas saltadas).

- **Design aprovado pelo utilizador (4/4, antes de código de produção):** G3 seletor de dificuldade no lobby (padrão Medium, todos os bots da sala no mesmo nível, persistido no estado da sala + DTO); A9/A10 bots minimizam pontos da mão (ordem `points` no `contractSearch`, joker=50); A14 RNG com seed por sala — Easy 100% aleatório, Medium ~15%, Hard ~5%; A11 jitter Easy 300–700 ms / Medium 500–1000 ms / Hard 700–1400 ms, com `BOT_DELAY_MS` a fazer override em testes.
- **F6-L1 — mecanismo refinado com dados (aprovado pelo utilizador):** a guarda por contador de turnos sem progresso (N=80) foi rejeitada pelos dados — rondas normais atingem 74–384 turnos sem progresso, logo falsos positivos massivos (easy N=80: 124/700 rondas terminadas prematuramente); revertida na totalidade. Aprovada a **guarda por repetição de assinatura (K=30)**: assinatura do estado do bot amostrada após CADA ação de bot (gateada por mudança de `eventSeq`); 30 repetições → `endRoundByFewestPoints` + evento `cycle_end` (env `BOT_CYCLE_REPEAT_LIMIT`). Amostragem turn-only rejeitada (seed hard 126704 evadia-a em fase CONTRA). Medições pré-guarda (para o relatório): cablagem aprovada sem guarda = easy 61/100, medium 8/100 (23/300 a n=300), hard 14/100 stalls; baseline pós-A8 ≈ 6% (ordem default 18/300 vs points 23/300, Fisher p≈0,42 — não significativo); todos os stalls eram ciclos de decisão com pilhas de compra NÃO vazias; zero stalls por exhaustão (A3 mantém-se).
- **Verificação executada:** suite **304/304** (38 testes novos: `botRng.test.js`, `botDifficulty.test.js`, F1 expandido em `botAI.test.js`, `simulation.test.js` reescrito); build OK. Soak 100 jogos/nível com o código final: easy 0 stalls/100 gameEnds/84 cycleGuardEnds em 700 rondas, medium 0/100/8, hard 0/100/15; 0 contractExhaustions. Seeds históricas (134623, 174218, 475140, 126704) completam nos 3 níveis. Torneios 100 jogos (lugares 1,2=A / 3,4=B; determinísticos): Easy vs Medium rondas 21–679, campeonatos 0–100, pontos 813,2 vs 179,2, 5 cycleGuardEnds/700 rondas; Medium vs Hard 358–342, campeonatos 52–48, pontos 325,9 vs 322,2, 12 cycleGuardEnds; Easy vs Hard 24–676, campeonatos 0–100, pontos 825,5 vs 184,0, 4 cycleGuardEnds; todos 100/100 gameEnds, 0 stalls. Performance: p95 de decisão 0,43/0,49/0,44 ms (easy/medium/hard) vs deadline de 100 ms; zero `contract_search_exhausted`.
- **E2E:** NOVO `difficulty-select-test.cjs` 11/11 ALL OK; `flip-gate-test.cjs` ALL OK (27 PASS, gate ativo); `flows-test.cjs` 8/8 OK com `FLIP_GATE_ENABLED=0` (falhas anteriores = erro de recipe com gate ativo — a animação aleatória de 3–38 s bloqueia as esperas iniciais do script; não é regressão); `contra-tap-test.cjs` ALL OK a 650 ms; `afk-seat-test.cjs` ALL OK. Nota honesta: 1 flake da suite (303/304) observada uma vez sob carga, não reproduzida.
- **Estado final:** nenhuma pendência de código — implementação (`3b68020`), docs (`ceb6333`) e follow-ups visuais (`316ae91`, `a6af3eb`) commitados e pushed; seletor aprovado em produção 13/13 e preview temporária removida. Fases 6 e 7 foram depois concluídas. Abordagem A do flip, chat, B7/B9 e cleanup de timer-maps continuam fora de scope sem decisão explícita.

### Fase 6 — Refatoração estrutural e CSS (E1/E4/E5/E7, D9/D10) — registo histórico, depois commitado e pushed

Missão do `NEXT_SESSION_PROMPT.md` da Fase 6, executada após baseline (304 testes + build + soak `F6_SOAK_GAMES=100` 7/7) e com as 5 decisões de scope aprovadas pelo utilizador ANTES de código de produção (5 views + ferramenta de pixel diff própria sem dependências; aprovação visual de D9/D10 por screenshots antes de commit; inventário E4; corte E7 em 5 módulos + ctx; ordem E1 com drag por último).

- **Commits da execução (depois pushed para `main`):** `33c7ed0` Ás=25 (alteração do utilizador validada) → E1 7/7 extrações (`999c4e5` session, `57f19bf` room list, `8a29cb1` spectate, `c7c870b` flights, `3978951` animations, `fcf4a4b` selectors, `6f5c464` drag por último; App.jsx 1593→608 linhas) → `b400b7c` E7 (gameSocket.js 727 linhas → `server/src/socket/{shared,timers,bots,handlers}.js` + entry; gate imports sem side effects 4/4) → `6dc74e8` E4 (`shared/scoring.js` cardPoints Ás=25 + `shared/ranking.js` cascata C2; `server/src/engine/scoring.js` removido; fallback do cliente usa a cascata partilhada) → `dc63874` E5 (tokens `--r-pill`/`--r-chip`; bloco morto do drag ghost removido; blocos landscape fundidos) → `b7c56fc` D9 (tier tablet portrait 601–999px: md 58×86, hand 104px, avatar 44px) → `ddc2307` D10 (`.table-felt` max-width 720px centrado em landscape curto). D9/D10 aprovados visualmente pelo utilizador antes dos commits.
- **Gate:** suite 304/304 + build OK; soak 100 7/7; E2E todos verdes (flows, flip-gate com gate ativo, contra-tap 650 ms, afk-seat, difficulty 13/13, home, drag unified+anim); pixel diffs 5 views × 4 viewports com diferenças APENAS em 768×1024 (D9) e 844×390 (D10), resto 0 píxeis; imports do servidor sem side effects ALL OK. Achado honesto: 1 flake intermitente no teste de reprodutibilidade do soak sob carga — mecanismo identificado (deadline wall-clock do `contractSearch`, da Fase 4) e resolvido no follow-up 4 abaixo.
- **Follow-ups do gate approved e implementados (2026-12-31):** (1) `ghost-test.cjs` atualizado para a expectativa 58px do tier tablet a 1280×800 — ALL OK; (2) `d1d2ffe` bloco morto `.hand-actions` 56px removido (pixel-idêntico, 0 diffs); (3) `686bb0f` `wentOutByRound` exposto no DTO público (fallback do cliente aplica a cascata C2 completa); (4) `1297caf` modo determinístico por orçamento de trabalho no `contractSearch` (`setContractSearchWorkBudgetForTests(200000)` em `simulation.test.js`; produção mantém wall-clock; suite 306/306 com 2 testes novos; soak 100 DUAS vezes com resumos idênticos); (5) **room-sweep** (`roomManager.js:67`, side effect de módulo) **agendado para o scope E10** — não implementar antes de E10 ser escalado.
- **Regra permanente adicionada (pedido do utilizador, 2026-12-31):** no gate final de cada fase, além do resumo, enviar uma **pequena lista de testes manuais para o utilizador fazer na app** — registada em `AGENTS.md` (convenção 9 e prompt-modelo de arranque).
- **Estado final:** nenhuma pendência de código na Fase 6; fase commitada e pushed. Fase 7 concluída e aceite; prompt da Fase 8 preparado em `NEXT_SESSION_PROMPT.md`. Abordagem A do flip, chat e B7/B9 continuam fora de scope; cleanup de previews, room-sweep e timer maps exige decisões explícitas na Fase 8.

### Fase 7 — D1, UX e spectate — execução real (2026-12-31; concluída e aceite pelo utilizador)

Missão do prompt da Fase 7, executada e pushed. D1 V1 foi implementada, D4 foi cancelado e D8 foi posteriormente revertido. As variantes visuais foram aprovadas pelo utilizador; no fim, depois da correção de melds e da limpeza, o utilizador testou a app e declarou **«Testado, tudo ok!»**.

- **Commits (todos pushed para `main`, deploy verificado por marcadores nos assets de produção):** `0de085b` D1 (naipe nos cantos: V1 mobile + proposta A) → `25d03fe` D2+D7 → `e64acd7` D3 (alvos de toque 32px) + popup de password (62 scripts E2E codemoddos) → `9cdcb9f` bugfix landscape + remoção «✓ abriu» → `3c9261c` diag-viewport → `15fa57a` botão fullscreen + tier legível → previews `14c6418` `c76506a` `19af207` `9442b8d` `af7bcdb` `f3d3a1d` → `185d9d4` bugfixes popup/teclado/zoom mobile/botão ⛶ (margem `:last-child` do lobby, `FineFocusInput` só em `pointer:fine`, input 16px em `pointer:coarse`, gate do ⛶ pela existência da API porque `fullscreenEnabled` pode ser false em PWA Android) → scroll estilo Torofun `7161411`/`1bce81a`/`767e41d` (**v3 aprovada**: spacer 140px + topbar sticky em browser mobile landscape ≤500px; v1 bloqueava swipes em cartas (`touch-action:none` global) e v2 desalinhava botões — não reintroduzir) → `6b3f2f1` UI do contra em landscape (aprovada) → `b28010c` fix do flip ao rodar o ecrã (aprovado) → `b57e62e` preview de announcements (estático) → **`35c3177` lote D5–D15 (código)** → `31cec8a` docs → `a3ec7c7` reversão D8 + scroll de melds → hotfixes `04a6c17`, `95ca911`, `95dedf9`, `557f512` → previews `9a4de24`, `b712bc5`, `8555f91`, `01dd528` → **`30fc858` melds legíveis 5/3 (app final)** → **`b0f310a` remoção das quatro previews autorizadas**.
- **Decisões do utilizador (2026-12-31):** (1) **D4 CANCELADO** — «não precisamos de nada disso. deixamos ficar apenas o do link»: sem toasts novos nem announcements aria-live; mantém-se apenas o toast de «link copiado» (com `role="status"`). (2) **Fullscreen em iOS/iPadOS é impossível** — não existe Fullscreen API para elementos (verificado, incl. iOS 26) e `display:"fullscreen"` do manifest não é suportado; o hack de fullscreen de vídeo foi rejeitado (o player nativo toma o ecrã e os toques não chegam ao DOM). O botão ⛶ só aparece onde `requestFullscreen` existe; em iOS a alternativa é o scroll que esconde as barras (estilo Torofun). (3) Scroll Torofun aprovado na v3. (4) D12 é apenas regressão — a entrada «Ver jogo» para salas em jogo já existia; alargar spectate a salas em lobby NÃO foi aprovado. (5) Exceção ao D3: o «Passo» do contra fica a 24px em landscape baixo (abaixo dos 32px do D3) — se falharem toques no dispositivo, subir para 28px.
- **Lote `35c3177` (D5–D15), tudo verificado localmente antes do push:** D5 modais acessíveis (novo `useDialogA11y`: focus trap, Escape, foco devolvido ao opener só em `pointer:fine`; `role="dialog"`/`aria-modal` em todos; axe **0 violações** em 12 vistas); D6 `prefers-reduced-motion` (`motionUtils.js`, ramos em `useFlights`/`OpeningFlipOverlay`, bloco CSS no fim do `game.css`; jogo real com bots: 14 flights em normal vs 0 em reduce com o jogo a progredir); D8 fallback offline (`offline.html` + `sw.js` com navegações network-first `cache:"no-store"` e fallback em falha de rede ou 5xx; descoberta de metodologia: `page.setOfflineMode()` do CDP NÃO emula offline no target do Service Worker — o teste funcional simula servidor em baixo de verdade); **D8 estado final:** revertido em `a3ec7c7`, que apagou `offline.html` e removeu a intercetação de navegações do `sw.js` por partir o recolher das barras no iOS; estado atual sem fallback offline e com PWA de 18 checks, não reimplementar sem nova decisão; D11 fim do takeover por nome em `addHuman` (lugar humano protegido ligado **ou** desligado; reentrada só por `reconnect_room` com seatToken; «Substituir bot» inalterado; suite 306/306 + check live 7/7); D13 `ConfirmLeaveModal` ao sair a meio do jogo (lobby e espetador saem direto; Escape/overlay = cancelar; cabe em 734×283); D14 indicador de jogador desligado em `PlayerSeat` (badge «desligado» + escurecimento; **zero shift de layout** medido; em landscape ≤500px todos os seats mostram um ponto de 11px no canto do avatar porque não há ~18px livres para o pill entre topbar/melds/mão); D15 métricas de badge unificadas via vars `--badge-*` em `theme.css` (hand-actions e topbar de espetador continuam numa só linha). Smoke pré-push ALL OK: home, flows, pwa 20/20 na altura (atual 18 após a reversão D8), room-list, difficulty 13/13, ghost, drag-unified, drag-anim. Scripts E2E em `D:\Pessoal\tools\browser` atualizados em disco (não são repo): `pwa-test` (+2 asserções D8), `drag-unified-test`, `drag-unified-prod`, `multiroom-test` (clique de confirmação D13) + checks novos `fase7-d5/d6/d8/d11/d13/d14/d15*`.
- **Melds final (`30fc858`, apenas `game.css` + `Melds.jsx`):** sequências com janela de 5 cartas e trios com 3; `needsScroll` acima de 5/3 e hooks `data-meld-type`/`data-meld-scroll`; scroll nativo apenas no `.meld-cards` do grupo, nunca na zona, com labels/vizinhos imóveis e última carta totalmente visível no fim. Matriz local e de produção: 28/28 rondas mínimas e seq 5/6/10 + trios 3/4/8/10 nos 4 layouts, zero scroll de zona, zero símbolos sobrepostos e zero colisões entre grupos. `b0f310a` removeu depois as quatro previews autorizadas.
- **Issues pré-existentes conhecidas (não corrigidas, não bloqueantes):** `layout-test.cjs`/`melds-e2e.cjs` stale (classes inexistentes); flakes RNG do `ux-fixes-test` (hand-card×hand-timer, double-click) e timing do `drag-anim-test` TEST 2 — provados pré-existentes por stash-dance; `multiroom-test.cjs` stale (ramo morto que depende do hint «Descarte» removido da UI a pedido do utilizador + race pré-existente: após «Sair» + reload o `voluntaryLeaveRef` em memória perde-se e o `tryReconnect` volta a entrar na sala antiga com o seatToken guardado — propor flag de storage para suprimir auto-rejoin após Sair explícito); rank «10» clipa em tiras de 17px; banner do flip sobrepõe o centro da topbar em ecrãs baixos; previews: `b0f310a` removeu `preview-rounds`, `preview-rounds-fixed`, `preview-melds-scroll` e `preview-melds-5-3` (404); continuam vivas `preview.html`, `preview-d1.html`, `diag-viewport.html`, `preview-announcements.html`, `preview-compact-landscape.html`, `preview-d2d3.html`, `preview-landscape-fix.html`, `preview-popup.html` e `preview-chat.html`; `offline.html` está removido desde `a3ec7c7`. Cleanup restante é decisão da Fase 8, com chat intocável.
- **Gate/T06 e handoff (registo histórico da Fase 7):** o registo anterior deixava T06 pendente. O utilizador testou a app final e declarou **«Testado, tudo ok!»** antes deste handoff, fechando o aceite da Fase 7. No handoff da Fase 8 foram repetidos build, **306/306**, soak 100 **7/7** (100 jogos, 700 rondas, 110 046 passos, 12 cycle-guard, 0 stalls), matriz de produção das 7 rondas e dos sete cenários de melds, e PWA 18 checks antes/depois da limpeza. O batch E2E/pixel diffs histórico não foi todo repetido neste handoff; as issues acima continuam pré-existentes e não bloqueantes. O prompt da Fase 8 está preparado, sem implementação nesta sessão. Decisões que transitam: profiler/props estáveis E11, alvos E6 e previews por aprovar e `ContraModal`/motor/`RulesModal`. A remoção do side effect `room-sweep` no import e o cleanup dos três mapas `turnTimers`/`flipFallbackTimers`/`disconnectTimers` estão **ambos por aprovar** e exigem decisões separadas.

### Fase 8 — Memoização e limpeza — execução local (2026-12-31; commits locais, sem push/deploy)

> Registo histórico anterior ao deploy; para o estado atual ver «Deploy da Fase
> 8 e hotfixes» abaixo.

- **Baseline antes de editar:** 306/306 testes, build com 83 módulos e soak `F6_SOAK_GAMES=100` 7/7 (100 jogos, 700 rondas, 110 046 passos, 12 cycle-guard, 0 stalls). HEAD inicial `85882e9`; os três PDFs untracked foram preservados.
- **Commits locais e verificação no HEAD:** `d2cf3b5` (popup/tap), `94503d4` (HTML5), `5462d3e` (preview geral), `a533738` (D1) e `97bcf7e` (seis estáticas). Depois destes commits, a suite **302/302**, o build de **78 módulos** e o soak **7/7** foram repetidos no HEAD com os mesmos resultados.
- **Decisões aplicadas:** E11 ficou **sem alteração** após o profiler (p95 de broadcast cerca de 13 ms, zero long tasks; limitações: Chrome headless em PC, viewport mobile emulado e mãos de 8–9 cartas). O utilizador aprovou a remoção completa do popup, da entrada `preview`, da entrada D1, de seis previews estáticas e dos handlers HTML5 legados. `preview-chat.html` ficou intocável. Room-sweep, mapas de timers, SW/offline, flip A, chat, B7/B9 e expansão de D12 ficaram fora.
- **Código:** removidos `CONTRA_MODE`, `ContraModal`, ramos popup do motor/`RulesModal`, `PHASE.BOT` e `normalizeActiveSeatPhase`; o contra é agora exclusivamente tap; também foi removido o CSS órfão do modal, preservando a classe de penalidade partilhada. Removidos os handlers HTML5 de `App.jsx`, `CenterPiles.jsx`, `Melds.jsx` e `useDrag.js`, preservando pointer events, `document.elementFromPoint`, `onGroupClick` e todos os hooks E2E. Quatro testes exclusivamente popup foram removidos; o C7 foi movido para `server/tests/gameSocketContraTimers.test.js`, com `CONTRA_DECISION_MS=80` apenas no seu processo, evitando contaminar o teste de reconnect.
- **Verificação local final:** suite **302/302** (78 suites), build **78 módulos**, soak **7/7** com os mesmos 100 jogos/700 rondas/110 046 passos/12 cycle-guard/0 stalls. E2E verdes: `flows-test`, `home-test`, `flip-gate-test` com gate ativo, `afk-seat-test`, `difficulty-select-test` 13/13, `contra-tap-test` com `BOT_DELAY_MS=650`, `drag-unified-test` desktop/mobile, `drag-anim-test`, `ghost-test` e `fase0-baseline-shots` (D12 em cinco viewports, badge de espetador e zero cartas). `pwa-test.cjs` passou **20/20 checks** no build final; a contagem 18 do handoff estava desatualizada e foi corrigida nos documentos atuais.
- **Scripts externos:** 33 scripts foram migrados para deteção por `data-contra-*`/`.contra-pass-btn`, sem asserções enfraquecidas; `fase0-baseline-shots.cjs` deixou de referenciar a fase `bot`. `node --check` passou nos 146 `.cjs`. Inventário atual: **146 scripts, 42 com `window.__socket`** (baseline 145/41 + o profiler da Fase 8). Permanecem 27 scripts históricos com URLs das previews removidas, alguns helpers dual-mode no-op e blocos popup-only em `debug-contra`/`ux-fixes-*`; não foram usados como regressões atuais e a migração estrutural fica pendente de decisão própria.
- **Limitações e pendências:** não houve medição “depois” porque E11 foi aprovado como não alteração; não se usou pixel diff, conforme a decisão de validação. O `vite preview` local faz fallback SPA e devolve 200 para URLs inexistentes; a ausência das entradas em `dist` foi verificada, mas os 404 de produção, app/chat em produção e smoke de produção ficam para depois de deploy autorizado. Os cinco commits de implementação foram criados localmente e a documentação fica em commit separado; não foi feito push ou deploy. A Fase 9 não foi preparada nem iniciada.
- **Reestimativa:** não há trabalho E11 adicional. A Fase 9 mantém a estimativa de 2–4 dias; migrar agora os 27 scripts históricos e os blocos popup-only acrescenta aproximadamente 0,5–1 dia, ou pode ser tratado no scope de migração da Fase 9, por decisão explícita.
- **Checklist manual proposto:** (1) em Android PWA 390×844, criar sala com três bots e confirmar que não aparece «Queres a carta?», testando compra, «Passo», «+ multa» e auto-draw; (2) em toque e rato, arrastar para descarte, feltro e meld e reordenar a mão; (3) abrir as regras e confirmar apenas instruções tap; (4) depois do deploy, abrir a app e `preview-chat.html` e confirmar 404 apenas nas previews removidas.

### Deploy da Fase 8 e hotfixes — estado atual (2026-12-31)

- A implementação da Fase 8 (`d2cf3b5`, `94503d4`, `5462d3e`, `a533738`,
  `97bcf7e`) e a documentação `cbbc9ee` foram posteriormente pushed. O hotfix
  `8259290` preservou as credenciais na reconexão; `59e8803` publica apenas a
  preview temporária do joker; `29a9177` aplica o CSS final e remove essa
  preview. HEAD e `origin/main`: `29a9177`.
- Assets de produção verificados depois do deploy final:
  `assets/index-CkKVWsjA.js` e `assets/index-PNEeg89d.css`. O CSS público tem o
  mesmo SHA-256 do build local validado. Os marcadores do hotfix de reconexão
  continuam presentes no bundle.
- Verificações read-only em produção: app e assets 200; `preview-joker.html`
  404; `preview-chat.html` 200; Render `/health` 200; `/api/rooms` 200 com
  `{"rooms":[]}`; Socket.IO ligado sem erros de página; PWA 20/20. Não foi
  criada qualquer sala nem iniciado qualquer jogo em produção. O Render não
  expõe o hash do commit, pelo que a prova do backend é limitada a estes
  comportamentos observáveis.
- URLs verificados em 2026-12-31: `preview.html`, `preview-d1.html`,
  `diag-viewport.html`, `preview-announcements.html`,
  `preview-compact-landscape.html`, `preview-d2d3.html`,
  `preview-landscape-fix.html`, `preview-popup.html`, `preview-joker.html`,
  `preview-rounds.html`, `preview-rounds-fixed.html`,
  `preview-melds-scroll.html`, `preview-melds-5-3.html` e `offline.html`
  devolvem 404; apenas `preview-chat.html` permanece 200 entre as previews.
- Aceite manual registado: reconexão «Testado, a funcionar» e joker «Testado e
  tudo ok do que vi». A limitação de ecrãs muito curtos (450×360) permanece
  pré-existente e fora deste hotfix.

### Fase 9 — scope e gates históricos (planeamento; estado atual no topo)

> **Nota de estado:** T01–T10 já foram executados localmente e T11 aguarda
> autorização. Este bloco preserva o scope e as dependências originais; não usar
> as formulações de «implementação não autorizada» abaixo como estado atual.

O scope validado em 2027-01-01 mantém **B7/B9 e release final**, com as
decisões Q7–Q24 registadas no topo deste ficheiro. A matriz em
`FASE9_E2E_MATRIX.md` e o prompt em `NEXT_SESSION_PROMPT.md` foram preparados
e aguardam validação. O texto abaixo define o trabalho futuro e os gates; não
significa que as migrações, o B7/B9 ou o release tenham sido executados. Uma
revisão independente apenas de leitura confirmou o inventário e identificou os
riscos de WebSocket, `NODE_ENV`, `vite preview` e testabilidade do B9.

#### 1. Baseline e matriz de migração E2E

- Na sessão de implementação, repetir baseline real antes de editar: suite
  atual (**302 + novos**), build, soak `F6_SOAK_GAMES=100`, PWA e inventário
  E2E. O inventário read-only desta revisão continua em **146 `.cjs`, 42 com
  `window.__socket`**, mas deve ser recontado na sessão. O perímetro desta
  contagem é apenas o topo de `D:\Pessoal\tools\browser` com extensão `.cjs`;
  existem 4 `.mjs` sem referências ao handle e pastas de backup/artefactos fora
  do perímetro, que devem ser declarados no prompt.
- As categorias abaixo são contagens por ficheiro e substring, não por linha;
  4 scripts usam alias (`const s = window.__socket`), pelo que a matriz final
  deve declarar o método e rever manualmente esses casos.
- A matriz por script foi criada em `FASE9_E2E_MATRIX.md` com ficheiro, tipo de
  uso, ambiente pretendido, substituição proposta, teste de prova e estado. Na
  implementação, revalidá-la contra o inventário real; não usar apenas a
  contagem global como gate.
- Categorias medidas nesta revisão (sobrepostas, não somáveis): **19** scripts
  com `.onevent`, **16** com `.emit` e **15** com `.on(`. Dos 15 `.on(`, apenas
  8 são escutas do socket e 7 são `page.on`; a diferença dos `.emit` é o
  invólucro em `debug-socket.cjs`. `check-prod-lobby-pt.cjs`,
  `prod-hover-check.cjs` e `pwa-rotation-reconnect-test.cjs` têm referências
  explícitas a produção.
- Q17 A mantém a injeção por `.onevent` apenas em `vite dev`; os testes de
  produção passam a UI/DOM ou a um cliente Socket.IO próprio. Não criar outro
  global de produção para contornar o B7.
- Q16 A exige apresentar a disposição proposta para cada um dos 27 ficheiros
  históricos. `FASE9_E2E_MATRIX.md` contém essa proposta e o anexo de outros
  casos; o núcleo reconciliado é 23 navegações HTTP + 2 de `offline.html` + 2
  popup-only. **A matriz aguarda validação antes de qualquer migração**; não
  apagar nem reescrever scripts históricos por omissão.
- Critério de conclusão por script: referência de produção removida ou exclusão
  aprovada, `node --check`, execução aplicável sem asserções enfraquecidas e
  evidência registada. A migração externa fica em `D:\Pessoal\tools\browser`,
  fora do repo.
- Antes da primeira edição externa, criar uma cópia datada de **todos** os
  `.cjs` e `.mjs` do topo, incluindo históricos, com inventário, SHA-256 e
  manifesto de recuperação. O backup do repositório não cobre estes scripts.

#### 2. B7 — socket de debug apenas em development

- Só depois de o utilizador validar a matriz e de as migrações necessárias
  estarem concluídas, alterar `client/src/socket.js` para expor
  `window.__socket` apenas em development com `import.meta.env.DEV` (Q7 A),
  sem opt-in ou global substituto. Preservar os exports `socket` e `SOCKET_URL`
  e o comportamento da app; atualizar também o comentário que atualmente diz
  que o handle é inofensivo em produção.
- `import.meta.env.DEV` é falso em `vite preview` e no build de produção. A
  recipe local que serve o build com `npm.cmd run preview` deixa portanto de
  expor o handle: testes que ainda precisem dele devem usar `vite dev` ou ser
  migrados para UI/DOM/cliente Socket.IO próprio. Não adicionar flag de opt-in
  nem global substituto acessível em produção.
- Prova exigida no gate futuro: build e grep de `dist/assets` sem `__socket`,
  asserção runtime `typeof window.__socket === "undefined"` em produção e
  controlo positivo em `vite dev`. Não existe script `test` no
  `client/package.json`; registar estes checks explicitamente no gate.
- Verificar separadamente o bundle de development e o de produção e procurar
  referências remanescentes nos scripts e no código. Correr os E2E migrados
  antes e depois; qualquer teste que ainda dependa do handle no ambiente
  previsto bloqueia o B7.

#### 3. B9 — CORS fail-closed e configuração Render

- No pré-voo env-primeiro, confirmar na Render os valores reais de
  `NODE_ENV=production` e `CLIENT_ORIGIN`. Q18 B regista apenas
  `https://continental-game-mp.vercel.app` como origem presumida, assume que
  não existe domínio personalizado e exige confirmação final antes do deploy;
  isto **não confirma** os valores atuais. A variável aceita uma lista separada
  por vírgulas. `npm start` executa apenas `node src/server.js` e não define
  `NODE_ENV`; sem essa env, o ramo de produção do B9 não é ativado.
- Q19 A exige cobrir o handshake WebSocket, não apenas HTTP/polling. A opção
  `cors` do Socket.IO não garante essa validação; avaliar `allowRequest` e, se
  necessário, `io.use` com a mesma allowlist, com testes HTTP, polling e
  WebSocket antes do deploy.
- Q20 A aprova extrair `corsOrigin` de `server.js`, que atualmente faz `listen`
  no import, para um módulo testável e criar `cors.test.js` com a matriz de
  origens e ambientes. É scope validado, **não uma alteração já feita**.
- O código atual (`server/src/server.js`) ainda **permite origens em produção
  quando `CLIENT_ORIGIN` falta**. Portanto, o B9 exige alterar esse fallback
  para fail-closed e adicionar testes; confirmar apenas a env não fecha esse
  ramo.
- Manter health checks e pedidos sem `Origin` permitidos. Definir e testar o
  comportamento para origem permitida, origem errada e env em falta, tanto no
  Express/HTTP como no Socket.IO. Q20 A aprova uma resposta 403 limpa; a sonda
  read-only atual devolveu 500 para `https://example.invalid`, pelo que essa
  mudança ainda está por implementar.
- Sonda read-only em 2026-12-31: `/health` com origem
  `https://continental-game-mp.vercel.app` devolveu 200 e o header CORS
  correspondente; `https://example.invalid` devolveu 500. Isto sugere que uma
  allowlist já está configurada na camada HTTP, mas não prova o valor na
  Render nem o comportamento Socket.IO; confirmar antes do deploy.
- Ativar código B9 e env na mesma janela de release, depois de testes locais
  com a matriz de origens e de confirmação final do utilizador. Q13 A limita a
  verificação em produção a sondas read-only; não criar salas sem nova
  autorização explícita nesse passo.

#### 4. Release, regressões e rollback

- Ordem validada como direção, ainda não executada: validar a matriz preparada
  → baseline → pilotos e migrações locais autorizadas → B7 e verificação dos bundles →
  pré-voo de env (`NODE_ENV` e `CLIENT_ORIGIN`) → sondas read-only → push do
  código B7/B9, coordenando código e env para ficarem ativos na mesma janela de
  release (a env da Render não está no git) → suite/build/soak/E2E/PWA → sondas
  read-only de produção → testes manuais do utilizador. Q22 A exige reestimar
  depois da matriz; a proposta atual é **8–16 dias úteis**, a confirmar nos
  três pilotos.
- Regressões aplicáveis: flows, home, room-list, flip gate ativo, AFK,
  dificuldade, contra a 650 ms, drag unificado/anim/ghost, D12/spectate e PWA.
  Acrescentar testes específicos de B7/B9; não apresentar todo o lote histórico
  como executado se não o tiveres corrido.
- Repetir depois de B7/B9 um jogo local completo de quatro clientes, com sete
  rondas e `GAME_END`. Analisar qualquer `INVALID_ORDER` com histórico de
  transições e logs, sem o esconder nem o classificar como esperado sem prova.
- Documentar rollback de frontend (deployment Vercel anterior), backend
  (deployment Render e env anterior) e validação pós-rollback. Reverter apenas o
  código B9 com a env mantida **não reabre origens**, porque a allowlist
  continua a ganhar; uma origem legítima bloqueada corrige-se editando a env na
  Render, não apenas com revert. Registar que o restart/sleep da Render perde as
  salas em memória. Testes destrutivos ou de rollback em produção exigem
  autorização própria.
- Verificar assets e marcadores em produção sem polling apertado. Testes que
  criem salas em produção continuam a exigir autorização explícita nesse passo.

#### 5. Decisões registadas e validações ainda pendentes

As decisões Q7–Q24 já estão registadas no topo. Antes da implementação e do
release ainda é necessário:

1. Obter a validação do utilizador para `FASE9_E2E_MATRIX.md`, com os 42
   scripts, o núcleo de 27 históricos e os anexos, antes de migrar (Q16 A).
2. Confirmar os valores reais de `NODE_ENV` e `CLIENT_ORIGIN` na Render e
   obter a confirmação final antes do deploy (Q18 B); a origem Vercel é apenas
   uma presunção registada, não uma confirmação do ambiente.
3. O prompt está preparado em `NEXT_SESSION_PROMPT.md`; só deve ser executado
   depois da validação da matriz e de uma instrução explícita numa sessão nova.
   A Abordagem A/A2 do flip fica fora da Fase 9 por Q21 A; as exclusões de Q23 A
   mantêm-se.
4. Confirmar a proposta de **8–16 dias úteis** nos três pilotos e revê-la se a
   validação alterar o scope (Q22 A).

**Gate validado como direção, com execução pendente:** perímetro e decisões
documentadas para todos os scripts; bundle e runtime públicos sem
`window.__socket`, com controlo positivo em `vite dev`; B7/B9 com `NODE_ENV`
confirmado e testes HTTP, polling e WebSocket verdes; suite/build/soak/E2E/PWA
verdes; release e rollback documentados; documentação e checklist manual
atualizados. Nada disto autoriza implementação, push ou deploy nesta sessão.

### Abordagem A — revelação progressiva do flip (sessão própria por agendar; Q21 A; fora da Fase 9)

**Problema que resolve (o que a decisão B NÃO fecha):** enquanto o flip está pendente, o broadcast `game_state` contém a sequência completa do flip (`openingFlip.cards` com carta + lugar de cada carta) e o `starterSeatId` — visíveis via devtools/Network a qualquer jogador técnico, que sabe assim quando calha o Rei de Copas e quem começa antes da animação terminar. A decisão B escondeu apenas o que é MOSTRADO na UI (counter removido; mãos e descarte escondidos no DTO durante o pending). Fecha-lo a sério exige que cartas futuras nunca sejam enviadas.

**Variante A1 — servidor revela carta a carta (push):** separar `dealRound` em fase de flip + fase de deal; timer por carta no servidor (~420 ms, até ~66 s com o baralho de 158); estado de flip por sala com reconnect a meio; overlay do cliente reescrito para ser dirigido por eventos; gate redesenhado; testes sensíveis a tempo. **Estimativa 2–4 dias, risco médio-alto** (mexe no dealRound e nos timers do servidor).

**Variante A2 — cliente pede carta a carta (pull) — RECOMENDADA:** novo evento `flip_next` { code, flipId }; estado por sala com cursor do flip + lista de cartas já reveladas (para reconnect/refresh a meio); o servidor NUNCA envia cartas futuras — cada resposta traz apenas a próxima carta + seatId; quando sai o K♥ define o starter e termina o flip; o pacing continua no cliente (STEP_MS), como hoje. **Estimativa 1,5–3 dias, risco médio.**

**Scope detalhado da A2 (recomendada):**
- Servidor: `flip_next` + cursor/lista de reveladas por sala; `openingFlip` deixa de publicar a sequência completa antecipadamente (passa a conter só as reveladas, ou deixa de existir no DTO); `starterSeatId` só é publicado quando o Rei sai; deal mantém-se atómico com o gating do DTO já aprovado (mãos/descarte só no broadcast em que o gate abre) — NÃO restruturar o dealRound (isso é A1).
- Cliente: overlay dirigido por respostas (cada `flip_next` anima um voo); refresh a meio do flip pede as reveladas e continua do cursor (comportamento a decidir na sessão); spectators veem as reveladas progressivamente (sem ack).
- Gate: `opening_flip_done` + fallback revistos (o servidor sabe quantas cartas faltam mas não quando o cliente termina de animar) — manter ack+fallback ou passar a server-driven: decidir na sessão.
- Testes: sonda socket + E2E que provam que NENHUM broadcast durante o flip contém cartas futuras nem `starterSeatId`; suite adaptada; `flip-gate-test.cjs` reescrito para o modelo pull.

**Gate de saída proposto para a sessão A:** zero cartas futuras em qualquer broadcast durante o flip (verificável por sonda socket + E2E); `starterSeatId` só após o Rei; suite verde; E2E verde local e em produção.

**Decisões a tomar quando agendar:** pacing (cliente vs servidor); comportamento de refresh/reconnect a meio do flip; semântica do fallback; se `openingFlip` deixa de existir no DTO; tratamento de spectators; deal atómico com gating (recomendado) vs deal adiado (A1).

**Decisão de agendamento (Q21 A, 2027-01-01):** sessão própria por agendar, com gate próprio; **ficar fora da Fase 9** (experiência visível já correta e aceite; vazamento só via devtools). Só preparar uma proposta separada quando a sessão for agendada. A A2 mantém o deal atómico e a semântica do gate, pelo que o trabalho de bots não precisa de rework.

### Restrições que não podem ser perdidas

- **Chat G4:** incluído no planeamento da Fase 10 como F10.11; não implementar sem desenho, preview e autorizações próprios. Preview visual apenas em
  https://continental-game-mp.vercel.app/preview-chat.html (commit `41655c9`).
- **D1 desktop:** proposta A, rank + naipe nos dois cantos e pip central.
- **D1 mobile:** V1 implementada em `0de085b` e aceite pelo utilizador; a proposta B continua rejeitada. A entrada `previewD1` foi removida na Fase 8 com aprovação explícita e `preview-d1.html` foi verificado com 404 em produção em 2026-12-31.
- **D4/D8:** D4 cancelado (sem toasts novos nem announcements `aria-live`); D8 revertido em `a3ec7c7` (`offline.html` apagado e SW sem intercetação de navegações). Não reintroduzir sem nova decisão.
- **A8:** concluído na Fase 4 (`fb2b045` + `52500ff`); não reintroduzir o cap de 18.
- **B7/B9:** implementados nos commits `6079883` e `535582b` e publicados pelo push Q16 A até `edad235`. Inventário final: 146 `.cjs` + 4 `.mjs`, 22 handles = 19 Dev + 3 A0. Produção está sem `__socket` e com B9 ativo: 403 limpo, fail-closed e testes HTTP/polling/WebSocket verdes; health checks sem `Origin` continuam permitidos. Env confirmada pelo utilizador: Render `NODE_ENV=production` e `CLIENT_ORIGIN` com três origins; Vercel `VITE_SERVER_URL=https://continental-game-mp.onrender.com`. Q18 B encerrou T11; Q19 A autorizou a publicação documental indicada, condicionada a preflight fresco e nova leitura de `/api/rooms`; qualquer push posterior exige autorização própria.
- **D11:** nunca permitir claim por cima de lugares humanos ligados ou desligados.
- **D12:** `Ver jogo` na lista do lobby para salas em jogo já existe, incluindo
  password; apenas regressão. Não alargar a salas em lobby sem nova decisão.
- **Melds:** preservar janelas de 5/3, scroll apenas no `.meld-cards` marcado, hooks `data-meld-type`/`data-meld-scroll`, legibilidade de valor/naipe e imobilidade de zonas/vizinhos.
- **B6:** implementado na Fase 1 (`b75ccbf`); validar inteiro, gama e chaves inválidas antes do acesso, sem duplicar a verificação de existência.
- **E10/timers:** `startCleanup()` existe, mas `registerCleanupTask("room-sweep")` continua no import de `roomManager.js:67`. Não há cleanup no reap de `turnTimers`, `flipFallbackTimers` e `disconnectTimers`; qualquer alteração destes side effects/mapas continua separada e não aprovada.
- **E6:** `ContraModal`/popup, `CONTRA_MODE`, `PHASE.BOT` e `preview.jsx` foram removidos na Fase 8 com confirmação explícita; o contra fica apenas em tap. Qualquer reintrodução ou nova remoção exige inventário e aprovação próprios.
- **Previews:** `b0f310a` removeu as quatro previews autorizadas; a Fase 8 removeu depois `preview.html`/`preview.jsx`, a entrada D1 e as seis previews públicas aprovadas. O deploy final foi verificado em 2026-12-31: todas essas URLs devolvem 404, tal como `preview-joker.html` e `offline.html`; `preview-chat.html` permanece com 200 e intocável fora de F10.11 aprovado. Cada outra remoção exige inventário e aprovação.
- **A15:** teclado fora de scope; toque e rato apenas. F10.11 deve decidir se é necessária uma exceção e com que âmbito, sem alterar os controlos do jogo por omissão.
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
(`node /d/Pessoal/tools/browser/pwa-test.cjs [baseUrl]`, 20 checks em 2026-12-31):
manifest, service worker (só cacheia `/assets/`), ícones e meta tags iOS.

A app Android nativa (APK/Capacitor) foi **removida** por decisão do
utilizador. Todo o trabalho (scaffolding Capacitor, botão back, fixes de
reconexão mobile, nota de como refazer o APK) fica no histórico git:
commits `60d3a55` a `495ee20` e a remoção em `319453a`.
