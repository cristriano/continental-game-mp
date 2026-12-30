# Prompt autónomo para a nova sessão

> **Estado (2026-12-30):** as Fases 0, 1, 2 e 3 estão implementadas, verificadas,
> commitadas e com push (Fase 3 = `e912bc5`, com preview v1 `d40d9a5` e preview
> v2 `b5f5ac2`); a produção foi verificada pós-push (Vercel HTTP 200 nos assets,
> `preview-fase3.html` 404, Render `/health` OK, E2E em produção: PWA 18/18,
> HOME 11/11, FLOWS OK, CONTRA-TAP ALL OK). **Este prompt é para a Fase 4.**
> Não voltar a executar as Fases 0–3; o estado real está em
> `IMPLEMENTATION_PLAN.md` secções 2.6–2.10 e em `TODO.md`.
>
> **Regra de transição de fases (decidida pelo utilizador):** as fases são
> SEMPRE executadas em sessões diferentes. No fim desta sessão, quando o
> utilizador disser para avançar para a Fase 5, **não a implementes aqui** —
> prepara o prompt da Fase 5 (este ficheiro) para a sessão seguinte, com commit
> de docs separado (padrão dos commits `ad448e3`, `5bd0360` e `123c202`).

Copiar todo o conteúdo abaixo da linha `---` para a nova sessão.

---

## Missão desta sessão

Vais trabalhar no projeto **Continental Multiplayer**, em
`D:\Pessoal\projects\continental-game-mp` (`/d/Pessoal/projects/continental-game-mp`
em Git Bash).

O utilizador aprovou um plano de 10 fases (Fases 0–9). **Nesta sessão, executa
apenas a Fase 4 — spike de validação sem cap de 18 (A8)**. A Fase 4 é, por
design, um **spike técnico seguido de gate**: o entregável desta sessão é um
**relatório técnico com medições reais e uma recomendação**, apresentado ao
utilizador para aprovação. **Não removas a rejeição das 18 cartas nesta sessão
sem aprovação explícita do relatório pelo utilizador** — se ele aprovar o
relatório durante a sessão, a implementação (remoção do cap) só avança com essa
autorização explícita, seguindo a recomendação aprovada; se não aprovar, mantém
o cap e apresenta alternativas. No fim, apresenta o gate, os resultados, as
decisões pendentes e uma reestimativa. Não avanças para a Fase 5 sem nova
instrução explícita do utilizador — e, quando ele disser para avançar, prepara
o prompt da Fase 5 em vez de a implementar (regra de transição).

Esta é uma sessão de spike/medição da Fase 4, não outra auditoria do backlog.
Não repitas as auditorias, os agentes de planeamento, as matrizes de previews nem
as Fases 0–3, que já foram concluídas.

## Lê primeiro e preserva o estado

1. Lê integralmente `AGENTS.md`, `IMPLEMENTATION_PLAN.md`, `TODO.md`,
   `NEXT_SESSION_PROMPT.md`, `README.md` e `DEPLOYMENT.md`. No plano, lê com
   atenção a secção 2.10 (estado real da Fase 3 e decisões do utilizador),
   4.1 (A8), 6 (Fase 4 e gate) e 7.1 (notas técnicas de validação/A8).
2. Executa:

   ```bash
   cd /d/Pessoal/projects/continental-game-mp && git status --short
   cd /d/Pessoal/projects/continental-game-mp && git log --oneline -5
   ```

3. O repositório deve estar limpo exceto três PDFs untracked. Se encontrares
   alterações por commitar, preserva-as e revê-as, mas não as mistures com
   commits da Fase 4. Antes do primeiro commit, pergunta ao utilizador; sem
   autorização, apresenta o diff e não faças commit. Não uses `git reset`,
   `git checkout --`, `git clean` ou qualquer ação destrutiva.
4. Não adiciones acidentalmente estes PDFs:
   `Auditoria-Continental-MP.pdf`, `Avaliacao-Pendente-Completa.pdf` e
   `Plano-Acao-Pendente.pdf`.
5. Não dependas de scratchpad de sessões anteriores. Toda a informação
   necessária está nos ficheiros do repositório acima.

## Contexto atual verificado

- Cliente React 19 + Vite; servidor Node + Express 5 + Socket.IO 4; `shared/`
  importado pelos dois lados. O servidor é autoritativo — o cliente NÃO tem
  validação de contratos própria (envia as cartas selecionadas; o servidor
  valida).
- Produção: frontend https://continental-game-mp.vercel.app e backend
  https://continental-game-mp.onrender.com. Deploy automático por
  `git push origin main`. **Não faças push/deploy nesta Fase 4 sem autorização
  explícita.**
- Últimos commits: `e912bc5` Fase 3 final (servidor + testes + docs + fix RL_*
  + remoção da preview), `b5f5ac2` preview v2, `d40d9a5` preview v1.
- Última baseline registada: **240 testes do servidor verdes** (209 + 31 novos
  da Fase 3), build do cliente OK, PWA 18/18, E2E verdes (locais e em produção:
  `flows-test.cjs` OK, `home-test.cjs` 11/11, `contra-tap-test.cjs` ALL OK),
  soak `F6_SOAK_GAMES=100` sem stalls não registados (9 seeds conhecidas
  saltadas). **Confirma novamente antes de editar; não assumas que este prompt
  executou testes.**
- Nota de ferramenta (fora do repo): `D:\Pessoal\tools\browser\flows-test.cjs`
  foi corrigido na sessão anterior — as esperas por fase de discard exigem
  agora o turno do humano (predicado com hint/contra), porque `data-phase` é
  global. Mantém essa correção; não a revertas.
- Inventário E2E: 72 scripts em `D:\Pessoal\tools\browser`, 12 com
  `window.__socket` (B7/B9 só na Fase 9).
- A Render free tier dorme; o primeiro pedido pode demorar 30–60 s e as salas em
  memória perdem-se.
- **F6-L1 (estado após a Fase 3):** 9/100 jogos com ciclos de decisão de bots
  (baralho não vazio, zero stalls de exhaustão), registados em
  `server/tests/simulation.test.js` (`KNOWN_LIVELOCK_SEEDS`). Scope da **Fase 5**
  (A11/A14) — **não corrijas ciclos de bots nesta Fase 4**.
- **Fix RL_* já em produção** (Fase 3, decisão 4.1): os handlers usam as
  constantes `RL_*` (`RATE_LIMIT_*_PER_MIN`); as env vars funcionam.

## Instruções obrigatórias de trabalho

- Comunica em PT-PT, de forma concisa, sem emojis.
- Segue `AGENTS.md`, incluindo a hierarquia de instruções e a leitura dos
  ficheiros/testes antes de editar.
- Antes de começares, cria um run `paseo-progress` chamado
  `Fase 4 — Spike A8 (validação sem cap de 18)`, com tickets para baseline,
  leitura do validador, benchmarks do estado atual, avaliação de alternativas
  (exact-cover/memoization, validador partilhado, worker thread), relatório
  técnico e gate final. Mantém tickets e ticker atualizados e fecha o run no fim.
- Usa gen-ui para resumos de trabalho. Nos blocos `ui`: aspas duplas normais,
  zero backslashes, zero emojis, zero aspas simples dentro de strings e zero
  `+` no título de um `Card`. Evita `Choice`; usa blocos pequenos, abaixo de
  20 000 caracteres. Se um bloco falhar, envia texto simples e corrige o formato.
- Testes E2E em foreground com timeout. Servidores de longa duração só em
  background processes, lendo output e parando-os no fim.
- Em cada comando Git Bash: `export PATH="$PATH:/c/Program Files/nodejs"` e usar
  `npm.cmd`.
- **Benchmarks e experiências do spike devem viver em scripts temporários**
  (scratch), não em mudanças ao código de produção: não removas o cap nem
  alteres o validador para medir. Se precisares de medir mãos acima de 18
  cartas, chama as funções internas diretamente a partir do script temporário.
- Não reintroduzas HTML5 drag/drop. Ordem CSS: `theme.css`, `ui.css`,
  `table.css`, `game.css` por último.
- Preserva os hooks E2E: `data-phase`, `data-contra-decider`, `data-contra-role`,
  `data-card-id`, `data-meld-player-id`, `data-meld-group-index`,
  `data-table-drop`, `data-my-melds`, `data-player-seat`.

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

Recipe E2E local: servidor com `BOT_DELAY_MS=100`, `TURN_TIMEOUT_MS` pequeno
para testes de timeout e todos os `RATE_LIMIT_*_PER_MIN=200`; cliente com
`npm.cmd run preview -- --host 127.0.0.1 --port 5173` (**atenção:**
`flows-test.cjs` tem `http://localhost:5173/` hardcoded — servir o preview na
5173, não na 4173); scripts em foreground com `timeout`; parar ambos no fim.

Chrome: `C:\Program Files\Google\Chrome\Application\chrome.exe`.
Puppeteer: `D:\Pessoal\tools\browser\node_modules\puppeteer-core`.
Screenshots: `D:\Pessoal\tools\browser\shots\`.

## Trabalho exato da Fase 4 (spike A8)

### 1. Baseline antes de alterações

- Executa os testes do servidor (240) e o build do cliente e regista os
  resultados reais. Corre o soak `F6_SOAK_GAMES=100` e regista o resultado real.
- Lê integralmente os módulos do spike: `server/src/engine/validation.js`
  (cap de 18 perto da linha 135; `NODE_BUDGET = 50000` perto da linha 143; a
  recursão combinatorial e o comentário sobre a mão adversarial de 18 cartas do
  mesmo naipe que causou >300k nós), `server/src/engine/botAI.js`
  (`findContractMelds` — **sem node budget equivalente**, nota 7.1 do plano),
  `server/src/engine/gameEngine.js` (`autoPlayTurn` com a guarda
  `contractIds.length <= 18` perto da linha 886 — fronteira A8; `meldCards`),
  `shared/constants.js` (`ROUNDS` — contratos e mínimos por ronda) e
  `shared/rules.js`.
- Mapeia **todos** os pontos onde o cap de 18 vive (validação humana,
  auto-play A1, qualquer outro) — a remoção futura terá de os tratar a todos.
- Não corrijas bugs fora do scope da Fase 4; regista-os para decisão.

### 2. Benchmarks do estado atual (medições reais, scripts temporários)

- Mede o validador atual com mãos de **13/18/24/30 cartas**, incluindo mãos
  **adversariais** (mesmo naipe, muitos jokers, combinações quase válidas).
  Para 24/30 cartas, chama as funções internas diretamente no script
  temporário (o cap de 18 rejeita antes — não o removas para medir).
- Mede e regista: **latência p50/p95**, **memória** e **bloqueio do event loop**
  (ex.: lag de um `setInterval` em volta de uma chamada síncrona).
- Regista também o comportamento atual do `NODE_BUDGET` (o que acontece quando
  esgota — silent false negative? é loud?) e a falta de budget em
  `findContractMelds`.

### 3. Avaliação de alternativas (sem implementar em produção)

Avalia, com protótipos em scripts temporários e medições comparáveis às do
estado atual:

- **Exact-cover com memoization** por representação da mão/jokers.
- **Validador partilhado humano/bot**: um único motor de validação usado por
  `validation.js` (ações humanas) e por `botAI.findContractMelds` (decisões de
  bots), em vez de dois algoritmos divergentes.
- **Worker thread** (`node:worker_threads`) para não bloquear o event loop do
  servidor durante validações pesadas.
- **Bitmask**: se for usada, **suportar mais de 32 cartas com `BigInt`** —
  nunca bitwise de 32 bits.
- Para cada alternativa: latência p95, memória, bloqueio do event loop,
  complexidade de integração e riscos (incluindo falsos negativos silenciosos).

### 4. Relatório técnico e gate

- Apresenta ao utilizador um **relatório técnico em PT-PT** com: medições reais
  do estado atual, comparação das alternativas, **recomendação concreta**
  (abordagem, limites esperados, o que muda em cada ponto do cap) e riscos.
- **Regras do gate (do plano aprovado):** sem cap arbitrário novo; **sem falsos
  negativos silenciosos** — esgotar orçamento de busca tem de ser loud (erro
  explícito/telemetria), nunca devolver «inválido» em silêncio. Se o gate
  falhar (nenhuma abordagem viável), **mantém o cap** e apresenta alternativas.
- **Não removas a rejeição das 18 cartas sem aprovação explícita do relatório
  pelo utilizador.** Se ele aprovar durante a sessão, a implementação só avança
  com essa autorização explícita e seguir a recomendação aprovada, com testes
  (suite verde) e autorização de commit separada. Podes persistir o relatório
  num ficheiro do repo **só com autorização explícita**.
- Pede a um agente read-only independente para rever as medições e o relatório
  antes de o apresentares como concluído. Corrige problemas reais; a revisão não
  substitui medições.

## Gate final da Fase 4 (spike)

Só considera o spike pronto quando:

- Baseline real registado (240 testes, build, soak) antes de qualquer experiência.
- Benchmarks do estado atual executados com números reais (13/18/24/30 cartas,
  mãos adversariais; p95, memória, event loop).
- Alternativas avaliadas com protótipos temporários e medições comparáveis.
- Relatório técnico apresentado com recomendação clara e lista de decisões.
- **Cap de 18 intacto** no repo (salvo aprovação explícita do utilizador durante
  a sessão) e negativos de scope verificados por `git status`/`git diff --stat`.
- Revisão independente (agente read-only) feita e findings respondidos.
- Apresentas uma reestimativa das fases seguintes (Fase 5 depende da Fase 4 ou
  de decisão documentada se o spike alterar o plano).

## Plano futuro — não implementes agora

| Fase | Scope |
|---|---|
| 5 | A9–A14, G3 e F1 expandido; bot AI/dificuldade (inclui a parte de bots do F6-L1: 9/100 ciclos) |
| 6 | E1/E4/E5/E7, D9/D10; refactoring e CSS |
| 7 | Nova preview D1; depois D2–D8/D11/D13–D15; D12 só regressão |
| 8 | E11/E6 e cleanup aprovado |
| 9 | Migração dos E2E, B7/B9 e release final |

Restrições que deves preservar desde já:

- **Chat G4:** não implementes. O utilizador disse `Não faças já o chat`.
- **D1 mobile:** não implementes a proposta B atual. Desktop A mantém rank +
  naipe nos dois cantos e pip central.
- **A8:** o cap de 18 só sai depois do relatório técnico e gate desta Fase 4.
- **B7/B9:** não atives agora. Na Fase 9, migrar primeiro os scripts
  `window.__socket`, depois limitar o socket a development; confirmar
  `CLIENT_ORIGIN` e só então ativar CORS fail-closed no mesmo deploy.
- **D11:** proteger lugares humanos ligados ou desligados; claim apenas de
  lugares genuinamente vazios.
- **D12:** a entrada `Ver jogo` para salas em jogo já existe; apenas regressão.
- **Fase 5 (A9–A14/G3):** não alteres a lógica de botAI para além do
  estritamente necessário ao spike (a avaliação do validador partilhado é scope
  desta fase); não corrijas os ciclos de bots do F6-L1.
- **E6:** `ContraModal`/popup e `preview.jsx` só com confirmação explícita.
- **A15:** teclado fora de scope; toque e rato apenas.
- Cleanup dos mapas de timers por sala: achado separado, **não aprovado**.
- **Transição de fases:** no fim, quando o utilizador disser para avançar,
  **prepara o prompt da Fase 5** (este ficheiro) com commit de docs separado —
  não implementes a Fase 5 nesta sessão (regra registada em `AGENTS.md`).

## Previews temporárias a preservar

- D1: https://continental-game-mp.vercel.app/preview-d1.html
  — ficheiros `client/preview-d1.html`, `client/src/preview-d1.jsx`,
  `client/src/styles/preview-d1.css` e input `previewD1` em `client/vite.config.js`.
- Chat: https://continental-game-mp.vercel.app/preview-chat.html
  — `client/public/preview-chat.html`.

Não apagues nem recries estas previews na Fase 4. (A preview da Fase 3,
`preview-fase3.html`, já foi removida no commit `e912bc5`.)

## Commits — só depois do gate e com autorização explícita

Não faças commit durante a execução se não tiveres autorização. Não mistures
ficheiros de documentação de handoff com trabalho da Fase 4. Sem autorização,
apresenta o diff e deixa tudo por commitar. Quando um commit for autorizado, usa
`git add` com caminhos explícitos e verifica:

```bash
git diff --cached --name-only | grep -i zone
```

Formato obrigatório:

```bash
git commit -m "$(cat <<'EOF'
Fase 4: descrição concreta da mudança

Generated by Mistral Vibe.
Co-Authored-By: Mistral Vibe <vibe@mistral.ai>
EOF
)"
```

Não faças push/deploy sem autorização explícita. Não faças ações destrutivas.

## Entrega esperada no fim

Apresenta em PT-PT:

1. O que foi realmente executado e os comandos/resultados (baseline, benchmarks
  com números reais, protótipos das alternativas).
2. O relatório técnico com a recomendação e os riscos.
3. Problemas encontrados fora de scope e decisões necessárias.
4. Reestimativa e confirmação de que o gate do spike passou, ou bloqueios reais.
5. Um pequeno resumo gen-ui válido.
6. A posição sobre o cap de 18: mantido (à espera de aprovação do relatório) ou
  remoção autorizada explicitamente — declara qual dos dois.

E, **quando o utilizador disser para avançar para a Fase 5**: prepara o prompt
da Fase 5 (este ficheiro) com commit de docs separado — **não implementes a
Fase 5 nesta sessão**.

Declara explicitamente: não avançaste para a Fase 5, não implementaste chat, não
alteraste D1/B7/B9, não reimplementaste D12, não corrigiste os ciclos de bots do
F6-L1, não fizeste cleanup dos mapas de timers, não removeste o cap de 18 sem
aprovação explícita do relatório e não fizeste commit/push/deploy sem autorização.
