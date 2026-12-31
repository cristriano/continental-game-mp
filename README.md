# Continental Multiplayer

Jogo Continental multiplayer com cliente React/Vite, servidor Node/Socket.IO
autoritativo e regras partilhadas em `shared/`.

## Estado atual

- Frontend: https://continental-game-mp.vercel.app
- Backend: https://continental-game-mp.onrender.com
- Repositório: `cristriano/continental-game-mp`, branch `main`; HEAD `b0f310a`.
- Web app em Windows, Android e iOS, incluindo PWA; app Android nativa removida
  por decisão do utilizador.
- Modo espectador, drag unificado por pointer events, contra em modo tap, bots,
  reconexão/takeover, layout responsivo e D1 V1 mobile + proposta A desktop já
  implementados.
- Melds com janelas de 5 cartas em sequências e 3 em trios; acima desses
  limites, scroll nativo apenas dentro do grupo, com vizinhos imóveis.
- **Fases 0–7 concluídas, commitadas e pushed.** O utilizador validou a Fase 7
  em produção («Testado, tudo ok!»). O prompt da Fase 8 está em
  `NEXT_SESSION_PROMPT.md`; a implementação dessa fase só começa noutra sessão
  com instrução explícita.
- Últimos commits: `b0f310a` (limpeza de quatro previews), `30fc858` (melds
  legíveis 5/3), `01dd528` (preview 5/3), `a3ec7c7` (reversão D8 e scroll de
  melds) e `35c3177` (lote D5–D15).

## Documentação de implementação

- `IMPLEMENTATION_PLAN.md` — plano aprovado de 10 fases, backlog A1–G8,
  decisões, dependências, gates, riscos e estado do repositório.
- `TODO.md` — índice operacional das fases e histórico de decisões.
- `NEXT_SESSION_PROMPT.md` — prompt autónomo da Fase 8 para a nova sessão.
- `AGENTS.md` — instruções obrigatórias de trabalho, ambiente, testes, commits,
  previews e convenções técnicas.
- `DEPLOYMENT.md` — configuração Vercel/Render.

As secções históricas dos documentos preservam o estado à data de cada fase;
para o estado atual prevalecem o topo destes ficheiros, a secção da Fase 7 e o
prompt da Fase 8.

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

Baseline revista no handoff da Fase 8 (2026-12-31): **306/306 testes do
servidor**, build do cliente OK e soak **7/7** com `F6_SOAK_GAMES=100` — 100
jogos, 700 rondas, 110 046 passos, 12 terminações pela cycle guard e **0
stalls**. A matriz visual em produção cobriu as 7 rondas e os cenários de
melds longos; `pwa-test.cjs` passou os **18 checks** atuais depois da correção
e novamente depois da limpeza. Scripts E2E e Puppeteer estão em
`D:\Pessoal\tools\browser`; correr em foreground com timeout. Inventário direto
nessa data: **145 scripts `.cjs`, 41 com `window.__socket`** — recontar na Fase 9.

## Controlos atuais

- Tocar/clicar no deck ou descarte quando for a vez de pegar.
- Tocar/clicar nas cartas para as selecionar.
- Selecionar uma carta e `Descartar`.
- Selecionar cartas do contrato e `Abrir` para abrir.
- Drag de rato e toque usa o mesmo pipeline por pointer events.
- Sem controlos de teclado: interação por toque e rato apenas.

## Previews e páginas temporárias

- D1, implementada como V1 mobile + proposta A desktop; a página de variante
  continua viva para decisão de cleanup da Fase 8:
  https://continental-game-mp.vercel.app/preview-d1.html
- Chat, apenas proposta visual e adiado; **intocável**:
  https://continental-game-mp.vercel.app/preview-chat.html
- Continuam também vivas `preview.html`, `diag-viewport.html`,
  `preview-announcements.html`, `preview-compact-landscape.html`,
  `preview-d2d3.html`, `preview-landscape-fix.html` e `preview-popup.html`.
  O inventário e a remoção de cada uma exigem aprovação explícita na Fase 8.
- `preview-rounds.html`, `preview-rounds-fixed.html`,
  `preview-melds-scroll.html` e `preview-melds-5-3.html` foram removidas em
  `b0f310a` e devolvem 404. O ficheiro `offline.html` foi removido em
  `a3ec7c7` (D8 revertido) e também devolve 404.

Não implementar estas previews como se fossem funcionalidades aprovadas nem
apagar outras páginas sem o gate de cleanup aplicável.
