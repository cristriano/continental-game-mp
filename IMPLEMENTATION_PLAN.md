# Plano de implementação aprovado — Continental Multiplayer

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

## 1. Estado deste documento

- O utilizador aprovou o plano de 10 fases apresentado nesta sessão de planeamento.
- Este documento é a referência principal para o backlog aprovado, ordem de implementação, dependências, gates e riscos.
- **Estado do código da app (2026-12-31):** Fases 0–8 concluídas, commitadas e pushed. HEAD `29a9177`, incluindo o hotfix de reconexão `8259290` e o fix do joker `29a9177`; a preview temporária `59e8803` foi removida no commit final. O utilizador validou manualmente os dois hotfixes.
- **Estado atual (2027-01-01, planeamento da Fase 10):** a Fase 9 está encerrada; Q16 A publicou o código até `edad235` e Q19 A publicou depois a documentação até `cb790e5`. Foi preparada localmente a proposta `FASE10_PLAN.md` e o respetivo prompt em `NEXT_SESSION_PROMPT.md`. A proposta começa por F10.0 e não está validada nem iniciada; F10.1–F10.11 exigem aprovação expressa por lote. Confirmar o HEAD, o `origin/main` e as alterações documentais locais com Git.
- A nova sessão só avançará quando o respetivo gate estiver cumprido, com instrução explícita do utilizador e o prompt da fase seguinte preparado para uma sessão nova (regra de transição abaixo).
- As instruções duradouras continuam em `AGENTS.md`. Este plano não substitui essas instruções nem decisões mais recentes do utilizador.
- **Regra de transição de fases (decidida pelo utilizador em 2026-12-29):** cada
  fase é executada numa sessão diferente; no fim de uma fase, quando o utilizador
  manda avançar, prepara-se o prompt da fase seguinte em `NEXT_SESSION_PROMPT.md`
  (commit de docs separado) em vez de implementar na mesma sessão.

Estimativa total **original** do plano: **35–58 dias de esforço**, excluindo esperas por aprovações externas. A Fase 4 inclui 3–5 dias de spike mais 3–5 dias condicionais de implementação. Reestimar depois da Fase 0. A reestimativa da Fase 9 confirmada em Q2 A é de **6–12 dias úteis**; T01–T10 e a execução de T11 foram concluídos. Q18 B encerrou a fase e Q19 A autorizou a publicação documental em tarefa separada, sem nova estimativa ou scope de código.

**Reestimativa após a Fase 0 (2026-12-29):** a Fase 0 foi concluída numa única sessão (abaixo da estimativa de 3–5 dias) porque a baseline estava limpa à escala por omissão. As estimativas das fases 1–9 mantêm-se, com risco adicional agora confirmado nas Fases 2 e 5 pelo achado F6-L1 (livelocks determinísticos em ~0,7% das rondas no soak alargado) — ver secção 2.6. **Decisão do utilizador (2026-12-29):** F6-L1 fica registado e será tratado nas fases planeadas (A3 na Fase 2; A11/A14 na Fase 5), sem antecipação de guarda anti-progresso.

**Baseline histórica revista no handoff da Fase 8 (2026-12-31):** build do cliente OK;
**306/306 testes do servidor**; soak `F6_SOAK_GAMES=100` **7/7**, com 100 jogos,
700 rondas, 110 046 passos, 12 terminações pela cycle guard e **0 stalls**.
Produção validada com a matriz das 7 rondas e dos melds longos, e `pwa-test.cjs`
com **18 checks** depois da correção e novamente depois da limpeza. Os valores
históricos abaixo são mantidos como registo de cada fase, não como baseline atual.

**Verificação local final (Fase 9 T10):** **327/327 testes**, build de **78
módulos**, bundle sem `__socket`, soak **7/7** (100 jogos/700 rondas/110 046
passos/12 cycle-guard/0 stalls), PWA **20/20**, 20 migrados + 19 Dev e dois
jogos de quatro clientes até `GAME_END`, sem `INVALID_ORDER`. Produção pós-deploy:
assets `index-CjwTsvy-.js` + `index-PNEeg89d.css`, zero `__socket`, runtime
`undefined` com app online, CORS B9 verde, Socket.IO real OK e PWA 20/20. Às
2027-01-01T21:35:28Z, Render `/health` devolveu 200 e `/api/rooms`
`{"rooms":[]}`; o agente não criou salas/bots/jogos. O valor histórico pós-Fase 8
era 302/302; a evidência local está nos Lotes 14–16 e a pós-release no Lote 17
da matriz.

## 2. Estado real do projeto e histórico de execução

### 2.1 Identificação

| Item | Valor |
|---|---|
| Projeto | `D:\Pessoal\projects\continental-game-mp` |
| Git Bash | `/d/Pessoal/projects/continental-game-mp` |
| Repositório | `cristriano/continental-game-mp` |
| Branch | `main` |
| Frontend | React 19 + Vite; produção em `https://continental-game-mp.vercel.app` |
| Backend | Node + Express 5 + Socket.IO 4; produção em `https://continental-game-mp.onrender.com` |
| Código partilhado | `shared/`, importado pelo cliente e pelo servidor |
| Deploy | `git push origin main`; Vercel e Render fazem deploy automático |

A Render free tier dorme por inatividade. O primeiro pedido pode demorar 30–60 segundos e as salas em memória perdem-se quando a instância dorme.

### 2.2 Últimos commits registados

| Commit | Estado |
|---|---|
| `29a9177` | Fix do joker nas melds + remoção da preview temporária; pushed e verificado |
| `59e8803` | Preview temporária do joker; pushed para aprovação e depois removida |
| `8259290` | Hotfix de credenciais na reconexão; pushed e validado manualmente |
| `cbbc9ee` | Documentação da execução e commits da Fase 8 |
| `97bcf7e` | Fase 8 — remoção das seis previews estáticas aprovadas |
| `a533738` | Fase 8 — remoção da entrada D1 e do input `previewD1` |
| `5462d3e` | Fase 8 — remoção da preview geral e do input `preview` |
| `94503d4` | Fase 8 — remoção dos handlers HTML5 legados |
| `d2cf3b5` | Fase 8 — remoção do popup e contra apenas tap |
| `b0f310a` | Remoção das quatro previews temporárias autorizadas (233 ficheiros) |
| `30fc858` | Fase 7 — melds legíveis com janelas 5/3 e scroll individual |
| `01dd528` | Preview temporária das janelas 5/3, depois removida em `b0f310a` |
| `a3ec7c7` | Reversão do D8/offline e zonas de melds com scroll interno |
| `35c3177` | Fase 7 — lote D5/D6/D8/D11/D13–D15 (D8 depois revertido) |

Trabalho anterior já concluído e que **não deve ser refeito**: botão Passo em landscape, redesigns de cartas, takeover multi-dispositivo, visibilidade de salas em jogo na lista, takeover de bot após dois minutos, substituição de bot a meio do jogo, modo espectador e layout de spectate, claim-bot-seat, tier de iPad/tablet e correções de seta/timer.

### 2.3 Verificação histórica do handoff original (não é a baseline atual)

- `cd server && npm.cmd test`: **56 testes, 56 passed, 0 failed**.
- `cd client && npm.cmd run build`: build concluído com sucesso.
- Preview D1: **249/249 checks**, 60 combinações; página e asset em produção com HTTP 200; smoke test com mãos e cartas renderizadas.
- Preview de chat: **26/26 checks**, build do cliente e HTTP 200.
- Inventário independente mais recente: **72 scripts E2E**, dos quais **12** referenciam `window.__socket`. Confirmar novamente na Fase 0, porque este inventário está fora do repositório.
- PWA: suite anterior de 18 checks; voltar a correr na Fase 0 contra `vite preview` local depois do build, porque E12 toca em `main.jsx` e no registo do service worker, e novamente no gate final/depois de alterações de PWA.

**Verificação executada na Fase 0 (2026-12-29), antes e depois das alterações:**

- Baseline antes de editar: **56/56 testes** do servidor, build do cliente OK.
- Suite final após F1–F6 + caracterização + E10: **168 testes, 168 passed, 0 failed**.
- Build do cliente após E12: concluído (68 módulos).
- PWA: **18/18 checks** contra `vite preview` local (`127.0.0.1:4173`) após o build E12, sem deploy.
- Inventário E2E reconfirmado por `grep`: **72 scripts `.cjs`, 12 com `window.__socket`**.
- Soak alargado de simulações (`F6_SOAK_GAMES=100`): 95 jogos limpos (665 rondas, 97 948 passos, 0 stalls inesperados) + 5 seeds com livelock conhecido (achado F6-L1, secção 2.6).

Estes valores são a baseline registada, não uma alegação de que os testes foram novamente executados durante a produção deste handoff.

### 2.4 Estado git histórico do handoff original e ficheiros a preservar

Estado revisto no início desta atualização em 2026-12-31: HEAD e `origin/main`
`29a9177`, sem alterações de código por commitar; apenas os três PDFs abaixo
continuam untracked. A atualização documental da Fase 9 fica local até
autorização de commit separado.

Neste handoff, as alterações de documentação foram deixadas localmente, sem commit nem deploy. Se ainda estiverem por commitar na nova sessão, preservá-las e revê-las, mas não as misturar com commits da Fase 0. Antes do primeiro commit, perguntar ao utilizador se quer um commit de documentação separado ou se as deixa por commitar; sem autorização, apresentar o diff e não commitar. Não fazer `git reset`, `git checkout --` ou limpeza de ficheiros não rastreados.

Os seguintes PDFs estavam untracked e não devem ser adicionados acidentalmente:

- `Auditoria-Continental-MP.pdf`
- `Avaliacao-Pendente-Completa.pdf`
- `Plano-Acao-Pendente.pdf`

### 2.5 Previews temporárias existentes

| Preview | Ficheiros | URL | Estado |
|---|---|---|---|
| Chat | `client/public/preview-chat.html`; commit `41655c9` | https://continental-game-mp.vercel.app/preview-chat.html | Baseline visual A/B/C; incluído no planeamento da Fase 10 como F10.11, sem implementação até gate de desenho e autorizações próprios. |
| D1 | `client/preview-d1.html`, `client/src/preview-d1.jsx`, `client/src/styles/preview-d1.css`, input `previewD1` em `client/vite.config.js` | https://continental-game-mp.vercel.app/preview-d1.html | **V1 mobile + proposta A desktop implementados em `0de085b`** e validados pelo utilizador. A proposta B continua rejeitada. A entrada stale foi removida na Fase 8 com aprovação; URL verificado com 404 em produção em 2026-12-31. |

**Inventário à entrada da Fase 8 (histórico, 2026-12-31):** `b0f310a` removeu
`preview-rounds`, `preview-rounds-fixed`, `preview-melds-scroll` e
`preview-melds-5-3` (404). Nessa altura continuavam tracked e com HTTP 200
`preview.html`, `preview-d1.html`, `diag-viewport.html`,
`preview-announcements.html`, `preview-compact-landscape.html`,
`preview-d2d3.html`, `preview-landscape-fix.html`, `preview-popup.html` e
`preview-chat.html`. `offline.html` foi removido em `a3ec7c7` e devolve 404.
**Estado depois do deploy da Fase 8 e dos hotfixes:** as entradas
`preview`/`previewD1`, as seis previews públicas aprovadas e a preview temporária
do joker foram removidas. Em 2026-12-31, essas URLs, as quatro previews de
`b0f310a` e `offline.html` devolvem 404; `preview-chat.html` permanece intocável
e com 200. Cada nova remoção exige inventário e aprovação explícita.

A preview D1 usa o `Hand` e `PlayingCard` reais e cobre quatro casos reais: 13 cartas iniciais, 14 depois de Pares/Trios, 14 depois de Sequência e 16 depois de contras/compras. Cobre 360, 390, 740 landscape, 1180 iPad e 1280+ desktop.

Os ficheiros originais `client/preview.html` e `client/src/preview.jsx` foram restaurados. Na baseline do planeamento, `App.jsx`, `PlayingCard.jsx` e `Hand.jsx` não tinham diff das previews.

### 2.6 Execução da Fase 0 (2026-12-29) — estado real

Executada nesta sessão, **sem commit e sem deploy** (tudo por commitar, sujeito a autorização do utilizador). Documentação do handoff preservada e atualizada.

**Implementado:**
- **F1–F6 + caracterização:** 112 testes novos em `server/tests/` (`botAI.test.js`, `roundScoring.test.js`, `gameSocket.test.js`, `gameSocketTimers.test.js`, `roomManager.test.js`, `spectator.test.js`, `simulation.test.js`, `characterization.test.js`, `cleanup.test.js`) + helper `tests/helpers/mockIo.js`. Suite total: **168/168 verdes**.
- **E10:** `server/src/cleanup.js` — registo centralizado de tarefas de cleanup com `startCleanup()` idempotente (sem timers duplicados), `stopCleanup()` e `cleanupStatus()` para testes. Os intervalos module-level de `roomManager` (room-sweep, 15 min) e `gameSocket` (rate-bucket-cleanup, 60 s) foram centralizados; `server.js` chama `startCleanup()`. Os mapas `turnTimers`/`disconnectTimers` por sala **não** foram tocados (achado separado não aprovado). 7 testes novos; smoke do servidor OK.
- **E12:** `client/src/ErrorBoundary.jsx` partilhado (fallback de produção em PT com ação Recarregar; stack só em DEV; estilos inline para sobreviver a falha de CSS), integrado em `client/src/main.jsx`. Build verde. Previews D1/chat intactas.

**Verificado:**
- Baseline pré-alterações: 56/56 testes, build OK. Suite final: 168/168. Build pós-E12: OK.
- **PWA 18/18** contra `vite preview` local após o build E12, sem deploy; processos parados no fim.
- **Baseline visual** em 5 views (360, 390, 740 landscape, 1180, 1280) em `D:\Pessoal\tools\browser\shots\fase0-baseline\` (script `fase0-baseline-shots.cjs`, resultado ALL OK).
- **D12 regressão E2E:** botão `Ver jogo` na sala em jogo, entrada em modo espetador com badge "Modo espectador" e 0 cartas na mão. Não reimplementado.
- **Inventário E2E:** 72 scripts `.cjs`, 12 com `window.__socket` (confirmado por grep).
- **Simulações:** 12 jogos por omissão sem deadlocks; conservação de 158 cartas e ausência de jogadas ilegais verificadas a cada passo; reprodutibilidade por seed verificada.
- **Medições:** CSS (game.css 33 292 B/593 linhas; asset 30,82 kB), `sw.js` (1 270 B, cache fixa `continental-static-v1`, cache-first só `/assets/`), mapas de timers (async_hooks: 10 salas → 10 turn timers armados; +10 takeover timers após disconnect; persistem após reap até disparar; auto-limpeza após disparar; entradas de janelas de bot com `timer=null` persistem indefinidamente — achado estático).

**Achados fora de scope registados para decisão (não corrigidos):**
1. **F6-L1 — livelocks determinísticos:** soak alargado de 100 jogos detetou 5 paragens sem progresso (~0,7% das rondas). 4 ocorrem com baralho **não vazio** (ciclos de decisão dos bots — ex. o jogador seguinte compra o descarte grátis e descarta a mesma carta, em ping-pong infinito, traçado num ciclo de 8 estados); 1 ocorre com baralho **esgotado** (mãos inflacionadas até 43 cartas; `buyContra` omite a multa silenciosamente quando `drawPile` está vazio). Registados como caracterização em `simulation.test.js` (`KNOWN_LIVELOCK_SEEDS`). Em produção, `runBotsIfNeeded` para aos 30 passos e a sala fica presa até ser reaped. **Decisão do utilizador (2026-12-29):** registar e tratar nas fases planeadas — A3 (Fase 2) e A11/A14 (Fase 5) passam a ter F6-L1 como evidência e critério de aceite explícito; sem guarda anti-progresso antecipada.
2. **Baseline B6 (`groupIndex`):** string `"0"` é aceite em `addToMeld`/`addToMeldMany`; chaves herdadas (`__proto__`, `constructor`, `toString`) falham com o erro de "carta não encaixa" em vez de "grupo inválido"; `-1`, floats, `null` e fora-de-gama são rejeitados como grupo inválido; **sem poluição de protótipo**. Fase 1 valida tipo/gama/chaves antes do acesso à propriedade.
3. **`reorderHand` não tem `assertTurn`** (funciona fora de vez/fase) — caracterizado.
4. **Password em plaintext** (baseline B3) — caracterizado em `roomManager.test.js`.
5. Achados não aprovados mantidos separados: cleanup de mapas de timers, versionamento de cache do SW, privacidade da room list, performance CSS, zoom 200%, tipografia, `pendingAction` no lobby, CI.

**Gate da Fase 0:** todos os critérios verificados por execução, **exceto** "simulações baseline sem deadlocks" à escala alargada — ver F6-L1 acima (à escala por omissão de 12 jogos não há deadlocks). **Gate APROVADO pelo utilizador em 2026-12-29**, com F6-L1 registado para as fases planeadas; commits separados autorizados (documentação + Fase 0), sem push; a Fase 1 fica para a próxima sessão, só com instrução explícita.

**Revisão independente do gate (2026-12-29):** agente read-only `explore` reviu o gate por leitura integral — veredito "aprovado com reservas", sem bloqueadores. Reservas (execução de testes/build e git) fechadas pela execução do próprio agente principal: 168/168 em 3 execuções consecutivas, build OK, `git log` sem commits novos, `server/src/engine/`, previews e `client/src/socket.js` intocados. 5 findings menores corrigidos na sequência: parágrafo obsoleto no README, mensagens de limiares em `botAI.test.js`, asserções frágeis de substring ("pw") em `spectator.test.js`/`roomManager.test.js`, sleeps sensíveis a timing em `cleanup.test.js` e timeout de ack em `tests/helpers/mockIo.js`. Nota informational do revisor (pré-existente, para Fase 1/9): `publicGameStateFor` envia `inviteToken` a qualquer chamada não-spectator mesmo sem lugar — na prática só sockets na sala recebem state.

### 2.7 Execução da Fase 1 (2026-12-29) — estado real

Executada na mesma sessão após aprovação do gate da Fase 0 e push autorizado dos commits da Fase 0 (`aae3bcd..5b8d1b4`; Vercel verificado por hash de asset, Render `/health` OK). **Commit `b75ccbf`; push `5b8d1b4..b75ccbf` autorizado e verificado** (Vercel por hash de asset, Render `/health` OK). Trigger B5 na UI: ver 2.8.

**Implementado:**
- **E9:** `PHASE` partilhada no servidor (`gameSocket.js`, `roomManager.js`) e no cliente (`App.jsx`, `NewLobby.jsx`, `GameModals.jsx`); zero literais remanescentes; hook E2E `data-phase` mantém o valor cru.
- **B1/B2:** rate limiting por IP (primeira entrada de `X-Forwarded-For`, fallback `handshake.address`; assunção documentada sobre a Render) e limite de reconnect; thresholds overrideáveis por env `RATE_LIMIT_*_PER_MIN` (defaults de produção inalterados) para workflows E2E locais que partilham 127.0.0.1.
- **B3:** passwords apenas como scrypt `salt:hash` (`server/src/security.js`); **B4:** `safeEqual` (timingSafeEqual) para `seatToken` e `inviteToken`; **B5:** `rotateInviteToken` + evento `rotate_invite` (só humanos sentados); trigger na UI na variante V2 aprobada pelo utilizador — ver 2.8.
- **B6:** `groupIndex` validado antes do acesso à propriedade (inteiro >= 0 e < length; rejeição uniforme); caracterizações da Fase 0 atualizadas deliberadamente. **B8:** colisão de códigos de sala com retry (25 tentativas) e gerador injetável para testes.
- **C1:** `server/src/payloads.js` (schemas de shape; regras de jogo no motor). **C4:** bounds em `dealRound` (`INVALID_ROUND`).
- **E2 (dual-format):** eventos estruturados com `seq` monotónico no motor (`game.events`, cap 50) + `publicGameStateFor.events`; log PT intacto; cliente anima por eventos com fallback legacy de parsing do log.
- **E3 (dual-format):** `server/src/errors.js` (`GameError` + `ERR`); throws do motor e do roomManager convertidos (mensagens PT inalteradas); acks com `error` + `code`; cliente usa o code com fallback de string legada (reconnect, password).
- **E8:** IIFE `initialRoomCode` (escritas de storage em todo render) → initializer lazy só-leitura + effect de limpeza declarado antes do effect do socket; leituras de storage no JSX → estado (`savedRoomCode`, `seatId`); initializers lazy.

**Verificação (executada):** suite **188/188** verde (20 testes novos); build do cliente OK; `flows-test.cjs` OK sem erros; `home-test.cjs` 11/11 (link de convite, prompt de password, reconnect); PWA **18/18** contra preview local; smoke visual 5 views + regressão D12 OK; processos parados no fim.

**Achados registados:**
1. `room-list-test.cjs` tem 1 check **stale** ("sala em jogo sai da lista") que contradiz a funcionalidade aprovada de salas em jogo visíveis (D12); a lógica de listagem é idêntica já em `aae3bcd` — pré-existente, não é regressão da Fase 1. Atualizar o script requer decisão do utilizador (ficheiro fora do repo).
2. B5 sem trigger na UI do cliente — **resolvido em 2.8** (variante V2 aprovada via preview temporária).
3. Assunção B1 documentada: Render sobrescreve `X-Forwarded-For`; reavaliar se o serviço for algum dia exposto sem proxy.

**Gate da Fase 1 (apresentado e aprovado pelo utilizador):** testes de payload/reconnect/password verdes (cobertos por C1/B2/B3 + suite); animações e E2E em dual-format sem regressões (flows-test + home-test + smoke); identidade por tab preservada (E8 mantém sessionStorage por tab; home-test cobre refresh/reconnect). B7/B9 permanecem para a Fase 9. F6-L1 permanece registado para as Fases 2/5 conforme decisão do utilizador.

### 2.8 Trigger B5 na UI — variante V2 (2026-12-29) — estado real

Preview temporária `client/public/preview-rotate.html` (commit `f7a5e6d`, push verificado na Vercel) com 3 variantes (V1/V2/V3); o utilizador aprovou a **V2**: ação «Gerar novo link» dentro do toast «Link da sala copiado».

**Implementado (apenas cliente; servidor inalterado):**
- Toast próprio `.toast-link` (estado `linkToast`) para «Link da sala copiado.» — antes usava o toast de erro; duração 6 s para dar tempo à ação.
- Ação «Gerar novo link» (`button.toast-action`) dentro do toast, visível só para humanos sentados (`canRotateInvite`); emite `rotate_invite` e, no ack OK, copia automaticamente o link novo (`inviteLink(code, token)` parametrizado com o token do ack) e mostra «Novo link gerado e copiado. O anterior deixou de funcionar.» (3,5 s).
- Erro do ack vai para o toast de erro; falha de clipboard mostra o link (fallback anterior preservado).
- CSS no fim de `game.css` (`.toast-link`, `.toast-action`); hooks E2E intactos; sem mudanças de regras.

**Verificação (executada):** suite do servidor **188/188**; build do cliente OK; E2E novo `b5-rotate-v2-test.cjs` (fora do repo) **15/15 ALL OK** — toast com ação, rotação, auto-cópia do link novo, token antigo rejeitado (prompt de password), token novo entra sem password pelo fluxo real `?room=...&convite=...`, re-cópia usa o token novo; regressões `flows-test` OK sem erros e `home-test` 11/11 ALL OK; screenshots em `D:\Pessoal\tools\browser\shots\b5-v2-toast.png` e `b5-v2-rotated.png`; processos parados no fim.

**Commit/push:** autorizados pelo utilizador; a preview temporária `preview-rotate.html` é removida no mesmo commit.

### 2.9 Execução da Fase 2 — Deck e fluxo de turno (A3, C6, C7, C8) — 2026-12-29 — estado real

Executada numa sessão autónoma (prompt `NEXT_SESSION_PROMPT.md`), **sem commit e sem deploy** — gate apresentado, à espera de autorização. Baseline confirmada antes de editar: 188/188 testes, build OK, soak 100 jogos com 0 stalls não registados.

**Implementado:**
- **A3/C6 (motor):** caminho único de retirada do baralho (`takeFromDeck` + `drawFromDeck` exportado em `gameEngine.js`). Baralho vazio → reshuffle do descarte **mantendo o topo** (log PT + evento estruturado `reshuffle`; shuffle injetável por `setReshuffleShuffleForTests` para simulações reprodutíveis). Exhaustão total → `endRoundByExhaustion`: a ronda termina e é pontuada; **decisão do utilizador:** vence quem tem menos pontos na mão, desempate pela ordem de turno. Todos os caminhos cobertos: humano (`drawDeckDirect`), bots (`playBotTurn`), contra e **penalização** (`buyContra` — a multa nunca mais é omitida silenciosamente; exhaustão total termina a ronda ali mesmo), auto-play (`autoPlayTurn`), auto-draw da oferta inicial e tap (`continueAfterContra`) e **distribuição** (`dealRound` distribui de `game.drawPile` pelo mesmo primitivo, guardas explícitas `INVALID_ROUND`; C4 inalterado). Fallbacks antigos removidos (auto-play→descarte; try/catch do tap) e `ERR.DECK_EMPTY` removida (órfã) — **C6: nenhum "Monte vazio" escapa em nenhum caminho**.
- **C7 (socket):** `game.turnTimeoutStrikes` (no objeto do jogo, morre com a sala) conta falhas consecutivas de timeout do mesmo humano; repõe em ação válida e em `reconnect_room`; na **3.ª consecutiva** `convertHumanToBot(..., { reason: "timeout_strikes" })` **sem auto-play** (decisão do utilizador) — o bot joga a janela pendente via `runBotsIfNeeded`; `seatToken` mantida (reclaim por `reconnect_room`, que também limpa o contador). Interpretações documentadas: contador persiste entre rondas até o humano agir; limpado também na conversão.
- **C8 (socket):** `runBotsIfNeeded` revalida após cada await de `BOT_DELAY_MS`: `getRoom(code) !== game` → pára (reap/respawn); turno/fase mudados ou seat deixou de ser bot → re-avalia; nunca joga jogada obsoleta nem emite estado de jogo morto.

**Verificação (executada):**
- Suite **209/209** (188 + 21 novos: 12 em `deckExhaustion.test.js` — matriz A3/C6 de todos os caminhos incl. distribuição loud; 3 em `gameSocketBots.test.js` — C8, **provados a falhar sem a correção** por revert temporário (3/3); 4 resets C7 em `gameSocket.test.js` (ação, reconnect, claim); 1 escalação C7 real em `gameSocketTimers.test.js` com asserção de sem auto-play; 1 regressão A3 em `simulation.test.js`). Teste antigo de fallback do auto-play substituído deliberadamente.
- Build do cliente OK (sem alterações de cliente — o deck não é desativado por `drawCount`, o reshuffle é transparente).
- Soak `F6_SOAK_GAMES=100`: **0 stalls não registados**, 92/92 jogos até GAME_END.
- E2E locais: `flows-test.cjs` OK sem erros; `home-test.cjs` 11/11 ALL OK (preview do build na 5173 + backend `BOT_DELAY_MS=100`, rate limits 200); processos parados no fim. `b5-rotate-v2-test.cjs` não corrido (nada do fluxo de convite foi tocado).

**F6-L1 — caracterização atualizada deliberadamente:**
- Seed de exhaustão **126704 RESOLVIDA** por A3 (7 rondas até GAME_END, 2 reshuffles) — teste de regressão dedicado em `simulation.test.js`.
- 4 seeds originais de ciclos de bots **inalteradas** (zero reshuffles nas trajetórias).
- **4 novos ciclos de bots** detetados no soak pós-A3 (443464, 459302, 538492, 586006), registados em `KNOWN_LIVELOCK_SEEDS`. Mecanismo traçado (459302): todos os bots já abertos; o jogador seguinte **compra o descarte grátis (contra sem multa) e devolve a mesma carta** — ping-pong — enquanto os outros fazem churn de compra/descarte. **Classificação: ciclos de decisão de bots → Fase 5 (A11/A14); não são stalls de exhaustação** (baralho não vazio, reshuffle a funcionar). Nota: a taxa subiu de 4/100 para 8/100 jogos porque A3 removeu a pressão acidental de exhaustão que terminava alguns churn loops — input para priorização da Fase 5.

**Findings fora de scope registados para decisão:**
1. Claim do lugar de bot **cuja vez está a decorrer** a meio do jogo pode deixar `phase=BOT` com turno de humano (pré-existente; confirmado na revisão independente — o loop C8 pára corretamente mas a fase não é reparada). **Decisão do utilizador: tratar na Fase 3.**
2. Taxa de livelocks de bots 4→8/100 pós-A3 (ver acima) — input para a priorização da Fase 5.
3. **M1 (revisão) — DECIDIDO pelo utilizador:** limbo do socket na conversão C7 aceite como está (sem aviso dirigido nem kick; o humano convertido vê o jogo sem lugar e as ações falham com `NOT_IN_ROOM`; reclaim por reconnect/reload funciona).
4. **m3 (revisão) — DECIDIDO pelo utilizador:** strikes persistem entre rondas até o humano agir (confirmado).

**Revisão independente do gate (agente read-only `explore`):** veredito **APROVADO COM RESERVAS, sem bloqueadores**; critérios 1–5 passam estaticamente com evidência. Findings menores corrigidos na sequência e re-verificação completa executada (suite 209/209, soak, build, E2E). Limitações da revisão: sem shell, não executou testes nem `git diff` (negativos de scope verificados pelo agente principal via `git status`: apenas os ficheiros previstos modificados + 2 testes novos; cliente intocado).

**Gate da Fase 2:** apresentado e **aceite pelo utilizador em 2026-12-29** com as decisões acima; commit `88d1a2e` criado com autorização e **pushed** no mesmo dia (Vercel HTTP 200 — asset inalterado porque o cliente não mudou no push; Render `/health` OK em 2 verificações espaçadas; ressalva: `/health` não expoe o commit, a prova externa do build exato é limitada). Não se avançou para a Fase 3; chat, D1, A8, B7/B9, D12 e cleanup de mapas de timers intocados.

### 2.10 Execução da Fase 3 — Regras centrais (A1, A2, A4, A5, A6, C2; A7 verificação; deadlock phase=BOT) — 2026-12-29 — estado real

Executada numa sessão autónoma (prompt `NEXT_SESSION_PROMPT.md`). Baseline confirmada antes de editar: **209/209 testes**, build do cliente OK, soak `F6_SOAK_GAMES=100` verde. **Sem commit e sem deploy durante a execução** — gate apresentado, à espera de autorização.

**Decisões do utilizador tomadas antes de implementar** (o prompt mandava perguntar onde não fosse inequívoco):
- **A1:** a política de auto-play executa-se **toda numa só janela** de timeout (não uma ação por janela).
- **A5:** «roda para a direita» = **próximo na TURN_ORDER** (seat1→seat4→seat3→seat2), o mesmo sentido em que o jogo decorre (o cliente mapeia «próximo na ordem» para o vizinho físico da direita; as regras diziam «a vez passa para o jogador à tua direita»).
- **A5:** flip do Rei de Copas **com animação no cliente** (overlay não bloqueante, auto-dismiss).
- **A6:** bots **auto-prontos** no voto da próxima mão (como no voto de Novo Jogo); salas só com bots avançam de imediato; humano desligado bloqueia o voto até à conversão em bot pelo grace period (mesma semântica do Novo Jogo).
- **Cliente:** mudanças visíveis autorizadas **com preview temporária em produção** (A5 flip, A6 UI de voto, C2 ranking do servidor).

**Implementado (servidor):**
- **A1 (`autoPlayTurn`):** na janela de DESCARTAR o auto-play executa a política aprovada completa — abre contrato válido (`findContractMelds` + `meldCards`), encaixa em melds públicos (`tryAutoPlaceOnMelds`), sai se a mão ficar vazia (`endRound`), senão descarta a de menor utilidade (`chooseBestDiscard` + `discardCard`). DRAW continua a comprar; CONTRA continua a passar. Reutiliza os helpers de `botAI.js` (sem duplicar lógica). A abertura respeita o cap de 18 (fronteira A8 — Fase 4); guarda defensiva porque `findContractMelds` prefere grupos mínimas.
- **A2 (`playBotTurn`):** bots já não saltam a oferta inicial — quando o starter é bot, espelha o fluxo humano: leva a carta inicial diretamente se a heurística a quiser (`chooseDrawSource`), ou compra do baralho abrindo a fila de contra (`startInitialDiscardOffers`, `afterAction:"drawDeck"` — auto-compra no fim da fila). Bots na fila decidem via `playBotContraDecision` como os humanos via tap.
- **A4:** sem mudanças de código — a matriz de regressão já existia em `roundScoring.test.js` (meldCards/addToMeld/addToMeldMany/discardCard com mão vazia → `endRound`, mais o negativo); adicionados os caminhos de saída via auto-play (A1) e via bot.
- **A5 (`dealRound`):** ronda 0 — flip de cartas do topo, uma por jogador em ciclo pela ordem de turno, até sair um **K♥**; quem o recebe começa; as cartas viradas **voltam ao baralho** (reshuffle, sem informação posicional) antes da distribuição; a sequência fica em `game.openingFlip` (info pública) para a animação do cliente. Rondas seguintes — o starter **roda para a direita** = `nextTurn(starter)` na TURN_ORDER, sem inverter o jogo. `game.starterSeatId` persiste o starter; `game.turn` deriva dele (não de seat1 fixo); o desempate de exhaustão itera a ordem **a partir do starter** (`rotatedOrder`). `FREE_DISCARD_FROM`/`contraNeedsPenalty` verificados: adjacência de ciclo, invariante à rotação — sem mudança. Shuffle do deal injetável (`setDealShuffleForTests`, espelha o hook de reshuffle) para simulações semeadas e testes determinísticos (`tests/helpers/dealRig.js`).
- **A6 (`nextRound`):** em ROUND_END exige **voto unânime de todos os lugares humanos** (`ready.nextRound`; bots auto-prontos; sala só com bots avança sem votantes; voto de bot rejeitado `HUMANS_ONLY`; votos reiniciados a cada deal). GAME_END mantém `requestNewGame`.
- **C2 (`buildFinalRanking`, exportado para testes):** cascata aprovada — (1) menos pontos na ronda 7; (2) quem **saiu** nessa ronda (`wentOutByRound`, registado em `endRound` com flag `wentOut`; exhaustão regista `null`); (3) **vitória partilhada** (mesma `position`, flag `tied`). Log de fim de jogo anuncia vitória partilhada. Entradas expõem `lastRoundPoints`/`wentOutLastRound`/`position`/`tied` para o cliente.
- **A7:** apenas verificação — `deck.test.js` fixa 158 cartas = 3×52 + exatamente 2 jokers, 3 cópias de cada valor+naipe.
- **Deadlock phase=BOT:** `normalizeActiveSeatPhase` (exportado) normaliza BOT→DRAW quando o seat corrente passa a humano; chamado nos handlers `join_room` e `reconnect_room` antes do emit (que re-arma o timer com janela fresca). Nota verificada: no modo **tap** atual o `PHASE.BOT` é inalcançável (só o ramo popup de `continueAfterContra` o atribui) — o fix cobre o modo popup e futura prova; testes exercitam o caminho popup real + injeção direta de estado.

**Implementado (cliente, backward-compatible com o servidor antigo):**
- `client/src/ui/OpeningFlipOverlay.jsx` (novo): anima a sequência do flip (tira no topo, `pointer-events:none`, auto-dismiss, uma vez por flip id); montado em `App.jsx`; CSS no fim de `game.css`.
- `GameModals.jsx` (`RoundEndModalNew`): modal de fim de mão mostra «Prontos para a próxima mão: X/Y» e desativa o botão após votar (A6); fim de jogo usa o `finalRanking` do servidor com posições partilhadas e título de vitória partilhada (C2), com fallback para o cálculo local em servidores antigos.
- Preview: `client/preview-fase3.html` + `client/src/preview-fase3.jsx` + input `previewFase3` em `vite.config.js` (monta os componentes reais com estados mock).

**Verificação (executada):**
- Suite do servidor **240/240** (209 + 31 novos). Build do cliente OK. **PWA 18/18** contra `vite preview` local (cliente alterado).
- E2E locais (servidor fresco por script, `BOT_DELAY_MS=100`, preview do build na 5173): `flows-test.cjs` **OK sem erros**; `home-test.cjs` **11/11 ALL OK**; `contra-tap-test.cjs` **ALL OK**. `b5-rotate-v2-test.cjs` não corrido (fluxo de convite intocado). Nenhum script E2E precisou de atualização (labels «→ Próxima Mão»/"Novo Jogo" mantidas).
- Soak `F6_SOAK_GAMES=100`: **0 stalls não registados** (91 game_ends, 9 seeds conhecidas saltadas).
- Smoke da preview local (Puppeteer): overlay aparece a meio da animação e auto-dispensa; modais de voto (0/2, 1/2 com botão desativado) e ranking (vitória partilhada / campeão único) corretos; zero erros de página.

**F6-L1 — reclassificação deliberada com valores reais pós-mudanças:** as trajetórias mudaram (flip A5 + oferta A2 + rotação). 6 das 8 seeds anteriores **deixaram de estalar** (253408, 522654, 570168, 443464, 459302, 586006 — mudança de trajetória, **não** correção); 2 persistem (712710, 538492); o soak pós-Fase-3 revelou **7 novas** (134623, 174218, 372193, 388031, 475140, 681034, 768143). **Total 9/100 jogos, TODOS ciclos de decisão de bots com baralho não vazio (draw 7–92) — zero stalls de exhaustão** (A3 mantém-se; seed 126704 continua a completar). `KNOWN_LIVELOCK_SEEDS` atualizado com os valores reais; scope continua **Fase 5 (A11/A14)**. Taxa: 5/100 (Fase 0) → 8/100 (pós-A3) → 9/100 (pós-Fase 3) — input para priorização da Fase 5.

**Findings fora de scope registados para decisão:**
1. **Bug pré-existente (Fase 1) — CORRIGIDO na sequência por decisão do utilizador (4.1, entra no commit final):** as constantes `RL_*` (`RATE_LIMIT_*_PER_MIN`) eram definidas em `gameSocket.js` mas os handlers usavam literais fixos — as env vars não tinham efeito. Os 6 call sites passaram a usar `RL_CREATE/RL_JOIN/RL_RECONNECT/RL_BOT/RL_SPECTATE/RL_INVITE` (defaults idênticos aos literais anteriores — produção inalterada). Verificado: suite 240/240 e corridas E2E repetidas contra o mesmo servidor com `RATE_LIMIT_*=200` passam (antes falhavam no setup por bucket cheio).
2. **C2 nível 2 é inalcançável em jogo real** com a pontuação atual: o vencedor da ronda 7 marca sempre 0 nela e qualquer outro jogador com cartas vale ≥2 pontos, pelo que o nível 1 (pontos da ronda 7) já separa «quem saiu» de todos os outros. Implementado como especificado (rede de segurança) e testado com estado construído; o nível 3 (vitória partilhada) é o que ocorre na prática entre não-vencedores empatados.
3. **PHASE.BOT inalcançável no modo tap** (ver acima) — o deadlock reportado na Fase 2 só é alcançável em modo popup; o fix foi implementado na mesma (decisão do utilizador) e testado nos dois caminhos.
4. Humano desligado bloqueia o voto da próxima mão até à conversão em bot pelo grace period (2 min) — mesma semântica já aceite no voto de Novo Jogo; após a conversão, qualquer humano volta a clicar para completar o voto (padrão existente).

**Commits:** preview v1 `d40d9a5` e **preview v2 `b5f5ac2`** (ambos só cliente + página de preview) criados e **pushed com autorização**; a **preview v2 foi aprovada pelo utilizador** (2026-12-29). **Commit final criado com autorização do utilizador** (servidor + testes + docs + fix RL_* + remoção da página de preview e do input `previewFase3`); **push autorizado e executado** (`b5f5ac2..e912bc5 main -> main`). **Produção verificada pós-push (2026-12-30):** Vercel HTTP 200 em `/` e em todos os assets, `preview-fase3.html` 404 (remoção live), Render `/health` OK; a divergência de hash do chunk `App` entre build local e Vercel é esperada (`VITE_SERVER_URL` aplicada em build-time — `client/src/socket.js:18`); E2E contra produção todos verdes: PWA 18/18, HOME 11/11, FLOWS OK (após correção do predicado de turno do humano em `D:\Pessoal\tools\browser\flows-test.cjs`, ferramenta fora do repo) e CONTRA-TAP ALL OK.

**Revisão independente do gate (agente read-only `explore`, 2026-12-29):** veredito **APROVADO COM RESERVAS, sem bloqueadores** — as 10 regras verificadas estaticamente com evidência ficheiro:linha, cobertura de teste por regra confirmada, hooks E2E preservados, DTO whitelist mantido, cliente backward-compatible. Findings do revisor e resposta do agente principal:
- **M1 (médio, pré-existente Fase 1):** bug `RL_*`/literais — já registado como finding 1 acima; confirmado independentemente pelo revisor.
- **m1 (baixo):** flake potencial no teste «auto-plays only the discard…» (mão do deal) — **corrigido** na sequência: mão craftada sem contrato no teste (`engine.test.js`), suite re-verificada 240/240. Nota: com o rig de deal determinístico o flake era teórico, mas o teste fica agora robusto por construção.
- **m2 (baixo, presentational):** overlay do flip sem limite de duração (pior caso ~66 s; média ~17 s) e replay a cada refresh durante a ronda 0 — **decisão do utilizador (4.2): MANTER** (sem limite de duração; pacing de 420 ms por carta mantido na v2).
- **Preview v2 (direção do utilizador):** o utilizador aprovou as variantes 2–5 da preview v1 e **rejeitou a v1 do flip** (tira no topo) — pediu cartas a **saírem do baralho e voarem para a zona do jogador**, **pousando à frente dele e empilhando** quando o flip roda várias vezes, até ao K♥. Implementado em `OpeningFlipOverlay.jsx` (v2): voos com a infraestrutura `.card-flight` existente (origem `.draw-pile .pile-card-wrap`, alvo `[data-player-seat]`, pouso deslocado 18% para o centro da mesa), pilhas por seat com offset crescente (cap 4 passos) e z-index crescente, K♥ com contorno dourado, caption de progresso e mensagem final, fade-out final (as cartas «voltam ao baralho»). Tudo `pointer-events:none`. Preview v2 com mesa mock (baralho + 4 seats) e flip de 9 cartas para demonstrar o empilhamento. Verificado: smoke dedicado (voos, 9 pousos, pilhas 3/2/2/2 por seat, 1 K♥ destacado, auto-dismiss, replay) + screenshots; E2E gate re-corridos verdes (flows/home/contra-tap) + PWA 18/18 com o cliente v2. **Preview v2 pushed e aprovada pelo utilizador** (commit de preview, só cliente); a página de preview é removida no commit final.
- **i1–i5 (info):** rig aplicado também no reshuffle pós-flip (efeito colateral documentado); cap `i < 1000` no flip é defesa morta com o baralho standard; cap de 30 passos de `runBotsIfNeeded` e salas só-bots em ROUND_END (semântica aceite, finding 4); C2 nível 2 inalcançável em jogo real (finding 2); PHASE.BOT dormente em modo tap (finding 3).
- **Reservas do revisor fechadas pelo agente principal:** negativos de scope verificados por `git status`/`git diff --stat` (apenas `server/src` 2 ficheiros, `server/tests` 12 + 7 novos, docs 4; `shared/`, `validation.js` (cap 18), `roomManager.js`, `cleanup.js`, cliente fora do commit de preview intocados); execução de testes/build/E2E/soak/PWA executada pelo agente principal (240/240, build OK, PWA 18/18, flows/home/contra-tap verdes, soak 100 sem stalls não registados).

### 2.11 Execução da Fase 4 — Spike A8 e implementação (2026-12-30) — estado real

Executada numa sessão autónoma (prompt `NEXT_SESSION_PROMPT.md`), com **aprovação explícita do utilizador** das 6 decisões pendentes (relatório aprovado + implementação nesta sessão; orçamento loud wall-clock 50–100 ms; worker condicional; mudança de comportamento dos bots aceite como correção; relatório persistido em `docs/`; congelamento dos bots no scope). **Commitada e pushed com autorização (`fb2b045` implementação + `52500ff` docs); deploy verificado em produção** (Vercel HTTP 200, Render /health OK, E2E `pwa-test.cjs`/`home-test.cjs`/`contra-tap-test.cjs` ALL OK). Detalhe completo em `docs/Fase4-A8-relatorio.md`.

**Spike (medições reais, scripts em `D:\Pessoal\tools\fase4-spike`, fora do repo):** baseline 240/240 + build + soak verdes; mapeado o cap de 18 (`validation.js:135` + guarda `gameEngine.js:886`; bots sem cap/orçamento via `findContractMelds`); **falso negativo silencioso provado em produção** (mão de 18 cartas com partição válida 12+3+3 rejeitada pelo `NODE_BUDGET`); remover o cap isoladamente rejeitaria contratos válidos de 24/30 em silêncio; **congelamento de 5,6–6,4 s** no caminho dos bots (sem orçamento); falsos negativos próprios do bot (demos A/B). Alternativas medidas com protótipo validado (cross 300/300): exact-cover + memo + BigInt, motor partilhado, worker thread (condicional). Revisão independente read-only em 2 rondas: veredito final **APROVADO**.

**Implementação (aprovada):** novo motor `server/src/engine/contractSearch.js` (exact-cover anclado + memo com cap + bitmask BigInt; modos `exact` humano / `subset` bots com descritores ordenados e variantes lazy; **deadline wall-clock de 100 ms** com interrupção imediata — exhaustão **LOUD**: `exhausted` + stats, `ERR.CONTRACT_SEARCH_EXHAUSTED` + telemetria `contract_search_exhausted` no humano e nos bots). Cap de 18 **removido** nos dois pontos; `combinations`/`NODE_BUDGET` e `makeTrioCandidates`/`makeSequenceCandidates` removidos; `payloads.js` mantém o bound de transporte de 64.

**Verificação executada:** suite **259/259** (18 testes novos em `contractSearch.test.js` + 2 na `characterization.test.js` em substituição do teste do cap); build do cliente OK; soak `F6_SOAK_GAMES=100` **0 stalls não registados**; E2E local `flows-test.cjs` verde em 2 corridas; benchmarks pós-motor (`results-prod.csv`): pior p95 realista **37,4 ms** (< 50 ms → **worker thread NÃO implementada**, condição da decisão 3 não atingida), contratos >18 válidos abrem em <1,4 ms p95, mãos patológicas abortam **loud a ~100 ms** (antes 5,6–6,4 s de congelamento). **F6-L1 re-caracterizado com valores reais:** 3 seeds persistem com valores idênticos (134623, 174218, 475140), 6 deixou de estalar por mudança de trajetória (não correção), soak sem seeds novas — taxa 3/100 (era 9/100); scope continua Fase 5 (A11/A14).

### 2.12 Fix do flip inicial (A5) — gate de início de jogo (2026-12-30) — registo histórico, commits `ee7c5da`…`c53a0d6`

Bug reportado pelo utilizador (com screenshot): durante a animação do flip da ronda 0 os bots já jogavam, abriam-se janelas de contra e o timer humano corria. Expectativa: «o jogo só começa depois de se decidir quem é o primeiro». **Opção A aprovada pelo utilizador** (gate no servidor com ack + fallback); opção B (só timer no servidor) rejeitada.

**Causa raiz:** `dealRound` faz o flip atomicamente e inicia o jogo de imediato; a animação no cliente dura ~14–38 s e durante essa janela `runBotsIfNeeded` jogava, abriam-se contras e `syncTurnTimer` armava o timer.

**Implementação (registo da altura; depois commitada e pushed):** `openingFlipPending`/`flipAcks` no motor (só ronda 0 com humanos); `ERR.FLIP_PENDING` nas ações; `runBotsIfNeeded`/`syncTurnTimer` param durante o pending; handler `opening_flip_done` (ack de **todos os humanos ligados** + fallback anim+15 s com telemetria `opening_flip_done`/`opening_flip_timeout`); `FLIP_TIMING` em `shared/constants.js` (fonte única cliente+servidor); overlay emite o ack via `onDone`; `FLIP_GATE_ENABLED=0` desativa o gate (E2E locais); revalidação anti-race no loop de bots; `setFlipGateForTests(false)` nos testes legados de socket.

**Verificação executada:** suite **266/266** em 3 corridas (7 testes novos em `flipGate.test.js`); build OK; E2E dedicado `flip-gate-test.cjs` **ALL OK 2x com gate ativo** (bots parados, sem timer/contra, ação direta rejeitada `FLIP_PENDING`, gate abriu por **ack 1 ms após o overlay** — não pelo fallback); regressões com gate desativado: `flows-test.cjs` OK, `contra-tap-test.cjs` ALL OK 3x (1 flake inicial não reproduzido; caminho desativado inerte no código).

**Follow-up (UI de turno durante o flip, pedido do utilizador com screenshot):** enquanto `openingFlipPending` é true no DTO, o cliente suprime TODO o UI de turno — hint vazio, sem lugar ativo destacado, `canDraw`/`canDiscard`/`canContra` falsos (pilhas não clicáveis); a supressão é scoped ao pending (após o flip a UI volta, verificado no E2E). Sincronização motor/gate: `setOpeningFlipGateEnabled` — com `FLIP_GATE_ENABLED=0` o `dealRound` não regista pending (o DTO não pode anunciar um pending que nada limpa); `setFlipGateForTests` sincroniza o motor. Verificação: suite 266/266, build OK, E2E estendido ALL OK com gate ativo (asserções novas de UI durante e após o flip); flake do `contra-tap` confirmado pré-existente por experiência controlada com stash (mesma assinatura no código commitado).

**Decisão B (2026-12-30, escolhida pelo utilizador «B agora + A depois»):** (1) `publicGameStateFor` publica `discardTop: null` enquanto `openingFlipPending` é true — a carta do descarte inicial só é revelada depois da decisão do Rei de Copas; (2) overlay sem counter (caption fixa «A sair do baralho, uma a uma, até ao Rei de Copas») — o counter «Carta X de N» revelava a posição do Rei. Ressalva registada: a sequência completa do flip continua no broadcast `game_state` (visível via devtools); fechar esse vazamento exige a abordagem A (revelação progressiva) — scope detalhado, estimativas e gate proposto em TODO.md, secção «Abordagem A — revelação progressiva do flip» (recomendado: sessão própria após a Fase 5, variante A2). Verificação: suite 266/266, build OK, E2E reescrito (amostragem condicionada ao pending) ALL OK em 4 corridas com asserções novas; sonda de socket confirma o DTO nos dois modos de gate; investigação do flake do `contra-tap` documentada em TODO.md (sem evidência de regressão; validação decisiva em produção após deploy).

**Três bugs do flip/AFK (2026-12-30, decisões do utilizador via formulário):** (1) mãos visíveis durante o flip → `publicGameStateFor` publica `cards: []`/`cardCount: 0` para todos enquanto `openingFlipPending` (padrão B; mãos só no broadcast em que o gate abre); (2) mão desaparecida após AFK → mecanismo C7 (3 tempos esgotados → `convertHumanToBot` limpa `socketId`; o socket ligado recebia DTOs sem viewer e o cliente renderizava mão vazia sem aviso) → servidor emite `seat_taken_over` nos dois sites de conversão e cliente novo `SeatTakenOverModal` (Reclamar/Observar) com deteção de fallback; (3) F5 reanimava o flip → overlay (efeito+render) gateado por `openingFlipPending`. Verificação: suite 266/266, build OK, `flip-gate-test.cjs` estendido ALL OK (mãos escondidas durante/após, F5 sem replay), novo `afk-seat-test.cjs` ALL OK (AFK → modal → reclaim devolve a mão), regressões verdes (`flows-test`, `contra-tap` a 650 ms).

### 2.13 Fase 5 — Bot AI e dificuldade (A9–A14, G3, F1 expandido, F6-L1) — registo histórico, commits `3b68020` + `ceb6333`, follow-ups `316ae91`/`a6af3eb`

**Design aprovado pelo utilizador (4/4 decisões, via formulário, antes de qualquer código de produção):** (1) G3 — seletor de dificuldade no lobby (padrão Medium; todos os bots da sala com o mesmo nível; persistido no estado da sala + DTO; handler `set_bot_difficulty` com rate limit no bucket `bot:`); (2) A9/A10 — bots minimizam pontos da mão (ordem `points` no `contractSearch`, joker=50); (3) A14 — RNG com seed por sala (`botSeed` de `node:crypto` em `createRoom`; mulberry32 em `botRng.js` sobre o estado do jogo): Easy 100% aleatório, Medium ~15% aleatório, Hard ~5% aleatório; (4) A11 — jitter de pacing Easy 300–700 ms, Medium 500–1000 ms, Hard 700–1400 ms (janela de abertura no topo da gama); `BOT_DELAY_MS` faz override em testes/E2E.

**F6-L1 — refinamento do mecanismo aprovado com dados:** a primeira proposta (guarda por contador de turnos sem progresso, N=80) foi REJEITADA pelos dados — rondas normais atingem sequências sem progresso de 74 (medium), 126 (hard), 140 (medium N=200) e 384 (easy N=400) turnos, pelo que qualquer N prático dava falsos positivos (easy N=80: 124/700 rondas terminadas pela guarda, muitas prematuras); totalmente revertida. O utilizador aprovou depois a **guarda por repetição de assinatura (K=30)**: assinatura de estado do bot amostrada após CADA ação de bot (`playBotTurn`/`playBotContraDecision`, gateada por mudança de `game.eventSeq` para não amostar no-ops); K=30 repetições da mesma assinatura → `endRoundByFewestPoints` + evento `cycle_end`. Amostragem turn-only foi rejeitada porque a seed hard 126704 evadia-a (o ciclo repete-se em fase CONTRA). Easy continua aleatório puro entre jogadas legais; a ordem `points` mantém-se.

**Implementação (registo da altura; depois commitada e pushed):** `shared/constants.js` (BOT_DIFFICULTIES, padrão `medium`, labels Fácil/Médio/Difícil); `server/src/engine/botRng.js` NOVO (mulberry32, `nextBotRandom`/`nextBotTimingRandom`, `botStepDelayMs`, BOT_DELAY_RANGES); `contractSearch.js` (opção `order` "default"|"points", `handPoints`, descritores com `jokerCount`, cache por tipo|ordem); `botAI.js` (opts em `chooseDrawSource`/`chooseBestDiscard`/`findContractMelds`; NOVO `buildOpponentModel` com pesos pickupValues+12/pickupSuits+6/meldValues+8); `gameEngine.js` (estado `botDifficulty`/`botSeed`/RNGs/`botSigCounts`; `setBotDifficulty`; `penaltyCardAvailable` + guarda em `playBotContraDecision`; wrappers + funções Inner; `sampleCycleSignature`/`botStateSignature`; SIG_MAP_CAP=8192; `cycleRepeatLimit` padrão 30, env `BOT_CYCLE_REPEAT_LIMIT`, hooks de teste; refactor `endRoundByFewestPoints`; DTO expõe `botDifficulty`; evento `cycle_end`); `roomManager.js` (`botSeed` aleatório por sala); `gameSocket.js` (handler `set_bot_difficulty`; delay de `runBotsIfNeeded` = env `BOT_DELAY_MS` se válido senão `botStepDelayMs`); cliente (`App.jsx` + NOVO `ui/BotDifficultySelect.jsx` com hook `data-bot-difficulty`; estilos em `game.css`; preview `preview-dificuldade.html` + entrada no `vite.config.js`); testes (NOVO `botRng.test.js` + `botDifficulty.test.js`; F1 expandido em `botAI.test.js`; `simulation.test.js` reescrito — `playFullGame(seed,{level,seatLevels})`, soak com `F6_SOAK_GAMES`/`F6_SOAK_LEVEL`, HISTORICAL_CYCLE_SEEDS, teste de integração da guarda na seed 174218 ronda 5).

**Verificação executada (tudo em foreground):** suite **304/304** (38 testes novos; verificada várias vezes, incl. corrida final após E2E); build do cliente OK. **F6 com números reais (código final, determinístico — torneio EvM repetido com resultados idênticos):** soak 100 jogos por nível — easy 0 stalls / 100 gameEnds / 84 cycleGuardEnds em 700 rondas, medium 0/100/8, hard 0/100/15; **0 `contractExhaustions`** em todas as corridas. Seeds históricas (134623, 174218, 475140, 126704) completam nos 3 níveis (a guarda apanha 174218 e 126704 na ronda 5; as outras terminam naturalmente). Torneios (100 jogos cada, lugares 1,2=A / 3,4=B): Easy vs Medium rondas 21–679, campeonatos 0–100, pontos médios 813,2 vs 179,2, 5 cycleGuardEnds em 700 rondas; Medium vs Hard 358–342, campeonatos 52–48, pontos 325,9 vs 322,2, 12 cycleGuardEnds; Easy vs Hard 24–676, campeonatos 0–100, pontos 825,5 vs 184,0, 4 cycleGuardEnds; todos 100/100 gameEnds, 0 stalls. **Performance:** p95 de decisão por nível easy 0,43 ms / medium 0,49 ms / hard 0,44 ms (deadline 100 ms do `contractSearch`); zero `contract_search_exhausted`. **E2E:** NOVO `difficulty-select-test.cjs` **11/11 ALL OK** (seletor no lobby com padrão Medium, mudança para Hard via UI, broadcast do DTO, segundo cliente vê o nível persistido, seletor desaparece após o início, servidor rejeita com INVALID_PHASE); regressões obrigatórias verdes: `flip-gate-test.cjs` **ALL OK** (27 PASS) com gate ativo; `flows-test.cjs` **8/8 OK** com `FLIP_GATE_ENABLED=0` (as falhas observadas antes eram ERRO DE RECIPE — gate ativo faz a animação aleatória de 3–38 s bloquear as esperas iniciais do script; não é regressão do produto); `contra-tap-test.cjs` **ALL OK a 650 ms**; `afk-seat-test.cjs` **ALL OK** (obrigatório: mexeu-se em timers). Nota honesta: uma flake da suite (303/304) observada uma vez sob carga, não reproduzida (304/304 na re-corrida).

**Estado final:** implementação (`3b68020`), docs (`ceb6333`) e follow-ups visuais (`316ae91`, `a6af3eb`) commitados e pushed; preview aprovada e removida. Fases 6 e 7 concluídas; consultar as secções 2.14–2.15 para o estado atual.

### 2.14 Fase 6 — Refatoração estrutural e CSS — estado real consolidado

A Fase 6 foi concluída e pushed no intervalo `00daa1d..43a9f91` (18 commits).
Incluiu E1 com drag por último, E4 (`shared/scoring.js` e `shared/ranking.js`),
E5, E7 (`server/src/socket/{shared,timers,bots,handlers}.js` + entry
`gameSocket.js`), D9/D10 e follow-ups do gate. No fim dessa fase o `App.jsx`
tinha 608 linhas; após a Fase 7 tem **742 linhas**. A suite subiu para **306**
com o modo determinístico por orçamento de trabalho do `contractSearch` nos
testes; produção mantém o deadline wall-clock de 100 ms. O soak foi repetido com
resumos idênticos. O registo de side effects de cleanup ficou centralizado, mas
o `registerCleanupTask("room-sweep")` continua no import de `roomManager.js:67`;
qualquer alteração desse padrão ou dos mapas de timers exige decisão própria.

### 2.15 Fase 7 — D1, UX, spectate e melds — estado real consolidado

**Implementação e decisões:** D1 V1 mobile + proposta A desktop em `0de085b`;
D2/D7 em `25d03fe`; D3 em `e64acd7` (alvos de 32 px, com exceção registada do
«Passo» a 24 px em landscape baixo); scroll Torofun **v3** em `767e41d`;
fullscreen apenas onde a API existe (iOS/iPadOS não suporta a alternativa por
elemente); fix do flip ao rodar em `b28010c`; lote `35c3177` com D5, D6, D11 e
D13–D15. **D4 foi cancelado** — sem toasts novos nem announcements `aria-live`;
mantém-se o toast de link com `role="status"`. **D8 foi revertido em `a3ec7c7`**,
que apagou `offline.html` e removeu a intercetação de navegações do `sw.js` por
partir o recolher das barras no iOS. D12 ficou apenas como regressão; spectate de
salas em lobby não foi aprovado.

**Melds e limpeza final:** os hotfixes `04a6c17`, `95ca911`, `95dedf9` e
`557f512` foram seguidos das previews `9a4de24`, `b712bc5`, `8555f91` e
`01dd528`. O commit `30fc858` publicou apenas `game.css` + `Melds.jsx`:
sequências com janela de 5 cartas, trios com 3, `data-meld-type` e
`data-meld-scroll`, scroll nativo só no `.meld-cards` do grupo e vizinhos
imóveis. `b0f310a` removeu as quatro previews autorizadas; a app manteve os
hashes `App-D7dB4wAl.js`, `game-DgzdD90g.css` e `game-bqZ4LKOT.js`.

**Gate e evidência:** o TODO anterior deixava T06 como pendência documental.
O utilizador testou a app final e declarou **«Testado, tudo ok!»** antes deste
handoff, fechando o aceite da Fase 7. Neste handoff foram repetidos build,
**306/306**, soak 100 **7/7** (100 jogos, 700 rondas, 110 046 passos, 12 cycle-guard, 0 stalls),
a matriz de produção das 7 rondas e dos sete cenários de melds, e PWA 18 checks
antes e depois da limpeza.
O batch E2E/pixel diffs histórico e as issues pré-existentes continuam registados
no TODO; não foi repetido todo esse batch neste handoff e as flakes/stale tests
conhecidas não devem ser apresentadas como regressões novas. A próxima sessão deve
confirmar novamente a baseline antes de editar.

**Decisões que transitam para a Fase 8:** E11 exige profiler e props estáveis —
já existe `memo` em `PlayingCard` e um `useMemo` em `App.jsx`, mas há closures e
objetos inline; E6 exige inventário e aprovação por alvo. `ContraModal`/popup tem
ramos no cliente, no motor e em `RulesModal`; `preview.jsx` duplica um
ErrorBoundary; a página D1 está stale; outras previews públicas continuam vivas.
Room-sweep no import, cleanup de `turnTimers`/`flipFallbackTimers`/
`disconnectTimers`, SW versioning e nova abordagem offline **não estão aprovados**
por omissão.

## 3. Instruções de trabalho obrigatórias

1. Comunicar em PT-PT, de forma concisa e sem emojis.
2. Ler `AGENTS.md`, `IMPLEMENTATION_PLAN.md`, `TODO.md` e `NEXT_SESSION_PROMPT.md` no início. Executar `git status` e `git log --oneline -5`.
3. Antes de trabalho multi-passo, criar um run `paseo-progress`, mantê-lo atualizado com tickets e ticker e fechá-lo no fim.
4. Usar gen-ui para resumos de trabalho no formato de `AGENTS.md` convenção 5: `Card("título", [filhos])`, `Text("texto", tone?)`, `Row([filhos])` e `Icon("nome")`. Top-level só aceita componentes ou texto; `Item`/`ListItem` não existem; `Row` recebe um único array de filhos. Aspas duplas normais, zero backslashes/emojis/aspas simples dentro de strings e zero `+` no título de `Card`; evitar `Choice`; blocos abaixo de 20 000 caracteres.
5. Mudanças visuais que necessitem aprovação devem ser publicadas como preview temporária de produção com URL completo clicável. Commit final só depois de aprovação; remover a preview depois, quando apropriado.
6. Ações destrutivas só com autorização explícita.
7. Testes E2E em foreground e com timeout.
8. Em cada comando Git Bash: `export PATH="$PATH:/c/Program Files/nodejs"`; usar `npm.cmd`.
9. Ordem CSS em `App.jsx`: `theme.css`, `ui.css`, `table.css`, `game.css` por último. Novos tiers vão normalmente no fim de `game.css`.
10. Drag usa pointer events unificados e `document.elementFromPoint`; não reintroduzir HTML5 drag/drop.
11. O servidor é autoritativo. Preservar os hooks E2E: `data-phase`, `data-contra-decider`, `data-contra-role`, `data-card-id`, `data-hand-idx`, `data-meld-player-id`, `data-meld-group-index`, `data-meld-type`, `data-meld-scroll`, `data-table-drop`, `data-my-melds`, `data-player-seat`, `data-bot-difficulty`, `[data-discard-drop]` e os `data-testid` de flip/takeover/saída documentados em `AGENTS.md`/`NEXT_SESSION_PROMPT.md`.
12. Commits: `git add` com caminhos explícitos; verificar `git diff --cached --name-only | grep -i zone`; mensagem em heredoc terminando com:

    ```text
    Generated by Mistral Vibe.
    Co-Authored-By: Mistral Vibe <vibe@mistral.ai>
    ```

13. Não adicionar achado não aprovado ao plano silenciosamente. Trazer essas decisões separadamente ao utilizador.

## 4. Backlog aprovado, com IDs

> **Nota de leitura:** as tabelas abaixo preservam o texto original das
> aprovações; o presente nesses textos não significa que o item continue
> pendente. O estado atual está nas secções 2.14–2.15 e 7.4, em `AGENTS.md` e
> em `TODO.md`.

### 4.1 Regras e bot AI — A1 a A15

| ID | Decisão aprovada |
|---|---|
| A1 | Auto-play também abre melds válidos e encaixa cartas nos melds dos outros. Política partilhada definida no plano aprovado: abrir contrato válido, encaixar em melds públicos, sair se a mão ficar vazia e, caso contrário, descartar a carta de menor utilidade. |
| A2 | Corrigir o opening discard: os bots não podem saltar a oferta inicial. |
| A3 | Deck exhaustion por **reshuffle**: manter a carta de topo do descarte, baralhar o restante descarte para formar novo deck; se não houver cartas suficientes, terminar e pontuar a ronda. |
| A4 | É permitido terminar a ronda sem descarte final quando as cartas restantes formam melds válidos. Exemplo: seis cartas em dois trios podem ser abertas e a ronda termina sem descarte. Vários caminhos do engine já o permitem; adicionar regressão em vez de reimplementar cegamente. |
| A5 | Primeira ronda: virar cartas uma a uma, uma por jogador, até sair o **Rei de Copas**; quem o receber começa. Essas cartas voltam ao deck antes da distribuição. Nas rondas seguintes, o jogador inicial roda para a direita, sem inverter a direção de jogo. |
| A6 | Next round exige voto unânime: todos devem carregar em avançar. Salas com bots precisam de cobertura de teste; se o tratamento do voto dos bots não for inequívoco, pedir esclarecimento antes de alterar o fluxo. |
| A7 | Dois jokers. Verificação apenas: o deck atual já tem 158 cartas e dois jokers. |
| A8 | Remover o cap de 18 cartas, mas somente depois do spike técnico e gate da Fase 4. Sem cap arbitrário novo e sem falsos negativos silenciosos. |
| A9 | Bot deve abrir primeiro melds válidos de cartas altas para se livrar de pontos. |
| A10 | Gastar jokers no contrato de abertura é permitido e desejado quando reduz pontos. |
| A11 | Bot não deve abrir/jogar instantaneamente de forma previsível; timing mais inteligente. |
| A12 | Bot deve ter modelagem de adversários. |
| A13 | Comprar joker em contra é aceitável; o joker é a carta mais importante do jogo. |
| A14 | Bot menos determinístico, com aleatoriedade controlável por seed nos testes. |
| A15 | Teclado fora de âmbito. Interação apenas por toque e rato. |

### 4.2 Segurança — B1 a B9

| ID | Decisão aprovada | Fase |
|---|---|---|
| B1 | Rate limiting por IP; o limite atual por `socket.id` é contornável. Validar a obtenção do IP atrás do proxy da Render sem confiar cegamente em headers. | 1 |
| B2 | Rate limiting de reconnect; `reconnect_room` atualmente não tem limite equivalente. | 1 |
| B3 | Password hashing com salt e comparações em tempo constante; não guardar/comparar passwords em plaintext. | 1 |
| B4 | Comparação de `seatToken` em tempo constante. | 1 |
| B5 | Rotação de invite token, com testes de aceitação do token novo e rejeição do antigo. | 1 |
| B6 | Validação de `groupIndex`: exigir inteiro >= 0 e dentro de `meldedGroups.length` antes de aceder à propriedade, mantendo a rejeição de grupo inexistente. A existência já é rejeitada em `addToMeld`/`addToMeldMany`; falta validar tipo/gama e cobrir strings, `-1`, floats e chaves como `__proto__`/`constructor` em testes. | 1 |
| B7 | `window.__socket` apenas em development. Migrar primeiro todos os scripts E2E que dependem dele em produção (41 no inventário histórico; 42 na recontagem read-only desta revisão; recontar na Fase 9). | 9 |
| B8 | Verificação de colisão ao gerar códigos de sala; atualmente `rooms.set(code, game)` não verifica colisão. | 1 |
| B9 | CORS fail-closed. Confirmar `CLIENT_ORIGIN` na Render antes de ativar, no mesmo deploy. Health checks sem `Origin` continuam permitidos. | 9 |

**B7 e B9 não são para ativar na Fase 1.** A sequência final está na Fase 9.

### 4.3 Robustez — C1 a C8

| ID | Decisão aprovada |
|---|---|
| C1 | Schemas de validation para payloads de ações. |
| C2 | Desempate final modificado/aprovado: menos pontos na ronda 7; se persistir, quem saiu nessa ronda; se persistir, vitória partilhada. |
| C3 | Rejeitado: manter `scores: Array(7)`. |
| C4 | Bounds check em `dealRound`. |
| C5 | Rejeitado: manter o reset do log a cada ronda. |
| C6 | Filtrar erros de `drawDeckDirect`, incluindo `Monte vazio`, para o tratamento de fluxo adequado em vez de os deixar escapar como erros inesperados. |
| C7 | Após a terceira falha consecutiva de timeout, escalar para conversão em bot em vez de rearmar o timer indefinidamente. |
| C8 | Revalidar bots/estado depois de `awaits`, porque `runBotsIfNeeded` pode capturar estado antes da espera. |

### 4.4 UX e acessibilidade — D1 a D18

| ID | Decisão |
|---|---|
| D1 | Desktop/ecrãs grandes: proposta A, rank + naipe empilhados nos dois cantos, pip central inalterado. Mobile: direção B desejada, mas layout atual rejeitado; nova preview obrigatória com exatamente um indicador de naipe por faixa visível. Proposta C não selecionada. **Estado: V1 mobile + proposta A implementados em `0de085b`; entrada de preview pendente apenas de decisão de cleanup na Fase 8.** |
| D2 | Correções de contraste WCAG AA. |
| D3 | Alvos de toque de 44 px. |
| D4 | Toast de sucesso + `aria-live`. **Estado: cancelado pelo utilizador em 2026-12-31; não implementar. Mantém-se apenas o toast de link com `role="status"`.** |
| D5 | Modais acessíveis. |
| D6 | Reduced motion. |
| D7 | `lang` e `color-scheme` em `client/index.html`. |
| D8 | Offline fallback. Versionamento/update do service worker é um achado separado e só entra se for aprovado. **Estado: fallback implementado em `35c3177` e revertido em `a3ec7c7`; `offline.html` apagado e `sw.js` sem intercetação de navegações. Não reimplementar sem nova decisão.** |
| D9 | Tier para tablet em portrait. |
| D10 | Cap de largura em landscape. |
| D11 | Claim apenas de lugares genuinamente vazios. Proteger lugares humanos ligados **ou desligados**; nunca permitir takeover indevido de um lugar humano. |
| D12 | Verificação/regressão apenas: a entrada `Ver jogo` na lista do lobby para salas **em jogo**, incluindo password, já existe em `NewLobby.jsx` e `App.jsx`. Não reimplementar. Alargar spectate a salas ainda em fase de lobby não foi aprovado e exige decisão separada. |
| D13 | Confirmação de saída. |
| D14 | Indicador de disconnect. |
| D15 | Consistência de badges. |
| D16 | Rejeitado: som/vibração. |
| D17 | Rejeitado: light theme. |
| D18 | Rejeitado: tutorial interativo. |

### 4.5 Refactoring e testes — E1 a E12 e F1 a F6

| ID | Decisão aprovada |
|---|---|
| E1 | Extração de hooks do cliente, pela ordem: session, room list, spectate, flights, animations, selectors; drag por último. Um commit por extração. |
| E2 | Eventos estruturados em dual-format durante a migração. O cliente atualmente interpreta logs PT para animações; não remover esse comportamento antes de migrar consumidores. |
| E3 | Códigos de erro estruturados; o cliente atualmente compara strings de erro. Manter mensagens PT amigáveis. |
| E4 | Deduplicação partilhada. |
| E5 | Tokens e consolidação de tiers CSS. |
| E6 | Remoção de código morto apenas com inventário seguro e âmbito aprovado. `ContraModal`/popup e `preview.jsx` exigem confirmação explícita de remoção. |
| E7 | Modularização de `gameSocket`. |
| E8 | Storage e outros side effects fora do render. |
| E9 | Constantes `PHASE` partilhadas. |
| E10 | `startCleanup` para cleanup/intervalos de startup. Não inclui cleanup dos mapas `turnTimers`/`disconnectTimers` por sala, que é um achado separado não aprovado. |
| E11 | Memoização somente depois de props estáveis, com profiler antes/depois. |
| E12 | ErrorBoundary partilhado. **Estado: implementado na Fase 0 (`5b8d1b4`)**; ver secção 2.6. |
| F1 | Testes de `botAI`, expandidos na Fase 5. |
| F2 | Testes de round end/scoring/`GAME_END`. |
| F3 | Testes de `gameSocket`. |
| F4 | Testes de `roomManager`. |
| F5 | Testes de visibilidade de spectator, incluindo ausência de fuga de cartas privadas. |
| F6 | Simulação de jogo completo e soak tests sem deadlocks/moves ilegais. |

Cobertura de caracterização adicional aprovada no plano: `meldCards`, `reorderHand`, `addToMeld` e `addToMeldMany`.

### 4.6 Features — G1 a G8

| ID | Decisão |
|---|---|
| G1 | Rejeitado: histórico de partidas. |
| G2 | Rejeitado: replay. |
| G3 | Aprovado: níveis de dificuldade de bot. Matriz do plano: Easy = moves legais aleatórios; Medium = heurística melhorada; Hard = modelagem de adversários e timing. |
| G4 | Incluído no planeamento da Fase 10 como F10.11 por decisão expressa em 2027-01-01. A preview `41655c9` é apenas visual; implementar somente depois de desenho, preview e autorizações próprios. |
| G5 | Rejeitado: quick reactions. |
| G6 | Rejeitado: perfis. |
| G7 | Rejeitado: torneios. |
| G8 | Rejeitado: chat de spectators. |

## 5. Achados ainda não aprovados

Estes itens não fazem parte do scope comprometido. Recomendações não são autorização:

| Achado | Recomendação |
|---|---|
| Cleanup dos mapas `turnTimers`, `flipFallbackTimers` e `disconnectTimers` quando uma sala é removida pelo reap | Continua não aprovado; só implementar com scope e testes explicitamente aprovados. O `registerCleanupTask("room-sweep")` no import também requer decisão separada. |
| Versionamento e update do cache do service worker | PWA hardening separado, só com aprovação explícita. `CACHE` atual é fixo (`continental-static-v1`), com `skipWaiting()` e `clients.claim()`; D8/offline foi revertido em `a3ec7c7` e não deve ser reintroduzido por omissão. |
| Privacidade da room list | `listRooms()` expõe host e metadata; avaliar rate limiting e host opcional/removido. Requer decisão porque a visibilidade de salas em jogo foi pedida anteriormente. |
| Performance CSS | Medir na Fase 0; agendar apenas com evidência. |
| Zoom 200%, tipografia e `pendingAction` no lobby | Decidir scope antes de UX. |
| CI | Opcional e por decidir. |
| Contagem de testes em `DEPLOYMENT.md` | Atualizada nesta revisão para **302/302** após a Fase 8 e os hotfixes, build 78 módulos e PWA 20 checks local e em produção; o soak 100 7/7 é o resultado histórico da Fase 8. Manter atualizada em cada fase. |

## 6. Plano de fases aprovado

> **Nota de leitura:** esta secção preserva o scope e os gates originais. O
> estado de execução está nas secções 2.6–2.15 e no registo de deploy da Fase 8;
> o inventário E2E read-only desta revisão é de **146 scripts `.cjs` / 42 com
> `window.__socket`** e deve ser recontado na Fase 9.

### Fase 0 — Fundação de testes e medições

**Esforço:** 3–5 dias.  
**Scope da nova sessão:** executar apenas esta fase inicialmente.

- Implementar F1–F6 e testes de caracterização de `meldCards`, `reorderHand`, `addToMeld` e `addToMeldMany`.
- E10 `startCleanup`, sem cleanup dos mapas de timers por sala; E12 ErrorBoundary partilhado.
- Depois do build, correr os 18 checks PWA contra `vite preview` local, porque E12 toca em `main.jsx`; parar o preview e não fazer deploy.
- Baseline visual em 360, 390, 740 landscape, 1180 e 1280+.
- Inventariar os scripts E2E e confirmar os que usam `window.__socket` (valores históricos da Fase 0: 72/12; inventário atual: **145/41**, a recontar na Fase 9).
- Medir CSS, service worker e mapas de timers; triagem dos achados ainda não decididos.
- Executar simulações baseline e procurar deadlocks.

**Gate:** testes atuais e novos verdes; build do cliente verde; simulações baseline sem deadlock; baseline visual e inventário guardados; 18 checks PWA verdes contra `vite preview` local depois do build, sem deploy; lista separada de decisões por tomar; esforço das fases seguintes reestimado com evidência.

### Fase 1 — Contratos e segurança de base

**Esforço:** 5–8 dias.  
**Dependência:** gate da Fase 0.

- E2 eventos estruturados em dual-format; E3 códigos de erro; E9 constantes `PHASE`.
- B1–B6 e B8.
- C1 schemas de payload; C4 bounds; E8 storage fora do render.
- Migrar consumidores de logs/erros sem quebrar animações ou mensagens PT.

**Gate:** testes de payload/reconnect/password; animações e E2E em dual-format; identidade por tab preservada. B7/B9 permanecem para a Fase 9.

### Fase 2 — Deck e fluxo de turno

**Esforço:** 2–4 dias.  
**Dependência:** Fase 1.

- A3 através de um único `drawFromDeck` para humano, bot, contra, penalização, auto-play e oferta inicial.
- Reshuffle mantém o topo do descarte; se não houver cartas suficientes, a ronda termina e é pontuada.
- C6/C8 e C7 com escalação na terceira falha consecutiva.

**Gate:** exhaustion forçado em todos os caminhos; nenhum loop infinito; simulation soak verde. Cleanup dos mapas de timers só se aprovado separadamente.

### Fase 3 — Regras centrais

**Esforço:** 4–6 dias.  
**Dependência:** Fase 2.

- A2 correção da oferta inicial.
- A1 com a política partilhada aprovada.
- A4 regressão em todos os caminhos sem descarte final.
- A5 Rei de Copas e rotação do jogador inicial; derivar ordem de turno e penalização de contra do estado, não de `seat1` fixo.
- A6 voto unânime; C2 desempate misto; A7 apenas verificação.
- Deadlock `phase=BOT` com turno de humano no claim/reclaim do seat ativo
  (decisão do utilizador registada na Fase 2, secção 2.9).

**Gate:** um teste por regra; simulações completas; contra e reconnect cobertos. Esclarecer voto de bots se necessário antes de mudar o fluxo.

### Fase 4 — Validação sem cap de 18

**Esforço:** 3–5 dias de spike + 3–5 dias condicionais.  
**Dependência:** Fase 3.

- Avaliar exact-cover com memoization por representação da mão/jokers e validador partilhado humano/bot.
- Avaliar worker thread para não bloquear o event loop.
- Se for usada bitmask, suportar mais de 32 cartas, por exemplo com `BigInt`; não usar bitwise de 32 bits.
- Benchmarks com 13/18/24/30 cartas e mãos adversariais de mesmo naipe/jokers.
- Medir p95, memória e bloqueio do event loop.

**Gate:** relatório técnico aprovado pelo utilizador **antes** de remover a rejeição dos 18. Sem cap arbitrário e sem falsos negativos silenciosos. Se o gate falhar, manter o cap e apresentar alternativas.

### Fase 5 — Bot AI e dificuldade

**Esforço:** 3–5 dias.  
**Dependência:** Fase 4 ou decisão documentada se o spike alterar o plano.

- F1 expandido; A9–A14; G3.
- Aleatoriedade com seed para testes reprodutíveis.
- Matriz Easy/Medium/Hard conforme secção 4.6.

**Gate:** matriz de dificuldade aprovada; torneios F6; zero jogadas ilegais/deadlocks; performance aceitável.

### Fase 6 — Refatoração estrutural e CSS

**Esforço:** 4–6 dias.  
**Dependência:** Fase 5.

- E1 hooks na ordem definida; drag por último; um commit por extração.
- E4 deduplicação partilhada; E7 módulos de `gameSocket`.
- E5 tokens/tiers CSS; D9 portrait-tablet; D10 cap landscape.

**Gate:** suite completa de drag; pixel diffs nas cinco views limitados às mudanças intencionais D9/D10; imports do servidor sem side effects.

### Fase 7 — D1, UX e spectate

> **Estado (2026-12-31): concluída e aceite pelo utilizador.** O texto abaixo
> preserva o scope original; o resultado real, incluindo D4 cancelado, D8
> revertido e melds 5/3, está na secção 2.15.

**Esforço:** 4–7 dias + esperas de aprovação.
**Dependência:** Fase 6.

Primeiro entregável: **nova preview mobile D1**, não código de produção:

- V1: índice apenas no canto; esconder o pip.
- V2: apenas rail; remover naipe do canto e usar rail de 14 px.
- V3: índice bottom-left; remover naipe do canto superior e esconder pip.
- Exatamente um indicador de naipe por faixa visível.
- Testar rank 10, primeira/do meio/última carta, seleção, rotação, threshold e os quatro casos reais.
- Preferir media queries com scope em vez do flag JS compact para evitar threshold flapping.
- Implementar só depois de o utilizador escolher a variante. Desktop A mantém os dois naipes de canto e o pip central.

Depois: implementar D2–D8, D11 e D13–D15. D9/D10 já foram tratados na Fase 6. D12 é apenas verificação/regressão da entrada `Ver jogo` já existente para salas em jogo; não alargar a salas em lobby sem nova decisão.

**Gate:** aprovação explícita do D1; WCAG/axe; E2E de spectate, incluindo a entrada D12 existente; 18 checks PWA; suites de drag/contra verdes.

### Fase 8 — Memoização e limpeza

**Esforço:** 2–3 dias + aprovações; reestimar depois do profiler e do inventário.
**Dependência:** Fase 7 aceite pelo utilizador; baseline repetida no handoff.

O primeiro entregável é **inventário + profiler + plano de remoções para aprovação**, não código de produção:

- E11 apenas com props estáveis e profiler antes/depois. Já existe `memo` em `PlayingCard` e `useMemo` em `App.jsx`, mas há props instáveis; estabilizar só alvos medidos e aprovados, sem memoização global.
- E6 apenas com inventário seguro, referências `ficheiro:linha` e aprovação por alvo.
- `ContraModal`/popup e `preview.jsx` só com confirmação explícita. O popup tem ramos no cliente, no motor e em `RulesModal`; a remoção tem de decidir o destino de `CONTRA_MODE` e desses ramos.
- A entrada temporária D1 pode ser removida depois da implementação aprovada (condição cumprida em `0de085b`), mas a execução e os ficheiros exatos devem ser confirmados no gate. A página atual está stale.
- Inventariar e decidir separadamente `preview.html`/`preview.jsx`, `diag-viewport.html`, `preview-announcements.html`, `preview-compact-landscape.html`, `preview-d2d3.html`, `preview-landscape-fix.html` e `preview-popup.html`.
- A preview de chat permanece intocável enquanto o chat estiver adiado. As quatro previews removidas em `b0f310a` não devem ser processadas novamente.
- Room-sweep no import, cleanup de mapas de timers, SW versioning/offline, abordagem A do flip e B7/B9 **não entram por omissão**; exigem decisão separada.

**Gate:** profiler antes/depois com números; props estáveis antes de memoizar; scopes de remoção aprovados; regressões verdes; build sem as entradas removidas; app e chat intactos em produção; 404 apenas das páginas cuja remoção foi aprovada; documentação atualizada e checklist de testes manuais.

### Fase 8 — execução local registada (2026-12-31)

> Registo histórico anterior ao deploy; para o estado atual ver a secção
> «Fase 8 — deploy e hotfixes» abaixo.

A implementação aprovada foi commitada localmente por alvo: `d2cf3b5` (popup/tap), `94503d4` (HTML5), `5462d3e` (preview geral), `a533738` (D1) e `97bcf7e` (seis estáticas), sem push/deploy. E11 ficou sem alteração por decisão baseada no profiler; o popup e os ramos `PHASE.BOT` foram removidos, ficando apenas o contra tap e sem o CSS órfão do modal. Foram removidas as entradas `preview`/`previewD1`, as seis previews estáticas aprovadas e os handlers HTML5 legados; `preview-chat.html` foi preservado. O C7 passou para um processo de teste próprio para isolar `CONTRA_DECISION_MS=80`.

Resultado local: **302/302 testes**, build **78 módulos**, soak **7/7** (100 jogos, 700 rondas, 110 046 passos, 12 cycle-guard, 0 stalls), E2E de flows/home/flip/AFK/dificuldade/contra/drag/ghost/D12 verdes e PWA **20/20** no script atual. Suite, build e soak foram repetidos depois dos commits, no HEAD `97bcf7e`, com os mesmos resultados. Os quatro testes exclusivamente popup explicam a redução de 306 para 302. Detalhe, limitações, inventário externo, reestimativa e checklist manual estão na secção da Fase 8 em `TODO.md`.

Pendências de release: push/deploy exige nova autorização explícita. Depois do deploy, verificar app/chat, 404 das previews removidas e smoke de produção. Os 27 scripts históricos com URLs de previews removidas e os blocos popup-only externos ficam para decisão de migração. Room-sweep/timers, SW/offline, flip A, chat, B7/B9 e expansão de D12 não foram implementados; a Fase 9 não foi iniciada.

### Fase 8 — deploy e hotfixes (estado atual, 2026-12-31)

A Fase 8 e a documentação `cbbc9ee` foram pushed, seguidos de `8259290`
(credenciais na reconexão), `59e8803` (preview temporária do joker) e `29a9177`
(CSS final e remoção da preview). HEAD e `origin/main` estão em `29a9177`.

Verificação registada: **302/302 testes**, build **78 módulos**, flows/home/flip
gate OK, PWA **20/20** local e em produção, assets `index-CkKVWsjA.js` e
`index-PNEeg89d.css`, CSS público com o mesmo SHA-256 do build validado, Render
`/health` 200 e Socket.IO sem erros de página. Não foram criadas salas em
produção. As previews inventariadas nesta revisão e `offline.html` devolvem 404;
`preview-chat.html` devolve 200. O soak 7/7 corresponde à Fase 8 e não é
apresentado como repetido depois de cada hotfix.

### Fase 9 — Segurança final e release

**Esforço:** reestimativa Q2 A de **6–12 dias úteis**, mantida como registo de planeamento; T01–T10 e a execução de T11 estão concluídos. Q18 B encerrou a fase; Q19 A autorizou a publicação documental em tarefa separada, sem nova estimativa ou scope de código.
**Estado atual (pós-release):** T01–T10 concluídos, com B7 `6079883`, B9 `535582b` e regressões provadas; Q11 A/Q12 A registadas. Q16 A publicou o código até `edad235`; produção está pós-B7/B9, com validações read-only e checklist manual 1–4 concluídos no Lote 17. Q18 B encerrou T11; Q19 A autorizou depois a publicação documental, com decisões registadas no Lote 18.
**Dependência cumprida:** Fase 8 e hotfixes publicados; matriz validada (Q1 A) e execução autorizada por instruções explícitas.

Scope aprovado original (preservado como histórico):

1. Recontar e migrar todos os scripts `window.__socket` (41 no inventário histórico de 2026-12-31; 42 na recontagem read-only desta revisão).
2. Ativar B7 development-only.
3. Confirmar `CLIENT_ORIGIN` na Render.
4. Ativar B9 fail-closed no mesmo deploy.
5. Manter health checks sem `Origin` permitidos.
6. Correr F6 completo, testes do servidor, build, E2E smoke, PWA, room-list/home, verificação de asset hash e plano de rollback.

**Gate original:** nenhum `window.__socket` em produção; origem errada rejeitada; suite completa verde.

#### Detalhamento de planeamento — histórico (execução real nos Lotes 1–18 da matriz)

> As formulações de «não autorizada», «ainda não implementado» e «por validar»
> abaixo pertencem ao planeamento. O estado atual está no topo desta secção e
> nos Lotes 16–18 de `FASE9_E2E_MATRIX.md`.

1. **Matriz E2E por script.** `FASE9_E2E_MATRIX.md` foi preparada a partir de
   146 `.cjs` e 42 com `window.__socket`: propõe 20 migrações, 19 testes apenas
   em `vite dev` e 3 arquivamentos. O núcleo histórico reconciliado tem 27
   scripts — 23 navegações HTTP + 2 de `offline.html` + 2 popup-only — e os
   restantes casos ficam num anexo. Há 19 `.onevent`, 16 `.emit` e 15 `.on(`;
   destes últimos, só 8 são escutas do socket. A matriz deve ser recontada por
   nomes na implementação e **só migrar depois de o utilizador a validar**. Antes
   da primeira edição externa, fazer cópia de todos os `.cjs` e `.mjs` do topo,
   com hashes e manifesto; o backup do repositório não os cobre.
2. **Limite da migração.** Q17 A mantém a injeção `.onevent` apenas em `vite dev`;
   os testes de produção passam a UI/DOM ou cliente Socket.IO próprio. Não criar
   outro global público nem enfraquecer asserções para fazer o gate passar.
3. **B7.** Q7 A aprova `import.meta.env.DEV` estrito, sem opt-in ou global
   substituto, preservando `socket`/`SOCKET_URL`. Como `DEV` é falso em
   `vite preview`, os testes que ainda precisarem do handle usam `vite dev`.
   Provar com grep de `dist/assets`, runtime `undefined` em produção, controlo
   positivo em `vite dev` e E2E antes/depois, somente depois da matriz validada.
4. **B9.** No pré-voo, confirmar `NODE_ENV=production` e o `CLIENT_ORIGIN` real
   na Render. Q18 B regista apenas a origem Vercel como presumida, assume que
   não existe domínio personalizado e exige confirmação final antes do deploy;
   não confirma os valores atuais. Alterar o fallback de env em falta e testar
   origem permitida, errada, sem `Origin` e env em falta em HTTP, polling e
   WebSocket. Q19 A exige avaliar `allowRequest` e, se necessário, `io.use` com
   a mesma allowlist. Q20 A aprova resposta 403 limpa, extração de `corsOrigin`
   para um módulo testável e `cors.test.js`; nada disto está implementado ainda.
5. **Release e rollback.** Q22 A aprova a direção env-primeiro e rollback
   documentado para Vercel/Render/env. A proposta atual é **8–16 dias úteis**,
   a confirmar nos três pilotos; os 2–4 dias originais ficam para o histórico. Reverter só o código B9 com env
   mantida não reabre origens; uma origem legítima bloqueada corrige-se na env.
   Registar a perda de salas no restart/sleep da Render. Q13 A limita testes em
   produção a verificações read-only, sem criar salas. A regressão local inclui
   um jogo completo de quatro clientes, com sete rondas e `GAME_END`.
6. **Decisões registadas e exclusões.** Q21 A mantém a Abordagem A/A2 do flip
   fora da Fase 9, para uma sessão própria quando agendada. Q23 A confirma as
   exclusões: chat, D4/D8/SW, room-sweep/timers, expansão D12, privacidade da
   room list, performance CSS, zoom/tipografia/`pendingAction` e CI ficam fora,
   salvo exceção expressa. Q24 A autoriza apenas o commit local separado dos
   seis Markdown, sem PDFs, push ou deploy.

Os critérios por script estão em `FASE9_E2E_MATRIX.md` e o detalhe operacional
em `TODO.md`, secção «Fase 9 — scope validado; implementação não autorizada».
Nada nesta subsecção inicia a Fase 9 nem autoriza migração, implementação,
commit, push ou deploy.

## 7. Notas técnicas e riscos que a implementação deve preservar

As referências de linhas abaixo vêm da auditoria e podem mudar; confirmar com leitura e `grep` antes de editar.

> **Nota de estado (2026-12-31):** as secções 7.1–7.3 preservam a auditoria
> histórica anterior às Fases 1–6; não são o estado atual do código. Para o
> estado atual usam-se as secções 2.14–2.15, o `AGENTS.md` e leitura direta dos
> módulos atuais. A secção 7.4 foi atualizada abaixo.

### 7.1 Validação e A8

- `server/src/engine/validation.js`: rejeição de 18 cartas perto da linha 135; `NODE_BUDGET = 50000` perto da linha 143.
- As combinações recursivas atuais podem explodir combinatorialmente.
- `server/src/engine/botAI.js`: `findContractMelds` não tem um node budget equivalente.
- Remover apenas o check de 18 sem substituir o algoritmo seria inseguro.

### 7.2 Deck, turnos e scoring

- `server/src/engine/gameEngine.js`: `dealRound` fixa `game.turn = "seat1"` perto da linha 315.
- `drawDeckDirect` lança `"Monte vazio"` perto da linha 328.
- Compra de contra faz push da carta e penalização perto das linhas 417–418.
- `nextRound` não tem voto unânime exceto em `GAME_END`.
- `buildFinalRanking` desempata atualmente por índice de seat.
- `autoPlayTurn` não abre melds.
- Verificar também assunções estáticas de ordem/penalização, incluindo uso de `FREE_DISCARD_FROM`, antes de implementar A5.

### 7.3 Socket, salas e segurança

- `server/src/socket/gameSocket.js`: `turnTimers` perto da linha 33; `disconnectTimers` perto da linha 123; rate limit atual por `socket.id`; `reconnect_room` sem limite equivalente; cleanup module-level por `setInterval` perto das linhas 167–173; `runBotsIfNeeded` captura `current` antes de await perto das linhas 254–255; falha de timeout pode rearmar perto das linhas 100–121.
- `server/src/rooms/roomManager.js`: `createRoom` sem collision check perto da linha 60; password plaintext perto da linha 76; sweep interval module-level perto das linhas 33–44; `spectateRoom` aceita password mas não inviteToken; `listRooms()` expõe metadados públicos.
- `server/src/engine/gameEngine.js`: `addToMeld` e `addToMeldMany` já rejeitam grupo inexistente perto das linhas 504–505 e 527–528. B6 deve validar tipo/gama antes de `target.meldedGroups?.[groupIndex]`, incluindo chaves herdadas como `__proto__`/`constructor`, e não duplicar a verificação de existência.
- `server/src/server.js` + `server/src/cors.js`: B9 implementada no commit `535582b` e publicada — allowlist estrita, fail-closed sem `CLIENT_ORIGIN` em produção, 403 JSON limpo e `allowRequest` para polling/WebSocket; 25 testes, suite 327/327. Produção pós-deploy devolve 403 HTTP/polling para origem negada e 400 `Forbidden` no WebSocket negado; origens permitidas e ligações reais passaram no Lote 17. Env confirmada pelo utilizador: Render `NODE_ENV=production`, `CLIENT_ORIGIN` com três origins; Vercel `VITE_SERVER_URL=https://continental-game-mp.onrender.com`.
- `client/src/socket.js`: B7 implementada no commit `6079883` e publicada — `window.__socket` só com `import.meta.env.DEV`, sem opt-in; build local sem handle, preview `undefined`, dev positivo. Produção serve `index-CjwTsvy-.js` com zero `__socket`; as provas runtime automatizada e manual confirmaram `undefined` com a app funcional no Lote 17.

### 7.4 Cliente, CSS e D1 — estado atual

- `client/src/ui/PlayingCard.jsx`: D1 está implementado com rank + naipe nos cantos e pip central; o componente está envolto em `memo` na linha 58. A proposta B antiga continua rejeitada.
- `client/src/App.jsx`: **720 linhas** no HEAD `29a9177`; imports CSS na ordem `theme.css` → `ui.css` → `table.css` → `game.css`. Existe um `useMemo` em `positions` (linha 369); E11 ficou sem alteração após o profiler e aprovação explícita, sem memoização global.
- O contra é **apenas tap** no HEAD atual: `CONTRA_MODE`, `ContraModal`, os ramos popup do motor/`RulesModal`, `PHASE.BOT` e `normalizeActiveSeatPhase` foram removidos com aprovação explícita. Não reintroduzir sem nova decisão; os hooks `data-phase`/`data-contra-*` mantêm-se.
- `client/src/styles/game.css` tem **1084 linhas** e `client/src/ui/Melds.jsx` **48**. No hotfix `29a9177`, o joker passou a usar as mesmas larguras e margens das outras cartas, incluindo margem zero na primeira posição; cor, estrela, memoização e hooks foram preservados.
- `client/src/ui/NewLobby.jsx` e `App.jsx` mantêm D12 para salas em jogo, incluindo password. Apenas regressão; não alargar a lobby.
- `client/src/main.jsx` já tem ErrorBoundary de produção (E12) e `client/index.html` já tem `lang` e `color-scheme` (D7).
- `client/public/sw.js`: cache fixo `continental-static-v1`, `skipWaiting()`, `clients.claim()` e cache-first apenas para `/assets/`; sem intercetação de navegações e sem `offline.html` (D8 revertido).
- Melds: janelas de 5/3 cartas, scroll apenas no `.meld-cards` marcado e hooks `data-meld-type`/`data-meld-scroll`; preservar a legibilidade de valor/naipe e a imobilidade de zonas/vizinhos.
- A entrada D1 (`preview-d1.html`, `src/preview-d1.jsx`, `styles/preview-d1.css`, input `previewD1`), `preview.html`/`preview.jsx`, as seis previews públicas aprovadas e a preview temporária do joker foram removidas; o build final só tem `index`. Os URLs inventariados nesta revisão foram verificados com 404 em produção em 2026-12-31. Chat (`preview-chat.html`) permanece com 200 e intocável fora de F10.11 aprovado.

### 7.5 Ordem de refactoring

- Testes/baseline antes de regras.
- Eventos estruturados/códigos de erro antes da extração de hooks.
- CSS/tiers antes de UX/D1.
- Extração do drag por último em E1.
- Memoização depois de props estáveis.
- CORS e `window.__socket` por último.
- A8 e D1 já estão implementados; E11 só depois de props estáveis e E6 só com inventário/aprovação por alvo.

## 8. Estratégia de verificação e release

Comandos base em Git Bash:

```bash
export PATH="$PATH:/c/Program Files/nodejs"
cd /d/Pessoal/projects/continental-game-mp/server && npm.cmd test
cd /d/Pessoal/projects/continental-game-mp/client && npm.cmd run build
```

Na Fase 0, depois do build, servir o cliente com `npm.cmd run preview -- --host 127.0.0.1` num background process e correr em foreground, com timeout:

```bash
export PATH="$PATH:/c/Program Files/nodejs"
timeout 120 node /d/Pessoal/tools/browser/pwa-test.cjs http://127.0.0.1:4173/
```

Parar o preview no fim. Não é necessário nem autorizado fazer deploy só para este check.

Cada fase deve:

1. Ler os ficheiros afetados e testes antes de editar.
2. Adicionar testes que reproduzam o comportamento aprovado.
3. Executar testes do servidor e build do cliente.
4. Executar os E2E afetados em foreground com timeout.
5. Para mudanças visuais sujeitas a aprovação, publicar preview temporária e enviar URL completo.
6. Só commitar depois do gate aplicável e com autorização explícita; usar paths explícitos no `git add` e verificar Zone.Identifier. Não misturar a documentação do handoff com commits da Fase 0; sem autorização, apresentar o diff e deixar tudo por commitar.
7. Atualizar `TODO.md` e este plano com o estado real, sem marcar como feito o que não foi executado.
8. No release final, verificar hashes de assets, CORS, ausência de `window.__socket`, PWA e rollback.

## 9. Sequência histórica da Fase 8 — não usar como prompt atual

1. Ler integralmente `AGENTS.md`, `IMPLEMENTATION_PLAN.md`, `TODO.md`, `NEXT_SESSION_PROMPT.md`, `README.md` e `DEPLOYMENT.md`.
2. Executar `git status` e `git log --oneline -5`; preservar a documentação do handoff e os três PDFs untracked.
3. Confirmar baseline real antes de editar: **306 testes + build + soak `F6_SOAK_GAMES=100`**; registar os resultados, sem assumir os valores deste handoff.
4. Criar run `paseo-progress` específico da Fase 8 e inventariar os scripts E2E atuais (145 `.cjs`, 41 com `window.__socket` em 2026-12-31; recontar).
5. Produzir profiler E11 e inventário E6/previews com `ficheiro:linha`, incluindo props instáveis, `ContraModal`/motor/`RulesModal`, entradas Vite e ErrorBoundaries duplicados.
6. Obter aprovação explícita por alvo antes de estabilizar props, memoizar ou remover código; chat, room-sweep/timers, SW/offline, flip A e B7/B9 ficam fora sem decisão própria.
7. Implementar apenas o scope aprovado, com testes/regressões e documentação atualizados; remover entradas Vite e referências órfãs em cada cleanup autorizado.
8. Apresentar profiler antes/depois, gate, decisões pendentes, reestimativa e checklist manual. Não avançar para a Fase 9 sem nova instrução e prompt próprio.

## 9.1 Preparação histórica da Fase 9 — artefactos e validação (estado atual no topo)

1. Depois de instrução explícita do utilizador, foram preparados localmente,
   em 2027-01-01, `FASE9_E2E_MATRIX.md` e o prompt da Fase 9 em
   `NEXT_SESSION_PROMPT.md`. Na altura as alterações estavam por commitar; agora
   estão commitadas localmente, com o intervalo de seis commits na nota no topo.
2. A matriz propõe 20 migrações, 19 testes em `vite dev` e 3 arquivamentos,
   com o núcleo histórico de 27 e estimativa inicial de **8–16 dias úteis**.
   O prompt exige validação antes da baseline, cópia de todos os scripts
   externos, três pilotos e os gates B7/B9, HTTP, polling e WebSocket.
3. A implementação só começa noutra sessão, depois de o utilizador validar a
   matriz e enviar instrução explícita. Q21 A mantém a Abordagem A do flip
   fora; Q23 A mantém as restantes exclusões. Não incluir estes temas por
   omissão nem fazer push/deploy sem autorização própria.

## 10. Validação do handoff original

- Checks mecânicos executados na sessão de documentação: cobertura de todos os IDs A1–G8, fases 0–9, referências Markdown existentes, paths/comandos, caracteres inesperados, tokens de geração e `git diff --check`.
- Três revisões independentes read-only foram concluídas: `handoff-code`, `handoff-prompt` e `handoff-final`. Uma revisão de planeamento inicial foi interrupta por demorar demasiado e substituída pela revisão final focada.
- `handoff-code` confirmou estaticamente os commits, as previews, os 72 scripts E2E/12 com `window.__socket` e os principais achados de código. Detetou D12 já implementado e B6 parcialmente implementado; os documentos foram corrigidos.
- `handoff-prompt` confirmou que o prompt é autónomo e limitado à Fase 0. As correções de disposição de commits, PWA local, exclusão de timer maps em E10 e PT-PT foram aplicadas.
- `handoff-final` confirmou as sete correções, a cobertura A1–G8, as fases/esforços e a ausência de scope stale, terminando **sem bloqueadores**. Os três findings menores restantes — dois typos e a colisão dos IDs históricos de idioma — foram corrigidos; L1–L6 passaram a identificar apenas a secção de idioma.
- Limitação explícita: os agentes não executaram testes, build ou E2E e tiveram shell negado pela policy. Esta validação foi documental e de código estático; não substitui a baseline de execução exigida na Fase 0. Durante esse handoff original não foi alterado código do jogo, não foi feito commit nem deploy.

## 11. Validação do handoff da Fase 8 (2026-12-31)

- Leitura integral dos seis documentos indicados no prompt anterior e cruzamento com histórico Git, código atual e URLs de produção.
- Baseline executada pelo agente principal: build OK, **306/306**, soak 100 **7/7** (100 jogos, 700 rondas, 110 046 passos, 12 cycle-guard, 0 stalls).
- Revisão independente read-only `fase8-review` concluiu os riscos E6/E11 e as inconsistências documentais; teve shell negado, pelo que a execução de testes e a proveniência de `offline.html` foram fechadas pelo agente principal (`a3ec7c7` apaga o ficheiro e reverte o SW).
- Inventário direto: **145 `.cjs`, 41 com `window.__socket`**; previews atuais e estado HTTP verificados. D1 V1 implementado, D4 cancelado, D8 revertido e T06 sem fecho documental anterior; o aceite manual posterior do utilizador e a baseline atual ficaram registados sem alegar que todo o batch histórico foi repetido.
- Nesta transição não foi alterado código do jogo nem implementada a Fase 8. A documentação fica local até autorização de commit separado; não foi feito push/deploy nesta validação.

## 12. Fase 10 — proposta de tratamento de pendências (2027-01-01)

> **Estado:** proposta local, não validada nem iniciada. Não altera o plano aprovado das fases 0–9 nem autoriza código, commit, push, deploy ou alterações de ambiente.

A referência operacional é `FASE10_PLAN.md`; o prompt autónomo está em `NEXT_SESSION_PROMPT.md`.

**Nota de IDs:** as séries Q do planeamento, da execução e da publicação são colidentes; ver o aviso em `TODO.md`. Na Fase 10 usar descritor + Lote + data/commit, nunca um Qn isolado como autorização.

| Lote | Âmbito proposto | Condição de avanço |
|---|---|---|
| F10.0 | Triagem, reprodução e baseline | Obrigatório e primeiro; sem correção de código |
| F10.1–F10.3 | Segurança do DTO, Socket.IO, timers e Sair/reload/reconnect | Triagem e aprovação expressa por subitem/lote |
| F10.4 | Fiabilidade dos scripts E2E externos | Backup, alvos aprovados e provas antes/depois |
| F10.5 | Correções visuais e acessibilidade | Reprodução e preview aprovada |
| F10.6–F10.10 (módulos base) | SW, room list, performance/E11, CI e cleanup E6 | Desenho, evidência e decisão próprios |
| F10.11 | Chat G4 | Desenho, decisões de produto e preview aprovados antes de implementação |

A ordem recomendada é `F10.0 → F10.1/F10.2/F10.3 → F10.4 → F10.5 → F10.6–F10.11 independentes`. Flip A/A2, expansão D12, reativação A0, toggle de idioma e itens rejeitados ficam fora do núcleo e exigem decisão separada. O chat G4 está incluído como F10.11, lote separado e condicional.

Não há nova estimativa de calendário nesta proposta; reestimar depois de F10.0, do desenho de F10.11 e de pilotos representativos. A Fase 9 tem dois registos distintos: o intervalo de **6–12 dias úteis**, confirmado em Q2 A, e o de **8–16 dias úteis**, registado na reestimativa pós-matriz Q22 A e pendente de confirmação nos pilotos. Nenhum deles estima a Fase 10.
