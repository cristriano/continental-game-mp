# Continental Multiplayer

> **Estado T11 — correção Q15 A, 2027-01-01 (prevalece sobre os snapshots
> abaixo):** o utilizador confirmou `NODE_ENV=production` na Render e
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

Jogo Continental multiplayer com cliente React/Vite, servidor Node/Socket.IO
autoritativo e regras partilhadas em `shared/`.

## Estado atual

- Frontend: https://continental-game-mp.vercel.app
- Backend: https://continental-game-mp.onrender.com
- Repositório: `cristriano/continental-game-mp`, branch `main`; HEAD local no
  commit de correção Q15 A que contém esta nota, com `origin/main` em `29a9177`.
  A Fase 8 e os hotfixes estão publicados; a implementação local da Fase 9
  (B7/B9, testes e documentação) está commitada localmente e T11 aguarda
  autorização explícita de push/deploy.
- Web app em Windows, Android e iOS, incluindo PWA; app Android nativa removida
  por decisão do utilizador.
- Modo espectador, drag unificado por pointer events, contra em modo tap, bots,
  reconexão/takeover, layout responsivo e D1 V1 mobile + proposta A desktop já
  implementados.
- Melds com janelas de 5 cartas em sequências e 3 em trios; acima desses
  limites, scroll nativo apenas dentro do grupo, com vizinhos imóveis. O joker
  usa agora as mesmas dimensões e margens das outras cartas.
- **Fases 0–8 concluídas, commitadas e pushed.** A Fase 8 foi seguida pelos
  hotfixes `8259290` (credenciais na reconexão) e `29a9177` (joker nas melds),
  ambos validados manualmente pelo utilizador. Na Fase 9, **T01–T10 estão
  executados localmente**: 20 migrações, B7/B9 e regressões completas, com
  Q1–Q12 respondidas. **T11 release aguarda autorização explícita de
  push/deploy**; os commits locais estão registados na nota no topo e não houve
  push/deploy nem alteração de ambiente externa feita pelo agente.
- Commits de implementação da Fase 8: `97bcf7e` (seis previews estáticas),
  `a533738` (entrada D1), `5462d3e` (preview geral), `94503d4` (HTML5 legado) e
  `d2cf3b5` (popup/tap), seguidos da documentação `cbbc9ee`, do hotfix
  `8259290`, da preview temporária `59e8803` e do commit final `29a9177`.

## Documentação de implementação

- `IMPLEMENTATION_PLAN.md` — plano aprovado de 10 fases, backlog A1–G8,
  decisões, dependências, gates, riscos e estado do repositório.
- `TODO.md` — índice operacional das fases e histórico de decisões.
- `NEXT_SESSION_PROMPT.md` — missão e gates da Fase 9, validados e executados
  por instrução explícita; não autoriza por si só o release T11.
- `FASE9_E2E_MATRIX.md` — matriz por script validada, com a execução e evidência
  nos Lotes 1–16, incluindo as decisões Q11 A e Q12 A.
- `AGENTS.md` — instruções obrigatórias de trabalho, ambiente, testes, commits,
  previews e convenções técnicas.
- `DEPLOYMENT.md` — configuração Vercel/Render e sequência de release.

As secções históricas dos documentos preservam o estado à data de cada fase;
para o estado atual prevalecem o topo destes ficheiros, a secção «Deploy da
Fase 8 e hotfixes» e o registo de scope validado da Fase 9 em `TODO.md` e
`IMPLEMENTATION_PLAN.md`.

## Executar localmente

Em Git Bash no PC do utilizador:

```bash
export PATH="$PATH:/c/Program Files/nodejs"

# Terminal 1 — backend em :3001
cd /d/Pessoal/projects/continental-game-mp/server && npm.cmd install
cd /d/Pessoal/projects/continental-game-mp/server && npm.cmd run dev

# Terminal 2 — frontend Vite, normalmente :5173
cd /d/Pessoal/projects/continental-game-mp/client && npm.cmd install
cd /d/Pessoal/projects/continental-game-mp/client && npm.cmd run dev
```

Abrir o URL mostrado pelo Vite. Para testar multiplayer, criar uma sala, abrir
outro browser/janela incógnito, entrar com o código e preencher os quatro
lugares com jogadores ou bots.

## Verificação

```bash
export PATH="$PATH:/c/Program Files/nodejs"
cd /d/Pessoal/projects/continental-game-mp/server && npm.cmd test
cd /d/Pessoal/projects/continental-game-mp/client && npm.cmd run build
cd /d/Pessoal/projects/continental-game-mp/server && F6_SOAK_GAMES=100 node --test tests/simulation.test.js
```

Baseline histórico antes da Fase 8 (2026-12-31): **306/306 testes do servidor**,
build com 83 módulos e soak **7/7** com `F6_SOAK_GAMES=100` — 100 jogos, 700
rondas, 110 046 passos, 12 terminações pela cycle guard e **0 stalls**. Depois
dos cleanups aprovados, a Fase 8 ficou com **302/302 testes** (quatro testes
exclusivamente popup removidos), build com **78 módulos** e o mesmo soak 7/7.

Verificação local final da Fase 9 (T10): **327/327 testes**, build de **78
módulos**, bundle sem `__socket`, soak **7/7** (100 jogos, 700 rondas, 110 046
passos, 12 cycle-guard e 0 stalls), PWA **20/20**, 20 migrados + 19 Dev e dois
jogos completos de quatro clientes até `GAME_END`, sem `INVALID_ORDER`.
Produção foi apenas lido: continua com `index-CkKVWsjA.js` e
`index-PNEeg89d.css`, handle `__socket` visível e CORS antigo (500 para origem
inválida), pois B7/B9 ainda não foram publicados. Render `/health` 200, PWA
20/20, Socket.IO WebSocket OK e `/api/rooms` vazio; não foram criadas salas.
O valor histórico pós-hotfixes era 302/302; a evidência atual está no Lote 16
de `FASE9_E2E_MATRIX.md`.

Scripts E2E e Puppeteer estão em `D:/Pessoal/tools/browser`; correr em
primeiro plano com timeout. Inventário final: **146 `.cjs` + 4 `.mjs`**, com
**22** referências a `window.__socket` = 19 Dev + 3 arquivados A0; os 20
migrados e os 4 limpos de popup estão a zero e 146/146 passam `node --check`.

## Controlos atuais

- Tocar/clicar no deck ou descarte quando for a vez de pegar.
- Tocar/clicar nas cartas para as selecionar.
- Selecionar uma carta e `Descartar`.
- Selecionar cartas do contrato e `Abrir` para abrir.
- Drag de rato e toque usa o mesmo pipeline por pointer events.
- Sem controlos de teclado: interação por toque e rato apenas.

## Previews e páginas temporárias

- Na Fase 8, com aprovação explícita, foram removidos `preview.html`,
  `preview-d1.html`, `diag-viewport.html`, `preview-announcements.html`,
  `preview-compact-landscape.html`, `preview-d2d3.html`,
  `preview-landscape-fix.html` e `preview-popup.html`, juntamente com as
  entradas Vite associadas. O build final só tem `index.html`.
- Chat, apenas proposta visual e adiado; **intocável**:
  https://continental-game-mp.vercel.app/preview-chat.html
- Deploy verificado em 2026-12-31: os URLs inventariados nesta revisão,
  incluindo `preview-joker.html` e `offline.html`, devolvem 404;
  `preview-chat.html` devolve 200.
  `preview-rounds.html`, `preview-rounds-fixed.html`,
  `preview-melds-scroll.html` e `preview-melds-5-3.html` foram removidas em
  `b0f310a`; `offline.html` foi removido em `a3ec7c7` (D8 revertido).

Não implementar estas previews como se fossem funcionalidades aprovadas nem
apagar outras páginas sem o gate de cleanup aplicável.

## Fase 9 — execução local concluída até T10; release T11 pendente

A matriz foi validada (Q1 A) e a execução autorizada por instruções explícitas.
Estão feitos localmente os 20 scripts migrados, as 4 limpezas popup, os 19 Dev,
B7 (`window.__socket` só em `import.meta.env.DEV`) e B9 (allowlist fail-closed
em HTTP, polling e WebSocket, 403 limpo e 25 testes novos). O gate local T10
ficou satisfeito com as decisões residuais registadas: Q3/Q6/Q7 anteriores, **Q11 A**
(flake do double-click) e **Q12 A** (diffs visuais documentados).

**Produção ainda está pré-B7/B9.** O release T11 aguarda autorização explícita
de push/deploy para o intervalo de seis commits indicado no topo, com a env já
confirmada (`NODE_ENV=production`, `VITE_SERVER_URL=https://continental-game-mp.onrender.com`
e a lista de três origins), janela sem salas ativas e rollback Vercel/Render/env.
A reestimativa Q2 A é **6–12 dias úteis**; para T11 restam cerca de **0,5–1 dia
de esforço**, excluindo esperas e a janela de deploy.

A Abordagem A/A2 do flip, chat e as restantes exclusões de Q23 A continuam fora
do scope. Os commits locais estão registados na nota no topo; não houve push/deploy
nem alteração de ambiente externa feita pelo agente. A evidência por script, logs
e limitações está em `FASE9_E2E_MATRIX.md`, Lotes 1–16; o estado operacional está
em `TODO.md`.
