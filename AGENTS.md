# AGENTS.md — Continental Multiplayer

Instruções duradouras para qualquer sessão de agente neste projeto.
**Comunicar com o utilizador em PT-PT, de forma concisa, sem emojis.**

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

- `IMPLEMENTATION_PLAN.md` é a referência do backlog aprovado A1–G8, das 10 fases, dependências, gates e riscos. `NEXT_SESSION_PROMPT.md` contém o prompt autónomo para a sessão de implementação. `TODO.md` é o índice operacional.
- **Regra de transição de fases (decidida pelo utilizador em 2026-12-29):** as
  fases são SEMPRE executadas em sessões diferentes. Quando uma fase termina e o
  utilizador diz para avançar para a seguinte, a sessão atual **não implementa**
  a fase seguinte: prepara o `NEXT_SESSION_PROMPT.md` da fase seguinte (prompt
  autónomo para a sessão nova) com commit de docs separado (padrão dos commits
  `ad448e3` e `5bd0360`). A implementação só começa na sessão seguinte, com esse
  prompt. Estado atual: Fases 0–3 concluídas e pushed (Fase 3 = `e912bc5`); o
  prompt da Fase 4 está preparado em `NEXT_SESSION_PROMPT.md`.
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
  lista de testes manuais para eu fazer na app. Não advances para a Fase N+1
  sem instrução explícita minha.
  ```
- No handoff, a documentação foi deixada localmente sem commit/deploy. Preservar alterações por commitar e os PDFs untracked; não os misturar com commits da Fase 0. Antes do primeiro commit, perguntar se a documentação deve ter commit separado; sem autorização, apresentar o diff e não fazer commit. Não fazer resets ou limpeza destrutiva.
- **Chat G4 está adiado: não implementar.** A preview `41655c9` é apenas visual.
- **D1 mobile precisa de nova preview V1/V2/V3 aprovada.** A proposta B em `aae3bcd` tem naipes sobrepostos e não deve ser implementada. Desktop usa a proposta A.
- **A8 só remove o cap de 18 depois do spike/gate da Fase 4. B7/B9 só na Fase 9**, depois de migrar os 12 E2E com `window.__socket` e confirmar `CLIENT_ORIGIN`.
- **D12 já está implementado** para salas em jogo (`Ver jogo` no lobby, incluindo password): apenas regressão; não alargar a salas em lobby sem decisão.
- **B6 é parcial:** grupo inexistente já é rejeitado; falta validar inteiro/gama/chaves inválidas de `groupIndex` na Fase 1.
- **E10 não inclui cleanup dos mapas `turnTimers`/`disconnectTimers` por sala**, que continua um achado separado. O **room-sweep** (side effect de módulo em `roomManager.js:67`) ficou **agendado para o scope E10** por decisão do utilizador no gate da Fase 6 (2026-12-31) — implementar só quando E10 for escalado.
- Achados sem aprovação — timer-map cleanup, SW versioning, privacidade da room list, performance CSS, zoom/tipografia/`pendingAction` e CI — não entram no scope sem decisão explícita.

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
5. **Blocos ```ui```**: resumos de trabalho em cartoes gen-UI. REGRA DE OURO: no bloco ui, usar ASPAS DUPLAS NORMAIS em todas as strings. NUNCA usar backslash antes de aspas. NUNCA backslashes em lado nenhum no bloco. NUNCA emojis. NUNCA aspas simples dentro de strings. NUNCA sinal de mais no titulo. Exemplo do formato correto: Card com titulo entre aspas duplas normais, lista de items com title detail e icon tambem entre aspas duplas normais, e Text com string entre aspas duplas normais. Se o bloco falhar (erros de compilacao), enviar texto simples. Usar SEMPRE para resumos de trabalho.
6. **Ações destrutivas** (force push, reescrita de histórico, apagar pastas): só com autorização explícita do utilizador.
7. Não usar `node -e` com paths Windows (os backslashes são comidos) — escrever scripts com `write_file`.
8. Testes E2E em foreground com `timeout` (runs em background podem ficar zombie sem se perceber).
9. **Gate final de fase (regra do utilizador, 2026-12-31):** sempre que uma fase termina e se chega ao gate final, enviar — para além do resumo de resultados e decisões pendentes — **uma pequena lista de testes manuais para o utilizador fazer na app** (checklist curta e concreta: o que abrir, o que verificar visualmente/funcionalmente, em que viewport/dispositivo). A lista deve cobrir o que mudou na fase (ex.: novos tiers responsive, fluxos alterados), não ser genérica.

## Notas técnicas críticas

- **Centragem de `.btn` com position absolute**: usar a propriedade `translate: -50% 0`, NUNCA `transform: translateX(-50%)` — `.btn:active` (table.css) define `transform` com especificidade maior, anula a centragem e o botão salta lateralmente enquanto premido (bug do botão Passo, fix 9fd974b).
- **Cascade CSS**: ordem de import em `App.jsx` = theme.css, ui.css, table.css, **game.css (último)**. Regras de igual especificidade em game.css ganham; novos tiers/media queries vão no FIM de `game.css`. Media queries não adicionam especificidade.
- **Drag unificado**: rato e toque usam o mesmo pipeline por pointer events (`startTouchCard` em `client/src/App.jsx`); o ghost tem `pointer-events:none`; o drop é decidido por `document.elementFromPoint` no `onPointerUp`. Zonas de drop: `.center-piles` (descarte — zona central alargada + anel de 12px via `::before`), melds (`data-meld-player-id`/`data-meld-group-index`), feltro (`data-table-drop`, abrir com 3+ cartas), mão (reordenar). Os handlers HTML5 `onDrop` nos montes são código legacy morto (não há `draggable`).
- **Tamanhos de carta na mão** (Fase 6, D9/D10): base 52×76; portrait ≤380px e landscape com altura ≤500px 42×62; **tablet portrait 601–999px (D9) 58×86, hand 104px, avatar 44px**; desktop 1000–1399px (tier tablet) 58×86; ≥1400px desktop-big 72×106 (tiers no fim de game.css). **D10:** em landscape curto o `.table-felt` tem `max-width: 720px` centrado. O ghost espelha estes tamanhos + `scale(1.1)`.
- **Servidor autoritativo**: todas as ações são validadas no servidor. Turn timer 90 s (`TURN_TIMEOUT_MS`); delay dos bots configurável (`BOT_DELAY_MS`, prod 650 ms, testes locais 100 ms). Salas em memória no processo; códigos de sala de 6 caracteres; tokens de convite de 12.
- **contractSearch (A8)**: deadline wall-clock de 100 ms em produção; `server/tests/simulation.test.js` corre em **modo determinístico por orçamento de trabalho** (`setContractSearchWorkBudgetForTests(200000)`, unidades = nós DFS + ticks de geradores) — aprovado no gate da Fase 6 para eliminar o flake de reprodutibilidade do soak sob carga de CPU. Não remover nem voltar a wall-clock nos testes sem decisão explícita. O DTO público inclui `wentOutByRound` (E4 follow-up) para a cascata C2 do fallback do cliente.
- **Ligação do cliente** (`client/src/socket.js`): usa `import.meta.env.VITE_SERVER_URL` em build; senão deriva do hostname (`localhost` → `http://localhost:3001`; LAN → mesmo IP na porta 3001). Estado atual: `window.__socket` fica exposto para os testes E2E; `SOCKET_URL` é exportado para fetchs (ex.: `/api/rooms`). B7 só o limita a development na Fase 9, depois de migrar os 12 scripts dependentes.
- **CORS no servidor** (`server/src/server.js`): allowlist por `CLIENT_ORIGIN` (variável de ambiente separada por vírgulas). Estado atual: sem `CLIENT_ORIGIN` em prod, degrada para permitir todas as origens (decisão deliberada, incidente 12/2026). Fora de prod, origens localhost/LAN são permitidas por regex. B9 só ativa fail-closed na Fase 9 depois de confirmar `CLIENT_ORIGIN`, no mesmo deploy; health checks sem `Origin` continuam permitidos.
- **Hints de fase** (`.table-hint`): apenas "Pega numa carta" (draw) e "A aguardar …" (turnos dos outros). «Descarte ou abre» e «Toca na carta…» foram removidos a pedido do utilizador; a pill mantém a caixa (`.hint-empty` com visibility:hidden) para as pilhas não shifting. **Hooks de teste** em `.game-root`: `data-phase`, `data-contra-decider`, `data-contra-role` — os scripts E2E devem usar estes hooks em vez de texto de dica.
- **Modo do contra** (`CONTRA_MODE` em `shared/constants.js`): `"tap"` (atual) = sem modal; quem decide toca na carta da pilha para a levar (com multa se aplicável — nota «+ multa» sobre a pilha) ou no baralho / botão «Passo» para passar; janela de 10s (`CONTRA_DECISION_MS`, timeout = auto-pass); ao resolver, o jogador seguinte recebe automaticamente uma carta do baralho. `"popup"` = o modal clássico «Queres a carta?» (código mantido, reativar = mudar a flag). O motor expõe `setContraMode()` para testes; E2E: `D:\Pessoal\tools\browser\contra-tap-test.cjs`. NOTA para scripts E2E: no modo tap a fase «Pega numa carta» pode nunca aparecer (auto-draw) — detetar fases pelos hooks `data-phase` / `data-contra-*` em `.game-root`, nunca por texto de dica (as dicas «Descarte ou abre» e «Toca na carta…» foram removidas a pedido do utilizador).

## Testes E2E

Scripts em `D:\Pessoal\tools\browser\` (72 `.cjs` no último inventário; 12 usam `window.__socket`; confirmar na Fase 0). Principais: `contra-tap-test.cjs`, `passo-press-test.cjs`, `longnames-test.cjs`, `ux-fixes-test.cjs`, `pwa-test.cjs`, `flows-test.cjs`, `drag-unified-test.cjs [desktop|mobile|all]`, `drag-anim-test.cjs`, `ghost-test.cjs [baseUrl]`, `verify-portrait.cjs [baseUrl]`, `verify-selbadge.cjs [baseUrl]`, `verify-discard-zone.cjs [baseUrl] [mouse|touch] [largura] [altura]`, `room-list-test.cjs [serverUrl]`, `home-test.cjs [baseUrl]`. A maioria aceita a URL base como argumento para correr contra produção. Launch puppeteer: `executablePath` do Chrome acima, `headless: "new"`, args `["--no-sandbox","--disable-dev-shm-usage"]`; drags de toque com `page.touchscreen.touchStart/touchMove/touchEnd`.

## Âmbito das sessões

- A **app web** (Windows + browser do telemóvel, incl. PWA instalável) é trabalhada na sessão principal — é o único alvo atual.
- A app Android nativa (APK/Capacitor) foi removida por decisão do utilizador (dez/2026); detalhe no histórico git (commits `60d3a55`–`495ee20`).

## PWA (no ar)

- **PWA** (parte da web app, no ar): `client/public/manifest.webmanifest`, `sw.js` (cache-first só em `/assets/`; nunca intercepta `/api/` nem `/socket.io/`), ícones em `client/public/icons/` (gerados por `/d/Pessoal/tools/make-icons.cjs`), meta iOS no `index.html`, registo do SW só em prod no `main.jsx`. É o que torna a web app instalável em Android/iOS ("Adicionar ao ecrã principal"). Teste: `node /d/Pessoal/tools/browser/pwa-test.cjs [baseUrl]` (18 checks); predefinição `http://localhost:4173/`. Depois de `npm.cmd run build`, usar `npm.cmd run preview -- --host 127.0.0.1` em background e correr o teste em foreground com timeout; parar o preview no fim.

## Ficheiros de referência

- `IMPLEMENTATION_PLAN.md` — plano aprovado, backlog A1–G8, fases, gates e riscos.
- `NEXT_SESSION_PROMPT.md` — prompt autónomo para a sessão de implementação.
- `TODO.md` — índice operacional do plano e histórico de decisões.
- `DEPLOYMENT.md` — configuração Vercel/Render em detalhe.
- `README.md` — como correr localmente e estado atual.
