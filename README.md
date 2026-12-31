# Continental Multiplayer

Jogo Continental multiplayer com cliente React/Vite, servidor Node/Socket.IO
autoritativo e regras partilhadas em `shared/`.

## Estado atual

- Frontend: https://continental-game-mp.vercel.app
- Backend: https://continental-game-mp.onrender.com
- Repositório: `cristriano/continental-game-mp`, branch `main`; implementação da Fase 8 commitada localmente até `97bcf7e`, com documentação em commit separado e sem push/deploy.
- Web app em Windows, Android e iOS, incluindo PWA; app Android nativa removida
  por decisão do utilizador.
- Modo espectador, drag unificado por pointer events, contra em modo tap, bots,
  reconexão/takeover, layout responsivo e D1 V1 mobile + proposta A desktop já
  implementados.
- Melds com janelas de 5 cartas em sequências e 3 em trios; acima desses
  limites, scroll nativo apenas dentro do grupo, com vizinhos imóveis.
- **Fases 0–7 concluídas, commitadas e pushed.** O utilizador validou a Fase 7
  em produção («Testado, tudo ok!»). A Fase 8 foi executada e commitada
  localmente por alvo até `97bcf7e`, sem push/deploy; a Fase 9 não foi preparada
  nem iniciada.
- Commits de implementação da Fase 8: `97bcf7e` (seis previews estáticas),
  `a533738` (entrada D1), `5462d3e` (preview geral), `94503d4` (HTML5 legado) e
  `d2cf3b5` (popup/tap). A base anterior é `85882e9` (handoff da Fase 8).

## Documentação de implementação

- `IMPLEMENTATION_PLAN.md` — plano aprovado de 10 fases, backlog A1–G8,
  decisões, dependências, gates, riscos e estado do repositório.
- `TODO.md` — índice operacional das fases e histórico de decisões.
- `NEXT_SESSION_PROMPT.md` — prompt autónomo da Fase 8 para a nova sessão.
- `AGENTS.md` — instruções obrigatórias de trabalho, ambiente, testes, commits,
  previews e convenções técnicas.
- `DEPLOYMENT.md` — configuração Vercel/Render.

As secções históricas dos documentos preservam o estado à data de cada fase;
para o estado atual prevalecem o topo destes ficheiros e a secção de execução
da Fase 8 em `TODO.md`/`IMPLEMENTATION_PLAN.md`.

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

Baseline antes da Fase 8 (2026-12-31): **306/306 testes do servidor**, build
com 83 módulos e soak **7/7** com `F6_SOAK_GAMES=100` — 100 jogos, 700 rondas,
110 046 passos, 12 terminações pela cycle guard e **0 stalls**. Depois dos
cleanups aprovados, o resultado local final é **302/302 testes** (quatro testes
exclusivamente popup removidos), build com **78 módulos** e o mesmo soak 7/7.
E2E de flows, home, flip gate ativo, AFK, dificuldade 13/13, contra a 650 ms,
drag, ghost e D12 passaram; `pwa-test.cjs` passou **20/20 checks** no build final
(o handoff dizia 18 e estava desatualizado). Scripts E2E e Puppeteer estão em
`D:/Pessoal/tools/browser`; correr em foreground com timeout. Inventário atual:
**146 scripts `.cjs`, 42 com `window.__socket`** (baseline 145/41 + profiler) —
recontar na Fase 9.

## Controlos atuais

- Tocar/clicar no deck ou descarte quando for a vez de pegar.
- Tocar/clicar nas cartas para as selecionar.
- Selecionar uma carta e `Descartar`.
- Selecionar cartas do contrato e `Abrir` para abrir.
- Drag de rato e toque usa o mesmo pipeline por pointer events.
- Sem controlos de teclado: interação por toque e rato apenas.

## Previews e páginas temporárias

- Na Fase 8, com aprovação explícita, foram removidos no working tree `preview.html`,
  `preview-d1.html`, `diag-viewport.html`, `preview-announcements.html`,
  `preview-compact-landscape.html`, `preview-d2d3.html`,
  `preview-landscape-fix.html` e `preview-popup.html`, juntamente com as
  entradas Vite associadas. O build final só tem `index.html`; `dist/` não
  contém essas entradas.
- Chat, apenas proposta visual e adiado; **intocável**:
  https://continental-game-mp.vercel.app/preview-chat.html
- Até um deploy autorizado, a produção pode continuar a servir as versões
  anteriores. Depois do deploy, verificar a app, o chat e 404 apenas nas
  previews removidas. `preview-rounds.html`, `preview-rounds-fixed.html`,
  `preview-melds-scroll.html` e `preview-melds-5-3.html` foram removidas em
  `b0f310a`; `offline.html` foi removido em `a3ec7c7` (D8 revertido).

Não implementar estas previews como se fossem funcionalidades aprovadas nem
apagar outras páginas sem o gate de cleanup aplicável.
