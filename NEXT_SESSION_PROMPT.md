# Prompt autónomo para a nova sessão

> **Estado atual (2026-12-31): ARQUIVO HISTÓRICO — NÃO EXECUTAR.**
> As Fases 0–8 estão concluídas, commitadas e com push; HEAD `29a9177`,
> incluindo os hotfixes `8259290` e `29a9177`. A última verificação registada é
> **302/302 testes**, build de **78 módulos** e PWA **20/20** local e em produção.
>
> O conteúdo abaixo conserva o prompt que originou a Fase 8, apenas para
> referência histórica. A Fase 9 tem o scope validado em `TODO.md` e
> `IMPLEMENTATION_PLAN.md` desde 2027-01-01, mas não está iniciada nem autorizada
> para implementação. Este ficheiro só será substituído por um prompt autónomo
> da Fase 9 depois de uma instrução explícita separada, com commit de docs separado.
>
> **Regra de transição de fases:** as fases são SEMPRE executadas em sessões
> diferentes. Não implementes a Fase 9 na sessão de revisão nem uses o texto
> histórico abaixo como instrução atual.

---

## Arquivo histórico — prompt da Fase 8 (não executar)

## Missão histórica da Fase 8 — não executar

Vais trabalhar no projeto **Continental Multiplayer**, em
`D:\Pessoal\projects\continental-game-mp` (`/d/Pessoal/projects/continental-game-mp`
em Git Bash).

O utilizador aprovou um plano de 10 fases (Fases 0–9). **Nesta sessão, executa
apenas a Fase 8 — Memoização e limpeza (E11/E6 e cleanup explicitamente
aprovado).** A Fase 8 começa por **inventário + profiler + plano de remoções
para aprovação**, não por código de produção. Só depois de o utilizador aprovar
os alvos exatos podes estabilizar props, memoizar ou remover código.

E11 significa memoização **somente depois de props estáveis**, com profiler
antes/depois. E6 significa remoção de código morto **somente com inventário
seguro e âmbito aprovado**. `ContraModal`/popup e `preview.jsx` exigem
confirmação explícita. A entrada temporária D1 pode ser removida depois da
implementação aprovada — condição já cumprida — mas os ficheiros e a execução
dessa remoção devem ser confirmados no gate. A preview de chat permanece
intocável.

Não avanças para a Fase 9 sem nova instrução explícita do utilizador; quando
ele disser para avançar, prepara o prompt da Fase 9 em vez de a implementar.
No fim, apresenta o gate, os resultados, as decisões pendentes, uma
reestimativa, **uma pequena lista de testes manuais para o utilizador fazer na
app** e um resumo gen-UI válido.

## Lê primeiro e preserva o estado

1. Lê integralmente `AGENTS.md`, `IMPLEMENTATION_PLAN.md`, `TODO.md`,
   `NEXT_SESSION_PROMPT.md`, `README.md` e `DEPLOYMENT.md`. No plano, lê com
   atenção as §§2.14–2.15 (estado real das Fases 6–7), o backlog E6/E11, as
   Fases 8 e 9 e os achados não aprovados. No TODO, lê o topo, a secção da Fase
   7, a Abordagem A do flip e as «Restrições que não podem ser perdidas».
2. Executa:

   ```bash
   cd /d/Pessoal/projects/continental-game-mp && git status --short
   cd /d/Pessoal/projects/continental-game-mp && git log --oneline -8
   ```

3. O HEAD de referência deste prompt é `b0f310a`. O repositório deve estar
   limpo exceto três PDFs untracked e, eventualmente, a documentação deste
   handoff por commitar. Se encontrares outras alterações, preserva-as e revê-as;
   não as mistures com commits da Fase 8. Antes do primeiro commit, pergunta ao
   utilizador; sem autorização, apresenta o diff e não faças commit. Não uses
   `git reset`, `git checkout --`, `git clean` ou qualquer ação destrutiva.
4. Não adiciones acidentalmente estes PDFs:
   `Auditoria-Continental-MP.pdf`, `Avaliacao-Pendente-Completa.pdf` e
   `Plano-Acao-Pendente.pdf`.
5. Não dependas de scratchpad de sessões anteriores. Toda a informação
   necessária está nos ficheiros do repositório acima; confirma sempre o código
   e os testes atuais antes de editar.

## Contexto atual verificado

- Cliente React 19 + Vite 8; servidor Node + Express 5 + Socket.IO 4; `shared/`
  importado pelos dois lados. O servidor é autoritativo — toda a ação humana ou
  de bot é validada no servidor; uma ação de bot rejeitada é **sempre um bug**.
- Produção: frontend https://continental-game-mp.vercel.app e backend
  https://continental-game-mp.onrender.com. **Deploy automático por
  `git push origin main` (Vercel E Render)**. Não faças push/deploy sem
  autorização explícita nesse momento.
- **O utilizador testa em PRODUÇÃO, na PWA do telemóvel.** Mudanças visuais ou
  verificáveis só ele consegue testar depois de push autorizado; previews
  temporárias publicam-se em prod com **link clicável completo na resposta**.
  Depois de cada deploy, o utilizador fecha completamente a PWA e reabre para
  carregar a nova versão. O service worker só cacheia `/assets/` com hash e não
  interceta navegações.
- Últimos commits de referência: `b0f310a` (removeu 233 ficheiros de quatro
  previews autorizadas), `30fc858` (app final de melds 5/3, apenas `game.css` +
  `Melds.jsx`), `01dd528` (preview 5/3), `a3ec7c7` (reversão D8 + scroll de
  melds) e `35c3177` (lote D5–D15).
- **Baseline do handoff, a confirmar novamente antes de editar:** build OK;
  **306/306**; soak 100 **7/7** com 100 jogos, 700 rondas, 110 046 passos, 12
  cycle-guard e 0 stalls; matriz de produção das 7 rondas e dos sete cenários
  de melds; PWA 18 checks depois da correção e novamente depois da limpeza.
  Não alegues que este prompt executou esses testes.
- **T06:** o TODO antigo deixava o gate como pendente documental. O utilizador
  já tinha testado a app final e dado aceite manual antes deste handoff; neste
  handoff foram repetidos build/suite/soak/matriz/PWA. O batch E2E/pixel diffs
  histórico não foi todo repetido no handoff;
  não o apresentes como executado agora. A nova sessão deve confirmar a
  baseline e as regressões aplicáveis antes de alterar código.
- Estrutura atual: `client/src/App.jsx` **742 linhas**, `game.css` **1097**,
  `Melds.jsx` **51**; servidor com `server/src/socket/{shared,timers,bots,handlers}.js`
  + entry `gameSocket.js`. `shared/scoring.js` (Ás=25) e `shared/ranking.js`
  são importados pelos dois lados. Assets de produção após limpeza:
  `App-D7dB4wAl.js`, `game-DgzdD90g.css`, `game-bqZ4LKOT.js`. O hash `App` local
  pode diferir por `VITE_SERVER_URL` ser aplicado em build-time; verifica
  conteúdo/comportamento, não apenas igualdade de hash entre ambientes.
- **D1 está implementada:** V1 mobile + proposta A desktop em `0de085b`, com
  rank + naipe nos cantos e pip central. A proposta B continua rejeitada. A
  entrada `previewD1` continua no build e a página está viva, mas a revisão
  independente assinalou comentários stale sobre a produção; confirma-os antes
  de propor remoção.
- **D4 foi cancelado:** sem toasts novos nem announcements `aria-live`; mantém-se apenas o toast de link com `role="status"`. Não repropor D4.
- **D8 foi revertido em `a3ec7c7`:** esse commit apagou `client/public/offline.html`
  e removeu a intercetação de navegações do `sw.js` porque partia o recolher das
  barras no iOS. Estado atual: `offline.html` 404, `sw.js` cache-first apenas de
  `/assets/`, sem navegações intercetadas. O `pwa-test.cjs` atual tem **18
  checks**, incluindo guardas contra navegações intercetadas e referências a
  `offline.html`. Não reintroduzir offline/SW versioning sem nova decisão.
- **Melds (não partir):** sequências mostram no máximo 5 cartas e trios 3 antes
  de overflow; `needsScroll` ativa acima de 5/3. Scroll nativo apenas dentro do
  `.meld-cards` do grupo marcado, nunca em `.melds-zone`; labels/vizinhos ficam
  imóveis e a última carta tem de ficar totalmente visível no fim. Sobreposição
  entre cartas só é aceite se valor e naipe continuarem legíveis.
- **E11 estado atual:** `PlayingCard.jsx` já usa `memo` (linha 58) e `App.jsx`
  tem `useMemo` em `positions` (linha 372), mas existem closures/objetos inline
  e handlers que criam props instáveis. Não presumas que a pré-condição de props
  estáveis está cumprida nem faças memoização global.
- **E6/popup estado atual:** `CONTRA_MODE = "tap"` em `shared/constants.js:42`.
  `ContraModal` continua importado/renderizado condicionalmente em `App.jsx` e
  definido em `GameModals.jsx`; o motor e `RulesModal` também têm ramos popup.
  Uma remoção tem de decidir o destino da flag, dos ramos do motor, dos textos e
  dos testes — não é apenas apagar um componente.
- **Previews/entradas atuais:** `client/vite.config.js` tem inputs `index`,
  `preview` e `previewD1`. `client/preview.html` + `src/preview.jsx` montam a App
  real e a revisão encontrou um ErrorBoundary inline duplicado do E12; confirma
  no inventário. A entrada D1 usa `preview-d1.html` + `src/preview-d1.jsx` +
  `styles/preview-d1.css`.
- **Cleanup de salas:** `startCleanup()` existe desde a Fase 0, mas
  `registerCleanupTask("room-sweep")` continua a ser executado no import em
  `server/src/rooms/roomManager.js:67`; há também registo de cleanup no socket.
  `server/src/socket/timers.js` mantém `turnTimers`, `flipFallbackTimers` e
  `disconnectTimers`, sem cleanup no reap. Estas alterações **não estão
  aprovadas por omissão**.
- Inventário E2E direto em 2026-12-31: **145 scripts `.cjs`, 41 com
  `window.__socket`**, em `D:\Pessoal\tools\browser` (fora do repo). Recontar na
  Fase 9 antes de B7. Issues históricas stale/flaky (`layout-test`,
  `melds-e2e`, `multiroom-test`, RNG de `ux-fixes-test`, `drag-anim-test` TEST 2)
  não são regressões novas; não as persigas sem pedido, mas regista qualquer
  falha nova com evidência.
- D12 está implementada para salas em jogo, incluindo password: apenas
  regressão. Flip gate, bots/dificuldade, Fases 5/6, drag unificado e
  `contractSearch` determinístico nos testes são comportamentos a preservar. A
  Render free tier dorme; o primeiro pedido pode demorar 30–60 s e as salas em
  memória perdem-se.

## Instruções obrigatórias de trabalho

- Comunica em PT-PT, de forma concisa, sem emojis.
- Segue `AGENTS.md`, incluindo a hierarquia de instruções e a leitura dos
  ficheiros/testes antes de editar.
- Antes de começares, cria um run `paseo-progress` chamado
  `Fase 8 — Memoização e limpeza`, com tickets para baseline, profiler E11,
  inventário E6/previews, decisões e aprovação do utilizador, implementação por
  alvo aprovado, regressões e gate final. Mantém tickets/ticker atualizados e
  fecha o run no fim.
- Usa gen-UI para resumos. **Formato que compila:** `Card("título", [filhos])`,
  `Text("texto", tone?)`, `Row([filhos])`, `Icon("nome")`; os filhos de um
  `Card` são componentes ou strings (arrays de componentes funcionam); o
  top-level só aceita componentes ou texto — **nunca objetos/arrays soltos**;
  `Item`/`ListItem` **não existem**; `Row` recebe um único argumento (array de
  filhos). Regras: aspas duplas normais em todas as strings, zero backslashes,
  zero emojis, zero aspas simples dentro de strings, zero `+` no título de um
  `Card`; evita `Choice`; blocos abaixo de 20 000 caracteres. Se um bloco
  falhar, envia texto simples e corrige o formato.
- Testes E2E em foreground com timeout. Servidores de longa duração só em
  background processes, lendo a saída e parando-os no fim.
- Em cada comando Git Bash: `export PATH="$PATH:/c/Program Files/nodejs"` e usar
  `npm.cmd`.
- Não reintroduzas HTML5 drag/drop. Ordem CSS: `theme.css`, `ui.css`,
  `table.css`, `game.css` por último. Novos tiers/media queries no FIM de
  `game.css`; media queries não adicionam spécificité.
- Preserva os hooks E2E: `data-phase`, `data-contra-decider`,
  `data-contra-role`, `data-card-id`, `data-hand-idx`, `data-meld-player-id`,
  `data-meld-group-index`, `data-meld-type`, `data-meld-scroll`,
  `data-table-drop`, `data-my-melds`, `data-player-seat`,
  `data-bot-difficulty`, `.bot-difficulty-trigger`,
  `.bot-difficulty-option[data-level]`, `[data-discard-drop]`,
  `data-testid="opening-flip-overlay"`, `data-testid="seat-taken-over-modal"` e
  `data-testid="confirm-leave-modal"` — e quaisquer que adicionares, documentando-os
  em `AGENTS.md`.
- **Textos de UI:** ao mudar labels visíveis, atualiza todos os scripts em
  `D:\Pessoal\tools\browser\*.cjs` que referenciem esses textos.
- Mudanças visuais que o utilizador quer aprovar: preview temporária publicada
  em prod com **link clicável completo na resposta** (precisa de autorização de
  push nesse momento); commit final só após aprovação; remoção apenas no cleanup
  autorizado.
- **Regra permanente:** no gate final, além do resumo, envia **uma pequena lista
  de testes manuais para o utilizador fazer na app**, cobrindo o que mudou.

## Comandos base

```bash
export PATH="$PATH:/c/Program Files/nodejs"
cd /d/Pessoal/projects/continental-game-mp/server && npm.cmd test
cd /d/Pessoal/projects/continental-game-mp/client && npm.cmd run build
```

Soak (baseline e regressão):

```bash
cd /d/Pessoal/projects/continental-game-mp/server && F6_SOAK_GAMES=100 node --test tests/simulation.test.js
```

Recipe E2E local: servidor com `BOT_DELAY_MS=100` e todos os
`RATE_LIMIT_*_PER_MIN=200`; para testes de timeout adiciona `TURN_TIMEOUT_MS`
pequeno; para workflows antigos do flip adiciona `FLIP_GATE_ENABLED=0` (o
`flip-gate-test.cjs` precisa do gate **ativo**, sem essa env); cliente com
`npm.cmd run preview -- --host 127.0.0.1 --port 5173 --strictPort` após build;
scripts em foreground com `timeout`; parar ambos no fim.
**`contra-tap-test.cjs`: corre a `BOT_DELAY_MS=650`**.

Chrome: `C:\Program Files\Google\Chrome\Application\chrome.exe`.
Puppeteer: `D:\Pessoal\tools\browser\node_modules\puppeteer-core`.
Screenshots: `D:\Pessoal\tools\browser\shots\`.

## Trabalho exato da Fase 8

### 1. Baseline e inventário antes de alterações

- Executa os testes do servidor (**306 + novos**, se existirem), build do cliente
  e soak `F6_SOAK_GAMES=100`; regista os resultados reais.
- Reconta os scripts E2E e os que usam `window.__socket`; não uses os números
  antigos sem verificação.
- Lê integralmente os alvos antes de os propor: `client/src/App.jsx`,
  `client/src/ui/PlayingCard.jsx`, `Hand.jsx`, `Melds.jsx`,
  `GameModals.jsx`, `client/src/preview.jsx`, `client/src/preview-d1.jsx`,
  `client/src/styles/preview-d1.css`, `client/preview.html`,
  `client/preview-d1.html`, `client/vite.config.js`, `client/src/main.jsx`,
  `client/src/ErrorBoundary.jsx`, `client/src/socket.js`,
  `client/public/sw.js`, `shared/constants.js`, os ramos popup de
  `server/src/engine/gameEngine.js`, `server/src/rooms/roomManager.js`,
  `server/src/socket/timers.js`, `server/src/cleanup.js` e os testes afetados.
- Produz um inventário com `ficheiro:linha`, imports/referências, props e
  efeito de cada candidato. Não uses «parece morto» como prova de remoção.

### 2. Decisões a aprovar ANTES de código de produção

Apresenta ao utilizador, em PT-PT, com recomendações concretas e obtém aprovação
**antes** de estabilizar props, memoizar ou remover código:

1. **E11 — alvos e estabilização de props.** Recomendação: medir primeiro e
   propor apenas os componentes com custo demonstrado; preservar o `memo` de
   `PlayingCard` e o `useMemo` existente. Decide quais props serão estabilizadas
   e em que componentes, sem `memo`/`useCallback` global. Se o profiler não
   justificar mudança, apresenta um relatório de não alteração para aprovação em
   vez de memoizar por omissão.
2. **`ContraModal`/popup.** Recomendação: **manter** enquanto não houver uma
   decisão explícita que cubra cliente, motor, `RulesModal`, flag e testes. Se o
   utilizador aprovar remoção, decide expressamente se remove só o modal cliente
   ou também o ramo popup do motor + `CONTRA_MODE` + textos/testes/documentação.
3. **`preview.jsx`/`preview.html` + input `preview`.** Confirmação explícita
   obrigatória. Inventaria o ErrorBoundary duplicado e todas as referências;
   só remove se o utilizador confirmar que a entrada já não é necessária.
4. **Entrada D1.** A implementação V1 já foi aprovada e validada. Recomendação:
   remover, após confirmação no gate, `client/preview-d1.html`,
   `client/src/preview-d1.jsx`, `client/src/styles/preview-d1.css` e o input
   `previewD1` de `client/vite.config.js`, porque a página está stale e a
   funcionalidade estar em produção. Depois de push autorizado, exigir 404 da
   página e app intacta.
5. **Outras previews estáticas.** Inventaria e decide por ficheiro:
   `diag-viewport.html`, `preview-announcements.html`,
   `preview-compact-landscape.html`, `preview-d2d3.html`,
   `preview-landscape-fix.html` e `preview-popup.html`. A de announcements está
   ligada a D4 cancelado, mas isso **não autoriza** apagá-la automaticamente.
   `preview-chat.html` fica intocável. As quatro previews removidas em `b0f310a`
   não devem ser processadas novamente.
6. **Room-sweep/timers/SW/offline/flip A.** Recomendação: manter fora da Fase 8.
   Não mexer no registro de room-sweep, nos mapas `turnTimers`/
   `flipFallbackTimers`/`disconnectTimers`, no SW/offline ou na abordagem A do
   flip sem uma decisão separada que defina scope, testes e gate.
7. **Pixel diffs/regressão visual.** Acorda baseline nova e allowlist antes de
   usar o harness antigo: os baselines da Fase 6 estão desatualizados por D1 e
   pelas mudanças da Fase 7. Remoção de previews não deve alterar um píxel da
   app; qualquer diferença fora da allowlist bloqueia o gate.

Regista cada decisão no `TODO.md` no commit de docs da fase. Se o utilizador
alterar uma recomendação, segue a decisão dele.

### 3. Implementação por alvo (só depois das aprovações)

- **E11:** executa o profiler antes, estabiliza apenas as props aprovadas,
  aplica memoização dirigida e repete exatamente a mesma medição depois. Regista
  números, metodologia e efeitos colaterais. Se não houver benefício ou as props
  continuarem instáveis, para e documenta; não escales o refactor.
- **E6:** um alvo por commit. Faz grep de imports/referências antes e depois,
  remove apenas o aprovado, atualiza inputs Vite/imports/testes/documentação e
  confirma build sem entradas órfãs. Não apagues pastas inteiras por analogia.
- **D1/previews:** remove apenas os ficheiros autorizados; confirma que `dist/`
  já não contém as entradas removidas e que `index.html`/app não foram alterados.
- **Popup, se aprovado:** atualiza em conjunto `App.jsx`, `GameModals.jsx`,
  motor, `RulesModal`, `CONTRA_MODE`, testes e `AGENTS.md`, conforme a decisão.
  Corre `contra-tap-test.cjs` a 650 ms e os testes do ramo que tiveres alterado.
- Não implementes room-sweep/timer maps, SW versioning/offline, abordagem A do
  flip, chat, B7/B9 ou expansão de D12 sem uma autorização separada que mude
  explicitamente este scope.

### 4. Regressões obrigatórias

- Suite completa verde (**306 + novos**) + build do cliente + soak
  `F6_SOAK_GAMES=100`.
- Profiler antes/depois com números e props estáveis antes de memoizar; pixel
  diffs apenas na baseline/allowlist aprovadas, com zero diferenças fora dela.
- E2E afetados: `flows-test.cjs`, `home-test.cjs`, `flip-gate-test.cjs` com gate
  **ativo**, `afk-seat-test.cjs` se mexeres em timers, `difficulty-select-test.cjs`
  (13 checks atuais), `contra-tap-test.cjs` a 650 ms, drag
  (`drag-unified-test.cjs`, `drag-anim-test.cjs`, `ghost-test.cjs`), spectate
  incluindo D12 e `pwa-test.cjs` **18 checks** contra preview local.
- Se mexeres em cleanup/timers (só com scope separado), acrescenta o gate E7 de
  imports sem side effects e os testes de timers afetados.
- Em produção, após push autorizado: app 200 e assets esperados; 404 apenas das
  páginas cuja remoção foi aprovada; `preview-chat.html` 200; `offline.html` 404;
  PWA 18 checks. **Testes que criam salas em produção só com autorização
  explícita nesse momento**; caso contrário, corre-os localmente e faz apenas
  smoke read-only em produção.
- Regista qualquer flake/stale test com prova de pré-existência antes de o
  classificar como não bloqueante; não persigas issues antigas sem pedido.

## Gate final da Fase 8

Só considera a fase pronta quando:

- Baseline real registado antes de editar (suite, build, soak e inventário E2E).
- Decisões E11/E6/previews aprovadas pelo utilizador antes da implementação.
- Profiler antes/depois com números; props estáveis antes de memoizar; benefício
  demonstrado ou relatório de não alteração aprovado.
- Inventário E6 com referências e aprovação por alvo; zero remoções não
  autorizadas; `ContraModal`/popup tratado no cliente, motor, regras e testes se
  tiver sido aprovado.
- Suite + build + soak + E2E + PWA verdes; pixel diffs dentro da allowlist.
- Build sem as entradas removidas; app e chat intactos em produção; 404 apenas
  das páginas autorizadas.
- Documentação atualizada com o estado real, resultados, decisões pendentes,
  reestimativa e **checklist de testes manuais na app**; resumo gen-UI válido.
- Commits somente com autorização explícita do utilizador.

## Plano futuro — não implementes agora

| Fase/tema | Scope |
|---|---|
| 9 | Recontar e migrar os scripts `window.__socket` (41 em 2026-12-31); depois B7 development-only; confirmar `CLIENT_ORIGIN`; B9 fail-closed no mesmo deploy; health checks sem `Origin`; release completo e rollback |
| Abordagem A do flip | Escopada em `TODO.md`, variante A2 recomendada, mas **por agendar e fora da Fase 8 sem decisão expressa** |
| Chat G4 | Adiado; `preview-chat.html` intocável |
| Room-sweep/timer maps/SW versioning/offline | Não aprovados por omissão; exigem decisão, scope e gate próprios |

Restrições que deves preservar desde já:

- **Chat G4:** não implementes; preview de chat intocável.
- **Abordagem A do flip:** não implementes nesta sessão.
- **B7/B9:** não atives agora. Na Fase 9, migrar primeiro todos os scripts
  `window.__socket`, depois limitar o socket a development; confirmar
  `CLIENT_ORIGIN` e só então ativar CORS fail-closed no mesmo deploy.
- **D4/D8:** não reintroduzir toasts/announcements, offline fallback ou SW
  versioning sem nova decisão.
- **Flip gate, bots e Fases 5/6:** não partas; corre as regressões correspondentes
  se mexeres nesses ficheiros.
- **D12:** não alargar a salas em lobby sem nova decisão.
- **E6:** nenhuma remoção sem inventário e confirmação explícita; popup inclui
  motor e `RulesModal` na decisão.
- **E10/timers:** não faças cleanup de room-sweep ou dos mapas de timers sem
  scope próprio aprovado.
- **A15:** teclado fora de scope; toque e rato apenas.
- Achados não aprovados — timer-map cleanup, SW versioning, privacidade da room
  list, performance CSS, zoom/tipografia/`pendingAction` e CI — exigem decisão
  separada; não os adicionar silenciosamente.
- **Transição de fases:** no fim, quando o utilizador disser para avançar,
  **prepara o prompt da Fase 9** (este ficheiro) com commit de docs separado —
  não implementes a Fase 9 nesta sessão.

## Previews atuais e cleanup

Estado verificado em 2026-12-31 (reconfirmar antes de remover):

- HTTP 200: `preview.html`, `preview-d1.html`, `diag-viewport.html`,
  `preview-announcements.html`, `preview-compact-landscape.html`,
  `preview-d2d3.html`, `preview-landscape-fix.html`, `preview-popup.html` e
  `preview-chat.html`.
- HTTP 404 após `b0f310a`: `preview-rounds.html`, `preview-rounds-fixed.html`,
  `preview-melds-scroll.html` e `preview-melds-5-3.html`.
- HTTP 404 após `a3ec7c7`: `offline.html`.

A remoção da entrada D1 está prevista no plano, mas deve ser confirmada no gate.
Todas as outras remoções exigem decisão por ficheiro. **Chat permanece
intocável.**

## Commits — só depois do gate e com autorização explícita

Não faças commit durante a execução se não tiveres autorização nesse passo. Não
mistures ficheiros de documentação de handoff com trabalho da Fase 8. Sem
autorização, apresenta o diff e deixa tudo por commitar. Quando um commit for
autorizado, usa `git add` com caminhos explícitos (inclui ficheiros NOVOS
untracked) e verifica:

```bash
git diff --cached --name-only | grep -i zone
```

Nunca adiciones os três PDFs. Formato obrigatório:

```bash
git commit -m "$(cat <<'EOF'
Fase 8: descrição concreta da mudança

Generated by Mistral Vibe.
Co-Authored-By: Mistral Vibe <vibe@mistral.ai>
EOF
)"
```

Não faças push/deploy sem autorização explícita (cada push dispara deploy
automático na Vercel E na Render). Não faças ações destrutivas, force push ou
reescrita de histórico.

## Entrega esperada no fim

Apresenta em PT-PT:

1. O que foi realmente executado e os comandos/resultados (baseline, soak,
   profiler antes/depois, E2E com números e pixel diffs com números).
2. As decisões de scope aprovadas e quais recomendações foram alteradas pelo
   utilizador — em particular alvos E11 e cada remoção E6/preview.
3. O resultado do gate: props estáveis, profiler, regressões, PWA, build sem
   entradas removidas e estado HTTP da app/chat/páginas removidas.
4. Problemas encontrados fora de scope e decisões necessárias.
5. Reestimativa e confirmação de que o gate da Fase 8 passou, ou bloqueios reais.
6. **Uma pequena lista de testes manuais para o utilizador fazer na app.**
7. Um pequeno resumo gen-UI válido (formato na secção de instruções).

E, **quando o utilizador disser para avançar para a Fase 9**: prepara o prompt
da Fase 9 (este ficheiro) com commit de docs separado — **não implementes a
Fase 9 nesta sessão**.

Declara explicitamente: não avançaste para a Fase 9, não implementaste chat nem
a abordagem A do flip, não ativeste B7/B9, não expandiste D12, não fizeste
cleanup de room-sweep/timer maps nem SW/offline sem decisão, não reintroduziste
D4/D8, não removeste código E6 sem aprovação, não partiste as Fases 5/6 e não
fizeste commit/push/deploy sem autorização.
