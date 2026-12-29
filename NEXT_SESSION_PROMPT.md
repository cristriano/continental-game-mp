# Prompt autónomo para a nova sessão

> **Estado (2026-12-29):** as Fases 0 e 1 estão implementadas, verificadas,
> commitadas e com deploy (`5b8d1b4`, `b75ccbf`); o trigger B5 na UI (variante
> V2) está em produção (`3be43b1`) e foi validado pelo utilizador. **Este
> prompt é para a Fase 2.** Não voltar a executar as Fases 0/1 nem o trigger
> B5; o estado real está em `IMPLEMENTATION_PLAN.md` secções 2.6–2.8 e em
> `TODO.md`.

Copiar todo o conteúdo abaixo da linha `---` para a nova sessão.

---

## Missão desta sessão

Vais trabalhar no projeto **Continental Multiplayer**, em
`D:\Pessoal\projects\continental-game-mp` (`/d/Pessoal/projects/continental-game-mp`
em Git Bash).

O utilizador aprovou um plano de 10 fases (Fases 0–9). **Nesta sessão, executa
apenas a Fase 2 — Deck e fluxo de turno (A3, C6, C7, C8).** No fim, apresenta o
gate, os resultados, as decisões pendentes e uma reestimativa. Não avanças para
a Fase 3 sem nova instrução explícita do utilizador.

Esta é uma sessão de implementação da Fase 2, não outra auditoria do backlog.
Não repitas as auditorias, os agentes de planeamento, as matrizes de previews nem
as Fases 0/1, que já foram concluídas.

## Lê primeiro e preserva o estado

1. Lê integralmente `AGENTS.md`, `IMPLEMENTATION_PLAN.md`, `TODO.md`,
   `NEXT_SESSION_PROMPT.md`, `README.md` e `DEPLOYMENT.md`. No plano, lê com
   atenção as secções 2.6–2.8 (estado real das Fases 0/1 e do trigger B5), 4.1
   (A3), 4.3 (C6–C8), 6 (Fase 2 e gate) e 7.2 (notas técnicas de deck/turnos).
2. Executa:

   ```bash
   cd /d/Pessoal/projects/continental-game-mp && git status --short
   cd /d/Pessoal/projects/continental-game-mp && git log --oneline -5
   ```

3. O repositório deve estar limpo exceto três PDFs untracked. Se encontrares
   alterações por commitar (nomeadamente este `NEXT_SESSION_PROMPT.md`),
   preserva-as e revê-as, mas não as mistures com commits da Fase 2. Antes do
   primeiro commit, pergunta ao utilizador; sem autorização, apresenta o diff e
   não faças commit. Não uses `git reset`, `git checkout --`, `git clean` ou
   qualquer ação destrutiva.
4. Não adiciones acidentalmente estes PDFs:
   `Auditoria-Continental-MP.pdf`, `Avaliacao-Pendente-Completa.pdf` e
   `Plano-Acao-Pendente.pdf`.
5. Não dependas de scratchpad de sessões anteriores. Toda a informação necessária
   está nos ficheiros do repositório acima.

## Contexto atual verificado

- Cliente React 19 + Vite; servidor Node + Express 5 + Socket.IO 4; `shared/`
  importado pelos dois lados. O servidor é autoritativo.
- Produção: frontend https://continental-game-mp.vercel.app e backend
  https://continental-game-mp.onrender.com. Deploy automático por
  `git push origin main`. **Não faças push/deploy nesta Fase 2 sem autorização
  explícita.**
- Últimos commits: `3be43b1` trigger B5 V2 na UI (validado em produção pelo
  utilizador), `f7a5e6d` preview temporária B5 (removida em `3be43b1`),
  `b75ccbf` Fase 1, `5b8d1b4` Fase 0, `51e7093` documentação.
- Última baseline registada: **188 testes do servidor verdes**, build do cliente
  OK, `flows-test.cjs` OK sem erros, `home-test.cjs` 11/11,
  `b5-rotate-v2-test.cjs` 15/15, PWA 18/18 (Fase 0). **Confirma novamente antes
  de editar; não assumas que este prompt executou testes.**
- Inventário E2E: 72 scripts em `D:\Pessoal\tools\browser`, 12 com
  `window.__socket` (B7/B9 só na Fase 9).
- A Render free tier dorme; o primeiro pedido pode demorar 30–60 s e as salas em
  memória perdem-se.
- F6-L1 (decisão do utilizador já tomada): 5 livelocks determinísticos num soak
  de 100 jogos, registados como caracterização em
  `server/tests/simulation.test.js` (`KNOWN_LIVELOCK_SEEDS`). A parte de
  **exaustão do baralho trata-se nesta Fase 2 (A3)**; a parte de
  **determinismo/decisões dos bots fica para a Fase 5 (A11/A14)**. Não antecipes
  guardas anti-progresso nem alteres este scope.

## Instruções obrigatórias de trabalho

- Comunica em PT-PT, de forma concisa, sem emojis.
- Segue `AGENTS.md`, incluindo a hierarquia de instruções e a leitura dos
  ficheiros/testes antes de editar.
- Antes de começares, cria um run `paseo-progress` chamado
  `Fase 2 — Deck e fluxo de turno`, com tickets para baseline, A3, C6, C7, C8,
  F6-L1/soak e gate final. Mantém tickets e ticker atualizados e fecha o run no
  fim.
- Usa gen-ui para resumos de trabalho. Nos blocos `ui`: aspas duplas normais,
  zero backslashes, zero emojis, zero aspas simples dentro de strings e zero `+`
  no título de um `Card`. Evita `Choice`; usa blocos pequenos, abaixo de 20 000
  caracteres. Se um bloco falhar, envia texto simples e corrige o formato.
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
- A Fase 2 é essencialmente do lado do servidor. Se surgirem mudanças visuais
  (por exemplo, aviso de conversão em bot), **pede autorização explícita antes**
  e segue o processo de preview temporária em produção com URL completo clicável
  e aprovação antes do commit final.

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
`npm.cmd run preview -- --host 127.0.0.1` (porta 4173); scripts em foreground
com `timeout`; parar ambos no fim.

Chrome: `C:\Program Files\Google\Chrome\Application\chrome.exe`.
Puppeteer: `D:\Pessoal\tools\browser\node_modules\puppeteer-core`.
Screenshots: `D:\Pessoal\tools\browser\shots\`.

## Trabalho exato da Fase 2

### 1. Baseline antes de alterações

- Executa os testes do servidor (188) e o build do cliente e regista os
  resultados reais.
- Lê integralmente os módulos que vais tocar: `server/src/engine/gameEngine.js`
  (`dealRound` ~linha 325, `drawDeckDirect` ~357, `drawDeck` ~368,
  `drawDiscard` ~383, `buyContra` ~440, `autoPlayTurn` ~671),
  `server/src/socket/gameSocket.js` (`syncTurnTimer`, `onTurnTimeout` ~109,
  `runBotsIfNeeded` ~279, conversão de lugar por grace de reconnect) e
  `server/tests/simulation.test.js` (`KNOWN_LIVELOCK_SEEDS` e o soak).
- Corre o soak baseline `F6_SOAK_GAMES=100` e regista quais as seeds que
  estalam e porquê (exaustão vs. ciclo de decisão de bots).
- Não corrijas bugs fora do scope da Fase 2; regista-os para decisão.

### 2. A3 — reshuffle com `drawFromDeck` único

- Centraliza **todos** os caminhos de retirada de cartas num único
  `drawFromDeck`: compra de humano, bots, compra de contra e penalização,
  auto-play e oferta/distribuição inicial.
- Reshuffle: mantém a carta de topo do descarte, baralha o restante descarte
  para formar o novo deck.
- Se não houver cartas suficientes (mesmo após reshuffle), a ronda **termina e é
  pontuada** — nunca fique um caminho silencioso (hoje `buyContra` omite a
  penalização com o baralho vazio).
- Com A3, o erro `"Monte vazio"` de `drawDeckDirect` deixa de escapar como erro
  inesperado (isso é o C6, abaixo).

### 3. C6 — erros de draw filtrados para o fluxo

- Nenhum `"Monte vazio"` (ou equivalente) pode escapar como erro inesperado em
  nenhum caminho: socket, bots, timers, auto-play. Transforma em resultado de
  fluxo (reshuffle ou fim de ronda pontuada).

### 4. C7 — escalação na terceira falha consecutiva de timeout

- Hoje `onTurnTimeout` faz `autoPlayTurn` do humano e rearma o timer
  indefinidamente. Passa a contar **falhas consecutivas do mesmo humano** (repõe
  o contador quando o humano age) e, na **3.ª consecutiva**, converte o lugar em
  bot em vez de rearmar.
- Reutiliza o caminho de conversão já existente (o da grace de reconnect);
  mantém a semântica de `seatToken`/reclaim consistente com essa conversão. Se
  algum aspeto não for inequívoco, pergunta ao utilizador antes de alterar o
  fluxo.
- Testes com `TURN_TIMEOUT_MS` overrideável por env. **Não** faças cleanup dos
  mapas `turnTimers`/`disconnectTimers` por sala — é um achado separado não
  aprovado.

### 5. C8 — revalidar estado depois de `awaits`

- `runBotsIfNeeded` captura o jogo antes do loop e faz `await` entre jogadas
  (`BOT_DELAY_MS`). Depois de cada `await`, revalida: sala ainda existe, turno e
  fase continuam a ser do bot corrente, e o jogador corrente continua a ser bot
  — uma ação humana concurrente pode ter mudado o estado.
- Testes com ação humana concurrente durante o delay do bot.

### 6. F6-L1 e soak de regressão

- As seeds de `KNOWN_LIVELOCK_SEEDS` são testes de regressão prontos. Depois de
  A3, **atualiza deliberadamente** a caracterização: regista quais as seeds que
  deixaram de estalar (exaustão resolvida) e quais permanecem.
- Corre `F6_SOAK_GAMES=100`. Qualquer stall restante tem de ser classificado
  (exaustão vs. ciclo de decisão de bots → A11/A14 na Fase 5) e apresentado no
  gate. Não alarges o scope para o corrigir se for da parte dos bots.

## Gate final da Fase 2

Só considera a fase pronta quando:

- Exaustão do baralho forçada em **todos** os caminhos (humano, bot, contra,
  penalização, auto-play, distribuição), com reshuffle a preservar o topo do
  descarte e fim de ronda pontuada quando não há cartas suficientes.
- Nenhum loop infinito; soak `F6_SOAK_GAMES=100` sem stalls de exaustão; stalls
  residuais classificados e registados (parte de bots → Fase 5).
- Suite do servidor verde (188 + novos testes de A3/C6/C7/C8) e build do cliente
  OK.
- Regressões E2E verdes (`flows-test.cjs`, `home-test.cjs`; e
  `b5-rotate-v2-test.cjs` se tocares em algo do fluxo de convite — não deves).
- `TODO.md` e `IMPLEMENTATION_PLAN.md` refletem o estado real (nova secção 2.9);
  nada é marcado como feito sem execução.
- Pede a um agente read-only independente para rever o gate antes de o
  apresentares como concluído. Corrige problemas reais; a revisão não substitui
  testes.
- Apresentas uma reestimativa das fases seguintes e uma lista separada de
  decisões necessárias.

## Plano futuro — não implementes agora

| Fase | Scope |
|---|---|
| 3 | A1/A2/A4/A5/A6, C2; A7 só verificação |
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
- **Fase 3 (A4/A5/A6/A7/C2):** não toques agora — nomeadamente `dealRound` fixar
  `game.turn = "seat1"` é território do A5.
- **Fase 5 (A9–A14/G3):** não alteres a lógica de botAI para além do estritamente
  necessário a C7/C8.
- **E6:** `ContraModal`/popup e `preview.jsx` só com confirmação explícita.
- **A15:** teclado fora de scope; toque e rato apenas.
- Cleanup dos mapas de timers por sala: achado separado, **não aprovado**.
- Não implementes funcionalidades rejeitadas nem achados sem aprovação.

## Previews temporárias a preservar

- D1: https://continental-game-mp.vercel.app/preview-d1.html
  — ficheiros `client/preview-d1.html`, `client/src/preview-d1.jsx`,
  `client/src/styles/preview-d1.css` e input `previewD1` em `client/vite.config.js`.
- Chat: https://continental-game-mp.vercel.app/preview-chat.html
  — `client/public/preview-chat.html`.

Não apagues nem recries estas previews na Fase 2. A preview do trigger B5
(`preview-rotate.html`) já foi removida após aprovação — não a recries.

## Commits — só depois do gate e com autorização explícita

Não faças commit durante a execução se não tiveres autorização. Não mistures
ficheiros de documentação de handoff com trabalho da Fase 2. Sem autorização,
apresenta o diff e deixa tudo por commitar. Quando um commit for autorizado, usa
`git add` com caminhos explícitos e verifica:

```bash
git diff --cached --name-only | grep -i zone
```

Formato obrigatório:

```bash
git commit -m "$(cat <<'EOF'
Fase 2: descrição concreta da mudança

Generated by Mistral Vibe.
Co-Authored-By: Mistral Vibe <vibe@mistral.ai>
EOF
)"
```

Não faças push/deploy sem autorização explícita. Não faças ações destrutivas.

## Entrega esperada no fim

Apresenta em PT-PT:

1. O que foi realmente executado e os comandos/resultados.
2. Testes adicionados e cobertura de A3/C6/C7/C8.
3. Resultado do soak `F6_SOAK_GAMES=100` e a classificação das seeds F6-L1
   (resolvidas nesta fase vs. remanescentes para a Fase 5).
4. Problemas encontrados fora de scope e decisões necessárias.
5. Reestimativa e confirmação de que o gate da Fase 2 passou, ou bloqueios reais.
6. Um pequeno resumo gen-ui válido.

Declara explicitamente: não avançaste para a Fase 3, não implementaste chat, não
alteraste D1/A8/B7/B9, não reimplementaste D12, não fizeste cleanup dos mapas de
timers e não fizeste deploy sem autorização.
