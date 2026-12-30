# Prompt autónomo para a nova sessão

> **Estado (2026-12-31):** as Fases 0–6 estão concluídas, commitadas e com
> push. Fase 6 (Refatoração estrutural e CSS) = `33c7ed0` (Ás=25) + E1 7/7
> (`999c4e5`…`6f5c464`, drag por último; App.jsx 1593→608 linhas) + `b400b7c`
> (E7) + `6dc74e8` (E4) + `dc63874` (E5) + `b7c56fc` (D9) + `ddc2307` (D10) +
> follow-ups do gate `d1d2ffe`/`686bb0f`/`1297caf` + docs `189d4d8` + fixes
> landscape `43a9f91` — **push `00daa1d..43a9f91` (18 commits) autorizado e
> validado pelo utilizador em produção (PWA no telemóvel)**. Suite atual:
> **306 testes do servidor verdes**. **Este prompt é para a Fase 7.** Não
> voltar a executar as Fases 0–6; o estado real está em `IMPLEMENTATION_PLAN.md`
> e em `TODO.md` (secção da Fase 6).
>
> **Regra de transição de fases (decidida pelo utilizador):** as fases são
> SEMPRE executadas em sessões diferentes. No fim desta sessão, quando o
> utilizador disser para avançar para a Fase 8, **não a implementes aqui** —
> prepara o prompt da Fase 8 (este ficheiro) para a sessão seguinte, com commit
> de docs separado.

Copiar todo o conteúdo abaixo da linha `---` para a nova sessão.

---

## Missão desta sessão

Vais trabalhar no projeto **Continental Multiplayer**, em
`D:\Pessoal\projects\continental-game-mp` (`/d/Pessoal/projects/continental-game-mp`
em Git Bash).

O utilizador aprovou um plano de 10 fases (Fases 0–9). **Nesta sessão, executa
apenas a Fase 7 — D1, UX e spectate**. A Fase 7 é, por design, uma fase com
**decisões a aprovar pelo utilizador antes da implementação**: o primeiro
entregável é a **nova preview mobile D1 em 3 variantes (V1/V2/V3)** para o
utilizador escolher — **não é código de produção** — e só depois da escolha se
implementa o D1 mobile e os restantes IDs (D2–D8, D11, D13–D15; D12 só
regressão). As decisões de scope (secção «Trabalho exato», ponto 2) têm de ser
apresentadas com recomendações concretas e aprovadas **antes** de escreveres
código de produção. No fim, apresenta o gate, os resultados, as decisões
pendentes, uma reestimativa e **uma pequena lista de testes manuais para o
utilizador fazer na app** (regra permanente do utilizador, `AGENTS.md`
convenção 9). Não avanças para a Fase 8 sem nova instrução explícita do
utilizador — e, quando ele disser para avançar, prepara o prompt da Fase 8 em
vez de a implementar (regra de transição).

**Não implementes a abordagem A do flip** (revelação progressiva, variante A2)
— está escopada em `TODO.md`; o agendamento é uma decisão pendente do
utilizador e **não faz parte da Fase 7**.

## Lê primeiro e preserva o estado

1. Lê integralmente `AGENTS.md`, `IMPLEMENTATION_PLAN.md`, `TODO.md`,
   `NEXT_SESSION_PROMPT.md`, `README.md` e `DEPLOYMENT.md`. No plano, lê com
   atenção: a secção «Fase 7 — D1, UX e spectate» (perto da linha 516), o
   backlog D1–D18 (secção 4.4, em particular D1–D8/D11–D15), as Fases 8 e 9
   (para saberes o que NÃO implementar) e os achados ainda não aprovados. No
   TODO, lê as «Restrições que não podem ser perdidas», a secção de execução
   da Fase 6 e a secção «Abordagem A — revelação progressiva do flip».
2. Executa:

   ```bash
   cd /d/Pessoal/projects/continental-game-mp && git status --short
   cd /d/Pessoal/projects/continental-game-mp && git log --oneline -8
   ```

3. O repositório deve estar limpo exceto três PDFs untracked. Se encontrares
   alterações por commitar, preserva-as e revê-as, mas não as mistures com
   commits da Fase 7. Antes do primeiro commit, pergunta ao utilizador; sem
   autorização, apresenta o diff e não faças commit. Não uses `git reset`,
   `git checkout --`, `git clean` ou qualquer ação destrutiva.
4. Não adiciones acidentalmente estes PDFs:
   `Auditoria-Continental-MP.pdf`, `Avaliacao-Pendente-Completa.pdf` e
   `Plano-Acao-Pendente.pdf`.
5. Não dependas de scratchpad de sessões anteriores. Toda a informação
   necessária está nos ficheiros do repositório acima.

## Contexto atual verificado

- Cliente React 19 + Vite; servidor Node + Express 5 + Socket.IO 4; `shared/`
  importado pelos dois lados. O servidor é autoritativo — toda a ação (humana
  ou de bot) é validada no servidor; uma ação de bot rejeitada é **sempre um
  bug**.
- Produção: frontend https://continental-game-mp.vercel.app e backend
  https://continental-game-mp.onrender.com. **Deploy automático por
  `git push origin main` (Vercel E Render)** — cada push dispara build nos
  dois. **Não faças push/deploy sem autorização explícita.**
- **O utilizador testa em PRODUÇÃO, na PWA do telemóvel.** Workflow
  obrigatório: mudanças visuais ou verificáveis só ele consegue testar depois
  de push autorizado; previews temporárias publicam-se em prod com **link
  clicável completo na resposta**; após cada deploy, o utilizador **fecha
  completamente a PWA e reabre** para carregar a nova versão (o service worker
  só cacheia `/assets/` com hash; navegações vão sempre à rede — não é
  preciso limpar cache). Planeia os pedidos de autorização de push com esta
  realidade em mente.
- Últimos commits (todos pushed): `43a9f91` (3 fixes landscape pré-existentes:
  melds dentro da caixa do grupo, lift da seleção no landscape, descarte
  sempre claro), `189d4d8` (docs Fase 6 + regra da lista de testes manuais),
  `1297caf` (contractSearch determinístico), `686bb0f` (DTO com
  `wentOutByRound`), `d1d2ffe` (CSS morto removido), `ddc2307` (D10), `b7c56fc`
  (D9), `dc63874` (E5), `6dc74e8` (E4), `b400b7c` (E7).
- Última baseline registada: **306 testes do servidor verdes** (304 + 2 novos
  do contractSearch determinístico), build do cliente OK, soak
  `F6_SOAK_GAMES=100` 7/7 com resumos idênticos em 2 corridas, E2E todos
  verdes e **validação do utilizador em produção**. **Confirma novamente antes
  de editar; não assumas que este prompt executou testes.**
- **Estado estructural após a Fase 6 (não partas):** `client/src/App.jsx`
  **608 linhas**; lógica em `client/src/hooks/` (`useSession.js`,
  `useRoomList.js`, `useSpectate.js`, `useFlights.js`, `useAnimations.js`,
  `useSelectors.js`, `useDrag.js`, `useTimeouts.js`, `useCountdown.js`);
  servidor com `server/src/socket/{shared,timers,bots,handlers}.js` + entry
  `gameSocket.js` (monta ctx + `initGameSocketModules()` — imports sem side
  effects é um gate permanente); `shared/scoring.js` (cardPoints, **Ás=25**)
  e `shared/ranking.js` (cascata C2) importados pelos dois lados; DTO público
  inclui `wentOutByRound` e `finalRanking`.
- **CSS após a Fase 6 (não partas sem regressão):** ordem de imports
  `theme.css` → `ui.css` → `table.css` → `game.css` (último); tokens em
  `theme.css` (incl. `--r-pill`, `--r-chip`); tiers de cartas: base 52×76,
  landscape com altura ≤500 px e portrait ≤380 px 42×62, **D9 tablet portrait
  601–999 px 58×86 (hand 104 px, avatar 44 px)**, tablet 1000–1399 px 58×86,
  desktop-big ≥1400 px 72×106; **D10:** `.table-felt` com `max-width: 720px`
  centrado em landscape curto; ghost espelha os tamanhos da mão + `scale(1.1)`.
  Fixes de especificidade em vigor: `.melds-zone .meld-cards .card:first-child`
  (0,4,0), `.hand .hand-card.selected/.peeked` no bloco landscape (0,3,0),
  `.pile.discard-pile:disabled { opacity: 1 }`. Ao mexeres em CSS, respecta
  estas especificidades — empates de spécificité com regras mais abaixo no
  ficheiro foram a causa de 3 bugs reportados em teste manual.
- **contractSearch (Fase 4 + follow-up):** deadline wall-clock de 100 ms em
  produção; `server/tests/simulation.test.js` corre em **modo determinístico**
  por orçamento de trabalho (`setContractSearchWorkBudgetForTests(200000)`) —
  **não remover** (elimina o flake de reprodutibilidade do soak sob carga).
- **Flip gate (A5 + follow-ups) em produção — não reimplementar nem alterar:**
  `openingFlipPending`, rejeição `FLIP_PENDING`, ack `opening_flip_done` +
  fallback (`FLIP_FALLBACK_MARGIN_MS` 15 s), mãos e descarte escondidos no DTO
  durante o pending, overlay só enquanto pending, modal `seat_taken_over`
  (C7: 3 tempos esgotados → lugar vira bot).
- **Fase 5 (bots) em produção — não partir:** guarda de ciclos K=30
  (`BOT_CYCLE_REPEAT_LIMIT`, evento `cycle_end`), RNG com seed por sala,
  níveis Easy/Medium/Hard com jitter, seletor de dificuldade **custom**
  (`client/src/ui/BotDifficultySelect.jsx`; hooks `data-bot-difficulty`,
  `.bot-difficulty-trigger`, `.bot-difficulty-option[data-level]`; handler
  `set_bot_difficulty`).
- **D12 já implementado:** entrada `Ver jogo` na lista do lobby para salas
  **em jogo**, incluindo password (`client/src/ui/NewLobby.jsx` +
  `App.jsx`). Fase 7 = apenas regressão/E2E; não alargar a salas em lobby.
- Inventário E2E em `D:\Pessoal\tools\browser` (72+ scripts): clássicos
  (`flows-test.cjs`, `contra-tap-test.cjs`, `pwa-test.cjs` — **18 checks**,
  `home-test.cjs`), do flip (`flip-gate-test.cjs` — gate **ativo**, sem
  `FLIP_GATE_ENABLED=0`; `afk-seat-test.cjs` — servidor com
  `FLIP_GATE_ENABLED=0 TURN_TIMEOUT_MS=4000 BOT_DELAY_MS=100`), da Fase 5
  (`difficulty-select-test.cjs` — **13 checks**) e da Fase 6
  (`ghost-test.cjs` — atualizado para o tier tablet de 58 px a 1280×800;
  `fase6-shots.cjs`/`fase6-diff.cjs` — harness de pixel diffs;
  `fase6-landscape-repro.cjs` e `fase6-touch-lift.cjs` — repro/medição de
  landscape com toque real, úteis para regressões). **`contra-tap-test.cjs`
  é flaky com `BOT_DELAY_MS=100`** — valida-o sempre a 650 ms ou contra
  produção. **`room-list-test.cjs` tem 1 check stale** («sala em jogo sai da
  lista») que contradiz a funcionalidade aprovada D12 — atualizá-lo requer
  decisão do utilizador (ficheiro fora do repo); relevante para a regressão
  D12 desta fase.
- **Harness de pixel diffs da Fase 6 (reutilizável):**
  `D:\Pessoal\tools\browser\fase6-shots.cjs [before|after|checkN] [baseUrl]`
  e `fase6-diff.cjs [beforeDir] [afterDir]`; 5 views (home, lobby, mesa,
  mao14, modais-roundend, modais-scoreboard) × 4 viewports (390×844, 844×390,
  768×1024, 1280×800); shots em `D:\Pessoal\tools\browser\shots\fase6\`.
  **Atenção:** a implementação do D1 mobile muda a face das cartas — os
  baselines existentes ficam desatualizados nessas zonas; acorda com o
  utilizador a allowlist de diffs antes de os usares como gate.
- Salas de teste em produção: após um run E2E, o `leave_room` no `finally`
  deixa a sala visível durante ~2 min (`RECONNECT_GRACE_MS`) — janelamento
  aceite pelo utilizador.
- A Render free tier dorme; o primeiro pedido pode demorar 30–60 s e as salas
  em memória perdem-se.

## Instruções obrigatórias de trabalho

- Comunica em PT-PT, de forma concisa, sem emojis.
- Segue `AGENTS.md`, incluindo a hierarquia de instruções e a leitura dos
  ficheiros/testes antes de editar.
- Antes de começares, cria um run `paseo-progress` chamado
  `Fase 7 — D1, UX e spectate`, com tickets para baseline, leitura dos alvos,
  decisões de scope e aprovação do utilizador, previews D1 V1/V2/V3 e
  aprovação da variante, implementação por ID (D1, D2–D8, D11, D13–D15, D12
  regressão), regressões E2E e gate final. Mantém tickets e ticker
  atualizados e fecha o run no fim.
- Usa gen-ui para resumos de trabalho. **Formato que compila:**
  `Card("título", [filhos])`, `Text("texto", tone?)`, `Row([filhos])`,
  `Icon("nome")`; os filhos de um `Card` são componentes ou strings (arrays de
  componentes funcionam); o top-level só aceita componentes ou texto —
  **nunca objetos/arrays soltos**; `Item`/`ListItem` **não existem**; `Row`
  recebe um único argumento (array de filhos). Regras: aspas duplas normais em
  todas as strings, zero backslashes, zero emojis, zero aspas simples dentro
  de strings, zero `+` no título de um `Card`; evita `Choice`; blocos abaixo
  de 20 000 caracteres. Se um bloco falhar, envia texto simples e corrige o
  formato.
- Testes E2E em foreground com timeout. Servidores de longa duração só em
  background processes, lendo output e parando-os no fim.
- Em cada comando Git Bash: `export PATH="$PATH:/c/Program Files/nodejs"` e usar
  `npm.cmd`.
- Não reintroduzas HTML5 drag/drop. Ordem CSS: `theme.css`, `ui.css`,
  `table.css`, `game.css` por último. Novos tiers/media queries no FIM de
  `game.css`; media queries não adicionam spécificité — verifica empates com
  regras posteriores no mesmo ficheiro.
- Preserva os hooks E2E: `data-phase`, `data-contra-decider`, `data-contra-role`,
  `data-card-id`, `data-hand-idx`, `data-meld-player-id`,
  `data-meld-group-index`, `data-table-drop`, `data-my-melds`,
  `data-player-seat`, `data-bot-difficulty`, `.bot-difficulty-trigger`,
  `.bot-difficulty-option[data-level]`, `[data-discard-drop]` — e quaisquer
  que adicionares para D2–D15 (documenta-os em `AGENTS.md`).
- **Textos de UI:** ao mudar labels visíveis, atualiza com `sed` todos os
  scripts em `D:\Pessoal\tools\browser\*.cjs` que referenciem esses textos
  (regra fixa do utilizador em `AGENTS.md`).
- Mudanças visuais que o utilizador quer aprovar: preview temporária publicada
  em prod com **link clicável completo na resposta** (precisa de autorização
  de push nesse momento); commit final só após aprovação; preview removida no
  commit de limpeza depois da aprovação.
- **Regra permanente (convenção 9 do `AGENTS.md`):** no gate final, além do
  resumo, envia **uma pequena lista de testes manuais para o utilizador fazer
  na app** (checklist curta e concreta, cobrindo o que mudou na fase).

## Comandos base

```bash
export PATH="$PATH:/c/Program Files/nodejs"
cd /d/Pessoal/projects/continental-game-mp/server && npm.cmd test
cd /d/Pessoal/projects/continental-game-mp/client && npm.cmd run build
```

Soak (baseline e regressão — determinístico por orçamento de trabalho):

```bash
cd /d/Pessoal/projects/continental-game-mp/server && F6_SOAK_GAMES=100 node --test tests/simulation.test.js
```

Recipe E2E local: servidor com `BOT_DELAY_MS=100` e todos os
`RATE_LIMIT_*_PER_MIN=200`; para testes de timeout adiciona `TURN_TIMEOUT_MS`
pequeno; para os workflows antigos do flip adiciona `FLIP_GATE_ENABLED=0` (o
`flip-gate-test.cjs` precisa do gate **ativo**, ou seja, sem essa env); cliente
com `npm.cmd run preview -- --host 127.0.0.1 --port 5173 --strictPort`
(`flows-test.cjs` tem `http://localhost:5173/` hardcoded); scripts em
foreground com `timeout`; parar ambos no fim. **`contra-tap-test.cjs`: corre a
`BOT_DELAY_MS=650`** (a 100 ms é flaky por culpa do script, não do produto).

Chrome: `C:\Program Files\Google\Chrome\Application\chrome.exe`.
Puppeteer: `D:\Pessoal\tools\browser\node_modules\puppeteer-core`.
Screenshots: `D:\Pessoal\tools\browser\shots\`.

## Trabalho exato da Fase 7

### 1. Baseline antes de alterações

- Executa os testes do servidor (**306**) e o build do cliente e regista os
  resultados reais. Corre o soak `F6_SOAK_GAMES=100` e regista o resultado real.
- Lê integralmente os alvos: `client/src/preview-d1.jsx`,
  `client/preview-d1.html`, `client/src/styles/preview-d1.css`,
  `client/vite.config.js` (input `previewD1`), `client/src/ui/PlayingCard.jsx`,
  `client/src/ui/Hand.jsx`, `client/index.html`, `client/public/sw.js`,
  `client/src/main.jsx`, e os componentes alvo de D2–D15 (modais, toasts,
  botões, `NewLobby.jsx`, claim de lugares em `App.jsx`/servidor).

### 2. Decisões a aprovar ANTES de código de produção

Apresenta ao utilizador, em PT-PT, com recomendações concretas, e obtém a
aprovação **antes** de escrever código de produção:

1. **D1 mobile — variantes de preview.** Recomendação: criar as 3 variantes
   do plano (V1: índice só no canto, pip escondido; V2: só rail de 14 px, sem
   naipe no canto; V3: índice bottom-left, sem naipe no canto superior, pip
   escondido), cada uma com **exatamente um indicador de naipe por faixa
   visível**, e publicá-las em prod para o utilizador escolher no telemóvel
   (precisas de autorização de push nesse momento). Testar nas previews: rank
   10, primeira/do meio/última carta, seleção, rotação, threshold e os quatro
   casos reais; preferir media queries com scope em vez de flag JS compact
   (evita threshold flapping). Desktop mantém a proposta A. **Só depois da
   escolha se implementa o D1 mobile.**
2. **D8 — offline fallback:** fallback simples sem versionamento do SW
   (recomendado) vs incluir versionamento/update do service worker (achado
   separado — só com aprovação explícita).
3. **Pixel diffs para as mudanças visuais do D1:** reutilizar o harness da
   Fase 6 com baseline novo e allowlist acordada (as faces das cartas mudam —
   define com o utilizador quais views/viewports podem ter diferenças).
4. **room-sweep** (`roomManager.js:67`, side effect de módulo): manter
   parqueado para o scope E10/Fase 8 (recomendado) ou encaixar nesta fase —
   decisão registada do utilizador no gate da Fase 6.
5. **room-list-test.cjs (fora do repo):** atualizar o check stale que
   contradiz D12 (recomendado, para a regressão D12 ficar limpa) ou manter —
   decisão do utilizador.

Se o utilizador alterar alguma recomendação, segue a decisão dele e regista-a
no `TODO.md` no commit de docs da fase.

### 3. Implementação por ID (só depois das aprovações)

- **D1 mobile:** implementa a variante escolhida pelo utilizador; desktop A
  inalterado (rank + naipe nos dois cantos + pip central). Cobre rank 10,
  primeira/do meio/última carta, seleção, rotação, threshold e os quatro casos
  reais. A proposta B atual (naipes sobrepostos) está rejeitada — não a
  reimplementes.
- **D2** contraste WCAG AA (verifica com axe); **D3** alvos de toque de 44 px;
  **D4** toast de sucesso + `aria-live`; **D5** modais acessíveis (foco,
  Escape, `aria-modal`); **D6** reduced motion (`prefers-reduced-motion`);
  **D7** `lang` e `color-scheme` em `client/index.html` (atenção: o fix
  `316ae91` do popup nativo já mexe em color-scheme — não duplicar nem
  partir); **D8** offline fallback conforme aprovado; **D11** claim apenas de
  lugares genuinamente vazios — proteger lugares humanos ligados **ou
  desligados** (atenção à interação com C7/`seat_taken_over` e com o
  `claimSeat` existente; nunca takeover indevido de lugar humano); **D13**
  confirmação de saída; **D14** indicador de disconnect; **D15** consistência
  de badges.
- **D12:** apenas regressão — E2E da entrada `Ver jogo` existente para salas
  em jogo, incluindo password; não reimplementar nem alargar a lobby.
- **Spectate:** E2E de spectate verde (faz parte do gate).

### 4. Regressões obrigatórias

- Suite completa verde (**306 + novos**) + build do cliente + soak
  `F6_SOAK_GAMES=100`.
- **WCAG/axe** nas telas alteradas (D2/D5).
- E2E: `flows-test.cjs` OK (recipe com `FLIP_GATE_ENABLED=0`);
  `flip-gate-test.cjs` com gate **ativo**; `contra-tap-test.cjs` **a 650 ms**;
  `afk-seat-test.cjs` se mexeres em timers (servidor com
  `FLIP_GATE_ENABLED=0 TURN_TIMEOUT_MS=4000 BOT_DELAY_MS=100`);
  `difficulty-select-test.cjs` 13/13 se mexeres no lobby/seletor;
  `home-test.cjs`; `pwa-test.cjs` **18 checks** (D7/D8 tocam em
  `index.html`/`sw.js`/`main.jsx`); suites de drag (`drag-unified-test.cjs`,
  `drag-anim-test.cjs`, `ghost-test.cjs`) e contra verdes; E2E de spectate
  incl. D12.
- Pixel diffs nas views acordadas, com diferenças limitadas à allowlist
  aprovada (D1 e restantes mudanças visuais intencionais).
- Em produção (após push autorizado): `pwa-test.cjs`, `home-test.cjs`,
  `contra-tap-test.cjs`, `flip-gate-test.cjs` e `difficulty-select-test.cjs`
  contra a URL de produção.

## Gate final da Fase 7

Só considera a fase pronta quando:

- Baseline real registado (306 testes, build, soak) antes de editar.
- Decisões de scope aprovadas pelo utilizador antes da implementação
  (variante D1, D8, allowlist de pixel diffs, room-sweep, room-list-test).
- **Variante D1 aprovada explicitamente** e implementada; D2–D8/D11/D13–D15
  implementados conforme aprovado; D12 apenas regressão.
- **WCAG/axe verde**; E2E de spectate incl. D12 verde; **18 checks PWA**
  verdes; suites de drag/contra verdes.
- Suite verde + build + soak + E2E de regressão verdes (incl. flip gate).
- Pixel diffs limitados às mudanças intencionais aprovadas.
- Apresentas resultados, decisões pendentes, reestimativa e **a lista de
  testes manuais na app**; commit só com autorização explícita do utilizador.

## Plano futuro — não implementes agora

| Fase | Scope |
|---|---|
| 8 | E11/E6 e cleanup aprovado; remoção da entrada temporária D1 após implementação aprovada; preview de chat mantém-se enquanto o chat estiver adiado |
| 9 | Migração dos 12 scripts `window.__socket`, B7/B9, CORS fail-closed e release final |
| — | **Abordagem A do flip** (revelação progressiva, variante A2 recomendada): escopada em `TODO.md`, agendamento pendente do utilizador — não implementes nesta sessão |
| — | **room-sweep** (`roomManager.js:67`): parqueado para o scope E10/Fase 8 salvo decisão em contrário |

Restrições que deves preservar desde já:

- **Chat G4:** não implementes. A preview de chat permanece intocável.
- **Abordagem A do flip:** não implementes nesta sessão.
- **B7/B9:** não atives agora. Na Fase 9, migrar primeiro os scripts
  `window.__socket`, depois limitar o socket a development; confirmar
  `CLIENT_ORIGIN` e só então ativar CORS fail-closed no mesmo deploy.
- **Flip gate e fixes do flip/AFK:** não reimplementes nem alteres os
  comportamentos em produção.
- **Fase 5 (bots/seletor) e Fase 6 (hooks, socket modular, shared/, tiers
  D9/D10, fixes landscape):** não partas — corre as regressões
  correspondentes se mexeres nesses ficheiros.
- **D12:** não alargar a salas em lobby sem nova decisão.
- **E6:** `ContraModal`/popup e `preview.jsx` só com confirmação explícita
  (E6 é da Fase 8).
- **E10:** cleanup de `turnTimers`/`disconnectTimers` por sala continua
  **não aprovado**; o room-sweep está parqueado salvo decisão.
- **A15:** teclado fora de scope; toque e rato apenas.
- Achados não aprovados — versionamento do cache do SW (salvo aprovação no
  D8), privacidade da room list, performance CSS, zoom/tipografia/
  `pendingAction` e CI — exigem decisão separada; não os adicionar
  silenciosamente.
- **Transição de fases:** no fim, quando o utilizador disser para avançar,
  **prepara o prompt da Fase 8** (este ficheiro) com commit de docs separado —
  não implementes a Fase 8 nesta sessão (regra registada em `AGENTS.md`).

## Previews temporárias

- D1: https://continental-game-mp.vercel.app/preview-d1.html
  — ficheiros `client/preview-d1.html`, `client/src/preview-d1.jsx`,
  `client/src/styles/preview-d1.css` e input `previewD1` em
  `client/vite.config.js` (commit `aae3bcd`). **Esta fase vai criar as
  variantes V1/V2/V3** — decide com o utilizador se são ficheiros novos ou um
  seletor de variante na preview existente, e apresenta os links clicáveis.
  A remoção da entrada temporária D1 é da **Fase 8**, depois da implementação
  aprovada — não a removas agora.
- Chat: https://continental-game-mp.vercel.app/preview-chat.html
  — `client/public/preview-chat.html`. **Intocável** enquanto o chat estiver
  adiado.

## Commits — só depois do gate e com autorização explícita

Não faças commit durante a execução se não tiveres autorização. Não mistures
ficheiros de documentação de handoff com trabalho da Fase 7. Sem autorização,
apresenta o diff e deixa tudo por commitar. Quando um commit for autorizado, usa
`git add` com caminhos explícitos (inclui ficheiros NOVOS untracked) e verifica:

```bash
git diff --cached --name-only | grep -i zone
```

Formato obrigatório:

```bash
git commit -m "$(cat <<'EOF'
Fase 7: descrição concreta da mudança

Generated by Mistral Vibe.
Co-Authored-By: Mistral Vibe <vibe@mistral.ai>
EOF
)"
```

Não faças push/deploy sem autorização explícita (lembra: cada push dispara
deploy automático na Vercel E na Render; o utilizador testa na PWA do
telemóvel em produção). Não faças ações destrutivas.

## Entrega esperada no fim

Apresenta em PT-PT:

1. O que foi realmente executado e os comandos/resultados (baseline, soak,
   axe/WCAG, E2E com números, pixel diffs com números).
2. As decisões de scope aprovadas (e quais recomendações foram alteradas pelo
   utilizador) — em particular a **variante D1 escolhida**.
3. O resultado do gate: D1 aprovado, WCAG/axe, spectate incl. D12, 18 checks
   PWA, drag/contra, pixel diffs dentro da allowlist.
4. Problemas encontrados fora de scope e decisões necessárias.
5. Reestimativa e confirmação de que o gate da Fase 7 passou, ou bloqueios
   reais.
6. **Uma pequena lista de testes manuais para o utilizador fazer na app**
   (regra permanente — convenção 9 do `AGENTS.md`).
7. Um pequeno resumo gen-ui válido (formato na secção de instruções).

E, **quando o utilizador disser para avançar para a Fase 8**: prepara o prompt
da Fase 8 (este ficheiro) com commit de docs separado — **não implementes a
Fase 8 nesta sessão**.

Declara explicitamente: não avançaste para a Fase 8, não implementaste a
abordagem A do flip, não implementaste chat, não ativeste B7/B9, não
reimplementaste D12 nem o flip gate, não fizeste cleanup de timers nem
room-sweep sem decisão, não fizeste remoções E6, não partiste as Fases 5/6
e não fizeste commit/push/deploy sem autorização.
