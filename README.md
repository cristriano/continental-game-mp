# Continental Multiplayer

Jogo Continental multiplayer com cliente React/Vite, servidor Node/Socket.IO
autoritativo e regras partilhadas em `shared/`.

## Estado atual

- Frontend: https://continental-game-mp.vercel.app
- Backend: https://continental-game-mp.onrender.com
- Repositório: `cristriano/continental-game-mp`, branch `main`; HEAD e
  `origin/main` em `29a9177`, com a Fase 8 e os hotfixes posteriores pushed.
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
  ambos validados manualmente pelo utilizador. A Fase 9 tem o scope validado em
  2027-01-01, mas não está iniciada nem autorizada para implementação.
- Commits de implementação da Fase 8: `97bcf7e` (seis previews estáticas),
  `a533738` (entrada D1), `5462d3e` (preview geral), `94503d4` (HTML5 legado) e
  `d2cf3b5` (popup/tap), seguidos da documentação `cbbc9ee`, do hotfix
  `8259290`, da preview temporária `59e8803` e do commit final `29a9177`.

## Documentação de implementação

- `IMPLEMENTATION_PLAN.md` — plano aprovado de 10 fases, backlog A1–G8,
  decisões, dependências, gates, riscos e estado do repositório.
- `TODO.md` — índice operacional das fases e histórico de decisões.
- `NEXT_SESSION_PROMPT.md` — prompt histórico da Fase 8, sinalizado para não ser
  reutilizado; o scope da Fase 9 está validado, mas o prompt final aguarda uma
  instrução explícita separada.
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

Última verificação registada após os hotfixes: **302/302 testes**, build de
**78 módulos**, flows, home, flip gate ativo e PWA **20/20**. Em produção foram
verificados os assets `index-CkKVWsjA.js` e `index-PNEeg89d.css`, o CSS com o
mesmo SHA-256 do build validado, Render `/health` 200, Socket.IO sem erros de
página e PWA 20/20; não foram criadas salas em produção. E2E histórico da Fase
8: AFK, dificuldade 13/13, contra a 650 ms, drag, ghost e D12 passaram.

Scripts E2E e Puppeteer estão em `D:/Pessoal/tools/browser`; correr em
foreground com timeout. Inventário read-only desta revisão: **146 scripts
`.cjs`, 42 com `window.__socket`** — recontar e classificar por script na Fase 9.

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

## Fase 9 — scope validado, implementação pendente

O scope validado em 2027-01-01 mantém B7/B9 e o release final, com as decisões
Q7–Q24 registadas em `TODO.md` e `IMPLEMENTATION_PLAN.md`. A matriz dos 42
scripts e a disposição dos 27 históricos devem ser apresentadas para validação
antes de qualquer migração; a injeção `.onevent` fica apenas em `vite dev`.
B9 inclui WebSocket, resposta 403, extração de `corsOrigin` e `cors.test.js`.
Q18 B presupõe apenas a origem Vercel, sem domínio personalizado, e exige
confirmação final antes do deploy. A Abordagem A/A2 do flip fica numa sessão
própria e as exclusões de Q23 A mantêm-se. Não há implementação, push ou deploy
autorizados; o prompt final aguarda uma instrução explícita separada.
