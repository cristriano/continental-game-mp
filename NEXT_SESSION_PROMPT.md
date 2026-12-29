# Prompt autónomo para a nova sessão

> **Estado (2026-12-29):** as Fases 0, 1 e 2 estão implementadas, verificadas,
> commitadas e com push (`5b8d1b4`, `b75ccbf`, `3be43b1`, `88d1a2e`, `5bd0360`);
> o trigger B5 na UI (variante V2) está em produção e foi validado pelo
> utilizador. **Este prompt é para a Fase 3.** Não voltar a executar as Fases
> 0–2 nem o trigger B5; o estado real está em `IMPLEMENTATION_PLAN.md` secções
> 2.6–2.9 e em `TODO.md`.
>
> **Regra de transição de fases (decidida pelo utilizador):** as fases são
> SEMPRE executados em sessões diferentes. No fim desta sessão, quando o
> utilizador disser para avançar para a Fase 4, **não a implementes aqui** —
> prepara o prompt da Fase 4 (este ficheiro) para a sessão seguinte, com commit
> de docs separado (padrão dos commits `ad448e3` e `5bd0360`).

Copiar todo o conteúdo abaixo da linha `---` para a nova sessão.

---

## Missão desta sessão

Vais trabalhar no projeto **Continental Multiplayer**, em
`D:\Pessoal\projects\continental-game-mp` (`/d/Pessoal/projects/continental-game-mp`
em Git Bash).

O utilizador aprovou um plano de 10 fases (Fases 0–9). **Nesta sessão, executa
apenas a Fase 3 — Regras centrais (A1, A2, A4, A5, A6, C2; A7 só verificação)
mais o deadlock `phase=BOT` no claim do seat ativo** (decisão do utilizador
registada na Fase 2, secção 2.9 do plano). No fim, apresenta o gate, os
resultados, as decisões pendentes e uma reestimativa. Não avanças para a Fase 4
sem nova instrução explícita do utilizador — e, quando ele disser para avançar,
prepara o prompt da Fase 4 em vez de a implementar (regra de transição).

Esta é uma sessão de implementação da Fase 3, não outra auditoria do backlog.
Não repitas as auditorias, os agentes de planeamento, as matrizes de previews nem
as Fases 0–2, que já foram concluídas.

## Lê primeiro e preserva o estado

1. Lê integralmente `AGENTS.md`, `IMPLEMENTATION_PLAN.md`, `TODO.md`,
   `NEXT_SESSION_PROMPT.md`, `README.md` e `DEPLOYMENT.md`. No plano, lê com
   atenção as secções 2.6–2.9 (estado real das Fases 0–2 e decisões do
   utilizador), 4.1 (A1–A7), 4.3 (C2), 6 (Fase 3 e gate) e 7.2 (notas técnicas de
   deck/turnos/scoring).
2. Executa:

   ```bash
   cd /d/Pessoal/projects/continental-game-mp && git status --short
   cd /d/Pessoal/projects/continental-game-mp && git log --oneline -5
   ```

3. O repositório deve estar limpo exceto três PDFs untracked. Se encontrares
   alterações por commitar, preserva-as e revê-as, mas não as mistures com
   commits da Fase 3. Antes do primeiro commit, pergunta ao utilizador; sem
   autorização, apresenta o diff e não faças commit. Não uses `git reset`,
   `git checkout --`, `git clean` ou qualquer ação destrutiva.
4. Não adiciones acidentalmente estes PDFs:
   `Auditoria-Continental-MP.pdf`, `Avaliacao-Pendente-Completa.pdf` e
   `Plano-Acao-Pendente.pdf`.
5. Não dependas de scratchpad de sessões anteriores. Toda a informação
   necessária está nos ficheiros do repositório acima.

## Contexto atual verificado

- Cliente React 19 + Vite; servidor Node + Express 5 + Socket.IO 4; `shared/`
  importado pelos dois lados. O servidor é autoritativo.
- Produção: frontend https://continental-game-mp.vercel.app e backend
  https://continental-game-mp.onrender.com. Deploy automático por
  `git push origin main`. **Não faças push/deploy nesta Fase 3 sem autorização
  explícita.**
- Últimos commits: `5bd0360` docs (registo do push da Fase 2), `88d1a2e` Fase 2
  (A3/C6/C7/C8), `ad448e3` docs (prompt da Fase 2), `3be43b1` trigger B5 V2,
  `b75ccbf` Fase 1, `5b8d1b4` Fase 0.
- Última baseline registada: **209 testes do servidor verdes**, build do cliente
  OK, `flows-test.cjs` OK sem erros, `home-test.cjs` 11/11, soak
  `F6_SOAK_GAMES=100` sem stalls não registados (8 seeds conhecidas saltadas),
  PWA 18/18 (corrido na Fase 1; o cliente não mudou desde então). **Confirma
  novamente antes de editar; não assumas que este prompt executou testes.**
- Inventário E2E: 72 scripts em `D:\Pessoal\tools\browser`, 12 com
  `window.__socket` (B7/B9 só na Fase 9).
- A Render free tier dorme; o primeiro pedido pode demorar 30–60 s e as salas em
  memória perdem-se.
- **F6-L1 (estado após a Fase 2):** a seed de exhaustão `126704` foi resolvida
  pelo A3; **8 seeds de ciclos de decisão de bots** ficam registadas em
  `server/tests/simulation.test.js` (`KNOWN_LIVELOCK_SEEDS`) e são scope da
  Fase 5 (A11/A14). Na Fase 3 as regras vão mudar as trajectórias dos jogos:
  re-corre o soak e **re-classifica deliberadamente** as seeds com os valores
  reais observados, sem corrigir ciclos de bots.
- **Decisões do utilizador registadas na Fase 2 (não reabrir sem nova
  instrução):** exhaustão total do baralho → vence quem tem menos pontos na mão
  (desempate pela ordem de turno); C7 → na 3.ª falha consecutiva de timeout o
  lugar converte em bot **sem auto-play**; limbo do socket na conversão C7
  aceite como está; strikes de timeout persistem entre rondas até o humano agir;
  deadlock `phase=BOT` no claim do seat ativo → **tratar nesta Fase 3**.

## Instruções obrigatórias de trabalho

- Comunica em PT-PT, de forma concisa, sem emojis.
- Segue `AGENTS.md`, incluindo a hierarquia de instruções e a leitura dos
  ficheiros/testes antes de editar.
- Antes de começares, cria um run `paseo-progress` chamado
  `Fase 3 — Regras centrais`, com tickets para baseline, A1, A2, A4, A5, A6,
  C2, A7, deadlock phase=BOT, F6-L1/soak e gate final. Mantém tickets e ticker
  atualizados e fecha o run no fim.
- Usa gen-ui para resumos de trabalho. Nos blocos `ui`: aspas duplas normais,
  zero backslashes, zero emojis, zero aspas simples dentro de strings e zero
  `+` no título de um `Card`. Evita `Choice`; usa blocos pequenos, abaixo de
  20 000 caracteres. Se um bloco falhar, envia texto simples e corrige o formato.
- Testes E2E em foreground com timeout. Servidores de longa duração só em
  background processes, lendo output e parando-os no fim.
- Em cada comando Git Bash: `export PATH="$PATH:/c/Program Files/nodejs"` e usar
  `npm.cmd`.
- Não reintroduzas HTML5 drag/drop. O drag atual usa pointer events unificados e
  `document.elementFromPoint`.
- Ordem CSS: `theme.css`, `ui.css`, `table.css`, `game.css` por último; novos
  tiers normalmente no fim de `game.css`.
- Preserva os hooks E2E: `data-phase`, `data-contra-decider`, `data-contra-role`,
  `data-card-id`, `data-meld-player-id`, `data-meld-group-index`,
  `data-table-drop`, `data-my-melds`, `data-player-seat`.
- A Fase 3 é essencialmente do lado do servidor, **mas A5 (flip da primeira
  ronda) e A6 (voto unânime) podem exigir mudanças-visíveis no cliente**. Se
  surgirem, **pede autorização explícita antes** e segue o processo de preview
  temporária em produção com URL completo clicável e aprovação antes do commit
  final.

## Comandos base

```bash
export PATH="$PATH:/c/Program Files/nodejs"
cd /d/Pessoal/projects/continental-game-mp/server && npm.cmd test
cd /d/Pessoal/projects/continental-game-mp/client && npm.cmd run build
```

Soak alargado (baseline e regressão F6-L1):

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

## Trabalho exato da Fase 3

### 1. Baseline antes de alterações

- Executa os testes do servidor (209) e o build do cliente e regista os
  resultados reais.
- Lê integralmente os módulos que vais tocar: `server/src/engine/gameEngine.js`
  (`dealRound`, `playBotTurn`, `autoPlayTurn`, `nextRound`, `requestNewGame`,
  `endRound`, `buildFinalRanking`, `startInitialDiscardOffers`,
  `continueAfterContra`), `server/src/engine/botAI.js` (`tryAutoPlaceOnMelds`,
  `findContractMelds`, `chooseBestDiscard`), `server/src/socket/gameSocket.js`
  (`syncTurnTimer`, handlers `action`/`join_room`/`reconnect_room`,
  `runBotsIfNeeded`), `shared/constants.js` (`TURN_ORDER`, `ROUNDS`),
  `shared/rules.js` (`FREE_DISCARD_FROM`, `contraNeedsPenalty`) e
  `server/tests/simulation.test.js` (`KNOWN_LIVELOCK_SEEDS` e o soak).
- Corre o soak baseline `F6_SOAK_GAMES=100` e regista o resultado real.
- Não corrijas bugs fora do scope da Fase 3; regista-os para decisão.

### 2. A1 — auto-play com a política partilhada aprovada

- `autoPlayTurn` (gameEngine.js) hoje só compra, descarta a carta de menor
  utilidade e passa no contra. Política aprovada: **abrir contrato válido,
  encaixar em melds públicos, sair se a mão ficar vazia e, caso contrário,
  descartar a carta de menor utilidade**. Reutiliza `tryAutoPlaceOnMelds` e
  `findContractMelds` de `botAI.js` em vez de duplicar lógica.
- Mantém a semântica de timeout (uma ação automática por janela). Se a composição
  da política por janela (draw/discard/contra) não for inequívoca, pergunta ao
  utilizador antes de alterar o fluxo.

### 3. A2 — os bots não saltam a oferta inicial

- `playBotTurn` hoje faz `game.initialDiscardOfferPending = false` e salta a
  oferta inicial. Aprovado: os bots **entram na fila de contra da carta inicial**
  como os humanos (`startInitialDiscardOffers`). Atenta a `runBotsIfNeeded` e às
  janelas de contra (tap mode usa `CONTRA_DECISION_MS`). Testes com bots na
  oferta inicial.

### 4. A4 — regressão sem descarte final (não reimplementar cegamente)

- Vários caminhos do engine já permitem terminar a ronda sem descarte final
  (`meldCards`, `addToMeld`, `addToMeldMany`, `discardCard` com `hasDropped` e
  mão vazia → `endRound`). **Adiciona testes de regressão em todos os caminhos**;
  só mexe no código se uma regressão revelar um caminho em falta.

### 5. A5 — Rei de Copas e rotação do jogador inicial

- `dealRound` fixa `game.turn = "seat1"`. Regra aprovada: **primeira ronda** —
  virar cartas uma a uma, uma por jogador, até sair o **Rei de Copas (K♥)**;
  quem o receber começa; essas cartas **voltam ao deck antes da distribuição**.
  **Rondas seguintes** — o jogador inicial **roda para a direita**, sem inverter
  a direção de jogo. Derivar ordem de turno e penalização de contra **do estado**,
  não de `seat1` fixo; verifica as assunções em `FREE_DISCARD_FROM`
  (shared/rules.js) e `TURN_ORDER` (shared/constants.js, sentido anti-horário
  seat1→seat4→seat3→seat2).
- **Pergunta ao utilizador ANTES de implementar** se a correspondência
  «roda para a direita» ↔ `TURN_ORDER` não for inequívoca para ti.
- Se o flip da primeira ronda exigir mudanças visuais no cliente, pede
  autorização explícita e segue o processo de preview temporária.

### 6. A6 — next round por voto unânime

- `nextRound` hoje distribui a ronda seguinte imediatamente em `ROUND_END`; em
  `GAME_END` usa `requestNewGame` (ready vote; bots são auto-ready). Aprovado:
  **next round exige voto unânime de todos**. Salas com bots precisam de
  cobertura de teste; **se o tratamento do voto dos bots não for inequívoco**
  (hoje são auto-ready no voto de novo jogo), **pergunta ao utilizador antes de
  alterar o fluxo**. Se o voto exigir UI nova no cliente (estado de voto por
  jogador), aplica a regra das mudanças visuais (autorização + preview).

### 7. C2 — desempate final misto

- `buildFinalRanking` desempata hoje por índice de seat. Regra aprovada: **menos
  pontos na ronda 7; se persistir, quem saiu nessa ronda; se persistir, vitória
  partilhada**. Vai ser preciso registar quem saiu na ronda 7 (o `winnerId` do
  `endRound` dessa ronda). Testes para os três níveis de desempate.

### 8. A7 — apenas verificação

- `buildDeck` (deck.js) já tem 158 cartas e 2 jokers. **Apenas um teste de
  verificação**; não alteres nada.

### 9. Deadlock `phase=BOT` no claim do seat ativo (decisão do utilizador)

- Se um humano claimed/reclaim o seat **cujo turno está em curso**
  (`join_room` com `preferSeatId` a meio do jogo, ou `reconnect_room` durante a
  janela do bot), o jogo pode ficar com `phase=BOT` e turno de humano:
  `assertTurn` rejeita todas as ações e `syncTurnTimer` só arma auto-play em
  DRAW/DISCARD/CONTRA — só sai por `leave_room`+grace ou reap da sala.
- Correção candidata: **normalizar `phase` BOT→DRAW quando o seat corrente passa
  a humano** (o humano recebe uma janela de compra fresca). Se algum aspeto do
  fluxo não for inequívoco, **pergunta ao utilizador antes de alterar**.
- Testes com ação humana concurrente durante `BOT_DELAY_MS` (segue o padrão de
  `server/tests/gameSocketBots.test.js`).

### 10. F6-L1 e soak de regressão

- Depois das mudanças de regras, re-corre `F6_SOAK_GAMES=100` e **atualiza
  deliberadamente** `KNOWN_LIVELOCK_SEEDS` com os valores reais observados (as
  trajectórias mudam com A1/A2/A5/A6). Classifica qualquer stall restante
  (exhaustão vs. ciclo de decisão de bots → Fase 5) e apresenta no gate. **Não
  alarges o scope para corrigir ciclos de bots.**

## Gate final da Fase 3

Só considera a fase pronta quando:

- **Um teste por regra**: A1, A2, A4, A5, A6, C2, A7 (verificação) e deadlock
  phase=BOT.
- Suite do servidor verde (209 + novos testes) e build do cliente OK; **se
  tocares no cliente, re-corre os 18 checks PWA** contra `vite preview` local.
- Regressões E2E verdes: `flows-test.cjs`, `home-test.cjs` e **`contra-tap-test.cjs`**
  (o contra muda com A2/A5); `b5-rotate-v2-test.cjs` só se tocares no fluxo de
  convite — não deves.
- Soak `F6_SOAK_GAMES=100` sem stalls de exhaustão; stalls residuais
  classificados e registados (parte de bots → Fase 5).
- `TODO.md` e `IMPLEMENTATION_PLAN.md` refletem o estado real (**nova secção
  2.10**); contagens de testes em `README.md`/`DEPLOYMENT.md` atualizadas; nada
  é marcado como feito sem execução.
- Pede a um agente read-only independente para rever o gate antes de o
  apresentares como concluído. Corrige problemas reais; a revisão não substitui
  testes.
- Apresentas uma reestimativa das fases seguintes e uma lista separada de
  decisões necessárias.

## Plano futuro — não implementes agora

| Fase | Scope |
|---|---|
| 4 | A8; spike de validação sem cap de 18 (só após relatório técnico e gate) |
| 5 | A9–A14, G3 e F1 expandido; bot AI/dificuldade (inclui a parte de bots do F6-L1) |
| 6 | E1/E4/E5/E7, D9/D10; refactoring e CSS |
| 7 | Nova preview D1; depois D2–D8/D11/D13–D15; D12 só regressão |
| 8 | E11/E6 e cleanup aprovado |
| 9 | Migração dos E2E, B7/B9 e release final |

Restrições que deves preservar desde já:

- **Chat G4:** não implementes. O utilizador disse `Não faças já o chat`.
- **D1 mobile:** não implementes a proposta B atual. Desktop A mantém rank +
  naipe nos dois cantos e pip central.
- **A8:** não removas o cap de 18 antes do relatório técnico e gate da Fase 4.
- **B7/B9:** não atives agora. Na Fase 9, migrar primeiro os scripts
  `window.__socket`, depois limitar o socket a development; confirmar
  `CLIENT_ORIGIN` e só então ativar CORS fail-closed no mesmo deploy.
- **D11:** proteger lugares humanos ligados ou desligados; claim apenas de
  lugares genuinamente vazios.
- **D12:** a entrada `Ver jogo` para salas em jogo já existe; apenas regressão.
- **Fase 4 (A8):** não toques agora.
- **Fase 5 (A9–A14/G3):** não alteres a lógica de botAI para além do estritamente
  necessário ao scope desta fase (A1/A2); não corrijas os ciclos de bots do F6-L1.
- **E6:** `ContraModal`/popup e `preview.jsx` só com confirmação explícita.
- **A15:** teclado fora de scope; toque e rato apenas.
- Cleanup dos mapas de timers por sala: achado separado, **não aprovado**.
- **Transição de fases:** no fim, quando o utilizador disser para avançar,
  **prepara o prompt da Fase 4** (este ficheiro) com commit de docs separado —
  não implementes a Fase 4 nesta sessão (regra registada em `AGENTS.md`).

## Previews temporárias a preservar

- D1: https://continental-game-mp.vercel.app/preview-d1.html
  — ficheiros `client/preview-d1.html`, `client/src/preview-d1.jsx`,
  `client/src/styles/preview-d1.css` e input `previewD1` em `client/vite.config.js`.
- Chat: https://continental-game-mp.vercel.app/preview-chat.html
  — `client/public/preview-chat.html`.

Não apagues nem recries estas previews na Fase 3.

## Commits — só depois do gate e com autorização explícita

Não faças commit durante a execução se não tiveres autorização. Não mistures
ficheiros de documentação de handoff com trabalho da Fase 3. Sem autorização,
apresenta o diff e deixa tudo por commitar. Quando um commit for autorizado, usa
`git add` com caminhos explícitos e verifica:

```bash
git diff --cached --name-only | grep -i zone
```

Formato obrigatório:

```bash
git commit -m "$(cat <<'EOF'
Fase 3: descrição concreta da mudança

Generated by Mistral Vibe.
Co-Authored-By: Mistral Vibe <vibe@mistral.ai>
EOF
)"
```

Não faças push/deploy sem autorização explícita. Não faças ações destrutivas.

## Entrega esperada no fim

Apresenta em PT-PT:

1. O que foi realmente executado e os comandos/resultados.
2. Testes adicionados e cobertura de A1/A2/A4/A5/A6/C2/A7/deadlock phase=BOT.
3. Resultado do soak `F6_SOAK_GAMES=100` e a classificação das seeds F6-L1
   (re-classificadas com valores reais após as mudanças de regras).
4. Problemas encontrados fora de scope e decisões necessárias.
5. Reestimativa e confirmação de que o gate da Fase 3 passou, ou bloqueios reais.
6. Um pequeno resumo gen-ui válido.

E, **quando o utilizador disser para avançar para a Fase 4**: prepara o prompt
da Fase 4 (este ficheiro) com commit de docs separado — **não implementes a
Fase 4 nesta sessão**.

Declara explicitamente: não avançaste para a Fase 4, não implementaste chat, não
alteraste D1/A8/B7/B9, não reimplementaste D12, não fizeste cleanup dos mapas de
timers e não fizeste commit/push/deploy sem autorização.
