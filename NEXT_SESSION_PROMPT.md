# Prompt autónomo para a nova sessão

> **Estado (2026-12-30):** as Fases 0, 1, 2, 3, 4 e 5 estão concluídas,
> commitadas e com push. Fase 5 (Bot AI e dificuldade) = `3b68020`
> (implementação) + `ceb6333` (docs) + `7fc822f` (Estado do TODO) +
> `316ae91` (fix do popup nativo do seletor) + `a6af3eb` (dropdown custom com
> o tema do jogo, aprovado visualmente pelo utilizador) + `bf5b15f` (limpeza:
> preview temporária removida). G3 validado em produção 13/13. Suite atual:
> **304 testes do servidor verdes**. **Este prompt é para a Fase 6.** Não
> voltar a executar as Fases 0–5; o estado real está em
> `IMPLEMENTATION_PLAN.md` (secção 2.13) e em `TODO.md`.
>
> **Regra de transição de fases (decidida pelo utilizador):** as fases são
> SEMPRE executadas em sessões diferentes. No fim desta sessão, quando o
> utilizador disser para avançar para a Fase 7, **não a implementes aqui** —
> prepara o prompt da Fase 7 (este ficheiro) para a sessão seguinte, com commit
> de docs separado.

Copiar todo o conteúdo abaixo da linha `---` para a nova sessão.

---

## Missão desta sessão

Vais trabalhar no projeto **Continental Multiplayer**, em
`D:\Pessoal\projects\continental-game-mp` (`/d/Pessoal/projects/continental-game-mp`
em Git Bash).

O utilizador aprovou um plano de 10 fases (Fases 0–9). **Nesta sessão, executa
apenas a Fase 6 — Refatoração estrutural e CSS (E1, E4, E5, E7, D9, D10,
com o drag por último)**. A Fase 6 é, por design, uma fase com **decisões
a aprovar pelo utilizador antes da implementação**: as decisões de scope
(listadas na secção «Trabalho exato», ponto 2) têm de ser apresentadas com
recomendações concretas e aprovadas **antes** de escreveres código de
produção. No fim, apresenta o gate, os resultados, as decisões pendentes e uma
reestimativa. Não avanças para a Fase 7 sem nova instrução explícita do
utilizador — e, quando ele disser para avançar, prepara o prompt da Fase 7 em
vez de a implementar (regra de transição).

**Não implementes a abordagem A do flip** (revelação progressiva, variante A2)
— está escopada em `TODO.md` (secção «Abordagem A — revelação progressiva do
flip»); o agendamento (sessão própria depois da Fase 5 ou Fase 9) é uma
decisão pendente do utilizador e **não faz parte da Fase 6**.

## Lê primeiro e preserva o estado

1. Lê integralmente `AGENTS.md`, `IMPLEMENTATION_PLAN.md`, `TODO.md`,
   `NEXT_SESSION_PROMPT.md`, `README.md` e `DEPLOYMENT.md`. No plano, lê com
   atenção: secção 2.13 (estado real da Fase 5), 4.4 (backlog D1–D18, em
   particular D9/D10), 4.5 (backlog E1–E12/F1–F6, em particular E1/E4/E5/E7),
   5 (achados ainda não aprovados), 6 (Fase 6 e gate; Fases 7–9 para saberes
   o que NÃO implementar) e 7.4/7.5 (notas técnicas do cliente/CSS e ordem de
   refactoring). No TODO, lê as «Restrições que não podem ser perdidas», as
   secções de execução da Fase 5 e a secção «Abordagem A — revelação
   progressiva do flip» (para saberes o que NÃO implementar).
2. Executa:

   ```bash
   cd /d/Pessoal/projects/continental-game-mp && git status --short
   cd /d/Pessoal/projects/continental-game-mp && git log --oneline -8
   ```

3. O repositório deve estar limpo exceto três PDFs untracked. Se encontrares
   alterações por commitar, preserva-as e revê-as, mas não as mistures com
   commits da Fase 6. Antes do primeiro commit, pergunta ao utilizador; sem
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
- Últimos commits: `bf5b15f` (limpeza da preview do seletor), `a6af3eb`
  (dropdown custom do seletor de dificuldade), `316ae91` (fix color-scheme do
  popup nativo), `7fc822f` (Estado do TODO), `ceb6333` (docs da Fase 5),
  `3b68020` (implementação da Fase 5).
- Última baseline registada: **304 testes do servidor verdes**, build do
  cliente OK, E2E verdes (locais e em produção, incl. 13/13 no seletor de
  dificuldade). **Confirma novamente antes de editar; não assumas que este
  prompt executou testes.**
- **Alvos da Fase 6 (tamanhos reais medidos em 2026-12-30):**
  `client/src/App.jsx` **1593 linhas** (alvo principal do E1);
  `server/src/socket/gameSocket.js` **727 linhas**, ~20 handlers socket (alvo
  do E7); CSS: `theme.css` 96 linhas (tokens), `ui.css` 148, `table.css` 204,
  `game.css` **681 linhas com 15 `@media` espalhadas**, `preview-d1.css` 80
  (referência D1, intocável); `client/src/ui/Hand.jsx` 171 (fórmula da strip
  ~linhas 79–80, `zIndex: idx` ~158); `client/src/ui/PlayingCard.jsx` 55
  (cantos ~48–50, pip central ~49); `client/src/ui/NewLobby.jsx` 190 (D12 já
  implementado: `handleSpectateClick` ~56–58, botão `Ver jogo` ~151–158);
  `client/src/main.jsx` 20 linhas (sem ErrorBoundary — E12, **sem fase
  atribuída no plano; não incluir sem decisão**).
- **Fase 5 está em produção e NÃO deve ser partida:** bot AI por níveis
  (`server/src/engine/botAI.js` 180 linhas + `botRng.js` 95 — RNG com seed,
  jitter por nível, modelação de adversários), guarda de ciclos por repetição
  de assinatura **K=30** (`BOT_CYCLE_REPEAT_LIMIT`, evento `cycle_end`,
  amostra após cada ação de bot gateada por `eventSeq`), seletor de
  dificuldade **custom** no lobby (`client/src/ui/BotDifficultySelect.jsx` —
  trigger + menu em DOM; hooks `data-bot-difficulty`,
  `.bot-difficulty-trigger`, `.bot-difficulty-option[data-level]`; handler
  `set_bot_difficulty` com payload `{ code, level }`). Se mexeres nestes
  ficheiros, mantém todos os comportamentos e corre os E2E соответствующих.
- **Flip gate (A5 + follow-ups) está em produção e NÃO deve ser reimplementado
  nem alterado:** `openingFlipPending`, rejeição `FLIP_PENDING`, ack
  `opening_flip_done` de todos os humanos ligados + fallback
  (`FLIP_FALLBACK_MARGIN_MS` 15 s), `FLIP_TIMING` partilhado, mãos e descarte
  escondidos no DTO durante o pending, overlay só enquanto pending, modal
  `seat_taken_over` (C7: 3 tempos esgotados → lugar vira bot). Se a tua
  mudança tocar neste fluxo, mantém todos estes comportamentos e corre os E2E
  do flip como regressão.
- **Motor de validação partilhado (Fase 4):** `contractSearch.js` com deadline
  wall-clock de 100 ms e exhaustão loud. P95 de decisão de bot medido na Fase 5:
  0,43–0,49 ms por nível. Não degradar.
- Inventário E2E em `D:\Pessoal\tools\browser` (72+ scripts): clássicos
  (`flows-test.cjs`, `contra-tap-test.cjs`, `pwa-test.cjs`, `home-test.cjs`),
  do flip (`flip-gate-test.cjs` — gate completo + mãos + F5; aceita
  `[baseUrl]`; `afk-seat-test.cjs` — precisa de servidor com
  `FLIP_GATE_ENABLED=0 TURN_TIMEOUT_MS=4000 BOT_DELAY_MS=100`; só local;
  `flip-dto-probe.cjs` — sonda socket do DTO) e da Fase 5
  (`difficulty-select-test.cjs` — **13 checks** com cliques reais no dropdown
  custom e **leave_room best-effort no `finally`** para não deixar salas
  listadas; `difficulty-visual-check.cjs` — screenshots do menu DOM;
  `fase5-prod-probe.cjs` — sonda de produção do handler
  `set_bot_difficulty`). **`flows-test.cjs` foi robustecido na Fase 5**
  (ramos de flip e de round_end no driver de esperas; 6/6 verificado com gate
  ativo e com gate off), mas a recipe oficial para workflows antigos continua
  a ser `FLIP_GATE_ENABLED=0`. **`contra-tap-test.cjs` é flaky com
  `BOT_DELAY_MS=100`** (falha pré-existente confirmada) — valida-o sempre a
  650 ms ou contra produção.
- Salas de teste em produção: após um run E2E, o `leave_room` no `finally`
  deixa a sala visível durante ~2 min (`RECONNECT_GRACE_MS`) até os lugares
  virarem bots — **janelamento aceite pelo utilizador**; não é preciso mudar
  o servidor.
- A Render free tier dorme; o primeiro pedido pode demorar 30–60 s e as salas
  em memória perdem-se.

## Instruções obrigatórias de trabalho

- Comunica em PT-PT, de forma concisa, sem emojis.
- Segue `AGENTS.md`, incluindo a hierarquia de instruções e a leitura dos
  ficheiros/testes antes de editar.
- Antes de começares, cria um run `paseo-progress` chamado
  `Fase 6 — Refatoração estrutural e CSS (E1/E4/E5/E7, D9/D10)`, com tickets
  para baseline, leitura dos alvos, decisões de scope e aprovação do
  utilizador, implementação por ID (E1 com um ticket por extração), E7, E4,
  E5+D9/D10, pixel diffs, regressões E2E e gate final. Mantém tickets e ticker
  atualizados e fecha o run no fim.
- Usa gen-ui para resumos de trabalho. **Formato que compila (descoberto na
  Fase 5):** `Card("título", [filhos])`, `Text("texto", tone?)`,
  `Row(children)`, `Icon("nome")`; os filhos de um `Card` são componentes ou
  strings (arrays de componentes funcionam); o top-level só aceita componentes
  ou texto — **nunca objetos/arrays soltos**; `Item`/`ListItem` **não
  existem**. Regras: aspas duplas normais em todas as strings, zero
  backslashes, zero emojis, zero aspas simples dentro de strings, zero `+` no
  título de um `Card`; evita `Choice`; blocos abaixo de 20 000 caracteres. Se
  um bloco falhar, envia texto simples e corrige o formato.
- Testes E2E em foreground com timeout. Servidores de longa duração só em
  background processes, lendo output e parando-os no fim. Processes em
  background são estrangulados pelo Windows — evidência e E2E em foreground.
- Em cada comando Git Bash: `export PATH="$PATH:/c/Program Files/nodejs"` e usar
  `npm.cmd`.
- Não reintroduzas HTML5 drag/drop. Ordem CSS: `theme.css`, `ui.css`,
  `table.css`, `game.css` por último.
- Preserva os hooks E2E: `data-phase`, `data-contra-decider`, `data-contra-role`,
  `data-card-id`, `data-meld-player-id`, `data-meld-group-index`,
  `data-table-drop`, `data-my-melds`, `data-player-seat`, e os da Fase 5:
  `data-bot-difficulty`, `.bot-difficulty-trigger`,
  `.bot-difficulty-option[data-level]`.
- **Textos de UI:** ao mudar labels visíveis, atualiza com `sed` todos os
  scripts em `D:\Pessoal\tools\browser\*.cjs` que referenciem esses textos
  (regra fixa do utilizador em `AGENTS.md`).
- Mudanças visuais que o utilizador quer aprovar: preview temporária publicada
  em prod com link clicável completo na resposta; commit final só após
  aprovação; preview removida no commit de limpeza depois da aprovação
  (foi assim que a preview do seletor foi tratada na Fase 5).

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
pequeno; para os workflows antigos do flip adiciona `FLIP_GATE_ENABLED=0` (o
`flip-gate-test.cjs` precisa do gate **ativo**, ou seja, sem essa env); cliente
com `npm.cmd run preview -- --host 127.0.0.1 --port 5173 --strictPort`
(`flows-test.cjs` tem `http://localhost:5173/` hardcoded); scripts em
foreground com `timeout`; parar ambos no fim. **`contra-tap-test.cjs`: corre a
`BOT_DELAY_MS=650`** (a 100 ms é flaky por culpa do script, não do produto).
Para verificar a limpeza de salas de teste podes usar `RECONNECT_GRACE_MS`
pequeno (ex.: 3000) no servidor local.

Chrome: `C:\Program Files\Google\Chrome\Application\chrome.exe`.
Puppeteer: `D:\Pessoal\tools\browser\node_modules\puppeteer-core`.
Screenshots: `D:\Pessoal\tools\browser\shots\`.

## Trabalho exato da Fase 6

### 1. Baseline antes de alterações

- Executa os testes do servidor (304) e o build do cliente e regista os
  resultados reais. Corre o soak `F6_SOAK_GAMES=100` e regista o resultado real.
- Lê integralmente os alvos: `client/src/App.jsx` (1593 linhas),
  `server/src/socket/gameSocket.js` (727), `client/src/ui/Hand.jsx`,
  `client/src/ui/PlayingCard.jsx`, `client/src/ui/NewLobby.jsx`,
  `client/src/main.jsx`, `client/index.html`, os cinco CSS
  (`theme/ui/table/game/preview-d1`) e `client/src/socket.js`.
- Mapeia: (a) onde vivem session/room list/spectate/flights/animations/
  selectors/drag dentro do App.jsx (para o E1); (b) os domínios de handlers do
  gameSocket (para o corte do E7); (c) duplicações candidato a E4 entre
  cliente/servidor/shared; (d) os tiers e `@media` atuais do CSS (para E5/D9/D10).
- Não corrijas bugs fora do scope da Fase 6; regista-os para decisão.

### 2. Decisões a aprovar ANTES de implementar (gate: decisões aprovadas)

Apresenta ao utilizador, em PT-PT, as decisões abaixo **com recomendações
concretas**, e obtém a aprovação dele **antes de escrever código de
produção**:

1. **Pixel diffs — quais são as «cinco views» e com que ferramenta.**
   Recomendação: views = home/lista de salas, lobby de sala, mesa de jogo,
   mão com 14+ cartas e modais (round end/scoreboard); capturas com Puppeteer
   em viewports fixos (390×844 mobile, 1280×800 desktop, 768×1024 tablet
   portrait para D9, 844×390 landscape para D10), antes e depois, comparadas
   por diff de píxeis (ex.: pixelmatch) com limiar acordado; guardar em
   `D:\Pessoal\tools\browser\shots\`.
2. **D9/D10 — aprovação visual.** Recomendação: como são as únicas mudanças
   visuais intencionais, apresentar screenshots before/after nos viewports
   afetados para aprovação no gate (ou preview temporária publicada se o
   utilizador preferir) — decidir com ele.
3. **E4 — inventário de deduplicação.** Recomendação: apresentar a lista
   concreta de duplicados encontrados (ex.: helpers de cartas/pontos/fases
   duplicados entre cliente e servidor) e implementar **apenas** os approved.
4. **E7 — proposta de corte de `gameSocket.js` em módulos.** Recomendação:
   separar por domínio (ex.: lobby/salas, ações de jogo, bots/timers,
   spectate, partilhados de rate-limit/validação/emissão), com um objeto de
   contexto partilhado; gate: imports sem side effects; **não** incluir o
   cleanup dos mapas `turnTimers`/`disconnectTimers` (achado separado, não
   aprovado).
5. **E1 — confirmar a ordem de extração e o ritmo de commits.** Recomendação:
   session → room list → spectate → flights → animations → selectors →
   **drag por último**, **um commit por extração**, com suite+build verdes
   após cada uma e hooks E2E preservados.

Se o utilizador alterar alguma recomendação, segue a decisão dele e regista-a
no `TODO.md`/plano no commit de docs da fase.

### 3. Implementação por ID (só depois das aprovações)

- **E1 — hooks do cliente:** extrai na ordem aprovada, um commit por extração;
  preserva todos os hooks E2E e comportamentos (incl. supressão de UI durante
  o flip e o dropdown custom do seletor); **drag por último**, com a suite de
  drag verde antes de dar a extração por concluída.
- **E7 — modularização de `gameSocket`:** aplica o corte aprovado; imports sem
  side effects (gate); mantém rate limits, revalidação C8, cap de 30 passos de
  `runBotsIfNeeded`, grace de reconnect e todos os comportamentos do flip/AFK.
- **E4 — deduplicação:** apenas os items do inventário aprovado; shared/
  continua a ser importado pelos dois lados.
- **E5 — tokens e tiers CSS:** consolida tokens/tiers conforme aprovado;
  mantém a ordem de imports theme → ui → table → game por último.
- **D9/D10 — responsivo:** tier tablet portrait + cap de largura landscape
  conforme aprovado; **única mudança visual intencional** — todo o resto tem de
  ficar pixel-idêntico (verificado pelos pixel diffs).

### 4. Regressões obrigatórias

- Suite completa verde (304 + novos) + build do cliente + soak
  `F6_SOAK_GAMES=100`.
- **Suite completa de drag** verde (gate específico da fase).
- **Pixel diffs** nas cinco views aprovadas: diferenças limitadas às mudanças
  intencionais D9/D10.
- **Imports do servidor sem side effects** (gate específico do E7).
- E2E: `flows-test.cjs` OK (recipe com `FLIP_GATE_ENABLED=0`); 
  `flip-gate-test.cjs` com gate **ativo**; `contra-tap-test.cjs` **a 650 ms**;
  `afk-seat-test.cjs` se mexeres em timers (servidor com
  `FLIP_GATE_ENABLED=0 TURN_TIMEOUT_MS=4000 BOT_DELAY_MS=100`);
  `difficulty-select-test.cjs` 13/13 se mexeres no lobby/seletor.
- Em produção (se houver deploy autorizado): `pwa-test.cjs`, `home-test.cjs`,
  `contra-tap-test.cjs`, `flip-gate-test.cjs` e `difficulty-select-test.cjs`
  contra a URL de produção.

## Gate final da Fase 6

Só considera a fase pronta quando:

- Baseline real registado (304 testes, build, soak) antes de editar.
- **Decisões de scope aprovadas pelo utilizador** antes da implementação
  (cinco views + ferramenta de pixel diff; aprovação visual de D9/D10;
  inventário E4; corte E7; ordem E1).
- E1/E4/E5/E7/D9/D10 implementados conforme aprovado; drag por último.
- **Suite completa de drag verde.**
- **Pixel diffs nas cinco views limitados às mudanças intencionais D9/D10.**
- **Imports do servidor sem side effects.**
- Suite verde + build + soak + E2E de regressão verdes (incl. flip gate).
- Apresentas resultados, decisões pendentes e reestimativa; commit só com
  autorização explícita do utilizador.

## Plano futuro — não implementes agora

| Fase | Scope |
|---|---|
| 7 | Nova preview mobile D1 (V1/V2/V3); depois D2–D8/D11/D13–D15; D12 só regressão |
| 8 | E11/E6 e cleanup aprovado; remoção da entrada temporária D1 |
| 9 | Migração dos 12 scripts `window.__socket`, B7/B9, CORS fail-closed e release final |
| — | **Abordagem A do flip** (revelação progressiva, variante A2 recomendada): escopada em `TODO.md`, sessão própria (depois da Fase 5 ou Fase 9 — agendamento pendente do utilizador) — não implementes nesta sessão |

Restrições que deves preservar desde já:

- **Chat G4:** não implementes. O utilizador disse `Não faças já o chat`.
- **D1 mobile:** não implementes a proposta B atual. Desktop A mantém rank +
  naipe nos dois cantos e pip central. D1 é da Fase 7.
- **B7/B9:** não atives agora. Na Fase 9, migrar primeiro os scripts
  `window.__socket`, depois limitar o socket a development; confirmar
  `CLIENT_ORIGIN` e só então ativar CORS fail-closed no mesmo deploy.
- **D11:** proteger lugares humanos ligados ou desligados; claim apenas de
  lugares genuinamente vazios.
- **D12:** a entrada `Ver jogo` para salas em jogo já existe; apenas regressão.
- **Abordagem A do flip:** não implementes nesta sessão.
- **Flip gate e fixes do flip/AFK:** não reimplementes nem alteres os
  comportamentos em produção (pending, FLIP_PENDING, ack+fallback, mãos/
  descarte escondidos no DTO, overlay só durante pending, modal
  `seat_taken_over`).
- **Fase 5 (bots):** não partas a guarda de ciclos K=30, o RNG com seed, os
  níveis de dificuldade nem o dropdown custom do seletor.
- **E6:** `ContraModal`/popup e `preview.jsx` só com confirmação explícita
  (E6 é da Fase 8).
- **E10:** não inclui cleanup de `turnTimers`/`disconnectTimers` por sala;
  esse achado continua separado e **não aprovado** — não o faças aproveitar
  do E7.
- **E12** (ErrorBoundary) e **D7** (`lang`/`color-scheme` em `index.html`):
  sem fase atribuída/explícita para esta sessão — não incluir sem decisão.
- **A15:** teclado fora de scope; toque e rato apenas.
- Achados não aprovados — timer-map cleanup, versionamento do cache do SW,
  privacidade da room list, performance CSS, zoom/tipografia/`pendingAction`
  e CI — exigem decisão separada; não os adicionar silenciosamente.
- **Transição de fases:** no fim, quando o utilizador disser para avançar,
  **prepara o prompt da Fase 7** (este ficheiro) com commit de docs separado —
  não implementes a Fase 7 nesta sessão (regra registada em `AGENTS.md`).

## Previews temporárias a preservar

- D1: https://continental-game-mp.vercel.app/preview-d1.html
  — ficheiros `client/preview-d1.html`, `client/src/preview-d1.jsx`,
  `client/src/styles/preview-d1.css` e input `previewD1` em `client/vite.config.js`.
- Chat: https://continental-game-mp.vercel.app/preview-chat.html
  — `client/public/preview-chat.html`.
- A preview do seletor de dificuldade (`preview-dificuldade.html`) **já foi
  removida** no commit `bf5b15f` após aprovação — não a recries.

Não apagues nem recries estas previews na Fase 6.

## Commits — só depois do gate e com autorização explícita

Não faças commit durante a execução se não tiveres autorização. Não mistures
ficheiros de documentação de handoff com trabalho da Fase 6. Sem autorização,
apresenta o diff e deixa tudo por commitar. Quando um commit for autorizado, usa
`git add` com caminhos explícitos (inclui ficheiros NOVOS untracked) e verifica:

```bash
git diff --cached --name-only | grep -i zone
```

Formato obrigatório:

```bash
git commit -m "$(cat <<'EOF'
Fase 6: descrição concreta da mudança

Generated by Mistral Vibe.
Co-Authored-By: Mistral Vibe <vibe@mistral.ai>
EOF
)"
```

Não faças push/deploy sem autorização explícita (lembra: cada push dispara
deploy automático na Vercel E na Render). Não faças ações destrutivas.

## Entrega esperada no fim

Apresenta em PT-PT:

1. O que foi realmente executado e os comandos/resultados (baseline, soak,
   suite de drag, pixel diffs com números).
2. As decisões de scope aprovadas (e quais recomendações foram alteradas pelo
   utilizador).
3. O resultado dos pixel diffs (diferenças limitadas a D9/D10?) e da verificação
   de imports sem side effects.
4. Problemas encontrados fora de scope e decisões necessárias.
5. Reestimativa e confirmação de que o gate da Fase 6 passou, ou bloqueios reais.
6. Um pequeno resumo gen-ui válido (formato na secção de instruções).

E, **quando o utilizador disser para avançar para a Fase 7**: prepara o prompt
da Fase 7 (este ficheiro) com commit de docs separado — **não implementes a
Fase 7 nesta sessão**.

Declara explicitamente: não avançaste para a Fase 7, não implementaste a
abordagem A do flip, não implementaste chat, não alteraste D1/B7/B9, não
reimplementaste D12, não reimplementaste o flip gate, não fizeste cleanup dos
mapas de timers, não fizeste remoções E6, não partiste a Fase 5 (bots/seletor)
e não fizeste commit/push/deploy sem autorização.
