# Fase 4 — A8: validação sem cap de 18 — relatório técnico e registro de implementação

Data: 2026-12-30. Estado: **spike concluído, relatório aprovado pelo utilizador, implementação executada e verificada** (commits pendentes de autorização separada).

Decisões do utilizador (aprovadas nesta sessão):
1. Relatório aprovado e implementação do A8 autorizada nesta sessão (commit só com autorização separada).
2. Orçamento de busca loud: deadline wall-clock de 50–100 ms + código de erro + telemetria (implementado com default de 100 ms, override por env `CONTRACT_SEARCH_DEADLINE_MS` e hook de teste).
3. Worker thread condicional a medições pós-motor (ver secção 8: condição NÃO atingida — não implementada).
4. Mudança de comportamento dos bots aceite como correção.
5. Relatório persistido neste ficheiro (commit de docs separado).
6. Congelamento do caminho dos bots dentro do scope do A8.

---

## 1. Contexto e baseline (spike)

Baseline antes de qualquer experiência: **240/240 testes do servidor**, build do cliente OK, soak `F6_SOAK_GAMES=100` com 0 stalls não registados (9 seeds F6-L1 conhecidas). Repo limpo exceto 3 PDFs untracked.

## 2. Onde vivia o cap de 18 (mapeamento do spike)

| Ponto | Ficheiro:linha |
|---|---|
| Rejeição >18 | `server/src/engine/validation.js:135` (caminho humano via `meldCards` `gameEngine.js:673/:685` ← handler `meld` `gameSocket.js:549`) |
| Guarda auto-play | `server/src/engine/gameEngine.js:886` (`autoPlayTurn`) |
| Bound de transporte (mantido) | `server/src/payloads.js:17` (`MAX_CARDS_IN_PAYLOAD = 64`) |
| Teste do cap (substituído) | `server/tests/characterization.test.js:109` |

Assimetria encontrada: os bots abriam via `findContractMelds` (`gameEngine.js:838`) **sem cap e sem orçamento** — um bot podia abrir contratos de >18 cartas que a um humano eram rejeitados.

## 3. Medições do estado atual (spike — scripts em `D:\Pessoal\tools\fase4-spike`)

Protocolo: processo isolado por caso, 16 mãos (13/18/24/30 cartas, normais e adversariais), p50/p95, heap, RSS, lag do event loop; réplica exata do algoritmo sem cap para 24/30. Evidência persistida: `results-current.jsonl` (48 linhas), `results-proto.jsonl` (48), `results-proof.txt`, `results-bot-divergence.txt`, `results-cross.txt`, `results-worker.txt`.

**Achados centrais:**

1. **Falso negativo silencioso em produção, com o cap ativo** (`results-proof.txt`): mão de 18 cartas (ronda 3) com partição válida 12+3+3 (provada com `isValidTrio`) era rejeitada pelo `validateContract` real em 30 ms — o `NODE_BUDGET=50000` esgotava e devolvia «As cartas não formam o contrato desta mão», indistinguível de inválido genuíno.
2. **Remover o cap isoladamente era inseguro**: mãos válidas de 24/30 cartas (8+8+8, 10+10+10 provadas) eram rejeitadas em silêncio pela réplica sem cap (orçamento esgotado, p95 até 87 ms, RSS até 286 MB).
3. **Congelamento do servidor no caminho dos bots**: `findContractMelds` (sem orçamento) bloqueava **5,6–6,4 s numa única chamada** com mãos inflacionadas sem solução (12 cincos + 12 noves, ronda 4) — este caminho corre em cada decisão de contra de bot e em cada turno de bot/auto-play.
4. **O bot tinha falsos negativos próprios** (`results-bot-divergence.txt`): demos A (2 jokers, 1 por grupo) e B (2.ª cópia de rank+naipe) — humano=válido, bot=inválido, por `jokers.slice(0,needed)` (prefixo de jokers) e `arr[0]` (só 1.ª cópia).
5. Pior p95 dentro do cap no validador humano: **~33 ms** por chamada síncrona.

## 4. Alternativas avaliadas (spike)

- **Exact-cover com memoization + bitmask BigInt** (protótipo `proto-engine.mjs`): DFS anclado na 1.ª carta descoberta, memo de estados falhados, BigInt (158 cartas). **Validação cruzada: 300/300 mãos aleatórias concordam** com `validateContract` (modo exact) e `findContractMelds` (modo subset-greedy); no corpus ≤18 só diverge no falso negativo provado. Mãos normais em 1–5 nós / 0,1–0,2 ms; encontra a partição 12+3+3 (82 mil nós, 34 ms); valida 24/30 cartas em 1–8 ms; prova invalidade em ~250 ms onde o bot congelava 5–6 s.
- **Validador partilhado humano/bot**: um motor, dois modos (`exact` humano / `subset` bots) — elimina a divergência entre os dois algoritmos (que existia nos dois sentidos).
- **Worker thread** (`results-worker.txt`): a mesma carga de 5,6 s que congela a thread principal (3 ticks em 338 esperados) deixa-a responsiva na worker (197 ticks); round-trip p95 2,3 ms. Ficou **condicional** (decisão 3).
- **Bitmask**: BigInt, sem armadilhas de 32 bits (verificado na revisão independente).

Revisão independente (agente read-only, 2 rondas): veredito final **APROVADO** — reproduziu os falsos negativos, contagens de nós e a cross 300/300 a partir das fontes; findings F1–F9 e R1–R4 respondidos (integridade da evidência re-executada e persistida; orçamento passou de nós para wall-clock; divergências bot documentadas nos dois sentidos).

## 5. Recomendação aprovada e implementação

Motor partilhado `server/src/engine/contractSearch.js` (novo):
- **Modo `exact`** (humano): partição de TODAS as cartas selecionadas nos grupos do contrato.
- **Modo `subset`** (bots/auto-play): qualquer subconjunto que satisfaça o contrato, com descritores ordenados por tamanho→pontos (heurística do bot preservada) e variantes de cartas enumeradas **lazy** no apply (evita explosão em mãos inflacionadas com muitas cópias).
- Exact-cover DFS anclado na 1.ª carta descoberta + memoization de falhas (cap de 50 000 entradas) + **bitmask BigInt**.
- **Deadline wall-clock de 100 ms** (default; env `CONTRACT_SEARCH_DEADLINE_MS`; hook `setContractSearchDeadlineForTests`) com interrupção imediata por exceção sentinela — esgotar é **LOUD**: `exhausted: true` + stats; humano recebe `ERR.CONTRACT_SEARCH_EXHAUSTED` (novo código em `errors.js`) com mensagem PT distinta + evento de telemetria `contract_search_exhausted`; bots/auto-play/contra emitem o mesmo evento e seguem o fluxo (não abrem/compram nessa decisão).

Integração:
- `validation.js`: `validateContract` delega no motor (modo exact); **cap de 18 removido**; função `combinations` e `NODE_BUDGET` removidos.
- `botAI.js`: `findContractMelds` delega no motor (modo subset); `makeTrioCandidates`/`makeSequenceCandidates` removidos; `shouldBotBuyContra` aceita callback `onExhausted` para telemetria.
- `gameEngine.js`: `meldCards` lançar `CONTRACT_SEARCH_EXHAUSTED` com telemetria (sem mutação); `autoPlayTurn` **sem a guarda `<= 18`** e com tratamento loud; `playBotTurn` e `playBotContraDecision` com telemetria de exhaustão.
- `payloads.js`: comentário atualizado (o bound de 64 mantém-se como transporte).
- Testes: novo `server/tests/contractSearch.test.js` (18 testes); `characterization.test.js` — teste do cap substituído por 2 testes do novo comportamento (seleção de 19 cartas julgada pelo motor; contrato válido de 24 cartas abre via `meldCards`); `simulation.test.js` — F6-L1 re-caracterizado (ver secção 7).

## 6. Verificação da implementação (executada)

- **Suite do servidor: 259/259 verdes** (240 baseline − 1 teste do cap + 2 novos na characterization + 18 novos no motor).
- **Build do cliente: OK** (sem alterações de cliente; o novo código de erro flui pelo dual-format E3 com fallback à mensagem PT).
- **Soak `F6_SOAK_GAMES=100`: 6/6 testes, 0 stalls não registados** (679 rondas, 97 game_ends, 3 seeds conhecidas saltadas).
- **E2E local `flows-test.cjs`** (servidor `BOT_DELAY_MS=100`, rate limits 200, preview na 5173): **verde em 2 corridas consecutivas**, zero checks falhados e zero erros de página — exercita o botão «Abater» e mãos de 14+ cartas.
- **Benchmarks pós-motor** (`results-prod.csv`, corpus do spike contra as funções de produção):
  - Mãos realistas (≤18): pior p95 **37,4 ms** (a mão do falso negativo, agora válida 12+3+3); todas as outras ≤ 3,8 ms; mãos normais 0,08–0,9 ms (antes 1–33 ms).
  - Contratos >18 válidos abrem: 24 cartas (8+8+8) em 0,7 ms p95; 30 cartas (10+10+10) em 1,4 ms p95; same-suit-24 válido (4+11+9) em 13,7 ms p95.
  - Caminho dos bots: ≤ 0,7 ms p95 em todos os casos realistas, incl. 30 copas (4+4+4 em 0,38 ms — a geração lazy corrige a explosão upfront detetada na 1.ª versão do motor).
  - Mãos patológicas sem solução abortam **LOUD a ~100 ms** (antes: congelamento de 5,6–6,4 s).

## 7. F6-L1 re-caracterizado pós-A8 (valores reais)

A mudança do motor alterou as trajetórias dos bots (decisão 4 aprovada). Re-caracterização deliberada com valores reais (script `rechar-f6l1.mjs`, saída em `rechar-f6l1-output.txt`):
- 6 das 9 seeds conhecidas **deixaram de estalar** (712710, 538492, 372193, 388031, 681034, 768143 jogam até GAME_END — mudança de trajetória, **não** correção).
- 3 **persistem com valores idênticos**: 134623 (ronda 1, CONTRA, seat1, draw 70, discard 6), 174218 (ronda 5, DISCARD, seat4, draw 92, discard 1), 475140 (ronda 5, DISCARD, seat3, draw 49, discard 16).
- Soak de 100 jogos pós-A8: **nenhuma seed nova**; taxa **3/100** (9/100 pós-Fase 3). Todas ciclos de decisão de bots com baralho **não vazio** — zero exhaustão (A3 mantém-se). Scope continua **Fase 5 (A11/A14)**.
- `KNOWN_LIVELOCK_SEEDS` atualizado em `simulation.test.js` com estes valores e comentário de re-classificação.

## 8. Decisão condicional da worker thread (decisão 3)

Condição aprovada: implementar só se as medições pós-motor mostrassem p95 síncrono > 50 ms em mãos realistas. **Resultado: pior p95 realista = 37,4 ms < 50 ms → condição NÃO atingida → worker thread NÃO implementada.** As mãos patológicas que excedem o deadline abortam loud a ~100 ms (comportamento aprovado na decisão 2). Se medições futuras em produção mostrarem p95 acima do limiar, a worker fica como próximo passo (protótipo medido no spike: elimina o bloqueio com round-trip p95 de 2,3 ms).

## 9. Pendências

- **Commits** (autorização separada pedida ao utilizador): (a) commit da implementação A8 (motor + integração + testes); (b) commit de docs separado (este relatório + atualizações de `IMPLEMENTATION_PLAN.md`/`TODO.md`).
- **Push/deploy**: não autorizado — produção intacta.
- Fase 5 (A9–A14/G3): prompt a preparar quando o utilizador mandar avançar (regra de transição); inclui os 3 ciclos de bots F6-L1 persistentes e o equilíbrio dos bots sobre o motor novo.
