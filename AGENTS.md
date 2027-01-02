# AGENTS.md — Continental Multiplayer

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

Instruções duradouras para qualquer sessão de agente neste projeto.
**Comunicar com o utilizador em PT-PT, de forma concisa, sem emojis.**

## Planeamento da Fase 10 (proposta local, 2027-01-01)

- `FASE10_PLAN.md` é a referência do âmbito proposto; `NEXT_SESSION_PROMPT.md` é o prompt autónomo e `TODO.md` o índice operacional.
- Nas referências à Fase 9, os IDs Q têm séries colidentes; usar descritor + Lote + data/commit, nunca um Qn isolado como autorização.
- A nova sessão começa apenas por F10.0 (triagem, reprodução e baseline), sem correção de código.
- Os lotes F10.1–F10.11 só avançam com aprovação expressa do utilizador, por lote, depois do relatório de triagem.
- Flip A/A2, expansão D12, reativação A0, toggle de idioma e itens rejeitados ficam fora do núcleo e exigem decisão própria.
- O chat G4 está incluído como F10.11, lote separado e condicional; primeiro desenho e preview, implementação só com aprovação própria.
- Esta preparação apenas alterou documentação local; não fez commit, push, deploy nem alteração de ambiente.

## Estado histórico da Fase 9 (2027-01-01, pós-release)

- T01–T10 foram executados: 20 migrações, 4 limpezas popup, 19 Dev, B7, B9 e
  regressões completas. Q1–Q12 estão respondidas; Q11 A e Q12 A aceitam as
  limitações residuais sem remover guards.
- Verificação local final: **327/327 testes**, build **78 módulos**, bundle sem
  `__socket`, soak **7/7** (100 jogos/700 rondas/110 046 passos/0 stalls), PWA
  **20/20** e quatro clientes **2/2** até `GAME_END`, sem `INVALID_ORDER`.
- **Release publicada por Q16 A:** os seis commits até `edad235` estão em
  `origin/main`. Produção serve `index-CjwTsvy-.js` sem `__socket` e com o CORS
  B9 ativo; o hash difere do build local porque `VITE_SERVER_URL` é aplicado em
  build time.
- **Pós-deploy e aceite manual concluídos:** runtime `undefined` com app online,
  Socket.IO real OK, PWA 20/20, CORS HTTP/polling/WebSocket verde e checklist
  manual 1–4 confirmado pelo utilizador. Às 2027-01-01T21:35:28Z, `/health` 200
  e `/api/rooms` `{"rooms":[]}`; o agente não criou salas, bots ou jogos.
- **Decisão documental da Fase 9:** Q18 B encerrou T11 sem push; Q19 A autorizou
  subsequentemente um commit corretor e a publicação de `53233ac` com esse commit.
  A evidência do código está no Lote 17 e as decisões documentais no Lote 18 de
  `FASE9_E2E_MATRIX.md`; os planeamentos antigos abaixo são históricos.

## Visão geral

Monorepo com três partes:

- `client/` — frontend React 19 + Vite 8. Deploy automático na Vercel a cada push para `main`.
- `server/` — backend Node + Express 5 + Socket.IO 4. Deploy automático na Render a cada push.
- `shared/` — constantes e regras do jogo importadas pelos DOIS lados (`client/vite.config.js` tem `fs.allow` para `../shared`; por isso o Root Directory da Render está vazio e a Vercel tem "include source files outside Root Directory" ativo — ver `DEPLOYMENT.md`).

Produção:

- Frontend: `https://continental-game-mp.vercel.app`
- Backend: `https://continental-game-mp.onrender.com`
- Repo GitHub: `cristriano/continental-game-mp`, branch `main`

No início de cada sessão: `git log --oneline -5` e `git status` para ver o estado atual (último commit, ficheiros por commitar).

## Plano aprovado e handoff

- `IMPLEMENTATION_PLAN.md` é a referência do backlog aprovado A1–G8, das fases 0–9, dependências, gates e riscos. `FASE10_PLAN.md` contém a proposta atual de tratamento das pendências, ainda não aprovada. `NEXT_SESSION_PROMPT.md` contém o prompt autónomo dessa proposta, começando por F10.0. `TODO.md` é o índice operacional.
- **Regra de transição de fases (decidida pelo utilizador em 2026-12-29):** as
  fases são SEMPRE executadas em sessões diferentes. Quando uma fase termina e o
  utilizador diz para avançar para a seguinte, a sessão atual **não implementa**
  a fase seguinte: prepara o `NEXT_SESSION_PROMPT.md` da fase seguinte (prompt
  autónomo para a sessão nova) com commit de docs separado (padrão dos commits
  `ad448e3` e `5bd0360`). A implementação só começa na sessão seguinte, com esse
  prompt. **Estado histórico da Fase 9 (2027-01-01, pós-release):** Fases 0–8 e o código da
  Fase 9 foram publicados até `edad235`. T01–T10, o push Q16 A, as validações
  pós-deploy e o checklist manual 1–4 estão concluídos. Q18 B encerrou T11; Q19 A
  autorizou depois a publicação documental em tarefa separada. Confirmar o HEAD e
  o `origin/main` atuais com Git. Foi preparada depois uma proposta local da Fase 10, sem implementação; ver secção acima.
- **Prompt de arranque da sessão seguinte (regra do utilizador, 2026-12-29):**
  sempre que preparas o `NEXT_SESSION_PROMPT.md` de uma fase, envia também ao
  utilizador um prompt pronto a colar na sessão nova, **em mensagem própria e
  sem chamadas de ferramentas** (para não ficar dobrado no resumo de
  ferramentas da interface), que manda o agente ler o ficheiro integralmente e
  executar a missão. Modelo (adaptar a fase, o scope e o baseline):

  ```text
  Lê integralmente o ficheiro NEXT_SESSION_PROMPT.md do projeto em
  D:\Pessoal\projects\continental-game-mp e executa a missão nele descrita:
  Fase N — <nome da fase> (<IDs do scope>).

  Esse ficheiro contém todo o contexto, scope, gate, restrições e regras de
  commit/deploy — segue-o à risca. Começa pela leitura dos ficheiros que ele
  indica (AGENTS.md, IMPLEMENTATION_PLAN.md, TODO.md) e pelo baseline
  (<N> testes do servidor + build do cliente) antes de editar qualquer coisa.

  No fim apresenta o gate, os resultados, as decisões pendentes e uma pequena
  lista de testes manuais para eu fazer na app. Não passes para a Fase N+1
  sem instrução explícita minha.
  ```
- **Handoff e commits de documentação:** a documentação só é commitada com
  autorização explícita, em commit separado do trabalho de implementação; sem
  autorização, apresentar o diff e deixar os ficheiros localmente. Preservar
  sempre os três PDFs untracked e nunca os misturar com commits. Não fazer
  resets, reescrita de histórico ou limpeza destrutiva sem autorização própria.
- **Chat G4 está incluído no planeamento da Fase 10 como F10.11.** A preview `41655c9` é apenas visual; não implementar nem alterar a preview sem o gate de desenho e autorizações próprias.
- **D1 está implementado:** V1 mobile + proposta A desktop em `0de085b`, com naipe nos cantos e pip central; a proposta B de `aae3bcd` continua rejeitada. A entrada temporária `previewD1` foi removida na Fase 8 com aprovação explícita; `preview-d1.html` foi verificado com 404 em produção em 2026-12-31 e a app permaneceu intacta.
- **A8 está concluído** desde a Fase 4 (`fb2b045` + `52500ff`). **B7/B9 foram implementados e publicados na Fase 9**, depois das migrações E2E com `window.__socket` e da confirmação de `CLIENT_ORIGIN`; não repetir esse trabalho.
- **D12 já está implementado** para salas em jogo (`Ver jogo` no lobby, incluindo password): apenas regressão; não alargar a salas em lobby sem decisão.
- **B6 está implementado** desde a Fase 1 (`b75ccbf`): inteiro, gama e chaves inválidas de `groupIndex` são validadas antes do acesso.
- **D4 foi cancelado pelo utilizador:** sem toasts novos nem announcements `aria-live`; mantém-se apenas o toast de link com `role="status"`. **D8 foi revertido em `a3ec7c7`** porque a intercetação de navegações partia o recolher das barras no iOS; `offline.html` foi apagado no mesmo commit. O `sw.js` atual só faz cache-first de `/assets/` e não interceta navegações. Não reintroduzir D4/D8 nem versionamento do SW sem nova decisão explícita.
- **E10/room-sweep/timers:** `startCleanup()` já existe desde a Fase 0, mas `registerCleanupTask("room-sweep")` continua a ser executado no import de `server/src/rooms/roomManager.js:67`. O registo de `rate-bucket-cleanup` em `server/src/socket/gameSocket.js` ocorre dentro de `initGameSocketModules()`, não no import. Os mapas `turnTimers`, `flipFallbackTimers` e `disconnectTimers` em `server/src/socket/timers.js` não têm cleanup no reap. Qualquer alteração destes side effects ou mapas exige scope explicitamente aprovado; F10.2 é apenas uma proposta sujeita a decisão própria.
- **Previews atuais:** `b0f310a` removeu `preview-rounds`, `preview-rounds-fixed`, `preview-melds-scroll` e `preview-melds-5-3`. Na Fase 8, com aprovação explícita, foram removidos `client/preview.html` + `src/preview.jsx`, a entrada D1 (`preview-d1.html` + `src/preview-d1.jsx` + `styles/preview-d1.css` + input `previewD1`) e `public/diag-viewport.html`, `preview-announcements.html`, `preview-compact-landscape.html`, `preview-d2d3.html`, `preview-landscape-fix.html` e `preview-popup.html`; o build final só tem input `index`. O deploy foi verificado em 2026-12-31: essas URLs, as quatro previews anteriores, `preview-joker.html` e `offline.html` devolvem 404; `preview-chat.html` permanece com 200 e intocável fora de F10.11 aprovado. Cada outra remoção exige inventário e aprovação explícita.
- Achados sem aprovação — timer-map cleanup, SW versioning, privacidade da room list, performance CSS, zoom/tipografia/`pendingAction` e CI — não entram no scope sem decisão explícita. A inclusão desses temas em `FASE10_PLAN.md` é apenas uma proposta e não constitui aprovação.
- **Fase 9 — release publicada e validada:** a matriz foi validada (Q1 A) e estão executados 20 migrados, 4 limpezas popup, 19 Dev, B7 e B9, com evidência nos Lotes 1–18 de `FASE9_E2E_MATRIX.md`. Q11 A e Q12 A registam as limitações residuais; Q21 A mantém o flip A/A2 fora e Q23 A mantém as exclusões. O push Q16 A publicou o código até `edad235`; as provas pós-deploy e o checklist manual 1–4 estão concluídos. Q18 B encerrou T11; Q19 A autorizou depois a publicação documental, sem novas alterações de código.

A Render (free tier) dorme por inatividade: o 1.º pedido após dormir demora 30–60 s e as salas em memória perdem-se.

## Ambiente (PC Windows do utilizador)

- Git Bash: `D:\...` escreve-se `/d/...`.
- Node em `C:\Program Files\nodejs` — em cada comando bash: `export PATH="$PATH:/c/Program Files/nodejs"`. **npm é `npm.cmd`**.
- Chrome: `C:\Program Files\Google\Chrome\Application\chrome.exe`.
- `puppeteer-core` em `D:\Pessoal\tools\browser` (scripts E2E `.cjs`; screenshots em `D:\Pessoal\tools\browser\shots\`).
- Identidade git local do repo: `cristriano` / `pcristiano1997@gmail.com`.
- Uploads do utilizador chegam a `C:\Users\pcco0\.paseo\uploads\<uuid>\<ficheiro>`.

## Comandos

```bash
# Dev local
cd server && npm.cmd run dev          # backend :3001 (usar BOT_DELAY_MS=100 nos testes)
cd client && npm.cmd run dev          # Vite :5173

# Build + testes
cd client && npm.cmd run build
cd server && npm.cmd test             # node:test, suite em server/tests/

# Deploy = git push origin main (Vercel ~60–90 s; Render 2–5 min)
# Verificar o deploy Vercel pelo hash do asset: curl -s <url> | grep -o 'assets/App-[^"]*'
# NÃO fazer polling em loop apertado contra a Vercel: dispara challenge anti-bot (403).
```

## Convenções de trabalho (instruções fixas do utilizador)

1. **Progress primeiro**: antes de começar qualquer trabalho multi-passo, registar um run `paseo-progress` (skill `paseo-progress`) DEPOIS de avaliar os passos e ANTES de iniciar as ações. **Manter o run atualizado ao vivo**: tickets com status/stage a cada fase e `ticker` com o que se está a fazer agora — criar o run e não o atualizar deixa o painel do utilizador em 0% (reclamação repetida). **No fim, fechar o run** com `finish` e o resultado. Os comandos `paseo-progress` correm de `D:\Pessoal` (raiz do workspace), NÃO da pasta do projeto.
2. **Commits**: mensagem em heredoc terminando com `Generated by Mistral Vibe.` e `Co-Authored-By: Mistral Vibe <vibe@mistral.ai>`. `git add` sempre com caminhos explícitos; verificar `git diff --cached --name-only | grep -i zone` antes de commitar (o Windows recria ficheiros `:Zone.Identifier`).
3. **Mudanças visuais** que o utilizador quer aprovar: página de preview temporária (`client/public/preview-*.html`) publicada em prod, commit final só após aprovação, preview removido depois. **A resposta ao utilizador DEVE incluir sempre o link clicável completo da preview em produção** (ex.: `https://continental-game-mp.vercel.app/preview-*.html`) — nunca assumir que o utilizador sabe o URL; ele quer um botão/link para carregar e abrir diretamente.
4. **Textos de UI**: ao mudar labels, atualizar com `sed` todos os scripts em `D:\Pessoal\tools\browser\*.cjs` que referenciem esses textos.
5. **Blocos ```ui```**: usar SEMPRE para resumos de trabalho, no formato que compila: `Card("título", [filhos])`, `Text("texto", tone?)`, `Row([filhos])` e `Icon("nome")`. O top-level só aceita componentes ou texto — nunca objetos/arrays soltos. `Item`/`ListItem` não existem; `Row` recebe um único argumento (array de filhos); evitar `Choice`. Os filhos de um `Card` podem ser componentes ou strings (arrays de componentes funcionam). Usar aspas duplas normais em todas as strings, zero backslashes, zero emojis, zero aspas simples dentro de strings e zero `+` no título de um `Card`; manter cada bloco abaixo de 20 000 caracteres. Se um bloco falhar, enviar texto simples e corrigir o formato.
6. **Ações destrutivas** (force push, reescrita de histórico, apagar pastas): só com autorização explícita do utilizador.
7. Não usar `node -e` com paths Windows (os backslashes são comidos) — escrever scripts com `write_file`.
8. Testes E2E em primeiro plano com `timeout` (processos em segundo plano podem ficar ativos sem se perceber).
9. **Gate final de fase (regra do utilizador, 2026-12-31):** sempre que uma fase termina e se chega ao gate final, enviar — para além do resumo de resultados e decisões pendentes — **uma pequena lista de testes manuais para o utilizador fazer na app** (checklist curta e concreta: o que abrir, o que verificar visualmente/funcionalmente, em que viewport/dispositivo). A lista deve cobrir o que mudou na fase (ex.: novos tiers responsive, fluxos alterados), não ser genérica.

## Notas técnicas críticas

- **Centragem de `.btn` com position absolute**: usar a propriedade `translate: -50% 0`, NUNCA `transform: translateX(-50%)` — `.btn:active` (table.css) define `transform` com especificidade maior, anula a centragem e o botão salta lateralmente enquanto premido (bug do botão Passo, fix 9fd974b).
- **Cascade CSS**: ordem de import em `App.jsx` = theme.css, ui.css, table.css, **game.css (último)**. Regras de igual especificidade em game.css ganham; novos tiers/media queries vão no FIM de `game.css`. Media queries não adicionam especificidade.
- **Melds (Fase 7, estado atual):** sequências mostram no máximo 5 cartas e trios no máximo 3 antes de overflow; `needsScroll` ativa com mais de 5/3. O scroll é nativo apenas dentro do `.meld-cards` do grupo marcado, nunca em `.melds-zone`; labels e grupos vizinhos ficam imóveis e a última carta tem de ficar totalmente visível no fim. Sobreposição entre cartas é intencional apenas enquanto valor e naipe continuam legíveis. Preservar `data-meld-player-id`, `data-meld-group-index`, `data-meld-type` e `data-meld-scroll`, além dos restantes hooks E2E.
- **Drag unificado**: rato e toque usam o mesmo pipeline por pointer events (`startTouchCard` em `client/src/App.jsx`); o ghost tem `pointer-events:none`; o drop é decidido por `document.elementFromPoint` no `onPointerUp`. Zonas de drop: `.center-piles` (descarte — zona central alargada + anel de 12px via `::before`), melds (`data-meld-player-id`/`data-meld-group-index`), feltro (`data-table-drop`, abrir com 3+ cartas), mão (reordenar). Os handlers HTML5 `onDrop`/`onDragOver` legados foram removidos na Fase 8 (não havia `draggable`); não os reintroduzir.
- **Tamanhos de carta na mão** (Fase 6, D9/D10): base 52×76; portrait ≤380px e landscape com altura ≤500px 42×62; **tablet portrait 601–999px (D9) 58×86, hand 104px, avatar 44px**; desktop 1000–1399px (tier tablet) 58×86; ≥1400px desktop-big 72×106 (tiers no fim de game.css). **D10:** em landscape curto o `.table-felt` tem `max-width: 720px` centrado. O ghost espelha estes tamanhos + `scale(1.1)`.
- **Servidor autoritativo**: todas as ações são validadas no servidor. Turn timer 90 s (`TURN_TIMEOUT_MS`); delay dos bots configurável (`BOT_DELAY_MS`, prod 650 ms, testes locais 100 ms). Salas em memória no processo; códigos de sala de 6 caracteres; tokens de convite de 12.
- **contractSearch (A8)**: deadline wall-clock de 100 ms em produção; `server/tests/simulation.test.js` corre em **modo determinístico por orçamento de trabalho** (`setContractSearchWorkBudgetForTests(200000)`, unidades = nós DFS + ticks de geradores) — aprovado no gate da Fase 6 para eliminar o flake de reprodutibilidade do soak sob carga de CPU. Não remover nem voltar a wall-clock nos testes sem decisão explícita. O DTO público inclui `wentOutByRound` (E4 follow-up) para a cascata C2 do fallback do cliente.
- **Ligação do cliente** (`client/src/socket.js`): usa `import.meta.env.VITE_SERVER_URL` em build; senão deriva do hostname (`localhost` → `http://localhost:3001`; LAN → mesmo IP na porta 3001). **B7 implementada no commit 6079883 e publicada:** `window.__socket` só é atribuído com `typeof window !== "undefined" && import.meta.env.DEV`; exports `socket`/`SOCKET_URL` preservados, sem opt-in ou global substituto. Build local sem `__socket`, preview com handle `undefined` e app ligada, dev com handle `object`+`connected`. Produção também está sem o handle: o asset `index-CjwTsvy-.js` tem zero ocorrências e o runtime/manual confirmou `undefined` com a app funcional. Inventário final: 146 `.cjs` + 4 `.mjs`, 22 handles = 19 Dev + 3 A0; 20 migrados + 4 popup a zero; 146/146 `node --check`. A decisão de scope mantém `.onevent` só em `vite dev`; a prova runtime em produção foi repetida pós-deploy no Lote 17.
- **CORS no servidor** (`server/src/server.js` + `server/src/cors.js`): **B9 implementada no commit 535582b e publicada**. Allowlist estrita chaveada pela presença de `CLIENT_ORIGIN`; fail-closed em produção sem a env (Q10 A), 403 JSON limpo antes do pacote `cors` e `allowRequest` no Socket.IO para polling **e** WebSocket upgrade. Health checks e pedidos sem `Origin` continuam permitidos; 25 testes novos, suite 327/327. Env confirmada pelo utilizador: Render `NODE_ENV=production` e `CLIENT_ORIGIN=https://continental-game-mp.vercel.app,https://localhost,capacitor://localhost`; Vercel `VITE_SERVER_URL=https://continental-game-mp.onrender.com` (Secret write-only). Produção pós-deploy devolve 403 limpo para origem inválida, 403 no polling negado e 400 `Forbidden` no WebSocket negado; origins permitidas e ligações reais passaram no Lote 17. Reverter só o código não reabre origins se a env se mantiver.
- **Hints de fase** (`.table-hint`): apenas "Pega numa carta" (draw) e "A aguardar …" (turnos dos outros). «Descarte ou abre» e «Toca na carta…» foram removidos a pedido do utilizador; a pill mantém a caixa (`.hint-empty` com visibility:hidden) para as pilhas não shifting. **Hooks de teste** em `.game-root`: `data-phase`, `data-contra-decider`, `data-contra-role` — os scripts E2E devem usar estes hooks em vez de texto de dica.
- **Modo do contra — apenas tap:** sem modal e sem flag de modo. Quem decide toca na carta da pilha para a levar (com multa se aplicável — nota «+ multa» sobre a pilha) ou no baralho / botão «Passo» para passar; janela de 10s (`CONTRA_DECISION_MS`, timeout = auto-pass); ao resolver, o jogador seguinte recebe automaticamente uma carta do baralho. `CONTRA_MODE`, `ContraModal`, `PHASE.BOT` e `setContraMode()` foram removidos na Fase 8; não reintroduzir sem decisão explícita. Para testes com janelas curtas, `server/src/socket/timers.js` aceita o override de ambiente `CONTRA_DECISION_MS`, lido no import e isolado no processo de `gameSocketContraTimers.test.js`. E2E: `contra-tap-test.cjs` em `D:/Pessoal/tools/browser`. NOTA para scripts E2E: no modo tap a fase «Pega numa carta» pode nunca aparecer (auto-draw) — detetar fases pelos hooks `data-phase` / `data-contra-*` em `.game-root`, nunca por texto de dica (as dicas «Descarte ou abre» e «Toca na carta…» foram removidas a pedido do utilizador).

## Testes E2E

Scripts em `D:\Pessoal\tools\browser\` (inventário final pós-T10: **146 `.cjs` + 4 `.mjs`, 22 com `window.__socket` = 19 Dev + 3 A0**; o inventário histórico pré-migração era 146/42. Estão fora do repo; os 20 migrados + 4 popup estão a zero e 146/146 passam `node --check`). Principais: `contra-tap-test.cjs`, `passo-press-test.cjs`, `longnames-test.cjs`, `ux-fixes-test.cjs`, `pwa-test.cjs`, `flows-test.cjs`, `drag-unified-test.cjs [desktop|mobile|all]`, `drag-anim-test.cjs`, `ghost-test.cjs [baseUrl]`, `verify-portrait.cjs [baseUrl]`, `verify-selbadge.cjs [baseUrl]`, `verify-discard-zone.cjs [baseUrl] [mouse|touch] [largura] [altura]`, `room-list-test.cjs [serverUrl]`, `home-test.cjs [baseUrl]`. A maioria aceita a URL base como argumento para correr contra produção. Launch puppeteer: `executablePath` do Chrome acima, `headless: "new"`, args `["--no-sandbox","--disable-dev-shm-usage"]`; drags de toque com `page.touchscreen.touchStart/touchMove/touchEnd`.

## Âmbito das sessões

- A **app web** (Windows + browser do telemóvel, incl. PWA instalável) é trabalhada na sessão principal — é o único alvo atual.
- A app Android nativa (APK/Capacitor) foi removida por decisão do utilizador (dez/2026); detalhe no histórico git (commits `60d3a55`–`495ee20`).

## PWA (no ar)

- **PWA** (parte da web app, no ar): `client/public/manifest.webmanifest`, `sw.js` (cache-first só em `/assets/`; nunca intercepta `/api/` nem `/socket.io/`), ícones em `client/public/icons/` (gerados por `/d/Pessoal/tools/make-icons.cjs`), meta iOS no `index.html`, registo do SW só em prod no `main.jsx`. É o que torna a web app instalável em Android/iOS ("Adicionar ao ecrã principal"). Teste: `node /d/Pessoal/tools/browser/pwa-test.cjs [baseUrl]` (20 checks no script atual); predefinição `http://localhost:4173/`. Depois de `npm.cmd run build`, usar `npm.cmd run preview -- --host 127.0.0.1` em segundo plano e correr o teste em primeiro plano com timeout; parar o preview no fim.

**Estado atual do offline/PWA (2026-12-31):** o fallback D8 foi revertido em `a3ec7c7`; `offline.html` não existe e o teste PWA atual executa **20 checks**, verificados no build final e novamente em produção depois do deploy final (o handoff anterior dizia 18 e estava desatualizado), incluindo as guardas de não intercetar navegações e de não referenciar `offline.html`. Não reintroduzir o fallback nem versionamento do SW sem decisão explícita.

## Ficheiros de referência

- `IMPLEMENTATION_PLAN.md` — plano aprovado original, backlog A1–G8, fases 0–9, gates e riscos.
- `FASE10_PLAN.md` — proposta local de tratamento das pendências; não está aprovada nem iniciada.
- `NEXT_SESSION_PROMPT.md` — prompt autónomo da proposta da Fase 10; começa por F10.0 e exige aprovação expressa por lote.
- `FASE9_E2E_MATRIX.md` — matriz por script validada (Q1 A), executada nos Lotes 1–16 e commitada em `fc62fa9`; o Lote 17 regista o push de código, o pós-deploy e o checklist manual, e o Lote 18 regista as decisões Q18 B/Q19 A e o gate de publicação documental.
- `TODO.md` — índice operacional do plano e histórico de decisões.
- `DEPLOYMENT.md` — configuração Vercel/Render em detalhe.
- `README.md` — como correr localmente e estado atual.
