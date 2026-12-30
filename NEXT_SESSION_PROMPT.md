# Prompt autónomo para a nova sessão

> **Estado (2026-12-30):** as Fases 0, 1, 2, 3 e 4 estão concluídas, commitadas
> e com push. Fase 4 (spike A8) = `fb2b045` (implementação) + `52500ff` (docs);
> os fixes do flip/AFK da sessão de 2026-12-30 = `ee7c5da` + `9270011` +
> `c0152eb` + `114bb4e` + `c53a0d6`, todos pushed e verificados em produção.
> Suite atual: **266 testes do servidor verdes**. **Este prompt é para a
> Fase 5.** Não voltar a executar as Fases 0–4 nem os fixes do flip; o estado
> real está em `IMPLEMENTATION_PLAN.md` (secções 2.11, 2.12) e em `TODO.md`.
>
> **Regra de transição de fases (decidida pelo utilizador):** as fases são
> SEMPRE executadas em sessões diferentes. No fim desta sessão, quando o
> utilizador disser para avançar para a Fase 6, **não a implementes aqui** —
> prepara o prompt da Fase 6 (este ficheiro) para a sessão seguinte, com commit
> de docs separado.

Copiar todo o conteúdo abaixo da linha `---` para a nova sessão.

---

## Missão desta sessão

Vais trabalhar no projeto **Continental Multiplayer**, em
`D:\Pessoal\projects\continental-game-mp` (`/d/Pessoal/projects/continental-game-mp`
em Git Bash).

O utilizador aprovou um plano de 10 fases (Fases 0–9). **Nesta sessão, executa
apenas a Fase 5 — Bot AI e dificuldade (A9–A14, G3, F1 expandido)**, incluindo
o tratamento do achado **F6-L1** (ciclos de decisão de bots) como evidência e
critério de aceite explícito de A11/A14. A Fase 5 é, por design, uma fase com
**proposta de design aprovada pelo utilizador antes da implementação**: a
matriz de dificuldade Easy/Medium/Hard e as decisões de design que a moldam
têm de ser apresentadas e aprovadas **antes** de escreveres código de
produção. No fim, apresenta o gate, os resultados, as decisões pendentes e uma
reestimativa. Não avanças para a Fase 6 sem nova instrução explícita do
utilizador — e, quando ele disser para avançar, prepara o prompt da Fase 6 em
vez de a implementar (regra de transição).

**Não implementes a abordagem A do flip** (revelação progressiva, variante A2)
— está escopada em `TODO.md` (secção «Abordagem A — revelação progressiva do
flip») e o utilizador decidiu agendá-la para uma sessão própria **depois** da
Fase 5.

## Lê primeiro e preserva o estado

1. Lê integralmente `AGENTS.md`, `IMPLEMENTATION_PLAN.md`, `TODO.md`,
   `NEXT_SESSION_PROMPT.md`, `README.md` e `DEPLOYMENT.md`. No plano, lê com
   atenção: secção 2.11 (estado real da Fase 4/A8), 2.12 (fixes do flip/AFK e
   decisão B), 4.1 (backlog A1–A15, em particular A9–A14), 4.6 (G3 — matriz
   Easy/Medium/Hard) e 6 (Fase 5 e gate). No TODO, lê a secção «Abordagem A —
   revelação progressiva do flip» (para saberes o que NÃO implementar) e as
   secções de execução da Fase 4 e dos fixes do flip.
2. Executa:

   ```bash
   cd /d/Pessoal/projects/continental-game-mp && git status --short
   cd /d/Pessoal/projects/continental-game-mp && git log --oneline -5
   ```

3. O repositório deve estar limpo exceto três PDFs untracked. Se encontrares
   alterações por commitar, preserva-as e revê-as, mas não as mistures com
   commits da Fase 5. Antes do primeiro commit, pergunta ao utilizador; sem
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
  https://continental-game-mp.onrender.com. Deploy automático por
  `git push origin main`. **Não faças push/deploy sem autorização explícita.**
- Últimos commits: `c53a0d6` (3 fixes flip/AFK: mãos escondidas no DTO durante
  o pending, modal Reclamar/Observar para lugar tomado por bot, overlay do flip
  só enquanto pending), `114bb4e` (decisão B: descarte escondido + overlay sem
  counter), `c0152eb` (UI de turno suprimida durante o flip), `ee7c5da` (gate
  do flip A5), `fb2b045`/`52500ff` (Fase 4 A8).
- Última baseline registada: **266 testes do servidor verdes**, build do
  cliente OK, E2E verdes (locais e em produção). **Confirma novamente antes de
  editar; não assumas que este prompt executou testes.**
- **F6-L1 (estado pós-Fase 4/A8):** 3/100 jogos com ciclos de decisão de bots
  (baralho não vazio, zero stalls de exhaustão), seeds persistentes com valores
  reais em `server/tests/simulation.test.js` (`KNOWN_LIVELOCK_SEEDS`):
  `134623` (ronda 1, CONTRA, seat1, draw 70, discard 6), `174218` (ronda 5,
  DISCARD, seat4, draw 92, discard 1), `475140` (ronda 5, DISCARD, seat3,
  draw 49, discard 16). Scope **desta Fase 5 (A11/A14)**.
- **Motor de validação partilhado (Fase 4):** `server/src/engine/contractSearch.js`
  — exact-cover anclado + memo (cap 50 000) + bitmask BigInt; modos `exact`
  (humano) e `subset` (bots, descritores ordenados com variantes lazy);
  **deadline wall-clock de 100 ms** (env `CONTRACT_SEARCH_DEADLINE_MS`, hook
  `setContractSearchDeadlineForTests`) com exhaustão **loud**
  (`ERR.CONTRACT_SEARCH_EXHAUSTED` + telemetria `contract_search_exhausted`).
  Pior p95 realista medido: 37,4 ms. **As decisões de bot da Fase 5 têm de
  continuar dentro deste deadline** — mede o p95 por nível de dificuldade.
- **Bot AI atual** (`server/src/engine/botAI.js`, ~98 linhas, heurísticas
  determinísticas simples): `evaluateCardUtility`, `chooseDrawSource`,
  `chooseBestDiscard`, `findContractMelds` (delega no motor partilhado, modo
  subset), `shouldBotBuyContra` (com callback `onExhausted`), `tryAutoPlaceOnMelds`.
  Não existe hoje: níveis de dificuldade, aleatoriedade/seed, modelação de
  adversários nem timing variável.
- **Como os bots são conduzidos:** `playBotTurn`/`playBotContraDecision` em
  `server/src/engine/gameEngine.js`; `runBotsIfNeeded` em
  `server/src/socket/gameSocket.js` (delay `BOT_DELAY_MS` — prod 650 ms,
  testes 100 ms; cap de segurança de 30 passos; revalidação C8 após cada
  espera; early-return durante o flip pendente). Turn timer 90 s
  (`TURN_TIMEOUT_MS` env); contra em modo «tap» com janela de 10 s
  (`CONTRA_DECISION_MS`); grace de reconnect 2 min (`RECONNECT_GRACE_MS`).
- **Flip gate (A5 + follow-ups) está em produção e NÃO deve ser reimplementado
  nem alterado nesta sessão:** `openingFlipPending`, rejeição `FLIP_PENDING`,
  ack `opening_flip_done` de todos os humanos ligados + fallback
  (`FLIP_FALLBACK_MARGIN_MS` 15 s), `FLIP_TIMING` partilhado, mãos e descarte
  escondidos no DTO durante o pending, overlay só enquanto pending, modal
  `seat_taken_over` (C7: 3 tempos esgotados → lugar vira bot), evento
  `seat_taken_over`. Se a tua mudança de bots tocar neste fluxo, mantém todos
  estes comportamentos e corre os E2E do flip como regressão.
- **Abordagem A do flip** (revelação progressiva) está escopada em `TODO.md`
  para uma sessão própria **depois** da Fase 5 — **não a implementes agora**.
- Inventário E2E em `D:\Pessoal\tools\browser` (72+ scripts): além dos clássicos
  (`flows-test.cjs`, `contra-tap-test.cjs`, `pwa-test.cjs`, `home-test.cjs`),
  existem os novos da sessão do flip: `flip-gate-test.cjs` (gate completo +
  mãos + F5; aceita `[baseUrl]`), `afk-seat-test.cjs` (precisa de servidor com
  `FLIP_GATE_ENABLED=0 TURN_TIMEOUT_MS=4000 BOT_DELAY_MS=100`; só local) e
  `flip-dto-probe.cjs` (sonda socket do DTO). **`contra-tap-test.cjs` é flaky
  com `BOT_DELAY_MS=100`** (falha pré-existente confirmada) — valida-o sempre
  a 650 ms ou contra produção.
- A Render free tier dorme; o primeiro pedido pode demorar 30–60 s e as salas
  em memória perdem-se.

## Instruções obrigatórias de trabalho

- Comunica em PT-PT, de forma concisa, sem emojis.
- Segue `AGENTS.md`, incluindo a hierarquia de instruções e a leitura dos
  ficheiros/testes antes de editar.
- Antes de começares, cria um run `paseo-progress` chamado
  `Fase 5 — Bot AI e dificuldade (A9–A14, G3, F1)`, com tickets para baseline,
  leitura do código de bots, proposta de design (matriz + decisões) e aprovação
  do utilizador, implementação por ID, testes F1 expandidos, torneios F6/soak,
  performance e gate final. Mantém tickets e ticker atualizados e fecha o run
  no fim.
- Usa gen-ui para resumos de trabalho. Nos blocos `ui`: aspas duplas normais,
  zero backslashes, zero emojis, zero aspas simples dentro de strings e zero
  `+` no título de um `Card`. Evita `Choice`; usa blocos pequenos, abaixo de
  20 000 caracteres. Se um bloco falhar, envia texto simples e corrige o formato.
- Testes E2E em foreground com timeout. Servidores de longa duração só em
  background processes, lendo output e parando-os no fim.
- Em cada comando Git Bash: `export PATH="$PATH:/c/Program Files/nodejs"` e usar
  `npm.cmd`.
- Não reintroduzas HTML5 drag/drop. Ordem CSS: `theme.css`, `ui.css`,
  `table.css`, `game.css` por último.
- Preserva os hooks E2E: `data-phase`, `data-contra-decider`, `data-contra-role`,
  `data-card-id`, `data-meld-player-id`, `data-meld-group-index`,
  `data-table-drop`, `data-my-melds`, `data-player-seat`.
- **Textos de UI:** ao mudar labels visíveis, atualiza com `sed` todos os
  scripts em `D:\Pessoal\tools\browser\*.cjs` que referenciem esses textos
  (regra fixa do utilizador em `AGENTS.md`).
- Mudanças visuais que o utilizador quer aprovar: preview temporária publicada
  em prod com link clicável completo na resposta; commit final só após
  aprovação. (A matriz de dificuldade é maioritariamente server-side; se
  adicionares UI de seleção de dificuldade no lobby, trata-a como mudança
  visual sujeito a aprovação.)

## Comandos base

```bash
export PATH="$PATH:/c/Program Files/nodejs"
cd /d/Pessoal/projects/continental-game-mp/server && npm.cmd test
cd /d/Pessoal/projects/continental-game-mp/client && npm.cmd run build
```

Soak (baseline, regressão e torneios):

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

## Trabalho exato da Fase 5

### 1. Baseline antes de alterações

- Executa os testes do servidor (266) e o build do cliente e regista os
  resultados reais. Corre o soak `F6_SOAK_GAMES=100` e regista o resultado real
  (taxa de ciclos e seeds) — compara com os 3/100 registados pós-A8.
- Lê integralmente: `server/src/engine/botAI.js`,
  `server/src/engine/contractSearch.js` (modo subset e deadline),
  `server/src/engine/gameEngine.js` (`playBotTurn`, `playBotContraDecision`,
  `autoPlayTurn` — A1 partilhado, `buyContra`, `passContra`,
  `startInitialDiscardOffers`), `server/src/socket/gameSocket.js`
  (`runBotsIfNeeded`, `onTurnTimeout`), `server/tests/simulation.test.js`
  (F6-L1 e `KNOWN_LIVELOCK_SEEDS`), `server/tests/botAI.test.js` (F1 atual) e
  `shared/constants.js` (`ROUNDS` — contratos e mínimos por ronda).
- Mapeia onde a dificuldade teria de viver (estado da sala, DTO, lobby) e onde
  o RNG com seed teria de ser injetado para os testes serem reprodutíveis.
- Não corrijas bugs fora do scope da Fase 5; regista-os para decisão.

### 2. Proposta de design ANTES de implementar (gate: matriz aprovada)

Apresenta ao utilizador, em PT-PT, uma **proposta de design** com a matriz de
dificuldade e as decisões abaixo, **com recomendações concretas**, e obtém a
aprovação dele **antes de escrever código de produção**:

1. **G3 — como se escolhe a dificuldade.** Recomendação: seletor no lobby
   (anfitrião escolhe Easy/Medium/Hard), **default Medium**, todos os bots da
   sala com a mesma dificuldade, persistido no estado da sala e exposto no DTO.
2. **A9/A10 — política de pontos na abertura.** Recomendação: minimizar os
   pontos na mão — abrir primeiro os melds de **maior valor** (cartas altas
   primeiro, A9) e **gastar jokers no contrato quando reduzem o total de
   pontos** (A10), sempre dentro de um contrato válido; nunca abrir melds que
   aumentem pontos sem necessidade.
3. **A14 — aleatoriedade controlável.** Recomendação: RNG com seed
   (ex.: mulberry32) injetável, com **todas** as decisões aleatórias a passarem
   por ele; Easy = escolha aleatória entre jogadas legais; Medium = ~15% das
   decisões com desempate aleatório entre opções igualmente boas; Hard = ~5%.
   Seeds fixas nos testes para reprodutibilidade total.
4. **A11 — timing + critério F6-L1.** Recomendação de timing: delay variável
   com variação aleatória (jitter) por nível (ex.: Easy 300–700 ms, Medium 500–1000 ms, Hard
   700–1400 ms, com a decisão de abertura de contrato no topo da gama);
   `BOT_DELAY_MS` continua a sobrepor tudo em testes. Recomendação de critério
   F6-L1: os **3 seeds conhecidos** (`134623`, `174218`, `475140`) deixam de
   estalar **e** a taxa de ciclos fica **≤1/100** no soak de 100 jogos por
   nível — com re-caracterização honesta de valores reais se a trajetória
   mudar (mudança de trajetória **não** é correção; regista os números).

Se o utilizador alterar alguma recomendação, segue a decisão dele e regista-a
no `TODO.md`/plano no commit de docs da fase.

### 3. Implementação por ID (só depois da aprovação do design)

- **A9/A10/A13 — heurística de abertura e contra:** abrir melds de cartas altas
  primeiro; jokers no contrato quando reduzem pontos; `shouldBotBuyContra`
  passa a valorar o joker como a carta mais importante (comprar joker em contra
  mesmo com multa quando completa/quase completa o contrato).
- **A12 — modelação de adversários (scope contido):** registar comportamento
  observável dos adversários (o que levaram do descarte, o que descartaram, se
  já abriram, contagem de cartas) e usá-lo nas decisões de compra/descarta e
  contra (ex.: evitar descartar cartas que um adversário aparentemente quer;
  estimar proximidade de um adversário sair pela contagem de cartas).
- **A11 — timing:** delay variável com variação aleatória (jitter) por nível (conforme decisão
  aprovada); `BOT_DELAY_MS` continua a sobrepor em testes; mantém a
  revalidação C8 e o cap de 30 passos de `runBotsIfNeeded`.
- **A14 — RNG com seed:** toda a aleatoriedade passa pelo RNG injetável;
  testes com seeds fixas reproduzíveis (mesma seed → mesma trajetória).
- **G3 — níveis:** Easy = jogadas legais aleatórias; Medium = heurística
  melhorada (estado atual + A9/A10/A13 + aleatoriedade moderada); Hard =
  Medium + A12 + timing A11 + aleatoriedade reduzida. Seleção no lobby conforme
  decisão aprovada; default Medium.
- **F1 expandido:** testes de `botAI` por nível com seeds fixas; testes de
  reprodutibilidade; testes de **jogadas legais** (nunca jogar carta que não se
  tem, nunca abrir contrato inválido, nunca comprar contra quando o baralho não
  tem carta para a multa (salvo a regra de exhaustão A3); testes de performance
  (p95 de decisão por nível dentro do deadline de 100 ms do `contractSearch`).

### 4. F6-L1, torneios e performance (evidência real)

- Corre os **3 seeds conhecidos** e verifica se estalam; se mudarem de
  trajetória, regista os valores reais (não declares «corrigido» sem evidência).
- Soak `F6_SOAK_GAMES=100` **por nível de dificuldade** e **torneios**
  (ex.: 100 jogos por emparelhamento Easy vs Medium, Medium vs Hard, Easy vs Hard):
  regista taxas de vitória, duração média das rondas e **taxa de ciclos/deadlocks**.
- **Zero jogadas ilegais:** toda a ação de bot rejeitada pelo servidor é bug —
  corrige antes de apresentar o gate.
- **Performance:** benchmark do p95 de decisão de bot por nível; tem de ficar
  dentro do deadline de 100 ms do `contractSearch` e sem exhaustão loud em mãos
  realistas.

### 5. Regressões obrigatórias

- Suite completa verde + build do cliente.
- E2E do flip como regressão (o gate do flip não pode ser partido pelas tuas
  mudanças): `flip-gate-test.cjs` (gate ativo) e, se mexeres em timers,
  `afk-seat-test.cjs` (servidor com `FLIP_GATE_ENABLED=0 TURN_TIMEOUT_MS=4000
  BOT_DELAY_MS=100`).
- `flows-test.cjs` OK; `contra-tap-test.cjs` **a 650 ms** ALL OK; em produção
  (se houver deploy autorizado): `pwa-test.cjs`, `home-test.cjs`,
  `contra-tap-test.cjs` e `flip-gate-test.cjs` contra a URL de produção.

## Gate final da Fase 5

Só considera a fase pronta quando:

- Baseline real registado (266 testes, build, soak) antes de editar.
- **Matriz Easy/Medium/Hard e decisões de design aprovadas pelo utilizador**
  antes da implementação.
- A9–A14 e G3 implementados conforme aprovado; F1 expandido verde.
- **Torneios F6 executados com números reais** (taxas de vitória, duração, taxa de
  ciclos por nível e por emparelhamento).
- **Zero jogadas ilegais e zero deadlocks** no soak/torneios, dentro do
  critério F6-L1 aprovado (seeds conhecidos + taxa ≤1/100, ou o critério que o
  utilizador tiver definido).
- Performance dentro do deadline de 100 ms do `contractSearch` (p95 por nível).
- Suite verde + build + E2E de regressão verdes (incl. flip gate).
- Apresentas resultados, decisões pendentes e reestimativa; commit só com
  autorização explícita do utilizador.

## Plano futuro — não implementes agora

| Fase | Scope |
|---|---|
| 6 | E1/E4/E5/E7, D9/D10; refactoring e CSS |
| 7 | Nova preview D1; depois D2–D8/D11/D13–D15; D12 só regressão |
| 8 | E11/E6 e cleanup aprovado |
| 9 | Migração dos E2E, B7/B9 e release final |
| — | **Abordagem A do flip** (revelação progressiva, variante A2 recomendada): escopada em `TODO.md`, sessão própria recomendada **após a Fase 5** — não implementes nesta sessão |

Restrições que deves preservar desde já:

- **Chat G4:** não implementes. O utilizador disse `Não faças já o chat`.
- **D1 mobile:** não implementes a proposta B atual. Desktop A mantém rank +
  naipe nos dois cantos e pip central.
- **B7/B9:** não atives agora. Na Fase 9, migrar primeiro os scripts
  `window.__socket`, depois limitar o socket a development; confirmar
  `CLIENT_ORIGIN` e só então ativar CORS fail-closed no mesmo deploy.
- **D11:** proteger lugares humanos ligados ou desligados; claim apenas de
  lugares genuinamente vazios.
- **D12:** a entrada `Ver jogo` para salas em jogo já existe; apenas regressão.
- **Abordagem A do flip:** não implementes nesta sessão (sessão própria depois
  da Fase 5, conforme `TODO.md`).
- **Flip gate e fixes do flip/AFK:** não reimplementes nem alteres os
  comportamentos em produção (pending, FLIP_PENDING, ack+fallback, mãos/
  descarte escondidos no DTO, overlay só durante pending, modal
  `seat_taken_over`).
- **E6:** `ContraModal`/popup e `preview.jsx` só com confirmação explícita.
- **A15:** teclado fora de scope; toque e rato apenas.
- Cleanup dos mapas de timers por sala: achado separado, **não aprovado**.
- **Transição de fases:** no fim, quando o utilizador disser para avançar,
  **prepara o prompt da Fase 6** (este ficheiro) com commit de docs separado —
  não implementes a Fase 6 nesta sessão (regra registada em `AGENTS.md`).

## Previews temporárias a preservar

- D1: https://continental-game-mp.vercel.app/preview-d1.html
  — ficheiros `client/preview-d1.html`, `client/src/preview-d1.jsx`,
  `client/src/styles/preview-d1.css` e input `previewD1` em `client/vite.config.js`.
- Chat: https://continental-game-mp.vercel.app/preview-chat.html
  — `client/public/preview-chat.html`.

Não apagues nem recries estas previews na Fase 5.

## Commits — só depois do gate e com autorização explícita

Não faças commit durante a execução se não tiveres autorização. Não mistures
ficheiros de documentação de handoff com trabalho da Fase 5. Sem autorização,
apresenta o diff e deixa tudo por commitar. Quando um commit for autorizado, usa
`git add` com caminhos explícitos (inclui ficheiros NOVOS untracked) e verifica:

```bash
git diff --cached --name-only | grep -i zone
```

Formato obrigatório:

```bash
git commit -m "$(cat <<'EOF'
Fase 5: descrição concreta da mudança

Generated by Mistral Vibe.
Co-Authored-By: Mistral Vibe <vibe@mistral.ai>
EOF
)"
```

Não faças push/deploy sem autorização explícita. Não faças ações destrutivas.

## Entrega esperada no fim

Apresenta em PT-PT:

1. O que foi realmente executado e os comandos/resultados (baseline, soak e
   torneios com números reais por nível e emparelhamento).
2. A matriz de dificuldade aprovada e as decisões de design tomadas (e quais
   recomendações foram alteradas pelo utilizador).
3. Os resultados F6-L1: seeds conhecidos, taxa de ciclos por nível, e a
   declaração honesta do critério (passou/não passou).
4. Performance: p95 de decisão por nível vs deadline de 100 ms.
5. Problemas encontrados fora de scope e decisões necessárias.
6. Reestimativa e confirmação de que o gate da Fase 5 passou, ou bloqueios reais.
7. Um pequeno resumo gen-ui válido.

E, **quando o utilizador disser para avançar para a Fase 6**: prepara o prompt
da Fase 6 (este ficheiro) com commit de docs separado — **não implementes a
Fase 6 nesta sessão**.

Declara explicitamente: não avançaste para a Fase 6, não implementaste a
abordagem A do flip, não implementaste chat, não alteraste D1/B7/B9, não
reimplementaste D12, não reimplementaste o flip gate, não fizeste cleanup dos
mapas de timers e não fizeste commit/push/deploy sem autorização.
